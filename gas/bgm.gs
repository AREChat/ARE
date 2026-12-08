/*
 * ⚠ 消さないでください（DO NOT DELETE）
 * このファイルは GitHub から削除・移動・名前変更をしないでください。
 * 理由：Google Apps Script（GAS）の元ファイル（正本）です。Apps Script へは手で貼ってデプロイするので、ここが無くなると 更新・復元・テストができません。
 * 消してしまったときは、git の履歴から戻せます（git log --diff-filter=D -- <このファイルのパス>）。
 */
/**
 * ゲームの BGM（Googleドライブ置き場）― 「AIbot」の GAS に、あとから つけたすファイル（bgm.gs）
 *
 * ★ AIbot-Code.gs の動きは そのまま変わりません（doGet に 1行 ふえます）。Supabase は まったく 使いません。合言葉（APP_TOKEN・xAI）も 使いません。
 *
 * 置き場所（あなたが 自分で ファイルを おきます。このコードは「読むだけ」で、ファイルを 消したり 書きかえたり しません）
 *   マイドライブ ＞ chat保存 ＞ game_bgm ＞ ゲームごとの フォルダ ＞ 曲（mp3 / m4a / ogg / wav など）
 *     game_bgm\                 ← ここに 直接 おいた 曲は「どのゲームでも つかう 共通の曲」（ゲーム専用の曲が ない ゲームで ながれます）
 *     game_bgm\dream-frontier\  ← ドリーム・フロンティア専用（通年の曲）
 *     game_bgm\dream-frontier_spring\ ／ _summer ／ _autumn ／ _winter ← 📅 ひづけの きせつの 曲（通年の 曲と まぜて ながれる）
 *     game_bgm\game\            ← ARE QUEST（クエスト1）専用     …… など。フォルダ名の 一覧は 下の BGMX_GAMES か、bgmxSetup() が 作る 「はじめに.txt」を 見てください
 *   ・1つの フォルダに 曲を 何曲 おいても OK。名前の じゅんばんに つづけて ながれます（01_はじまり.mp3 → 02_… と 番号を つけると 並びを 決められます）。
 *   ・曲が 1つも ない ゲームは、いままでの BGM が そのまま ながれます。
 *   ・1曲 25MB まで（これより 大きい 曲は 読みとばします）。
 *
 * オフライン（電波が ない所）でも ながれる しくみ
 *   ・ゲームを 開いて ネットに つながっている あいだに、曲を ブラウザ（IndexedDB）に ほぞんします。つぎからは 電波が なくても ほぞんした曲が ながれます。
 *   ・曲を 入れかえたら（ドライブの ファイルの 更新日が かわったら）、つぎに ネットに つながった ときに じどうで 入れかえます。
 *
 * 使い方
 *   1) AIbot の スクリプトエディタで「＋」→「スクリプト」→ 名前を bgm にして、このコード全部を貼る → 保存
 *   2) AIbot-Code.gs を gas/AIbot-Code.gs の新しい版に 貼りかえる（doGet に 3行 ふえています）
 *   3) 関数の選び（上の プルダウン）で「bgmxSetup」を選んで ▶ 実行 → 権限の確認は「許可」
 *        → ドライブに「chat保存 ＞ game_bgm」と ゲームごとの 空フォルダが できます（もう あれば そのまま つかいます）
 *   4) 曲を ドライブの フォルダに おく（パソコンの Google ドライブ（G:）から コピー するのが 一番 ラクです）
 *   5) 「デプロイ」→「デプロイを管理」→ えんぴつ → バージョン「新バージョン」→「デプロイ」（URL は かわりません）
 *   6) うまく いったか 見る：関数「bgmxTest」を 実行 → 「実行ログ」に ゲームごとの 曲の 数が 出ます
 *      （ブラウザで <GASのURL>?action=bgm&op=list を 開いても 見られます）
 *
 * ひとことメモ
 *   ・曲を 足したあと、ゲーム側に 出るまで 最大 5分（一覧を 控えて いるため）。すぐ 見たい ときは bgmxClearCache() を 実行。
 *   ・曲は「リンクを 知っている 人」にも しなくて いい です（ドライブの ファイルは 非公開のまま、この GAS が 読んで 渡します）。
 *   ・ただし この GAS の URL を 知っている 人は、game_bgm の 中の 曲だけ 聞けます（ほかの ドライブの ファイルは 読めません）。
 */
