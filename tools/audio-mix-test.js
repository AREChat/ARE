// 通知音・着信音が YouTube などを 止めないか（iPhone の audioSession）の 単体テスト：node tools/audio-mix-test.js（2026-12-11）
// ・通知音は「再生」(playback) に しない／鳴りおわったら 音の出口を 休ませる（suspend）
// ・着信中・通話中だけ「再生」。おわったら「自動」(auto) に もどす
const fs = require("fs"), vm = require("vm");
let ok = 0, ng = 0; const check = (c, m) => { if(c) ok++; else { ng++; console.log("NG: " + m); } };
const alarm = fs.readFileSync(__dirname + "/../chat-alarm.js", "utf8");
const call = fs.readFileSync(__dirname + "/../chat-call.js", "utf8");
function mk(withCall){
  let now = 0; const timers = [];
  const fake = {
    setTimeout(fn, ms){ const t = {fn, at: now + (ms || 0), id: timers.length + 1}; timers.push(t); return t.id; },
    clearTimeout(id){ const t = timers.find((x) => x.id === id); if(t) t.done = true; },
  };
  const run = async (ms) => {   // 時計を ms すすめて、その間の タイマーを 実行
    const end = now + ms;
    for(;;){
      const t = timers.filter((x) => !x.done && x.at <= end).sort((a, b) => a.at - b.at)[0];
      if(!t) break; now = t.at; t.done = true; t.fn(); await Promise.resolve(); await Promise.resolve();
    }
    now = end;
  };
  const made = [];
  function AC(){ this.state = "suspended"; this.currentTime = 0; this.destination = {}; this.suspends = 0; made.push(this);
    this.createOscillator = () => ({frequency: {}, connect(){}, start(){}, stop(){}});
    this.createGain = () => ({gain: {value: 0, setValueAtTime(){}, exponentialRampToValueAtTime(){}, linearRampToValueAtTime(){}}, connect(){}});
    this.resume = () => { this.state = "running"; return Promise.resolve(); };
    this.suspend = () => { this.state = "suspended"; this.suspends++; return Promise.resolve(); }; }
  const store = {};
  const ctx = {
    navigator: {vibrate(){ return true; }, audioSession: {type: "auto"}},
    document: {addEventListener(){}, getElementById(){ return null; }, title: ""},
    localStorage: {getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; }},
    state: {user: {id: "u1"}}, feat: {isAdmin: false, unread: {}}, segSt: {flags: {quick: "q3"}}, nf: {}, setInterval(){ return 0; }, clearInterval(){}, console,
    quietActive: () => false, caches: undefined, escapeHtml: (s) => s, Date: {now: () => now}, Promise,
    setTimeout: fake.setTimeout, clearTimeout: fake.clearTimeout, AudioContext: AC,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(alarm + "\n;this.__a = {alPlay, alIdleLater, alMixMode, al};", ctx);
  if(withCall) vm.runInContext(call + "\n;this.__c = {tel, telUnlockAudio, telToneStop};", ctx);
  return {ctx, run, made, a: ctx.__a, c: ctx.__c, sess: ctx.navigator.audioSession};
}
(async () => {
  { // 通知音：再生あつかいに しない／鳴りおわったら 休ませる
    const m = mk(false);
    m.a.alPlay("msg"); await Promise.resolve();
    check(m.sess.type === "auto", "通知音で 再生あつかいに しない " + m.sess.type);
    check(m.made.length === 1 && m.made[0].state === "running", "鳴らすときは 音の出口を ひらく");
    await m.run(1000); check(m.made[0].state === "running", "鳴っている間は 休ませない");
    await m.run(3000); check(m.made[0].state === "suspended" && m.made[0].suspends === 1, "鳴りおわったら 休ませる");
    m.a.alPlay("msg"); await Promise.resolve(); check(m.made.length === 1 && m.made[0].state === "running", "つぎの 通知音で ひらきなおす（同じ 出口を 使う）");
  }
  { // 長い音の 予定が あるときは、短い音の あとでも 休ませない
    const m = mk(false);
    m.a.alPlay("morning"); await Promise.resolve();
    await m.run(500); m.a.alPlay("msg"); await Promise.resolve();
    await m.run(3000); check(m.made[0].state === "running", "朝のアラームの とちゅうで 休ませない");
    await m.run(3000); check(m.made[0].state === "suspended", "朝のアラームが おわったら 休ませる");
  }
  { // 通話中は さわらない
    const m = mk(true);
    m.sess.type = "playback"; m.c.tel.call = {id: 1};
    m.a.alPlay("msg"); await Promise.resolve(); await m.run(5000);
    check(m.sess.type === "playback", "通話中は 再生あつかいの まま");
  }
  { // ふだんの タッチ（着信も 通話も ない）：再生あつかいに しない
    const m = mk(true);
    m.c.telUnlockAudio(); check(m.sess.type === "auto", "ふだんの タッチでは 再生あつかいに しない " + m.sess.type);
    // 着信中の タッチ：再生あつかい（着信音を 確実に 鳴らす）
    m.c.tel.incoming = {id: 2}; m.c.telUnlockAudio(); check(m.sess.type === "playback", "着信中は 再生あつかい");
    // 着信が おわったら 自動に もどす
    m.c.tel.incoming = null; m.c.telToneStop(); check(m.sess.type === "auto", "着信が おわったら 自動に もどす " + m.sess.type);
    // 通話中の 音の停止では もどさない
    m.c.tel.call = {id: 3}; m.sess.type = "playback"; m.c.telToneStop(); check(m.sess.type === "playback", "通話中は もどさない");
  }
  { // audioSession の ない ブラウザ（Android など）でも こわれない
    const m = mk(true); delete m.ctx.navigator.audioSession;
    let err = null; try{ m.a.alPlay("msg"); m.c.telUnlockAudio(); m.c.telToneStop(); await m.run(5000); }catch(e){ err = e; }
    check(!err, "audioSession が なくても 動く " + err);
  }
  console.log("audio-mix-test: OK " + ok + " / NG " + ng); process.exit(ng ? 1 : 0);
})();
