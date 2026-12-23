"use strict";
// ===== すれ違いタウン ミニゲーム 6〜10：ARE生け花／ARE株主／AREつり／（牧場の場所）／AREラン（2026-12-23 3D・20ステージ）=====
(function(){
    const PBG = window.PBG = window.PBG || {games: []}, G = PBG.games;
    const el = (tag, css, html) => { const e = document.createElement(tag); if(css) e.style.cssText = css; if(html !== undefined) e.innerHTML = html; return e; };
    const btn = (label, fn, css) => { const b = el("button", css || ""); b.type = "button"; b.innerHTML = label; b.addEventListener("click", fn); return b; };

    // ===== 6. ARE生け花：見せられた かざりかたを おぼえて、おなじ じゅんばんに はなを さそう =====
    G.push({id: "ikebana", max: 20, icon: "💐", n: ["ARE生け花 〜花の生け方〜", "ARE Ikebana: Flower Memory", "ARE插花 〜花的排列〜", "ARE 꽃꽂이 〜꽃 배열〜"],
        d: ["見せられた花の並びを覚えて、同じように生けよう。", "Memorize the flower arrangement, then recreate it.", "记住花的排列，再原样插出来。", "보여 준 꽃 배열을 기억해 똑같이 꽂아요."],
        how: ["最初に並びが少しだけ見える。消えたら同じ順番に花を選ぶ。間違いは3回まで。16ステージからは「逆の順番」で選ぶよ。", "The arrangement is shown briefly. Pick flowers in the same order (from stage 16: reverse order). Up to 3 mistakes.", "排列短暂显示后消失，按相同顺序选花（16关起要倒序）。最多错3次。", "배열이 잠깐 보인 뒤 사라져요. 같은 순서로(16단계부터는 거꾸로) 고르세요. 실수는 3번까지."],
        start(c){
            const F = ["🌸", "🌻", "🌷", "🌹", "🌼", "💮"], rev = c.stage >= 16, n = Math.min(9, 3 + Math.ceil(c.stage * .3)) - (rev ? 1 : 0), kinds = Math.min(6, 3 + Math.ceil(c.stage / 4)), show = n * (1.2 - .02 * c.stage), RN = 3;
            let round = 0, lives = 3, tgt = [], idx = 0, phase = 0, left = 0;
            const v = c.view({w: 360, h: 300, sky: ["#2a2350", "#5a4a86"], eye: [0, 4.2, 8.4], at: [0, 1.4, 0]});
            const msg = el("div", "font-size:1.5em;text-align:center;min-height:1.8em;letter-spacing:3px"); msg.className = "pbg-msg"; const row = el("div", ""); row.className = "pbg-row"; c.host.append(msg, row);
            const pos = (i) => { const per = n > 5 ? Math.ceil(n / 2) : n, r = Math.floor(i / per), k = i % per, cnt = r === 0 ? per : n - per; return [(k - (cnt - 1) / 2) * 1.15, n > 5 ? (r === 0 ? -.8 : .7) : 0]; };
            const newRound = () => { tgt = Array.from({length: n}, () => Math.floor(c.rng() * kinds)); idx = 0; phase = 0; left = show; msg.textContent = tgt.map((k) => F[k]).join(""); row.style.visibility = "hidden"; c.hud(c.T(["ラウンド", "Round", "回合", "라운드"]) + " " + (round + 1) + "/" + RN, "❤ " + lives); };
            const answer = (i) => rev ? tgt[n - 1 - i] : tgt[i];
            F.slice(0, kinds).forEach((f, k) => row.appendChild(btn("<span style='font-size:1.7em'>" + f + "</span>", () => {
                if(phase !== 1) return; const p = pos(idx);
                if(k === answer(idx)){ idx++; c.sfx("sel"); v.burst(p[0], 2, p[1], ["#ffd86b", "#ff8fa3"], 8, .6); msg.textContent = Array.from({length: n}, (_, i) => i < idx ? F[answer(i)] : "？").join(""); if(idx >= n){ round++; c.sfx("mile"); if(round >= RN) c.end(true, lives * 100 + c.stage * 50); else { phase = 2; c.wait(newRound, 900); } } }
                else{ lives--; c.sfx("off"); v.shake(.3); v.pop(p[0], 2, p[1], "✕", "#ff8080"); c.hud(undefined, "❤ " + lives); if(lives <= 0) c.end(false); }
            })));
            newRound();
            c.dbg = () => ({phase, answer: phase === 1 ? answer(idx) : -1, show});
            c.loop((dt) => {
                if(phase === 0){ left -= dt; if(left <= 0){ phase = 1; msg.textContent = (rev ? c.T(["逆の順で！", "Reverse order!", "倒序！", "거꾸로!"]) + " " : "") + "？".repeat(n); row.style.visibility = "visible"; } }
                v.begin();
                v.box(0, -.3, 0, 8, .5, 4.6, "#8a5a3a"); v.box(0, -.03, 0, 7.6, .06, 4.2, "#c9a271");
                v.box(0, 2, -2.6, 7, 4, .15, "#efe2c4"); v.ball(1.9, 2.9, -2.45, 1.2, 1.2, .1, "#ffcf6a", {e: .6});
                for(let i = 0; i < n; i++){
                    const p = pos(i); v.shadow(p[0], p[1], .8); v.tub(p[0], .3, p[1], .74, .6, .74, "#4f7fc4", {rx: Math.PI}); v.cyl(p[0], .58, p[1], .5, .05, .5, "#27406a");
                    const seen = phase === 0 ? tgt[i] : i < idx ? answer(i) : -1;
                    if(seen >= 0) PBG.d3.M.flower(v, p[0], .5, p[1], seen, 1.05); else v.label(p[0], 1.05, p[1], "？", {size: 22, color: "#fff2c0"});
                    v.label(p[0], .12, p[1] + .45, String(phase === 0 || !rev ? i + 1 : n - i), {size: 11});
                }
                if(phase === 0) v.hud2d = (o) => { o.fillStyle = "rgba(255,255,255,.25)"; o.fillRect(20, 12, 320, 8); o.fillStyle = "#ffd86b"; o.fillRect(20, 12, 320 * Math.max(0, left / show), 8); }; else v.hud2d = null;
                v.end(dt);
            });
        }});

    // ===== 7. ARE株主：ニュースを ヒントに 20日で ふやす（ぜんぶ ゲームの中の お金です）=====
    G.push({id: "kabunushi", max: 20, icon: "📈", n: ["ARE株主 〜株主ゲーム〜", "ARE Shareholder: Stock Game", "ARE股东 〜股票游戏〜", "ARE 주주 〜주식 게임〜"],
        d: ["ゲームのお金で4つの会社の株を売り買い。20日で目標を超えよう。", "Trade 4 fictional companies with game money. Beat the target in 20 days.", "用游戏币买卖4家虚构公司的股票，20天内达成目标。", "게임 머니로 가상 회사 4곳의 주식을 거래해 20일 안에 목표를 넘기세요."],
        how: ["ニュースが出た会社の株を「全部買う」、次の日に「全部売る」が基本。ニュースはときどき外れる。ゲームの中だけのお金（本物のお金ではありません）。", "Buy the company in the news, sell the next day. News is sometimes wrong. Game money only.", "买新闻里的公司，第二天卖出。新闻偶尔不准。仅限游戏内货币。", "뉴스에 나온 회사를 사서 다음 날 팔아요. 뉴스는 가끔 틀려요. 게임 머니예요."],
        start(c){
            const CO = [["ARE堂", "ARE-do"], ["ソラ運輸", "Sora Transport"], ["ミドリ農園", "Midori Farm"], ["ホシ電機", "Hoshi Electric"]], COL = ["#ff8a5c", "#4aa8ff", "#57c46a", "#b58bff"], D = 20;
            let day = 0, cash = 1000; const price = [100, 80, 60, 120], own = [0, 0, 0, 0], tr = [0, 0, 0, 0], shown = price.slice(); const target = 1080 + c.stage * 24, acc = Math.max(.72, .93 - c.stage * .012);
            const v = c.view({w: 360, h: 260, sky: ["#6fb8ff", "#d8f0ff"], eye: [0, 5.4, 10.5], at: [0, 1.6, 0]});
            const box = el("div", "font-size:.9em"); const msg = el("div", ""); msg.className = "pbg-msg"; c.host.append(msg, box);
            const worth = () => cash + own.reduce((a, q, i) => a + q * price[i], 0);
            let tip = {i: 0, up: true};
            const news = () => { const i = Math.floor(c.rng() * 4), up = c.rng() < .62, ok = c.rng() < acc; tr.fill(0); tr[i] = (up ? 1 : -1) * (ok ? 1 : -1); tip = {i, up}; return c.T(["📰 " + CO[i][0] + (up ? " にいいニュース！" : " に悪いニュース…"), "📰 " + CO[i][1] + (up ? ": good news!" : ": bad news…"), "📰 " + CO[i][0] + (up ? " 有好消息！" : " 有坏消息……"), "📰 " + CO[i][0] + (up ? " 호재!" : " 악재…")]); };
            let nw = news();
            const buy = (i, q) => { const k = Math.min(q, Math.floor(cash / price[i])); if(k > 0){ cash -= k * price[i]; own[i] += k; c.sfx("sel"); paint(); } };
            const sell = (i, q) => { const k = Math.min(q, own[i]); if(k > 0){ cash += k * price[i]; own[i] -= k; c.sfx("tap"); paint(); } };
            const next = () => {
                day++; const before = worth(); for(let i = 0; i < 4; i++){ const ch = (c.rng() - .5) * .1 + tr[i] * (.09 + c.rng() * .05); price[i] = Math.max(10, price[i] * (1 + ch)); }
                const diff = worth() - before; if(Math.round(diff)){ v.pop(0, 3.4, 0, (diff > 0 ? "+" : "") + Math.round(diff), diff > 0 ? "#2cc35f" : "#ff5a5a"); c.sfx(diff > 0 ? "hi" : "off"); }
                if(day >= D){ c.end(worth() >= target, Math.round(worth())); return; } nw = news(); paint();
            };
            const paint = () => {
                c.hud(c.T(["日", "Day", "第", "일"]) + " " + day + "/" + D, "💰 " + Math.round(worth()) + " / " + target); msg.innerHTML = nw; box.innerHTML = "";
                CO.forEach((co, i) => { const r = el("div", "display:flex;flex-wrap:wrap;gap:4px;align-items:center;justify-content:flex-end;margin:4px 0"); r.innerHTML = "<span style='flex:1 1 6em;border-left:6px solid " + COL[i] + ";padding-left:6px'>" + c.esc(c.T(co)) + "<br><small>¥" + Math.round(price[i]) + "　×" + own[i] + "</small></span>";
                    r.append(btn(c.T(["買う", "Buy", "买", "사기"]), () => buy(i, 1)), btn(c.T(["全部買う", "Max", "全买", "전부"]), () => buy(i, 1e9)), btn(c.T(["全部売る", "Sell all", "全卖", "전부 팔기"]), () => sell(i, 1e9))); r.querySelectorAll("button").forEach((b) => { b.style.cssText += ";white-space:nowrap;min-height:36px;padding:6px 8px"; }); box.appendChild(r); });
                box.appendChild(btn(c.T(["次の日 ▶", "Next day ▶", "下一天 ▶", "다음 날 ▶"]), next, "margin-top:8px;padding:10px 18px;font:inherit;border-radius:10px;width:100%"));
            };
            paint();
            c.dbg = () => ({tip, cash, price: price.slice(), own: own.slice(), day, target, buy, sell, next});
            c.loop((dt) => {
                v.begin(); v.box(0, -.25, 0, 11, .5, 6, "#6ec06a"); v.box(0, .02, 1.6, 11, .04, 1.1, "#9aa0b0");
                for(let i = 0; i < 4; i++){
                    shown[i] += (price[i] - shown[i]) * Math.min(1, dt * 5);
                    const x = (i - 1.5) * 1.75, h = Math.max(.3, Math.min(3.8, shown[i] / 90));
                    v.box(x, h / 2, 0, 1.1, h, 1, COL[i]); v.cone(x, h + .25, 0, 1.55, .5, 1.45, "#33406a", {ry: .78});
                    for(let k = 0; k < Math.floor(h * 2); k++) v.box(x, .3 + k * .5, .51, .7, .18, .04, (k + i) % 3 ? "#fff6b8" : "#8fd6ff", {e: .6});
                    v.label(x, h + .9, 0, "¥" + Math.round(price[i]), {size: 13}); v.label(x, .15, 1.5, c.T(CO[i]).slice(0, 7), {size: 11});
                    if(tip.i === i) v.label(x, h + 1.35 + Math.sin(v.time * 5) * .08, 0, tip.up ? "▲" : "▼", {size: 22, color: tip.up ? "#2cff7a" : "#ff6a6a"});
                }
                PBG.d3.M.hero(v, -4, 0, 1.6, {walk: true, ry: 1.57, s: .8}); PBG.d3.M.tree(v, 4.2, 0, -1, 1.1); PBG.d3.M.tree(v, -4.4, 0, -1.4, .9);
                v.end(dt);
            });
        }});

    // ===== 8. AREつり：タイミングよく リールを まく =====
    G.push({id: "fishing", max: 20, icon: "🎣", n: ["AREつり 〜湖の大会〜", "ARE Fishing: Lake Tournament", "ARE钓鱼 〜湖畔大赛〜", "ARE 낚시 〜호수 대회〜"],
        d: ["当たりのタイミングでタップ。時間内にノルマの魚を釣ろう。", "Tap at the right moment and catch the target number of fish in time.", "抓准时机点击，在限时内钓到目标数量的鱼。", "타이밍에 맞춰 탭! 제한 시간 안에 목표 마리를 낚으세요."],
        how: ["揺れる ● が緑のところに来たらタップ（スペースキーもOK）。先のステージでは緑が動くよ。", "Tap when the ● is inside the green zone (Space works too). Later the zone moves.", "当● 进入绿色区域时点击（空格键也可）。后面关卡绿区会移动。", "● 이 초록 구간에 들어오면 탭 (스페이스도 가능). 뒤로 갈수록 초록 구간이 움직여요."],
        start(c){
            const W = 360, need = 3 + Math.floor(c.stage * .7); let tl = 40 + c.stage * 2, caught = 0, ph = 0, zw = Math.max(58, 100 - c.stage * 2.2), zx = 150, zv = c.stage >= 9 ? 14 + (c.stage - 9) * 3 : 0; const om = 2.5 + c.stage * .13; let jump = 0, jcol = "#ff9a5c", cool = 0, splash = 0;
            const v = c.view({w: W, h: 320, sky: ["#2d5d9a", "#9fd4ff"], eye: [0, 5, 9], at: [0, .4, -.6]});
            const COL = ["#ff9a5c", "#ffd166", "#7ad7ff", "#c58bff", "#8be28a", "#ff7a9c"];
            const fish = Array.from({length: 7}, (_, i) => ({x: c.rng() * 8 - 4, z: c.rng() * 3.4 - 2.6, v: (.4 + c.rng() * .8) * (i % 2 ? 1 : -1), c: COL[i % 6], s: .7 + c.rng() * .5}));
            const mx = () => 20 + (Math.sin(ph) * .5 + .5) * (W - 40);
            const hit = () => {
                if(cool > 0) return; cool = .18; const x = mx();
                if(x >= zx && x <= zx + zw){ caught++; jump = 1; jcol = COL[Math.floor(c.rng() * 6)]; splash = 1; c.sfx("hi"); v.burst(1.2, 0, .3, ["#cfeeff", "#ffffff"], 16); v.pop(1.2, 1.6, .3, "+1", "#ffe27a"); zx = 24 + c.rng() * (W - 48 - zw); if(zv) zv = Math.abs(zv) * (c.rng() < .5 ? -1 : 1); if(caught >= need) c.end(true, caught * 100 + Math.round(tl) * 5); }
                else{ tl -= 2; c.sfx("off"); v.pop(1.2, 1.2, .3, c.T(["逃げた…", "Missed…", "跑了…", "놓쳤다…"]), "#cfd8ff"); }
            };
            c.press = (k) => { if(k === " " || k === "Enter") hit(); }; c.on(v.canvas, "pointerdown", hit);
            c.dbg = () => ({x: mx(), zx, zw, vx: Math.cos(ph) * om * (W - 40) / 2, hit});
            c.loop((dt) => {
                tl -= dt; ph += dt * om; cool -= dt; splash -= dt; if(zv){ zx += zv * dt; if(zx < 20){ zx = 20; zv = Math.abs(zv); } if(zx > W - 20 - zw){ zx = W - 20 - zw; zv = -Math.abs(zv); } }
                v.begin();
                v.box(0, -1.6, -1, 12, .4, 8, "#1f5a6e");
                fish.forEach((f) => { f.x += f.v * dt; if(f.x > 4.6) f.v = -Math.abs(f.v); if(f.x < -4.6) f.v = Math.abs(f.v); PBG.d3.M.fish(v, f.x, -.75, f.z, f.s, f.c, {ry: f.v > 0 ? 0 : Math.PI}); });
                v.box(-3.4, .12, 1.6, 2.6, .16, 1.6, "#9a6a3a"); [-4.5, -2.3].forEach((x) => [1, 2.2].forEach((z) => v.cyl(x, -.4, z, .18, 1.1, .18, "#6b4a2a")));
                PBG.d3.M.hero(v, -3.1, .2, 1.5, {ry: 1.2, s: 1, floor: .2});
                v.cyl(-2, 1.35, 1.2, .07, 2.6, .07, "#c9a36a", {rz: -1.05}); v.box(1.2 - .02, 1.0, .3, .02, 2.0, .02, "#ffffff", {rz: .0, a: .7});
                const bob = Math.sin(v.time * 3) * .06 - (splash > 0 ? splash * .3 : 0); v.ball(1.2, .08 + bob, .3, .3, .3, .3, "#ff5a5a"); v.ball(1.2, .24 + bob, .3, .2, .2, .2, "#ffffff");
                for(let i = 0; i < 3; i++){ const r = ((v.time * .6 + i / 3) % 1); v.cyl(1.2, .02, .3, r * 2, .01, r * 2, "#dff4ff", {a: (1 - r) * .25}); }
                if(jump > 0){ jump -= dt * 1.1; const k = 1 - jump; PBG.d3.M.fish(v, 1.2 - k * 3.6, .2 + Math.sin(k * Math.PI) * 2.6, .5 + k, 1.5, jcol, {rz: (k - .5) * -2}); }
                PBG.d3.M.tree(v, -4.6, 0, -4, 1.4); PBG.d3.M.tree(v, 4.4, 0, -4.2, 1.7); PBG.d3.M.tree(v, 3, 0, -4.8, 1.1);
                v.box(0, -.05, -5.2, 12, .3, 2, "#5cae63");
                v.box(0, -.02, -1, 11.6, .02, 6.6, "#3fa7e0", {a: .42});
                v.hud2d = (o) => { o.fillStyle = "rgba(10,20,45,.85)"; o.fillRect(14, 276, W - 28, 30); o.fillStyle = "#223"; o.fillRect(20, 281, W - 40, 20); o.fillStyle = "#3ddc84"; o.fillRect(zx, 281, zw, 20); o.fillStyle = "#fff"; o.beginPath(); o.arc(mx(), 291, 9, 0, 7); o.fill(); };
                v.end(dt);
                c.hud("⏱ " + Math.max(0, Math.ceil(tl)), "🐟 " + caught + "/" + need); if(tl <= 0) c.end(false);
            });
        }});

    G.push({id: "ranch", icon: "⏳", n: "ranch", d: "", how: "", ph: 1});
    // ===== 10. AREラン：とびこえながら はしる =====
    G.push({id: "runner", max: 20, icon: "🏃", n: ["AREラン 〜飛び越えダッシュ〜", "ARE Run: Hurdle Dash", "ARE跑酷 〜跨越冲刺〜", "ARE 런 〜장애물 달리기〜"],
        d: ["タップでジャンプしてブロックをよけながらゴールまで走ろう。", "Jump over blocks and run to the goal.", "点击跳跃，躲避方块冲向终点。", "탭으로 점프해 블록을 피하며 골인!"],
        how: ["タップ／スペース／↑ でジャンプ。空中でもう一回押すと2段ジャンプ。ハートが0になるとおしまい。", "Tap / Space / Up to jump, press again in the air to double-jump. Run out of hearts and it's over.", "点击/空格/↑跳跃，空中再按可二段跳。爱心归零即结束。", "탭/스페이스/↑ 점프, 공중에서 한 번 더 2단 점프. 하트가 0이면 끝."],
        start(c){
            const W = 360, goal = 1100 + c.stage * 300; let x = 0, y = 0, vy = 0, sp = 150 + c.stage * 9, obs = [], coins = [], nx = 340, jumps = 0, hp = c.stage >= 11 ? 3 : 2, inv = 0, got = 0;
            const v = c.view({w: W, h: 270, sky: c.stage > 10 ? ["#2a2456", "#ff9a7a"] : ["#4aa0ee", "#d5f1ff"], eye: [-.6, 3.4, 9.6], at: [1, 1.5, 0]});
            const jump = () => { if(jumps < 2){ vy = jumps === 0 ? -430 : -380; jumps++; c.sfx("tap"); } };
            c.press = (k) => { if(k === " " || k === "ArrowUp" || k === "w") jump(); }; c.on(v.canvas, "pointerdown", jump);
            const fill = () => { while(nx < x + 700){
                const tall = c.stage >= 6 && c.rng() < Math.min(.45, c.stage * .022), h = tall ? 46 + c.rng() * 12 : 24 + c.rng() * 18, w = 22 + c.rng() * (8 + c.stage * .8);
                if(nx < goal - 80) obs.push({x: nx, w, h, hit: 0});
                const gap = sp * .72 + Math.max(70, 175 - c.stage * 5) + c.rng() * 130; if(c.rng() < .7) coins.push({x: nx + w + gap * .45, y: 30 + c.rng() * 70, got: 0});
                nx += w + gap;
            } };
            fill();
            c.dbg = () => ({x, y, vy, sp, jumps, obs, hp, jump});
            const X = (wx) => (wx - x - 105) / 42;
            c.loop((dt) => {
                x += sp * dt; sp += dt * 2; inv -= dt; vy += 1200 * dt; y += vy * dt; if(y >= 0){ y = 0; vy = 0; jumps = 0; }
                fill(); obs = obs.filter((o) => o.x + o.w > x - 200); coins = coins.filter((k) => !k.got && k.x > x - 100);
                const px = x + 14, hgt = -y;
                for(const o of obs){ if(!o.hit && px + 10 > o.x && px - 10 < o.x + o.w && hgt < o.h - 5){ o.hit = 1; if(inv <= 0){ hp--; inv = 1.1; v.shake(.4); c.sfx("off"); v.burst(X(px), .8, 0, ["#ff6a6a", "#ffd86b"], 12); if(hp <= 0) return c.end(false); } } }
                for(const k of coins){ if(!k.got && Math.abs(k.x - px) < 18 && Math.abs(k.y - (hgt + 22)) < 30){ k.got = 1; got++; c.sfx("sel"); v.pop(X(k.x), k.y / 42 + .4, 0, "+1", "#ffe27a"); } }
                v.begin();
                v.box(0, -.3, 0, 22, .6, 3, "#6ec06a"); v.box(0, .01, 0, 22, .02, 1.6, "#d9b985");
                for(let i = -6; i < 8; i++){ const tx = i * 3.1 - ((x / 42) % 3.1); v.box(tx, .025, 0, .5, .02, 1.6, "#c9a671"); PBG.d3.M.tree(v, i * 3.6 - ((x / 90) % 3.6), 0, -2.4 - (i & 1), 1.1 + (i & 1) * .4); PBG.d3.M.house(v, i * 7.3 - ((x / 130) % 7.3) + 2, 0, -5.4, 1.1, ["#ffe4c0", "#d8ecff", "#ffdbe6"][(i + 9) % 3], ["#e0605a", "#4d7fc0", "#8a5ac0"][(i + 9) % 3]); }
                obs.forEach((o) => { const cx = X(o.x + o.w / 2), h = o.h / 42, w = o.w / 42; v.box(cx, h / 2, 0, w, h, 1, o.hit ? "#8a6a6a" : o.h > 44 ? "#b05ad6" : "#e8584a"); v.box(cx, h + .02, 0, w + .08, .08, 1.08, "#ffd86b"); });
                coins.forEach((k) => v.cyl(X(k.x), k.y / 42, 0, .4, .08, .4, "#ffd23a", {rx: Math.PI / 2, ry: v.time * 5, e: .5}));
                const gx = X(goal); if(gx < 12){ v.cyl(gx, 1.6, -.9, .14, 3.2, .14, "#ffffff"); v.box(gx + .5, 2.9, -.9, 1, .6, .06, "#ff5a7a"); v.star(gx, 3.6, -.9, .8, "#ffe27a", {ry: v.time * 3, e: .7}); }
                if(inv <= 0 || Math.floor(inv * 10) % 2) PBG.d3.M.hero(v, X(px), hgt / 42, 0, {ry: 1.57, walk: hgt < 1, floor: 0, s: 1.05});
                v.label(X(px), hgt / 42 + 2.1, 0, "❤".repeat(Math.max(0, hp)), {size: 13, color: "#ff7a9c"});
                v.hud2d = (o) => { o.fillStyle = "rgba(0,0,0,.35)"; o.fillRect(40, 10, W - 80, 8); o.fillStyle = "#ffd86b"; o.fillRect(40, 10, (W - 80) * Math.min(1, x / goal), 8); };
                v.end(dt);
                c.hud(Math.floor(x / 10) + " m　🪙" + got, "🏁 " + Math.floor(goal / 10) + " m"); if(x >= goal) c.end(true, Math.floor(x / 10) + got * 30 + hp * 100);
            });
        }});
})();
