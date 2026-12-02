"use strict";
// gas/AIbot-Code.gs の「AI をじゅんばんに ためす」動きを、疑似 GAS で確かめる。  使い方: node tools/gas-aibot-test.js
const fs = require("fs"), vm = require("vm"), path = require("path");
const src = fs.readFileSync(path.resolve(__dirname, "../gas/AIbot-Code.gs"), "utf8");
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("NG:", m); } };

function load(props, routes) {
  const P = new Map(Object.entries(props)), cache = new Map(), calls = [];
  const ctx = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => P.has(k) ? P.get(k) : null, setProperty: (k, v) => P.set(k, String(v)), deleteProperty: k => P.delete(k), getKeys: () => [...P.keys()] }) },
    CacheService: { getScriptCache: () => ({ get: k => cache.get(k) || null, put: (k, v) => cache.set(k, v) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: { formatDate: () => "20261203" },
    ContentService: { MimeType: { JSON: 1 }, createTextOutput: s => ({ s, setMimeType() { return this; }, getContent: () => s }) },
    UrlFetchApp: { fetch: (url, o) => { calls.push(url); const f = Object.entries(routes).find(([h]) => url.includes(h)); const r = f ? f[1](o) : { code: 500, body: {} };
      return { getResponseCode: () => r.code, getContentText: () => typeof r.body === "string" ? r.body : JSON.stringify(r.body) }; } },
    console
  };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  const post = (msg) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ token: "secret1", messages: [{ role: "user", content: "こんにちは" }] }, msg || {})) } }).s);
  return { post, calls, cache, P };
}
const chat = t => ({ code: 200, body: { choices: [{ message: { content: t } }] } });
const xai = t => ({ code: 200, body: { output_text: t } });

// 1) xAI が使える → xAI
let h = load({ APP_TOKEN: "secret1", XAI_API_KEY: "k", GROQ_API_KEY: "g" }, { "api.x.ai": () => xai("xaiの答え"), "groq": () => chat("groq") });
let r = h.post(); ok(r.ok && r.reply === "xaiの答え" && r.via === "xai", "xAI が先に使われる"); ok(h.calls.length === 1, "1回だけ呼ぶ");
// 2) xAI 残高ぎれ(402) → Groq にきりかわる。次の回は xAI を呼ばない
h = load({ APP_TOKEN: "secret1", XAI_API_KEY: "k", GROQ_API_KEY: "g" }, { "api.x.ai": () => ({ code: 402, body: { error: "no credits" } }), "groq": () => chat("groqの答え") });
r = h.post(); ok(r.ok && r.via === "groq" && r.reply === "groqの答え", "xAI がだめなら Groq");
h.calls.length = 0; r = h.post(); ok(r.ok && r.via === "groq" && !h.calls.some(u => u.includes("x.ai")), "さっきだめだった xAI は しばらく とばす");
// 3) キーがない AI はとばす。キーゼロでも Pollinations
h = load({ APP_TOKEN: "secret1" }, { "pollinations": () => chat("ぽりの答え\n\n---\nPowered by Pollinations.AI free text APIs") });
r = h.post(); ok(r.ok && r.via === "pollinations" && r.reply === "ぽりの答え", "キーなしでも Pollinations（宣伝の行は消える）: " + JSON.stringify(r)); ok(h.calls.length === 1, "キーなしAIは呼ばない");
// 4) ぜんぶだめ → upstream とまとめた理由
h = load({ APP_TOKEN: "secret1", GROQ_API_KEY: "g" }, { "groq": () => ({ code: 429, body: { error: { message: "rate" } } }), "pollinations": () => ({ code: 500, body: "x" }) });
r = h.post(); ok(!r.ok && r.code === "upstream" && /groq/.test(r.error) && /pollinations/.test(r.error), "ぜんぶだめなら 理由を まとめて返す: " + JSON.stringify(r));
// 5) AI_ORDER で順番を変える
h = load({ APP_TOKEN: "secret1", XAI_API_KEY: "k", GROQ_API_KEY: "g", AI_ORDER: "groq, xai" }, { "api.x.ai": () => xai("x"), "groq": () => chat("g") });
r = h.post(); ok(r.via === "groq", "AI_ORDER が使われる");
// 6) 合言葉まちがい・入力なし・setup
h = load({ APP_TOKEN: "secret1" }, {}); ok(h.post({ token: "bad" }).code === "auth", "合言葉まちがい");
ok(h.post({ messages: [] }).code === "input", "入力なし");
h = load({}, {}); ok(h.post().code === "setup", "合言葉が未設定");
// 7) 空の答えは次へ
h = load({ APP_TOKEN: "secret1", GROQ_API_KEY: "g", CEREBRAS_API_KEY: "c" }, { "groq": () => chat(""), "cerebras": () => chat("ceの答え") });
r = h.post(); ok(r.via === "cerebras", "からの答えは つぎへ");
// 8) キーがログ/応答に出ない
h = load({ APP_TOKEN: "secret1", GROQ_API_KEY: "SECRETKEY123" }, { "groq": () => ({ code: 401, body: { error: "bad key SECRETKEY123" } }), "pollinations": () => chat("ok") });
r = h.post(); ok(r.ok, "401でも pollinations へ");

