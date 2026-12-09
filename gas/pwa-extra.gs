/*
 * ⚠ 消さないでください（DO NOT DELETE）
 * このファイルは GitHub から削除・移動・名前変更をしないでください。
 * 理由：Google Apps Script（GAS）の元ファイル（正本）です。Apps Script へは手で貼ってデプロイするので、ここが無くなると 更新・復元・テストができません。
 * 消してしまったときは、git の履歴から戻せます（git log --diff-filter=D -- <このファイルのパス>）。
 */
/**
 * ARE アプリ化（PWA）の追加分 ― 「おしらせ板」と「合言葉セーブ」の受け口
 *
 * ★ これは「AIbot」の GAS に、あとから つけたすファイルです（hub-extra.gs と同じ形）。AIbot の動きは、そのまま変わりません。
 *   ・Supabase は まったく使いません（ログインの確認も いりません）。置き場所は Googleドライブ（ARE-ハブ フォルダ）だけです。
 *   ・パスワードや鍵は 入れません。合言葉は、ドライブには 保存せず、フォルダの名前（SHA-256 の目印）にだけ 使います。
 *
 *   ① notice    ：おしらせ板。ドライブの「おしらせ.json」を 読んで 返す（読むだけ。だれでも読める）。
 *                 アプリが 開いたときに 読んで、おしらせの帯と「新しい版があります」ボタンを 出す。
 *   ② save_put  ：ゲームのセーブを、合言葉つきで ドライブへ しまう（登録は いりません）
 *      save_get  ：同じ合言葉で、しまったセーブを 取り出す（機種変更のとき）
 *
 * 使い方
 *   1) AIbot の スクリプトエディタで「＋」→「スクリプト」→ 名前を pwa-extra にして、このコード全部を貼る → 保存
 *   2) AIbot-Code.gs を gas/AIbot-Code.gs の新しい版に貼りかえる（doPost / doGet に 2行ふえています）
 *   3) 関数の選び（上のプルダウン）で「pwaxSetup」を選んで ▶ 実行 → 権限の確認は「許可」
 *        → ドライブに「ARE-ハブ」＞「おしらせ板」＞「おしらせ.json」が できます（見本の入った 空の おしらせ）
 *   4) 「デプロイ」→「デプロイを管理」→ えんぴつ → バージョン「新バージョン」→「デプロイ」
 *   5) その /exec の URL を、Claude に 伝える（アプリの pwa-config.json に 1回だけ 入れます）
 *
 * おしらせを 出す・消す
 *   ・エディタで pwaxNoticeAdd('見出し', '本文', '開くURL（なければ空）', 何日のあいだ 出すか) を 実行する、
 *     または ドライブの「おしらせ.json」を 直接 直す（JSON）。
 *   ・「ver」の下の chat / game / learn の文字を 変えると、そのアプリに「新しい版があります」ボタンが 出ます。
 *     （pwaxBumpVersion('game') を 実行すると、今の時刻に 変わります）
 */
var PWAX = {
  FOLDER_NAME: 'ARE-ハブ',
  NOTICE_DIR: 'おしらせ板',
  NOTICE_FILE: 'おしらせ.json',
  SAVE_DIR: '合言葉セーブ',
  TZ: 'Asia/Tokyo',
  NOTICE_CACHE_SEC: 300,           // おしらせを ドライブから 読み直す間隔（秒）
  NOTICE_MAX_ITEMS: 20,
  SAVE_MAX: 900 * 1024,            // 1つの セーブの 大きさの 上限（文字数）
  SAVE_MAX_FILES: 4000,            // 合言葉セーブの 全体の 数の 上限
  PASS_MIN: 10,
  PASS_MAX: 80,
  PUT_PER_MIN: 30,                 // 全体で 1分に 受けつける しまう回数
  GET_PER_MIN: 60,                 // 全体で 1分に 受けつける 取り出す回数
  MISS_PER_MIN: 20                 // 合言葉が まちがっていた回数が 1分に これを こえたら その分は 受けつけない
};

