"use strict";
// シナリオ7：通話中でも チャットを ひらける（💬 → 通話画面が 小さな バーに なる／もどる・ミュート・切る）
const L = require("./lib.js"); const {ok} = L;
(async () => {
    for(const [w, h, nm] of [[1000, 800, "PC"], [420, 820, "スマホ"], [820, 380, "スマホ横"]]){
        const R = await L.open2({w, h}); const {A, B} = R;
        await L.connect(R, "video");
        const q = (p, js) => p.evaluate(js);
        ok(await q(A, () => { const b = document.getElementById("telChat"); return !!b && b.offsetParent !== null; }), nm + "：通話画面に 💬チャット ボタン");
        await A.click("#telChat"); await L.sleep(500);
        ok(await q(A, () => document.getElementById("telOv").classList.contains("tel-min") && !document.getElementById("telMini").hidden), nm + "：押すと バーが 出る");
        ok(await q(A, () => { const o = document.getElementById("telOv"); const s = getComputedStyle(o); return s.opacity === "0" && s.pointerEvents === "none"; }), nm + "：通話画面は 見えず・さわれない（チャットを さわれる）");
        ok(await q(A, () => { const t = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!t && !t.closest("#telOv"); }), nm + "：画面の まん中を さわると 通話画面では ない");
        ok(await q(A, () => { const r = document.getElementById("telMini").getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.height > 30; }), nm + "：バーは 画面の 中に おさまる");
        ok(await q(A, () => { const c = window.AREtel.state.call; return !!c && c.startAt > 0; }), nm + "：通話は つづいている");
        ok(await q(A, () => document.body.style.overflow !== "hidden"), nm + "：チャットが スクロールできる（overflow ひらく）");
        await A.screenshot({path: "/tmp/call-e2e/min-" + nm + ".png"});
        await L.sleep(800);
        ok(await q(A, () => /通話中 \d+:\d\d/.test(document.getElementById("telMiniSt").textContent)), nm + "：バーに 通話時間が 出る");
        await A.click("#telMiniMic"); await L.sleep(300);
        ok(await q(A, () => window.AREtel.state.call.stream.getAudioTracks()[0].enabled === false), nm + "：バーの ミュート");
        await A.click("#telMiniMic");
        const a1 = await q(A, async () => { const r = await window.AREtel.state.call.pc.getStats(); let a = 0; r.forEach((x) => { if(x.type === "inbound-rtp" && x.kind === "audio") a += x.bytesReceived; }); return a; });
        await L.sleep(1500);
        const a2 = await q(A, async () => { const r = await window.AREtel.state.call.pc.getStats(); let a = 0; r.forEach((x) => { if(x.type === "inbound-rtp" && x.kind === "audio") a += x.bytesReceived; }); return a; });
        ok(a2 > a1 && a1 > 0, nm + "：バーの あいだも 声が とどく（" + a1 + "→" + a2 + "）");
        await A.click("#telMiniBack"); await L.sleep(400);
        ok(await q(A, () => !document.getElementById("telOv").classList.contains("tel-min") && document.getElementById("telMini").hidden && getComputedStyle(document.getElementById("telOv")).opacity === "1"), nm + "：「もどる」で 通話画面へ");
        await A.click("#telChat"); await L.sleep(300);
        await B.evaluate(() => window.AREtel.end && 0);
        await A.click("#telMiniEnd"); await L.sleep(1000);
        ok(await q(A, () => !window.AREtel.state.call && document.getElementById("telMini").hidden && document.getElementById("telOv").hidden), nm + "：バーの「切る」で 終わる");
        // 2回目の 通話で、前の バーの 状態が のこらない
        await L.connect(R, "audio", B, A);
        ok(await q(A, () => !document.getElementById("telOv").classList.contains("tel-min") && document.getElementById("telMini").hidden), nm + "：次の 通話は ふつうの 画面から");
        await R.close();
    }
    L.finish(); process.exit(L.T.fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
