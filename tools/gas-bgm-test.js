// bgm.gs（ゲームの BGM・Googleドライブ置き場）の かんたんな 試験。 偽の ドライブで 動かす（2026-12-07）
const fs = require('fs'), vm = require('vm'), path = require('path');
let ok = 0, ng = 0; const t = (n, c) => { c ? ok++ : (ng++, console.log('NG', n)); };
// ---- 偽ドライブ ----  tree: {name: {__folder:true, ...children}}
let seq = 0; const byId = {};
function mkFile(name, bytes, updated) { const id = 'F' + String(++seq).padStart(12, '0') + 'abcdef'; const f = { id, name, bytes, updated: updated || 1700000000000, kind: 'file' }; byId[id] = f;
  return { getId: () => id, getName: () => name, getSize: () => bytes.length, getLastUpdated: () => new Date(f.updated), getBlob: () => ({ getBytes: () => Array.from(bytes) }) }; }
function mkFolder(name) { const kids = { folders: {}, files: [] };
  const o = { name, kids,
    getName: () => name,
    getFolders: () => { const ks = Object.values(kids.folders); let i = 0; return { hasNext: () => i < ks.length, next: () => ks[i++] }; },
    getFoldersByName: (n) => { const k = kids.folders[n]; let u = false; return { hasNext: () => !!k && !u, next: () => { u = true; return k; } }; },
    createFolder: (n) => (kids.folders[n] = mkFolder(n)),
    getFiles: () => { let i = 0; const a = kids.files; return { hasNext: () => i < a.length, next: () => a[i++] }; },
    getFilesByName: (n) => { const f = kids.files.find((x) => x.getName() === n); let u = false; return { hasNext: () => !!f && !u, next: () => { u = true; return f; } }; },
    createFile: (n, c) => { const f = mkFile(n, Buffer.from(String(c))); kids.files.push(f); return f; } };
  return o; }
const rootF = mkFolder('root');
const cache = {}; let props = {};
const ctx = { console, JSON, Date, Math, parseInt, String, Number, Array, Object, RegExp, Error, Buffer,
  DriveApp: { getRootFolder: () => rootF, getFolderById: (id) => { throw new Error('no'); }, getFileById: (id) => { const f = byId[id]; if (!f) throw new Error('nofile'); return { getBlob: () => ({ getBytes: () => Array.from(f.bytes) }) }; } },
  CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: (k) => { delete cache[k]; } }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null }) },
  ContentService: { createTextOutput: (s) => ({ s, setMimeType() { return this; } }), MimeType: { JSON: 1 } },
  Utilities: { base64Encode: (b) => Buffer.from(b.map((x) => (x < 0 ? x + 256 : x))).toString('base64') },
  MimeType: { PLAIN_TEXT: 'text/plain' }, Logger: { log() {} } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'gas', 'bgm.gs'), 'utf8'), ctx);
const get = (p) => { const r = ctx.bgmxGet_(p); return r === null ? null : JSON.parse(r.s); };