// ============================================================
//  入口（AIbot-Code.gs から呼ばれます）
// ============================================================
// doPost：action が "pwa" のものだけ 受けもつ。ほかは null を返して AIbot に まかせる
function pwaxHandle_(e) {
  var c = e && e.postData && e.postData.contents;
  if (!c || c.length > 1200 * 1024) return null;
  // 未読の催促メール（unread-mail.gs）：Supabase の cron から、朝7時に 呼ばれる。unread-mail.gs を入れていなければ 何もしない
  if (typeof unrmHandle_ === 'function' && c.length < 200 * 1024 && /"action"\s*:\s*"unreadmail"/.test(c)) {
    try { return unrmHandle_(JSON.parse(c)); } catch (errU) { return pwaxOut_({ ok: false, message: 'input' }); }
  }
  if (c.charAt(0) !== '{' || c.indexOf('"action"') < 0 || c.indexOf('"action"') > 200) return null;
  var body;
  try { body = JSON.parse(c); } catch (err) { return null; }
  if (!body || typeof body !== 'object' || String(body.action) !== 'pwa') return null;
  try {
    return pwaxOut_(pwaxApi_(body));
  } catch (err2) {
    return pwaxOut_({ ok: false, message: String(err2 && err2.message ? err2.message : err2).slice(0, 200) });
  }
}

// doGet：?action=pwa&op=notice（おしらせを 読む）／ ?action=pwa&op=ping
function pwaxGet_(params) {
  if (!params || String(params.action || '') !== 'pwa') return null;
  try {
    var op = String(params.op || 'notice');
    if (op === 'notice') return pwaxOut_(pwaxNotice_());
    if (op === 'ping') return pwaxOut_({ ok: true, name: 'pwa-extra', version: '2026-12-05', features: ['notice', 'save_put', 'save_get'] });
  } catch (err) {
    return pwaxOut_({ ok: false, message: String(err && err.message ? err.message : err).slice(0, 200) });
  }
  return pwaxOut_({ ok: false, message: '不明な操作です。' });
}

function pwaxApi_(body) {
  var op = String(body.op || '');
  if (op === 'notice') return pwaxNotice_();
  if (op === 'ping') return { ok: true, name: 'pwa-extra', version: '2026-12-05', features: ['notice', 'save_put', 'save_get'] };
  if (op === 'save_put') return pwaxSavePut_(body);
  if (op === 'save_get') return pwaxSaveGet_(body);
  return { ok: false, message: '不明な操作です。' };
}

function pwaxOut_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

// ============================================================
//  道具
// ============================================================
function pwaxFolder_(sub) {
  var it = DriveApp.getFoldersByName(PWAX.FOLDER_NAME), root = it.hasNext() ? it.next() : DriveApp.createFolder(PWAX.FOLDER_NAME);
  if (!sub) return root;
  var s = root.getFoldersByName(sub);
  return s.hasNext() ? s.next() : root.createFolder(sub);
}

function pwaxHex_(bytes) {
  var s = '';
  for (var i = 0; i < bytes.length; i++) { var b = (bytes[i] + 256) % 256; s += (b < 16 ? '0' : '') + b.toString(16); }
  return s;
}

// 1分ごとの 数え：上限を こえたら false
function pwaxRate_(name, max) {
  var c = CacheService.getScriptCache(), k = 'pwx:' + name + ':' + Math.floor(Date.now() / 60000), n = parseInt(c.get(k) || '0', 10) || 0;
  if (n >= max) return false;
  c.put(k, String(n + 1), 120);
  return true;
}
function pwaxRateMiss_(name, max) {   // 数えるだけ（上限の確認は pwaxRateOver_）
  var c = CacheService.getScriptCache(), k = 'pwx:' + name + ':' + Math.floor(Date.now() / 60000), n = parseInt(c.get(k) || '0', 10) || 0;
  c.put(k, String(n + 1), 120);
}
function pwaxRateOver_(name, max) {
  var c = CacheService.getScriptCache(), k = 'pwx:' + name + ':' + Math.floor(Date.now() / 60000);
  return (parseInt(c.get(k) || '0', 10) || 0) >= max;
}

// ============================================================
//  ① おしらせ板
// ============================================================
function pwaxNoticeFile_(create) {
  var dir = pwaxFolder_(PWAX.NOTICE_DIR), it = dir.getFilesByName(PWAX.NOTICE_FILE);
  if (it.hasNext()) return it.next();
  if (!create) return null;
  var sample = { ver: { chat: '1', game: '1', learn: '1' }, items: [] };
  return dir.createFile(PWAX.NOTICE_FILE, JSON.stringify(sample, null, 1), 'application/json');
}

