"use strict";
// gas/AIbot-Code.gs の「会話ログ」（管理者以外の会話を txt 保存／管理者だけ閲覧）を疑似 GAS で確かめる。  使い方: node tools/gas-aiblog-test.js
const fs = require("fs"), vm = require("vm"), path = require("path"), crypto = require("crypto");
const src = fs.readFileSync(path.resolve(__dirname, "../gas/AIbot-Code.gs"), "utf8");
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("NG:", m); } };

function load(props) {
  const P = new Map(Object.entries(props)), cache = new Map(), files = new Map(), fetches = [];
  let day = "20261206", nowMs = Date.parse("2026-12-06T13:48:03Z");
  const mkFile = (name, text, upd) => { const f = { name, text, upd: upd || nowMs, trashed: false, getName: () => f.name, getSize: () => f.text.length, getLastUpdated: () => new Date(f.upd), getBlob: () => ({ getDataAsString: () => f.text }), setContent: (t) => { f.text = t; }, setTrashed: (b) => { f.trashed = b; } }; return f; };
  const folder = {
    getFilesByName: (n) => { const a = [...files.values()].filter(f => f.name === n && !f.trashed); let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; },
    getFiles: () => { const a = [...files.values()].filter(f => !f.trashed); let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; },
    createFile: (n, t) => { const f = mkFile(n, t); files.set(n, f); return f; }
  };
  const jwts = { "jwt-admin-yyyyyyyyyyyyyyyy": { id: "11111111-aaaa", admin: true }, "jwt-user-xxxxxxxxxxxxxxxx": { id: "22222222-bbbb", admin: false } };
  const ctx = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => P.has(k) ? P.get(k) : null, setProperty: (k, v) => P.set(k, String(v)), deleteProperty: k => P.delete(k), getKeys: () => [...P.keys()] }) },
    CacheService: { getScriptCache: () => ({ get: k => cache.get(k) || null, put: (k, v) => cache.set(k, v) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: {
      formatDate: (d, tz, f) => { const j = new Date(d.getTime() + 9 * 3600000).toISOString(); return f === "yyyyMMdd" ? j.slice(0, 10).replace(/-/g, "") : j.slice(0, 19).replace("T", " "); },
      computeDigest: (a, s) => [...crypto.createHash("sha256").update(s).digest()], base64EncodeWebSafe: (b) => Buffer.from(b).toString("base64url"), DigestAlgorithm: { SHA_256: 1 }
    },
    DriveApp: { getFoldersByName: () => { let done = false; return { hasNext: () => !done, next: () => { done = true; return folder; } }; }, createFolder: () => folder },
    ContentService: { MimeType: { JSON: 1 }, createTextOutput: s => ({ s, setMimeType() { return this; } }) },
    UrlFetchApp: { fetch: (url, o) => { fetches.push(url);
      const tok = ((o.headers || {}).Authorization || "").replace("Bearer ", ""), u = jwts[tok];
      if (!u) return { getResponseCode: () => 401, getContentText: () => "{}" };
      if (url.includes("/auth/v1/user")) return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ id: u.id }) };
      if (url.includes("my_ui_flags")) return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ is_admin: u.admin }) };
      return { getResponseCode: () => 500, getContentText: () => "{}" }; } },
    Date: class extends Date { constructor(...a) { super(...(a.length ? a : [nowMs])); } static now() { return nowMs; } },
    console
  };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  const post = (msg) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(Object.assign({ action: "aiblog", token: "secret1" }, msg)) } }).s);
  return { post, files, fetches, P, setNow: (ms) => { nowMs = ms; } };
}

