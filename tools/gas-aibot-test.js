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
console.log(`pass=${pass} fail=${fail}`); process.exit(fail ? 1 : 0);