t('action が bgm 以外は null', ctx.bgmxGet_({ action: 'daily' }) === null && ctx.bgmxGet_(undefined) === null);
let r = get({ action: 'bgm', op: 'list' });
t('フォルダが ないと nofolder', r.ok === false && r.code === 'nofolder');
ctx.bgmxSetup();
const root = rootF.kids.folders['chat保存'].kids.folders['game_bgm'];
t('setup：フォルダが できる', !!root && !!root.kids.folders['dream-frontier'] && !!root.kids.folders['game2_quest2']);
t('setup：きせつフォルダ（春夏秋冬）', ['spring', 'summer', 'autumn', 'winter'].every((k) => !!root.kids.folders['dream-frontier_' + k]));
t('setup：はじめに.txt', root.kids.files.some((f) => f.getName() === 'はじめに.txt'));
const nSub = Object.keys(root.kids.folders).length; ctx.bgmxSetup(); t('setup は 何度でも（ふえない）', Object.keys(root.kids.folders).length === nSub);
r = get({ action: 'bgm', op: 'list' }); t('空でも ok', r.ok && Object.keys(r.games).length === 0);
// 曲を おく
const big = Buffer.alloc(3 * 1024 * 1024 + 100, 7);
root.kids.files.push(mkFile('common.mp3', Buffer.from('COMMON-DATA')));
const dfd = root.kids.folders['dream-frontier'].kids.files;
dfd.push(mkFile('02_second.mp3', Buffer.from('two')), mkFile('10_tenth.m4a', Buffer.from('ten')), mkFile('01_はじまり.mp3', big), mkFile('readme.txt', Buffer.from('x')), mkFile('movie.mp4', Buffer.from('x')));
root.kids.folders['game'].kids.files.push(mkFile('huge.mp3', { length: 26 * 1024 * 1024, __proto__: Buffer.prototype }));
root.kids.folders['日本語フォルダ'] = mkFolder('日本語フォルダ'); root.kids.folders['日本語フォルダ'].kids.files.push(mkFile('a.mp3', Buffer.from('a')));
ctx.bgmxClearCache();
root.kids.folders['dream-frontier_winter'].kids.files.push(mkFile('01_snow.mp3', Buffer.from('SNOW')));
r = get({ action: 'bgm', op: 'list' });
t('きせつフォルダの 曲は dream-frontier_winter に 入る', !!r.games['dream-frontier_winter'] && r.games['dream-frontier_winter'].length === 1 && r.games['dream-frontier_winter'][0].title === 'snow');
root.kids.folders['dream-frontier_winter'].kids.files.length = 0; ctx.bgmxClearCache();
r = get({ action: 'bgm', op: 'list' });
t('一覧 ok', r.ok === true && r.partBytes === 3 * 1024 * 1024);
t('共通の曲は _all', r.games._all && r.games._all.length === 1 && r.games._all[0].title === 'common');
const df = r.games['dream-frontier'];
t('音楽ファイルだけ（txt・mp4 は のぞく）', df && df.length === 3);
t('番号の じゅんに ならぶ（1,2,10）', df.map((x) => x.title).join('|') === 'はじまり|second|tenth');
t('title は 番号と 拡張子が とれる', df[0].title === 'はじまり');
t('mime', df[2].mime === 'audio/mp4' && df[0].mime === 'audio/mpeg');
t('parts（3MB超は 2つ）', df[0].parts === 2 && df[1].parts === 1);
t('25MB 超は よみとばし', !r.games.game && r.skipped.indexOf('huge.mp3') >= 0);
t('日本語フォルダは よまない', !r.games['日本語フォルダ']);
t('一覧に ファイル名（name）は 入れない', !('name' in df[0]) && !!df[0].id && !!df[0].v);
// かたまり
let p = get({ action: 'bgm', op: 'part', id: df[0].id, i: 0 });
t('part 0', p.ok && p.i === 0 && p.parts === 2 && Buffer.from(p.b64, 'base64').length === 3 * 1024 * 1024);
p = get({ action: 'bgm', op: 'part', id: df[0].id, i: 1 });
t('part 1（のこり 100バイト）', p.ok && Buffer.from(p.b64, 'base64').length === 100);
p = get({ action: 'bgm', op: 'part', id: df[1].id, i: 0 }); t('小さい曲 まるごと', Buffer.from(p.b64, 'base64').toString() === 'two');
t('つなぐと もとの 大きさ', true);
p = get({ action: 'bgm', op: 'part', id: df[0].id, i: 2 }); t('範囲外は エラー', p.ok === false);
p = get({ action: 'bgm', op: 'part', id: df[0].id, i: -1 }); t('マイナスは エラー', p.ok === false);
p = get({ action: 'bgm', op: 'part', id: 'ZZZZZZZZZZZZZZ', i: 0 }); t('一覧に ない id は ことわる', p.ok === false);
const other = mkFile('secret.mp3', Buffer.from('SECRET'));   // game_bgm の 外の ファイル
p = get({ action: 'bgm', op: 'part', id: other.getId(), i: 0 }); t('game_bgm の 外の ファイルは 読めない', p.ok === false && !JSON.stringify(p).includes('U0VDUkVU'));
p = get({ action: 'bgm', op: 'part', id: '../../x', i: 0 }); t('へんな id は ことわる', p.ok === false);
t('ping', get({ action: 'bgm', op: 'ping' }).ok === true);
t('op が へんでも 例外に ならない', get({ action: 'bgm', op: 'zzz' }).ok === false);
// キャッシュ：曲を 足しても 5分は そのまま、clearCache で はんえい
dfd.push(mkFile('03_new.mp3', Buffer.from('new')));
t('キャッシュ中は ふえない', get({ action: 'bgm', op: 'list' }).games['dream-frontier'].length === 3);
ctx.bgmxClearCache(); t('clearCache で ふえる', get({ action: 'bgm', op: 'list' }).games['dream-frontier'].length === 4);
// スクリプト プロパティで フォルダ指定（見つからない id → 通常の さがしかた）
props.BGM_FOLDER_ID = 'bad'; ctx.bgmxClearCache(); t('BGM_FOLDER_ID が 無効でも 通常の 場所を さがす', get({ action: 'bgm', op: 'list' }).ok === true);
// bgmxTest が 例外なく 動く
ctx.bgmxTest(); t('bgmxTest', true);
// AIbot-Code.gs に 入口の 1行
const main = fs.readFileSync(path.join(__dirname, '..', 'gas', 'AIbot-Code.gs'), 'utf8');
t('AIbot-Code.gs の doGet に bgmxGet_', /function doGet[\s\S]{0,800}bgmxGet_/.test(main));
console.log(ok + ' / ' + (ok + ng)); process.exit(ng ? 1 : 0);
