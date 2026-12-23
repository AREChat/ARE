"use strict";
// ===== すれ違いタウン ミニゲーム 16〜20：（配合バトルの場所）／AREもぐら／AREブロック／ARE配達／ARE言葉（2026-12-23 3D・20ステージ）=====
(function(){
    const PBG = window.PBG = window.PBG || {games: []}, G = PBG.games;
    const el = (tag, css, html) => { const e = document.createElement(tag); if(css) e.style.cssText = css; if(html !== undefined) e.innerHTML = html; return e; };
    const btn = (label, fn, css) => { const b = el("button", css || ""); b.type = "button"; b.innerHTML = label; b.addEventListener("click", fn); return b; };

    G.push({id: "mbattle", icon: "⏳", n: "mbattle", d: "", how: "", ph: 1});
    // ===== 17. AREもぐら：でてくる ハムスターを たたく =====
    G.push({id: "mole", max: 20, icon: "🐹", n: ["AREもぐら 〜ぽこぽこたたき〜", "ARE Whack-a-Hamster", "ARE打地鼠 〜啪啪啪〜", "ARE 두더지 〜콩콩 잡기〜"],
        d: ["出てきたハムスターをタップ。爆弾は触っちゃダメ！", "Tap the hamsters as they pop up. Never touch the bombs!", "点击冒出来的仓鼠。不要碰炸弹！", "튀어나온 햄스터를 탭! 폭탄은 건드리면 안 돼요."],
        how: ["時間内にノルマの数をタッチ。爆弾を押すと2匹分減る。金色のハムスターは3匹分！", "Hit the quota in time. Bombs cost 2. A golden hamster counts as 3!", "限时达成目标数量。碰炸弹减2只，金色仓鼠算3只！", "제한 시간 안에 목표를 채우세요. 폭탄은 -2, 황금 햄스터는 +3!"],
        start(c){
            const S = c.stage, need = 10 + Math.round(S * 1.8), up = Math.max(.72, 1.35 - S * .032), maxUp = 1 + Math.ceil(S / 5), rate = 2.2 + S * .07, bombP = Math.min(.28, .07 + S * .011); let tl = 30 + S, got = 0;
            const H = Array.from({length: 9}, () => ({s: 0, t: 0, k: 0, y: 0, hit: 0}));
            const v = c.view({w: 360, h: 380, sky: ["#5bb0ee", "#cdefff"], eye: [0, 6.6, 6], at: [0, 0, .2]});
            const P = (i) => [(i % 3 - 1) * 1.6, (Math.floor(i / 3) - 1) * 1.6];
            c.timer(() => { tl--; if(tl <= 0) c.end(false); }, 1000);
            const tap = (i) => { const h = H[i]; if(!h.s || h.hit > 0) return; const q = P(i); h.s = 0; h.hit = .25; if(h.k === 1){ got = Math.max(0, got - 2); c.sfx("off"); v.shake(.5); v.burst(q[0], .7, q[1], ["#ff5a3a", "#ffd23a", "#555555"], 24); v.pop(q[0], 1.4, q[1], "-2", "#ff6a6a"); } else { const n = h.k === 2 ? 3 : 1; got += n; c.sfx(n > 1 ? "mile" : "hi"); v.burst(q[0], 1, q[1], ["#ffd86b", "#ffffff"], 10, .7); v.pop(q[0], 1.4, q[1], "+" + n, "#ffe27a"); } if(got >= need) c.end(true, got * 20 + Math.round(tl) * 5); };
            c.on(v.canvas, "pointerdown", (e) => { const r = v.canvas.getBoundingClientRect(), at = v.pick((e.clientX - r.left) * v.W / r.width, (e.clientY - r.top) * v.H / r.height, .55); if(!at) return; let bi = -1, bd = .95; for(let i = 0; i < 9; i++){ const q = P(i), d = Math.hypot(at[0] - q[0], at[1] - q[1]); if(d < bd){ bd = d; bi = i; } } if(bi >= 0) tap(bi); });
            c.dbg = () => ({H, tap});
            c.loop((dt) => {
                H.forEach((h) => { if(h.s){ h.t -= dt; if(h.t <= 0) h.s = 0; } h.hit -= dt; h.y += ((h.s ? 1 : 0) - h.y) * Math.min(1, dt * 14); });
                const act = H.filter((h) => h.s).length; if(act < maxUp && c.rng() < dt * rate){ const e = H.filter((h) => !h.s && h.y < .2); if(e.length){ const h = e[Math.floor(c.rng() * e.length)]; h.s = 1; h.t = up; h.k = c.rng() < bombP ? 1 : c.rng() < .07 ? 2 : 0; if(h.k === 2) h.t = up * .8; } }
                v.begin(); v.box(0, -.4, 0, 6.6, .6, 6.6, "#62b45a");
                H.forEach((h, i) => { const q = P(i); v.cyl(q[0], -.07, q[1], 1.34, .12, 1.34, "#8a6a40"); v.cyl(q[0], -.005, q[1], 1.02, .02, 1.02, "#3a2a1a"); if(h.y > .04){ const y = -1 + h.y; if(h.k === 1) PBG.d3.M.bomb(v, q[0], y, q[1], 1); else PBG.d3.M.hamster(v, q[0], y, q[1], {s: 1, color: h.k === 2 ? "#ffd23a" : "#e8a85a"}); } });
                PBG.d3.M.tree(v, -3.6, -.1, -2.4, 1.2); PBG.d3.M.tree(v, 3.6, -.1, -2.6, 1); [-2.4, 2.4].forEach((x, i) => PBG.d3.M.flower(v, x, -.1, -2.9, i + 1, .8));
                v.end(dt);
                c.hud("⏱ " + Math.max(0, tl), "🐹 " + got + "/" + need);
            });
        }});

    // ===== 18. AREブロック：ブロックくずし =====
    G.push({id: "breakout", max: 20, icon: "🧱", n: ["AREブロック 〜全部崩せ〜", "ARE Block Smash", "ARE打砖块 〜全部击碎〜", "ARE 블록 〜모두 부숴라〜"],
        d: ["ボールを打ち返して、ブロックを全部崩そう。", "Bounce the ball and smash every block.", "反弹小球，击碎所有砖块。", "공을 튕겨 모든 블록을 부수세요."],
        how: ["指を横に動かす（◀▶ボタン／←→キーもOK）。ボールを落とすとライフが減る。銀色のブロックは2回当てる。緑の玉を取るとバーが長くなる。", "Slide sideways (◀▶ or arrow keys). Missing the ball costs a life. Silver blocks need two hits. Catch green orbs to widen the bar.", "左右滑动（也可用◀▶或方向键）。漏球扣命。银色砖要打两次。接到绿球挡板变长。", "좌우로 움직여요 (◀▶ 또는 방향키). 공을 놓치면 생명 감소. 은색 블록은 2번. 초록 구슬은 막대 확장."],
        start(c){
            c.pad(); const S = c.stage, W = 360, H = 460, rows = Math.min(8, 3 + Math.ceil(S / 3)), cols = 8, bw = W / cols, bh = 22; let px = W / 2, pw = Math.max(60, 100 - S * 2), wide = 0, lives = S >= 12 ? 4 : 3, sp = 225 + S * 8, idle = 0, ball = {x: W / 2, y: H - 60, vx: 0, vy: 0, on: 1};
            const SHAPE = [(r, k) => true, (r, k) => (r + k) % 2 === 0, (r, k) => Math.abs(k - 3.5) <= r + .5, (r, k) => k !== 3 && k !== 4, (r, k) => r % 2 === 0 || k % 3 === 0];
            const shape = SHAPE[(S - 1) % SHAPE.length], blocks = [], items = [];
            for(let r = 0; r < rows; r++) for(let k = 0; k < cols; k++) if(shape(r, k)) blocks.push({x: k * bw, y: 50 + r * (bh + 3), r, a: (S >= 6 && (r * 3 + k) % Math.max(3, 12 - Math.floor(S / 2)) === 0) ? 2 : 1});
            const v = c.view({w: W, h: H, sky: ["#0b1030", "#2b3a7a"], eye: [0, 12.5, 7.6], at: [0, 0, .55], fov: 40});
            const launch = () => { if(ball.on){ ball.on = 0; const a = -Math.PI / 2 + (c.rng() - .5) * .8; ball.vx = Math.cos(a) * sp; ball.vy = Math.sin(a) * sp; c.sfx("go"); } };
            c.on(v.canvas, "pointerdown", launch); c.press = (k) => { if(k === " " || k === "ArrowUp") launch(); };
            const X = (x) => (x - W / 2) / 45, Z = (y) => (y - H / 2) / 45;
            c.dbg = () => ({ball, px, launch, blocks, H, W, set: (x) => { px = x; }});
            const step = (dt) => {
                const w = wide > 0 ? pw * 1.5 : pw;
                ball.x += ball.vx * dt; ball.y += ball.vy * dt; if(ball.x < 6){ ball.x = 6; ball.vx = Math.abs(ball.vx); } if(ball.x > W - 6){ ball.x = W - 6; ball.vx = -Math.abs(ball.vx); } if(ball.y < 6){ ball.y = 6; ball.vy = Math.abs(ball.vy); }
                if(ball.vy > 0 && ball.y > H - 48 && ball.y < H - 30 && Math.abs(ball.x - px) < w / 2 + 7){ const o = Math.max(-1, Math.min(1, (ball.x - px) / (w / 2))); const a = -Math.PI / 2 + o * 1.05 + (idle > 9 ? (c.rng() - .5) * .5 : 0); const s2 = Math.hypot(ball.vx, ball.vy); ball.vx = Math.cos(a) * s2; ball.vy = Math.sin(a) * s2; ball.y = H - 49; c.sfx("tap"); }
                for(const b of blocks){ if(!b.a) continue; if(ball.x > b.x - 5 && ball.x < b.x + bw + 5 && ball.y > b.y - 5 && ball.y < b.y + bh + 5){ b.a--; idle = 0; const dx = Math.min(Math.abs(ball.x - b.x), Math.abs(ball.x - b.x - bw)), dy = Math.min(Math.abs(ball.y - b.y), Math.abs(ball.y - b.y - bh)); if(dx < dy) ball.vx = ball.x < b.x + bw / 2 ? -Math.abs(ball.vx) : Math.abs(ball.vx); else ball.vy = ball.y < b.y + bh / 2 ? -Math.abs(ball.vy) : Math.abs(ball.vy); c.sfx("nav"); if(!b.a){ v.burst(X(b.x + bw / 2), .3, Z(b.y + bh / 2), ["#ffffff", "#ffd166"], 6, .6); if(c.rng() < .1) items.push({x: b.x + bw / 2, y: b.y}); } break; } }
            };
            c.loop((dt) => {
                if(c.ptr.down) px += (c.ptr.x - px) * Math.min(1, dt * 14); if(c.keys.ArrowLeft) px -= 360 * dt; if(c.keys.ArrowRight) px += 360 * dt; const w = wide > 0 ? pw * 1.5 : pw; px = Math.max(w / 2, Math.min(W - w / 2, px)); wide -= dt;
                if(c.keys.ArrowLeft || c.keys.ArrowRight) launch();
                if(ball.on){ ball.x = px; ball.y = H - 60; } else {
                    idle += dt; for(let i = 0; i < 3; i++) step(dt / 3);
                    if(ball.y > H + 10){ lives--; ball.on = 1; c.sfx("off"); v.shake(.4); if(lives <= 0) return c.end(false); }
                }
                for(let i = items.length - 1; i >= 0; i--){ const it = items[i]; it.y += 110 * dt; if(it.y > H - 48 && it.y < H - 28 && Math.abs(it.x - px) < w / 2 + 8){ wide = 9; items.splice(i, 1); c.sfx("hi"); } else if(it.y > H) items.splice(i, 1); }
                const left = blocks.filter((b) => b.a).length; if(!left) return c.end(true, lives * 200 + blocks.length * 10);
                v.begin(); v.box(0, -.3, 0, 8.3, .2, 10.5, "#141c46"); [-4.15, 4.15].forEach((x) => v.box(x, .15, 0, .22, .7, 10.5, "#5a6ad0", {e: .3})); v.box(0, .15, -5.25, 8.5, .7, .22, "#5a6ad0", {e: .3});
                const COL = ["#ff6b9d", "#ffd166", "#06d6a0", "#4cc9f0", "#a78bfa", "#fb923c", "#8fe0a0", "#ff8a8a"];
                for(const b of blocks){ if(!b.a) continue; v.box(X(b.x + bw / 2), .2, Z(b.y + bh / 2), (bw - 4) / 45, .42, bh / 45, b.a > 1 ? "#cfd6e6" : COL[b.r % 8]); }
                v.box(X(px), .2, Z(H - 35), w / 45, .34, .24, wide > 0 ? "#7fe08a" : "#ffffff", {e: .2}); [-1, 1].forEach((s) => v.ball(X(px) + s * w / 90, .2, Z(H - 35), .34, .34, .34, "#ff8a5c"));
                v.shadow(X(ball.x), Z(ball.y), .3, -.2); v.ball(X(ball.x), .24, Z(ball.y), .28, .28, .28, "#fff6b0", {e: .7});
                items.forEach((it) => v.ball(X(it.x), .24, Z(it.y), .34, .34, .34, "#4cff8a", {e: .6}));
                if(ball.on) v.label(0, .5, 1.2, c.T(["タップで発射", "Tap to launch", "点击发射", "탭하여 발사"]), {size: 15});
                v.end(dt);
                c.hud("❤ " + lives, "🧱 " + left);
            });
        }});

    // ===== 19. ARE配達：にもつを はこぶ =====
    G.push({id: "deliver", max: 20, icon: "📦", n: ["ARE配達 〜荷物運び〜", "ARE Delivery: Box Push", "ARE配送 〜搬运包裹〜", "ARE 배달 〜짐 옮기기〜"],
        d: ["荷物を押して⭐の場所へ。引っぱることはできないよ。", "Push every box onto a ⭐ spot. You cannot pull.", "把所有箱子推到⭐位置，不能拉。", "상자를 밀어 ⭐ 자리에 놓으세요. 당길 수는 없어요."],
        how: ["十字キー（画面の ▲▼◀▶）か、盤のスワイプで移動。荷物にぶつかると押す。「1手もどす」「最初から」もあるよ。", "Move with the arrows or swipe the board. Walk into a box to push it. You can undo or reset.", "用方向键或在画面上滑动移动，撞上箱子即推动。可撤销或重置。", "방향키나 화면 스와이프로 이동. 상자에 부딪히면 밀어요. 무르기/리셋 가능."],
        start(c){
            c.pad();
            // 20 ステージ（# かべ / . ばしょ / $ にもつ / @ じぶん / * にもつ+ばしょ / + じぶん+ばしょ）。 ゴール状態から 逆向きに たどって 作った ので、ぜんぶ かならず 解ける。 右の数字が さいたん の 押す回数
            const M = [
                ["######", "# @ .#", "##$  #", "#    #", "#    #", "######"],  // 5
                ["######", "# #  #", "# $@$#", "#    #", "#.  .#", "######"],  // 7
                ["######", "# #  #", "# $  #", "#. $ #", "#. @##", "######"],  // 9
                ["#######", "##    #", "# #   #", "#  $@ #", "# .$. #", "#######"],  // 11
                ["#######", "#.    #", "# # ###", "#  $  #", "#@.$  #", "#######"],  // 13
                ["#######", "#. .  #", "# $#@ #", "##  $##", "#     #", "#   # #", "#######"],  // 13
                ["#######", "# #   #", "# $   #", "#  # $#", "#. $ .#", "#+ #  #", "#######"],  // 15
                ["#######", "# #   #", "#. .$ #", "#    .#", "####$$#", "#    @#", "#######"],  // 17
                ["#######", "#   . #", "#  ##$#", "#  .  #", "#@ $$.#", "# ##  #", "#######"],  // 18
                ["########", "#  .@  #", "#  $#  #", "# # #$##", "#.$  . #", "#  #   #", "########"],  // 21
                ["########", "#.     #", "# $  $##", "# ###  #", "# .  $@#", "#.   # #", "########"],  // 22
                ["########", "# $ .  #", "# # # ##", "# $$   #", "# #  . #", "#@#  #.#", "########"],  // 25
                ["########", "#   #  #", "#    $ #", "#.     #", "#  # ###", "#.# $$@#", "###   .#", "########"],  // 26
                ["########", "#      #", "#   $  #", "###  ###", "#@ # # #", "## $ $ #", "#  .. .#", "########"],  // 29
                ["########", "# .  $@#", "#.$   ##", "# # $$ #", "# ## # #", "#.    .#", "########"],  // 30
                ["########", "# .   .#", "# $ #. #", "#  $@$$#", "##### .#", "##     #", "########"],  // 30
                ["########", "#..   ##", "# #    #", "# # .  #", "# $  $.#", "# # #$$#", "#  ##@ #", "########"],  // 34
                ["########", "#   #  #", "##$    #", "##@$.$ #", "#  ##.##", "#    $.#", "#  #.  #", "########"],  // 37
                ["########", "#.. ####", "#   .  #", "## # * #", "#@$ $$##", "# #    #", "#  #   #", "########"],  // 40
                ["########", "## ##  #", "##  $ .#", "#   #  #", "#  .$ @#", "##.#$$ #", "# .  # #", "########"],  // 45
            ];
            const map = M[Math.min(M.length, c.stage) - 1]; let W0 = 0; map.forEach((r) => W0 = Math.max(W0, r.length)); const Hh = map.length;
            let wall = [], goal = [], box = [], me = {x: 0, y: 0}, steps = 0, hist = [], face = 0, moving = 0;
            const reset = () => { wall = []; goal = []; box = []; steps = 0; hist = []; map.forEach((r, y) => { wall[y] = []; goal[y] = []; box[y] = []; for(let x = 0; x < W0; x++){ const ch = r[x] || " "; wall[y][x] = ch === "#"; goal[y][x] = ch === "." || ch === "*" || ch === "+"; box[y][x] = ch === "$" || ch === "*"; if(ch === "@" || ch === "+") me = {x, y}; } }); };
            reset(); const shown = {x: me.x, y: me.y};
            const k = (Math.max(W0, Hh) + .4) * 1.16, v = c.view({w: 360, h: 360, sky: ["#2a3a6a", "#6a7ab8"], eye: [0, k, k * .6], at: [0, 0, .3]});
            const X = (x) => x - (W0 - 1) / 2, Z = (y) => y - (Hh - 1) / 2;
            const count = () => { let ok = 0, tot = 0; for(let y = 0; y < Hh; y++) for(let x = 0; x < W0; x++) if(goal[y][x]){ tot++; if(box[y][x]) ok++; } c.hud("👣 " + steps, "⭐ " + ok + "/" + tot); return ok === tot; };
            const mv = (dx, dy) => { const nx = me.x + dx, ny = me.y + dy; face = Math.atan2(dx, dy); if(wall[ny] === undefined || wall[ny][nx] === undefined || wall[ny][nx]) return; let pushed = null; if(box[ny][nx]){ const bx = nx + dx, by = ny + dy; if(wall[by] === undefined || wall[by][bx] === undefined || wall[by][bx] || box[by][bx]) return; box[ny][nx] = false; box[by][bx] = true; pushed = [nx, ny, bx, by]; if(goal[by][bx]){ c.sfx("sel"); v.burst(X(bx), 1, Z(by), ["#ffe27a", "#9be58a"], 12); } else c.sfx("step"); } hist.push({x: me.x, y: me.y, p: pushed}); me = {x: nx, y: ny}; steps++; moving = .18; if(count()) c.end(true, Math.max(50, 2000 - steps * 5)); };
            const undo = () => { const h = hist.pop(); if(!h) return; if(h.p){ box[h.p[3]][h.p[2]] = false; box[h.p[1]][h.p[0]] = true; } me = {x: h.x, y: h.y}; steps++; count(); };
            c.press = (key) => { if(key === "ArrowUp") mv(0, -1); else if(key === "ArrowDown") mv(0, 1); else if(key === "ArrowLeft") mv(-1, 0); else if(key === "ArrowRight") mv(1, 0); };
            let sx = 0, sy = 0; c.on(v.canvas, "pointerdown", (e) => { sx = e.clientX; sy = e.clientY; }); c.on(v.canvas, "pointerup", (e) => { const dx = e.clientX - sx, dy = e.clientY - sy; if(Math.hypot(dx, dy) > 24){ if(Math.abs(dx) > Math.abs(dy)) mv(dx > 0 ? 1 : -1, 0); else mv(0, dy > 0 ? 1 : -1); } });
            const ctl = el("div", "display:flex;gap:8px;justify-content:center;margin:4px 0"); ctl.append(btn("↶ " + c.T(["1手もどす", "Undo", "撤销一步", "한 수 무르기"]), undo), btn("↺ " + c.T(["最初から", "Reset", "重置", "리셋"]), () => { reset(); count(); })); c.host.appendChild(ctl); count();
            c.loop((dt) => {
                moving -= dt; shown.x += (me.x - shown.x) * Math.min(1, dt * 16); shown.y += (me.y - shown.y) * Math.min(1, dt * 16);
                v.begin(); v.box(0, -.64, 0, W0 + .2, .3, Hh + .2, "#343d66");
                for(let y = 0; y < Hh; y++) for(let x = 0; x < W0; x++){
                    if(wall[y][x]){ v.box(X(x), .02, Z(y), .98, .84, .98, "#7a86b8"); v.box(X(x), .47, Z(y), .8, .08, .8, "#98a4d4"); continue; }
                    v.box(X(x), -.45, Z(y), .97, .1, .97, (x + y) % 2 ? "#d9c59a" : "#cdb788");
                    if(goal[y][x] && !box[y][x]) v.star(X(x), -.3, Z(y), .62 + Math.sin(v.time * 4) * .05, "#ffd23a", {e: .5, rx: -Math.PI / 2});
                    if(box[y][x]){ PBG.d3.M.crate(v, X(x), -.4, Z(y), .86, goal[y][x]); if(goal[y][x]) v.star(X(x), .75, Z(y), .34, "#fff2a0", {e: 1, rx: -Math.PI / 2, ry: v.time * 2}); }
                }
                PBG.d3.M.hero(v, X(shown.x), -.4, Z(shown.y), {ry: face, walk: moving > 0, s: .72});
                v.end(dt);
            });
        }});

    // ===== 20. ARE言葉：文字の ならべかえ =====
    G.push({id: "word", max: 20, icon: "🔤", n: ["ARE言葉 〜並べかえクイズ〜", "ARE Word Scramble", "ARE词语 〜字母重排〜", "ARE 단어 〜글자 맞추기〜"],
        d: ["ばらばらの文字を並べかえて、言葉を作ろう。", "Rearrange the scrambled letters into the right word.", "把打乱的字母重新排成正确的词。", "흩어진 글자를 다시 배열해 단어를 만드세요."],
        how: ["上の「お題」をヒントに、文字を順番にタップ。全20ステージで、同じ言葉は二度と出ないよ。先に進むほど長くなる（17からは1文字目が置いてある）。", "Use the theme as a hint and tap letters in order. 20 stages, no word repeats, and they get longer (from 17 the first letter is placed).", "参考主题，按顺序点击文字。共20关，词语不重复，越来越长（17关起第一个字已放好）。", "주제를 힌트로 글자를 순서대로 탭. 20단계, 같은 단어는 안 나오고 점점 길어져요(17단계부터 첫 글자 제시)."],
        start(c){
            // 20 ステージ。 1行＝1ステージ（日本語・English・中文・한국어）。「お題|ことば ことば …」。 どの ことばも 1つの ステージにしか 出ない
            const WORDS = [
                ["空と天気|ゆうやけ かみなり そよかぜ あまぐも こがらし", "Sky & weather|RAIN SNOW WIND MIST HAIL", "天气|暴风雨 彩虹天 毛毛雨 大晴天", "하늘과 날씨|소나기 무지개 산들바람 뭉게구름"],
                ["食べもの|おにぎり やきいも たこやき うめぼし かまぼこ", "Food|RICE MILK SOUP CAKE PLUM", "食物|小笼包 糖葫芦 豆腐脑 葱油饼", "음식|떡볶이 주먹밥 군고구마 붕어빵"],
                ["町のお店|くだものや ぶんぐてん ぱんやさん ほんやさん とこやさん", "At the shop|BREAD TOAST SPICE CANDY FRUIT", "小店|水果摊 文具店 面包房 理发店", "가게|빵가게 꽃가게 문구점 과일가게"],
                ["子どもの遊び|かくれんぼ なつまつり すなあそび みずあそび えかきうた", "Play time|MUSIC DANCE SWING SLIDE CHESS", "游戏|捉迷藏 堆雪人 放风筝 荡秋千", "놀이|숨바꼭질 연날리기 눈사람 그네타기"],
                ["動物園の仲間|カンガルー ハリネズミ フラミンゴ アルマジロ アライグマ オットセイ", "At the zoo|MONKEY TURTLE JAGUAR BEAVER ALPACA WALRUS", "动物园|长颈鹿朋友 小熊猫散步 企鹅排排队 大象喷喷水 猴子爬高高", "동물원|캥거루 고슴도치 플라밍고 아르마딜로 오랑우탄"],
                ["台所にあるもの|フライパン すいはんき れいぞうこ トースター あわだてき でんしレンジ", "In the kitchen|KETTLE SPOONS GRATER TEAPOT LADLES PANTRY", "厨房|平底不粘锅 电动打蛋器 保温大水壶 自动电饭煲 木头长汤勺", "부엌|프라이팬 전기밥솥 냉장고 토스터기 전자레인지"],
                ["乗りもの|しんかんせん ヘリコプター ロープウェイ ゆうらんせん いちりんしゃ さんりんしゃ", "Vehicles|BICYCLE TRACTOR AIRSHIP SCOOTER TRAMCAR SHUTTLE", "交通工具|高速列车 直升飞机 观光游船 独轮车 空中缆车", "탈것|고속열차 헬리콥터 케이블카 유람선여행 외발자전거"],
                ["花と草木|きんもくせい チューリップ ハイビスカス マーガレット ポインセチア ねこじゃらし", "Flowers|JASMINE FREESIA PETUNIA DAYLILY BEGONIA VERBENA", "花草|郁金香花园 向日葵花田 桂花飘香 蒲公英种子 玫瑰花束", "꽃과 나무|튤립꽃밭 해바라기 민들레씨앗 장미꽃다발 코스모스길"],
                ["楽器と音楽|アコーディオン トランペット カスタネット トロンボーン グランドピアノ オーケストラ", "Instruments|TRUMPET UKULELE CLARINET TROMBONE MARACAS CYMBALS", "乐器|手风琴演奏 小号独奏 木琴叮咚响 三角大钢琴 口琴合奏曲", "악기|아코디언 트럼펫연주 캐스터네츠 그랜드피아노 하모니카합주"],
                ["行事|にゅうがくしき そつぎょうしき かぞくりょこう はるのえんそく おたんじょうかい うんどうかい ぼんおどり", "Special days|BIRTHDAY FESTIVAL HOLIDAYS VACATION CARNIVAL CEREMONY PARADING", "节日|生日蛋糕会 春游野餐日 元宵看花灯 中秋赏圆月 开学第一天 毕业纪念册", "행사|생일파티 봄소풍날 운동회날 졸업기념사진 가족여행 달맞이구경"],
                ["星と宇宙|ぎんがてつどう まんげつのよる りゅうせいぐん まんてんのほし うちゅうりょこう ほくとしちせい じんこうえいせい", "Space|UNIVERSE ASTEROID STARSHIP MOONBEAM GALAXIES STARDUST ECLIPSES", "星空|满天的星星 流星划过夜空 银河列车之旅 圆圆的大月亮 宇宙飞船出发 北斗七颗明星", "별과 우주|밤하늘별빛 별똥별소원 은하철도여행 보름달토끼 우주선발사 북두칠성"],
                ["仕事|ゆうびんやさん てんきよほうし しんぶんきしゃ けんちくデザイナー すいぞくかんいん じどうしゃせいびし バスのうんてんし", "Jobs|ASTRONAUT CARPENTER PROFESSOR DETECTIVE LIBRARIAN ARCHITECT BALLERINA", "职业|邮局投递员 天气预报员 图书馆管理员 水族馆饲养员 面包烘焙大师 宇宙飞行员哦", "직업|우체부아저씨 일기예보관 도서관사서 수족관사육사 제빵기술자 우주비행사"],
                ["遊園地|メリーゴーラウンド ジェットコースター コーヒーカップ ゆうえんちのきっぷ ポップコーンうりば きゅうりゅうすべり にゅうじょうもん", "Amusement park|FIREWORKS CAROUSELS ADVENTURE SWINGBOAT POPSICLES SOUVENIRS TREASURES", "游乐园|旋转木马转圈圈 过山车冲下来 摩天轮看风景 入口处买门票 爆米花香喷喷 气球飞上天空了", "놀이공원|회전목마타기 청룡열차탑승 대관람차구경 입장권사기 팝콘판매대 풍선아저씨"],
                ["ごちそう|ハンバーグステーキ ミートスパゲッティ たまごサンドイッチ フルーツヨーグルト かぼちゃコロッケ チョコレートケーキ とうもろこしごはん", "Tasty things|STRAWBERRY WATERMELON SANDWICHES CHOCOLATES BLACKBERRY PEPPERMINT CHEESECAKE", "美味|草莓奶油大蛋糕 番茄鸡蛋盖浇饭 热腾腾的牛肉面 香喷喷的炒米饭 冰凉西瓜切一切 巧克力夹心饼干", "맛있는것|딸기생크림케이크 토마토달걀덮밥 따끈한우동한그릇 달콤한초콜릿과자 시원한수박화채 고소한참기름밥"],
                ["自然の景色|もりのなかのいずみ はるかなちへいせん あさもやのみずうみ ゆうひがしずむうみ さんごしょうのうみ かれはのじゅうたん たんぽぽのわたげ ひまわりのはたけ", "Nature|WATERFALLS RAINFOREST SUNFLOWERS SNOWFLAKES RIVERBANKS WILDERNESS EVERGREENS SANDCASTLE", "自然|森林里的清泉水 清晨薄雾的湖面 夕阳落进大海里 铺满落叶的小路 雪后安静的山村 珊瑚礁的蓝色海 一望无际的草原", "자연|숲속의맑은샘물 아침안개낀호수 바다로지는노을 낙엽깔린오솔길 눈덮인조용한마을 산호초의푸른바다 끝없는푸른초원"],
                ["町の風景|としょかんのまどぐち ふみきりのけいほうき あさいちのにぎわい ばんごはんのにおい ゆうびんポストのまえ じてんしゃおきば なかよしこうえんまえ まちかどのけいじばん", "Around town|SUPERMARKET PLAYGROUNDS COFFEEHOUSE MARKETPLACE LIGHTHOUSES NOTICEBOARD TOWNSPEOPLE GREENGROCER", "街景|车站前的商业街 喷水池旁的公园 红屋顶的面包店 铁道口叮当响了 早市上热闹非凡 街角的布告栏前 图书馆的借书台", "거리|기차역앞상점가 분수대옆공원 빨간지붕빵가게 건널목경고음소리 아침시장의북적임 길모퉁이게시판앞 도서관대출창구"],
                ["学校の一日|ほうかごのとしょしつ きゅうしょくのじかん りかしつのけんびきょう がっしょうコンクール そうじとうばんのひ なつやすみのしゅくだい うんどうじょうのてつぼう こうないほうそうぶ", "School days|MATHEMATICS ENCYCLOPEDIA GRADUATIONS CALLIGRAPHY BLACKBOARDS EXPERIMENTS GYMNASTICS DICTIONARY", "学校|放学后的图书室 午饭时间到了哦 理科教室显微镜 全班合唱比赛日 暑假作业写完啦 操场上的单杠区 广播站里放音乐", "학교|방과후의도서실 즐거운점심시간 과학실현미경관찰 반별합창대회날 여름방학숙제끝 운동장철봉연습 교내방송음악시간"],
                ["旅の思い出|はじめてのひとりたび きしゃのまどのけしき おんせんやどのゆかた りょこうかばんのなかみ みなとまちのとうだい えきべんとうのたのしみ ちずにないしまのうわさ よあけまえのしゅっぱつ", "Travel|DESTINATIONS PHOTOGRAPHER ACCOMMODATION SIGHTSEEING COUNTRYSIDE TRAVELLERS RESERVATIONS EXPLORATIONS", "旅行|第一次独自去旅行 火车窗外的好风景 温泉旅馆穿浴衣 港口小镇的大灯塔 地图上没有的小岛 天还没亮就出发啦 旅行箱里装满期待", "여행|처음떠난혼자여행 기차창밖의풍경 온천여관의유카타 항구마을의큰등대 지도에없는작은섬 해뜨기전의출발 가방속가득한설렘"],
                ["空想の世界|そらとぶじゅうたんのたび まほうつかいのでしいり ほしぞらをはしるでんしゃ こだいいせきのちていこ とけいとうのひみつのへや うみのそこのとしょかん ゆめのなかのゆうえんち くもでできたすべりだい", "Fantasy|CONSTELLATION ENCHANTMENT TIMETRAVELLER TREASUREHUNTER IMAGINATION STORYTELLERS SHOOTINGSTARS MAGICCARPETS", "幻想|乘着飞毯去冒险记 魔法师收了新徒弟 星空中行驶的电车 钟楼顶上的秘密房间 海底深处的图书馆 梦里出现的游乐园 用云朵做成的滑梯", "상상|하늘나는양탄자모험 마법사의새제자 별하늘을달리는전차 시계탑꼭대기비밀방 바닷속깊은도서관 꿈속의신기한놀이공원 구름으로만든미끄럼틀"],
                ["すれ違いタウン|ゆうやけいろのらんたんまつり まちじゅうにひがともるよる すれちがいタウンのなかまたち てのひらいっぱいのほしのかけら あしたもいっしょにあそぼうね みんなでつくったおおきなはなび ともだちからとどいたてがみ はるをしらせるやさしいかぜ せかいでひとつのたからもの", "Our town|CELEBRATIONS NEIGHBOURHOODS THOUGHTFULNESS ENCOURAGEMENT CHEERFULNESS UNFORGETTABLE EXTRAORDINARY COMPANIONSHIP CONGRATULATIONS", "擦肩小镇|夕阳色的灯笼节开始了 整个小镇都亮起灯火 擦肩小镇的好伙伴们 手心里满满的星星碎片 明天也要一起玩耍哦 大家一起放的大烟花 朋友寄来的一封信 带来春天消息的微风", "스쳐가는마을|노을빛등불축제의시작 온마을에불이켜지는밤 스쳐가는마을의친구들 손안가득한별조각 내일도함께놀자약속 모두함께쏘아올린불꽃 친구에게서온편지 봄을알리는부드러운바람"]
            ];
            const li = c.T([0, 1, 2, 3]), row0 = WORDS[c.stage - 1][li].split("|"), theme = row0[0], pool = row0[1].split(" ");
            const need = c.stage <= 4 ? 3 : c.stage <= 9 ? 4 : c.stage <= 14 ? 5 : c.stage <= 19 ? 6 : 7;
            const shuffle = (a) => { const b = a.slice(); for(let i = b.length - 1; i > 0; i--){ const j = Math.floor(c.rng() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
            const order = shuffle(pool); let done = 0, w = "", pick = [], st = [], lock = 0, jump = 0;
            let tl = 30 + order.slice(0, need).reduce((a, q) => a + Math.ceil(Array.from(q).length * (3.6 - c.stage * .07)), 0);
            const v = c.view({w: 360, h: 190, sky: ["#1f2f6a", "#5a78c8"], eye: [0, 3.2, 9.4], at: [0, .9, 0], fov: 34});
            const th = el("div", "text-align:center;font-size:.9em;opacity:.85", "💡 " + c.esc(theme)); const row = el("div", "display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:8px 0"); row.className = "pbw-row"; const ctl = el("div", "display:flex;gap:8px;justify-content:center"); c.host.append(th, row, ctl);
            const paint = () => { c.hud("⏱ " + tl, "✏ " + done + "/" + need);
                row.innerHTML = ""; pick.forEach((ch, i) => { const b = btn(ch, () => { if(lock || st.indexOf(i) >= 0) return; st.push(i); c.sfx("tap"); if(st.length === pick.length){ const cur = st.map((q) => pick[q]).join(""); if(cur === w){ done++; jump = 1; c.sfx("mile"); v.burst(0, 2, 0, ["#ffe27a", "#9be58a", "#7ad7ff"], 24); if(done >= need) return c.end(true, tl * 10 + done * 100); next(); return; } lock = 1; paint(); c.sfx("off"); v.shake(.35); c.wait(() => { lock = 0; st = st.slice(0, c.stage >= 17 ? 1 : 0); paint(); }, 600); return; } paint(); }, "min-width:40px;height:48px;font-size:1.3em;font-weight:800;border-radius:10px;padding:0 6px;opacity:" + (st.indexOf(i) >= 0 ? .25 : 1)); row.appendChild(b); }); };
            const next = () => { w = order[done % order.length]; const chars = Array.from(w); let tries = 0; do{ pick = shuffle(chars); }while(pick.join("") === w && ++tries < 20); st = []; if(c.stage >= 17) st = [pick.indexOf(chars[0])]; paint(); };
            ctl.append(btn("⌫ " + c.T(["1字もどす", "Back", "退一字", "한 글자 지우기"]), () => { if(lock || st.length <= (c.stage >= 17 ? 1 : 0)) return; st.pop(); paint(); }), btn(c.T(["ぜんぶ消す", "Clear", "清除", "모두 지우기"]), () => { if(lock) return; st = st.slice(0, c.stage >= 17 ? 1 : 0); paint(); }));
            c.timer(() => { tl--; c.hud("⏱ " + tl, "✏ " + done + "/" + need); if(tl <= 0) c.end(false); }, 1000); next();
            c.dbg = () => ({w, need, done});
            const age = [];
            c.loop((dt) => {
                jump = Math.max(0, jump - dt * 2); v.begin();
                const len = Array.from(w).length, per = len > 8 ? Math.ceil(len / 2) : len, sz = Math.min(.82, 5.6 / per);
                v.box(0, -.3, 0, 9, .3, 4, "#3a4a90");
                for(let i = 0; i < len; i++){
                    const r = Math.floor(i / per), cnt = r === 0 ? per : len - per, x = (i - r * per - (cnt - 1) / 2) * sz * 1.1, y = len > 8 ? (r === 0 ? 1.55 : .5) : .9;
                    const on = i < st.length; age[i] = on ? Math.min(1, (age[i] || 0) + dt * 6) : 0;
                    const hop = on ? Math.sin(age[i] * Math.PI) * .45 : 0, wave = lock ? Math.sin(v.time * 40 + i) * .07 : jump * Math.abs(Math.sin(v.time * 10 + i * .6)) * .5;
                    v.box(x + (lock ? wave : 0), y + hop + (lock ? 0 : wave), 0, sz * .94, sz * .94, sz * .6, on ? (lock ? "#e85a6a" : "#ffd166") : "#7f90d8", {ry: on ? (1 - age[i]) * 6.28 : 0});
                    if(on) v.label(x, y + hop + (lock ? 0 : wave), sz * .34, pick[st[i]], {size: Math.round(sz * 30), color: "#1a1f3a"});
                }
                PBG.d3.M.hero(v, -3.6, -.15, 1, {ry: .8, s: .8}); PBG.d3.M.hamster(v, 3.6, -.15 + jump * Math.abs(Math.sin(v.time * 8)), 1, {s: .9});
                v.end(dt);
            });
        }});
})();
