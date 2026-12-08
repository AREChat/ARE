/*
 * ⚠ 消さないでください（DO NOT DELETE）
 * このファイルは GitHub から削除・移動・名前変更をしないでください。
 * 理由：Google Apps Script（GAS）の元ファイル（正本）です。Apps Script へは手で貼ってデプロイするので、ここが無くなると 更新・復元・テストができません。
 * 消してしまったときは、git の履歴から戻せます（git log --diff-filter=D -- <このファイルのパス>）。
 */
/**
 * ARE 「意見箱」の受け口（AIbot の GAS に あとから つけたす ファイル）
 *
 * ・名前や 連絡先は 受けとりません（匿名）。Supabase も つかいません。置き場所は ドライブ（ARE-ハブ ＞ 意見箱）だけです。
 * ・おくり先の アプリは chat / game / learn。ことばは ja / en / zh / ko。
 * ・いたずら対策：同じ端末は 1分に1回・1日に10回まで／全体で 1分に60件まで／長すぎ・短すぎは 受けつけない／
 *                 ひみつの欄（hp）に 文字が 入っていたら 受けとったふりをして 捨てる。
 * ・読む人は 管理者だけ：ドライブの「意見箱-2026-12.json」を ひらく、または エディタで fbxExportSheet を 実行すると
 *   スプレッドシート「ARE 意見箱」に 一覧が できます。（アプリからは 読めません）
 *
 * 使い方
 *   1) AIbot の スクリプトエディタで「＋」→「スクリプト」→ 名前を feedback-extra にして、このコード全部を貼る → 保存
 *   2) AIbot-Code.gs を gas/AIbot-Code.gs の新しい版に貼りかえる（doPost に 1行ふえています）
 *   3) 「デプロイ」→「デプロイを管理」→ えんぴつ → バージョン「新バージョン」→「デプロイ」
 *   （URL は pwa-config.json の ものと 同じ /exec です。アプリが action:"feedback" で 送ります）
 */
var FBX = {
  FOLDER_NAME: 'ARE-ハブ',
  DIR: '意見箱',
  TZ: 'Asia/Tokyo',
  MIN: 5,                 // 文字数の 下限
  MAX: 600,               // 文字数の 上限
  PER_DEV_MIN: 1,         // 同じ端末は 1分に 1回
  PER_DEV_DAY: 10,        // 同じ端末は 1日に 10回
  PER_MIN_ALL: 60,        // 全体で 1分に 60件
  PER_DAY_ALL: 1500,      // 全体で 1日に 1500件
  FILE_MAX: 2000          // 1つの月ファイルに ためる 件数の 上限
};

function fbxHandle_(e) {
  var c = e && e.postData && e.postData.contents;
  if (!c || c.length > 8000) return null;
  if (c.charAt(0) !== '{' || c.indexOf('"action"') < 0 || c.indexOf('"action"') > 200) return null;
  var body;
  try { body = JSON.parse(c); } catch (err) { return null; }
  if (!body || typeof body !== 'object' || String(body.action) !== 'feedback') return null;
  try {
    return fbxOut_(fbxApi_(body));
  } catch (err2) {
    return fbxOut_({ ok: false, message: String(err2 && err2.message ? err2.message : err2).slice(0, 200) });
  }
}

function fbxApi_(body) {
  var op = String(body.op || 'put');
  if (op === 'ping') return { ok: true, name: 'feedback-extra', version: '2026-12-05' };
  if (op === 'put') return fbxPut_(body);
  return { ok: false, message: 'unknown_op' };
}

function fbxOut_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

function fbxClean_(s, max) {
  return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
}

// 回数の数え：上限に 達していたら false（数えるのは 通ったときだけ）
function fbxCount_(key, max, ttl) {
  var c = CacheService.getScriptCache(), n = parseInt(c.get(key) || '0', 10) || 0;
  if (n >= max) return false;
  c.put(key, String(n + 1), ttl);
  return true;
}

function fbxFile_(create) {
  var it = DriveApp.getFoldersByName(FBX.FOLDER_NAME), root = it.hasNext() ? it.next() : DriveApp.createFolder(FBX.FOLDER_NAME);
  var d = root.getFoldersByName(FBX.DIR), dir = d.hasNext() ? d.next() : root.createFolder(FBX.DIR);
  var name = '意見箱-' + Utilities.formatDate(new Date(), FBX.TZ, 'yyyy-MM') + '.json';
  var f = dir.getFilesByName(name);
  if (f.hasNext()) return f.next();
  return create ? dir.createFile(name, '[]', 'application/json') : null;
}

function fbxPut_(body) {
  // いたずら用の ひみつの欄：入っていたら 受けとったふりをして 捨てる
  if (body.hp != null && String(body.hp) !== '') return { ok: true };
  var text = fbxClean_(body.text, FBX.MAX);
  if (text.length < FBX.MIN) return { ok: false, message: 'too_short' };
  var dev = String(body.dev || '');
  if (!/^[A-Za-z0-9_-]{8,48}$/.test(dev)) return { ok: false, message: 'bad_device' };
  var cat = /^(idea|bug|other)$/.test(String(body.cat)) ? String(body.cat) : 'other';
  var app = /^(chat|game|learn)$/.test(String(body.app)) ? String(body.app) : 'chat';
  var lang = /^(ja|en|zh|ko)$/.test(String(body.lang)) ? String(body.lang) : 'ja';
  var day = Utilities.formatDate(new Date(), FBX.TZ, 'yyyyMMdd');
  if (!fbxCount_('fbx:m:' + dev, FBX.PER_DEV_MIN, 60)) return { ok: false, message: 'rate_device', wait: 60 };
  if (!fbxCount_('fbx:d:' + dev + ':' + day, FBX.PER_DEV_DAY, 86400)) return { ok: false, message: 'rate_day' };
  if (!fbxCount_('fbx:all:' + Math.floor(Date.now() / 60000), FBX.PER_MIN_ALL, 120)) return { ok: false, message: 'busy' };
  if (!fbxCount_('fbx:allday:' + day, FBX.PER_DAY_ALL, 86400)) return { ok: false, message: 'busy' };
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    var f = fbxFile_(true), arr;
    try { arr = JSON.parse(f.getBlob().getDataAsString('UTF-8')); } catch (e) { arr = []; }
    if (!Array.isArray(arr)) arr = [];
    if (arr.length >= FBX.FILE_MAX) return { ok: false, message: 'full' };
    arr.push({ id: 'f' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), t: Utilities.formatDate(new Date(), FBX.TZ, "yyyy-MM-dd'T'HH:mm:ss"), cat: cat, app: app, lang: lang, text: text });
    f.setContent(JSON.stringify(arr));
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

// エディタから 実行：今月ぶんを スプレッドシート「ARE 意見箱」に 書き出す（管理者が 読みやすくするため）
function fbxExportSheet() {
  var f = fbxFile_(true), arr = [];
  try { arr = JSON.parse(f.getBlob().getDataAsString('UTF-8')); } catch (e) { arr = []; }
  var it = DriveApp.getFilesByName('ARE 意見箱'), ss = it.hasNext() ? SpreadsheetApp.open(it.next()) : SpreadsheetApp.create('ARE 意見箱');
  var sh = ss.getSheets()[0];
  sh.clear();
  var rows = [['日時', '種類', 'アプリ', '言語', '内容']];
  arr.slice().reverse().forEach(function (x) { rows.push([x.t, x.cat, x.app, x.lang, x.text]); });
  sh.getRange(1, 1, rows.length, 5).setValues(rows);
  Logger.log(ss.getUrl());
  return ss.getUrl();
}