var BGMX = {
  PATH: ['chat保存', 'game_bgm'],       // マイドライブの 下の 場所
  PART_BYTES: 3 * 1024 * 1024,          // 1回の 通信で わたす 大きさ（3MB）
  MAX_FILE: 25 * 1024 * 1024,           // 1曲の 上限
  MAX_FILES: 600,                       // 全部で 何曲まで 一覧に のせるか
  LIST_CACHE_SEC: 300,                  // 一覧を 控える 秒（曲を 足したら 5分以内に 反映）
  CACHE_KEY: 'bgmx_list_v1',
  EXT: /\.(mp3|m4a|aac|ogg|oga|opus|wav|webm)$/i,
  MIME: { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', wav: 'audio/wav', webm: 'audio/webm' }
};

// ゲームごとの フォルダ名（ゲームの 場所の フォルダ名と おなじ。 game2/quest2 は game2_quest2 のように「_」でつなぐ）
var BGMX_GAMES = [
  ['game', 'ARE QUEST（クエスト1）'],
  ['game2', 'ARE QUEST 2・3 の えらぶ画面'],
  ['game2_quest2', 'ARE QUEST 2'],
  ['game2_quest3', 'ARE QUEST 3'],
  ['game4', 'ゲーム4の 入口'],
  ['game4_starweaver', '星紡ぎの旅人'],
  ['game4_card', 'ARE CARD'],
  ['game5', 'ゲーム5の 入口'],
  ['game5_blocks', 'ARE BLOCKS'],
  ['game5_play', 'ゲーム5（プレイ画面）'],
  ['game6', '推理ゲーム'],
  ['game7', 'OFFLINE PARADISE'],
  ['game8', 'GAME8'],
  ['game9', 'AREshoot'],
  ['game10', 'ループ・ラボ'],
  ['game11', 'ARE 前代未聞ラボ'],
  ['game12', 'AREUSO'],
  ['game13', '20歳の冒険'],
  ['game14', '人気者になろう'],
  ['game15', 'ポコポコ太鼓'],
  ['dream-frontier', 'ドリーム・フロンティア（通年の曲）'],
  ['dream-frontier_spring', 'ドリーム・フロンティア 春（📅 ひづけが 春の とき）'],
  ['dream-frontier_summer', 'ドリーム・フロンティア 夏'],
  ['dream-frontier_autumn', 'ドリーム・フロンティア 秋'],
  ['dream-frontier_winter', 'ドリーム・フロンティア 冬']
];

// ============================================================
//  入口（AIbot-Code.gs の doGet から 呼ばれます）
//    ?action=bgm&op=list                  … 曲の 一覧（ゲームごと）
//    ?action=bgm&op=part&id=…&i=0         … 曲の i番目の かたまり（base64）
//    ?action=bgm&op=ping                  … どの版が 動いているか
//  ほかの action は null を 返して、AIbot-Code.gs の ほかの 処理に まかせる
// ============================================================
function bgmxGet_(params) {
  if (!params || String(params.action || '') !== 'bgm') return null;
  try {
    var op = String(params.op || 'list');
    if (op === 'list') return bgmxOut_(bgmxList_());
    if (op === 'part') return bgmxOut_(bgmxPart_(String(params.id || ''), parseInt(params.i, 10)));
    if (op === 'ping') return bgmxOut_({ ok: true, name: 'bgm', version: '2026-12-07', features: ['list', 'part'] });
    return bgmxOut_({ ok: false, message: 'bad op' });
  } catch (err) {
    return bgmxOut_({ ok: false, message: String(err && err.message ? err.message : err).slice(0, 200) });
  }
}

function bgmxOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ============================================================
//  置き場の フォルダ
// ============================================================
function bgmxRoot_(create) {
  var props = PropertiesService.getScriptProperties();
  var fid = props.getProperty('BGM_FOLDER_ID');           // 手で 決めたい とき（スクリプト プロパティ BGM_FOLDER_ID に フォルダIDを 入れる）
  if (fid) { try { return DriveApp.getFolderById(fid); } catch (e) { /* 下で さがす */ } }
  var cur = DriveApp.getRootFolder();
  for (var i = 0; i < BGMX.PATH.length; i++) {
    var it = cur.getFoldersByName(BGMX.PATH[i]);
    if (it.hasNext()) { cur = it.next(); continue; }
    if (!create) return null;
    cur = cur.createFolder(BGMX.PATH[i]);
  }
  return cur;
}

function bgmxTrackName_(fileName) {
  return String(fileName).replace(/\.[A-Za-z0-9]+$/, '').replace(/^\s*\d{1,3}\s*[_\-.\s)）]\s*/, '').trim() || String(fileName);
}

