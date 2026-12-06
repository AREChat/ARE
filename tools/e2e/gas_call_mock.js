/*
 * ⚠ 消さないでください（DO NOT DELETE）
 * このファイルは GitHub から削除・移動・名前変更をしないでください。
 * 理由：通話テスト用の疑似サーバーです。
 * 消してしまったときは、git の履歴から戻せます（git log --diff-filter=D -- <このファイルのパス>）。
 */
"use strict";
// 使うとき：gas/file-storage.gs が必要です（いまは削除済み。git履歴から取り出して gas/ に置く：git checkout 4f0a82e^ -- gas/file-storage.gs）。起動：node tools/e2e/gas_call_mock.js（通話テスト call_*_test.py は 1本ずつ順番に流す：--jobs 1）
// 通話テスト用の疑似 GAS（8790）：本物の gas/file-storage.gs を Node で動かし、郵便受け（send/poll/ice）を受けつける。
//   /exec（POST）= doPost ／ /__reset = 状態をまっさらに ／ /__log = Supabase への本人確認の記録
const http = require("http"), path = require("path");
const { loadGas } = require(path.join(__dirname, "..", "gas-harness.js"));
let g;
function fresh() {
  g = loadGas({});
  g.sandbox.UrlFetchApp.fetch = (url, o) => {
    g.stats.fetch.push({ url });
    const m = /^Bearer (.+)$/.exec(String((o.headers && o.headers.Authorization) || ""));
    const resp = (c, t) => ({ getResponseCode: () => c, getContentText: () => t, getAllHeaders: () => ({}) });
    return /\/auth\/v1\/user$/.test(url) && m ? resp(200, JSON.stringify({ id: "uid-" + m[1].slice(0, 12) })) : resp(401, "{}");
  };
  g.advance(Date.now() - Date.UTC(2026, 10, 25, 3, 0, 0));
}
fresh();
http.createServer((req, res) => {
  let b = ""; req.on("data", (c) => { b += c; });
  req.on("end", () => {
    res.setHeader("Access-Control-Allow-Origin", "*"); res.setHeader("Content-Type", "application/json");
    if (req.url.startsWith("/__reset")) { fresh(); res.end("{}"); return; }
    if (req.url.startsWith("/__log")) { res.end(JSON.stringify(g.stats.fetch)); return; }
    let out; try { out = g.post(b); } catch (e) { out = { ok: false, message: "mock:" + e.message }; }
    res.end(JSON.stringify(out));
  });
}).listen(8790, "127.0.0.1", () => console.log("ready"));