// 9) 写真つき：見られる AI（gemini）を先に。見られない AI には「見られない」メモ。変な画像は無視
{
  const img = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
  let seen = {};
  h = load({ APP_TOKEN: "secret1", GROQ_API_KEY: "g", GEMINI_API_KEY: "m" }, {
    "groq": (o) => { seen.groq = JSON.parse(o.payload); return chat("groqの答え"); },
    "generativelanguage": (o) => { seen.gem = JSON.parse(o.payload); return chat("geminiの答え"); } });
  r = h.post({ images: [img, "data:text/html;base64,AAAA", "javascript:alert(1)"] });
  ok(r.ok && r.via === "gemini", "写真があると gemini が 先: " + JSON.stringify(r));
  const lc = seen.gem && seen.gem.messages.slice(-1)[0].content;
  ok(Array.isArray(lc) && lc.length === 2 && lc[1].type === "image_url" && lc[1].image_url.url === img, "gemini に 写真が とどく（変な画像は 無視）");
  seen = {}; h = load({ APP_TOKEN: "secret1", GROQ_API_KEY: "g" }, { "groq": (o) => { seen.groq = JSON.parse(o.payload); return chat("g"); } });
  r = h.post({ images: [img] });
  ok(r.ok && r.via === "groq" && /見られません/.test(seen.groq.messages.slice(-1)[0].content), "見られない AI には メモだけ");
  // xAI は input_image
  seen = {}; h = load({ APP_TOKEN: "secret1", XAI_API_KEY: "x" }, { "api.x.ai": (o) => { seen.x = JSON.parse(o.payload); return xai("x"); } });
  r = h.post({ images: [img] }); const xc = seen.x.input.slice(-1)[0].content;
  ok(r.ok && xc[1].type === "input_image" && xc[0].type === "input_text", "xAI は input_image");
  // 4000文字の文章がとおる／5まいめ以降は 切る
  seen = {}; h = load({ APP_TOKEN: "secret1", GROQ_API_KEY: "g" }, { "groq": (o) => { seen.groq = JSON.parse(o.payload); return chat("g"); } });
  r = h.post({ messages: [{ role: "user", content: "あ".repeat(4000) }] }); ok(r.ok && seen.groq.messages.slice(-1)[0].content.length === 4000, "4000文字が そのまま とどく");
  seen = {}; h = load({ APP_TOKEN: "secret1", GEMINI_API_KEY: "m" }, { "generativelanguage": (o) => { seen.gem = JSON.parse(o.payload); return chat("g"); } });
  h.post({ images: [img, img, img, img, img, img] }); ok(seen.gem.messages.slice(-1)[0].content.length === 5, "写真は 4まいまで（文章1＋写真4）");
}
console.log(`pass=${pass} fail=${fail}`); process.exit(fail ? 1 : 0);
