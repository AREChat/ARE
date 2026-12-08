/*
 * ⚠ 消さないでください（DO NOT DELETE）
 * このファイルは GitHub から削除・移動・名前変更をしないでください。
 * 理由：Google Apps Script（GAS）の元ファイル（正本）です。Apps Script へは手で貼ってデプロイするので、ここが無くなると 更新・復元・テストができません。
 * 消してしまったときは、git の履歴から戻せます（git log --diff-filter=D -- <このファイルのパス>）。
 */
/**
 * ARE ゲーム「今日のチャレンジ」（日替わりの暗算）の ランキングの受け口（AIbot の GAS に あとから つけたす ファイル）
 *
 * ・ニックネームだけ（名前・連絡先は 受けとりません）。Supabase は つかいません。置き場所は ドライブ（ARE-ハブ ＞ 日替わり）だけです。
 * ・みんな同じ問題（日づけが タネ）。1日1回・1台につき1回だけ のせられます（端末の目印は SHA-256 の はじめの12文字だけ 保存）。
 * ・ありえない記録（速すぎ・おそすぎ）は 受けつけません。ニックネームに URL・メール・電話番号っぽい文字・きつい言葉は 使えません。
 * ・ランキングは 60秒 キャッシュ（ドライブの読みは 1分に1回まで）。のせるときは ロックして 1件ずつ 書きます。
 *
 * 使い方
 *   1) AIbot の スクリプトエディタで「＋」→「スクリプト」→ 名前を daily-extra にして、このコード全部を貼る → 保存
 *   2) AIbot-Code.gs を gas/AIbot-Code.gs の新しい版に貼りかえる（doPost に 1行ふえています）
 *   3) 「デプロイ」→「デプロイを管理」→ えんぴつ → バージョン「新バージョン」→「デプロイ」
 *   （URL は pwa-config.json の ものと 同じ /exec です。ゲームが action:"daily" で 送ります）
 */
var DLYX = {
  FOLDER_NAME: 'ARE-ハブ',
  DIR: '日替わり',
  TZ: 'Asia/Tokyo',
  QUESTIONS: 10,          // 1回の問題数（ゲーム側と 同じ）
  MIN_MS: 7000,           // これより 速い記録は ありえない（10問）
  MAX_MS: 900000,         // これより おそい記録は のせない（15分）
  MAX_MISS: 40,           // まちがえた回数の 上限
  MISS_PENALTY_MS: 3000,  // まちがい1回ごとの 足し算
  TOP: 20,                // ランキングに 出す人数
  MAX_ENTRIES: 3000,      // 1日に のせられる 人数の 上限
  BOARD_CACHE_SEC: 60,
  SUBMIT_PER_MIN: 120,    // 全体で 1分に うけつける 件数
  BOARD_PER_MIN: 600
};

function dlyxHandle_(e) {
  var c = e && e.postData && e.postData.contents;
  if (!c || c.length > 4000) return null;
  if (c.charAt(0) !== '{' || c.indexOf('"action"') < 0 || c.indexOf('"action"') > 200) return null;
  var body;
  try { body = JSON.parse(c); } catch (err) { return null; }
  if (!body || typeof body !== 'object' || String(body.action) !== 'daily') return null;
  try {
    return dlyxOut_(dlyxApi_(body));
  } catch (err2) {
    return dlyxOut_({ ok: false, message: String(err2 && err2.message ? err2.message : err2).slice(0, 200) });
  }
}

// doGet：?action=daily&op=board
function dlyxGet_(params) {
  if (!params || String(params.action || '') !== 'daily') return null;
  try { return dlyxOut_(dlyxApi_({ op: String(params.op || 'board') })); }
  catch (err) { return dlyxOut_({ ok: false, message: String(err && err.message ? err.message : err).slice(0, 200) }); }
}

function dlyxApi_(body) {
  var op = String(body.op || 'board');
  if (op === 'ping') return { ok: true, name: 'daily-extra', version: '2026-12-05' };
  if (op === 'board') return dlyxBoard_();
  if (op === 'submit') return dlyxSubmit_(body);
  return { ok: false, message: 'unknown_op' };
}

function dlyxOut_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function dlyxDay_() { return Utilities.formatDate(new Date(), DLYX.TZ, 'yyyyMMdd'); }

function dlyxCount_(key, max, ttl) {
  var c = CacheService.getScriptCache(), n = parseInt(c.get(key) || '0', 10) || 0;
  if (n >= max) return false;
  c.put(key, String(n + 1), ttl);
  return true;
}

function dlyxFile_(day, create) {
  var it = DriveApp.getFoldersByName(DLYX.FOLDER_NAME), root = it.hasNext() ? it.next() : DriveApp.createFolder(DLYX.FOLDER_NAME);
  var d = root.getFoldersByName(DLYX.DIR), dir = d.hasNext() ? d.next() : root.createFolder(DLYX.DIR);
  var name = 'daily-' + day + '.json', f = dir.getFilesByName(name);
  if (f.hasNext()) return f.next();
  return create ? dir.createFile(name, '[]', 'application/json') : null;
}

