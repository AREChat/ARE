"use strict";
// ===== ARE迷宮 〜ピースで つくる ゆうれいの やかた〜 =====
// ・ピース（あいさつ・パズルで あつまる）を 1つ おくと へやが ひとつ あらわれる。 かいだんまで みちを つなごう。
// ・へやの なかみ：ゆうれい（ぞくせいの よわてんが ある）／たからばこ（ぶき・コイン・ピース）／いずみ（かいふく）／かいだん。
// ・ゆうれいとは リアルタイムの たたかい。 エネルギーゲージが たまったら こうげき！ よわてんの ぞくせいの ぶきで ばつぐん！
// ・ぞくせいの あいしょう：火は 風に つよい／風は 土に つよい／土は 水に つよい／水は 火に つよい。 ぜんぶ ARE オリジナル。
(function(){
    const PBG = window.PBG; if(!PBG || !PBG.T) return;
    const T = PBG.T, esc = PBG.esc;
    const WN = [["炎の剣", "Flame Blade", "火焰剑", "불꽃의 검"], ["水の剣", "Water Blade", "水之剑", "물의 검"], ["風の剣", "Wind Blade", "风之剑", "바람의 검"], ["土の剣", "Earth Blade", "土之剑", "대지의 검"], ["普通の剣", "Plain Blade", "普通的剑", "평범한 검"]];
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
    // 3Dの 館。 へやを タップしても すすめる／作れる
    function manor(el, m){
        if(!el || !PBG.d3) return () => {};
        let v; try{ v = PBG.d3.view(el, {w: 360, h: 300, sky: ["#0c0a22", "#3a2a5a"], eye: [0, 8.2, 6.6], at: [0, 0, .25], fov: 38}); }catch(_e){ return () => {}; }
        const ac = new AbortController(), XZ = (i) => [(i % 5 - 2) * 1.25, (Math.floor(i / 5) - 2) * 1.25];
        let raf = 0, last = 0, alive = true; const hp = XZ(m.pos);
        const canPlace = (i) => !m.cells[i] && Object.keys(m.cells).some((k) => adj(+k).indexOf(i) >= 0);
        v.canvas.addEventListener("pointerdown", (e) => { if(!el.isConnected) return; const r = v.canvas.getBoundingClientRect(), at = v.pick((e.clientX - r.left) * v.W / r.width, (e.clientY - r.top) * v.H / r.height, 0); if(!at) return; const x = Math.round(at[0] / 1.25) + 2, z = Math.round(at[1] / 1.25) + 2; if(x < 0 || z < 0 || x > 4 || z > 4) return; const i = z * 5 + x; if(m.cells[i]) go(i); else if(canPlace(i)) put(i); }, {signal: ac.signal});
        const frame = (now) => {
            if(!alive) return; if(!el.isConnected){ alive = false; ac.abort(); return; }
            const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; const t = v.time;
            v.begin(); v.box(0, -.35, 0, 7, .4, 7, "#1d1838");
            for(let i = 0; i < 25; i++){
                const c = m.cells[i], q = XZ(i), x = q[0], z = q[1];
                if(!c){ if(canPlace(i)){ v.box(x, -.1, z, 1.1, .08, 1.1, "#5a5488", {a: .55}); v.label(x, .25 + Math.sin(t * 3 + i) * .05, z, "🧩", {size: 14}); } else v.box(x, -.13, z, 1.1, .04, 1.1, "#2a2448"); continue; }
                v.box(x, -.08, z, 1.16, .14, 1.16, (i + Math.floor(i / 5)) % 2 ? "#8a6a8a" : "#7a5c80");
                v.box(x, .18, z - .56, 1.16, .4, .08, "#c9b0d0"); v.box(x - .56, .12, z, .08, .28, 1.16, "#b098bc");
                const done = c.d;
                if(c.t === "ghost" && !done) PBG.d3.M.ghost(v, x, .02, z, .5);
                else if(c.t === "boss" && !done){ PBG.d3.M.ghost(v, x, .05, z, .75, "#ffd0e0"); v.cyl(x, 1.2 + Math.sin(t * 3 + x) * .07, z, .4, .2, .4, "#ffd23a", {e: .6}); }
                else if(c.t === "chest") PBG.d3.M.chest(v, x, 0, z, .75, !!done);
                else if(c.t === "spring"){ v.cyl(x, .08, z, .8, .2, .8, "#c8c0e0"); v.cyl(x, .2, z, .62, .05, .62, "#5ad0ff", {e: .5}); if(!done) v.ball(x, .45 + Math.sin(t * 4) * .1, z, .18, .26, .18, "#bff0ff", {e: .9}); }
                else if(c.t === "stairs") for(let k = 0; k < 4; k++) v.box(x, .06 + k * .1, z + .3 - k * .2, .8, .12 + k * .2, .2, "#ffd86b", {e: .2});
                else if(c.t === "start"){ v.box(x, .35, z - .5, .5, .7, .08, "#6a3a2a"); v.ball(x + .14, .35, z - .44, .08, .08, .06, "#ffd23a", {e: .8}); }
            }
            const q = XZ(m.pos); hp[0] += (q[0] - hp[0]) * Math.min(1, dt * 10); hp[1] += (q[1] - hp[1]) * Math.min(1, dt * 10);
            PBG.d3.M.hero(v, hp[0], 0, hp[1] + .2, {s: .6, floor: 0});
            v.ball(hp[0] + .3, .65, hp[1] + .3, .16, .2, .16, "#ffd86b", {e: 1}); v.ball(hp[0], .4, hp[1], 1.7, 1.2, 1.7, "#ffd86b", {a: .07, e: 1});
            v.end(dt); raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
        return () => { alive = false; cancelAnimationFrame(raf); ac.abort(); };
    }
    function board(msg){
        PBG.stop(); const m = S(), s = PBG.sv(); if(!m.cells[22]) m.cells[22] = {t: "start", d: 1};
        let cells = "";
        for(let i = 0; i < 25; i++){
            const c = m.cells[i], me = m.pos === i, canMove = c && adj(m.pos).indexOf(i) >= 0, canPlace = !c && Object.keys(m.cells).some((k) => adj(+k).indexOf(i) >= 0);
            const lab = me ? "🧍" : c ? (c.d && c.t !== "start" && c.t !== "stairs" && c.t !== "boss" && c.t !== "empty" ? "▫️" : RI[c.t]) : canPlace ? "🧩" : "·";
            cells += '<button type="button" ' + (c ? 'data-t="pbg:m_go" data-i="' + i + '"' : canPlace ? 'data-t="pbg:m_put" data-i="' + i + '"' : "disabled") + ' style="aspect-ratio:1;font-size:1.5em;border-radius:10px;' + (me ? "outline:3px solid #ffd24a;" : "") + (c ? "background:rgba(120,160,255,.25)" : canPlace ? "background:rgba(255,255,255,.1);border:1px dashed #aaa" : "opacity:.25") + '">' + lab + '</button>';
        }
        PBG.sheet(PBG.head("🗝️ " + T(["ARE迷宮 〜幽霊の館〜", "ARE Maze: Ghost Manor", "ARE迷宫 〜幽灵公馆〜", "ARE 미궁 〜유령의 저택〜"]), T(["ピースで部屋を作って階段を目指そう。", "Place pieces to build rooms and reach the stairs.", "用碎片建造房间，前往楼梯。", "조각으로 방을 만들고 계단을 향해 가요."])) +
            '<div class="meta">🏚 ' + T(["階", "Floor ", "第", "층 "]) + m.fl + T(["", "", "层", ""]) + '　❤ ' + m.hp + '/' + maxHp(m) + '　🪙 ' + m.gold + '　🧩 <b>' + (s.pieces || 0) + '</b>　' + WN.map((n, i) => m.wp[i] ? WI[i] + "Lv" + m.wp[i] : "").join(" ") + '</div>' + (msg ? '<div class="pbg-msg">' + msg + '</div>' : "") +
            '<div class="pbg-play"><div id="mzScene"></div></div><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px;max-width:230px;margin:6px auto;font-size:.7em">' + cells + '</div>' +
            '<div class="meta">' + T(["🧩＝ピースを1個使って部屋を作る。 🧍＝今いるところ。隣の部屋へ進める。", "🧩 = spend 1 piece to build a room. 🧍 = you. Move to adjacent rooms.", "🧩=用1个碎片建房间，🧍=你的位置，可前往相邻房间。", "🧩=조각 1개로 방 만들기, 🧍=현재 위치, 인접한 방으로 이동"]) + '</div>' +
            '<div class="row"><button type="button" class="button-secondary" data-t="pbg:z_daily">🎁 ' + T(["ピースを拾う", "Get pieces", "拾取碎片", "조각 줍기"]) + '</button><button type="button" class="button-secondary" data-t="pbg:npc">👥 ' + T(["あいさつ", "Greet", "打招呼", "인사"]) + '</button></div>' + PBG.back("menu"));
        PBG.setCleanup(manor(document.getElementById("mzScene"), m));
    }
    function put(i){
        const s = PBG.sv(), m = S(); if((s.pieces || 0) < 1){ board(T(["ピースがない！あいさつやパズルで集めよう。", "No pieces! Get them by greeting or in the puzzle game.", "没有碎片！通过打招呼或拼图获得。", "조각이 없어요! 인사나 퍼즐로 모아요."])); return; }
        s.pieces--; const t = roomAt(m, i); m.cells[i] = {t, d: 0}; PBG.save();
        board(RI[t] + " " + ({empty: T(["空っぽの部屋", "An empty room", "空房间", "빈 방"]), ghost: T(["幽霊の気配…", "A ghostly presence…", "有幽灵的气息……", "유령의 기운…"]), chest: T(["宝箱がある！", "A treasure chest!", "有宝箱！", "보물상자가 있어요!"]), spring: T(["癒しの泉", "A healing spring", "治愈之泉", "치유의 샘"]), stairs: T(["階段見つけた！", "Stairs found!", "找到楼梯了！", "계단 발견!"]), boss: T(["大きな気配…（ボスの部屋）", "A huge presence… (boss room)", "巨大的气息……（首领房间）", "거대한 기운…(보스 방)"])}[t]));
    }
    function go(i){
        const m = S(), c = m.cells[i]; if(!c || adj(m.pos).indexOf(i) < 0) return; m.pos = i;
        if(c.t === "ghost" && !c.d) return battle(i, false);
        if(c.t === "boss" && !c.d) return battle(i, true);
        if(c.t === "chest" && !c.d){ c.d = 1; return chest(); }
        if(c.t === "spring" && !c.d){ c.d = 1; m.hp = maxHp(m); PBG.save(); return board("⛲ " + T(["全回復！", "Fully healed!", "完全恢复！", "완전 회복!"])); }
        if(c.t === "stairs") return nextFloor();
        PBG.save(); board();
    }
    function nextFloor(){
        const m = S(), s = PBG.sv(); m.fl++; m.best = Math.max(m.best, m.fl); m.cells = {}; m.pos = 22; s.pieces = (s.pieces || 0) + 2; m.hp = Math.min(maxHp(m), m.hp + 30); PBG.save();
        board("🪜 " + T(["次の階へ！ご褒美🧩+2", "Next floor! Bonus 🧩+2", "进入下一层！奖励 🧩+2", "다음 층으로! 보상 🧩+2"]));
    }
    function chest(){
        const m = S(), s = PBG.sv(), r = PBG.rngOf((Date.now() & 0xffffff) + m.fl), x = r(); let msg = "🎁 ";
        if(x < .4){ const w = Math.floor(r() * 4); m.wp[w]++; msg += WI[w] + esc(T(WN[w])) + (m.wp[w] === 1 ? " NEW!" : " Lv" + m.wp[w]); }
        else if(x < .7){ const g = 10 + m.fl * 6 + Math.floor(r() * 20); m.gold += g; msg += "🪙 +" + g; }
        else if(x < .88){ s.pieces = (s.pieces || 0) + 2; msg += T(["パズルボックス 🧩+2", "Puzzle box 🧩+2", "拼图盒 🧩+2", "퍼즐 박스 🧩+2"]); }
        else { m.wp[4]++; msg += WI[4] + T(["普通の剣が強くなった", "Plain Blade upgraded", "普通的剑升级了", "평범한 검이 강해졌어요"]) + " Lv" + m.wp[4]; }
        PBG.save(); board(msg);
    }
    // ---- リアルタイム バトル ----
    function battle(i, boss){
        const m = S(); PBG.stop();
        const el = Math.floor(Math.random() * 4), fl = m.fl, ghost = {el, max: Math.round((46 + fl * 26) * (boss ? 3 : 1)), atk: Math.round((7 + fl * 2.7) * (boss ? 1.6 : 1)), cd: boss ? 1.6 : 2.15};
        ghost.hp = ghost.max; let weak = false, wsel = 4, gauge = 0, gt = ghost.cd, over = false, flash = 0, pflash = 0, t = 0, hint = "";
        PBG.sheet(PBG.head((boss ? "👑 " : "👻 ") + T(["幽霊と戦え！", "Fight the ghost!", "与幽灵战斗！", "유령과 싸워요!"]), T(["ゲージが溜まったら攻撃！属性の相性が大切。", "Attack when the gauge is full! Elements matter.", "能量满了就攻击！属性相克很重要。", "게이지가 차면 공격! 속성 상성이 중요해요."])) +
            '<div class="pbg-play"><div id="mzCv"></div></div><div id="mzMsg" class="pbg-msg" style="min-height:2em">' + T(["大きな気配…", "A looming presence…", "强大的气息……", "거대한 기운…"]) + '</div>' +
            '<div class="row" id="mzW">' + WN.map((n, k) => '<button type="button" data-w="' + k + '" class="' + (k === 4 ? "" : "button-secondary") + '"' + (m.wp[k] ? "" : " disabled") + '>' + WI[k] + (m.wp[k] ? "Lv" + m.wp[k] : "－") + '</button>').join("") + '</div>' +
            '<div class="row"><button type="button" id="mzAtk" style="padding:14px 28px;font-size:1.2em;font-weight:800">⚡ ' + T(["攻撃！", "ATTACK!", "攻击！", "공격!"]) + '</button><button type="button" class="button-secondary" id="mzRun">🏃 ' + T(["逃げる", "Flee", "逃跑", "도망"]) + '</button></div>');
        const v = PBG.d3.view(document.getElementById("mzCv"), {w: 340, h: 240, sky: ["#0d0a26", "#2a2050"], eye: [0, 3.6, 8], at: [0, 1.3, 0], fov: 38}), msgEl = document.getElementById("mzMsg");
        const say = (x) => { if(msgEl) msgEl.textContent = x; };
        const attack = () => {
            if(over || gauge < .15) return; const lv = m.wp[wsel] || 1; let mult = 1;
            if(wsel < 4){ if(ghostWeak(ghost.el) === wsel){ mult = 2.2; weak = true; } else if(BEATS[ghost.el] === wsel) mult = .5; }
            const d = Math.max(1, Math.round((8 + lv * 5 + fl * 2) * (.25 + gauge * .75) * mult * (1 + Math.floor(m.fl / 3) * .02)));
            ghost.hp = Math.max(0, ghost.hp - d); flash = .25; swing = .3; v.burst(0, 1.6, -1, [WC[wsel], "#ffffff"], mult > 1 ? 30 : 12, mult > 1 ? 1.2 : .7); if(mult > 1) v.shake(.4); v.pop(0, 2.6, -1, "−" + d, mult > 1 ? "#ffe27a" : "#ffffff"); if(PBG.fx && PBG.fx.sfx) PBG.fx.sfx(mult > 1 ? "mile" : "sel"); say(WI[wsel] + " −" + d + (mult > 1 ? "　💥 " + T(["効果は抜群！", "Super effective!", "效果拔群！", "효과는 굉장했다!"]) : mult < 1 ? "　" + T(["今一つ…", "Not very effective…", "效果不佳……", "효과가 별로…"]) : "")); gauge = 0;
            if(ghost.hp <= 0) finish(true);
        };
        const finish = (win) => {
            if(over) return; over = true;
            if(win){ const g = 20 + fl * 10 + (boss ? 80 : 0), s = PBG.sv(); m.gold += g; m.cells[i].d = 1; const sp = Math.random() < .35; if(sp){ s.pieces = (s.pieces || 0) + 1; } if(boss && Math.random() < 1){ const w = Math.floor(Math.random() * 4); m.wp[w]++; } PBG.save();
                setTimeout(() => board("👻 " + T(["倒した！", "Defeated!", "打倒了！", "쓰러뜨렸다!"]) + " 🪙+" + g + (sp ? " 🧩+1" : "") + (boss ? " " + T(["（ボス撃破！階段への道が開いた）", "(Boss down! Stairs unlocked)", "(击败首领！楼梯开启)", "(보스 격파! 계단 개방)"]) : "") + (weak ? "" : "")), 500); if(boss){ m.cells[i].t = "stairs"; m.cells[i].d = 0; } }
            else { m.hp = Math.max(30, Math.round(maxHp(m) * .5)); m.gold = Math.round(m.gold * .9); m.pos = 22; PBG.save(); setTimeout(() => board("💦 " + T(["やられた…入口に戻された", "Defeated… sent back to the entrance", "被打败了……回到入口", "쓰러졌어요… 입구로 돌아갔어요"])), 600); }
        };
        const bs = document.querySelectorAll("#mzW [data-w]");
        bs.forEach((b) => b.addEventListener("click", () => { wsel = +b.dataset.w; bs.forEach((x) => x.className = (+x.dataset.w === wsel ? "" : "button-secondary")); }));
        document.getElementById("mzAtk").addEventListener("pointerdown", (e) => { e.preventDefault(); attack(); });
        document.getElementById("mzRun").addEventListener("click", () => { over = true; PBG.stop(); m.pos = 22; PBG.save(); board(T(["逃げ出した！", "Escaped!", "逃走了！", "도망쳤어요!"])); });
        const kd = (e) => { if(e.key === " " || e.key === "Enter"){ attack(); e.preventDefault(); } if(e.key >= "1" && e.key <= "5"){ const k = +e.key - 1; if(m.wp[k]) bs[k] && bs[k].click(); } };
        window.addEventListener("keydown", kd);
        let last = performance.now(), id = 0, alive = true;
        let swing = 0;
        const draw = (dt) => {
            v.begin(); v.box(0, -.3, 0, 9, .5, 6, "#5a4a70"); for(let i = -4; i <= 4; i++) v.box(i, -.04, 0, .9, .02, 6, i % 2 ? "#6a5880" : "#5e4e76");
            v.box(0, 1.8, -3, 9, 4, .2, "#3a2e58"); [-2.6, 2.6].forEach((x) => { v.box(x, 2.1, -2.85, 1.1, 1.5, .06, "#8fb8ff", {e: .5}); v.box(x, 2.1, -2.8, .08, 1.5, .05, "#3a2e58"); v.box(x, 2.1, -2.8, 1.1, .08, .05, "#3a2e58"); });
            [-3.6, 3.6].forEach((x, k) => { v.cyl(x, .7, -1.6, .14, 1.4, .14, "#c9a36a"); v.ball(x, 1.6 + Math.sin(t * 9 + k) * .04, -1.6, .26, .4, .26, "#ffb03a", {e: 1}); });
            if(ghost.hp > 0){ PBG.d3.M.ghost(v, flash > 0 ? (Math.random() - .5) * .25 : Math.sin(t * 1.3) * .5, .3, -1, (boss ? 2 : 1.45), flash > 0 ? "#ffffff" : boss ? "#ffd0e0" : "#e9eeff"); v.ball(0, 1.5, -1.5, boss ? 3.6 : 2.6, boss ? 3.4 : 2.5, 1, WC[el], {a: .16, e: 1}); if(boss) v.cyl(0, 3.2 + Math.sin(t * 3) * .1, -1, .8, .35, .8, "#ffd23a", {e: .5}); }
            const lunge = swing > 0 ? Math.sin((swing / .3) * Math.PI) * .9 : 0; swing -= dt;
            PBG.d3.M.hero(v, -.9, 0, 2 - lunge, {ry: 2.8, s: .95, floor: 0});
            v.box(-.45, .9, 1.9 - lunge, .1, 1.1, .1, WC[wsel], {rx: -.5 - lunge, e: gauge >= 1 ? .8 : .25});
            v.hud2d = (o) => {
                o.fillStyle = "#3a1f2a"; o.fillRect(30, 10, 280, 10); o.fillStyle = "#ec7063"; o.fillRect(30, 10, 280 * ghost.hp / ghost.max, 10);
                o.fillStyle = "#232a4a"; o.fillRect(30, 208, 280, 11); o.fillStyle = gauge >= 1 ? "#ffd24a" : "#4aa8ff"; o.fillRect(30, 208, 280 * gauge, 11);
                o.fillStyle = "#1f3a2a"; o.fillRect(30, 224, 280, 9); o.fillStyle = pflash > 0 ? "#fff" : "#58d68d"; o.fillRect(30, 224, 280 * m.hp / maxHp(m), 9);
                o.fillStyle = "#fff"; o.font = "12px sans-serif"; o.textAlign = "center"; o.fillText("👻", 17, 16); o.fillText("⚡", 17, 215); o.fillText("❤", 17, 230);
                if(weak) o.fillText(T(["弱点：", "Weak to: ", "弱点：", "약점: "]) + WI[ghostWeak(el)], 270, 34);
            };
            v.end(dt);
        };
        const f = (n) => {
            if(!alive) return;
            const dt = Math.min(.05, (n - last) / 1000); last = n; t += dt;
            if(!over){ gauge = Math.min(1, gauge + dt / 1.7); flash = Math.max(0, flash - dt); pflash = Math.max(0, pflash - dt); gt -= dt;
                if(gt <= 0){ gt = ghost.cd; const d = Math.max(1, Math.round(ghost.atk * (.8 + Math.random() * .4))); m.hp = Math.max(0, m.hp - d); pflash = .2; say("👻 −" + d); v.shake(.25); v.burst(-.9, 1, 2, "#b08aff", 10, .6); if(PBG.fx && PBG.fx.sfx) PBG.fx.sfx("off"); if(m.hp <= 0) finish(false); } }
            draw(dt); id = requestAnimationFrame(f);
        };
        id = requestAnimationFrame(f);
        PBG.setCleanup(() => { alive = false; cancelAnimationFrame(id); window.removeEventListener("keydown", kd); });
    }
    const A = PBG.acts;
    A.m_home = () => board(); A.m_put = (n, d) => put(+d.i); A.m_go = (n, d) => go(+d.i);
    PBG.put({id: "meikyu", icon: "🗝️", n: ["ARE迷宮 〜幽霊の館〜", "ARE Maze: Ghost Manor", "ARE迷宫 〜幽灵公馆〜", "ARE 미궁 〜유령의 저택〜"], d: ["ピースで部屋を作る迷宮。幽霊とリアルタイムバトル！", "Build rooms with pieces and fight ghosts in real time", "用碎片建房间，与幽灵实时战斗！", "조각으로 방을 만들고 유령과 실시간 전투!"], how: ["ピースで部屋を広げ、属性の弱点をついて幽霊を倒し、階段を目指そう。", "Expand rooms with pieces, exploit ghost weaknesses, and reach the stairs.", "用碎片扩展房间，抓住幽灵弱点，前往楼梯。", "조각으로 방을 넓히고 유령의 약점을 노려 계단을 향해요."], prog: (s) => "🏚 " + ((s.mz && s.mz.fl) || 1) + T(["階", "F", "层", "층"]), open: board});
})();
