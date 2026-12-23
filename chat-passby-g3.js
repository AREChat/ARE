"use strict";
// ===== すれ違いタウン ミニゲーム 11〜15：AREクッキング／ARE宝探し／AREリズム／ARE農園／AREリバーシ（2026-12-23 3D・20ステージ）=====
(function(){
    const PBG = window.PBG = window.PBG || {games: []}, G = PBG.games;
    const el = (tag, css, html) => { const e = document.createElement(tag); if(css) e.style.cssText = css; if(html !== undefined) e.innerHTML = html; return e; };
    const btn = (label, fn, css) => { const b = el("button", css || ""); b.type = "button"; b.innerHTML = label; b.addEventListener("click", fn); return b; };
    // 盤の ゲームの カメラ（よこ cols × おく rows の マス・1マス＝1）
    const boardCam = (cols, rows) => { const k = (Math.max(cols, rows) + .5) * 1.16; return {eye: [0, k * .98, k * .68], at: [0, 0, .25]}; };
    // 盤を タップ：どの マスか（y＝タップを うける 高さ）
    const cellAt = (c, v, cols, rows, y) => { const p = v.pick(c.ptr.x, c.ptr.y, y); if(!p) return null; const x = Math.floor(p[0] + cols / 2), z = Math.floor(p[1] + rows / 2); return x >= 0 && z >= 0 && x < cols && z < rows ? [x, z] : null; };
    const tapOn = (c, v, fn) => c.on(v.canvas, "pointerdown", (e) => { const r = v.canvas.getBoundingClientRect(); c.ptr.x = (e.clientX - r.left) * v.W / r.width; c.ptr.y = (e.clientY - r.top) * v.H / r.height; fn(); });

    // ===== 11. AREクッキング：ちゅうもん（チケット）どおりに ざいりょうを のせる =====
    G.push({id: "cooking", max: 20, icon: "🍔", n: ["AREクッキング 〜ごちそう注文〜", "ARE Cooking: Order Rush", "ARE料理 〜点单大作战〜", "ARE 쿠킹 〜주문 러시〜"],
        d: ["チケットの順番にざいりょうを重ねて、時間内に注文をこなそう。", "Stack ingredients in ticket order and finish the orders in time.", "按单子顺序叠放食材，限时完成订单。", "주문서 순서대로 재료를 쌓아 제한 시간 안에 주문을 처리하세요."],
        how: ["チケットの順にざいりょうボタンをタップ。間違えるとその注文はやり直し。", "Tap ingredients in ticket order. A mistake restarts that order.", "按单子顺序点食材。点错则该订单重来。", "주문서 순서대로 재료 버튼을 탭. 틀리면 그 주문은 처음부터."],
        start(c){
            const I = ["🍞", "🥬", "🍅", "🧀", "🥩", "🥚", "🥕", "🥒"], COL = ["#e0a050", "#6fd05a", "#ff4d3d", "#ffd23a", "#8a4a2a", "#fff3d8", "#ff8a2a", "#3f9a4a"], TH = [.3, .14, .2, .1, .3, .18, .16, .18];
            const kinds = Math.min(I.length, 3 + Math.ceil(c.stage / 3)), len = Math.min(10, 3 + Math.floor(c.stage * .38)), need = 3 + Math.floor(c.stage / 4); let tl = Math.round(need * len * (1.35 - .03 * c.stage) + 18 + c.party.length * 4), done = 0, tk = [], at = 0, drop = 0, fly = 0, last = [];
            const v = c.view({w: 360, h: 300, sky: ["#4a2b3a", "#a8684a"], eye: [0, 4.6, 7.4], at: [0, 1.3, 0]});
            const msg = el("div", "font-size:1.6em;text-align:center;letter-spacing:2px;min-height:2em"); msg.className = "pbg-msg"; const row = el("div", ""); row.className = "pbg-row"; c.host.append(msg, row);
            const newT = () => { tk = Array.from({length: len}, () => Math.floor(c.rng() * kinds)); at = 0; paint(); };
            const paint = () => { msg.innerHTML = tk.map((k, i) => "<span style='opacity:" + (i < at ? .25 : 1) + (i === at ? ";border-bottom:3px solid #ffd86b" : "") + "'>" + I[k] + "</span>").join(" "); c.hud("⏱ " + Math.ceil(tl), "🍽 " + done + "/" + need); };
            const put = (k) => { if(k === tk[at]){ at++; drop = 1; c.sfx("tap"); if(at >= tk.length){ done++; c.sfx("hi"); last = tk.slice(); fly = 1; v.burst(0, 2.5, 0, ["#ffd86b", "#ff8fa3", "#9be58a"], 20); if(done >= need) return c.end(true, Math.round(tl) * 10 + done * 100); newT(); } else paint(); } else { at = 0; c.sfx("off"); v.shake(.35); paint(); } };
            I.slice(0, kinds).forEach((e, k) => row.appendChild(btn("<span style='font-size:1.8em'>" + e + "</span>", () => put(k))));
            c.timer(() => { tl--; paint(); if(tl <= 0) c.end(false); }, 1000); newT();
            c.dbg = () => ({want: tk[at], put});
            const stack = (list, x, lift) => { let y = .34 + lift; list.forEach((k, i) => { const h = TH[k], top = i === list.length - 1 && lift === 0 ? drop * 2 : 0; if(k === 5){ v.cyl(x, y + h / 2 + top, 0, 1.5, h, 1.5, COL[5]); v.ball(x + .1, y + h + top, 0, .55, .3, .55, "#ffb32a"); } else if(k === 0){ v.cyl(x, y + h / 2 + top, 0, 1.55, h, 1.55, COL[0]); v.ball(x, y + h + top, 0, 1.55, .34, 1.55, "#eab06a"); } else v.cyl(x, y + h / 2 + top, 0, k === 1 ? 1.85 : 1.6, h, k === 1 ? 1.85 : 1.6, COL[k], {ry: i}); y += h * .95; }); };
            c.loop((dt) => {
                drop = Math.max(0, drop - dt * 6); fly = Math.max(0, fly - dt * 1.4);
                v.begin(); v.box(0, -.35, 0, 9, .5, 5, "#b9844f"); v.box(0, -.08, 0, 8.6, .05, 4.6, "#d9a86a"); v.box(0, 2.2, -2.9, 9, 4.6, .2, "#f3dcc0");
                for(let i = -4; i <= 4; i++) v.box(i, 3.6, -2.75, .5, .9, .05, i % 2 ? "#e0605a" : "#ffffff");
                v.cyl(0, .22, 0, 2.4, .14, 2.4, "#f4f6ff");
                stack(tk.slice(0, at), 0, 0);
                if(fly > 0) stack(last, (1 - fly) * 6, Math.sin((1 - fly) * Math.PI) * 1.2);
                PBG.d3.M.hero(v, -2.5, 0, -.6, {ry: .7, s: 1.3, color: "#ffffff", hat: "#f4f4ff", walk: drop > 0});
                v.cyl(-2.5, 2.15, -.6, .62, .6, .62, "#ffffff"); v.ball(-2.5, 2.5, -.6, .85, .45, .85, "#ffffff");
                for(let i = 0; i < Math.min(8, done); i++) v.cyl(2.6, .05 + i * .14, -.6, 1.1, .1, 1.1, i % 2 ? "#dfe6ff" : "#ffffff");
                v.end(dt);
            });
        }});

    // ===== 12. ARE宝探し：ほった マスの すうじ＝いちばん ちかい たからまでの きょり =====
    G.push({id: "treasure", max: 20, icon: "🗺️", n: ["ARE宝探し 〜掘って掘って〜", "ARE Treasure Hunt", "ARE寻宝 〜挖呀挖〜", "ARE 보물찾기 〜파고 또 파고〜"],
        d: ["数字をヒントに宝箱を掘り出そう。掘れる数に限りがある。", "Use the distance numbers to dig up all treasure chests with limited digs.", "利用距离数字挖出所有宝箱，挖掘次数有限。", "거리 숫자를 힌트로 보물 상자를 모두 파내세요. 횟수 제한이 있어요."],
        how: ["マスをタップで掘る。数字＝まだ見つけていない一番近い宝までの歩数（縦＋横）。宝を見つけると数字が変わるよ。", "Tap to dig. A number = steps (rows+cols) to the nearest chest not yet found. Numbers update when you find one.", "点击挖掘。数字=到最近的未找到宝箱的步数（横+纵）。找到后数字会更新。", "칸을 탭해 파요. 숫자 = 아직 못 찾은 가장 가까운 상자까지의 거리. 상자를 찾으면 숫자가 바뀌어요."],
        start(c){
            const n = [5, 5, 5, 6, 6, 6, 6, 7, 7, 7, 7, 8, 8, 8, 8, 9, 9, 9, 9, 9][c.stage - 1], k = [2, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 5, 6, 6][c.stage - 1];
            const DIGS = [13, 12, 11, 14, 17, 16, 15, 19, 18, 22, 21, 24, 23, 27, 26, 30, 29, 28, 32, 31];
            let digs = DIGS[c.stage - 1] + c.party.length * 2, found = 0; const T = []; while(T.length < k){ const p = [Math.floor(c.rng() * n), Math.floor(c.rng() * n)]; if(!T.some((q) => q.x === p[0] && q.z === p[1])) T.push({x: p[0], z: p[1], f: 0}); }
            const dug = {}; let cur = 0, pop = 0;
            const cam = boardCam(n, n), v = c.view({w: 360, h: 360, sky: ["#2c6ea8", "#8fd0f0"], eye: cam.eye, at: cam.at});
            const upd = () => c.hud("⛏ " + digs, "📦 " + found + "/" + k); upd();
            const dist = (x, z) => Math.min(...T.filter((q) => !q.f).map((q) => Math.abs(q.x - x) + Math.abs(q.z - z)));
            const P = (x, z) => [x - (n - 1) / 2, z - (n - 1) / 2];
            const dig = (x, z) => {
                const key = x + "," + z; if(dug[key] || digs <= 0 || found >= k) return; dug[key] = {x, z}; digs--; pop = 0; cur = key; const p = P(x, z);
                const hit = T.find((q) => q.x === x && q.z === z);
                if(hit){ hit.f = 1; found++; dug[key].chest = 1; c.sfx("mile"); v.burst(p[0], .8, p[1], ["#ffe27a", "#ffffff", "#ffb03a"], 22); }
                else{ c.sfx("tap"); v.burst(p[0], .5, p[1], ["#e9c98a", "#c9a066"], 9, .5); }
                upd(); if(found >= k) c.end(true, digs * 30 + 200); else if(digs <= 0) c.end(false);
            };
            tapOn(c, v, () => { const q = cellAt(c, v, n, n, .4); if(q) dig(q[0], q[1]); });
            c.dbg = () => ({n, k, digs, dug, found: T.filter((q) => q.f).map((q) => [q.x, q.z]), num: (x, z) => dist(x, z), dig});
            c.loop((dt) => {
                pop += dt; v.begin();
                v.box(0, -.3, 0, n + .7, .5, n + .7, "#7a5a32"); v.box(0, -.75, 0, n + 5, .3, n + 5, "#3f86c0");
                for(let z = 0; z < n; z++) for(let x = 0; x < n; x++){
                    const p = P(x, z), d = dug[x + "," + z];
                    if(!d){ v.box(p[0], .15, p[1], .92, .4, .92, (x + z) % 2 ? "#e9c98a" : "#dfba76"); if((x * 7 + z * 3) % 11 === 0) v.ball(p[0] + .2, .38, p[1] - .1, .18, .1, .14, "#b7a58a"); }
                    else{ v.box(p[0], .0, p[1], .92, .1, .92, "#a07a48"); if(d.chest) PBG.d3.M.chest(v, p[0], .05, p[1], .95, true); else if(found < k){ const m = dist(x, z); v.label(p[0], .25, p[1], String(m), {size: n > 7 ? 15 : 19, color: m <= 1 ? "#ff8a5c" : m <= 3 ? "#ffe27a" : "#bfe6ff"}); } }
                }
                PBG.d3.M.tree(v, -n / 2 - 1.2, -.5, -n / 2, 1.1, "#2f9a6a"); PBG.d3.M.tree(v, n / 2 + 1.2, -.5, -n / 2 + .6, .9, "#2f9a6a");
                v.end(dt);
            });
        }});

    // ===== 13. AREリズム：おちてくる ノーツを タイミングよく たたく =====
    G.push({id: "rhythm", max: 20, icon: "🎵", n: ["AREリズム 〜ビートで叩こう〜", "ARE Rhythm: Beat Tap", "ARE节奏 〜跟着节拍点〜", "ARE 리듬 〜비트에 맞춰〜"],
        d: ["流れてくる玉がラインに重なったときにレーンをタップ。", "Tap the lane when a note reaches the line.", "音符到达判定线时点击对应轨道。", "음표가 선에 닿을 때 레인을 탭하세요."],
        how: ["4つのレーン（A S D FキーもOK）。ノルマの数を当てるとクリア。先のステージほど速くて多い。", "Four lanes (A S D F keys work too). Hit enough notes to clear.", "4条轨道（也可用A S D F键）。命中足够多音符即可通关。", "레인 4개 (A S D F 키도 가능). 충분한 음표를 맞추면 클리어."],
        start(c){
            const W = 360, H = 440, N = 28 + c.stage * 4, spd = 5.2 + c.stage * .23, gap = Math.max(.34, .64 - c.stage * .016); let t = 0, hit = 0, miss = 0, combo = 0, best = 0, fb = "", fbt = 0; const flash = [0, 0, 0, 0];
            const v = c.view({w: W, h: H, sky: ["#0b0f2e", "#3a2a6e"], eye: [0, 5.6, 6.6], at: [0, 0, -2.2], fov: 46});
            const notes = []; let tm = 1.8, lane = 0; for(let i = 0; i < N; i++){ lane = (lane + 1 + Math.floor(c.rng() * 3)) % 4; notes.push({t: tm, l: lane, d: 0}); tm += c.rng() < Math.min(.4, c.stage * .02) ? gap * .6 : gap * (c.rng() < .25 ? 1.5 : 1); }
            const need = Math.ceil(N * (.55 + c.stage * .012)), MEL = [523, 587, 659, 784, 880, 784, 659, 587, 659, 784, 1047, 880, 784, 659, 587, 523];
            const tap = (l) => { flash[l] = .18; let n = null; for(const q of notes){ if(!q.d && q.l === l && Math.abs(q.t - t) < .18){ n = q; break; } } if(n){ n.d = 1; hit++; combo++; best = Math.max(best, combo); const perfect = Math.abs(n.t - t) < .075; fb = perfect ? "PERFECT" : "GOOD"; c.tone(MEL[hit % MEL.length], .18); v.burst((l - 1.5) * 1.3, .4, 1.5, perfect ? ["#ffe27a", "#ffffff"] : "#7ad7ff", perfect ? 10 : 5, .7); } else { fb = "MISS"; miss++; combo = 0; } fbt = .5; };
            const key = {a: 0, s: 1, d: 2, f: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3}; const down = {};
            c.press = (k) => { if(k in key && !down[k]){ down[k] = 1; tap(key[k]); } }; c.on(window, "keyup", (e) => { down[e.key] = 0; });
            c.on(v.canvas, "pointerdown", (e) => { const r = v.canvas.getBoundingClientRect(); tap(Math.max(0, Math.min(3, Math.floor((e.clientX - r.left) / r.width * 4)))); });
            c.dbg = () => ({t, notes, tap});
            const col = ["#ff6b9d", "#ffd166", "#06d6a0", "#4cc9f0"];
            c.loop((dt) => {
                t += dt; fbt -= dt; v.begin(); const beat = Math.max(0, 1 - ((t / gap) % 1) * 2);
                for(let i = 0; i < 4; i++){ const x = (i - 1.5) * 1.3; flash[i] -= dt; v.box(x, -.15, -4.5, 1.24, .2, 15, flash[i] > 0 ? "#3f4a8e" : i % 2 ? "#161d48" : "#111740"); v.cyl(x, -.02, 1.5, 1, .08, 1, col[i], {a: .55, e: .5}); v.box(x, -.02, 2.9, 1.1, .12, .9, col[i], {e: flash[i] > 0 ? .9 : .25}); }
                v.box(0, -.03, 1.5, 5.3, .02, .1, "#ffffff", {e: 1});
                for(const n of notes){ if(n.d) continue; const z = 1.5 - (n.t - t) * spd; if(n.t < t - .18){ n.d = 1; miss++; combo = 0; fb = "MISS"; fbt = .4; continue; } if(z < -12) continue; const x = (n.l - 1.5) * 1.3; v.cyl(x, .16, z, 1, .26, .7, col[n.l], {e: .45}); v.ball(x, .34, z, .4, .2, .3, "#ffffff", {e: .7}); }
                for(let i = 0; i < 6; i++){ const z = -i * 2.4 + ((t * spd * .5) % 2.4); [-1, 1].forEach((s) => { const h = 1 + beat * .8 * ((i + (s > 0 ? 1 : 0)) % 2); v.box(s * 3.5, h / 2, z - 1, .3, h, .3, col[(i + (s > 0 ? 2 : 0)) % 4], {e: .7}); }); }
                PBG.d3.M.hero(v, 0, beat * .15, -9, {s: 1.4, walk: true, floor: 0});
                if(fbt > 0){ v.label(0, 1.6, 0, fb + (combo > 4 ? "  " + combo + " COMBO" : ""), {size: 22, color: fb === "MISS" ? "#ff8aa0" : "#ffe27a"}); }
                v.end(dt);
                c.hud("♪ " + hit + "/" + need, "MISS " + miss); if(t > notes[notes.length - 1].t + .7) c.end(hit >= need, hit * 20 + best * 5);
            });
        }});

    // ===== 14. ARE農園：たねを まいて そだてて しゅうかく =====
    G.push({id: "farm", max: 20, icon: "🌱", n: ["ARE農園 〜育てて収穫〜", "ARE Farm: Grow & Harvest", "ARE农场 〜种植收获〜", "ARE 농원 〜키우고 수확〜"],
        d: ["種をまいて、熟したら収穫。時間内にノルマの米を集めよう。", "Plant seeds, harvest when ripe, and hit the target in time.", "播种，成熟后收获，限时达成目标。", "씨를 뿌리고 익으면 수확! 제한 시간 안에 목표를 채우세요."],
        how: ["空いている畑をタップで種まき。実がなったらタップで収穫（放っておくと枯れる）。6ステージからは雑草も出るので、タップで抜こう。", "Tap an empty plot to plant, tap ripe corn to harvest before it withers. From stage 6, pull weeds too.", "点击空地播种，成熟后点击收获（放置会枯萎）。6关起还要拔杂草。", "빈 밭을 탭해 심고, 익으면 탭해 수확(방치하면 시들어요). 6단계부터는 잡초도 뽑아요."],
        start(c){
            const n = 9, P = Array.from({length: n}, () => ({s: 0, t: 0})); let tl = 55 + c.stage * 2, got = 0, weedT = 4; const need = 8 + Math.round(c.stage * 3.2), grow = Math.max(2.4, 4.4 - c.stage * .1), weed = c.stage >= 6 ? Math.max(1.6, 5 - (c.stage - 6) * .25) : 0;
            const cam = boardCam(4.2, 4.2), v = c.view({w: 360, h: 360, sky: ["#4aa0ee", "#d8f2ff"], eye: cam.eye, at: cam.at});
            const P3 = (i) => [(i % 3 - 1) * 1.35, (Math.floor(i / 3) - 1) * 1.35];
            const tap = (i) => { const p = P[i], q = P3(i); if(p.s === 0){ p.s = 1; p.t = 0; c.sfx("tap"); v.burst(q[0], .4, q[1], "#8a6a40", 5, .4); } else if(p.s === 2){ got++; p.s = 0; c.sfx("sel"); v.burst(q[0], 1, q[1], ["#ffd84a", "#9be58a"], 12); v.pop(q[0], 1.2, q[1], "+1", "#ffe27a"); if(got >= need) c.end(true, got * 20 + Math.round(tl) * 3); } else if(p.s === 3 || p.s === 4){ p.s = 0; c.sfx("step"); } };
            tapOn(c, v, () => { const at = v.pick(c.ptr.x, c.ptr.y, .35); if(!at) return; let bi = -1, bd = .9; for(let i = 0; i < n; i++){ const q = P3(i), d = Math.hypot(at[0] - q[0], at[1] - q[1]); if(d < bd){ bd = d; bi = i; } } if(bi >= 0) tap(bi); });
            c.dbg = () => ({P, tap});
            c.loop((dt) => {
                tl -= dt; if(weed){ weedT -= dt; if(weedT <= 0){ weedT = weed; const e = P.filter((p) => p.s === 0); if(e.length) e[Math.floor(c.rng() * e.length)].s = 4; } }
                v.begin(); v.box(0, -.35, 0, 7, .5, 7, "#62b45a"); v.box(0, -.07, 0, 4.4, .08, 4.4, "#8a6a40");
                for(let i = -3; i <= 3; i++){ v.box(i, .3, -2.9, .16, .6, .16, "#d9b985"); } v.box(0, .45, -2.9, 6.4, .12, .08, "#d9b985");
                for(let i = 0; i < n; i++){
                    const p = P[i], q = P3(i); if(p.s === 1 || p.s === 2){ p.t += dt; if(p.s === 1 && p.t >= grow){ p.s = 2; p.t = 0; c.sfx("nav"); } else if(p.s === 2 && p.t >= grow * 1.5){ p.s = 3; } }
                    v.box(q[0], .05, q[1], 1.2, .18, 1.2, "#6b4a2a");
                    if(p.s === 0) v.box(q[0], .16, q[1], .8, .06, .8, "#5a3d22");
                    else if(p.s === 1){ const k = .25 + p.t / grow * .75; v.cyl(q[0], .15 + k * .35, q[1], .1, k * .7, .1, "#4fb65a"); [-1, 1].forEach((s) => v.ball(q[0] + s * .2 * k, .2 + k * .65, q[1], .42 * k, .14 * k, .22 * k, "#6fd05a", {rz: s * .5})); }
                    else if(p.s === 2){ const sw = Math.sin(v.time * 3 + i) * .06; v.cyl(q[0], .65, q[1], .13, 1, .13, "#4fb65a"); [-1, 1].forEach((s) => v.ball(q[0] + s * .28, .6, q[1], .6, .14, .24, "#57b84a", {rz: s * .7})); v.ball(q[0] + sw, 1.2, q[1], .38, .7, .38, "#ffd23a", {e: .25}); v.ball(q[0] + sw, 1.58, q[1], .16, .2, .16, "#fff2a0"); if(p.t > grow) v.label(q[0], 2, q[1], "！", {size: 18, color: "#ffb03a"}); }
                    else if(p.s === 3){ v.cyl(q[0], .35, q[1], .1, .6, .1, "#8a7a4a", {rz: .5}); v.ball(q[0] - .3, .55, q[1], .34, .24, .3, "#7a6a4a"); }
                    else for(let k = 0; k < 5; k++) v.cone(q[0] + Math.cos(k * 1.26) * .25, .42, q[1] + Math.sin(k * 1.26) * .25, .2, .55, .2, "#2f7a3a", {rz: Math.cos(k * 1.26) * .5, rx: -Math.sin(k * 1.26) * .5});
                }
                PBG.d3.M.hero(v, -2.8, -.1, 1.4, {ry: 1.1, color: "#57a0ff", hat: "#d9a441"}); PBG.d3.M.tree(v, 2.9, -.1, -2, 1.1); PBG.d3.M.house(v, -2.6, -.1, -2, .8);
                v.end(dt);
                c.hud("⏱ " + Math.max(0, Math.ceil(tl)), "🌽 " + got + "/" + need); if(tl <= 0) c.end(false);
            });
        }});

    // ===== 15. AREリバーシ：6×6 の ミニ リバーシ（あいては COM）=====
    G.push({id: "reversi", max: 20, icon: "⚫", n: ["AREリバーシ 〜はさんでひっくり返せ〜", "ARE Reversi", "ARE黑白棋 〜夹住翻转〜", "ARE 리버시 〜끼워서 뒤집기〜"],
        d: ["6×6のミニリバーシ。COMより多くとれば勝ち。", "6×6 mini Reversi. Win by having more discs than the COM.", "6×6迷你黑白棋，棋子多过电脑即获胜。", "6×6 미니 리버시. COM보다 많이 가지면 승리."],
        how: ["光っているマスにおいて相手をはさむ。あなたは黒（先）。ステージが進むとCOMが先を読む。", "Place on a highlighted cell to flank the foe. You are black (first). The COM reads further ahead at higher stages.", "在高亮格落子夹住对手。你执黑（先手）。关卡越高电脑看得越远。", "강조된 칸에 놓아 상대를 끼우세요. 당신은 흑(선공). 단계가 오를수록 COM이 더 멀리 읽어요."],
        start(c){
            const N = 6, B = Array.from({length: N}, () => Array(N).fill(0)); B[2][2] = 2; B[2][3] = 1; B[3][2] = 1; B[3][3] = 2; let turn = 1, over = false; const D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
            const flips = (b, x, y, p) => { if(b[y][x]) return []; const out = []; for(const [dx, dy] of D){ const line = []; let nx = x + dx, ny = y + dy; while(nx >= 0 && ny >= 0 && nx < N && ny < N && b[ny][nx] === 3 - p){ line.push([nx, ny]); nx += dx; ny += dy; } if(line.length && nx >= 0 && ny >= 0 && nx < N && ny < N && b[ny][nx] === p) out.push(...line); } return out; };
            const moves = (b, p) => { const m = []; for(let y = 0; y < N; y++) for(let x = 0; x < N; x++){ const f = flips(b, x, y, p); if(f.length) m.push({x, y, f}); } return m; };
            const cnt = (b, p) => b.flat().filter((v) => v === p).length;
            const POS = [[20, -8, 6, 6, -8, 20], [-8, -10, -1, -1, -10, -8], [6, -1, 2, 2, -1, 6], [6, -1, 2, 2, -1, 6], [-8, -10, -1, -1, -10, -8], [20, -8, 6, 6, -8, 20]];
            const after = (b, m, p) => { const q = b.map((r) => r.slice()); q[m.y][m.x] = p; m.f.forEach(([x, y]) => q[y][x] = p); return q; };
            const evalB = (b) => { let s = 0; for(let y = 0; y < N; y++) for(let x = 0; x < N; x++) if(b[y][x]) s += (b[y][x] === 2 ? 1 : -1) * (POS[y][x] + 1); return s + (moves(b, 2).length - moves(b, 1).length) * 3; };
            const search = (b, p, depth, al, be) => {
                const ms = moves(b, p); if(depth <= 0) return evalB(b);
                if(!ms.length){ if(!moves(b, 3 - p).length) return (cnt(b, 2) - cnt(b, 1)) * 100; return search(b, 3 - p, depth - 1, al, be); }
                if(p === 2){ let v = -1e9; for(const m of ms){ v = Math.max(v, search(after(b, m, 2), 1, depth - 1, al, be)); al = Math.max(al, v); if(al >= be) break; } return v; }
                let v = 1e9; for(const m of ms){ v = Math.min(v, search(after(b, m, 1), 2, depth - 1, al, be)); be = Math.min(be, v); if(al >= be) break; } return v;
            };
            const S = c.stage, noise = S <= 3 ? .65 : S <= 6 ? .42 : S <= 10 ? .28 : S <= 15 ? .18 : .1, depth = S <= 6 ? 0 : S <= 12 ? 1 : S <= 17 ? 2 : 3;
            const comPick = (ms) => { if(c.rng() < noise) return ms[Math.floor(c.rng() * ms.length)]; let pick = ms[0], bs = -1e9; for(const m of ms){ const s = (depth === 0 ? m.f.length + (S > 3 ? POS[m.y][m.x] * .4 : 0) : search(after(B, m, 2), 1, depth - 1, -1e9, 1e9)) + c.rng() * .5; if(s > bs){ bs = s; pick = m; } } return pick; };
            const v = c.view({w: 360, h: 360, sky: ["#123a2a", "#2f7a55"], eye: [0, 7.4, 4.9], at: [0, 0, .25]});
            const disc = Array.from({length: N * N}, () => ({a: 0, c: 0, drop: 0}));
            const sync = () => { for(let y = 0; y < N; y++) for(let x = 0; x < N; x++){ const d = disc[y * N + x], q = B[y][x]; if(q && !d.c){ d.c = q; d.a = q === 1 ? 0 : Math.PI; d.drop = 1; } else if(q) d.c = q; } };
            sync(); disc.forEach((d) => d.drop = 0);
            const hud = () => c.hud(turn === 1 ? c.T(["あなたの番", "Your turn", "你的回合", "당신 차례"]) : "COM…", "⚫ " + cnt(B, 1) + " − " + cnt(B, 2) + " ⚪");
            const apply = (m, p) => { B[m.y][m.x] = p; m.f.forEach(([x, y]) => B[y][x] = p); sync(); c.sfx(p === 1 ? "sel" : "nav"); if(m.f.length >= 3) v.burst(m.x - 2.5, .5, m.y - 2.5, p === 1 ? ["#ffe27a", "#ffffff"] : "#8fb0ff", 8, .5); };
            const fin = () => { over = true; const a = cnt(B, 1), b = cnt(B, 2); c.wait(() => c.end(a > b, a * 10 - b * 5 + 100), 900); };
            const com = () => {
                if(over) return; const ms = moves(B, 2); if(!ms.length){ if(!moves(B, 1).length) return fin(); turn = 1; return hud(); }
                apply(comPick(ms), 2); turn = 1; if(!moves(B, 1).length){ if(!moves(B, 2).length){ hud(); return fin(); } turn = 2; hud(); c.wait(com, 700); return; } hud();
            };
            const play = (x, y) => { if(over || turn !== 1) return; const f = flips(B, x, y, 1); if(!f.length) return; apply({x, y, f}, 1); turn = 2; hud(); if(!moves(B, 2).length && !moves(B, 1).length) return fin(); c.wait(com, 650); };
            tapOn(c, v, () => { const q = cellAt(c, v, N, N, .1); if(q) play(q[0], q[1]); });
            c.dbg = () => ({B, turn, over, moves: () => moves(B, 1), play, after, moveList: moves, evalB, cnt});
            hud();
            c.loop((dt) => {
                v.begin(); v.box(0, -.35, 0, 6.8, .5, 6.8, "#6b4a2a"); v.box(0, -.06, 0, 6.1, .1, 6.1, "#0a5a34");
                const mv = turn === 1 && !over ? moves(B, 1) : [];
                for(let y = 0; y < N; y++) for(let x = 0; x < N; x++){
                    const X = x - 2.5, Z = y - 2.5; v.box(X, -.01, Z, .94, .04, .94, (x + y) % 2 ? "#16934f" : "#128444");
                    if(mv.some((q) => q.x === x && q.y === y)) v.cyl(X, .04, Z, .34 + Math.sin(v.time * 6) * .06, .03, .34 + Math.sin(v.time * 6) * .06, "#ffe27a", {e: .9, a: .85});
                    const d = disc[y * N + x]; if(!d.c) continue; const target = d.c === 1 ? 0 : Math.PI; d.a += (target - d.a) * Math.min(1, dt * 9); d.drop = Math.max(0, d.drop - dt * 5);
                    const lift = Math.abs(Math.sin(d.a)) * .7 + d.drop * 1.5, cs = Math.cos(d.a), sn = Math.sin(d.a);
                    v.cyl(X - sn * .06, .17 + lift + cs * .06, Z, .78, .12, .78, "#171a26", {rz: d.a}); v.cyl(X + sn * .06, .17 + lift - cs * .06, Z, .78, .12, .78, "#f4f6ff", {rz: d.a});
                }
                PBG.d3.M.hero(v, -1.8, -.2, -3.9, {color: "#333a55", s: 1}); PBG.d3.M.hero(v, 1.8, -.2, -3.9, {color: "#f0f0ff", hat: "#e0605a", s: 1});
                v.end(dt);
            });
        }});
})();
