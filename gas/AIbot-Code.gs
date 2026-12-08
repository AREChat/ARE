/*
 * ⚠ 消さないでください（DO NOT DELETE）
 * このファイルは GitHub から削除・移動・名前変更をしないでください。
 * 理由：Google Apps Script（GAS）の元ファイル（正本）です。Apps Script へは手で貼ってデプロイするので、ここが無くなると 更新・復元・テストができません。
 * 消してしまったときは、git の履歴から戻せます（git log --diff-filter=D -- <このファイルのパス>）。
 */
/**
 * AIbot（カスタマイズAIbot 用の GAS）
 * ------------------------------------------------------------
 * ・チャットアプリ（ARE）の「カスタマイズAIbot」から文章を受け取り、AI に とどけて、答えを返します。
 * ・AI は「ならべた順」に ためします。1つ目が だめ（残高ぎれ・回数ぎれ・エラー）でも、次の AI に 自動で きりかわります。
 *     キーが 入っている AI だけが 対象です。キーが 1つも なくても、いちばん さいごに「登録不要」の Pollinations を ためします。
 * ・APIキーは、このファイルには 書きません。Apps Script の「プロジェクトの設定 → スクリプト プロパティ」にだけ 入れます。
 * ・受け取るのは「bot の画面で打った文章」と「キャラ設定」だけです。チャットの部屋・ほかの人の情報は 受け取りません。
 * ・★ 会話の保存（2026-12-06〜）：管理者「以外」の人の会話（文字だけ）を、ドライブの「AIbot-会話ログ」フォルダに txt で 1日1人1ファイル 保存します。
 *     管理者は、アプリの「🗂 会話ログ」から 読めます（Supabase の ログイン情報で 管理者かどうかを 確かめます）。写真・ファイルの 中身は 保存しません。
 *     利用者には アプリの画面で 保存することを 明記しています。古いログは LOG_KEEP_DAYS（空なら 180日）で 自動で ごみ箱へ。
 *     管理者の会話は 保存しません。AI に とどけるための 会話は これまでどおり 保存も ログ出力も しません。
 *
 * スクリプト プロパティ（＝この GAS の金庫）に入れるもの
 *   APP_TOKEN   : 合言葉（必須。6文字以上。長くて推測されにくいほど安全。アプリの せっていにも 同じものを入れる）
 *   LOG_KEEP_DAYS : 会話ログを 残す日数（任意。空なら 180）
 *   DAILY_LIMIT : 1日の上限回数（任意。空なら 60。無料枠を まもるための ブレーキ）
 *   AI_ORDER    : ためす順番（任意。カンマ区切り。空なら xai,groq,gemini,cerebras,openrouter,mistral,pollinations）
 *   ── AI ごとの APIキー（入れた AI だけが 使われます。ぜんぶ 任意。無料の登録で もらえます）──
 *   XAI_API_KEY        （xAI / Grok）          モデル：XAI_MODEL        （空なら grok-4.7）
 *   GROQ_API_KEY       （Groq。とても はやい）  モデル：GROQ_MODEL       （空なら llama-3.3-70b-versatile）
 *   GEMINI_API_KEY     （Google Gemini）        モデル：GEMINI_MODEL     （空なら gemini-flash-lite-latest）
 *   CEREBRAS_API_KEY   （Cerebras）             モデル：CEREBRAS_MODEL   （空なら llama3.1-8b）
 *   OPENROUTER_API_KEY （OpenRouter の無料枠）   モデル：OPENROUTER_MODEL （空なら openrouter/free）
 *   MISTRAL_API_KEY    （Mistral）              モデル：MISTRAL_MODEL    （空なら mistral-small-latest）
 *   ※ 写真が つくときは、写真が 見られる AI（xAI・Gemini）を 先に ためします。動画・ファイルは 名前と種類だけが 文章で とどきます。
 *   Pollinations は キーが いりません（登録不要。ただし 匿名は 回数が すくなめ）。
 *
 * デプロイ：「デプロイ → 新しいデプロイ → 種類：ウェブアプリ」
 *   次のユーザーとして実行：自分 ／ アクセスできるユーザー：全員  → 出てきた「…/exec」の URL を アプリに入れる
 *   ※ コードを直したら「デプロイを管理 → 編集 → 新バージョン」で 更新します（URL は かわりません）。
 */

