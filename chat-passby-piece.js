"use strict";
// ===== AREパズル 〜ピースあつめ〜（すれ違いで ピースが あつまる）=====
// ・10まいの え（パネル）。 1まいは 16こ（4×4）の ピース。 ピースが ぜんぶ そろうと え が うごきだす！
// ・ピースは あいさつ（はじめての人）・まいにちの ひろいもの・ぬりえロジック（ノノグラム。 この ゲームの 中の 1つの あそび方）の クリアで あつまる。 ひろばの ほんもの すれちがいの「かけらパズル」も ここから ひらける（ピース あつめは 1つの ゲームに まとめました）。 ぜんぶ ARE オリジナルの え（コードで かいています）。
(function(){
    const PBG = window.PBG; if(!PBG || !PBG.T) return;
    const T = PBG.T, esc = PBG.esc;
    const NAME = [["ひだまりの おか", "Sunny Hill", "暖阳小丘", "햇살 언덕"], ["ほしぞらの よる", "Starry Night", "星空之夜", "별이 빛나는 밤"], ["あおい うみ", "Blue Sea", "蔚蓝大海", "푸른 바다"], ["ゆうぐれの まち", "Dusk Town", "黄昏小镇", "해질녘 마을"], ["はなばたけ", "Flower Field", "花田", "꽃밭"], ["ロケット はっしゃ", "Rocket Launch", "火箭发射", "로켓 발사"], ["ゆきの むら", "Snow Village", "雪村", "눈 마을"], ["にじの そら", "Rainbow Sky", "彩虹天空", "무지개 하늘"], ["ねむりの おしろ", "Sleepy Castle", "沉睡城堡", "잠자는 성"], ["ARE ひろばの よぞら", "ARE Plaza Night", "ARE广场夜空", "ARE 광장의 밤"]];
    const W = 160, H = 120;
    const sky = (c, a, b) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, W, H); };
    const circ = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); };
    const rect = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    const cloud = (c, x, y, s) => { circ(c, x, y, 8 * s, "#fff"); circ(c, x + 9 * s, y + 2, 7 * s, "#fff"); circ(c, x - 9 * s, y + 2, 6 * s, "#fff"); rect(c, x - 12 * s, y + 2, 24 * s, 6 * s, "#fff"); };
    const hill = (c, y, col, ph) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for(let x = 0; x <= W; x += 8) c.lineTo(x, y + Math.sin(x / 22 + ph) * 8); c.lineTo(W, H); c.fill(); };
    const star = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); for(let i = 0; i < 10; i++){ const a = -1.5708 + i * .6283, rr = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.fill(); };
    const SC = [
        (c, t) => { sky(c, "#8fd3ff", "#fff3c4"); circ(c, 110, 30 + Math.sin(t) * 3, 16, "#ffd24a"); cloud(c, (t * 8) % 200 - 20, 24, 1); cloud(c, (t * 5 + 90) % 200 - 20, 46, .8); hill(c, 84, "#5cc26b", 0); hill(c, 98, "#3fa457", 2); rect(c, 30, 74, 3, 12, "#8a5a2b"); circ(c, 31, 70, 9, "#2f8f4a"); },
        (c, t) => { sky(c, "#0c1230", "#2b2f66"); circ(c, 120, 28, 14, "#fff6c8"); circ(c, 125, 25, 12, "#0c1230"); for(let i = 0; i < 26; i++){ const x = (i * 53) % W, y = (i * 37) % 80; star(c, x, y, 1.5 + ((Math.sin(t * 2 + i) + 1) * 1.2), "#fff"); } hill(c, 96, "#10183a", 1); rect(c, 60, 78, 14, 18, "#27305e"); rect(c, 64, 82, 4, 4, Math.sin(t * 3) > 0 ? "#ffe27a" : "#a58f3a"); },
        (c, t) => { sky(c, "#9be3ff", "#d9f6ff"); circ(c, 30, 24, 10, "#fff2a0"); rect(c, 0, 64, W, 56, "#2f86d6"); for(let k = 0; k < 6; k++){ c.strokeStyle = "rgba(255,255,255,.6)"; c.beginPath(); for(let x = 0; x <= W; x += 6) c.lineTo(x, 70 + k * 9 + Math.sin(x / 10 + t * 2 + k) * 2); c.stroke(); } const by = 60 + Math.sin(t * 2) * 3; rect(c, 70, by - 4, 30, 8, "#a0522d"); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(85, by - 6); c.lineTo(85, by - 34); c.lineTo(103, by - 6); c.fill(); },
        (c, t) => { sky(c, "#ff9a5a", "#ffd9a0"); circ(c, 80, 78, 18, "#ff6f3c"); for(let i = 0; i < 8; i++){ const h = 24 + (i * 17) % 40, x = i * 20; rect(c, x, 112 - h, 17, h, "#2a2342"); for(let y = 118 - h; y < 108; y += 8) for(let xx = x + 3; xx < x + 14; xx += 6) rect(c, xx, y, 3, 4, Math.sin(t * 2 + xx * y) > -.2 ? "#ffe27a" : "#6b5f3a"); } },
        (c, t) => { sky(c, "#bfe9ff", "#f2ffe0"); rect(c, 0, 80, W, 40, "#6bbf59"); for(let i = 0; i < 14; i++){ const x = 8 + i * 11, sw = Math.sin(t * 2 + i) * 3, col = ["#ff6fa5", "#ffd24a", "#ff8a4a", "#c58bff"][i % 4]; rect(c, x, 84 + (i % 3) * 8, 1.5, 18, "#2f8f4a"); circ(c, x + sw, 82 + (i % 3) * 8, 5, col); circ(c, x + sw, 82 + (i % 3) * 8, 2, "#fff6c8"); } cloud(c, (t * 6) % 200 - 20, 26, 1); },
        (c, t) => { sky(c, "#101a40", "#57406e"); const up = Math.min(70, (t * 14) % 100); for(let i = 0; i < 16; i++) star(c, (i * 47) % W, (i * 29 + t * 6) % 100, 1.4, "#fff"); rect(c, 72, 86 - up, 14, 34, "#e8e8f0"); c.fillStyle = "#ff5a5a"; c.beginPath(); c.moveTo(72, 86 - up); c.lineTo(79, 70 - up); c.lineTo(86, 86 - up); c.fill(); circ(c, 79, 98 - up, 4, "#5ac8ff"); circ(c, 79, 124 - up, 7 + Math.sin(t * 20) * 2, "#ffb03a"); rect(c, 0, 108, W, 12, "#3b3b5c"); },
        (c, t) => { sky(c, "#cfe8ff", "#f4fbff"); rect(c, 0, 86, W, 34, "#ffffff"); for(let k = 0; k < 3; k++){ const x = 20 + k * 48; rect(c, x, 66, 30, 22, "#b5835a"); c.fillStyle = "#e8f2ff"; c.beginPath(); c.moveTo(x - 4, 66); c.lineTo(x + 15, 48); c.lineTo(x + 34, 66); c.fill(); rect(c, x + 12, 76, 7, 12, Math.sin(t * 2 + k) > 0 ? "#ffe27a" : "#caa84a"); } for(let i = 0; i < 40; i++) circ(c, (i * 31 + Math.sin(t + i) * 6) % W, (i * 17 + t * 22) % H, 1.4, "#fff"); },
        (c, t) => { sky(c, "#7fc6ff", "#e5f6ff"); const cols = ["#ff5a5a", "#ffa63a", "#ffe03a", "#5ad66a", "#4aa8ff", "#8a6aff"], gr = Math.min(1, (t % 6) / 2); cols.forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.arc(80, 110, 70 - i * 5, 3.1416, 3.1416 + 3.1416 * gr); c.stroke(); }); c.lineWidth = 1; cloud(c, 24, 100, 1.2); cloud(c, 138, 100, 1.2); hill(c, 108, "#5cc26b", 0); },
        (c, t) => { sky(c, "#312a5e", "#7a62a8"); star(c, 130, 22, 6, "#fff3a0"); rect(c, 46, 56, 68, 54, "#c9c0e6"); [46, 60, 100].forEach((x) => { rect(c, x, 40, 14, 70, "#b4aad8"); c.fillStyle = "#8a7cc0"; c.beginPath(); c.moveTo(x - 2, 40); c.lineTo(x + 7, 26); c.lineTo(x + 16, 40); c.fill(); }); rect(c, 72, 78, 16, 32, "#4b3f84"); rect(c, 66, 26, 1.5, 14, "#555"); c.fillStyle = "#ff6f8a"; c.beginPath(); c.moveTo(67, 26); c.lineTo(80 + Math.sin(t * 5) * 3, 30); c.lineTo(67, 34); c.fill(); for(let i = 0; i < 12; i++) star(c, (i * 71) % W, (i * 23) % 40, 1.4 + Math.sin(t * 2 + i), "#fff"); },
        (c, t) => { sky(c, "#080a24", "#1d1b52"); for(let i = 0; i < 20; i++) star(c, (i * 59) % W, (i * 41) % 60, 1.2 + (Math.sin(t * 3 + i) + 1), "#fff"); for(let k = 0; k < 4; k++){ const ph = (t * .8 + k * .6) % 2.4, cx = 30 + k * 34, cy = 54 - (k % 2) * 12; if(ph < 1.8) for(let j = 0; j < 14; j++){ const a = j * .4488; circ(c, cx + Math.cos(a) * ph * 18, cy + Math.sin(a) * ph * 18 + ph * ph * 4, 1.8, ["#ff6f8a", "#ffe27a", "#7ad7ff", "#9dff8a"][k]); } } rect(c, 0, 100, W, 20, "#201a40"); c.fillStyle = "#ffe27a"; c.font = "bold 14px sans-serif"; c.textAlign = "center"; c.fillText("ARE", 80, 114); }
    ];
    const P = () => { const s = PBG.sv(); s.pz = s.pz || {}; s.pzDone = s.pzDone || {}; return s; };
    const has = (s, p, k) => !!((s.pz[p] || 0) & (1 << k));
    const cnt = (s, p) => { let n = 0; for(let k = 0; k < 16; k++) if(has(s, p, k)) n++; return n; };
    function paint(cv, p, t, s, mask){
        const c = cv.getContext("2d"); c.save(); c.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); c.clearRect(0, 0, W, H);
        SC[p](c, t);
        if(!mask){ const done = cnt(s, p) === 16; if(!done){ for(let k = 0; k < 16; k++){ if(has(s, p, k)) continue; const x = (k % 4) * 40, y = Math.floor(k / 4) * 30; c.fillStyle = "#1b2038"; c.fillRect(x, y, 40, 30); c.strokeStyle = "rgba(255,255,255,.12)"; c.strokeRect(x + .5, y + .5, 39, 29); c.fillStyle = "rgba(255,255,255,.25)"; c.font = "bold 12px sans-serif"; c.textAlign = "center"; c.fillText("?", x + 20, y + 19); } } }
        c.restore();
    }
    let anim = null, curP = 0;
    function addPiece(s, p, k){ s.pz[p] = (s.pz[p] || 0) | (1 << k); }
    function fillRandom(s, p){ const free = []; for(let k = 0; k < 16; k++) if(!has(s, p, k)) free.push(k); if(!free.length) return -1; const k = free[Math.floor(Math.random() * free.length)]; addPiece(s, p, k); return k; }
    function complete(s, p){
        if(s.pzDone[p] || cnt(s, p) < 16) return false; s.pzDone[p] = 1;
        const w = s.war || (s.war = {sol: [340, 330, 330], mat: 3, cl: 0, cs: [0, 0, 0, 0], win: 0, lose: 0}); w.sol[0] += 100; w.sol[1] += 100; w.sol[2] += 100; w.mat += 5;
        const g = s.lg || (s.lg = {gold: 30, area: 0, ch: {}, eq: [], hl: 1, xp: 0, fights: 0}); g.gold += 150; return true;
    }
    function gallery(){
        PBG.stop(); const s = P(), done = Object.keys(s.pzDone).length;
        const day = PBG.dayNo(), got = s.pzDay === day, lc = (s.clear && s.clear.piece) || 0;
        PBG.sheet(PBG.head("🧩 " + T(["AREパズル 〜ピースあつめ〜", "ARE Puzzle: Piece Hunt", "ARE拼图 〜收集碎片〜", "ARE 퍼즐 〜조각 모으기〜"]), T(["ピースを あつめて え を かんせいさせよう！ そろうと え が うごきだします。", "Collect pieces to finish each picture. Complete ones start to move!", "收集碎片完成画作！完成后画面会动起来。", "조각을 모아 그림을 완성해요! 완성하면 그림이 움직여요."])) +
            '<div class="meta">🧩 ' + T(["ピース", "Pieces", "碎片", "조각"]) + ' <b>' + (s.pieces || 0) + '</b>　🖼 ' + done + ' / 10</div>' +
            '<div class="row"><button type="button" data-t="pbg:z_daily"' + (got ? " disabled" : "") + '>🎁 ' + T(["きょうの ひろいもの（3こ）", "Daily pieces (3)", "今日的碎片（3个）", "오늘의 조각(3개)"]) + '</button><button type="button" class="button-secondary" data-t="pbg:z_logic">🎨 ' + T(["ぬりえロジックを とく（ピース+2）", "Solve Logic Paint (+2 pieces)", "解涂色逻辑（碎片+2）", "그림 로직 풀기(조각+2)"]) + '</button><button type="button" class="button-secondary" data-t="pbg:npc">👥 ' + T(["あいさつで ゲット", "Greet for pieces", "打招呼获得", "인사로 얻기"]) + '</button></div>' +
            '<div class="pbg-grid" style="grid-template-columns:repeat(auto-fill,minmax(140px,1fr))">' + SC.map((_, p) => '<button type="button" class="pbg-card" data-t="pbg:z_open" data-p="' + p + '"><canvas data-pz="' + p + '" width="160" height="120" style="width:100%;border-radius:8px;display:block"></canvas><b>' + esc(T(NAME[p])) + '</b><small>' + cnt(s, p) + ' / 16' + (s.pzDone[p] ? " ✨" : "") + '</small></button>').join("") + '</div>' +
            '<div class="meta" style="margin-top:6px">🎨 ' + T(["ぬりえロジック ステージ（クリアで ピース+2）", "Logic Paint stages (clear = +2 pieces)", "涂色逻辑关卡（通关得碎片+2）", "그림 로직 스테이지(클리어 시 조각+2)"]) + '</div><div class="pbg-st">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => '<button type="button" data-t="pbg:play" data-i="piece" data-s="' + n + '"' + (n > lc + 1 ? " disabled" : "") + '>' + (n <= lc ? "⭐" : "") + n + '</button>').join("") + '</div>' +
            (typeof pb !== "undefined" && pb.avail === true ? '<div class="row"><button type="button" class="button-secondary" data-t="pb:puzzle">🌍 ' + T(["ほんものの すれちがいの かけらパズル", "Real passing piece puzzle", "真人擦肩的碎片拼图", "실제 스침 조각 퍼즐"]) + '</button></div>' : "") + PBG.back("menu"));
        document.querySelectorAll("canvas[data-pz]").forEach((cv) => paint(cv, +cv.dataset.pz, 0, s));
    }
    function openPanel(p, msg){
        PBG.stop(); const s = P(); curP = p; const n = cnt(s, p), done = n === 16;
        PBG.sheet(PBG.head("🖼 " + esc(T(NAME[p])), n + " / 16") + '<canvas id="pzBig" width="320" height="240" style="width:100%;max-width:420px;display:block;margin:6px auto;border-radius:12px"></canvas>' + (msg ? '<div class="pbg-msg">' + msg + '</div>' : "") +
            '<div class="row">' + (done ? '<span class="meta">✨ ' + T(["かんせい！ え が うごいています。", "Complete! The picture is alive.", "完成！画面动起来了。", "완성! 그림이 움직여요."]) + '</span>' : '<button type="button" data-t="pbg:z_use" data-p="' + p + '"' + ((s.pieces || 0) < 1 ? " disabled" : "") + '>🧩 ' + T(["ピースを 1こ はめる", "Place 1 piece", "放入1个碎片", "조각 1개 끼우기"]) + '</button><button type="button" class="button-secondary" data-t="pbg:z_logic">🎨 ' + T(["ロジックで ピース+2", "Logic → +2", "逻辑 +2", "로직 +2"]) + '</button><button type="button" class="button-secondary" data-t="pbg:z_use" data-p="' + p + '" data-all="1"' + ((s.pieces || 0) < 1 ? " disabled" : "") + '>🧩×' + T(["ぜんぶ", "All", "全部", "전부"]) + '</button>') + '</div><div class="row"><button type="button" class="button-secondary" data-t="pbg:z_home">← ' + T(["もどる", "Back", "返回", "뒤로"]) + '</button></div>');
        const cv = document.getElementById("pzBig"); if(!cv) return; let t0 = performance.now(), id = 0, alive = true;
        const f = (now) => { if(!alive) return; paint(cv, p, done ? (now - t0) / 1000 : 0, s); id = requestAnimationFrame(f); if(!done && now - t0 > 100){ cancelAnimationFrame(id); } };
        if(done) id = requestAnimationFrame(f); else paint(cv, p, 0, s);
        PBG.setCleanup(() => { alive = false; cancelAnimationFrame(id); });
    }
    const A = PBG.acts;
    A.z_home = () => gallery(); A.z_open = (n, d) => openPanel(+d.p);
    A.z_use = (n, d) => {
        const s = P(), p = +d.p; let used = 0, msg = "";
        const lim = d.all ? 16 : 1;
        for(let i = 0; i < lim && (s.pieces || 0) > 0 && cnt(s, p) < 16; i++){ const k = fillRandom(s, p); if(k < 0) break; s.pieces--; used++; }
        if(complete(s, p)) msg = "🎉 " + T(["かんせい！ ごほうび：へいし+300・ざいりょう+5・コイン+150", "Complete! Reward: +300 troops, +5 materials, +150 coins", "完成！奖励：士兵+300、材料+5、金币+150", "완성! 보상: 병사+300, 재료+5, 코인+150"]);
        else if(used) msg = "🧩 ×" + used;
        PBG.save(); openPanel(p, msg);
    };
    A.z_daily = () => { const s = P(); if(s.pzDay === PBG.dayNo()) return; s.pzDay = PBG.dayNo(); s.pieces = (s.pieces || 0) + 3; PBG.save(); PBG.toast("🧩 +3"); gallery(); };
    A.z_logic = () => { const s = P(); PBG.play("piece", Math.min(10, ((s.clear && s.clear.piece) || 0) + 1)); };
    PBG.openPuzzle = gallery;
    // ぬりえロジック（むかしの 1ほんめ）は ここから あそぶ。 クリアすると ピース+2
    if(PBG.subs.piece){ PBG.subs.piece.onWin = () => { const s = P(); s.pieces = (s.pieces || 0) + 2; PBG.save(); PBG.toast("🧩 +2"); }; PBG.subs.piece.n = ["ぬりえ ロジック（ピースを かせぐ）", "Logic Paint (earn pieces)", "涂色逻辑（赚碎片）", "그림 로직(조각 얻기)"]; PBG.subs.piece.open = () => gallery(); }
    PBG.put({id: "piece", icon: "🧩", n: ["AREパズル 〜ピースあつめ〜", "ARE Puzzle: Piece Hunt", "ARE拼图 〜收集碎片〜", "ARE 퍼즐 〜조각 모으기〜"], d: ["ピースあつめ ＋ ぬりえロジック。 そろうと え が うごきだす！", "Piece hunt + Logic Paint. Finished pictures come alive!", "收集碎片 + 涂色逻辑。完成后画面会动！", "조각 모으기 + 그림 로직. 완성하면 그림이 움직여요!"], how: ["あいさつ・まいにちの ひろいもの・ぬりえロジックで ピースを あつめ、10まいの え を かんせいさせよう。", "Collect pieces from greetings, daily picks and Logic Paint and finish all 10 pictures.", "通过打招呼、每日拾取和涂色逻辑收集碎片，完成10幅画。", "인사, 매일 줍기, 그림 로직으로 조각을 모아 10장을 완성해요."], prog: (s) => "🖼 " + Object.keys(s.pzDone || {}).length + " / 10 ／ 🧩" + (s.pieces || 0), open: gallery});
})();
