"use strict";
// ===== ARE迷宮 〜ピースで つくる ゆうれいの やかた〜 =====
// ・ピース（あいさつ・パズルで あつまる）を 1つ おくと へやが ひとつ あらわれる。 かいだんまで みちを つなごう。
// ・へやの なかみ：ゆうれい（ぞくせいの よわてんが ある）／たからばこ（ぶき・コイン・ピース）／いずみ（かいふく）／かいだん。
// ・ゆうれいとは リアルタイムの たたかい。 エネルギーゲージが たまったら こうげき！ よわてんの ぞくせいの ぶきで ばつぐん！
// ・ぞくせいの あいしょう：火は 風に つよい／風は 土に つよい／土は 水に つよい／水は 火に つよい。 ぜんぶ ARE オリジナル。
(function(){
    const PBG = window.PBG; if(!PBG || !PBG.T) return;
    const T = PBG.T, esc = PBG.esc;
    const WN = [["ほのおの けん", "Flame Blade", "火焰剑", "불꽃의 검"], ["みずの けん", "Water Blade", "水之剑", "물의 검"], ["かぜの けん", "Wind Blade", "风之剑", "바람의 검"], ["つちの けん", "Earth Blade", "土之剑", "대지의 검"], ["ふつうの けん", "Plain Blade", "普通的剑", "평범한 검"]];
    const WI = ["🔥", "💧", "🌪️", "🪨", "🗡️"], WC = ["#ff7a4a", "#4aa8ff", "#8ae6a0", "#c9a06a", "#cfd6e6"];
    const BEATS = [2, 0, 3, 1];     // 火(0)は 風(2)に つよい／水(1)は 火(0)に／風(2)は 土(3)に／土(3)は 水(1)に
    const ghostWeak = (g) => BEATS.indexOf(g);   // ゆうれい ぞくせい g に つよい ぶき
    const S = () => { const s = PBG.sv(); const m = s.mz || (s.mz = {fl: 1, cells: {}, pos: 22, hp: 100, wp: [0, 0, 0, 0, 1], gold: 0, best: 1, seen: {}}); m.cells = m.cells || {}; m.wp = m.wp || [0, 0, 0, 0, 1]; m.seen = m.seen || {}; return m; };
    const maxHp = (m) => 100 + m.fl * 12 + m.wp.reduce((a, b) => a + b, 0) * 4;
    const hash = PBG.M ? PBG.M.hash : (x) => String(x).length * 977;
    const stairsAt = (m) => { const r = PBG.rngOf(m.fl * 7919 + 3); let i; do { i = Math.floor(r() * 25); } while(i === 22 || Math.abs(i % 5 - 2) + Math.abs(Math.floor(i / 5) - 4) < 3); return i; };
    function roomAt(m, i){
        if(i === stairsAt(m)) return m.fl % 5 === 0 ? "boss" : "stairs";
        const r = PBG.rngOf(m.fl * 1009 + i * 37 + 11)(); return r < .38 ? "empty" : r < .64 ? "ghost" : r < .82 ? "chest" : r < .92 ? "spring" : "ghost";
    }
    const RI = {empty: "▫️", ghost: "👻", chest: "🎁", spring: "⛲", stairs: "🪜", boss: "👑", start: "🚪"};
    const adj = (i) => { const x = i % 5, y = Math.floor(i / 5), o = []; if(x > 0) o.push(i - 1); if(x < 4) o.push(i + 1); if(y > 0) o.push(i - 5); if(y < 4) o.push(i + 5); return o; };
    function board(msg){
        PBG.stop(); const m = S(), s = PBG.sv(); if(!m.cells[22]) m.cells[22] = {t: "start", d: 1};
        let cells = "";
        for(let i = 0; i < 25; i++){
            const c = m.cells[i], me = m.pos === i, canMove = c && adj(m.pos).indexOf(i) >= 0, canPlace = !c && Object.keys(m.cells).some((k) => adj(+k).indexOf(i) >= 0);
            const lab = me ? "🧍" : c ? (c.d && c.t !== "start" && c.t !== "stairs" && c.t !== "boss" && c.t !== "empty" ? "▫️" : RI[c.t]) : canPlace ? "🧩" : "·";
            cells += '<button type="button" ' + (c ? 'data-t="pbg:m_go" data-i="' + i + '"' : canPlace ? 'data-t="pbg:m_put" data-i="' + i + '"' : "disabled") + ' style="aspect-ratio:1;font-size:1.5em;border-radius:10px;' + (me ? "outline:3px solid #ffd24a;" : "") + (c ? "background:rgba(120,160,255,.25)" : canPlace ? "background:rgba(255,255,255,.1);border:1px dashed #aaa" : "opacity:.25") + '">' + lab + '</button>';
        }
        PBG.sheet(PBG.head("🗝️ " + T(["ARE迷宮 〜ゆうれいの やかた〜", "ARE Maze: Ghost Manor", "ARE迷宫 〜幽灵公馆〜", "ARE 미궁 〜유령의 저택〜"]), T(["ピースで へやを つくって かいだんを めざそう。", "Place pieces to build rooms and reach the stairs.", "用碎片建造房间，前往楼梯。", "조각으로 방을 만들고 계단을 향해 가요."])) +
            '<div class="meta">🏚 ' + T(["かい", "Floor ", "第", "층 "]) + m.fl + T(["", "", "层", ""]) + '　❤ ' + m.hp + '/' + maxHp(m) + '　🪙 ' + m.gold + '　🧩 <b>' + (s.pieces || 0) + '</b>　' + WN.map((n, i) => m.wp[i] ? WI[i] + "Lv" + m.wp[i] : "").join(" ") + '</div>' + (msg ? '<div class="pbg-msg">' + msg + '</div>' : "") +
            '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:5px;max-width:340px;margin:8px auto">' + cells + '</div>' +
            '<div class="meta">' + T(["🧩＝ピースを 1こ つかって へやを つくる。 🧍＝いま いる ところ。 となりの へやへ すすめる。", "🧩 = spend 1 piece to build a room. 🧍 = you. Move to adjacent rooms.", "🧩=用1个碎片建房间，🧍=你的位置，可前往相邻房间。", "🧩=조각 1개로 방 만들기, 🧍=현재 위치, 인접한 방으로 이동"]) + '</div>' +
            '<div class="row"><button type="button" class="button-secondary" data-t="pbg:z_daily">🎁 ' + T(["ピースを ひろう", "Get pieces", "拾取碎片", "조각 줍기"]) + '</button><button type="button" class="button-secondary" data-t="pbg:npc">👥 ' + T(["あいさつ", "Greet", "打招呼", "인사"]) + '</button></div>' + PBG.back("menu"));
    }
    function put(i){
        const s = PBG.sv(), m = S(); if((s.pieces || 0) < 1){ board(T(["ピースが ない！ あいさつや パズルで あつめよう。", "No pieces! Get them by greeting or in the puzzle game.", "没有碎片！通过打招呼或拼图获得。", "조각이 없어요! 인사나 퍼즐로 모아요."])); return; }
        s.pieces--; const t = roomAt(m, i); m.cells[i] = {t, d: 0}; PBG.save();
        board(RI[t] + " " + ({empty: T(["からっぽの へや", "An empty room", "空房间", "빈 방"]), ghost: T(["ゆうれいの けはい…", "A ghostly presence…", "有幽灵的气息……", "유령의 기운…"]), chest: T(["たからばこが ある！", "A treasure chest!", "有宝箱！", "보물상자가 있어요!"]), spring: T(["いやしの いずみ", "A healing spring", "治愈之泉", "치유의 샘"]), stairs: T(["かいだん みつけた！", "Stairs found!", "找到楼梯了！", "계단 발견!"]), boss: T(["おおきな けはい…（ボスの へや）", "A huge presence… (boss room)", "巨大的气息……（首领房间）", "거대한 기운…(보스 방)"])}[t]));
    }
    function go(i){
        const m = S(), c = m.cells[i]; if(!c || adj(m.pos).indexOf(i) < 0) return; m.pos = i;
        if(c.t === "ghost" && !c.d) return battle(i, false);
        if(c.t === "boss" && !c.d) return battle(i, true);
        if(c.t === "chest" && !c.d){ c.d = 1; return chest(); }
        if(c.t === "spring" && !c.d){ c.d = 1; m.hp = maxHp(m); PBG.save(); return board("⛲ " + T(["ぜんかいふく！", "Fully healed!", "完全恢复！", "완전 회복!"])); }
        if(c.t === "stairs") return nextFloor();
        PBG.save(); board();
    }
    function nextFloor(){
        const m = S(), s = PBG.sv(); m.fl++; m.best = Math.max(m.best, m.fl); m.cells = {}; m.pos = 22; s.pieces = (s.pieces || 0) + 2; m.hp = Math.min(maxHp(m), m.hp + 30); PBG.save();
        board("🪜 " + T(["つぎの かいへ！ ごほうび 🧩+2", "Next floor! Bonus 🧩+2", "进入下一层！奖励 🧩+2", "다음 층으로! 보상 🧩+2"]));
    }
    function chest(){
        const m = S(), s = PBG.sv(), r = PBG.rngOf((Date.now() & 0xffffff) + m.fl), x = r(); let msg = "🎁 ";
        if(x < .4){ const w = Math.floor(r() * 4); m.wp[w]++; msg += WI[w] + esc(T(WN[w])) + (m.wp[w] === 1 ? " NEW!" : " Lv" + m.wp[w]); }
        else if(x < .7){ const g = 10 + m.fl * 6 + Math.floor(r() * 20); m.gold += g; msg += "🪙 +" + g; }
        else if(x < .88){ s.pieces = (s.pieces || 0) + 2; msg += T(["パズルボックス 🧩+2", "Puzzle box 🧩+2", "拼图盒 🧩+2", "퍼즐 박스 🧩+2"]); }
        else { m.wp[4]++; msg += WI[4] + T(["ふつうの けんが つよくなった", "Plain Blade upgraded", "普通的剑升级了", "평범한 검이 강해졌어요"]) + " Lv" + m.wp[4]; }
        PBG.save(); board(msg);
    }
    // ---- リアルタイム バトル ----
    function battle(i, boss){
        const m = S(); PBG.stop();
        const el = Math.floor(Math.random() * 4), fl = m.fl, ghost = {el, max: Math.round((40 + fl * 22) * (boss ? 3 : 1)), atk: Math.round((6 + fl * 2.4) * (boss ? 1.6 : 1)), cd: boss ? 1.7 : 2.3};
        ghost.hp = ghost.max; let weak = false, wsel = 4, gauge = 0, gt = ghost.cd, over = false, flash = 0, pflash = 0, t = 0, hint = "";
        PBG.sheet(PBG.head((boss ? "👑 " : "👻 ") + T(["ゆうれいと たたかえ！", "Fight the ghost!", "与幽灵战斗！", "유령과 싸워요!"]), T(["ゲージが たまったら こうげき！ ぞくせいの あいしょうが たいせつ。", "Attack when the gauge is full! Elements matter.", "能量满了就攻击！属性相克很重要。", "게이지가 차면 공격! 속성 상성이 중요해요."])) +
            '<canvas id="mzCv" width="320" height="200" style="width:100%;max-width:420px;display:block;margin:6px auto;border-radius:12px;background:#10182c"></canvas><div id="mzMsg" class="pbg-msg" style="min-height:2em">' + T(["おおきな けはい…", "A looming presence…", "强大的气息……", "거대한 기운…"]) + '</div>' +
            '<div class="row" id="mzW">' + WN.map((n, k) => '<button type="button" data-w="' + k + '" class="' + (k === 4 ? "" : "button-secondary") + '"' + (m.wp[k] ? "" : " disabled") + '>' + WI[k] + (m.wp[k] ? "Lv" + m.wp[k] : "－") + '</button>').join("") + '</div>' +
            '<div class="row"><button type="button" id="mzAtk" style="padding:14px 28px;font-size:1.2em;font-weight:800">⚡ ' + T(["こうげき！", "ATTACK!", "攻击！", "공격!"]) + '</button><button type="button" class="button-secondary" id="mzRun">🏃 ' + T(["にげる", "Flee", "逃跑", "도망"]) + '</button></div>');
        const cv = document.getElementById("mzCv"), c = cv.getContext("2d"), msgEl = document.getElementById("mzMsg");
        const say = (x) => { if(msgEl) msgEl.textContent = x; };
        const attack = () => {
            if(over || gauge < .15) return; const lv = m.wp[wsel] || 1; let mult = 1;
            if(wsel < 4){ if(ghostWeak(ghost.el) === wsel){ mult = 2.2; weak = true; } else if(BEATS[ghost.el] === wsel) mult = .5; }
            const d = Math.max(1, Math.round((8 + lv * 5 + fl * 2) * (.25 + gauge * .75) * mult * (1 + Math.floor(m.fl / 3) * .02)));
            ghost.hp = Math.max(0, ghost.hp - d); flash = .25; say(WI[wsel] + " −" + d + (mult > 1 ? "　💥 " + T(["こうかは ばつぐん！", "Super effective!", "效果拔群！", "효과는 굉장했다!"]) : mult < 1 ? "　" + T(["いまひとつ…", "Not very effective…", "效果不佳……", "효과가 별로…"]) : "")); gauge = 0;
            if(ghost.hp <= 0) finish(true);
        };
        const finish = (win) => {
            if(over) return; over = true;
            if(win){ const g = 20 + fl * 10 + (boss ? 80 : 0), s = PBG.sv(); m.gold += g; m.cells[i].d = 1; const sp = Math.random() < .35; if(sp){ s.pieces = (s.pieces || 0) + 1; } if(boss && Math.random() < 1){ const w = Math.floor(Math.random() * 4); m.wp[w]++; } PBG.save();
                setTimeout(() => board("👻 " + T(["たおした！", "Defeated!", "打倒了！", "쓰러뜨렸다!"]) + " 🪙+" + g + (sp ? " 🧩+1" : "") + (boss ? " " + T(["（ボス げきは！ かいだんへの みちが ひらいた）", "(Boss down! Stairs unlocked)", "(击败首领！楼梯开启)", "(보스 격파! 계단 개방)"]) : "") + (weak ? "" : "")), 500); if(boss){ m.cells[i].t = "stairs"; m.cells[i].d = 0; } }
            else { m.hp = Math.max(30, Math.round(maxHp(m) * .5)); m.gold = Math.round(m.gold * .9); m.pos = 22; PBG.save(); setTimeout(() => board("💦 " + T(["やられた… いりぐちに もどされた", "Defeated… sent back to the entrance", "被打败了……回到入口", "쓰러졌어요… 입구로 돌아갔어요"])), 600); }
        };
        const bs = document.querySelectorAll("#mzW [data-w]");
        bs.forEach((b) => b.addEventListener("click", () => { wsel = +b.dataset.w; bs.forEach((x) => x.className = (+x.dataset.w === wsel ? "" : "button-secondary")); }));
        document.getElementById("mzAtk").addEventListener("pointerdown", (e) => { e.preventDefault(); attack(); });
        document.getElementById("mzRun").addEventListener("click", () => { over = true; PBG.stop(); m.pos = 22; PBG.save(); board(T(["にげだした！", "Escaped!", "逃走了！", "도망쳤어요!"])); });
        const kd = (e) => { if(e.key === " " || e.key === "Enter"){ attack(); e.preventDefault(); } if(e.key >= "1" && e.key <= "5"){ const k = +e.key - 1; if(m.wp[k]) bs[k] && bs[k].click(); } };
        window.addEventListener("keydown", kd);
        let last = performance.now(), id = 0, alive = true;
        const draw = () => {
            c.clearRect(0, 0, 320, 200); c.fillStyle = "#14203f"; c.fillRect(0, 0, 320, 200); c.fillStyle = "#0d1630"; c.fillRect(0, 150, 320, 50);
            const gx = 160, gy = 72 + Math.sin(t * 2) * 6, sc = boss ? 1.5 : 1;
            c.save(); c.translate(gx, gy); c.scale(sc, sc); c.globalAlpha = flash > 0 ? .5 : .95;
            c.fillStyle = flash > 0 ? "#fff" : (weak ? WC[ghostWeak(el)] + "" : "#e9eeff"); c.fillStyle = flash > 0 ? "#fff" : "#e9eeff";
            c.beginPath(); c.arc(0, 0, 32, Math.PI, 0); c.lineTo(32, 36); for(let k = 4; k >= -4; k--) c.lineTo(k * 8, 36 + (k % 2 ? 8 : 0) + Math.sin(t * 4 + k) * 2); c.lineTo(-32, 36); c.fill();
            c.fillStyle = WC[el]; c.globalAlpha = .35; c.fillRect(-32, -20, 64, 50); c.globalAlpha = 1; c.fillStyle = "#222"; c.beginPath(); c.arc(-11, -6, 5, 0, 6.3); c.arc(11, -6, 5, 0, 6.3); c.fill(); c.fillStyle = "#222"; c.fillRect(-7, 8, 14, 3);
            c.restore();
            c.fillStyle = "#3a1f2a"; c.fillRect(30, 12, 260, 10); c.fillStyle = "#ec7063"; c.fillRect(30, 12, 260 * ghost.hp / ghost.max, 10);
            c.fillStyle = "#1f3a2a"; c.fillRect(30, 172, 260, 10); c.fillStyle = pflash > 0 ? "#fff" : "#58d68d"; c.fillRect(30, 172, 260 * m.hp / maxHp(m), 10);
            c.fillStyle = "#fff"; c.font = "11px sans-serif"; c.fillText("👻", 8, 21); c.fillText("❤", 8, 181);
            c.fillStyle = "#232a4a"; c.fillRect(30, 154, 260, 12); c.fillStyle = gauge >= 1 ? "#ffd24a" : "#4aa8ff"; c.fillRect(30, 154, 260 * gauge, 12); c.fillStyle = "#fff"; c.fillText("⚡", 10, 164);
            if(weak){ c.fillStyle = "rgba(255,255,255,.8)"; c.font = "11px sans-serif"; c.fillText(T(["よわてん：", "Weak to: ", "弱点：", "약점: "]) + WI[ghostWeak(el)], 220, 40); }
        };
        const f = (n) => {
            if(!alive || over) { draw(); if(alive && over){ id = requestAnimationFrame(f); } return; }
            const dt = Math.min(.05, (n - last) / 1000); last = n; t += dt; gauge = Math.min(1, gauge + dt / 1.7); flash = Math.max(0, flash - dt); pflash = Math.max(0, pflash - dt); gt -= dt;
            if(gt <= 0){ gt = ghost.cd; const d = Math.max(1, Math.round(ghost.atk * (.8 + Math.random() * .4))); m.hp = Math.max(0, m.hp - d); pflash = .2; say("👻 −" + d); if(m.hp <= 0) finish(false); }
            draw(); id = requestAnimationFrame(f);
        };
        id = requestAnimationFrame(f);
        PBG.setCleanup(() => { alive = false; cancelAnimationFrame(id); window.removeEventListener("keydown", kd); });
    }
    const A = PBG.acts;
    A.m_home = () => board(); A.m_put = (n, d) => put(+d.i); A.m_go = (n, d) => go(+d.i);
    PBG.put({id: "meikyu", icon: "🗝️", n: ["ARE迷宮 〜ゆうれいの やかた〜", "ARE Maze: Ghost Manor", "ARE迷宫 〜幽灵公馆〜", "ARE 미궁 〜유령의 저택〜"], d: ["ピースで へやを つくる めいきゅう。 ゆうれいと リアルタイム バトル！", "Build rooms with pieces and fight ghosts in real time", "用碎片建房间，与幽灵实时战斗！", "조각으로 방을 만들고 유령과 실시간 전투!"], how: ["ピースで へやを ひろげ、ぞくせいの よわてんを ついて ゆうれいを たおし、かいだんを めざそう。", "Expand rooms with pieces, exploit ghost weaknesses, and reach the stairs.", "用碎片扩展房间，抓住幽灵弱点，前往楼梯。", "조각으로 방을 넓히고 유령의 약점을 노려 계단을 향해요."], prog: (s) => "🏚 " + ((s.mz && s.mz.fl) || 1) + T(["かい", "F", "层", "층"]), open: board});
})();