var MAX_MESSAGES = 12;     // 一度に 送ってよい 会話の数（新しい順に 12 件まで）
var MAX_CONTENT = 12500;   // 1件の 文字数の 上限（アプリは 4000 文字まで ＋ つけたものの メモ ＋ 文字ファイルの はじめの部分）
var MAX_IMAGES = 4;        // いちどに AI に 見せる 写真の 数
var MAX_IMAGE_CHARS = 320000;   // 写真 1まいの 大きさの 上限（アプリが 小さくして 送ります）
var MAX_BODY = 1600000;    // 受け取る 全体の 大きさの 上限（写真が つくときのため）
var MAX_SYSTEM = 800;      // キャラ設定の 文字数の 上限
var MAX_OUT_TOKENS = 600;  // 答えの 長さの 上限（無料枠を まもる）
var MAX_AUTH_FAILS = 40;   // 合言葉の まちがいが 1日で これを こえたら その日は 受けつけない

function doPost(e) {
  try {
    // ★ アプリ化（PWA）追加分（pwa-extra.gs）：おしらせ板・合言葉セーブ。入れていなくても、AIbot の動きは 変わりません。
    if (typeof pwaxHandle_ === 'function') { var pw = pwaxHandle_(e); if (pw) return pw; }
    // ★ 意見箱（feedback-extra.gs）：匿名の ご意見の受け口。入れていなくても、AIbot の動きは 変わりません。
    if (typeof fbxHandle_ === 'function') { var fb = fbxHandle_(e); if (fb) return fb; }
    // ★ 今日のチャレンジ（daily-extra.gs）：ニックネームだけの ランキング。入れていなくても、AIbot の動きは 変わりません。
    if (typeof dlyxHandle_ === 'function') { var dl = dlyxHandle_(e); if (dl) return dl; }
    // ★ ハブ追加分（hub-extra.gs）：通知・Office書き出し・テスト結果の受け口。action がついているものだけ、ここで渡す。
    //   hub-extra.gs を入れていなくても、AIbot の動きは 変わりません。
    if (typeof hubxParse_ === 'function') {
      var hb = hubxParse_(e);
      if (hb && hubxIsAction_(hb)) return hubxRoute_(hb);
    }
    var props = PropertiesService.getScriptProperties();
    var appToken = props.getProperty('APP_TOKEN');
    if (!appToken || appToken.length < 6) return out_({ ok: false, code: 'setup' });

    var body = parse_(e);
    if (!body) return out_({ ok: false, code: 'input' });

    // 合言葉の たしかめ（まちがいが 多すぎる日は 受けつけない）
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    var day = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyyMMdd');
    var failKey = 'fail_' + day, useKey = 'use_' + day;
    var fails = Number(props.getProperty(failKey) || 0);
    if (fails >= MAX_AUTH_FAILS) { lock.releaseLock(); return out_({ ok: false, code: 'limit' }); }
    if (!same_(String(body.token || ''), appToken)) {
      props.setProperty(failKey, String(fails + 1));
      lock.releaseLock();
      return out_({ ok: false, code: 'auth' });
    }

    // ★ 会話ログ（保存・管理者の閲覧）：AI は 呼ばない。1日の 上限の 回数にも 入れない
    if (body.action === 'aiblog') { lock.releaseLock(); return out_(aiblogRun_(body)); }

    // 1日の 上限
    var limit = Number(props.getProperty('DAILY_LIMIT') || 60);
    var used = Number(props.getProperty(useKey) || 0);
    if (used >= limit) { lock.releaseLock(); return out_({ ok: false, code: 'limit' }); }
    props.setProperty(useKey, String(used + 1));
    cleanOld_(props, day);
    lock.releaseLock();

    // 入力の 整え（長さ・形・役割だけ。ほかの項目は 受けつけない）
    var images = cleanImages_(body.images);
    var system = String(body.system || '').slice(0, MAX_SYSTEM);
    var msgs = Array.isArray(body.messages) ? body.messages.slice(-MAX_MESSAGES) : [];
    var input = [];
    if (system) input.push({ role: 'system', content: system });
    for (var i = 0; i < msgs.length; i++) {
      var m = msgs[i] || {};
      var role = m.role === 'assistant' ? 'assistant' : (m.role === 'user' ? 'user' : '');
      var text = String(m.content || '').slice(0, MAX_CONTENT);
      if (role && text) input.push({ role: role, content: text });
    }
    if (!input.length || input[input.length - 1].role !== 'user') return out_({ ok: false, code: 'input' });

    // AI を じゅんばんに ためす（だめなら つぎへ）
    var r = callChain_(props, input, images);
    if (!r.ok) return out_({ ok: false, code: 'upstream', error: r.error });
    return out_({ ok: true, reply: r.reply, via: r.via });
  } catch (err) {
    try { LockService.getScriptLock().releaseLock(); } catch (_e) {}
    return out_({ ok: false, code: 'error', error: String(err && err.message || err).slice(0, 80) });
  }
}

