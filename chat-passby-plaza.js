"use strict";
// ===== すれちがいタウン「ひろば」（2026-12-06）=====
// ・ひらくと、町の ひろば。 すれちがった人（NPC と ほんものの人）が ゲートから あるいて やって来て、ひろばを ぶらぶら 歩きます。
// ・「〇〇人と すれちがい」の かず（NPC＋ほんもの）が いちばん上。 NPC は 1日100人、いつのまにか すれちがいます（AREを ひらいて いなくても、あとで まとめて 数えます）。
// ・人を さわる → ひとこと・ふるさと・すきな ゲーム。 あいさつ（ピース・へいし・たまご）／なかま／いっしょに あそぶ。
// ・自分（あなた）も あるきます。 ゆかを さわると そこへ。 ゲームを えらぶと、あなたと なかまが 出口の もんまで あるいて いって はじまります。
// ・ぼうしは あそぶほど ふえます。 すがたの いろ・かおの いろ・ぼうしを 自分で えらべます。
// ・名前・絵・せりふは ぜんぶ このアプリの オリジナルです。 虫は 出ません。 日本語／English／中文／한국어。
// ・ほんもののすれちがいは サーバー（1回の ひらくで 2回だけ）。 NPC は この端末の中だけ（サーバーは つかいません）。
(function(){
    const PBG = window.PBG; if(!PBG || !PBG.T) return;
    const T = PBG.T, esc = PBG.esc, A = PBG.acts;
    const W = 360, H = 232, DAYMS = 86400000, DAY0 = Date.UTC(2026, 11, 5, 15, 0, 0);
    const GATE = {x: 16, y: 178}, DOOR = {x: 338, y: 178}, X0 = 34, X1 = 318, Y0 = 146, Y1 = 218;
    const reduce = () => { try{ return matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(_e){ return false; } };
    const num = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    const short = (n) => String(n).split(/\s*[〜~:：]/)[0];
    const hstr = (str) => { let h = 2166136261 >>> 0; for(const ch of String(str)){ h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
    const SKIN = ["#ffe0bd", "#f3c79a", "#d9a373", "#a8714a", "#ffd9c9", "#f6d8a8"], HAIR = ["#3b2a20", "#6a4a2a", "#b8862c", "#c8412f", "#2a2f4a", "#8a8a95", "#e9c46a"];
    const HUES = [48, 0, 22, 120, 170, 210, 270, 320];
    const HATN = [["なし", "None", "无", "없음"], ["赤い帽子", "Red cap", "红帽子", "빨간 모자"], ["花かざり", "Flower", "花饰", "꽃 장식"], ["星かざり", "Star", "星饰", "별 장식"], ["王かん", "Crown", "王冠", "왕관"], ["魔法の帽子", "Wizard hat", "魔法帽", "마법 모자"], ["コック帽", "Chef hat", "厨师帽", "요리사 모자"], ["リボン", "Ribbon", "蝴蝶结", "리본"], ["ねこ耳", "Cat ears", "猫耳", "고양이 귀"], ["天使の輪", "Halo", "天使环", "천사 링"], ["若葉", "Sprout", "嫩芽", "새싹"]];
    const MILE = [10, 25, 50, 100, 200, 300, 500, 1000, 2000, 3000, 5000, 10000];
    const FEAT = ["sengoku", "legend", "piece", "meikyu"];   // 広場に ならべる 4本（のこりは「＋」で ひらく）

    // ---------- きろく ----------
    function Z(){ const s = PBG.sv(); if(!s.plz) s.plz = {last: 0, n: 0, rec: [], ms: {}, me: {hue: 48, hat: 0, skin: 0}, intro: 0, day: -1, dn: 0}; return s.plz; }
    const frac = (e) => PBG.rngOf(e * 131 + 7)();
    const arriveAt = (e) => DAY0 + Math.floor(e / 100) * DAYMS + Math.floor(frac(e) * DAYMS);
    /** NPC の すれちがい：1日100人。 まえに 数えた時から いままでの ぶんを まとめて 数える（さいだい 2日ぶん） */
    function pending(){
        const z = Z(), now = Date.now(), d = Math.max(0, PBG.dayNo()), out = [], last = z.last || Math.max(DAY0 + d * DAYMS, now - 3 * 3600000), from = Math.max(last, now - 2 * DAYMS);
        for(let dd = Math.max(0, d - 2); dd <= d; dd++) for(let k = 0; k < 100; k++){ const e = dd * 100 + k, t = arriveAt(e); if(t > from && t <= now) out.push({i: e % PBG.NPC_N, t, e}); }
        out.sort((a, b) => a.t - b.t); return out;
    }
    PBG.peekPass = () => pending().length;     // まだ ひろばで 見ていない すれちがいの かず（かぞえるだけ・きろくは しない）
    PBG.autoPass = function(){
        const z = Z(), d = Math.max(0, PBG.dayNo()), out = pending();
        z.last = Date.now();
        if(!out.length){ PBG.save(); return {list: [], gifts: []}; }
        if(z.day !== d){ z.day = d; z.dn = 0; }
        const gifts = [];
        out.forEach((o) => { z.n++; z.dn++; z.rec.push([o.i, o.t]); MILE.forEach((m) => { if(z.n >= m && !z.ms[m]){ z.ms[m] = 1; gifts.push(m); } }); });
        if(z.rec.length > 40) z.rec.splice(0, z.rec.length - 40);
        if(gifts.length){ const s = PBG.sv(); s.pieces = (s.pieces || 0) + 3 * gifts.length; }
        PBG.save(); return {list: out, gifts};
    };
    /** AREを ひらいている あいだ、1分ごとに 「ひろばに 来た人」の かずを 見る（入口の赤いバッジ）。 ひろばを ひらくと アニメーションつきで 数えられる */
    let autoT = 0, lastToast = 0;
    PBG.startAuto = () => {
        if(autoT) return;
        const tick = () => {
            if(document.hidden) return;
            if(P && document.getElementById("plzCv")){ PBG.plazaNew = 0; return; }
            const n = PBG.peekPass();
            if(n !== PBG.plazaNew){ PBG.plazaNew = n; if(typeof pbPaintCard === "function") pbPaintCard(); }
            if(n >= 3 && Date.now() - lastToast > 20 * 60000){ lastToast = Date.now(); try{ showToast("🚶 " + T([n + "人が広場に着いたよ！（すれ違いタウン）", n + " people reached the square!", n + "人来到了广场！", n + "명이 광장에 도착했어요!"])); }catch(_e){} }
        };
        autoT = setInterval(tick, 60000); setTimeout(tick, 4000);
        if(typeof feat !== "undefined" && feat.timers) feat.timers.push(autoT);
    };
    PBG.passN = () => Z().n;
    PBG.plazaNew = 0;
    const realN = () => (PBG.real && PBG.real.unique) || 0;
    const totalN = () => Z().n + realN();
    const progress = () => { const s = PBG.sv(), clr = Object.values(s.clear || {}).reduce((a, b) => a + (b || 0), 0); return clr + Math.floor(Z().n / 5) + Math.floor(PBG.metN() / 5) + Object.keys(s.pzDone || {}).length * 2; };
    const hatOpen = (k) => k === 0 || progress() >= k * 3;

    // ---------- 見た目 ----------
    function css(){
        if(document.getElementById("plzCss")) return;
        const st = document.createElement("style"); st.id = "plzCss";
        st.textContent = "#profileSheet:has(.plz-wrap){width:min(560px,100%);overflow-x:hidden}#profileSheet:has(.plz-wrap) *{min-width:0}.plz-top,.plz-wrap,.plz-chips,.plz-card,.plz-shelf{flex:none;width:100%;box-sizing:border-box}.plz-top{text-align:center;margin:2px 0 6px}.plz-n{font-size:2em;font-weight:900;line-height:1.15}.plz-n small{font-size:.5em;font-weight:700;margin-left:4px}.plz-sub{font-size:.82em;opacity:.85}"
            + ".plz-wrap{position:relative;max-width:520px;margin:0 auto;border-radius:14px;overflow:hidden;border:1px solid rgba(255,255,255,.2);background:#10182c}.plz-wrap canvas{display:block;width:100%;height:auto;touch-action:manipulation;cursor:pointer;transition:opacity .25s}"
            + ".plz-ban{position:absolute;left:8px;right:8px;top:8px;padding:8px 10px;border-radius:12px;background:rgba(20,26,56,.9);color:#fff;text-align:center;font-weight:700;font-size:.92em;pointer-events:none}"
            + ".plz-card{min-height:96px;margin:8px auto;max-width:520px;border-radius:12px;padding:8px 10px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.15);line-height:1.5}"
            + ".plz-chips{display:flex;flex-wrap:wrap;gap:6px;padding:4px 2px;max-width:520px;margin:0 auto}.plz-chips button{white-space:normal;max-width:100%;border-radius:999px;padding:5px 10px;font:inherit;font-size:.82em}.plz-chips button.new{border-color:#ffd24d}.plz-chips button.more{border-style:dashed;font-weight:800}"
            + ".plz-tbl{width:100%;max-width:520px;margin:4px auto 0;border-collapse:collapse;table-layout:fixed;font-size:.82em}.plz-tbl th,.plz-tbl td{padding:4px 6px;border:1px solid rgba(255,255,255,.18);text-align:left;overflow-wrap:anywhere}.plz-tbl th{background:rgba(255,255,255,.08)}.plz-tbl td:nth-child(1){width:2.4em;text-align:center}.plz-tbl td:nth-child(3),.plz-tbl th:nth-child(3){width:5.2em;text-align:center}.plz-tbl button{width:100%;padding:3px 4px;font:inherit;font-size:.9em;border-radius:8px}.plz-tbl tr.new td:nth-child(2){color:#ffd24d;font-weight:700}"
            + ".plz-shelf{display:grid;grid-template-columns:repeat(auto-fill,minmax(86px,1fr));gap:8px;padding:6px 2px 10px;max-width:520px;margin:0 auto}.plz-tile{min-width:0;border-radius:12px;padding:8px 6px;text-align:center;border:1px solid rgba(255,255,255,.2);background:rgba(120,140,255,.14);color:inherit;font:inherit;cursor:pointer;overflow-wrap:anywhere}"
            + ".plz-tile.feat{background:rgba(255,200,90,.2);border-color:rgba(255,210,120,.55)}.plz-tile .ic{font-size:1.9em;display:block}.plz-tile b{display:block;font-size:.78em;line-height:1.25}.plz-tile small{display:block;font-size:.68em;opacity:.8}"
            + ".plz-sw{display:inline-block;width:32px;height:32px;border-radius:50%;border:2px solid rgba(255,255,255,.5);margin:2px;padding:0}.plz-sw.on{outline:3px solid #ffd24d}.plz-hats button{margin:2px;padding:6px 8px;border-radius:10px;font:inherit;font-size:.8em}.plz-hats button.on{outline:3px solid #ffd24d}";
        document.head.appendChild(st);
    }

    // ---------- 絵：背景（時間・町のレベルで かわる）----------
    const phase = () => { const h = new Date(Date.now() + 9 * 3600000).getUTCHours(); return h >= 6 && h < 16 ? "day" : h >= 16 && h < 19 ? "dusk" : "night"; };
    const DPR = () => Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    function makeBg(stage, ph){
        const dpr = DPR(), cv = document.createElement("canvas"); cv.width = W * dpr; cv.height = H * dpr;
        const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0);
        const night = ph === "night", dusk = ph === "dusk";
        const g = c.createLinearGradient(0, 0, 0, 132), cols = night ? ["#0b1b4a", "#2e4aa8"] : dusk ? ["#ff9a6b", "#ffd6a0"] : ["#7fc8ff", "#e6f6ff"];
        g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]); c.fillStyle = g; c.fillRect(0, 0, W, 136);
        if(night){ for(let k = 0; k < 36; k++){ c.fillStyle = "#fff8d6"; c.beginPath(); c.arc((k * 97 + 23) % W, (k * 61 + 11) % 100, k % 5 === 0 ? 1.6 : .9, 0, 6.283); c.fill(); } c.fillStyle = "#fff6c8"; c.beginPath(); c.arc(300, 34, 15, 0, 6.283); c.fill(); c.fillStyle = "#e9dca0"; c.beginPath(); c.arc(295, 30, 3, 0, 6.283); c.fill(); }
        else{ c.fillStyle = dusk ? "#ffb15a" : "#fff4a8"; c.beginPath(); c.arc(dusk ? 40 : 290, dusk ? 100 : 30, 15, 0, 6.283); c.fill(); if(!dusk){ c.fillStyle = "rgba(255,255,255,.85)"; [[60, 34, 22], [92, 40, 16], [200, 26, 20], [226, 32, 14]].forEach((q) => { c.beginPath(); c.ellipse(q[0], q[1], q[2], q[2] / 3, 0, 0, 6.283); c.fill(); }); } }
        c.fillStyle = night ? "#1f4d3a" : dusk ? "#6a9a5a" : "#8fd18a"; c.beginPath(); c.moveTo(0, 136); for(let x = 0; x <= W; x += 10) c.lineTo(x, 112 + Math.sin(x / 38) * 9); c.lineTo(W, 136); c.fill();
        if(stage >= 6 && !night){ ["#ff5d5d", "#ffa24d", "#ffe45d", "#5dd27a", "#5da8ff", "#8b6bff"].forEach((col, k) => { c.strokeStyle = col; c.globalAlpha = .55; c.lineWidth = 4; c.beginPath(); c.arc(130, 130, 108 - k * 4, Math.PI, 0); c.stroke(); }); c.globalAlpha = 1; }
        const house = (x, w, h, wall, roof) => { c.fillStyle = wall; c.fillRect(x, 132 - h, w, h); c.fillStyle = roof; c.beginPath(); c.moveTo(x - 4, 132 - h); c.lineTo(x + w / 2, 132 - h - 16); c.lineTo(x + w + 4, 132 - h); c.fill(); c.fillStyle = "#7a4a2b"; c.fillRect(x + w / 2 - 3, 122, 6, 10); c.fillStyle = night ? "#ffe27a" : "#fff4b8"; c.fillRect(x + 5, 132 - h + 7, 6, 6); c.fillRect(x + w - 11, 132 - h + 7, 6, 6); };
        const tree = (x, k) => { c.fillStyle = "#6b4a2e"; c.fillRect(x - 2, 132 - 14 * k, 4, 14 * k); c.fillStyle = night ? "#256b45" : "#3f9a56"; c.beginPath(); c.arc(x, 132 - 18 * k, 10 * k, 0, 6.283); c.fill(); };
        tree(58, 1.1); tree(318, 1.0);
        if(stage >= 1) house(80, 34, 28, "#ffe0b8", "#d9534f");
        if(stage >= 2) house(122, 30, 24, "#cfe8ff", "#4d7fc0");
        if(stage >= 3){ c.fillStyle = "#fff3c4"; c.fillRect(240, 102, 40, 30); c.fillStyle = "#e8734a"; c.beginPath(); c.moveTo(236, 102); c.lineTo(284, 102); c.lineTo(280, 114); c.lineTo(240, 114); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 3; for(let k = 0; k < 5; k++){ c.beginPath(); c.moveTo(243 + k * 8, 102); c.lineTo(243 + k * 8, 113); c.stroke(); } }
        if(stage >= 5){ c.fillStyle = "#e8dcc0"; c.fillRect(290, 70, 22, 62); c.fillStyle = "#c0504d"; c.beginPath(); c.moveTo(286, 70); c.lineTo(301, 50); c.lineTo(316, 70); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(301, 86, 7, 0, 6.283); c.fill(); c.strokeStyle = "#444"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(301, 86); c.lineTo(301, 81); c.moveTo(301, 86); c.lineTo(305, 88); c.stroke(); }
        if(stage >= 6){ c.fillStyle = "#e9e1f5"; c.fillRect(170, 90, 56, 42); c.fillStyle = "#d9cdee"; c.fillRect(164, 80, 12, 52); c.fillRect(220, 80, 12, 52); c.fillStyle = "#8a5ac0"; [[164, 80], [220, 80]].forEach((q) => { c.beginPath(); c.moveTo(q[0] - 2, q[1]); c.lineTo(q[0] + 6, q[1] - 16); c.lineTo(q[0] + 14, q[1]); c.fill(); }); c.fillStyle = "#7a4a8a"; c.beginPath(); c.moveTo(188, 132); c.lineTo(188, 120); c.arc(198, 120, 10, Math.PI, 0); c.lineTo(208, 132); c.fill(); }
        c.fillStyle = night ? "#2c6b4a" : dusk ? "#5da35a" : "#79c76c"; c.fillRect(0, 130, W, H - 130);
        c.fillStyle = night ? "#2a5c3e" : "#69b95d"; c.fillRect(0, 130, W, 4);
        // 石だたみの ひろば
        c.fillStyle = night ? "#8a8470" : "#e9dcc0"; c.beginPath(); c.ellipse(180, 186, 168, 46, 0, 0, 6.283); c.fill();
        c.strokeStyle = night ? "rgba(0,0,0,.18)" : "rgba(140,110,70,.25)"; c.lineWidth = 1;
        for(let k = -3; k <= 3; k++){ c.beginPath(); c.ellipse(180, 186, 168 - Math.abs(k) * 6, 46, 0, 0, 6.283); if(k === 0) c.stroke(); }
        for(let k = 0; k < 14; k++){ c.beginPath(); c.moveTo(40 + k * 21, 150); c.lineTo(32 + k * 24, 226); c.stroke(); }
        // 噴水の ふち
        c.fillStyle = "#cfd8e8"; c.beginPath(); c.ellipse(180, 156, 26, 8, 0, 0, 6.283); c.fill(); c.fillStyle = "#7fc4f2"; c.beginPath(); c.ellipse(180, 154, 20, 5.5, 0, 0, 6.283); c.fill(); c.fillStyle = "#cfd8e8"; c.fillRect(178, 138, 4, 16);
        // 入り口（ゲート）
        c.fillStyle = "#8b6a40"; c.fillRect(2, 134, 7, 50); c.fillRect(24, 134, 7, 50); c.fillStyle = "#b88a5a"; rr(c, 0, 128, 34, 10, 4); c.fill(); c.fillStyle = "#ffe27a"; c.beginPath(); c.arc(17, 146, 4, 0, 6.283); c.fill();
        c.fillStyle = "#fff"; c.font = "bold 7px sans-serif"; c.textAlign = "center"; c.fillText(T(["広場", "Square", "广场", "광장"]), 17, 136);
        // 出口（ゲームの もん）
        c.fillStyle = "#6b4aa0"; c.fillRect(330, 130, 8, 52); c.fillRect(352, 130, 8, 52); c.fillStyle = "#8a6ac8"; rr(c, 326, 122, 34, 12, 5); c.fill(); c.fillStyle = "#fff"; c.font = "9px sans-serif"; c.fillText("🎮", 343, 132);
        if(night){ c.fillStyle = "rgba(8,16,48,.30)"; c.fillRect(0, 0, W, H); } else if(dusk){ c.fillStyle = "rgba(255,140,60,.12)"; c.fillRect(0, 0, W, H); }
        return cv;
    }
    function drawHat(c, k, x, y){   // (x, y) ＝ あたまの いちばん上
        const f = (col) => { c.fillStyle = col; };
        if(k === 1){ f("#e5484d"); c.beginPath(); c.arc(x, y + 4, 7, Math.PI, 0); c.fill(); c.fillRect(x - 1, y + 3, 9, 2.2); }
        else if(k === 2){ [0, 72, 144, 216, 288].forEach((a) => { f("#ff7fa8"); c.beginPath(); c.arc(x + 5 + 2.6 * Math.cos(a * .01745), y + 2 + 2.6 * Math.sin(a * .01745), 2.2, 0, 6.283); c.fill(); }); f("#ffd24d"); c.beginPath(); c.arc(x + 5, y + 2, 1.7, 0, 6.283); c.fill(); }
        else if(k === 3){ f("#ffd24d"); c.beginPath(); for(let i = 0; i < 10; i++){ const a = -1.5708 + i * .6283, r = i % 2 ? 2.4 : 5.4; c.lineTo(x + Math.cos(a) * r, y - 3 + Math.sin(a) * r); } c.fill(); }
        else if(k === 4){ f("#ffcf33"); c.beginPath(); c.moveTo(x - 6, y + 3); c.lineTo(x - 6, y - 4); c.lineTo(x - 3, y); c.lineTo(x, y - 6); c.lineTo(x + 3, y); c.lineTo(x + 6, y - 4); c.lineTo(x + 6, y + 3); c.fill(); }
        else if(k === 5){ f("#6a4bc8"); c.beginPath(); c.moveTo(x - 5, y + 3); c.lineTo(x + 1, y - 13); c.lineTo(x + 6, y + 3); c.fill(); c.beginPath(); c.ellipse(x, y + 3, 9, 2.4, 0, 0, 6.283); c.fill(); f("#ffd24d"); c.fillRect(x - 4, y - 1, 8, 1.6); }
        else if(k === 6){ f("#fff"); c.beginPath(); c.arc(x - 3, y - 2, 4, 0, 6.283); c.arc(x + 3, y - 2, 4, 0, 6.283); c.arc(x, y - 5, 4, 0, 6.283); c.fill(); c.fillRect(x - 6, y - 1, 12, 5); }
        else if(k === 7){ f("#ff5d8a"); c.beginPath(); c.moveTo(x, y); c.lineTo(x - 7, y - 5); c.lineTo(x - 7, y + 3); c.fill(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 7, y - 5); c.lineTo(x + 7, y + 3); c.fill(); f("#c93a66"); c.beginPath(); c.arc(x, y, 2, 0, 6.283); c.fill(); }
        else if(k === 8){ f("#6b4a2e"); c.beginPath(); c.moveTo(x - 7, y + 3); c.lineTo(x - 5, y - 6); c.lineTo(x - 1, y + 1); c.fill(); c.beginPath(); c.moveTo(x + 7, y + 3); c.lineTo(x + 5, y - 6); c.lineTo(x + 1, y + 1); c.fill(); f("#ffb3c1"); c.beginPath(); c.moveTo(x - 5.5, y + 1); c.lineTo(x - 4.8, y - 3); c.lineTo(x - 2.5, y + 1); c.fill(); c.beginPath(); c.moveTo(x + 5.5, y + 1); c.lineTo(x + 4.8, y - 3); c.lineTo(x + 2.5, y + 1); c.fill(); }
        else if(k === 9){ c.strokeStyle = "#ffe27a"; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y - 5, 6.5, 2.2, 0, 0, 6.283); c.stroke(); }
        else if(k === 10){ c.strokeStyle = "#3f9a56"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y + 2); c.lineTo(x, y - 4); c.stroke(); f("#5dd27a"); c.beginPath(); c.ellipse(x - 3, y - 5, 3.6, 1.8, -.5, 0, 6.283); c.fill(); c.beginPath(); c.ellipse(x + 3, y - 5, 3.6, 1.8, .5, 0, 6.283); c.fill(); }
    }
    function drawPerson(c, w, t){
        const bob = w.moving && !reduce() ? Math.abs(Math.sin(t * 9 + w.ph)) * 1.6 : 0, x = w.x, y = w.y, lf = w.moving ? Math.sin(t * 9 + w.ph) * 2 : 0;
        c.save(); c.globalAlpha = w.alpha === undefined ? 1 : w.alpha; c.translate(x, y); c.scale(1.28, 1.28); c.translate(-x, -y);
        c.fillStyle = "rgba(0,0,0,.22)"; c.beginPath(); c.ellipse(x, y, 7, 2.5, 0, 0, 6.283); c.fill();
        if(w.real){ c.strokeStyle = "#5da8ff"; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y, 9, 3.4, 0, 0, 6.283); c.stroke(); }
        if(w.sel){ c.strokeStyle = "#ffd24d"; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 11, 4, 0, 0, 6.283); c.stroke(); }
        c.fillStyle = "#3a3f5a"; c.fillRect(x - 4, y - 4 - bob, 3, 4 + lf * .4); c.fillRect(x + 1, y - 4 - bob, 3, 4 - lf * .4);
        c.fillStyle = "hsl(" + w.hue + ",65%,56%)"; rr(c, x - 5.5, y - 13 - bob, 11, 10, 3); c.fill();
        c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(x - 3, y - 11 - bob, 6, 2);
        const hy = y - 19 - bob;
        c.fillStyle = w.look.skin; c.beginPath(); c.arc(x, hy, 6.2, 0, 6.283); c.fill();
        c.fillStyle = w.look.hair; c.beginPath(); c.arc(x, hy - .6, 6.4, Math.PI * 1.02, Math.PI * 1.98); c.fill();
        if(w.look.hs === 1) c.fillRect(x - 6.2, hy - 1, 3, 5); else if(w.look.hs === 2){ c.beginPath(); c.arc(x, hy - 7, 2.6, 0, 6.283); c.fill(); }
        const fx = (w.face || 1) * 1.2; c.fillStyle = "#222"; c.fillRect(x - 2.8 + fx, hy + .4, 1.5, 2); c.fillRect(x + 1.4 + fx, hy + .4, 1.5, 2);
        c.fillStyle = "#d9737a"; c.fillRect(x - .6 + fx, hy + 3.4, 2, 1);
        if(w.hat) drawHat(c, w.hat, x, hy - 6);
        c.restore();
    }
    function bubble(c, x, y, text){
        let s = String(text); if(s.length > 17) s = s.slice(0, 16) + "…";
        c.font = "bold 10px sans-serif"; const w = Math.min(160, c.measureText(s).width + 14), bx = Math.max(2, Math.min(W - w - 2, x - w / 2)), by = Math.max(2, y - 20);
        c.fillStyle = "rgba(255,255,255,.97)"; rr(c, bx, by, w, 16, 6); c.fill();
        c.beginPath(); c.moveTo(x - 3, by + 15.5); c.lineTo(x + 3, by + 15.5); c.lineTo(x, by + 21); c.fill();
        c.fillStyle = "#222"; c.textAlign = "center"; c.fillText(s, bx + w / 2, by + 11.5);
    }

    // ---------- ひろばの なかみ ----------
    let P = null;
    function lookOf(key){ const r = PBG.rngOf(hstr(key)), hs = Math.floor(r() * 3); return {skin: SKIN[Math.floor(r() * SKIN.length)], hair: HAIR[Math.floor(r() * HAIR.length)], hs}; }
    function mkNpc(i, at){
        const p = PBG.npc(i), r = PBG.rngOf(i * 33 + 5);
        return {key: "n" + i, id: i, npc: p, name: p.name, hue: p.hue, look: lookOf("n" + i), hat: r() < .3 ? 1 + Math.floor(r() * 10) : 0, x: at ? at.x : X0 + r() * (X1 - X0), y: at ? at.y : Y0 + r() * (Y1 - Y0), tx: 0, ty: 0, sp: 24 + r() * 18, wait: r() * 2, ph: r() * 6.28, face: 1, moving: false, t: 0};
    }
    function mkReal(c, at){
        const r = PBG.rngOf(hstr(c.id));
        return {key: "r" + c.id, real: c, name: c.name || "ユーザー", hue: hstr(c.id) % 360, look: lookOf("r" + c.id), hat: r() < .4 ? 1 + Math.floor(r() * 10) : 0, x: at ? at.x : X0 + r() * (X1 - X0), y: at ? at.y : Y0 + r() * (Y1 - Y0), tx: 0, ty: 0, sp: 24 + r() * 16, wait: r() * 2, ph: r() * 6.28, face: 1, moving: false, t: 0};
    }
    function mkMe(){
        const z = Z(), nm = (typeof state !== "undefined" && state.profile && state.profile.display_name) || T(["あなた", "You", "你", "나"]);
        return {key: "me", me: true, name: nm, hue: z.me.hue, look: {skin: SKIN[z.me.skin] || SKIN[0], hair: HAIR[hstr(nm) % HAIR.length], hs: hstr(nm) % 3}, hat: z.me.hat, x: 180, y: 190, tx: 180, ty: 190, sp: 44, wait: 0, ph: 0, face: 1, moving: false, t: 0};
    }
    const setMeLook = () => { if(!P) return; const z = Z(); P.me.hue = z.me.hue; P.me.hat = z.me.hat; P.me.look.skin = SKIN[z.me.skin] || SKIN[0]; };
    const find = (k) => P && P.ws.find((w) => w.key === k);
    function spawnAtGate(w, text){ w.x = GATE.x; w.y = GATE.y + (Math.random() * 14 - 7); w.alpha = reduce() ? 1 : 0; w.face = 1; w.tx = X0 + 20 + Math.random() * 120; w.ty = Y0 + Math.random() * (Y1 - Y0); w.wait = 0; w.bub = {text, until: P.t + 3.2}; w.spark = reduce() ? 0 : 1; P.ws.push(w); }

    function can(i){ const s = PBG.sv(); return !s.met[i] ? "new" : (s.again && s.again[i] !== PBG.dayNo() ? "again" : false); }
    const PLZ_SHOW = 3;   // 人は 3人まで ならべ、のこりは「＋」ボタンで 表に ひらく（よこはみだし なし）
    function chipsHtml(){
        const ws = P.ws.filter((w) => !w.me).slice().reverse().slice(0, 30), isNew = (w) => (w.npc && can(w.id)) || (w.real && w.real.seen === false);
        const head = ws.slice(0, PLZ_SHOW), rest = ws.slice(PLZ_SHOW);
        let h = head.map((w) => '<button type="button" class="button-secondary' + (isNew(w) ? " new" : "") + '" data-t="pbg:pl_sel" data-k="' + w.key + '">' + (w.npc ? w.npc.emo : "👤") + " " + esc(w.name) + ((w.npc && can(w.id)) ? " ❗" : "") + '</button>').join("");
        if(rest.length){
            const open = !!P.more;
            h += '<button type="button" class="button-secondary more" data-t="pbg:pl_more" aria-expanded="' + open + '">' + (open ? "－ " + T(["閉じる", "Close", "收起", "닫기"]) : "＋ " + rest.length + T(["人", " more", "人", "명"])) + '</button>';
            if(open) h += '<table class="plz-tbl"><thead><tr><th></th><th>' + T(["名前", "Name", "名字", "이름"]) + '</th><th></th></tr></thead><tbody>' +
                rest.map((w) => '<tr' + (isNew(w) ? ' class="new"' : "") + '><td>' + (w.npc ? w.npc.emo : "👤") + '</td><td>' + esc(w.name) + ((w.npc && can(w.id)) ? " ❗" : "") + '</td><td><button type="button" class="button-secondary" data-t="pbg:pl_sel" data-k="' + w.key + '">' + T(["選ぶ", "Pick", "选择", "선택"]) + '</button></td></tr>').join("") + '</tbody></table>';
        }
        return h;
    }
    function shelfHtml(){
        const s = PBG.sv(), f = FEAT.map((id) => PBG.games.findIndex((g) => g.id === id)).filter((i) => i >= 0), rest = PBG.games.map((g, i) => i).filter((i) => f.indexOf(i) < 0);
        const open = !!PBG.gmore, list = open ? f.concat(rest) : f;
        const tile = (i) => { const g = PBG.games[i]; return '<button type="button" class="plz-tile' + (f.indexOf(i) >= 0 ? " feat" : "") + '" data-t="pbg:pl_go" data-i="' + i + '"><span class="ic">' + g.icon + '</span><b>' + esc(short(T(g.n))) + '</b><small>' + esc(g.prog ? g.prog(s) : (s.clear[g.id] || 0) + " / 10") + '</small></button>'; };
        const more = rest.length ? '<button type="button" class="plz-tile" data-t="pbg:pl_gmore" aria-expanded="' + open + '"><span class="ic">' + (open ? "－" : "＋") + '</span><b>' + (open ? T(["閉じる", "Close", "收起", "닫기"]) : T(["ほかのゲーム", "More games", "更多游戏", "다른 게임"])) + '</b><small>' + (open ? "" : rest.length + T(["本", " more", "款", "개"])) + '</small></button>' : "";
        return list.map(tile).join("") + more;
    }
    function cardNpc(w){
        const i = w.id, p = w.npc, s = PBG.sv(), met = !!s.met[i], c = can(i), fav = PBG.games[p.gi], lv = (s.hl && s.hl[i]) || 0, inP = (s.party || []).indexOf(i) >= 0;
        return PBG.card(p, false).replace("</span></div>", "") + '<small>' + T(["好きなゲーム", "Favorite game", "最喜欢的游戏", "좋아하는 게임"]) + "：" + (fav ? esc(short(T(fav.n))) : "") + (met ? "　⭐Lv" + lv : "") + '</small></span></div>' +
            '<div class="pbg-msg" style="min-height:0">「' + esc(PBG.greet(p)) + '」</div><div class="pbg-row">' +
            (c ? '<button type="button" data-t="pbg:pl_hi" data-i="' + i + '">👋 ' + (c === "new" ? T(["あいさつ（🧩+1 ⚔+" + p.pop + "）", "Say hi (🧩+1 ⚔+" + p.pop + ")", "打招呼（🧩+1 ⚔+" + p.pop + "）", "인사 (🧩+1 ⚔+" + p.pop + ")"]) : T(["あいさつ（⭐Lv↑）", "Say hi (⭐Lv↑)", "打招呼（⭐Lv↑）", "인사 (⭐Lv↑)"])) + '</button>' : '<span class="meta">✅ ' + T(["今日はあいさつ済み", "Greeted today", "今天已问候", "오늘은 인사 완료"]) + '</span>') +
            (met ? '<button type="button" class="button-secondary" data-t="pbg:pl_pt" data-i="' + i + '">' + (inP ? "✅ " : "➕ ") + T(["仲間", "Party", "伙伴", "동료"]) + '</button>' : "") +
            (fav ? '<button type="button" class="button-secondary" data-t="pbg:pl_with" data-i="' + i + '">🎮 ' + T(["いっしょに遊ぶ", "Play together", "一起玩", "같이 놀기"]) + '</button>' : "") + '</div>';
    }
    function cardReal(w){
        const c = w.real, gr = (typeof PB_GREET !== "undefined" && PB_GREET[c.greeting_id]) || "", mo = (typeof PB_MOOD !== "undefined" && PB_MOOD[c.mood_id]) || ["🙂", ""];
        return '<div class="pbg-npc" style="--h:' + w.hue + '"><span class="pbg-av">👤</span><span><b>' + esc(w.name) + '</b>' + (c.friend ? " 🤝" : "") + '<small>' + mo[0] + " " + esc(mo[1]) + " ／ " + (c.count || 1) + T(["回すれ違い", " meetings", "次擦肩", "번 만남"]) + '</small></span></div>' +
            (gr ? '<div class="pbg-msg" style="min-height:0">「' + esc(gr) + '」</div>' : "") +
            '<div class="pbg-row"><button type="button" data-t="pb:chat" data-id="' + esc(c.id) + '">💬 ' + T(["チャット", "Chat", "聊天", "채팅"]) + '</button><button type="button" class="button-secondary" data-t="pb:prof" data-id="' + esc(c.id) + '">👤 ' + T(["プロフィール", "Profile", "资料", "프로필"]) + '</button></div>';
    }
    function cardMe(){
        const z = Z(), sw = HUES.map((h) => '<button type="button" class="plz-sw' + (z.me.hue === h ? " on" : "") + '" style="background:hsl(' + h + ',65%,56%)" data-t="pbg:pl_col" data-h="' + h + '" aria-label="color"></button>').join(""),
            sk = SKIN.map((c, k) => '<button type="button" class="plz-sw' + (z.me.skin === k ? " on" : "") + '" style="background:' + c + '" data-t="pbg:pl_skin" data-k="' + k + '" aria-label="skin"></button>').join(""),
            hats = HATN.map((n, k) => '<button type="button" class="button-secondary' + (z.me.hat === k ? " on" : "") + '" data-t="pbg:pl_hat" data-k="' + k + '"' + (hatOpen(k) ? "" : " disabled") + '>' + (hatOpen(k) ? "" : "🔒 ") + esc(T(n)) + '</button>').join("");
        const next = HATN.findIndex((_, k) => !hatOpen(k));
        return '<b>' + T(["あなたの姿", "Your look", "你的外观", "나의 모습"]) + '</b><div>' + sw + '</div><div>' + sk + '</div><div class="plz-hats">' + hats + '</div>' +
            '<div class="meta">' + (next >= 0 ? T(["帽子は遊ぶほど増えます（次：" + (next * 3 - progress()) + "ポイント）", "Hats unlock as you play (next: " + (next * 3 - progress()) + " pts)", "玩得越多帽子越多（下一个：" + (next * 3 - progress()) + "分）", "놀수록 모자가 늘어요 (다음: " + (next * 3 - progress()) + "점)"]) : T(["帽子全部揃いました！", "All hats unlocked!", "帽子全部解锁！", "모자를 모두 모았어요!"])) + '</div>';
    }
    function cardHint(){
        const z = Z();
        if(!z.intro){ z.intro = 1; PBG.save(); return '<b>' + T(["ようこそ、広場へ！", "Welcome to the square!", "欢迎来到广场！", "광장에 오신 걸 환영해요!"]) + '</b><br>' + T(["① ゲートから人が歩いて来ます。すれ違った人です。", "① People walk in through the gate. They are the folks you passed.", "① 路过的人会从大门走进来。", "① 스쳐 지나간 사람들이 문으로 걸어와요."]) + "<br>" + T(["② 人を触ると「あいさつ」できます。", "② Tap someone to say hi.", "② 点一下对方就能打招呼。", "② 사람을 누르면 인사할 수 있어요."]) + "<br>" + T(["③ 下のゲームを選ぶと、みんなで出口へ出発！", "③ Pick a game below and your group heads for the gate!", "③ 选下面的游戏，大家一起出发！", "③ 아래 게임을 고르면 모두 출구로 출발해요!"]); }
        return T(["人や自分を触ってみよう。床を触るとあなたが歩きます。", "Tap a person or yourself. Tap the ground to walk there.", "点一下人或自己吧。点地面就能走过去。", "사람이나 나를 눌러 보세요. 바닥을 누르면 걸어가요."]);
    }
    function showCard(html){ const e = document.getElementById("plzCard"); if(e) e.innerHTML = html; }
    function select(k){
        if(!P) return; P.ws.forEach((w) => { w.sel = false; }); const w = find(k);
        if(!w){ showCard(cardHint()); return; }
        w.sel = true; P.sel = k; w.bub = {text: w.me ? ((typeof pb !== "undefined" && pb.st && typeof PB_GREET !== "undefined" && PB_GREET[pb.st.greeting_id]) || T(["こんにちは！", "Hello!", "你好！", "안녕!"])) : (w.npc ? T(["やあ！", "Hi!", "嗨！", "안녕!"]) : "👋"), until: P.t + 2.4};
        showCard(w.me ? cardMe() : w.npc ? cardNpc(w) : cardReal(w));
    }
    function hud(){
        const a = document.getElementById("plzN"), b = document.getElementById("plzSub"), z = Z();
        if(a) a.textContent = num(P ? P.shown : totalN());
        if(b){ b.innerHTML = T(["今日", "Today", "今天", "오늘"]) + " <b>" + (z.day === PBG.dayNo() ? z.dn : 0) + "</b>　NPC <b>" + num(z.n) + "</b>　" + T(["本物", "Real", "真人", "실제"]) + " <b>" + num(realN()) + "</b>" + (typeof pbLevel === "function" ? "<br>🏘 " + esc(pbLevel(totalN())) : ""); }
        const ch = document.getElementById("plzChips"); if(ch && P){ const h = chipsHtml(); if(ch.__h !== h){ ch.__h = h; ch.innerHTML = h; } }
    }
    function banner(text, ms){ const e = document.getElementById("plzBan"); if(!e) return; e.textContent = text; e.hidden = false; clearTimeout(P && P.banT); if(P) P.banT = setTimeout(() => { e.hidden = true; }, ms || 5000); }

    // ---------- うごき ----------
    function stepW(w, dt){
        w.t += dt; if(w.alpha !== undefined && w.alpha < 1) w.alpha = Math.min(1, w.alpha + dt * 2.5);
        if(w.spark) w.spark = Math.max(0, w.spark - dt * 1.4);
        let tx = w.tx, ty = w.ty, sp = w.sp;
        if(w.me){ tx = w.tx; ty = w.ty; }
        else if(w.follow){ const m = P.me, k = w.fi; const col = Math.floor(k / 2); tx = m.x - m.face * 13 * (col + 1) - (k % 2 ? 4 : 0); ty = m.y + (k % 2 ? 7 : -7); sp = Math.max(32, m.sp * 1.05); }
        else if(w.wait > 0){ w.wait -= dt; w.moving = false; return; }
        const dx = tx - w.x, dy = ty - w.y, d = Math.hypot(dx, dy);
        if(d < 2.5){ w.moving = false; if(!w.me && !w.follow){ w.wait = 1 + Math.random() * 3.5; w.tx = X0 + Math.random() * (X1 - X0); w.ty = Y0 + Math.random() * (Y1 - Y0); } return; }
        const m = Math.min(d, sp * dt); w.x += dx / d * m; w.y += dy / d * m; w.moving = true; if(Math.abs(dx) > 1) w.face = dx > 0 ? 1 : -1;
    }
    function frame(now){
        if(!P || !document.getElementById("plzCv")){ stopLoop(); return; }
        P.raf = requestAnimationFrame(frame);
        if(document.hidden){ P.last = now; return; }
        const dt = Math.min(.06, (now - P.last) / 1000); P.last = now; P.t += dt;
        const rm = reduce();
        if(!rm) P.ws.forEach((w) => stepW(w, dt)); else P.ws.forEach((w) => { if(w.alpha !== undefined && w.alpha < 1) w.alpha = 1; });
        // ゲートに ついた人の じゅんばん
        if(P.q.length && P.t >= P.nextArrive){ P.nextArrive = P.t + 1.3; const o = P.q.shift(); arrive(o); }
        if(P.t >= P.nextSync){ P.nextSync = P.t + 20; const r = PBG.autoPass(); if(r.list.length) r.list.forEach((o) => P.q.push(o)); if(r.gifts.length) giftBanner(r.gifts); }
        if(P.go){ const m = P.me, d = Math.hypot(DOOR.x - 8 - m.x, DOOR.y - m.y), el = P.t - P.go.t0; if((d < 10 && el > .4) || el > 3){ goNow(); return; } }
        draw();
    }
    function draw(){
        const cv = document.getElementById("plzCv"); if(!cv) return; const c = P.c, t = P.t;
        if(P.bgKey !== P.stage + phase()){ P.bgKey = P.stage + phase(); P.bg = makeBg(P.stage, phase()); }
        c.setTransform(P.dpr, 0, 0, P.dpr, 0, 0); c.clearRect(0, 0, W, H); c.drawImage(P.bg, 0, 0, W, H);
        // 噴水
        for(let k = 0; k < 5; k++){ const a = (k - 2) * .38, hgt = 17 + (P.stage >= 4 ? 7 : 0) + (reduce() ? 0 : Math.sin(t * 3 + k) * 2); c.strokeStyle = "rgba(190,230,255,.9)"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(180, 139); c.quadraticCurveTo(180 + a * 26, 139 - hgt, 180 + a * 36, 150); c.stroke(); }
        if(phase() === "night"){ [[24, 150], [336, 150]].forEach((q) => { const g = c.createRadialGradient(q[0], q[1], 1, q[0], q[1], 34); g.addColorStop(0, "rgba(255,226,122,.55)"); g.addColorStop(1, "rgba(255,226,122,0)"); c.fillStyle = g; c.fillRect(q[0] - 34, q[1] - 34, 68, 68); }); }
        if(P.go){ const g = c.createRadialGradient(DOOR.x + 4, DOOR.y - 14, 2, DOOR.x + 4, DOOR.y - 14, 36); g.addColorStop(0, "rgba(200,170,255,.75)"); g.addColorStop(1, "rgba(200,170,255,0)"); c.fillStyle = g; c.fillRect(DOOR.x - 32, DOOR.y - 50, 72, 72); }
        P.ws.slice().sort((a, b) => a.y - b.y).forEach((w) => {
            drawPerson(c, w, t);
            if(w.spark > 0){ c.strokeStyle = "rgba(255,226,122," + w.spark.toFixed(2) + ")"; c.lineWidth = 2; c.beginPath(); c.arc(w.x, w.y - 15, 22 * (1 - w.spark) + 5, 0, 6.283); c.stroke(); }
            if(w.npc && !w.sel && can(w.id)){ const by = reduce() ? 0 : Math.sin(t * 5 + w.ph) * 1.4; c.fillStyle = "#ffd24d"; c.beginPath(); c.arc(w.x + 11, w.y - 44 + by, 5, 0, 6.283); c.fill(); c.fillStyle = "#533"; c.font = "bold 8px sans-serif"; c.textAlign = "center"; c.fillText("!", w.x + 11, w.y - 41.2 + by); }
            if(w.real && w.real.seen === false && !w.sel){ c.fillStyle = "#ff5d7a"; rr(c, w.x - 11, w.y - 47, 22, 9, 4); c.fill(); c.fillStyle = "#fff"; c.font = "bold 7px sans-serif"; c.textAlign = "center"; c.fillText("NEW", w.x, w.y - 40); }
            if(w.me){ c.fillStyle = "#ffd24d"; const by = reduce() ? 0 : Math.sin(t * 5) * 1.3; c.beginPath(); c.moveTo(w.x - 4, w.y - 50 + by); c.lineTo(w.x + 4, w.y - 50 + by); c.lineTo(w.x, w.y - 44 + by); c.fill(); }
            if(w.follow){ c.fillStyle = "#5dd27a"; c.beginPath(); c.arc(w.x - 10, w.y - 38, 2.4, 0, 6.283); c.fill(); }
        });
        P.ws.forEach((w) => { if(w.bub && w.bub.until > t) bubble(c, w.x, w.y - 46, w.bub.text); if(w.sel || w.me){ c.font = "bold 9px sans-serif"; c.textAlign = "center"; c.lineWidth = 3; c.strokeStyle = "rgba(0,0,0,.65)"; c.strokeText(w.name, w.x, w.y + 13); c.fillStyle = "#fff"; c.fillText(w.name, w.x, w.y + 13); } });
        if(P.tap && P.tap.until > t){ c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 1.6; c.beginPath(); c.ellipse(P.tap.x, P.tap.y, 8 + (P.tap.until - t) * 6, 3 + (P.tap.until - t) * 2, 0, 0, 6.283); c.stroke(); }
    }
    function arrive(o){
        if(o.real){ const w = mkReal(o.real); spawnAtGate(w, w.name + T([" さんが着いた！", " arrived!", "到了！", " 도착!"])); P.shown++; }
        else{ const w = mkNpc(o.i); spawnAtGate(w, w.name + T([" さんが着いた！", " arrived!", "到了！", " 도착!"])); P.shown++; }
        hud(); if(P.ws.length > 26){ const old = P.ws.find((w) => !w.me && !w.follow && w.key !== P.sel); if(old) P.ws.splice(P.ws.indexOf(old), 1); }
        if(reduce()) draw();
    }
    function giftBanner(gifts){ const m = gifts[gifts.length - 1]; banner("🎉 " + T([num(m) + "人とすれ違い！ご褒美🧩+" + gifts.length * 3, "Passed " + num(m) + " people! Reward 🧩+" + gifts.length * 3, "已与" + num(m) + "人擦肩！奖励 🧩+" + gifts.length * 3, num(m) + "명과 스침! 보상 🧩+" + gifts.length * 3]), 7000); }
    function stopLoop(){ if(P){ cancelAnimationFrame(P.raf); clearTimeout(P.banT); clearTimeout(P.goT); P.raf = 0; } }
    function onTap(e){
        if(!P || P.go) return; const cv = e.currentTarget, r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
        let best = null, bd = 20; P.ws.forEach((w) => { const d = Math.hypot(x - w.x, y - (w.y - 14)); if(d < bd){ bd = d; best = w; } });
        if(best){ select(best.key); if(reduce()) draw(); return; }
        const tx = Math.max(X0, Math.min(X1, x)), ty = Math.max(Y0, Math.min(Y1, y)); P.me.tx = tx; P.me.ty = ty; P.me.sp = 44; P.tap = {x: tx, y: ty, until: P.t + .6};
        if(reduce()){ P.me.x = tx; P.me.y = ty; draw(); }
    }

    // ---------- ゲームへ しゅっぱつ ----------
    function goGame(i){
        const g = PBG.games[i]; if(!g) return;
        if(!P || !document.getElementById("plzCv") || reduce()){ PBG.openGame(i); return; }
        if(P.go) return;
        P.go = {i, t0: P.t}; P.me.tx = DOOR.x - 8; P.me.ty = DOOR.y; P.me.sp = 66;
        P.ws.forEach((w) => { w.sel = false; }); P.me.bub = {text: "GO!", until: P.t + 3};
        banner("🎮 " + short(T(g.n)) + T([" へ出発！", " — let's go!", " 出发！", " 출발!"]), 3200);
        document.querySelectorAll(".plz-tile").forEach((b) => { b.disabled = true; });
    }
    function goNow(){
        const i = P.go.i; const cv = document.getElementById("plzCv"); if(cv) cv.style.opacity = "0"; stopLoop();
        P.goT = setTimeout(() => { PBG.openGame(i); }, 220);
    }
    const MAXP = 12;   // あいさつした ひとは ぜんいん なかまに（さいだい 12にん）
    function joinParty(i){ const s = PBG.sv(), p = s.party || (s.party = []); const at = p.indexOf(i); if(at >= 0) p.splice(at, 1); p.unshift(i); if(p.length > MAXP) p.length = MAXP; }
    function setFollowers(){
        const s = PBG.sv(); P.ws = P.ws.filter((w) => !w.follow || (s.party || []).indexOf(w.id) >= 0);
        (s.party || []).slice(0, MAXP).forEach((id, k) => {
            let w = P.ws.find((x) => x.key === "n" + id); if(!w){ w = mkNpc(id, {x: P.me.x - 16 * (k + 1), y: P.me.y}); P.ws.push(w); }
            w.follow = true; w.fi = k;
        });
        P.ws.forEach((w) => { if(w.follow && (s.party || []).indexOf(w.id) < 0) w.follow = false; });
    }

    // ---------- ひらく ----------
    async function loadReal(){
        if(typeof pb === "undefined" || pb.avail !== true || typeof pbRpc !== "function") return null;
        if(PBG.real && Date.now() - PBG.real.at < 60000) return PBG.real;
        try{
            const [stats, inbox] = await Promise.all([pbRpc("passby_stats_v1"), pbRpc("passby_inbox_v1", {p_limit: 12})]);
            if(stats && stats.ok !== false){ pb.stats = stats; PBG.real = {at: Date.now(), unique: Number(stats.unique) || 0, inbox: Array.isArray(inbox) ? inbox : []}; }
        }catch(e){ if(typeof pbMissing === "function" && !pbMissing(e)) console.error("[ARE plaza]", e); }
        return PBG.real || null;
    }
    async function openPlaza(){
        PBG.stop(); css();
        const ap = PBG.autoPass(), z = Z(), s = PBG.sv();
        PBG.plazaNew = 0; if(typeof pbPaintCard === "function") pbPaintCard();
        const total0 = totalN(), queued = ap.list.slice(-10);
        PBG.sheet(PBG.head("🌳 " + T(["すれ違いタウン 広場", "Passing Town Square", "擦肩小镇广场", "스쳐가는 마을 광장"]), T(["すれ違った人が広場を歩きます。人を触ってあいさつ！", "People you passed stroll the square. Tap them to say hi!", "擦肩而过的人会在广场漫步。点一下打招呼吧！", "스쳐 지나간 사람들이 광장을 걸어요. 눌러서 인사해요!"])) +
            '<div class="plz-top"><div class="plz-n"><span id="plzN">0</span><small>' + T(["人とすれ違い", "people passed", "人擦肩", "명과 스침"]) + '</small></div><div class="plz-sub" id="plzSub"></div></div>' +
            '<div class="plz-wrap"><canvas id="plzCv" width="' + W * DPR() + '" height="' + H * DPR() + '" role="img" aria-label="' + esc(T(["広場の様子", "The square", "广场的样子", "광장의 모습"])) + '"></canvas><div class="plz-ban" id="plzBan" hidden></div></div>' +
            '<div class="plz-chips" id="plzChips"></div><div class="plz-card" id="plzCard"></div>' +
            '<div class="meta" style="text-align:center">🎮 ' + T(["ゲームを選ぶと、みんなで出口へ！", "Pick a game — your group heads out!", "选个游戏，大家一起出发！", "게임을 고르면 모두 출발!"]) + '</div>' +
            '<div class="plz-shelf" id="plzShelf">' + shelfHtml() + '</div>' +
            '<div class="row"><button type="button" class="button-secondary" data-t="pbg:pl_all">👋 ' + T(["みんなにあいさつ", "Greet everyone", "向大家打招呼", "모두에게 인사"]) + '</button><button type="button" class="button-secondary" data-t="pbg:menu">🎮 ' + T(["ゲーム一覧", "All games", "游戏列表", "게임 목록"]) + '</button><button type="button" class="button-secondary" data-t="pbg:npc">👥 NPC</button></div>' +
            '<div class="row"><button type="button" class="button-secondary" data-t="pbt:town">🏘 ' + T(["町の様子", "Town", "小镇", "마을"]) + '</button><button type="button" class="button-secondary" data-t="pbt:mis">🎯 ' + T(["ミッション", "Missions", "任务", "미션"]) + '</button><button type="button" class="button-secondary" data-t="pb:home">📡 ' + T(["記録・設定", "Log & settings", "记录·设置", "기록·설정"]) + '</button><button type="button" class="button-secondary" data-pm="close">' + T(["閉じる", "Close", "关闭", "닫기"]) + '</button></div>' +
            (typeof pb !== "undefined" && pb.avail !== true ? '<div class="meta">' + T(["※ 本物の人とのすれ違いは準備中（またはお試しアカウント）です。NPCの広場は遊べます。", "Note: real-person passing is not available now (or this is a guest account). The NPC square still works.", "※ 与真人的擦肩暂不可用（或为试用账号）。NPC广场可正常游玩。", "※ 실제 사람과의 스침은 준비 중(또는 체험 계정)이에요. NPC 광장은 즐길 수 있어요."]) + '</div>' : ""));
        const cv = document.getElementById("plzCv"); if(!cv) return;
        const dpr = DPR(), stage = typeof pbtStage === "function" ? pbtStage(total0) : 0, me = mkMe();
        P = {cv, c: cv.getContext("2d"), dpr, ws: [me], me, q: [], t: 0, last: performance.now(), nextArrive: 1.2, nextSync: 20, shown: total0 - queued.length, stage, bgKey: "", sel: null, go: null, tap: null, banT: 0};
        // いま ひろばに いる人：さいきん すれちがった人（きょうの ぶんから）
        const nowIds = new Set(queued.map((o) => o.i));
        z.rec.slice(-12).forEach((r) => { if(!nowIds.has(r[0]) && Date.now() - r[1] < 2 * DAYMS && !P.ws.find((w) => w.key === "n" + r[0])) P.ws.push(mkNpc(r[0])); });
        setFollowers(); me.x = 180; me.y = 192; P.ws.forEach((w) => { if(w.follow){ w.x = me.x - 8 * (Math.floor(w.fi / 2) + 1); w.y = me.y + (w.fi % 2 ? 6 : -6); } });
        P.q = queued.map((o) => o);
        cv.addEventListener("pointerdown", onTap);
        PBG.setCleanup(() => { stopLoop(); });
        showCard(cardHint()); hud();
        if(ap.gifts.length) giftBanner(ap.gifts);
        P.raf = requestAnimationFrame((n) => { P.last = n; frame(n); });
        if(reduce()){ P.ws.forEach((w) => { w.alpha = 1; }); while(P.q.length) arrive(P.q.shift()); draw(); }
        // ほんものの人（サーバー 2回だけ）
        loadReal().then((R) => {
            if(!R || !P || P.cv !== cv) return;
            const ids = [], cut = Date.now() - 2 * DAYMS;
            R.inbox.filter((c) => c.last_at && new Date(c.last_at).getTime() > cut).slice(0, 8).forEach((c) => { if(!P.ws.find((w) => w.key === "r" + c.id)){ P.q.push({real: c}); } if(c.seen === false) ids.push(c.id); });
            P.shown = totalN() - P.q.length - 0; hud();
            if(ids.length && typeof pbRpc === "function"){ pbRpc("passby_mark_seen_v1", {p_ids: ids}).catch(() => {}); if(typeof pb !== "undefined"){ pb.unseen = Math.max(0, pb.unseen - ids.length); if(typeof pbPaintCard === "function") pbPaintCard(); } }
            if(reduce()){ while(P.q.length) arrive(P.q.shift()); draw(); }
        });
        void s;
    }
    PBG.openPlaza = openPlaza; window.openPbPlaza = openPlaza; PBG.plaza = () => P;
    // ほんものの人が すれちがった（chat-passby.js の pbCelebrate から）
    PBG.onReal = (list) => { if(P && document.getElementById("plzCv")) (list || []).forEach((c) => { if(!P.ws.find((w) => w.key === "r" + c.id)) P.q.push({real: c}); }); };

    // ---------- ボタン ----------
    A.pl_gmore = () => { PBG.gmore = !PBG.gmore; const e = document.getElementById("plzShelf"); if(e) e.innerHTML = shelfHtml(); };
    A.pl_more = () => { if(!P) return; P.more = !P.more; hud(); };
    A.pl_sel = (n, d) => { select(d.k); if(P && reduce()) draw(); };
    A.pl_hi = (n, d) => {
        const i = +d.i, p = PBG.npc(i), got = PBG.meet(i);
        if(got || PBG.sv().met[i]){ joinParty(i); PBG.save(); if(P) setFollowers(); }
        PBG.toast(got === "new" ? "👋 " + p.name + "：" + PBG.greet(p) + "  +🧩1 +⚔" + p.pop : got === "again" ? "👋 " + p.name + "：" + PBG.greet(p) + "  ⭐Lv↑" : p.name + "：" + PBG.greet(p));
        const w = find("n" + i); if(w){ w.bub = {text: got ? "👋 " + T(["ありがとう！", "Thanks!", "谢谢！", "고마워!"]) : "👋", until: P.t + 2}; w.spark = reduce() ? 0 : 1; select(w.key); }
        hud();
    };
    A.pl_pt = (n, d) => { const s = PBG.sv(), i = +d.i, p = s.party || (s.party = []), at = p.indexOf(i); if(at >= 0) p.splice(at, 1); else if(p.length < MAXP) p.push(i); else PBG.toast(T(["仲間は12人まで", "Up to 12 party members", "伙伴最多12人", "동료는 최대 12명"])); PBG.save(); if(P){ setFollowers(); select("n" + i); } };
    A.pl_with = (n, d) => {
        const s = PBG.sv(), i = +d.i, p = PBG.npc(i); joinParty(i); PBG.save();
        if(P){ setFollowers(); const w = find("n" + i); if(w){ w.x = P.me.x - 12; w.y = P.me.y; } }
        goGame(p.gi);
    };
    A.pl_go = (n, d) => goGame(+d.i);
    A.pl_all = () => {
        if(!P) return; let a = 0, b = 0; P.ws.forEach((w) => { if(w.npc){ const k = PBG.meet(w.id); if(k === "new") a++; else if(k === "again") b++; if(k || PBG.sv().met[w.id]) joinParty(w.id); if(k){ w.bub = {text: "👋", until: P.t + 2}; w.spark = reduce() ? 0 : 1; } } });
        PBG.toast(a + b ? "👋 " + T([a + "人とはじめまして！⭐" + b + "人 Lv↑", a + " new, " + b + " level-ups!", "新朋友" + a + "人，升级" + b + "人！", "새 친구 " + a + "명, 레벨업 " + b + "명!"]) : T(["今日はみんなあいさつ済み！", "Everyone's greeted today!", "今天都问候过了！", "오늘은 모두 인사 완료!"])); PBG.save(); setFollowers(); hud(); if(P.sel) select(P.sel);
    };
    A.pl_col = (n, d) => { const z = Z(); z.me.hue = +d.h; PBG.save(); setMeLook(); select("me"); };
    A.pl_skin = (n, d) => { const z = Z(); z.me.skin = +d.k; PBG.save(); setMeLook(); select("me"); };
    A.pl_hat = (n, d) => { const z = Z(); if(!hatOpen(+d.k)) return; z.me.hat = +d.k; PBG.save(); setMeLook(); select("me"); };
})();
