// 今日のチャレンジ（gas/daily-extra.gs）の検査：入口／ニックネーム／ありえない記録／1日1回／順位／ランキングの形／上限／キャッシュ
const fs = require('fs'), vm = require('vm'), path = require('path'), crypto = require('crypto');
const files = {}, cacheStore = {};
function folder(name) {
  files[name] = files[name] || {};
  return {
    getFilesByName(n) { const has = n in files[name]; let used = false; return { hasNext: () => has && !used, next: () => { used = true; return file(name, n); } }; },
    createFile(n, c) { files[name][n] = c; return file(name, n); },
    getFoldersByName(n) { let used = false; return { hasNext: () => !!files['dir:' + n] && !used, next: () => { used = true; return folder(n); } }; },
    createFolder(n) { files['dir:' + n] = 1; return folder(n); }
  };
}
let reads = 0;
function file(d, n) { return { getBlob: () => ({ getDataAsString: () => { reads++; return files[d][n]; } }), setContent: (c) => { files[d][n] = c; } }; }
let rootMade = false;
const ctx = {
  console, JSON, Date, Math, parseInt, String, Number, Array, Object, RegExp, isFinite,
  DriveApp: { getFoldersByName: () => { let used = false; return { hasNext: () => rootMade && !used, next: () => { used = true; return folder('ROOT'); } }; }, createFolder: () => { rootMade = true; return folder('ROOT'); } },
  CacheService: { getScriptCache: () => ({ get: (k) => (k in cacheStore ? cacheStore[k] : null), put: (k, v) => { cacheStore[k] = v; }, remove: (k) => { delete cacheStore[k]; } }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  ContentService: { createTextOutput: (t) => ({ t, setMimeType() { return this; } }), MimeType: { JSON: 1 } },
  Utilities: {
    DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 },
    computeDigest: (a, s) => [...crypto.createHash('sha256').update(s).digest()].map((b) => (b > 127 ? b - 256 : b)),
    formatDate: (d, tz, f) => new Date(new Date(d).getTime() + 9 * 3600e3).toISOString().slice(0, 10).replace(/-/g, '')
  },
  Logger: { log() {} }
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'gas', 'daily-extra.gs'), 'utf8'), ctx);
const handle = (o) => { const r = ctx.dlyxHandle_({ postData: { contents: typeof o === 'string' ? o : JSON.stringify(o) } }); return r === null ? null : JSON.parse(r.t); };
let ok = 0, ng = 0; const t = (n, c) => { c ? ok++ : (ng++, console.log('NG', n)); };
const day = ctx.dlyxDay_();
const dev = (i) => 'device-' + String(i).padStart(5, '0');
const sub = (i, over) => handle(Object.assign({ action: 'daily', op: 'submit', day, dev: dev(i), nick: 'たろう', ms: 30000, miss: 0 }, over || {}));

t('他の action は null', handle({ action: 'feedback' }) === null && handle({ action: 'pwa' }) === null);
t('JSON でないものは null', handle('hello') === null);
t('ping', handle({ action: 'daily', op: 'ping' }).ok === true);
let b = handle({ action: 'daily', op: 'board' });
t('最初のランキングは 空・種は 日づけ', b.ok && b.total === 0 && b.top.length === 0 && b.seed === 'ARE-' + day && b.day === day);
let r = sub(1, { ms: 30000, miss: 2 });
t('のせられる（点数＝時間＋まちがい×3秒）', r.ok && r.rank === 1 && r.total === 1 && r.score === 36000);
t('同じ端末は その日 1回だけ', sub(1, { ms: 20000 }).message === 'already');
r = sub(2, { ms: 25000 }); t('速い人は 1位になる', r.ok && r.rank === 1 && r.total === 2);
r = sub(3, { ms: 40000 }); t('おそい人は 3位', r.rank === 3);
t('日づけがちがうと 拒否', sub(4, { day: '20200101' }).message === 'wrong_day');
t('速すぎは 拒否', sub(5, { ms: 3000 }).message === 'bad_score');
t('おそすぎは 拒否', sub(5, { ms: 2000000 }).message === 'bad_score');
t('まちがい回数が多すぎは 拒否', sub(5, { miss: 999 }).message === 'bad_score');
t('負・NaN・文字列は 拒否', sub(5, { ms: -1 }).message === 'bad_score' && sub(5, { ms: 'abc' }).message === 'bad_score' && sub(5, { miss: -3 }).message === 'bad_score');
t('端末IDが 不正は 拒否', sub(5, { dev: 'x' }).message === 'bad_device');
for (const bad of ['', '   ', 'あ'.repeat(13), 'http://x.com', 'a@b.c', '090123456789', 'ころす', 'F U C K', 'ｗｗｗ.example.jp']) {
  t('ニックネーム拒否：' + JSON.stringify(bad).slice(0, 20), sub(6, { nick: bad }).message === 'bad_nick');
}
r = sub(7, { nick: '  はなこ\u0000 ちゃん ' }); t('ニックネームは 整えて のせる（空白・制御文字）', r.ok);
b = handle({ action: 'daily', op: 'board' });
t('キャッシュがあるうちは 古い（60秒）…のせた直後は 作り直される', b.total === 4 && b.top.map((x) => x.n).includes('はなこ ちゃん'));
t('ランキングの形：n・s・ms・miss だけ（端末の目印は 出さない）', b.top.every((x) => Object.keys(x).sort().join() === 'miss,ms,n,s') && !JSON.stringify(b).includes('device-'));
t('順位は 点数の小さい順', b.top.every((x, i, a) => i === 0 || a[i - 1].s <= x.s));
const r0 = reads; handle({ action: 'daily', op: 'board' }); handle({ action: 'daily', op: 'board' });
t('キャッシュ：続けて読んでも ドライブを 読まない', reads === r0);
t('保存に 端末IDそのものは ない', !Object.values(files['日替わり']).some((c) => c.includes('device-')));
const get = ctx.dlyxGet_({ action: 'daily', op: 'board' }); t('doGet でも読める', JSON.parse(get.t).ok === true && ctx.dlyxGet_({ action: 'x' }) === null);
// 全体の上限
Object.keys(cacheStore).forEach((k) => delete cacheStore[k]);
let pass = 0; for (let i = 0; i < 200; i++) { if (sub(1000 + i, { nick: 'ゆうこ' }).ok) pass++; }
t('全体で 1分に 120件まで（' + pass + '）', pass === 120);
// 1日の人数上限
Object.keys(cacheStore).forEach((k) => delete cacheStore[k]);
files['日替わり']['daily-' + day + '.json'] = JSON.stringify(new Array(3000).fill({ n: 'a', s: 99999, ms: 1, miss: 0, d: 'zz', t: 1 }));
t('人数がいっぱいなら 受けつけない', sub(9000).message === 'full');
console.log(ng ? 'NG ' + ng + ' ／ OK ' + ok : 'OK（' + ok + '件）');
process.exit(ng ? 1 : 0);