// ---------------------------------------------------------------- AI の つなぎ（じゅんばんに ためす）
var PROVIDERS_ = {
  xai:        { key: 'XAI_API_KEY',        kind: 'xai',    vision: true, url: 'https://api.x.ai/v1/responses',                                          model: 'XAI_MODEL',        def: 'grok-4.7' },
  groq:       { key: 'GROQ_API_KEY',       kind: 'openai', url: 'https://api.groq.com/openai/v1/chat/completions',                        model: 'GROQ_MODEL',       def: 'llama-3.3-70b-versatile' },
  gemini:     { key: 'GEMINI_API_KEY',     kind: 'openai', vision: true, url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: 'GEMINI_MODEL',   def: 'gemini-flash-lite-latest' },
  cerebras:   { key: 'CEREBRAS_API_KEY',   kind: 'openai', url: 'https://api.cerebras.ai/v1/chat/completions',                            model: 'CEREBRAS_MODEL',   def: 'llama3.1-8b' },
  openrouter: { key: 'OPENROUTER_API_KEY', kind: 'openai', url: 'https://openrouter.ai/api/v1/chat/completions',                          model: 'OPENROUTER_MODEL', def: 'openrouter/free' },
  mistral:    { key: 'MISTRAL_API_KEY',    kind: 'openai', url: 'https://api.mistral.ai/v1/chat/completions',                             model: 'MISTRAL_MODEL',    def: 'mistral-small-latest' },
  pollinations: { key: '',                 kind: 'openai', url: 'https://text.pollinations.ai/openai',                                    model: 'POLLINATIONS_MODEL', def: 'openai' }
};
var DEFAULT_ORDER_ = 'xai,groq,gemini,cerebras,openrouter,mistral,pollinations';
var CHAIN_BUDGET_MS = 32000;   // ぜんぶで これ以上 かかりそうなら あきらめる（アプリ側は 45 秒で あきらめる）

function chainOrder_(props) {
  var raw = String(props.getProperty('AI_ORDER') || DEFAULT_ORDER_);
  var seen = {}, out = [];
  raw.split(',').forEach(function (n) { n = n.replace(/\s+/g, '').toLowerCase(); if (n && PROVIDERS_[n] && !seen[n]) { seen[n] = 1; out.push(n); } });
  return out.length ? out : DEFAULT_ORDER_.split(',');
}

