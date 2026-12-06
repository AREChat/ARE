"use strict";
// ===== すれ違いタウン ミニゲーム 16〜20：AREスライド／AREもぐら／AREブロック／ARE配達／AREことば =====
(function(){
    const PBG = window.PBG = window.PBG || {games: []}, G = PBG.games;
    const el = (tag, css, html) => { const e = document.createElement(tag); if(css) e.style.cssText = css; if(html !== undefined) e.innerHTML = html; return e; };
    const btn = (label, fn, css) => { const b = el("button", css || ""); b.type = "button"; b.innerHTML = label; b.addEventListener("click", fn); return b; };

    // ===== 16. AREスライド：スライドパズル =====
    G.push({id: "slide", icon: "🧩", n: ["AREスライド 〜ならべかえ〜", "ARE Slide Puzzle", "ARE滑块 〜排列数字〜", "ARE 슬라이드 〜숫자 맞추기〜"],
        d: ["すうじを 1から じゅんばんに ならべよう。 てかず（うごかした かいすう）に 気をつけて。", "Slide tiles into order 1, 2, 3… within the move limit.", "把数字按1、2、3…顺序排好，注意步数限制。", "숫자를 1부터 순서대로 맞추세요. 이동 횟수 제한이 있어요."],
        how: ["あきマスの となりの タイルを タップで スライド。 うごかせる かいすうに かぎりが ある。", "Tap a tile next to the gap to slide it. Moves are limited.", "点击空格旁的方块滑动，步数有限。", "빈칸 옆 타일을 탭해 밀어요. 이동 횟수에 제한이 있어요."],
        start(c){
            const N = c.stage <= 3 ? 3 : c.stage <= 7 ? 3 : 4, shuffles = 8 + c.stage * 6; const B = []; for(let i = 1; i < N * N; i++) B.push(i); B.push(0);
            let gap = N * N - 1, last = -1; for(let s = 0; s < shuffles; s++){ const gx = gap % N, gy = (gap / N) | 0, nb = []; if(gx > 0) nb.push(gap - 1); if(gx < N - 1) nb.push(gap + 1); if(gy > 0) nb.push(gap - N); if(gy < N - 1) nb.push(gap + N); const f = nb.filter((q) => q !== last), q = f[Math.floor(c.rng() * f.length)]; B[gap] = B[q]; B[q] = 0; last = gap; gap = q; }
            let moves = shuffles * 2 + 12, solved = () => B.every((v, i) => i === N * N - 1 ? v === 0 : v === i + 1);
            if(solved()){ const q = gap - 1 >= 0 && gap % N ? gap - 1 : gap + 1; B[gap] = B[q]; B[q] = 0; gap = q; }
            const cell = N === 3 ? 90 : 72, grid = el("div", "display:grid;grid-template-columns:repeat(" + N + "," + cell + "px);gap:4px;justify-content:center;margin:8px auto"); c.host.appendChild(grid); const cells = [];
            const paint = () => { cells.forEach((b, i) => { b.textContent = B[i] || ""; b.style.visibility = B[i] ? "visible" : "hidden"; }); c.hud("👣 " + moves, "🧩 " + N + "×" + N); };
            for(let i = 0; i < N * N; i++){ const b = btn("", () => { const gx = gap % N, gy = (gap / N) | 0, x = i % N, y = (i / N) | 0; if(Math.abs(gx - x) + Math.abs(gy - y) !== 1) return; B[gap] = B[i]; B[i] = 0; gap = i; moves--; paint(); if(solved()) c.end(true, moves * 10 + 100); else if(moves <= 0) c.end(false); }, "height:" + cell + "px;font-size:2em;font-weight:800;border-radius:12px;padding:0;background:#3a5a9a"); cells.push(b); grid.appendChild(b); }
            paint();
        }});

    // ===== 17. AREもぐら：でてくる ぬいぐるみを たたく =====
    G.push({id: "mole", icon: "🐹", n: ["AREもぐら 〜ぽこぽこ たたき〜", "ARE Whack-a-Hamster", "ARE打地鼠 〜啪啪啪〜", "ARE 두더지 〜콩콩 잡기〜"],
        d: ["でてきた ハムスターを タップ。 ばくだん💣は さわっちゃ ダメ！", "Tap the hamsters as they pop up. Never touch the bombs 💣!", "点击冒出来的仓鼠。不要碰炸弹💣！", "튀어나온 햄스터를 탭! 폭탄💣은 건드리면 안 돼요."],
        how: ["30びょう いないに ノルマを たたく。 💣を たたくと げんてん。", "Hit the quota within 30s. Hitting 💣 costs points.", "30秒内达成目标数量。打到💣会扣分。", "30초 안에 목표 수를 채우세요. 💣을 치면 감점."],
        start(c){
            const need = 10 + c.stage * 2, up = Math.max(.55, 1.2 - c.stage * .07); let tl = 30, got = 0, bad = 0; const H = Array.from({length: 9}, () => ({s: 0, t: 0, b: 0}));
            const grid = el("div", "display:grid;grid-template-columns:repeat(3,92px);gap:8px;justify-content:center;margin:8px auto"); c.host.appendChild(grid); const B = [];
            H.forEach((h, i) => { const b = btn("", () => { if(!h.s) return; if(h.b){ bad++; got = Math.max(0, got - 2); } else got++; h.s = 0; if(got >= need) c.end(true, got * 20 + Math.round(tl) * 5 - bad * 20); }, "height:92px;font-size:2.4em;border-radius:50%;background:#5a4630;padding:0"); B.push(b); grid.appendChild(b); });
            c.timer(() => { tl--; if(tl <= 0) c.end(false); }, 1000);
            c.loop((dt) => { H.forEach((h, i) => { if(h.s){ h.t -= dt; if(h.t <= 0) h.s = 0; } B[i].textContent = h.s ? (h.b ? "💣" : "🐹") : "🕳️"; }); const act = H.filter((h) => h.s).length; if(act < 1 + Math.floor(c.stage / 4) && c.rng() < dt * 3){ const e = H.filter((h) => !h.s); if(e.length){ const h = e[Math.floor(c.rng() * e.length)]; h.s = 1; h.t = up; h.b = c.rng() < Math.min(.3, .06 + c.stage * .025) ? 1 : 0; } } c.hud("⏱ " + tl, "🐹 " + got + "/" + need); });
        }});

    // ===== 18. AREブロック：ブロックくずし =====
    G.push({id: "breakout", icon: "🧱", n: ["AREブロック 〜ぜんぶ くずせ〜", "ARE Block Smash", "ARE打砖块 〜全部击碎〜", "ARE 블록 〜모두 부숴라〜"],
        d: ["ボールを うちかえして、ブロックを ぜんぶ くずそう。", "Bounce the ball and smash every block.", "反弹小球，击碎所有砖块。", "공을 튕겨 모든 블록을 부수세요."],
        how: ["ゆびを よこに うごかす（◀▶ボタン／←→キーも OK）。 ボールを おとすと ライフが へる（3つ）。", "Slide your finger sideways (◀▶ or arrow keys). Missing the ball costs a life (3).", "左右滑动手指（也可用◀▶或方向键）。漏球扣一条命（共3条）。", "손가락을 좌우로 (◀▶ 또는 방향키). 공을 놓치면 생명 감소(3개)."],
        start(c){
            c.pad(); const W = 360, H = 460, cv = c.canvas(W, H), g = cv.getContext("2d"), rows = Math.min(7, 3 + Math.ceil(c.stage / 2)), cols = 8, bw = W / cols, bh = 22; let px = W / 2, pw = Math.max(54, 96 - c.stage * 4), lives = 3, sp = 230 + c.stage * 14, ball = {x: W / 2, y: H - 60, vx: 0, vy: 0, on: 1};
            const blocks = []; for(let r = 0; r < rows; r++) for(let k = 0; k < cols; k++) if(c.rng() > .06 * c.stage / 2) blocks.push({x: k * bw, y: 50 + r * (bh + 3), r, a: 1});
            if(!blocks.length) blocks.push({x: 0, y: 50, r: 0, a: 1});
            const launch = () => { if(ball.on){ ball.on = 0; const a = -Math.PI / 2 + (c.rng() - .5) * .8; ball.vx = Math.cos(a) * sp; ball.vy = Math.sin(a) * sp; } };
            c.on(cv, "pointerdown", launch); c.press = (k) => { if(k === " " || k === "ArrowUp") launch(); };
            c.loop((dt) => {
                if(c.ptr.down) px += (c.ptr.x - px) * Math.min(1, dt * 14); if(c.keys.ArrowLeft) px -= 340 * dt; if(c.keys.ArrowRight) px += 340 * dt; px = Math.max(pw / 2, Math.min(W - pw / 2, px));
                if(c.keys.ArrowLeft || c.keys.ArrowRight) launch();
                if(ball.on){ ball.x = px; ball.y = H - 60; } else {
                    ball.x += ball.vx * dt; ball.y += ball.vy * dt; if(ball.x < 6){ ball.x = 6; ball.vx = Math.abs(ball.vx); } if(ball.x > W - 6){ ball.x = W - 6; ball.vx = -Math.abs(ball.vx); } if(ball.y < 6){ ball.y = 6; ball.vy = Math.abs(ball.vy); }
                    if(ball.vy > 0 && ball.y > H - 48 && ball.y < H - 34 && Math.abs(ball.x - px) < pw / 2 + 6){ const o = (ball.x - px) / (pw / 2); const a = -Math.PI / 2 + o * 1.0; const s2 = Math.hypot(ball.vx, ball.vy); ball.vx = Math.cos(a) * s2; ball.vy = Math.sin(a) * s2; ball.y = H - 49; }
                    for(const b of blocks){ if(!b.a) continue; if(ball.x > b.x - 5 && ball.x < b.x + bw + 5 && ball.y > b.y - 5 && ball.y < b.y + bh + 5){ b.a = 0; const dx = Math.min(Math.abs(ball.x - b.x), Math.abs(ball.x - b.x - bw)), dy = Math.min(Math.abs(ball.y - b.y), Math.abs(ball.y - b.y - bh)); if(dx < dy) ball.vx = -ball.vx; else ball.vy = -ball.vy; break; } }
                    if(ball.y > H + 10){ lives--; ball.on = 1; if(lives <= 0) return c.end(false); }
                }
                const left = blocks.filter((b) => b.a).length; if(!left) return c.end(true, lives * 200 + blocks.length * 10);
                g.fillStyle = "#101a30"; g.fillRect(0, 0, W, H); for(const b of blocks){ if(!b.a) continue; g.fillStyle = ["#ff6b9d", "#ffd166", "#06d6a0", "#4cc9f0", "#a78bfa", "#fb923c", "#94a3b8"][b.r % 7]; g.fillRect(b.x + 1, b.y, bw - 2, bh); }
                g.fillStyle = "#fff"; g.fillRect(px - pw / 2, H - 40, pw, 10); g.beginPath(); g.arc(ball.x, ball.y, 6, 0, 7); g.fill();
                if(ball.on){ g.font = "14px sans-serif"; g.textAlign = "center"; g.fillText(c.T(["タップで はっしゃ", "Tap to launch", "点击发射", "탭하여 발사"]), W / 2, H / 2 + 80); }
                c.hud("❤ " + lives, "🧱 " + left);
            });
        }});

    // ===== 19. ARE配達：にもつを はこぶ=====
    G.push({id: "deliver", icon: "📦", n: ["ARE配達 〜にもつ はこび〜", "ARE Delivery: Box Push", "ARE配送 〜搬运包裹〜", "ARE 배달 〜짐 옮기기〜"],
        d: ["にもつを おして ⭐の ばしょへ。 ひっぱる ことは できないよ。", "Push every box onto a ⭐ spot. You cannot pull.", "把所有箱子推到⭐位置，不能拉。", "상자를 밀어 ⭐ 자리에 놓으세요. 당길 수는 없어요."],
        how: ["十字キー（画面の ▲▼◀▶）で いどう。 にもつに ぶつかると おす。 リセットボタンで やりなおし。", "Move with arrows. Walk into a box to push it. Use Reset to retry.", "用方向键移动，撞上箱子即推动。可点重置重来。", "방향키로 이동. 상자에 부딪히면 밀어요. 리셋으로 다시 시작."],
        start(c){
            c.pad();
            // 10 ステージ分の ていばん マップ（# かべ / . ばしょ / $ にもつ / @ じぶん / * にもつ+ばしょ / + じぶん+ばしょ）
            const M = [
                ["#####", "#@$.#", "#####"],
                ["######", "#@ $.#", "######"],
                ["#######", "#@ $ .#", "#######"],
                ["######", "#    #", "# $$ #", "# .. #", "#  @ #", "######"],
                ["#######", "#.    #", "# $$  #", "#  @  #", "#.    #", "#######"],
                ["#######", "#     #", "# .$. #", "# $@$ #", "# ... #", "#     #", "#######"],
                ["########", "#      #", "# .**$@#", "#      #", "#####  #", "    ####"],
                ["#######", "#..   #", "# $$  #", "#  @  #", "#  $  #", "#   . #", "#######"],
                ["########", "#  ..  #", "# $$$  #", "#   @  #", "#   .  #", "########"],
                ["#########", "#       #", "# .$.$. #", "#  $@$  #", "# .$.   #", "#       #", "#########"]
            ];
            const map = M[Math.min(M.length, c.stage) - 1]; let W0 = 0; map.forEach((r) => W0 = Math.max(W0, r.length)); const Hh = map.length;
            let wall = [], goal = [], box = [], me = {x: 0, y: 0}, steps = 0;
            const reset = () => { wall = []; goal = []; box = []; steps = 0; map.forEach((r, y) => { wall[y] = []; goal[y] = []; box[y] = []; for(let x = 0; x < W0; x++){ const ch = r[x] || " "; wall[y][x] = ch === "#"; goal[y][x] = ch === "." || ch === "*" || ch === "+"; box[y][x] = ch === "$" || ch === "*"; if(ch === "@" || ch === "+") me = {x, y}; } }); };
            reset();
            const cell = Math.min(52, Math.floor(340 / W0)), cv = c.canvas(W0 * cell, Hh * cell), g = cv.getContext("2d");
            const draw = () => { g.fillStyle = "#10182c"; g.fillRect(0, 0, cv.width, cv.height); g.font = (cell * .7) + "px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; let ok = 0, tot = 0;
                for(let y = 0; y < Hh; y++) for(let x = 0; x < W0; x++){ const px = x * cell + cell / 2, py = y * cell + cell / 2; if(wall[y][x]){ g.fillStyle = "#44506e"; g.fillRect(x * cell, y * cell, cell, cell); continue; } g.fillStyle = "#1d2846"; g.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2); if(goal[y][x]){ tot++; g.fillStyle = "#fff"; g.fillText("⭐", px, py); } if(box[y][x]){ if(goal[y][x]) ok++; g.fillText("📦", px, py); } }
                g.fillText("🧑‍🚀", me.x * cell + cell / 2, me.y * cell + cell / 2); c.hud("👣 " + steps, "⭐ " + ok + "/" + tot); return ok === tot; };
            const mv = (dx, dy) => { const nx = me.x + dx, ny = me.y + dy; if(wall[ny] === undefined || wall[ny][nx] === undefined || wall[ny][nx]) return; if(box[ny][nx]){ const bx = nx + dx, by = ny + dy; if(wall[by] === undefined || wall[by][bx] === undefined || wall[by][bx] || box[by][bx]) return; box[ny][nx] = false; box[by][bx] = true; } me = {x: nx, y: ny}; steps++; if(draw()) c.end(true, Math.max(50, 1000 - steps * 5)); };
            c.press = (k) => { if(k === "ArrowUp") mv(0, -1); else if(k === "ArrowDown") mv(0, 1); else if(k === "ArrowLeft") mv(-1, 0); else if(k === "ArrowRight") mv(1, 0); };
            c.host.appendChild(btn("↺ " + c.T(["リセット", "Reset", "重置", "리셋"]), () => { reset(); draw(); }, "margin:4px auto;display:block")); draw();
        }});

    // ===== 20. AREことば：ひらがな ならべかえ =====
    G.push({id: "word", icon: "🔤", n: ["AREことば 〜ならべかえ クイズ〜", "ARE Word Scramble", "ARE词语 〜字母重排〜", "ARE 단어 〜글자 맞추기〜"],
        d: ["ばらばらの もじを ならべかえて、ことばを つくろう。", "Rearrange the scrambled letters into the right word.", "把打乱的字母重新排成正确的词。", "흩어진 글자를 다시 배열해 단어를 만드세요."],
        how: ["もじを じゅんばんに タップ。 まちがえたら「けす」。 ステージが すすむと もじが ふえる。", "Tap letters in order. Use Clear if wrong. Words get longer with stages.", "按顺序点击字母，错了点“清除”。关卡越高词越长。", "글자를 순서대로 탭. 틀리면 '지우기'. 단계가 오를수록 길어져요."],
        start(c){
            const li = c.T([0, 1, 2, 3]), WORDS = [
                [["さくら", "ねこ", "うみ", "ほし", "つき", "かぜ", "はな", "そら"], ["CAT", "SUN", "MOON", "STAR", "RAIN", "WIND", "TREE", "FISH"], ["星星", "月亮", "大海", "天空", "花朵", "清风", "彩虹", "森林"], ["고양이", "바다", "하늘", "구름", "나무", "바람", "무지개", "별빛"]],
                [["おにぎり", "ひこうき", "こうえん", "たいよう", "ともだち", "うちゅう", "ゆうやけ", "ぼうけん"], ["PLANET", "ROCKET", "GARDEN", "BRIDGE", "ISLAND", "WINTER", "SUMMER", "FOREST"], ["火箭飞船", "宇宙探险", "夕阳西下", "朋友们", "彩虹桥", "海边小岛", "森林公园", "春夏秋冬"], ["우주여행", "모험가들", "무지개다리", "바닷가", "놀이공원", "비행기", "친구들", "저녁노을"]]
            ];
            const pool = WORDS[c.stage > 5 ? 1 : 0][li], need = 3 + Math.floor(c.stage / 3); let done = 0, w = "", pick = [], tl = 90, st = [];
            const shuffle = (a) => { const b = a.slice(); for(let i = b.length - 1; i > 0; i--){ const j = Math.floor(c.rng() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
            const msg = el("div", "font-size:2em;text-align:center;letter-spacing:6px;min-height:1.6em;margin:8px 0"); const row = el("div", "display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:8px 0"); const ctl = el("div", "text-align:center"); c.host.append(msg, row, ctl);
            const paint = () => { msg.textContent = st.map((i) => pick[i]).join("") || "…"; c.hud("⏱ " + tl, "✏ " + done + "/" + need);
                row.innerHTML = ""; pick.forEach((ch, i) => { const b = btn(ch, () => { if(st.indexOf(i) >= 0) return; st.push(i); const cur = st.map((q) => pick[q]).join(""); if(st.length === pick.length){ if(cur === w){ done++; if(done >= need) return c.end(true, tl * 10 + done * 100); next(); return; } st = []; } paint(); }, "min-width:48px;height:54px;font-size:1.6em;font-weight:800;border-radius:10px;opacity:" + (st.indexOf(i) >= 0 ? .3 : 1)); row.appendChild(b); }); };
            const next = () => { const cand = pool.filter((q) => q !== w); w = cand[Math.floor(c.rng() * cand.length)]; const chars = Array.from(w); pick = shuffle(chars); if(pick.join("") === w && chars.length > 1) pick = pick.reverse(); st = []; paint(); };
            ctl.appendChild(btn(c.T(["けす", "Clear", "清除", "지우기"]), () => { st = []; paint(); }));
            c.timer(() => { tl--; c.hud("⏱ " + tl, "✏ " + done + "/" + need); if(tl <= 0) c.end(false); }, 1000); next();
        }});
})();