function pwaxNotice_() {
  var cache = CacheService.getScriptCache(), hit = cache.get('pwx:notice');
  if (hit) { try { return JSON.parse(hit); } catch (e) { /* 読み直す */ } }
  var f = pwaxNoticeFile_(true), raw = f.getBlob().getDataAsString('UTF-8'), o;
  try { o = JSON.parse(raw); } catch (e2) { o = {}; }
  if (!o || typeof o !== 'object') o = {};
  var now = Date.now(), items = [];
  (Array.isArray(o.items) ? o.items : []).forEach(function (x) {
    if (!x || typeof x !== 'object') return;
    var from = x.from ? new Date(String(x.from)).getTime() : 0, until = x.until ? new Date(String(x.until)).getTime() : 0;
    if (from && now < from) return;          // まだ 出す日では ない
    if (until && now > until + 24 * 3600 * 1000 - 1) return;   // 出す期間が おわった
    var url = String(x.url || '');
    if (url && !/^https:\/\//i.test(url)) url = '';           // https だけ 許す
    items.push({
      id: String(x.id || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) || ('n' + items.length),
      title: String(x.title || '').slice(0, 80),
      body: String(x.body || '').slice(0, 400),
      url: url.slice(0, 300),
      app: /^(chat|game|learn|all)$/.test(String(x.app || '')) ? String(x.app) : 'all',
      date: String(x.from || '').slice(0, 10)
    });
  });
  items = items.slice(0, PWAX.NOTICE_MAX_ITEMS);
  var ver = {};
  ['chat', 'game', 'learn'].forEach(function (k) { ver[k] = String((o.ver && o.ver[k]) || '1').slice(0, 40); });
  var res = { ok: true, ver: ver, items: items, now: now };
  try { cache.put('pwx:notice', JSON.stringify(res), PWAX.NOTICE_CACHE_SEC); } catch (e3) { /* 大きすぎるときは 置かない */ }
  return res;
}

// エディタから 実行：おしらせを 1つ ふやす（days 日のあいだ 出す）
function pwaxNoticeAdd(title, body, url, days, app) {
  var f = pwaxNoticeFile_(true), o;
  try { o = JSON.parse(f.getBlob().getDataAsString('UTF-8')); } catch (e) { o = {}; }
  if (!o || typeof o !== 'object') o = {};
  if (!Array.isArray(o.items)) o.items = [];
  if (!o.ver) o.ver = { chat: '1', game: '1', learn: '1' };
  var today = Utilities.formatDate(new Date(), PWAX.TZ, 'yyyy-MM-dd');
  var until = Utilities.formatDate(new Date(Date.now() + (Number(days) > 0 ? Number(days) : 14) * 24 * 3600 * 1000), PWAX.TZ, 'yyyy-MM-dd');
  o.items.unshift({ id: 'n' + Date.now().toString(36), title: String(title || ''), body: String(body || ''), url: String(url || ''), app: app || 'all', from: today, until: until });
  o.items = o.items.slice(0, 40);
  f.setContent(JSON.stringify(o, null, 1));
  CacheService.getScriptCache().remove('pwx:notice');
  return o.items[0].id;
}

// エディタから 実行：「新しい版があります」ボタンを 出す（app は 'chat' / 'game' / 'learn'）
function pwaxBumpVersion(app) {
  if (!/^(chat|game|learn)$/.test(String(app))) throw new Error("app は 'chat' 'game' 'learn' のどれかです。");
  var f = pwaxNoticeFile_(true), o;
  try { o = JSON.parse(f.getBlob().getDataAsString('UTF-8')); } catch (e) { o = {}; }
  if (!o || typeof o !== 'object') o = {};
  if (!o.ver) o.ver = { chat: '1', game: '1', learn: '1' };
  o.ver[app] = Utilities.formatDate(new Date(), PWAX.TZ, 'yyyyMMdd-HHmm');
  if (!Array.isArray(o.items)) o.items = [];
  f.setContent(JSON.stringify(o, null, 1));
  CacheService.getScriptCache().remove('pwx:notice');
  return o.ver[app];
}

// 最初に 1回だけ 実行：フォルダと 見本の おしらせを つくる
function pwaxSetup() {
  pwaxFolder_(PWAX.SAVE_DIR);
  var f = pwaxNoticeFile_(true);
  Logger.log('おしらせ板：' + f.getUrl());
  Logger.log('合言葉セーブ：' + pwaxFolder_(PWAX.SAVE_DIR).getUrl());
  return 'ok';
}

// ============================================================
//  ② 合言葉セーブ
// ============================================================
//  body: { action:'pwa', op:'save_put', app:'game', pass:'…', v:'（セーブ全部の文字）', have:時刻 }
//        { action:'pwa', op:'save_get', app:'game', pass:'…', info:true }  … info:true なら 中身は 返さず、あるかどうかと 時刻だけ
//  置き場所：ARE-ハブ/合言葉セーブ/<SHA-256>.json   中身：{ t:しまった時刻, app, v }
function pwaxSaveKey_(app, pass) {
  return pwaxHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'are-pwa-save|' + app + '|' + pass, Utilities.Charset.UTF_8));
}
function pwaxSaveCheck_(body) {
  var app = String(body.app || ''), pass = String(body.pass || '');
  if (!/^[a-z0-9][a-z0-9_-]{0,23}$/.test(app)) return { err: 'アプリの名前が正しくありません。' };
  if (pass.length < PWAX.PASS_MIN || pass.length > PWAX.PASS_MAX) return { err: '合言葉は ' + PWAX.PASS_MIN + ' 文字以上 ' + PWAX.PASS_MAX + ' 文字以下にしてください。' };
  return { app: app, pass: pass };
}
function pwaxSaveFile_(key) {
  var it = pwaxFolder_(PWAX.SAVE_DIR).getFilesByName(key + '.json');
  return it.hasNext() ? it.next() : null;
}

