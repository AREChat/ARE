"use strict";
// ===== すれ違いタウン ミニゲーム 1〜5：ARE伝説／AREパズル／ARE戦国／ARE迷宮／AREシューティング =====
(function(){
    const PBG = window.PBG = window.PBG || {games: []}, G = PBG.games;
    const el = (tag, css, html) => { const e = document.createElement(tag); if(css) e.style.cssText = css; if(html !== undefined) e.innerHTML = html; return e; };
    const btn = (label, fn, cls) => { const b = el("button", ""); b.type = "button"; b.innerHTML = label; if(cls) b.className = cls; b.addEventListener("click", fn); return b; };

    // ===== 1. ARE伝説（ヒーローの ぼうけん）：ARE オリジナルの ぜんこく じけん ものがたり。 まちの なまえ・ひとの なまえは すべて ARE の せかいの ものです =====
    //   10ステージ＝10の まち。 はなしを よむ → すいり（なぞ）で せめる／たたかう で たおす。 なかま（NPC）を つれていくと こうげきが つよくなる。
    const ST = [
        {t: ["ユキノ町", "Yukino Town"], story: ["ゆきの 町に ついた ヒーローと ミカ。 まちの ほうそうが 「ちゃいろの サンダルの 女の人が まいごです」と つたえて いる。", "ふたりは 女の人を みつけたが、よるに さらわれて しまった。 ゆかには なぞの にっきが おちていた。"], q: ["にっきには「かれは ほかの ひとと あそんで いた」と ある。 はんにんは？", "The diary says “he played around with others.” Who did it?"], c: [["こんやくしゃ リョウタ", "Fiancé Ryota"], ["ミカ", "Mika"], ["まちの ほうそう", "Town radio"]], a: 0, e: ["こんやくしゃ リョウタ", "Ryota"]},
        {t: ["リンゴ村", "Ringo Village"], story: ["リンゴを たべに きた ふたり。 のうかで おてつだい をして とまる ことに。 ゆうごはんの あと、みんな ぐっすり ねむって しまった。", "あさ、 おかねの はこが なくなって いた！"], q: ["ゆうごはんで やさいジュースを のまなかった ひとは？", "Who did NOT drink the vegetable juice at dinner?"], c: [["あにき", "The elder brother"], ["おじさん", "The uncle"], ["いもうと", "The younger sister"]], a: 0, e: ["あにき", "Elder brother"]},
        {t: ["ワンコ町", "Wanko Town"], story: ["おそばの おみせで わんこそばを たいけん。 おみせを でると、 むらの おとこが あわてて いえを とびだして いった。", "おそばやの ひでんの レシピノートが ぬすまれた という。"], q: ["レシピノートを もちだせる ひとは？", "Who could take the recipe notebook?"], c: [["おみせの ぬしの おとうと", "The owner's younger brother"], ["とおりすがりの ネコ", "A passing cat"], ["ヒーロー", "Hero"]], a: 0, e: ["おとうと", "The brother"]},
        {t: ["ギュウタン町", "Gyutan Town"], story: ["やきにくの いいにおいの まち。 たべていると おとうさんが「だれだ！」と おどろいた。 こうこうせいの たんていと しると おうえんして くれた。", "でも おみせの ひみつの タレが ひとびんだけ きえて いる。"], q: ["タレの びんを もちだしたのは？", "Who took the sauce bottle?"], c: [["あたらしい アルバイト", "The new part-timer"], ["おとうさん", "The father"], ["ミカ", "Mika"]], a: 0, e: ["アルバイトの おとこ", "The part-timer"]},
        {t: ["ナマハ村", "Namaha Village"], story: ["おまつりの おめんを みに きた ふたり。 おかあさんが「あけみが まいごなの」と なきそうな かおで はなしかけて きた。", "かわの ちかくで あしあとと おとしものを みつけた。"], q: ["あしあとは どこへ つづいて いる？", "Where do the footprints lead?"], c: [["おじいさんの いえ", "Grandpa's house"], ["うみ", "The sea"], ["やま", "The mountain"]], a: 0, e: ["うそつき おじさん", "Liar uncle"]},
        {t: ["チェリー町", "Cherry Town"], story: ["おいしそうな さくらんぼを かった ふたり。 5000えんの さいこうきゅう！ こうえんで たべていると、 となりの ベンチで さわぎが おきた。", "「わたしの さくらんぼが ない！」"], q: ["さくらんぼの ねだんを しって いたのは？", "Who knew the price of the cherries?"], c: [["さっき ならんで いた ひと", "The person in line earlier"], ["ヒーロー", "Hero"], ["ハト", "A pigeon"]], a: 0, e: ["ならんで いた ひと", "The person in line"]},
        {t: ["キタカタ町", "Kitakata Town"], story: ["ラーメンで おなかいっぱい。 ちかくの がっこうを のぞいたら、 トイレで ひとが たおれて いた！", "ガスの におい。 だれかが わざと バルブを あけたらしい。"], q: ["バルブを あけられる ひとは？", "Who could open the valve?"], c: [["そうじの おじさん", "The janitor"], ["こうちょうせんせい", "The principal"], ["そとの ひと", "An outsider"]], a: 0, e: ["そうじの おじさん", "Janitor"]},
        {t: ["ミズノ池", "Mizuno Pond"], story: ["まちを なおす ボランティアに さんか。 いけの みずを ぬいて ごみを ひろって いると、 ふるい きんこが でて きた。", "なかには ひとの なまえが かかれた めいぼが…。"], q: ["きんこに ふれた ことが あるのは？", "Who has touched the safe before?"], c: [["いけの かんりにん", "The pond keeper"], ["ヒーロー", "Hero"], ["ボランティアの ひと", "A volunteer"]], a: 0, e: ["いけの かんりにん", "Pond keeper"]},
        {t: ["シカ公園", "Shika Park"], story: ["シカが たくさん いる こうえん。 かかりいんは「おこらせないでね」と いったのに、 ヒーローは シカを おこらせて しまった！", "シカせんべいの はこが ごっそり きえて いる。"], q: ["せんべいを ぬすめるのは？", "Who could steal the crackers?"], c: [["うりばの てんいん", "The shop clerk"], ["シカ", "A deer"], ["ミカ", "Mika"]], a: 0, e: ["てんいん", "Clerk"]},
        {t: ["ヤキモノ町", "Yakimono Town"], story: ["やきものを つくりに きた ふたり。 しゃちょうは「きみたちは だれだ？」と ふしぎそう。 そのとき こうじょうの おくで ものおとが した。", "いちばん たかい つぼが われて いた。"], q: ["つぼを われた ままに して かくしたのは？", "Who hid the broken jar?"], c: [["しゃちょう", "The president"], ["ヒーロー", "Hero"], ["ミカ", "Mika"]], a: 0, e: ["しゃちょう", "The president"]}
    ];
    PBG.addSub({id: "legend", icon: "📜", n: ["ARE伝説 〜ヒーローの ぼうけん〜", "ARE Legend: Hero's Adventure", "ARE传说 〜英雄的冒险〜", "ARE 전설 〜히어로의 모험〜"],
        d: ["ぜんこくの じけんを かいけつする かんたんRPG。 すれちがった NPCを なかまに できる。", "A simple RPG about solving cases across the land. Take NPC friends along.", "解决各地事件的简易RPG，可带上NPC做伙伴。", "전국의 사건을 해결하는 간단한 RPG. NPC를 동료로 데려갈 수 있어요."],
        how: ["はなしを よんで、「すいり」で なぞを とくか「たたかう」で はんにんに せまろう。 なかまが いると つよいよ。", "Read the story, then use Deduce or Fight. Party members make you stronger.", "读故事后，用“推理”或“战斗”接近真相。有伙伴更强。", "이야기를 읽고 ‘추리’나 ‘싸우기’로 범인을 몰아붙이세요. 동료가 있으면 더 강해요."],
        start(c){
            const S = ST[c.stage - 1], T = c.T, party = c.party, pw = party.reduce((a, p) => a + p.pow, 0), host = c.host;
            let hp = 30 + c.stage * 5 + pw * 3, mhp = hp, ehp = 18 + c.stage * 10, emax = ehp, guard = false, page = 0, over = false;
            const msg = el("div", "", ""); msg.className = "pbg-msg"; const bar = el("div", "font-size:.9em"); const cmds = el("div", ""); cmds.className = "pbg-row"; host.append(bar, msg, cmds);
            const ts = (a) => T(a);
            const paint = () => { bar.innerHTML = "❤ " + hp + "/" + mhp + "　👤 " + ts(S.e) + " ❤ " + Math.max(0, ehp) + "/" + emax + (party.length ? "　👥 " + party.map((p) => p.emo).join("") : ""); c.hud(ts(S.t), ""); };
            const say = (t) => { msg.innerHTML = t; };
            const story = () => {
                cmds.innerHTML = ""; paint();
                if(page < S.story.length){ say("📖 " + c.esc(S.story[page])); cmds.append(btn(T(["つぎへ ▶", "Next ▶", "继续 ▶", "다음 ▶"]), () => { page++; story(); })); return; }
                battle();
            };
            const enemyTurn = () => {
                if(ehp <= 0) return win();
                let d = 3 + Math.floor(c.stage * .7) + Math.floor(c.rng() * 4); if(guard){ d = Math.ceil(d / 2); guard = false; }
                hp -= d; say(msg.innerHTML + "<br>💥 " + c.esc(ts(S.e)) + ": -" + d + " HP"); paint();
                if(hp <= 0) return lose(); cmds.querySelectorAll("button").forEach((b) => b.disabled = false);
            };
            const win = () => { over = true; say("🎉 " + c.esc(ts(S.e)) + T([" を かいけつ！ じけん かいけつ！", " is caught! Case closed!", " 被抓住了！案件解决！", " 검거! 사건 해결!"])); cmds.innerHTML = ""; cmds.append(btn(T(["おわる", "Finish", "结束", "끝내기"]), () => c.end(true, hp * 10 + c.stage * 50))); };
            const lose = () => { over = true; say("💦 " + T(["ヒーローは たおれて しまった…", "Hero fell…", "英雄倒下了……", "히어로가 쓰러졌다…"])); cmds.innerHTML = ""; cmds.append(btn(T(["おわる", "Finish", "结束", "끝내기"]), () => c.end(false))); };
            const act = (k) => {
                if(over) return; cmds.querySelectorAll("button").forEach((b) => b.disabled = true);
                if(k === "atk"){ const d = 5 + Math.floor(c.rng() * 5) + pw; ehp -= d; say("⚔ " + T(["ヒーローの こうげき！ ", "Hero attacks! ", "英雄攻击！", "히어로의 공격! "]) + d + " " + T(["ダメージ", "damage", "伤害", "데미지"])); }
                else if(k === "grd"){ guard = true; say("🛡 " + T(["みを まもった", "Guarding", "防御", "방어"])); }
                else if(k === "deduce"){ deduce(); return; }
                paint(); wait(enemyTurn);
            };
            const wait = (f) => c.wait(f, 500);
            const deduce = () => {
                cmds.innerHTML = ""; say("🔍 " + c.esc(ts(S.q)));
                S.c.forEach((cc, i) => cmds.append(btn(c.esc(ts(cc)), () => {
                    cmds.innerHTML = "";
                    if(i === S.a){ const d = 14 + c.stage * 2 + pw; ehp -= d; say("💡 " + T(["せいかい！ あいての うそを みやぶった！ ", "Correct! You saw through the lie! ", "正确！识破了谎言！", "정답! 거짓말을 꿰뚫어 봤다! "]) + d); paint(); if(ehp <= 0) return win(); wait(() => { enemyTurn(); rebuild(); }); }
                    else{ say("💧 " + T(["ちがった…", "Wrong…", "不对……", "틀렸다…"])); paint(); wait(() => { enemyTurn(); rebuild(); }); }
                })));
            };
            const rebuild = () => { if(over) return; cmds.innerHTML = ""; cmds.append(btn("⚔ " + T(["たたかう", "Fight", "战斗", "싸우기"]), () => act("atk")), btn("🔍 " + T(["すいり", "Deduce", "推理", "추리"]), () => act("deduce")), btn("🛡 " + T(["ぼうぎょ", "Guard", "防御", "방어"]), () => act("grd"))); };
            const battle = () => { say("⚔ " + c.esc(ts(S.e)) + T([" が あらわれた！", " appears!", " 出现了！", " 이(가) 나타났다!"])); rebuild(); paint(); };
            story();
        }});

    // ===== 2. AREパズル（ロジックパズル）：すれちがいで あつめる 絵の ピースを かんせいさせる ぬりえパズル =====
    const PIC = [
        ["01010", "11111", "11111", "01110", "00100"], ["00100", "01110", "11111", "00100", "00100"], ["00100", "01110", "11111", "10101", "11111"], ["11110", "10011", "10011", "11110", "11111"],
        ["0011100", "0111110", "1101011", "1111111", "1011101", "0100010", "0011100"], ["0001000", "0011100", "0011100", "0111110", "0111110", "1111111", "1001001"], ["0000000", "0111110", "1111111", "1010111", "1111111", "0111110", "0000000"],
        ["10011001", "11111111", "11011011", "11111111", "01111110", "01111110", "00100100", "01100110"], ["00011000", "00111100", "01111110", "11111111", "01111110", "00011000", "00011000", "00111100"], ["01100110", "11111111", "11111111", "11111111", "01111110", "00111100", "00011000", "00011000"]
    ];
    const clue = (line) => { const o = []; let n = 0; for(const ch of line){ if(ch === "1") n++; else if(n){ o.push(n); n = 0; } } if(n) o.push(n); return o.length ? o : [0]; };
    PBG.addSub({id: "piece", icon: "🧩", n: ["AREパズル 〜ぬりえ ロジック〜", "ARE Puzzle: Logic Paint", "ARE拼图 〜涂色逻辑〜", "ARE 퍼즐 〜색칠 로직〜"],
        d: ["すうじの ヒントから かくれた 絵を ぬりだそう。", "Use the number hints to reveal the hidden picture.", "根据数字提示涂出隐藏的图画。", "숫자 힌트로 숨은 그림을 칠하세요."],
        how: ["すうじ＝つづけて ぬる マスの かず。 マスを タップで ぬる／もういちどで ×。 ぜんぶ あうと クリア。", "Numbers show runs of filled cells. Tap to fill, again for ×.", "数字表示连续涂格数。点击涂色，再点标×。", "숫자는 연속으로 칠할 칸 수. 탭하면 칠, 다시 탭하면 ×."],
        start(c){
            const P = PIC[c.stage - 1], n = P.length, rows = P.map(clue), cols = []; for(let x = 0; x < n; x++) cols.push(clue(P.map((r) => r[x]).join("")));
            const st = Array.from({length: n}, () => Array(n).fill(0)); let t0 = Date.now();
            const mx = Math.max(...cols.map((q) => q.length)), my = Math.max(...rows.map((q) => q.length)), cell = Math.floor(Math.min(34, 300 / (n + my)));
            const wrap = el("div", "display:grid;grid-template-columns:" + (my * 14) + "px repeat(" + n + "," + cell + "px);gap:2px;justify-content:center;font-size:11px"); c.host.appendChild(wrap);
            wrap.appendChild(el("div", ""));
            cols.forEach((q) => wrap.appendChild(el("div", "text-align:center;line-height:1.1;display:flex;flex-direction:column;justify-content:flex-end", q.join("<br>"))));
            const cells = [];
            rows.forEach((q, y) => { wrap.appendChild(el("div", "text-align:right;padding-right:4px;display:flex;align-items:center;justify-content:flex-end", q.join(" "))); for(let x = 0; x < n; x++){ const b = el("button", "height:" + cell + "px;border-radius:4px;font:inherit;padding:0"); b.type = "button"; b.addEventListener("click", () => { st[y][x] = (st[y][x] + 1) % 3; paint(); check(); }); wrap.appendChild(b); cells.push(b); } });
            const paint = () => { cells.forEach((b, i) => { const v = st[(i / n) | 0][i % n]; b.textContent = v === 2 ? "×" : ""; b.style.background = v === 1 ? "#ffd166" : "rgba(255,255,255,.12)"; }); };
            const check = () => { const sol = st.map((r) => r.map((v) => v === 1 ? "1" : "0").join("")); if(rows.every((q, y) => clue(sol[y]).join() === q.join()) && cols.every((q, x) => clue(sol.map((r) => r[x]).join("")).join() === q.join())){ const sec = Math.round((Date.now() - t0) / 1000); c.end(true, Math.max(10, 1000 - sec * 5 + c.stage * 20)); } };
            paint(); c.hud(c.T(["ぬって みよう", "Fill it in", "开始涂色", "칠해 보세요"]), n + "×" + n);
        }});

    // ---- 下の4つは あたらしい ほんたい（chat-passby-kassen / legend / piece / maze .js）が この じゅんばんに はいる ばしょ ----
    ["legend", "piece", "sengoku", "meikyu"].forEach((id) => G.push({id, icon: "⏳", n: id, d: "", how: "", ph: 1}));
    // ===== 5. AREシューティング：うちゅうの ゴミ（ロボット まとまり）を うちおとせ =====
    G.push({id: "shooting", icon: "🚀", n: ["AREシューティング 〜ほしぞら ぼうえい〜", "ARE Shooting: Star Defense", "ARE射击 〜星空防卫〜", "ARE 슈팅 〜별하늘 방어〜"],
        d: ["ゆびで うごかして じどうで うつ。 てきを たおして ほしを まもろう。", "Drag to move; your ship fires automatically.", "手指拖动飞船，自动射击，守护星球。", "손가락으로 움직이면 자동 발사. 적을 쓰러뜨려 별을 지켜요."],
        how: ["がめんを なぞって じぶんの きを うごかす（キーも OK）。 ノルマの かずを たおす。", "Drag across the screen to move (keys work too). Defeat the target number of enemies.", "在屏幕上拖动飞船（也可用键盘）。击败目标数量的敌人。", "화면을 끌어 이동(키보드도 가능). 목표 수만큼 적을 쓰러뜨리세요."],
        start(c){
            const W = 360, H = 480, cv = c.canvas(W, H), g = cv.getContext("2d"), rr = c.rng, S = c.stage;
            let px = W / 2, hp = 3 + c.party.length, kills = 0, need = 12 + S * 4, fire = 0, inv = 0, sp = 0; const bl = [], en = [], st = Array.from({length: 40}, () => [rr() * W, rr() * H, rr() * 2 + 1]);
            const E = ["👾", "🛸", "🤖", "☄️"];
            c.loop((dt) => {
                sp -= dt; fire -= dt; inv -= dt; const spd = 230 * dt;
                if(c.ptr.down) px += Math.max(-spd * 1.8, Math.min(spd * 1.8, c.ptr.x - px)); if(c.keys.ArrowLeft || c.keys.a) px -= spd; if(c.keys.ArrowRight || c.keys.d) px += spd; px = Math.max(16, Math.min(W - 16, px));
                if(fire <= 0){ fire = .22 - Math.min(.06, S * .005); bl.push({x: px, y: H - 56}); if(S >= 6){ bl.push({x: px - 10, y: H - 50}); bl.push({x: px + 10, y: H - 50}); } }
                if(sp <= 0 && kills + en.length < need + 4){ sp = Math.max(.35, .95 - S * .06); en.push({x: 20 + rr() * (W - 40), y: -20, v: 50 + S * 9 + rr() * 40, k: Math.floor(rr() * 3), t: 0, hp: S >= 8 && rr() < .3 ? 3 : 1}); }
                bl.forEach((b) => b.y -= 420 * dt); en.forEach((e) => { e.t += dt; e.y += e.v * dt; if(e.k === 1) e.x += Math.sin(e.t * 3) * 70 * dt; });
                for(const e of en) for(const b of bl) if(!b.d && Math.abs(e.x - b.x) < 18 && Math.abs(e.y - b.y) < 18){ b.d = 1; e.hp--; if(e.hp <= 0){ e.dead = 1; kills++; } }
                for(const e of en) if(!e.dead && inv <= 0 && Math.abs(e.x - px) < 20 && Math.abs(e.y - (H - 40)) < 22){ e.dead = 1; hp--; inv = 1; }
                for(let i = en.length - 1; i >= 0; i--) if(en[i].dead || en[i].y > H + 20){ if(!en[i].dead && en[i].y > H) { hp--; } en.splice(i, 1); }
                for(let i = bl.length - 1; i >= 0; i--) if(bl[i].d || bl[i].y < -10) bl.splice(i, 1);
                g.fillStyle = "#070b1c"; g.fillRect(0, 0, W, H); g.fillStyle = "#fff"; st.forEach((s) => { s[1] = (s[1] + s[2] * 30 * dt) % H; g.fillRect(s[0], s[1], s[2], s[2]); });
                g.font = "26px serif"; g.textAlign = "center"; g.textBaseline = "middle"; en.forEach((e) => g.fillText(E[e.k], e.x, e.y)); g.fillStyle = "#7df"; bl.forEach((b) => g.fillRect(b.x - 2, b.y - 8, 4, 12)); if(inv <= 0 || Math.floor(inv * 10) % 2) g.fillText("🚀", px, H - 40);
                c.hud("❤ " + hp, "🎯 " + kills + "/" + need);
                if(kills >= need) c.end(true, kills * 10 + hp * 50); else if(hp <= 0) c.end(false);
            });
        }});
})();
