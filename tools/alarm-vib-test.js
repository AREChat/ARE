// 通知音・バイブの区分別ルール（chat-alarm.js）の 単体テスト：node tools/alarm-vib-test.js
const fs = require("fs"), vm = require("vm");
let ok = 0, ng = 0; const check = (c, m) => { if(c) ok++; else { ng++; console.log("NG: " + m); } };
const src = fs.readFileSync(__dirname + "/../chat-alarm.js", "utf8");
function mk(flags, o){
  o = o || {}; const calls = {vib: [], gains: []}; const store = {};
  const ctx = {
    window: {}, navigator: {vibrate: (p) => { calls.vib.push(p); return true; }, audioSession: {type: "auto"}}, document: {addEventListener(){}, getElementById(){ return null; }},
    localStorage: {getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; }},
    state: {user: {id: "u1"}}, feat: {isAdmin: !!o.admin, unread: {}}, segSt: {flags}, nf: {}, setTimeout, clearTimeout, setInterval(){}, console,
    quietActive: () => false, caches: undefined, escapeHtml: (s) => s,
  };
  ctx.window = ctx; ctx.window.AudioContext = function(){ this.state = "running"; this.currentTime = 0; this.destination = {}; this.createOscillator = () => ({frequency: {}, connect(){}, start(){}, stop(){}}); this.createGain = () => ({gain: {setValueAtTime(){}, exponentialRampToValueAtTime(v){ calls.gains.push(v); }}, connect(){}}); this.resume = () => Promise.resolve(); };
  vm.createContext(ctx); vm.runInContext(src + "\n;this.__t = {alTone, alVoice, alMuted, alVibrate, alPlay, alVibOn, alVibSet, alIsGuest};", ctx);
  return {t: ctx.__t, calls, ctx, store};
}
const cases = [
  ["管理者", {is_admin: true}, "keep", true], ["家族", {quick: "q1"}, "keep", true], ["友達", {quick: "q3"}, "alarm", false], ["社員", {quick: "q2"}, "normal", false], ["その他", {other: true}, "keep", false],
];
for(const [name, f, tone, muted] of cases){
  const m = mk(f); const T = m.t;
  check(T.alMuted() === muted, name + " ミュート " + T.alMuted());
  check(T.alTone() === tone, name + " 音の種類 " + T.alTone());
  T.alPlay("msg");
  if(muted){ check(m.calls.vib.length === 0, name + " バイブ オフ"); check(m.calls.gains.length === 0, name + " 音 なし"); }
  else { check(m.calls.vib.length === 1 && Math.min.apply(null, m.calls.vib[0].filter((x, i) => i % 2 === 0)) >= 600, name + " バイブ（強） " + JSON.stringify(m.calls.vib)); check(m.calls.gains.length > 0, name + " 音 あり"); }
  if(name === "友達") check(Math.max.apply(null, m.calls.gains) === 1.0, "友達 音は 最大 " + Math.max.apply(null, m.calls.gains));
  if(name === "社員") check(Math.max.apply(null, m.calls.gains) <= 0.36, "社員 音は ふつう " + Math.max.apply(null, m.calls.gains));
}
{ // お試し（ゲスト）＝バイブ強＋最大。区分が その他でも お試しなら 最大
  const m = mk({other: true}); m.ctx.window.__areGuest = true; const T = m.t;
  check(T.alIsGuest() === true && T.alTone() === "alarm", "お試し 音の種類 " + T.alTone()); T.alPlay("msg");
  check(m.calls.vib.length === 1 && Math.max.apply(null, m.calls.gains) === 1.0, "お試し バイブ＋最大");
}
{ // 管理者がお試しフラグでも ミュート優先
  const m = mk({is_admin: true}); m.ctx.window.__areGuest = true; check(m.t.alTone() === "keep" && m.t.alMuted(), "管理者は お試しより ミュートが ゆうせん");
}
{ // バイブを オフにできる／デフォルトは オン
  const m = mk({quick: "q3"}); check(m.t.alVibOn() === true, "バイブは はじめから オン"); m.t.alVibSet(false); m.t.alPlay("msg"); check(m.calls.vib.length === 0, "オフにすると バイブしない"); m.t.alVibSet(true); m.t.alPlay("msg"); check(m.calls.vib.length === 1, "オンに もどす");
}
{ // iPhone：通知音で「再生」あつかい（playback）に しない＝YouTube などを 止めない（2026-12-11）
  const m = mk({quick: "q3"}); m.t.alPlay("msg"); check(m.ctx.navigator.audioSession.type === "auto", "iPhone：通知音は「自動」のまま（再生あつかいに しない） " + m.ctx.navigator.audioSession.type);
  const m2 = mk({quick: "q3"}); m2.ctx.navigator.audioSession.type = "playback"; m2.t.alPlay("msg"); check(m2.ctx.navigator.audioSession.type === "auto", "通話のあとに のこった「再生」を、通知音の前に「自動」へ もどす");
}
console.log("alarm-vib-test: OK " + ok + " / NG " + ng); process.exit(ng ? 1 : 0);
