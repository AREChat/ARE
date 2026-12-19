"use strict";
// ===== すれ違いタウン ミニゲーム 1〜5：ARE伝説／AREパズル／ARE戦国／ARE迷宮／AREシューティング =====
(function(){
    const PBG = window.PBG = window.PBG || {games: []}, G = PBG.games;
    const el = (tag, css, html) => { const e = document.createElement(tag); if(css) e.style.cssText = css; if(html !== undefined) e.innerHTML = html; return e; };
    const btn = (label, fn, cls) => { const b = el("button", ""); b.type = "button"; b.innerHTML = label; if(cls) b.className = cls; b.addEventListener("click", fn); return b; };

    // ===== 1. ARE伝説（ヒーローの ぼうけん）：ARE オリジナルの ぜんこく じけん ものがたり。 まちの なまえ・ひとの なまえは すべて ARE の せかいの ものです =====
    //   10ステージ＝10の まち。 はなしを よむ → すいり（なぞ）で せめる／たたかう で たおす。 なかま（NPC）を つれていくと こうげきが つよくなる。
    const ST = [
        {t: ["ユキノ町", "Yukino Town"], story: ["雪の町に着いたヒーローとミカ。町の放送が「茶色のサンダルの女の人が迷子です」と伝えている。", "二人は女の人を見つけたが、夜にさらわれてしまった。床には謎の日記が落ちていた。"], q: ["日記には「彼はほかの人と遊んでいた」とある。犯人は？", "The diary says “he played around with others.” Who did it?"], c: [["婚約者リョウタ", "Fiancé Ryota"], ["ミカ", "Mika"], ["町の放送", "Town radio"]], a: 0, e: ["婚約者リョウタ", "Ryota"]},
        {t: ["リンゴ村", "Ringo Village"], story: ["リンゴを食べに来た二人。農家でお手伝いをして泊まることに。夕ごはんのあと、みんなぐっすり眠ってしまった。", "朝、お金の箱がなくなっていた！"], q: ["夕ごはんで野菜ジュースを飲まなかった人は？", "Who did NOT drink the vegetable juice at dinner?"], c: [["兄貴", "The elder brother"], ["おじさん", "The uncle"], ["妹", "The younger sister"]], a: 0, e: ["兄貴", "Elder brother"]},
        {t: ["ワンコ町", "Wanko Town"], story: ["おそばのお店でわんこそばを体験。お店を出ると、村の男があわてて家を飛び出して行った。", "おそば屋の秘伝のレシピノートが盗まれたという。"], q: ["レシピノートを持ち出せる人は？", "Who could take the recipe notebook?"], c: [["お店のぬしの弟", "The owner's younger brother"], ["通りすがりのネコ", "A passing cat"], ["ヒーロー", "Hero"]], a: 0, e: ["弟", "The brother"]},
        {t: ["ギュウタン町", "Gyutan Town"], story: ["焼き肉のいいにおいの町。食べているとお父さんが「誰だ！」と驚いた。高校生の探偵と知ると応援してくれた。", "でもお店の秘密のタレが一瓶だけ消えている。"], q: ["タレの瓶を持ち出したのは？", "Who took the sauce bottle?"], c: [["新しいアルバイト", "The new part-timer"], ["お父さん", "The father"], ["ミカ", "Mika"]], a: 0, e: ["アルバイトの男", "The part-timer"]},
        {t: ["ナマハ村", "Namaha Village"], story: ["お祭りのお面を見に来た二人。お母さんが「あけみが迷子なの」と泣きそうな顔で話しかけて来た。", "川の近くで足あとと落とし物を見つけた。"], q: ["足あとはどこへ続いている？", "Where do the footprints lead?"], c: [["おじいさんの家", "Grandpa's house"], ["海", "The sea"], ["山", "The mountain"]], a: 0, e: ["うそつきおじさん", "Liar uncle"]},
        {t: ["チェリー町", "Cherry Town"], story: ["おいしそうなさくらんぼを買った二人。5000円の最高級！公園で食べていると、隣のベンチで騒ぎが起きた。", "「わたしのさくらんぼがない！」"], q: ["さくらんぼの値段を知っていたのは？", "Who knew the price of the cherries?"], c: [["さっき並んでいた人", "The person in line earlier"], ["ヒーロー", "Hero"], ["ハト", "A pigeon"]], a: 0, e: ["並んでいた人", "The person in line"]},
        {t: ["キタカタ町", "Kitakata Town"], story: ["ラーメンでおなかいっぱい。近くの学校をのぞいたら、トイレで人が倒れていた！", "ガスのにおい。誰かがわざとバルブを開けたらしい。"], q: ["バルブを開けられる人は？", "Who could open the valve?"], c: [["掃除のおじさん", "The janitor"], ["校長先生", "The principal"], ["外の人", "An outsider"]], a: 0, e: ["掃除のおじさん", "Janitor"]},
        {t: ["ミズノ池", "Mizuno Pond"], story: ["町を直すボランティアに参加。池の水をぬいてごみを拾っていると、古い金庫が出て来た。", "中には人の名前が書かれた名簿が…。"], q: ["金庫に触れたことがあるのは？", "Who has touched the safe before?"], c: [["池の管理人", "The pond keeper"], ["ヒーロー", "Hero"], ["ボランティアの人", "A volunteer"]], a: 0, e: ["池の管理人", "Pond keeper"]},
        {t: ["シカ公園", "Shika Park"], story: ["シカがたくさんいる公園。係員は「怒らせないでね」と言ったのに、ヒーローはシカを怒らせてしまった！", "シカせんべいの箱がごっそり消えている。"], q: ["せんべいを盗めるのは？", "Who could steal the crackers?"], c: [["売り場の店員", "The shop clerk"], ["シカ", "A deer"], ["ミカ", "Mika"]], a: 0, e: ["店員", "Clerk"]},
        {t: ["ヤキモノ町", "Yakimono Town"], story: ["焼き物をつくりに来た二人。社長は「君たちは誰だ？」と不思議そう。そのとき工場のおくで物音がした。", "一番高いつぼが割れていた。"], q: ["つぼを割れたままにして隠したのは？", "Who hid the broken jar?"], c: [["社長", "The president"], ["ヒーロー", "Hero"], ["ミカ", "Mika"]], a: 0, e: ["社長", "The president"]}
    ];
    PBG.addSub({id: "legend", icon: "📜", n: ["ARE伝説 〜ヒーローの冒険〜", "ARE Legend: Hero's Adventure", "ARE传说 〜英雄的冒险〜", "ARE 전설 〜히어로의 모험〜"],
        d: ["全国の事件を解決する簡単RPG。すれちがったNPCを仲間にできる。", "A simple RPG about solving cases across the land. Take NPC friends along.", "解决各地事件的简易RPG，可带上NPC做伙伴。", "전국의 사건을 해결하는 간단한 RPG. NPC를 동료로 데려갈 수 있어요."],
        how: ["話を読んで、「推理」で謎をとくか「戦う」で犯人に迫ろう。仲間がいると強いよ。", "Read the story, then use Deduce or Fight. Party members make you stronger.", "读故事后，用“推理”或“战斗”接近真相。有伙伴更强。", "이야기를 읽고 ‘추리’나 ‘싸우기’로 범인을 몰아붙이세요. 동료가 있으면 더 강해요."],
        start(c){
            const S = ST[c.stage - 1], T = c.T, party = c.party, pw = party.reduce((a, p) => a + p.pow, 0), host = c.host;
            let hp = 30 + c.stage * 5 + pw * 3, mhp = hp, ehp = 18 + c.stage * 10, emax = ehp, guard = false, page = 0, over = false;
            const msg = el("div", "", ""); msg.className = "pbg-msg"; const bar = el("div", "font-size:.9em"); const cmds = el("div", ""); cmds.className = "pbg-row"; host.append(bar, msg, cmds);
            const ts = (a) => T(a);
            const paint = () => { bar.innerHTML = "❤ " + hp + "/" + mhp + "　👤 " + ts(S.e) + " ❤ " + Math.max(0, ehp) + "/" + emax + (party.length ? "　👥 " + party.map((p) => p.emo).join("") : ""); c.hud(ts(S.t), ""); };
            const say = (t) => { msg.innerHTML = t; };
            const story = () => {
                cmds.innerHTML = ""; paint();
                if(page < S.story.length){ say("📖 " + c.esc(S.story[page])); cmds.append(btn(T(["次へ ▶", "Next ▶", "继续 ▶", "다음 ▶"]), () => { page++; story(); })); return; }
                battle();
            };
            const enemyTurn = () => {
                if(ehp <= 0) return win();
                let d = 3 + Math.floor(c.stage * .7) + Math.floor(c.rng() * 4); if(guard){ d = Math.ceil(d / 2); guard = false; }
                hp -= d; say(msg.innerHTML + "<br>💥 " + c.esc(ts(S.e)) + ": -" + d + " HP"); paint();
                if(hp <= 0) return lose(); cmds.querySelectorAll("button").forEach((b) => b.disabled = false);
            };
            const win = () => { over = true; say("🎉 " + c.esc(ts(S.e)) + T([" を解決！事件解決！", " is caught! Case closed!", " 被抓住了！案件解决！", " 검거! 사건 해결!"])); cmds.innerHTML = ""; cmds.append(btn(T(["終わる", "Finish", "结束", "끝내기"]), () => c.end(true, hp * 10 + c.stage * 50))); };
            const lose = () => { over = true; say("💦 " + T(["ヒーローは倒れてしまった…", "Hero fell…", "英雄倒下了……", "히어로가 쓰러졌다…"])); cmds.innerHTML = ""; cmds.append(btn(T(["終わる", "Finish", "结束", "끝내기"]), () => c.end(false))); };
            const act = (k) => {
                if(over) return; cmds.querySelectorAll("button").forEach((b) => b.disabled = true);
                if(k === "atk"){ const d = 5 + Math.floor(c.rng() * 5) + pw; ehp -= d; say("⚔ " + T(["ヒーローの攻撃！ ", "Hero attacks! ", "英雄攻击！", "히어로의 공격! "]) + d + " " + T(["ダメージ", "damage", "伤害", "데미지"])); }
                else if(k === "grd"){ guard = true; say("🛡 " + T(["身を守った", "Guarding", "防御", "방어"])); }
                else if(k === "deduce"){ deduce(); return; }
                paint(); wait(enemyTurn);
            };
            const wait = (f) => c.wait(f, 500);
            const deduce = () => {
                cmds.innerHTML = ""; say("🔍 " + c.esc(ts(S.q)));
                S.c.forEach((cc, i) => cmds.append(btn(c.esc(ts(cc)), () => {
                    cmds.innerHTML = "";
                    if(i === S.a){ const d = 14 + c.stage * 2 + pw; ehp -= d; say("💡 " + T(["正解！相手のうそを見破った！ ", "Correct! You saw through the lie! ", "正确！识破了谎言！", "정답! 거짓말을 꿰뚫어 봤다! "]) + d); paint(); if(ehp <= 0) return win(); wait(() => { enemyTurn(); rebuild(); }); }
                    else{ say("💧 " + T(["違った…", "Wrong…", "不对……", "틀렸다…"])); paint(); wait(() => { enemyTurn(); rebuild(); }); }
                })));
            };
            const rebuild = () => { if(over) return; cmds.innerHTML = ""; cmds.append(btn("⚔ " + T(["戦う", "Fight", "战斗", "싸우기"]), () => act("atk")), btn("🔍 " + T(["推理", "Deduce", "推理", "추리"]), () => act("deduce")), btn("🛡 " + T(["防御", "Guard", "防御", "방어"]), () => act("grd"))); };
            const battle = () => { say("⚔ " + c.esc(ts(S.e)) + T([" が現れた！", " appears!", " 出现了！", " 이(가) 나타났다!"])); rebuild(); paint(); };
            story();
        }});

    // ===== 2. AREパズル（ロジックパズル）：すれちがいで あつめる 絵の ピースを かんせいさせる ぬりえパズル =====
    const PIC = [
        ["01010", "11111", "11111", "01110", "00100"], ["00100", "01110", "11111", "00100", "00100"], ["00100", "01110", "11111", "10101", "11111"], ["11110", "10011", "10011", "11110", "11111"],
        ["0011100", "0111110", "1101011", "1111111", "1011101", "0100010", "0011100"], ["0001000", "0011100", "0011100", "0111110", "0111110", "1111111", "1001001"], ["0000000", "0111110", "1111111", "1010111", "1111111", "0111110", "0000000"],
        ["10011001", "11111111", "11011011", "11111111", "01111110", "01111110", "00100100", "01100110"], ["00011000", "00111100", "01111110", "11111111", "01111110", "00011000", "00011000", "00111100"], ["01100110", "11111111", "11111111", "11111111", "01111110", "00111100", "00011000", "00011000"]
    ];
    const clue = (line) => { const o = []; let n = 0; for(const ch of line){ if(ch === "1") n++; else if(n){ o.push(n); n = 0; } } if(n) o.push(n); return o.length ? o : [0]; };
    PBG.addSub({id: "piece", icon: "🧩", n: ["AREパズル 〜ぬりえロジック〜", "ARE Puzzle: Logic Paint", "ARE拼图 〜涂色逻辑〜", "ARE 퍼즐 〜색칠 로직〜"],
        d: ["数字のヒントから隠れた絵をぬりだそう。", "Use the number hints to reveal the hidden picture.", "根据数字提示涂出隐藏的图画。", "숫자 힌트로 숨은 그림을 칠하세요."],
        how: ["数字＝続けて塗るマスの数。マスをタップで塗る／もう一度で ×。全部合うとクリア。", "Numbers show runs of filled cells. Tap to fill, again for ×.", "数字表示连续涂格数。点击涂色，再点标×。", "숫자는 연속으로 칠할 칸 수. 탭하면 칠, 다시 탭하면 ×."],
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
            paint(); c.hud(c.T(["塗ってみよう", "Fill it in", "开始涂色", "칠해 보세요"]), n + "×" + n);
        }});

    // ---- 下の4つは あたらしい ほんたい（chat-passby-kassen / legend / piece / maze .js）が この じゅんばんに はいる ばしょ ----
    ["legend", "piece", "sengoku", "meikyu"].forEach((id) => G.push({id, icon: "⏳", n: id, d: "", how: "", ph: 1}));
    // ===== 5. AREシューティング：うちゅうの ゴミ（ロボット まとまり）を うちおとせ =====
    G.push({id: "shooting", icon: "🚀", n: ["AREシューティング 〜星空防衛〜", "ARE Shooting: Star Defense", "ARE射击 〜星空防卫〜", "ARE 슈팅 〜별하늘 방어〜"],
        d: ["指で動かして自動でうつ。敵を倒して星を守ろう。", "Drag to move; your ship fires automatically.", "手指拖动飞船，自动射击，守护星球。", "손가락으로 움직이면 자동 발사. 적을 쓰러뜨려 별을 지켜요."],
        how: ["画面をなぞって自分の機体を動かす（キーもOK）。ノルマの数を倒す。", "Drag across the screen to move (keys work too). Defeat the target number of enemies.", "在屏幕上拖动飞船（也可用键盘）。击败目标数量的敌人。", "화면을 끌어 이동(키보드도 가능). 목표 수만큼 적을 쓰러뜨리세요."],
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