function dlyxRead_(day) {
  var f = dlyxFile_(day, false);
  if (!f) return [];
  try { var a = JSON.parse(f.getBlob().getDataAsString('UTF-8')); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}

function dlyxSort_(arr) { return arr.slice().sort(function (a, b) { return a.s - b.s || a.t - b.t; }); }

function dlyxBoard_() {
  if (!dlyxCount_('dly:bm:' + Math.floor(Date.now() / 60000), DLYX.BOARD_PER_MIN, 120)) return { ok: false, message: 'busy' };
  var day = dlyxDay_(), cache = CacheService.getScriptCache(), key = 'dly:board:' + day, hit = cache.get(key);
  if (hit) { try { return JSON.parse(hit); } catch (e) { /* 読み直す */ } }
  var arr = dlyxSort_(dlyxRead_(day));
  var res = { ok: true, day: day, seed: 'ARE-' + day, total: arr.length, top: arr.slice(0, DLYX.TOP).map(function (x) { return { n: x.n, s: x.s, ms: x.ms, miss: x.miss }; }) };
  cache.put(key, JSON.stringify(res), DLYX.BOARD_CACHE_SEC);
  return res;
}

// ニックネーム：1〜12文字。URL・メール・電話番号っぽい並び・きつい言葉は 使えない
var DLYX_BAD = ['死ね', 'しね', '殺', 'ころす', 'ばか', 'バカ', 'あほ', 'アホ', 'きもい', 'キモ', 'うざ', 'ウザ', 'くず', 'クズ', 'ちんこ', 'まんこ', 'えろ', 'エロ', 'セックス', 'おっぱい', 'fuck', 'shit', 'bitch', 'dick', 'porn', 'sex', 'nazi', 'kill'];
function dlyxNick_(raw) {
  var s = String(raw == null ? '' : raw).replace(/[\u0000-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '').replace(/\s+/g, ' ').trim();
  if (s.length < 1 || s.length > 12) return null;
  var low = s.toLowerCase().replace(/[\s_.\-*]/g, '');
  if (/https?:|www\.|\.com|\.jp|\.net|@|＠/.test(low)) return null;
  if (/\d{6,}|[０-９]{6,}/.test(low)) return null;
  for (var i = 0; i < DLYX_BAD.length; i++) if (low.indexOf(DLYX_BAD[i].toLowerCase()) >= 0) return null;
  return s;
}

function dlyxHash_(dev) {
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'are-daily:' + dev, Utilities.Charset.UTF_8), s = '';
  for (var i = 0; i < 6; i++) { var v = (b[i] + 256) % 256; s += (v < 16 ? '0' : '') + v.toString(16); }
  return s;
}

function dlyxSubmit_(body) {
  var day = dlyxDay_();
  if (String(body.day || '') !== day) return { ok: false, message: 'wrong_day', day: day };
  var dev = String(body.dev || '');
  if (!/^[A-Za-z0-9_-]{8,48}$/.test(dev)) return { ok: false, message: 'bad_device' };
  var nick = dlyxNick_(body.nick);
  if (!nick) return { ok: false, message: 'bad_nick' };
  var ms = Math.floor(Number(body.ms)), miss = Math.floor(Number(body.miss));
  if (!isFinite(ms) || !isFinite(miss) || miss < 0 || miss > DLYX.MAX_MISS) return { ok: false, message: 'bad_score' };
  if (ms < DLYX.MIN_MS || ms > DLYX.MAX_MS) return { ok: false, message: 'bad_score' };
  if (!dlyxCount_('dly:sm:' + Math.floor(Date.now() / 60000), DLYX.SUBMIT_PER_MIN, 120)) return { ok: false, message: 'busy' };
  var h = dlyxHash_(dev), score = ms + miss * DLYX.MISS_PENALTY_MS;
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  var rank, total;
  try {
    var f = dlyxFile_(day, true), arr;
    try { arr = JSON.parse(f.getBlob().getDataAsString('UTF-8')); } catch (e) { arr = []; }
    if (!Array.isArray(arr)) arr = [];
    for (var i = 0; i < arr.length; i++) if (arr[i].d === h) return { ok: false, message: 'already' };
    if (arr.length >= DLYX.MAX_ENTRIES) return { ok: false, message: 'full' };
    var item = { n: nick, s: score, ms: ms, miss: miss, d: h, t: Date.now() };
    arr.push(item);
    f.setContent(JSON.stringify(arr));
    var sorted = dlyxSort_(arr);
    rank = sorted.indexOf(item) + 1; total = arr.length;
  } finally {
    lock.releaseLock();
  }
  CacheService.getScriptCache().remove('dly:board:' + day);
  return { ok: true, rank: rank, total: total, score: score };
}
