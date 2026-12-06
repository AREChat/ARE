"use strict";
// ===== すれ違いタウン ミニゲーム 6〜10：ARE生け花／ARE株主／AREつり／AREカード／AREラン =====
(function(){
    const PBG = window.PBG = window.PBG || {games: []}, G = PBG.games;
    const el = (tag, css, html) => { const e = document.createElement(tag); if(css) e.style.cssText = css; if(html !== undefined) e.innerHTML = html; return e; };
    const btn = (label, fn, css) => { const b = el("button", css || ""); b.type = "button"; b.innerHTML = label; b.addEventListener("click", fn); return b; };

    // ===== 6. ARE生け花：見せられた かざりかたを おぼえて、おなじ じゅんばんに はなを さそう =====
    G.push({id: "ikebana", icon: "💐", n: ["ARE生け花 〜はなの いけかた〜", "ARE Ikebana: Flower Memory", "ARE插花 〜花的排列〜", "ARE 꽃꽂이 〜꽃 배열〜"],
        d: ["みせられた はなの ならびを おぼえて、おなじに さそう。", "Memorize the flower arrangement, then recreate it.", "记住花的排列，再原样插出来。", "보여 준 꽃 배열을 기억해 똑같이 꽂아요."],
        how: ["さいしょに ならびが すこしだけ みえる。 きえたら おなじ じゅんばんに はなを えらぶ。 まちがいは 3かいまで。", "The arrangement is shown briefly. After it hides, pick flowers in the same order. Up to 3 mistakes.", "排列短暂显示后消失，按相同顺序选花。最多错3次。", "배열이 잠깐 보인 뒤 사라져요. 같은 순서로 꽃을 고르세요. 실수는 3번까지."],
        start(c){
            const F = ["🌸", "🌻", "🌷", "🌹", "🌼", "💮"], n = 3 + Math.ceil(c.stage / 2), show = Math.max(1.2, 4 - c.stage * .25), RN = 3; let round = 0, lives = 3, tgt = [], idx = 0, phase = 0;
            const msg = el("div", "font-size:1.8em;text-align:center;min-height:2.4em;letter-spacing:4px"); msg.className = "pbg-msg"; const row = el("div", ""); row.className = "pbg-row"; c.host.append(msg, row);
            const newRound = () => { tgt = Array.from({length: n}, () => Math.floor(c.rng() * Math.min(F.length, 3 + Math.ceil(c.stage / 2)))); idx = 0; phase = 0; msg.textContent = tgt.map((k) => F[k]).join(" "); c.hud(c.T(["ラウンド", "Round", "回合", "라운드"]) + " " + (round + 1) + "/" + RN, "❤ " + lives); row.style.visibility = "hidden"; c.wait(() => { phase = 1; msg.textContent = "？ ".repeat(n).trim(); row.style.visibility = "visible"; }, show * 1000 * (n / 4)); };
            F.forEach((f, k) => row.appendChild(btn("<span style='font-size:1.8em'>" + f + "</span>", () => {
                if(phase !== 1) return; if(k === tgt[idx]){ idx++; msg.textContent = tgt.slice(0, idx).map((q) => F[q]).join(" ") + " " + "？ ".repeat(n - idx); if(idx >= n){ round++; if(round >= RN) c.end(true, lives * 100 + c.stage * 50); else { phase = 2; c.wait(newRound, 600); } } }
                else{ lives--; c.hud(undefined, "❤ " + lives); if(lives <= 0) c.end(false); }
            })));
            newRound();
        }});

    // ===== 7. ARE株主：ニュースを ヒントに 20日で ふやす（ぜんぶ ゲームの中の おかねです）=====
    G.push({id: "kabunushi", icon: "📈", n: ["ARE株主 〜かぶぬし ゲーム〜", "ARE Shareholder: Stock Game", "ARE股东 〜股票游戏〜", "ARE 주주 〜주식 게임〜"],
        d: ["ゲームの おかねで 4つの かいしゃの かぶを うりかい。 20日で もくひょうを こえよう。", "Trade 4 fictional companies with game money. Beat the target in 20 days.", "用游戏币买卖4家虚构公司的股票，20天内达成目标。", "게임 머니로 가상 회사 4곳의 주식을 거래해 20일 안에 목표를 넘기세요."],
        how: ["かう／うる ボタンで うりかい。 ニュースは あたるとは かぎらない。 ゲームの なかだけの おかね（ほんものの おかねでは ありません）。", "Buy/Sell with the buttons. News is not always right. Game money only — not real money.", "用按钮买卖。新闻不一定准确。仅限游戏内货币（不是真钱）。", "사기/팔기 버튼으로 거래. 뉴스가 항상 맞지는 않아요. 게임 속 돈일 뿐 실제 돈이 아니에요."],
        start(c){
            const CO = [["ARE堂", "ARE-do"], ["ソラ運輸", "Sora Transport"], ["ミドリ農園", "Midori Farm"], ["ホシ電機", "Hoshi Electric"]], D = 20; let day = 0, cash = 1000; const price = [100, 80, 60, 120], own = [0, 0, 0, 0], tr = CO.map(() => 0); const target = 1000 + 100 + c.stage * 60;
            const box = el("div", "font-size:.9em"); const msg = el("div", ""); msg.className = "pbg-msg"; c.host.append(msg, box);
            const worth = () => cash + own.reduce((a, q, i) => a + q * price[i], 0);
            const news = () => { const i = Math.floor(c.rng() * 4), up = c.rng() < .5, ok = c.rng() < Math.max(.5, .9 - c.stage * .04); tr.fill(0); tr[i] = (up ? 1 : -1) * (ok ? 1 : -1); return c.T(["📰 " + CO[i][0] + (up ? " に いい ニュース！" : " に わるい ニュース…"), "📰 " + CO[i][1] + (up ? ": good news!" : ": bad news…"), "📰 " + CO[i][0] + (up ? " 有好消息！" : " 有坏消息……"), "📰 " + CO[i][0] + (up ? " 호재!" : " 악재…")]); };
            let nw = news();
            const paint = () => {
                c.hud(c.T(["日", "Day", "第", "일"]) + " " + day + "/" + D, "💰 " + Math.round(worth()) + " / " + target); msg.innerHTML = nw; box.innerHTML = "";
                CO.forEach((co, i) => { const r = el("div", "display:flex;gap:6px;align-items:center;justify-content:space-between;margin:4px 0"); r.innerHTML = "<span style='flex:1'>" + c.esc(c.T(co)) + "<br><small>¥" + Math.round(price[i]) + "　×" + own[i] + "</small></span>"; r.appendChild(btn(c.T(["かう", "Buy", "买", "사기"]), () => { if(cash >= price[i]){ cash -= price[i]; own[i]++; paint(); } })); r.appendChild(btn(c.T(["うる", "Sell", "卖", "팔기"]), () => { if(own[i] > 0){ cash += price[i]; own[i]--; paint(); } })); box.appendChild(r); });
                box.appendChild(btn(c.T(["つぎの日 ▶", "Next day ▶", "下一天 ▶", "다음 날 ▶"]), () => {
                    day++; for(let i = 0; i < 4; i++){ const ch = (c.rng() - .5) * .14 + tr[i] * .1; price[i] = Math.max(10, price[i] * (1 + ch)); }
                    if(day >= D){ c.end(worth() >= target, Math.round(worth())); return; } nw = news(); paint();
                }, "margin-top:8px;padding:10px 18px;font:inherit;border-radius:10px"));
            };
            paint();
        }});

    // ===== 8. AREつり：タイミングよく リールを まく =====
    G.push({id: "fishing", icon: "🎣", n: ["AREつり 〜みずうみの たいかい〜", "ARE Fishing: Lake Tournament", "ARE钓鱼 〜湖畔大赛〜", "ARE 낚시 〜호수 대회〜"],
        d: ["あたりの タイミングで タップ。 じかんないに ノルマの さかなを つろう。", "Tap at the right moment and catch the target number of fish in time.", "抓准时机点击，在限时内钓到目标数量的鱼。", "타이밍에 맞춰 탭! 제한 시간 안에 목표 마리를 낚으세요."],
        how: ["ゆれる ● が 緑の ところに きたら タップ（スペースキーも OK）。", "Tap when the ● is inside the green zone (Space works too).", "当● 进入绿色区域时点击（空格键也可）。", "● 이 초록 구간에 들어오면 탭 (스페이스 키도 가능)."],
        start(c){
            const W = 360, H = 300, cv = c.canvas(W, H), g = cv.getContext("2d"), need = 3 + Math.floor(c.stage * .8) + c.stage % 2; let tl = 40 + c.stage * 2, caught = 0, ph = 0, zw = Math.max(26, 90 - c.stage * 7), zx = 150, sp = 1.4 + c.stage * .22, msg = "", mt = 0, bite = 0;
            const FISH = ["🐟", "🐠", "🐡", "🐙", "🐚", "🥾"];
            const hit = () => { const x = 20 + (Math.sin(ph) * .5 + .5) * (W - 40); if(x > zx && x < zx + zw){ caught++; msg = FISH[Math.floor(c.rng() * FISH.length)] + " ゲット！"; zx = 30 + c.rng() * (W - 60 - zw); if(caught >= need) c.end(true, caught * 100 + Math.round(tl) * 5); } else { msg = c.T(["にげられた…", "It got away…", "跑掉了……", "놓쳤다…"]); tl -= 2; } mt = 1; };
            c.press = (k) => { if(k === " " || k === "Enter") hit(); }; c.on(cv, "pointerdown", hit);
            c.loop((dt) => {
                tl -= dt; ph += dt * sp * 3; bite += dt;
                g.fillStyle = "#0e3a5c"; g.fillRect(0, 0, W, H); g.fillStyle = "#1b6ea3"; g.fillRect(0, 140, W, 160); g.font = "40px serif"; g.textAlign = "center"; g.fillText("🎣", 40, 60);
                g.fillStyle = "#223"; g.fillRect(20, 220, W - 40, 22); g.fillStyle = "#3ddc84"; g.fillRect(zx, 220, zw, 22); g.fillStyle = "#fff"; const x = 20 + (Math.sin(ph) * .5 + .5) * (W - 40); g.beginPath(); g.arc(x, 231, 9, 0, 7); g.fill();
                g.font = "30px serif"; g.fillText("🐟", 80 + (bite * 40) % 220, 180 + Math.sin(bite) * 12); if(mt > 0){ mt -= dt; g.font = "20px sans-serif"; g.fillStyle = "#fff"; g.fillText(msg, W / 2, 120); }
                c.hud("⏱ " + Math.ceil(tl), "🐟 " + caught + "/" + need); if(tl <= 0) c.end(false);
            });
        }});

    // ===== 9. AREカード：しんけいすいじゃく =====
    G.push({id: "memory", icon: "🃏", n: ["AREカード 〜しんけいすいじゃく〜", "ARE Cards: Memory Match", "ARE卡牌 〜翻牌配对〜", "ARE 카드 〜짝 맞추기〜"],
        d: ["おなじ 絵の カードを そろえよう。 かいすうに かぎりが あるよ。", "Match all the pairs within the move limit.", "在步数限制内配对所有相同图案。", "횟수 제한 안에 같은 그림을 모두 맞추세요."],
        how: ["カードを 2まい めくる。 おなじなら そのまま。 ちがえば もどる。", "Flip two cards. Matching pairs stay open.", "翻开两张牌，相同则保持翻开。", "카드를 두 장 뒤집어요. 같으면 그대로 열려 있어요."],
        start(c){
            const E = ["🍎", "🍌", "🍇", "🍓", "🍒", "🍑", "🍉", "🍍", "🥝", "🍋", "🥕", "🌽"], pairs = Math.min(12, 3 + c.stage), lim = pairs * 2 + 6 - Math.floor(c.stage / 2) + c.party.length * 2; let moves = 0, first = -1, lock = false, found = 0;
            const deck = []; for(let i = 0; i < pairs; i++){ deck.push(E[i], E[i]); } for(let i = deck.length - 1; i > 0; i--){ const j = Math.floor(c.rng() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
            const cols = deck.length <= 12 ? 4 : 6, grid = el("div", "display:grid;grid-template-columns:repeat(" + cols + ",1fr);gap:6px;max-width:360px;margin:6px auto"); c.host.appendChild(grid); const B = [];
            deck.forEach((e, i) => { const b = btn("❓", () => { if(lock || b.dataset.o) return; b.textContent = e; b.dataset.o = "1"; if(first < 0){ first = i; return; } moves++; const a = first; first = -1; c.hud("🔁 " + moves + "/" + lim, "✔ " + found + "/" + pairs);
                if(deck[a] === e){ found++; c.hud(undefined, "✔ " + found + "/" + pairs); if(found >= pairs) c.end(true, Math.max(0, lim - moves) * 20 + 200); } else { lock = true; c.wait(() => { B[a].textContent = "❓"; B[i].textContent = "❓"; delete B[a].dataset.o; delete b.dataset.o; lock = false; if(moves >= lim) c.end(false); }, 700); } if(moves >= lim && deck[a] === e && found < pairs) c.end(false); }, "font-size:1.7em;padding:10px 0;border-radius:10px"); B.push(b); grid.appendChild(b); });
            c.hud("🔁 0/" + lim, "✔ 0/" + pairs);
        }});

    // ===== 10. AREラン：とびこえながら はしる =====
    G.push({id: "runner", icon: "🏃", n: ["AREラン 〜とびこえ ダッシュ〜", "ARE Run: Hurdle Dash", "ARE跑酷 〜跨越冲刺〜", "ARE 런 〜장애물 달리기〜"],
        d: ["タップで ジャンプして ブロックを よけながら ゴールまで はしろう。", "Jump over blocks and run to the goal.", "点击跳跃，躲避方块冲向终点。", "탭으로 점프해 블록을 피하며 골인!"],
        how: ["タップ／スペース／↑ で ジャンプ。 ぶつかると おしまい。 きょりは メートル。", "Tap / Space / Up to jump. Hitting a block ends the run.", "点击/空格/↑跳跃，撞到方块就结束。", "탭/스페이스/↑로 점프. 부딪치면 끝."],
        start(c){
            const W = 360, H = 240, cv = c.canvas(W, H), g = cv.getContext("2d"), goal = 300 + c.stage * 120; let x = 0, y = 0, vy = 0, sp = 150 + c.stage * 12, obs = [], nx = 260, air = false;
            const jump = () => { if(!air){ vy = -430; air = true; } }; c.press = (k) => { if(k === " " || k === "ArrowUp" || k === "w") jump(); }; c.on(cv, "pointerdown", jump);
            c.loop((dt) => {
                x += sp * dt; sp += dt * 3; vy += 1200 * dt; y += vy * dt; if(y >= 0){ y = 0; vy = 0; air = false; }
                while(nx < x + W + 40){ obs.push({x: nx, w: 22 + c.rng() * 16, h: 24 + c.rng() * (18 + c.stage * 2)}); nx += 190 + c.rng() * 150 - Math.min(60, c.stage * 5); }
                obs = obs.filter((o) => o.x + o.w > x - 60);
                g.fillStyle = "#12203a"; g.fillRect(0, 0, W, H); g.fillStyle = "#2c5a2c"; g.fillRect(0, 190, W, 50); g.fillStyle = "#e66"; obs.forEach((o) => g.fillRect(o.x - x + 60, 190 - o.h, o.w, o.h)); g.font = "30px serif"; g.textAlign = "center"; g.fillText("🏃", 74, 190 + y - 4);
                for(const o of obs){ const ox = o.x - x + 60; if(ox < 90 && ox + o.w > 62 && 190 + y > 190 - o.h + 6){ c.end(false); return; } }
                c.hud(Math.floor(x / 10) + " m", "🏁 " + Math.floor(goal / 10) + " m"); if(x >= goal) c.end(true, Math.floor(x / 10) * 2 + 100);
            });
        }});
})();