// 写真（data:image/...;base64,...）の 点検：形・大きさ・数だけ ゆるす
function cleanImages_(arr) {
  var out = [];
  if (!Array.isArray(arr)) return out;
  for (var i = 0; i < arr.length && out.length < MAX_IMAGES; i++) {
    var u = String(arr[i] || '');
    if (u.length <= MAX_IMAGE_CHARS && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(u)) out.push(u);
  }
  return out;
}

function callChain_(props, input, images) {
  images = images || [];
  var t0 = Date.now(), errs = [], cache = null;
  try { cache = CacheService.getScriptCache(); } catch (_e) { cache = null; }
  var order = chainOrder_(props);
  if (images.length) {   // 写真が あるときは、写真が 見られる AI を 先に ためす
    var seeing = order.filter(function (n) { return PROVIDERS_[n].vision; }), others = order.filter(function (n) { return !PROVIDERS_[n].vision; });
    order = seeing.concat(others);
  }
  for (var i = 0; i < order.length; i++) {
    var name = order[i], p = PROVIDERS_[name];
    var key = p.key ? props.getProperty(p.key) : '';
    if (p.key && !key) continue;                                          // キーが ない AI は とばす
    if (cache && cache.get('cool_' + name)) { errs.push(name + ':しばらく おやすみ'); continue; }   // さっき だめだった AI は しばらく とばす
    if (Date.now() - t0 > CHAIN_BUDGET_MS) { errs.push('時間ぎれ'); break; }
    var r = callOne_(name, p, key, props, input, images);
    if (r.ok) return { ok: true, reply: r.reply, via: name };
    errs.push(name + ':' + r.error);
    // 残高ぎれ・キーのまちがい・回数ぎれは しばらく あとにする（毎回 むだに 呼ばない）
    if (cache && r.status) { try { cache.put('cool_' + name, '1', (r.status === 401 || r.status === 402 || r.status === 403) ? 900 : (r.status === 429 ? 120 : 30)); } catch (_e) {} }
  }
  return { ok: false, error: (errs.join(' / ') || 'つかえる AI が ありません').slice(0, 220) };
}

// 最後の ユーザーの 発言に、写真を くっつける（見られる AI）／「見られない」メモを たす（見られない AI）
function withImages_(input, images, p) {
  var arr = input.slice(), li = arr.length - 1, last = arr[li], text = String(last.content || '');
  if (!images.length) return arr;
  if (!p.vision) { arr[li] = { role: last.role, content: text + '\n（写真が ' + images.length + 'まい ついていますが、この AI では 中身は 見られません。）' }; return arr; }
  var parts = [{ type: p.kind === 'xai' ? 'input_text' : 'text', text: text || '（写真を 見てください）' }];
  images.forEach(function (u) { parts.push(p.kind === 'xai' ? { type: 'input_image', image_url: u } : { type: 'image_url', image_url: { url: u } }); });
  arr[li] = { role: last.role, content: parts };
  return arr;
}

function callOne_(name, p, key, props, input, images) {
  try {
    var model = props.getProperty(p.model) || p.def;
    var headers = key ? { Authorization: 'Bearer ' + key } : {};
    var msgs = withImages_(input, images || [], p);
    var payload = p.kind === 'xai'
      ? { model: model, input: msgs, store: false, max_output_tokens: MAX_OUT_TOKENS }
      : { model: model, messages: msgs, max_tokens: MAX_OUT_TOKENS, stream: false };
    var res = UrlFetchApp.fetch(p.url, { method: 'post', contentType: 'application/json', headers: headers, payload: JSON.stringify(payload), muteHttpExceptions: true });
    var status = res.getResponseCode(), data = null;
    try { data = JSON.parse(res.getContentText()); } catch (_e) { data = null; }
    if (status < 200 || status >= 300 || !data) {
      var msg = data && data.error ? (data.error.message || data.error) : ('HTTP ' + status);
      return { ok: false, status: status, error: ('HTTP ' + status + ' ' + String(msg)).split(key || '\u0000').join('***').slice(0, 70) };
    }
    var reply = p.kind === 'xai' ? pickText_(data) : pickChat_(data);
    if (name === 'pollinations') reply = cleanAd_(reply);
    if (!reply) return { ok: false, status: 0, error: 'からの こたえ' };
    return { ok: true, reply: reply };
  } catch (err) {
    return { ok: false, status: 0, error: String(err && err.message || err).slice(0, 70) };
  }
}

