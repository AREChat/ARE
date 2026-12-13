// iPhone / iPad / Mac の Safari は、通知を出さないプッシュ（サイレント）が3回たまると、その端末の通知の登録を消す。
// それを防ぐため、Apple の宛先（web.push.apple.com）には「消して」（type:"clear"）を送らないことを確かめる。
// 実行：node tools/ios-silent-push-test.js
"use strict";
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
let ok = 0, ng = 0;
const check = (cond, label) => { if(cond){ ok++; } else { ng++; console.log("NG: " + label); } };
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

function appleFn(src, file){
    const m = /const isApple = (\(endpoint: unknown\) => \{[^\n]*\});/.exec(src);
    check(!!m, file + "：isApple がある");
    if(!m) return () => false;
    const js = m[1].replace("(endpoint: unknown)", "(endpoint)");
    return eval(js);
}
for(const file of ["edge-functions/clear-push/index.ts", "edge-functions/call-push/index.ts"]){
    const src = read(file);
    const isApple = appleFn(src, file);
    check(isApple("https://web.push.apple.com/QGuQyavXuTX8l2eWzLmKX") === true, file + "：iPhone の宛先を見分ける");
    check(isApple("https://fcm.googleapis.com/fcm/send/abc") === false, file + "：Chrome の宛先は Apple ではない");
    check(isApple("https://updates.push.services.mozilla.com/wpush/v2/x") === false, file + "：Firefox の宛先は Apple ではない");
    check(isApple("https://evil.example/web.push.apple.com") === false, file + "：パスに apple と書いてあるだけの宛先は Apple ではない");
    check(isApple("https://push.apple.com.evil.example/x") === false, file + "：apple.com のふりをした宛先は Apple ではない");
    check(isApple("fcm:dev:u8") === false && isApple("") === false, file + "：Android アプリの宛先・空は Apple ではない");
}
const clear = read("edge-functions/clear-push/index.ts");
check(/const webSubs = subs\.filter\(\(s\) => !isFcm\(s\.endpoint\) && !isApple\(s\.endpoint\)\);/.test(clear), "clear-push：Apple の宛先には送らない");
const call = read("edge-functions/call-push/index.ts");
check(/const webSubs = subs\.filter\(\(s\) => !isFcm\(s\.endpoint\) && !\(cancel && isApple\(s\.endpoint\)\)\);/.test(call), "call-push：着信の取り消しは Apple の宛先に送らない（着信そのものは送る）");
// サービスワーカー：clear 以外は、Apple の端末では必ず通知を出す
const sw = read("sw.js");
check(/if\(seen && !apple\) return;/.test(sw), "sw.js：着信は Apple の端末では画面を見ていても通知を出す");
check(/if\(!apple && seen && data\.tag !== "are-test"\) return;/.test(sw), "sw.js：新着は Apple の端末では画面を見ていても通知を出す");
const early = sw.slice(sw.indexOf('self.addEventListener("push"'), sw.indexOf('self.addEventListener("notificationclick"'));
const returns = (early.match(/\breturn;/g) || []).length;
check(returns === 4, "sw.js：push の中で通知を出さずに終わる所が ふえていない（clear・着信のあと・着信の画面見ている時・新着の画面見ている時、の4つ。いま " + returns + "）");
console.log("ios-silent-push: " + ok + " OK / " + ng + " NG");
process.exit(ng ? 1 : 0);