function pwaxSavePut_(body) {
  var c = pwaxSaveCheck_(body);
  if (c.err) return { ok: false, message: c.err };
  if (typeof body.v !== 'string' || !body.v.length) return { ok: false, message: 'しまう中身が ありません。' };
  if (body.v.length > PWAX.SAVE_MAX) return { ok: false, message: 'セーブが 大きすぎます（約 ' + Math.round(PWAX.SAVE_MAX / 1024) + 'KB まで）。' };
  if (!pwaxRate_('put', PWAX.PUT_PER_MIN)) return { ok: false, busy: true, message: 'いま 混んでいます。1分ほど待って、もう一度おためしください。' };
  var key = pwaxSaveKey_(c.app, c.pass), lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var f = pwaxSaveFile_(key), t = Date.now(), text = JSON.stringify({ t: t, app: c.app, v: body.v });
    if (f) f.setContent(text);
    else {
      var dir = pwaxFolder_(PWAX.SAVE_DIR), n = 0, it = dir.getFiles();
      while (it.hasNext() && n <= PWAX.SAVE_MAX_FILES) { it.next(); n++; }
      if (n >= PWAX.SAVE_MAX_FILES) return { ok: false, message: 'しまえる 数が いっぱいです。持ち主に 知らせてください。' };
      dir.createFile(key + '.json', text, 'application/json');
    }
    return { ok: true, t: t, bytes: body.v.length };
  } finally { lock.releaseLock(); }
}

function pwaxSaveGet_(body) {
  var c = pwaxSaveCheck_(body);
  if (c.err) return { ok: false, message: c.err };
  if (pwaxRateOver_('miss', PWAX.MISS_PER_MIN)) return { ok: false, busy: true, message: 'いま 混んでいます。1分ほど待って、もう一度おためしください。' };
  if (!pwaxRate_('get', PWAX.GET_PER_MIN)) return { ok: false, busy: true, message: 'いま 混んでいます。1分ほど待って、もう一度おためしください。' };
  var f = pwaxSaveFile_(pwaxSaveKey_(c.app, c.pass));
  if (!f) { pwaxRateMiss_('miss', PWAX.MISS_PER_MIN); return { ok: true, found: false }; }
  var o;
  try { o = JSON.parse(f.getBlob().getDataAsString('UTF-8')); } catch (e) { return { ok: true, found: false }; }
  if (!o || o.app !== c.app || typeof o.v !== 'string') return { ok: true, found: false };
  if (body.info) return { ok: true, found: true, t: o.t, bytes: o.v.length };
  return { ok: true, found: true, t: o.t, v: o.v };
}
