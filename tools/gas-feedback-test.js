// 意見箱（gas/feedback-extra.gs）の検査：入口の振り分け／検証／回数の制限／ひみつの欄／保存の中身／上限
const fs = require('fs'), vm = require('vm'), path = require('path');
const files = {};          // フォルダ名 -> {ファイル名: 中身}
const cacheStore = {};
function folder(name) {
  files[name] = files[name] || {};
  return {
    getFilesByName(n) { const has = n in files[name]; let used = false; return { hasNext: () => has && !used, next: () => { used = true; return file(name, n); } }; },
    createFile(n, c) { files[name][n] = c; return file(name, n); },
    getFoldersByName(n) { let used = false; return { hasNext: () => !!files['dir:' + n] && !used, next: () => { used = true; return folder(n); } }; },
    createFolder(n) { files['dir:' + n] = 1; return folder(n); }
  };
}
function file(d, n) { return { getBlob: () => ({ getDataAsString: () => files[d][n] }), setContent: (c) => { files[d][n] = c; } }; }
let rootMade = false;
const ctx = {
  console, JSON, Date, Math, parseInt, String, Number, Array, Object, RegExp,
  DriveApp: {
    getFoldersByName: (n) => { let used = false; return { hasNext: () => rootMade && !used, next: () => { used = true; return folder('ROOT'); } }; },
    createFolder: (n) => { rootMade = true; return folder('ROOT'); }
  },
  CacheService: { getScriptCache: () => ({ get: (k) => (k in cacheStore ? cacheStore[k] : null), put: (k, v) => { cacheStore[k] = v; }, remove: (k) => { delete cacheStore[k]; } }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  ContentService: { createTextOutput: (t) => ({ t, setMimeType() { return this; } }), MimeType: { JSON: 1 } },
  Utilities: { formatDate: (d, tz, f) => { const s = new Date(new Date(d).getTime() + 9 * 3600e3).toISOString(); return f === 'yyyy-MM' ? s.slice(0, 7) : f === 'yyyyMMdd' ? s.slice(0, 10).replace(/-/g, '') : s.slice(0, 19); } },
  Logger: { log() {} }
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'gas', 'feedback-extra.gs'), 'utf8'), ctx);
const handle = (o) => { const r = ctx.fbxHandle_({ postData: { contents: typeof o === 'string' ? o : JSON.stringify(o) } }); return r === null ? null : JSON.parse(r.t); };
let ok = 0, ng = 0; const t = (n, c) => { c ? ok++ : (ng++, console.log('NG', n)); };
const dev = (i) => 'device-' + String(i).padStart(4, '0');
const good = (i, over) => Object.assign({ action: 'feedback', op: 'put', dev: dev(i), cat: 'idea', app: 'game', lang: 'ja', text: 'ゲームに ランキングが ほしいです！' }, over || {});
const saved = () => { const d = files['意見箱']; const k = d ? Object.keys(d) : []; return k.length ? JSON.parse(d[k[0]]) : []; };

t('他の action は null（AIbot に まかせる）', handle({ action: 'pwa', op: 'notice' }) === null && handle({ action: 'sync' }) === null);
t('JSON でないものは null', handle('hello') === null && handle('{"x":1}') === null);
t('大きすぎる本文は null', ctx.fbxHandle_({ postData: { contents: '{"action":"feedback","text":"' + 'a'.repeat(9000) + '"}' } }) === null);
t('ping', handle({ action: 'feedback', op: 'ping' }).ok === true);
t('不明な op', handle({ action: 'feedback', op: 'zzz' }).ok === false);
let r = handle(good(1)); t('ふつうに 保存できる', r.ok === true && saved().length === 1);
const x = saved()[0]; t('保存の中身：種類・アプリ・言語・本文だけ（端末IDは 保存しない）', x.cat === 'idea' && x.app === 'game' && x.lang === 'ja' && x.text.indexOf('ランキング') >= 0 && !JSON.stringify(x).includes('device-'));
t('短すぎは 拒否', handle(good(2, { text: 'あ' })).message === 'too_short');
t('空白だけは 拒否', handle(good(2, { text: '      ' })).message === 'too_short');
t('長すぎは 600字で切る', (handle(good(3, { text: 'あ'.repeat(2000) })), saved()[saved().length - 1].text.length === 600));
t('端末IDが 不正は 拒否', handle(good(4, { dev: 'a' })).message === 'bad_device' && handle(good(4, { dev: '../../x y z!!' })).message === 'bad_device');
t('種類・アプリ・言語が 不正なら 既定値に', (handle(good(5, { cat: 'evil', app: '../x', lang: 'xx' })), (() => { const y = saved()[saved().length - 1]; return y.cat === 'other' && y.app === 'chat' && y.lang === 'ja'; })()));
t('制御文字は 取りのぞく', (handle(good(6, { text: 'ひどい\u0000\u0007バグです\u001b' })), saved()[saved().length - 1].text === 'ひどいバグです'));
const n0 = saved().length;
r = handle(good(7, { hp: 'http://spam' })); t('ひみつの欄に 文字があれば 受けとったふりをして 捨てる', r.ok === true && saved().length === n0);
handle(good(8)); r = handle(good(8)); t('同じ端末は 1分に 1回', r.ok === false && r.message === 'rate_device');
// 1日の上限（端末ごと）：分の制限を 外して 数える
let allowed = 1; for (let i = 0; i < 20; i++) { Object.keys(cacheStore).forEach((k) => { if (k.startsWith('fbx:m:')) delete cacheStore[k]; }); if (handle(good(9)).ok) allowed++; }
t('同じ端末は 1日に 10回まで（' + allowed + '）', allowed - 1 <= 10 && allowed - 1 >= 9);
// 全体の1分の上限
Object.keys(cacheStore).forEach((k) => delete cacheStore[k]);
let pass = 0; for (let i = 0; i < 80; i++) { if (handle(good(100 + i)).ok) pass++; }
t('全体で 1分に 60件まで（' + pass + '）', pass === 60);
// 月ファイルの上限
Object.keys(cacheStore).forEach((k) => delete cacheStore[k]);
const fname = Object.keys(files['意見箱'])[0]; files['意見箱'][fname] = JSON.stringify(new Array(2000).fill({ id: 'a' }));
t('ファイルが いっぱいなら 受けつけない', handle(good(300)).message === 'full');
t('エラーは JSON で返る（例外を出さない）', (() => { const bad = ctx.fbxHandle_({ postData: { contents: '{"action":"feedback","op":"put","dev":"device-0001","text":"あああああああ","cat":' + '1}' } }); return bad !== null; })());
console.log(ng ? 'NG ' + ng + ' ／ OK ' + ok : 'OK（' + ok + '件）');
process.exit(ng ? 1 : 0);