// OpenAI 形式（chat/completions）の 答えから 文章を 取り出す
function pickChat_(d) {
  var c = d && d.choices && d.choices[0] && d.choices[0].message;
  if (!c) return '';
  var t = c.content;
  if (Array.isArray(t)) t = t.map(function (x) { return x && typeof x.text === 'string' ? x.text : ''; }).join('');
  return String(t || '').trim();
}

// 登録不要の Pollinations の答えの おわりに 宣伝の 1行が つくことが あるので 取りのぞく
function cleanAd_(t) {
  var s = String(t || '').split(/\r?\n/).filter(function (ln) { return !/pollinations/i.test(ln); }).join('\n');
  return s.replace(/\s*\n\s*-{3,}\s*$/, '').trim();
}

// ブラウザで URL を 開いたときの かんたんな 返事（動作確認用。中身は 何も 見せません）
// ---------------------------------------------------------------- 会話ログ（管理者以外の会話を txt で保存・管理者だけが 読める）
var AIBL = {
  FOLDER: 'AIbot-会話ログ',
  SB_URL: 'https://kzrrnuzzvwijujhlbtln.supabase.co',
  SB_KEY: 'sb_publishable_lO7m63Or44b-CIRWfYMcjA_z_WuONpi',   // 公開してよい値（ログインの確認だけに使う）
  TZ: 'Asia/Tokyo',
  MAX_ENTRIES: 6, MAX_TEXT: 6000, MAX_FILE: 400000, READ_MAX: 300000, LIST_MAX: 300, SCAN_MAX: 3000, KEEP_DEFAULT: 180
};

// ログインの合いかぎ（JWT）から「だれか・管理者か」を たしかめる（10分だけ 控える）
function aiblWho_(jwt) {
  jwt = String(jwt || '');
  if (jwt.length < 20 || jwt.length > 4000) return null;
  var key = 'aibw_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, jwt)).slice(0, 40);
  var cache = CacheService.getScriptCache(), hit = cache.get(key);
  if (hit) { try { return JSON.parse(hit); } catch (_e) {} }
  var hd = { Authorization: 'Bearer ' + jwt, apikey: AIBL.SB_KEY };
  var u = UrlFetchApp.fetch(AIBL.SB_URL + '/auth/v1/user', { headers: hd, muteHttpExceptions: true });
  if (u.getResponseCode() !== 200) return null;
  var uj = JSON.parse(u.getContentText()); if (!uj || !uj.id) return null;
  var f = UrlFetchApp.fetch(AIBL.SB_URL + '/rest/v1/rpc/my_ui_flags', { method: 'post', contentType: 'application/json', payload: '{}', headers: hd, muteHttpExceptions: true });
  var fj = null; try { fj = f.getResponseCode() === 200 ? JSON.parse(f.getContentText()) : null; } catch (_e) { fj = null; }
  if (!fj) return null;
  var who = { uid: String(uj.id), admin: fj.is_admin === true };
  cache.put(key, JSON.stringify(who), 600);
  return who;
}