function bgmxNatural_(a, b) {
  var x = a.name.toLowerCase(), y = b.name.toLowerCase();
  var rx = x.match(/^(\d+)/), ry = y.match(/^(\d+)/);
  if (rx && ry && Number(rx[1]) !== Number(ry[1])) return Number(rx[1]) - Number(ry[1]);
  return x < y ? -1 : (x > y ? 1 : 0);
}

function bgmxScan_(folder, out, skipped) {
  var arr = [];
  var it = folder.getFiles();
  while (it.hasNext() && out.count < BGMX.MAX_FILES) {
    var f = it.next();
    var name = f.getName();
    var m = BGMX.EXT.exec(name);
    if (!m) continue;
    var size = f.getSize();
    if (size <= 0) continue;
    if (size > BGMX.MAX_FILE) { skipped.push(name); continue; }
    out.count++;
    var ext = m[1].toLowerCase();
    arr.push({
      id: f.getId(),
      name: name,
      title: bgmxTrackName_(name),
      size: size,
      parts: Math.ceil(size / BGMX.PART_BYTES),
      v: f.getLastUpdated().getTime(),
      mime: BGMX.MIME[ext] || 'audio/mpeg'
    });
  }
  arr.sort(bgmxNatural_);
  return arr;
}

// 一覧：{ ok, partBytes, games: { '_all': [...], 'dream-frontier': [...], ... } }
function bgmxIndex_() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get(BGMX.CACHE_KEY);
  if (hit) { try { return JSON.parse(hit); } catch (e) { /* 作りなおす */ } }
  var root = bgmxRoot_(false);
  if (!root) return { ok: false, code: 'nofolder', message: 'chat保存/game_bgm が 見つかりません。bgmxSetup を 実行してください。' };
  var out = { count: 0 }, skipped = [], games = {};
  var common = bgmxScan_(root, out, skipped);
  if (common.length) games['_all'] = common;
  var fit = root.getFolders();
  while (fit.hasNext() && out.count < BGMX.MAX_FILES) {
    var fo = fit.next();
    var key = String(fo.getName()).trim();
    if (!/^[A-Za-z0-9_\-]{1,40}$/.test(key)) continue;           // ゲーム名の フォルダだけ（日本語名などは 読みとばす）
    var list = bgmxScan_(fo, out, skipped);
    if (list.length) games[key] = list;
  }
  var res = { ok: true, partBytes: BGMX.PART_BYTES, games: games, total: out.count, skipped: skipped.slice(0, 20), at: new Date().getTime() };
  try { cache.put(BGMX.CACHE_KEY, JSON.stringify(res), BGMX.LIST_CACHE_SEC); } catch (e) { /* 大きすぎる ときは 控えない */ }
  return res;
}

function bgmxList_() {
  var r = bgmxIndex_();
  if (!r.ok) return r;
  // クライアントに わたす 形（ファイルの 名前の 拡張子つきの name は わたさない。title だけ）
  var games = {};
  Object.keys(r.games).forEach(function (k) {
    games[k] = r.games[k].map(function (t) { return { id: t.id, title: t.title, size: t.size, parts: t.parts, v: t.v, mime: t.mime }; });
  });
  return { ok: true, partBytes: r.partBytes, games: games, total: r.total, skipped: r.skipped || [], at: r.at };
}

