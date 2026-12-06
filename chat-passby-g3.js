"use strict";
// ===== すれ違いタウン ミニゲーム 11〜15：AREクッキング／ARE宝探し／AREリズム／ARE農園／AREリバーシ =====
(function(){
    const PBG = window.PBG = window.PBG || {games: []}, G = PBG.games;
    const el = (tag, css, html) => { const e = document.createElement(tag); if(css) e.style.cssText = css; if(html !== undefined) e.innerHTML = html; return e; };
    const btn = (label, fn, css) => { const b = el("button", css || ""); b.type = "button"; b.innerHTML = label; b.addEventListener("click", fn); return b; };

    // ===== 11. AREクッキング：ちゅうもん（チケット）どおりに ざいりょうを のせる =====
    G.push({id: "cooking", icon: "🍔", n: ["AREクッキング 〜ごちそう ちゅうもん〜", "ARE Cooking: Order Rush", "ARE料理 〜点单大作战〜", "ARE 쿠킹 〜주문 러시〜"],
        d: ["チケットの じゅんばんに ざいりょうを かさねて、じかんないに ちゅうもんを こなそう。", "Stack ingredients in ticket order and finish the orders in time.", "按单子顺序叠放食材，限时完成订单。", "주문서 순서대로 재료를 쌓아 제한 시간 안에 주문을 처리하세요."],
        how: ["チケットの じゅんに ざいりょうボタンを タップ。 まちがえると その ちゅうもんは やりなおし。", "Tap ingredients in ticket order. A mistake restarts that order.", "按单子顺序点食材。点错则该订单重来。", "주문서 순서대로 재료 버튼을 탭. 틀리면 그 주문은 처음부터."],
        start(c){
            const I = ["🍞", "🥬", "🍅", "🧀", "🥩", "🥚", "🥕", "🥒"], kinds = Math.min(I.length, 3 + Math.ceil(c.stage / 2)), len = 3 + Math.floor(c.stage / 2), need = 3 + Math.floor(c.stage / 3); let tl = 40 + c.stage * 4 + c.party.length * 5, done = 0, tk = [], at = 0;
            const msg = el("div", "font-size:2em;text-align:center;letter-spacing:4px;min-height:2.6em"); msg.className = "pbg-msg"; const row = el("div", ""); row.className = "pbg-row"; c.host.append(msg, row);
            const newT = () => { tk = Array.from({length: len}, () => Math.floor(c.rng() * kinds)); at = 0; paint(); };
            const paint = () => { msg.innerHTML = tk.map((k, i) => "<span style='opacity:" + (i < at ? .25 : 1) + "'>" + I[k] + "</span>").join(" "); c.hud("⏱ " + Math.ceil(tl), "🍽 " + done + "/" + need); };
            I.slice(0, kinds).forEach((e, k) => row.appendChild(btn("<span style='font-size:1.8em'>" + e + "</span>", () => { if(k === tk[at]){ at++; if(at >= tk.length){ done++; if(done >= need) return c.end(true, Math.round(tl) * 10 + done * 100); newT(); } else paint(); } else { at = 0; paint(); } })));
            c.timer(() => { tl--; paint(); if(tl <= 0) c.end(false); }, 1000); newT();
        }});

    // ===== 12. ARE宝探し：ほった マスの すうじ＝いちばん ちかい たからまでの きょり =====
    G.push({id: "treasure", icon: "🗺️", n: ["ARE宝探し 〜ほって ほって〜", "ARE Treasure Hunt", "ARE寻宝 〜挖呀挖〜", "ARE 보물찾기 〜파고 또 파고〜"],
        d: ["すうじを ヒントに たからばこを ほりだそう。 ほれる かずに かぎりが ある。", "Use the distance numbers to dig up all treasure chests with limited digs.", "利用距离数字挖出所有宝箱，挖掘次数有限。", "거리 숫자를 힌트로 보물 상자를 모두 파내세요. 횟수 제한이 있어요."],
        how: ["マスを タップで ほる。 すうじ＝いちばん ちかい たからまでの ますめ（たて＋よこ）。", "Tap to dig. A number = steps (rows+cols) to the nearest chest.", "点击挖掘。数字=到最近宝箱的格数（横+纵）。", "칸을 탭해 파요. 숫자 = 가장 가까운 상자까지의 칸 수(가로+세로)."],
        start(c){
            const n = 5 + Math.floor(c.stage / 3), k = 2 + Math.floor(c.stage / 3), T = []; while(T.length < k){ const p = [Math.floor(c.rng() * n), Math.floor(c.rng() * n)]; if(!T.some((q) => q[0] === p[0] && q[1] === p[1])) T.push(p); }
            let digs = n * 2 + 2 + c.party.length * 2 - Math.floor(c.stage / 2), found = 0; const cell = Math.min(52, Math.floor(340 / n)); const grid = el("div", "display:grid;grid-template-columns:repeat(" + n + "," + cell + "px);gap:3px;justify-content:center;margin:8px auto"); c.host.appendChild(grid);
            const upd = () => c.hud("⛏ " + digs, "📦 " + found + "/" + k); upd();
            for(let y = 0; y < n; y++) for(let x = 0; x < n; x++){ const b = btn("", () => { if(b.dataset.o) return; b.dataset.o = "1"; digs--; const hit = T.find((q) => q[0] === x && q[1] === y); if(hit){ found++; b.textContent = "📦"; b.style.background = "#ffd166"; } else { const d = Math.min(...T.filter((q) => !q.f).map((q) => Math.abs(q[0] - x) + Math.abs(q[1] - y))); b.textContent = d; b.style.background = "rgba(255,255,255,.18)"; } upd(); if(found >= k) c.end(true, digs * 30 + 200); else if(digs <= 0) c.end(false); }, "height:" + cell + "px;border-radius:6px;font:inherit;font-weight:800;padding:0;background:#2a3b66"); grid.appendChild(b); }
        }});

    // ===== 13. AREリズム：おちてくる ノーツを タイミングよく たたく =====
    G.push({id: "rhythm", icon: "🎵", n: ["AREリズム 〜ビートで たたこう〜", "ARE Rhythm: Beat Tap", "ARE节奏 〜跟着节拍点〜", "ARE 리듬 〜비트에 맞춰〜"],
        d: ["おちてくる 玉が ラインに かさなった ときに レーンを タップ。", "Tap the lane when a note reaches the line.", "音符到达判定线时点击对应轨道。", "음표가 선에 닿을 때 레인을 탭하세요."],
        how: ["4つの レーン（A S D F キーも OK）。 ノーツの 6わり いじょうで クリア（ステージが すすむと きびしく）。", "Four lanes (A S D F keys work too). Hit enough notes to clear.", "4条轨道（也可用A S D F键）。命中足够多音符即可通关。", "레인 4개 (A S D F 키도 가능). 충분한 음표를 맞추면 클리어."],
        start(c){
            const W = 360, H = 460, cv = c.canvas(W, H), g = cv.getContext("2d"), N = 24 + c.stage * 4, spd = 170 + c.stage * 20, gap = Math.max(.28, .62 - c.stage * .03), LY = H - 70; let t = 0, notes = [], hit = 0, miss = 0, fb = "", fbt = 0; for(let i = 0; i < N; i++) notes.push({t: 1.6 + i * gap + (c.rng() < .3 ? gap / 2 : 0), l: Math.floor(c.rng() * 4), d: 0});
            const key = {a: 0, s: 1, d: 2, f: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3}; const tap = (l) => { const n = notes.filter((q) => !q.d && q.l === l).sort((p, q) => p.t - q.t)[0]; if(n && Math.abs(n.t - t) < .17){ n.d = 1; hit++; fb = Math.abs(n.t - t) < .07 ? "PERFECT" : "GOOD"; } else { fb = "MISS"; miss++; } fbt = .5; };
            c.press = (k) => { if(k in key) tap(key[k]); }; c.on(cv, "pointerdown", () => { tap(Math.max(0, Math.min(3, Math.floor(c.ptr.x / (W / 4))))); });
            const need = Math.ceil(N * (.5 + c.stage * .02));
            c.loop((dt) => {
                t += dt; g.fillStyle = "#0d1230"; g.fillRect(0, 0, W, H); for(let i = 0; i < 4; i++){ g.fillStyle = i % 2 ? "#151c44" : "#101638"; g.fillRect(i * W / 4, 0, W / 4, H); } g.fillStyle = "#fff"; g.fillRect(0, LY, W, 3);
                for(const n of notes){ if(n.d) continue; const y = LY - (n.t - t) * spd; if(y > H + 20 || n.t < t - .2){ if(!n.m && n.t < t - .17){ n.m = 1; n.d = 1; miss++; } continue; } g.fillStyle = ["#ff6b9d", "#ffd166", "#06d6a0", "#4cc9f0"][n.l]; g.beginPath(); g.arc(n.l * W / 4 + W / 8, y, 20, 0, 7); g.fill(); }
                if(fbt > 0){ fbt -= dt; g.fillStyle = "#fff"; g.font = "bold 22px sans-serif"; g.textAlign = "center"; g.fillText(fb, W / 2, LY - 60); }
                c.hud("♪ " + hit + "/" + need, "MISS " + miss); if(t > notes[notes.length - 1].t + .6) c.end(hit >= need, hit * 20);
            });
        }});

    // ===== 14. ARE農園：たねを まいて そだてて しゅうかく =====
    G.push({id: "farm", icon: "🌱", n: ["ARE農園 〜そだてて しゅうかく〜", "ARE Farm: Grow & Harvest", "ARE农场 〜种植收获〜", "ARE 농원 〜키우고 수확〜"],
        d: ["たねを まいて、じゅくしたら しゅうかく。 じかんないに ノルマの こめを あつめよう。", "Plant seeds, harvest when ripe, and hit the target in time.", "播种，成熟后收获，限时达成目标。", "씨를 뿌리고 익으면 수확! 제한 시간 안에 목표를 채우세요."],
        how: ["あいている はたけを タップで たねまき。 🌽に なったら すぐ タップで しゅうかく（ほうっておくと かれる）。", "Tap an empty plot to plant. Tap when it turns 🌽 to harvest (it withers if left).", "点击空地播种，变成🌽时点击收获（放置会枯萎）。", "빈 밭을 탭해 씨앗을 심고, 🌽이 되면 탭해서 수확(방치하면 시들어요)."],
        start(c){
            const n = 9, P = Array.from({length: n}, () => ({s: 0, t: 0})); let tl = 60 + c.stage * 2, got = 0, need = 8 + c.stage * 3; const grow = Math.max(2.2, 5 - c.stage * .25), grid = el("div", "display:grid;grid-template-columns:repeat(3,92px);gap:6px;justify-content:center;margin:8px auto"); c.host.appendChild(grid); const B = [];
            P.forEach((p, i) => { const b = btn("", () => { if(p.s === 0){ p.s = 1; p.t = 0; } else if(p.s === 2){ got++; p.s = 0; if(got >= need) c.end(true, got * 20 + Math.round(tl) * 3); } else if(p.s === 3){ p.s = 0; } }, "height:92px;font-size:2.4em;border-radius:12px;background:#4a3a24"); B.push(b); grid.appendChild(b); });
            c.timer(() => { tl--; P.forEach((p) => { if(p.s === 1 || p.s === 2) p.t++; }); }, 1000);
            c.loop((dt) => { P.forEach((p, i) => { if(p.s === 1 || p.s === 2) p.t += dt; if(p.s === 1 && p.t >= grow){ p.s = 2; p.t = 0; } if(p.s === 2 && p.t >= grow * 1.3){ p.s = 3; } B[i].textContent = ["🟫", "🌱", "🌽", "🥀"][p.s]; });
                c.hud("⏱ " + Math.ceil(tl), "🌽 " + got + "/" + need); if(tl <= 0) c.end(false); });
        }});

    // ===== 15. AREリバーシ：6×6 の ミニ リバーシ（あいては COM）=====
    G.push({id: "reversi", icon: "⚫", n: ["AREリバーシ 〜はさんで ひっくりかえせ〜", "ARE Reversi", "ARE黑白棋 〜夹住翻转〜", "ARE 리버시 〜끼워서 뒤집기〜"],
        d: ["6×6の ミニ リバーシ。 COMより おおく とれば かち。", "6×6 mini Reversi. Win by having more discs than the COM.", "6×6迷你黑白棋，棋子多过电脑即获胜。", "6×6 미니 리버시. COM보다 많이 가지면 승리."],
        how: ["ひかっている マスに おいて あいてを はさむ。 あなたは ⚫（さき）。 ステージが すすむと COMが つよい。", "Place on a highlighted cell to flank the foe. You are ⚫ (first). Higher stages are tougher.", "在高亮格落子夹住对手。你是⚫（先手）。关卡越高电脑越强。", "강조된 칸에 놓아 상대를 끼우세요. 당신은 ⚫(선공). 단계가 오를수록 COM이 강해져요."],
        start(c){
            const N = 6, B = Array.from({length: N}, () => Array(N).fill(0)); B[2][2] = 2; B[2][3] = 1; B[3][2] = 1; B[3][3] = 2; let turn = 1, over = false; const D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
            const flips = (b, x, y, p) => { if(b[y][x]) return []; const out = []; for(const [dx, dy] of D){ const line = []; let nx = x + dx, ny = y + dy; while(nx >= 0 && ny >= 0 && nx < N && ny < N && b[ny][nx] === 3 - p){ line.push([nx, ny]); nx += dx; ny += dy; } if(line.length && nx >= 0 && ny >= 0 && nx < N && ny < N && b[ny][nx] === p) out.push(...line); } return out; };
            const moves = (b, p) => { const m = []; for(let y = 0; y < N; y++) for(let x = 0; x < N; x++){ const f = flips(b, x, y, p); if(f.length) m.push({x, y, f}); } return m; };
            const cnt = (b, p) => b.flat().filter((v) => v === p).length;
            const grid = el("div", "display:grid;grid-template-columns:repeat(" + N + ",50px);gap:2px;justify-content:center;margin:8px auto;background:#0b5;padding:4px;border-radius:8px"); c.host.appendChild(grid); const cells = [];
            const paint = () => { const mv = turn === 1 ? moves(B, 1) : []; cells.forEach((b, i) => { const x = i % N, y = (i / N) | 0, v = B[y][x]; b.textContent = v === 1 ? "⚫" : v === 2 ? "⚪" : (mv.some((q) => q.x === x && q.y === y) ? "·" : ""); b.style.background = "#0a8a4a"; }); c.hud(turn === 1 ? c.T(["あなたの ばん", "Your turn", "你的回合", "당신 차례"]) : "COM…", "⚫ " + cnt(B, 1) + " − " + cnt(B, 2) + " ⚪"); };
            const apply = (m, p) => { B[m.y][m.x] = p; m.f.forEach(([x, y]) => B[y][x] = p); };
            const fin = () => { over = true; const a = cnt(B, 1), b = cnt(B, 2); c.wait(() => c.end(a > b, a * 10 - b * 5 + 100), 600); };
            const com = () => {
                if(over) return; const ms = moves(B, 2); if(!ms.length){ if(!moves(B, 1).length) return fin(); turn = 1; return paint(); }
                const S = c.stage, W = (m) => { let s = m.f.length; const corner = (m.x === 0 || m.x === N - 1) && (m.y === 0 || m.y === N - 1); const edge = m.x === 0 || m.y === 0 || m.x === N - 1 || m.y === N - 1; if(S >= 4){ if(corner) s += 8; else if(edge) s += 2; } if(S >= 8){ const bb = B.map((r) => r.slice()); apply(m, 2); const mine = cnt(bb, 2); s -= moves(B, 1).length * 1.5; for(let y = 0; y < N; y++) for(let x = 0; x < N; x++) B[y][x] = bb[y][x]; } return s; };
                let pick; if(S <= 2 && c.rng() < .6) pick = ms[Math.floor(c.rng() * ms.length)]; else{ let bs = -1e9; for(const m of ms){ const s = W(m) + c.rng() * .5; if(s > bs){ bs = s; pick = m; } } }
                apply(pick, 2); turn = 1; if(!moves(B, 1).length){ if(!moves(B, 2).length) { paint(); return fin(); } turn = 2; paint(); c.wait(com, 600); return; } paint();
            };
            for(let y = 0; y < N; y++) for(let x = 0; x < N; x++){ const b = btn("", () => { if(over || turn !== 1) return; const f = flips(B, x, y, 1); if(!f.length) return; apply({x, y, f}, 1); turn = 2; paint(); if(!moves(B, 2).length && !moves(B, 1).length) return fin(); c.wait(com, 500); }, "height:50px;font-size:1.5em;padding:0;border-radius:4px"); cells.push(b); grid.appendChild(b); }
            paint();
        }});
})();