function aiblFolder_() {
  var it = DriveApp.getFoldersByName(AIBL.FOLDER);
  return it.hasNext() ? it.next() : DriveApp.createFolder(AIBL.FOLDER);
}
function aiblSafe_(s, n) { return String(s || '').replace(/[\\\/:*?"<>|\s\u0000-\u001f]/g, '_').slice(0, n || 20) || 'user'; }
function aiblClip_(s, n) { return String(s || '').replace(/\r/g, '').replace(/\u0000/g, '').slice(0, n); }

function aiblogRun_(body) {
  try {
    var who = aiblWho_(body.jwt);
    if (!who) return { ok: false, code: 'login' };
    var op = String(body.op || '');
    if (op === 'add') return aiblAdd_(who, body);
    if (!who.admin) return { ok: false, code: 'admin' };      // ここから先は 管理者だけ
    if (op === 'list') return aiblList_(body);
    if (op === 'read') return aiblRead_(body);
    if (op === 'trash') return aiblTrash_(body);
    return { ok: false, code: 'input' };
  } catch (err) {
    try { LockService.getScriptLock().releaseLock(); } catch (_e) {}
    return { ok: false, code: 'error', error: String(err && err.message || err).slice(0, 80) };
  }
}

function aiblAdd_(who, body) {
  if (who.admin) return { ok: true, saved: 0, skipped: 'admin' };     // 管理者の会話は 保存しない
  var list = Array.isArray(body.entries) ? body.entries.slice(0, AIBL.MAX_ENTRIES) : [];
  var text = '';
  var now = new Date();
  for (var i = 0; i < list.length; i++) {
    var en = list[i] || {}, u = aiblClip_(en.u, AIBL.MAX_TEXT), a = aiblClip_(en.a, AIBL.MAX_TEXT);
    if (!u && !a) continue;
    var ts = Utilities.formatDate(en.t ? new Date(Number(en.t) || now.getTime()) : now, AIBL.TZ, 'yyyy-MM-dd HH:mm:ss');
    text += '[' + ts + '] 経路:' + aiblSafe_(en.path || 'cloud', 8) + '\n';
    if (u) text += 'ユーザー: ' + u + '\n';
    if (a) text += 'AI: ' + a + '\n';
    text += '----------------------------------------\n';
  }
  if (!text) return { ok: true, saved: 0 };
  var uid8 = who.uid.replace(/[^A-Za-z0-9]/g, '').slice(0, 8);
  var day = Utilities.formatDate(now, AIBL.TZ, 'yyyyMMdd');
  var name = day + '_' + aiblSafe_(body.name, 16) + '_' + uid8 + '.txt';
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var folder = aiblFolder_(), it = folder.getFilesByName(name), file = it.hasNext() ? it.next() : null;
    if (!file) {
      file = folder.createFile(name, '■ AIbot 会話ログ（管理者以外の会話・文字だけ）\n■ 利用者: ' + aiblClip_(body.name, 40) + '  ID: ' + who.uid + '\n■ 日付: ' + day + '\n========================================\n', 'text/plain');
    }
    var old = file.getBlob().getDataAsString('UTF-8');
    if (old.length < AIBL.MAX_FILE) file.setContent(old + text);
    aiblClean_();
  } finally { lock.releaseLock(); }
  return { ok: true, saved: list.length };
}

// 古いログを ごみ箱へ（1日1回）
function aiblClean_() {
  var p = PropertiesService.getScriptProperties(), day = Utilities.formatDate(new Date(), AIBL.TZ, 'yyyyMMdd');
  if (p.getProperty('AIBL_CLEAN') === day) return;
  p.setProperty('AIBL_CLEAN', day);
  var keep = Number(p.getProperty('LOG_KEEP_DAYS') || AIBL.KEEP_DEFAULT); if (!(keep >= 1)) keep = AIBL.KEEP_DEFAULT;
  var limit = Utilities.formatDate(new Date(Date.now() - keep * 86400000), AIBL.TZ, 'yyyyMMdd');
  var it = aiblFolder_().getFiles(), n = 0;
  while (it.hasNext() && n < AIBL.SCAN_MAX) { var f = it.next(); n++; var m = /^(\d{8})_/.exec(f.getName()); if (m && m[1] < limit) f.setTrashed(true); }
}

function aiblList_(body) {
  var q = String(body.q || '').slice(0, 40), it = aiblFolder_().getFiles(), rows = [], n = 0;
  while (it.hasNext() && n < AIBL.SCAN_MAX) {
    var f = it.next(); n++;
    var nm = f.getName(); if (!/^\d{8}_.+\.txt$/.test(nm)) continue;
    if (q && nm.indexOf(q) < 0) continue;
    rows.push({ name: nm, size: f.getSize(), updated: f.getLastUpdated().getTime() });
  }
  rows.sort(function (a, b) { return a.name < b.name ? 1 : a.name > b.name ? -1 : 0; });
  return { ok: true, files: rows.slice(0, AIBL.LIST_MAX), total: rows.length };
}
function aiblFind_(name) {
  name = String(name || '');
  if (!/^\d{8}_[^\\\/]+\.txt$/.test(name) || name.length > 120) return null;
  var it = aiblFolder_().getFilesByName(name);
  return it.hasNext() ? it.next() : null;
}
function aiblRead_(body) {
  var f = aiblFind_(body.name); if (!f) return { ok: false, code: 'nofile' };
  var t = f.getBlob().getDataAsString('UTF-8');
  return { ok: true, name: f.getName(), text: t.slice(0, AIBL.READ_MAX), cut: t.length > AIBL.READ_MAX };
}
function aiblTrash_(body) {
  var f = aiblFind_(body.name); if (!f) return { ok: false, code: 'nofile' };
  f.setTrashed(true); return { ok: true };
}

function doGet(e) {
  if (typeof pwaxGet_ === 'function') { var pg = pwaxGet_(e && e.parameter); if (pg) return pg; }   // アプリ化追加分（?action=pwa&op=notice）
  if (typeof dlyxGet_ === 'function') { var dg = dlyxGet_(e && e.parameter); if (dg) return dg; }   // 今日のチャレンジ（?action=daily&op=board）
  if (typeof bgmxGet_ === 'function') { var bg = bgmxGet_(e && e.parameter); if (bg) return bg; }   // ゲームの BGM（Googleドライブの chat保存/game_bgm。?action=bgm&op=list）
  if (typeof hubxGet_ === 'function') { var h = hubxGet_(e && e.parameter); if (h) return h; }   // ハブ追加分（?action=ci など）
  return out_({ ok: true, name: 'AIbot' });
}

function parse_(e) {
  if (!e || !e.postData || !e.postData.contents) return null;
  if (e.postData.contents.length > MAX_BODY) return null;
  try { var o = JSON.parse(e.postData.contents); return o && typeof o === 'object' ? o : null; } catch (_e) { return null; }
}

// 文字列の くらべ（長さが ちがっても 時間が かわらないように）
function same_(a, b) {
  var diff = a.length ^ b.length;
  for (var i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

// xAI（Responses API）の 答えから 文章を 取り出す
function pickText_(d) {
  if (typeof d.output_text === 'string' && d.output_text) return d.output_text.trim();
  var outs = Array.isArray(d.output) ? d.output : [];
  var text = '';
  for (var i = 0; i < outs.length; i++) {
    var c = outs[i] && outs[i].content;
    if (!Array.isArray(c)) continue;
    for (var j = 0; j < c.length; j++) if (c[j] && typeof c[j].text === 'string') text += c[j].text;
  }
  return text.trim();
}

// 古い日の カウンタを 消す
function cleanOld_(props, today) {
  var all = props.getKeys();
  for (var i = 0; i < all.length; i++) {
    var k = all[i];
    if ((k.indexOf('use_') === 0 || k.indexOf('fail_') === 0) && k.split('_')[1] !== today) props.deleteProperty(k);
  }
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