// i番目の かたまり。「game_bgm の 中の 曲」だけ 渡す（一覧に ない id は ことわる → ドライブの ほかの ファイルは 読めない）
function bgmxPart_(id, i) {
  if (!/^[A-Za-z0-9_\-]{10,80}$/.test(id) || !(i >= 0)) throw new Error('bad request');
  var r = bgmxIndex_();
  if (!r.ok) return r;
  var found = null;
  Object.keys(r.games).forEach(function (k) { r.games[k].forEach(function (t) { if (t.id === id) found = t; }); });
  if (!found) throw new Error('not found');
  var start = i * BGMX.PART_BYTES;
  if (start >= found.size) throw new Error('bad part');
  var bytes = DriveApp.getFileById(id).getBlob().getBytes();
  if (start >= bytes.length) throw new Error('bad part');
  return { ok: true, i: i, parts: found.parts, v: found.v, b64: Utilities.base64Encode(bytes.slice(start, Math.min(bytes.length, start + BGMX.PART_BYTES))) };
}

// ============================================================
//  手で 実行する 関数（スクリプトエディタの ▶ 実行）
// ============================================================
// 最初に 1回：フォルダと「はじめに.txt」を つくる（すでに あれば そのまま。曲は さわりません）
function bgmxSetup() {
  var root = bgmxRoot_(true);
  var made = [];
  BGMX_GAMES.forEach(function (g) {
    var it = root.getFoldersByName(g[0]);
    if (!it.hasNext()) { root.createFolder(g[0]); made.push(g[0]); }
  });
  var guide = 'はじめに.txt';
  if (!root.getFilesByName(guide).hasNext()) {
    var lines = [
      'ゲームの BGM 置き場（ARE）',
      '',
      '■ おきかた',
      '  ・このフォルダ（game_bgm）に 直接 おいた 曲 … どのゲームでも つかう 共通の曲（ゲーム専用の曲が ない ゲームで ながれます）',
      '  ・ゲームごとの フォルダに おいた 曲 … その ゲームだけで ながれます',
      '  ・曲は mp3 / m4a / ogg / wav など。1曲 25MB まで。何曲 おいても OK（名前の じゅんに つづけて ながれます。01_ 02_ と 番号を つけると 並びを 決められます）',
      '  ・曲が 1つも ない ゲームは、いままでの BGM が ながれます',
      '  ・曲を 足したり 入れかえたら、5分ほどで ゲームに はんえい されます。電波が ある ときに 自動で 端末に ほぞん → つぎからは オフラインでも ながれます',
      '',
      '■ フォルダの 名前（かならず この名前で）'
    ];
    BGMX_GAMES.forEach(function (g) { lines.push('  ' + g[0] + '   … ' + g[1]); });
    root.createFile(guide, lines.join('\n'), MimeType.PLAIN_TEXT);
  }
  bgmxClearCache();
  Logger.log('できました。root=' + root.getName() + ' / 新しく つくった フォルダ: ' + (made.length ? made.join(', ') : 'なし（もう ありました）'));
  Logger.log('つぎは 曲を おいて「デプロイを管理」→ 新バージョン → デプロイ。');
}

// うまく 読めるか 見る（実行ログに 出ます）
function bgmxTest() {
  bgmxClearCache();
  var r = bgmxIndex_();
  if (!r.ok) { Logger.log('NG: ' + r.message); return; }
  var keys = Object.keys(r.games);
  Logger.log('OK 曲の 合計: ' + r.total + ' / フォルダ数: ' + keys.length);
  keys.forEach(function (k) {
    Logger.log('  ' + (k === '_all' ? '（共通）' : k) + ' : ' + r.games[k].length + '曲  ' + r.games[k].map(function (t) { return t.title + '(' + Math.round(t.size / 1024) + 'KB)'; }).join(' / '));
  });
  if (r.skipped && r.skipped.length) Logger.log('大きすぎて 読みとばした曲: ' + r.skipped.join(', '));
  // 1曲 目の 1かたまりを 取れるか
  if (keys.length) {
    var t = r.games[keys[0]][0], p = bgmxPart_(t.id, 0);
    Logger.log('かたまり取得 OK: ' + t.title + ' / base64 ' + p.b64.length + ' 文字');
  }
}

function bgmxClearCache() {
  CacheService.getScriptCache().remove(BGMX.CACHE_KEY);
}