const h = load({ APP_TOKEN: "secret1" });
const U = "jwt-user-xxxxxxxxxxxxxxxx", E = [{ t: 1796564883000, u: "こんにちは", a: "やあ", path: "cloud" }];
// 合言葉がちがう／ログインがちがう
ok(h.post({ token: "bad", op: "add", jwt: U, entries: E }).code === "auth", "合言葉まちがい");
ok(h.post({ op: "add", jwt: "bad-bad-bad-bad-bad-bad", entries: E }).code === "login", "ログイン不正は保存しない");
ok(h.files.size === 0, "不正のときは ファイルを 作らない");
// 一般ユーザー：保存される（日付_名前_ID8桁.txt）
let r = h.post({ op: "add", jwt: U, name: "たろう/のび", entries: E });
ok(r.ok && r.saved === 1, "一般ユーザーは 保存: " + JSON.stringify(r));
const names = [...h.files.keys()]; ok(names.length === 1 && /^20261206_たろう_のび_22222222\.txt$/.test(names[0]), "ファイル名: " + names);
ok(/ユーザー: こんにちは/.test(h.files.get(names[0]).text) && /AI: やあ/.test(h.files.get(names[0]).text), "中身に 会話");
// 追記される
h.post({ op: "add", jwt: U, name: "たろう/のび", entries: [{ u: "2回目", a: "はい" }] });
ok(h.files.size === 1 && /2回目/.test(h.files.get(names[0]).text) && /こんにちは/.test(h.files.get(names[0]).text), "同じ日は 追記");
// 管理者の会話は 保存しない
r = h.post({ op: "add", jwt: "jwt-admin-yyyyyyyyyyyyyyyy", name: "admin", entries: E });
ok(r.ok && r.skipped === "admin" && h.files.size === 1, "管理者の会話は 保存しない");
// 一般ユーザーは 読めない
ok(h.post({ op: "list", jwt: U }).code === "admin", "一般は list できない");
ok(h.post({ op: "read", jwt: U, name: names[0] }).code === "admin", "一般は read できない");
ok(h.post({ op: "trash", jwt: U, name: names[0] }).code === "admin", "一般は trash できない");
// 管理者は 読める
r = h.post({ op: "list", jwt: "jwt-admin-yyyyyyyyyyyyyyyy" }); ok(r.ok && r.files.length === 1 && r.files[0].name === names[0], "管理者は list");
r = h.post({ op: "list", jwt: "jwt-admin-yyyyyyyyyyyyyyyy", q: "zzz" }); ok(r.ok && r.files.length === 0, "絞りこみ");
r = h.post({ op: "read", jwt: "jwt-admin-yyyyyyyyyyyyyyyy", name: names[0] }); ok(r.ok && /こんにちは/.test(r.text), "管理者は read");
ok(h.post({ op: "read", jwt: "jwt-admin-yyyyyyyyyyyyyyyy", name: "../x.txt" }).code === "nofile", "変な名前は 受けつけない");
ok(h.post({ op: "read", jwt: "jwt-admin-yyyyyyyyyyyyyyyy", name: "20261206_none.txt" }).code === "nofile", "ないファイル");
// 長さの上限・件数の上限
const big = "あ".repeat(20000); h.post({ op: "add", jwt: U, name: "t", entries: Array(10).fill({ u: big, a: big }) });
const t2 = [...h.files.values()].find(f => /_t_/.test(f.name)).text; ok(t2.length < 6 * 2 * 6000 + 2000, "1回の保存は 6件×6000字まで: " + t2.length);
// ログ保存は AI 日次上限に数えない
ok(![...h.P.keys()].some(k => k.startsWith("use_") && h.P.get(k) !== "0"), "AIの回数に 数えない");
// 古いログは ごみ箱へ（180日）
h.files.set("20250101_old_aaaaaaaa.txt", { name: "20250101_old_aaaaaaaa.txt", text: "x", upd: 0, trashed: false, getName() { return this.name; }, getSize: () => 1, getLastUpdated: () => new Date(0), getBlob: () => ({ getDataAsString: () => "x" }), setContent() {}, setTrashed(b) { this.trashed = b; } });
h.P.delete("AIBL_CLEAN"); h.post({ op: "add", jwt: U, name: "x", entries: E });
ok(h.files.get("20250101_old_aaaaaaaa.txt").trashed === true, "180日より 古いログは ごみ箱へ");
// 管理者は ごみ箱へ入れられる
r = h.post({ op: "trash", jwt: "jwt-admin-yyyyyyyyyyyyyyyy", name: names[0] }); ok(r.ok && h.files.get(names[0]).trashed, "管理者は trash");
// ログインの確認は 控える（同じ JWT で 何度も Supabase を呼ばない）
const before = h.fetches.length; h.post({ op: "add", jwt: U, name: "x", entries: E }); ok(h.fetches.length === before, "JWT の確認は 10分 控える");
console.log("gas-aiblog-test: OK " + pass + " / NG " + fail); process.exit(fail ? 1 : 0);
