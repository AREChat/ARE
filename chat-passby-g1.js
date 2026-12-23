"use strict";
// ===== すれ違いタウン ミニゲーム 1〜5：ARE伝説／AREパズル／ARE戦国／ARE迷宮／AREシューティング =====
(function(){
    const PBG = window.PBG = window.PBG || {games: []}, G = PBG.games;
    const el = (tag, css, html) => { const e = document.createElement(tag); if(css) e.style.cssText = css; if(html !== undefined) e.innerHTML = html; return e; };
    const btn = (label, fn, cls) => { const b = el("button", ""); b.type = "button"; b.innerHTML = label; if(cls) b.className = cls; b.addEventListener("click", fn); return b; };

    // ===== 1. ARE伝説（ヒーローの ぼうけん）：ARE オリジナルの ぜんこく じけん ものがたり。 まちの なまえ・ひとの なまえは すべて ARE の せかいの ものです =====
    //   20ステージ＝20の まち。 はなしを よむ → すいり（なぞ）で せめる／たたかう で たおす。 なかま（NPC）を つれていくと こうげきが つよくなる。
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
        ,
        // ここから 11〜20（2026-12-23 追加）。 手がかりは 話の 中に あります。 なぞは 3つ。 町も 人も ぜんぶ 作り話です
        {t: ["カザグルマ町", "Pinwheel Town"], story: ["風車がならぶ町。今朝は風がないのに、大風車だけが回っていた。番人のゲンさんは右手にけがをしていて、重い物が持てない。", "見習いのソウタの靴には、風車小屋の床と同じ白い粉。パン屋のハナは、朝はずっと店でパンを焼いていた。小屋から消えたのは、重たい歯車だ。"], qs: [["重い歯車を一人で運べないのは？", [["ゲンさん", "Gen"], ["ソウタ", "Sota"], ["どちらも運べる", "Both can"]]], ["風車小屋に入ったあとがあるのは？", [["ソウタ", "Sota"], ["ハナ", "Hana"], ["ゲンさん", "Gen"]]], ["朝のアリバイがはっきりしているのは？", [["ハナ", "Hana"], ["ソウタ", "Sota"], ["誰もいない", "Nobody"]]]], e: ["見習いソウタ", "Sota"]},
        {t: ["トケイ台町", "Clocktower Town"], story: ["時計台の鐘が、今日は10分早く鳴った。時計の部屋の鍵を持つのは、町長と時計職人のシノだけ。町長は昨日から隣の町へ出かけている。", "シノは、朝いちばんの馬車で出発する約束があった。馬車は鐘が鳴ると出る。"], qs: [["時計の部屋に入れたのは？", [["シノ", "Shino"], ["町長", "The mayor"], ["馬車の人", "The driver"]]], ["鐘が早く鳴ると得をするのは？", [["早く出発したい人", "Someone eager to leave"], ["寝坊した人", "A late sleeper"], ["町長", "The mayor"]]], ["町長ではないと分かる理由は？", [["町にいなかった", "Was out of town"], ["鍵がない", "Has no key"], ["時計が嫌い", "Dislikes clocks"]]]], e: ["時計職人シノ", "Shino"]},
        {t: ["コハク浜", "Amber Beach"], story: ["浜の宝物の琥珀が消えた。砂には、片方だけ深い足あとが続いている。漁師のタツは左足をかばって歩く。", "土産物屋のミオは、昨日から同じ色の石を「新商品」として売っている。潮が引いたのは夜の間だけ。"], qs: [["片方だけ深い足あとの主は？", [["タツ", "Tatsu"], ["ミオ", "Mio"], ["ヒーロー", "Hero"]]], ["浜を歩いて足あとが残るのはいつ？", [["潮が引いた夜", "Low tide at night"], ["満ち潮の昼", "High tide at noon"], ["雨の朝", "A rainy morning"]]], ["ミオの新商品を調べる理由は？", [["色が琥珀と同じ", "Same color as amber"], ["値段が高い", "It is expensive"], ["箱がきれい", "Nice box"]]]], e: ["漁師タツ", "Tatsu"]},
        {t: ["スズナリ村", "Bellfruit Village"], story: ["お祭りの鈴が一つ足りない。鈴は歩くと必ず鳴る。夜の間、村はとても静かだった。ただ一度、川のほうで水音がした。", "舟こぎのリクの舟は、いつもと違う場所につないである。子どもたちは早くから寝ていた。"], qs: [["鳴らさずに鈴を運ぶには？", [["布で包んで舟に置く", "Wrap it and put it on a boat"], ["走る", "Run"], ["振り回す", "Swing it"]]], ["鈴はどこを通って運ばれた？", [["川", "The river"], ["大通り", "Main street"], ["空", "The sky"]]], ["いちばん怪しいのは？", [["舟こぎのリク", "Riku the boatman"], ["子どもたち", "The children"], ["村長", "The chief"]]]], e: ["舟こぎリク", "Riku"]},
        {t: ["ツキミ坂", "Moonview Slope"], story: ["月見だんごの大皿が空になった。皿には指のあとはなく、細い串のあとが残る。串屋のクシ代は「店を閉めていた」と言う。", "だが、店の煙突からは夜中も湯気が出ていた。坂の下の犬は、串を使えない。"], qs: [["だんごを取った道具は？", [["串", "Skewers"], ["素手", "Bare hands"], ["スプーン", "A spoon"]]], ["クシ代の言葉と合わないのは？", [["夜中の湯気", "Steam at midnight"], ["閉まった戸", "The closed door"], ["月の明るさ", "The bright moon"]]], ["犬ではないと言える理由は？", [["串を使えない", "Cannot use skewers"], ["だんごが嫌い", "Hates dumplings"], ["坂が急", "Steep slope"]]]], e: ["串屋のクシ代", "Kushiyo"]},
        {t: ["ホウキボシ町", "Comet Town"], story: ["流れ星の観測ノートが破られた。破られたのは、星を見つけた日付のページ。学者のホシノは「先に見つけたのは私だ」と言い張る。", "掃除係のセツは字が読めるが、星に興味はない。ホシノの服のポケットから、紙の切れ端がのぞいている。"], qs: [["日付を消して得をするのは？", [["ホシノ", "Hoshino"], ["セツ", "Setsu"], ["町の人", "Townsfolk"]]], ["決め手になるものは？", [["ポケットの紙", "Paper in the pocket"], ["ほうき", "The broom"], ["望遠鏡の色", "The telescope color"]]], ["破られたのは何のページ？", [["日付のページ", "The date page"], ["表紙", "The cover"], ["白いページ", "A blank page"]]]], e: ["学者ホシノ", "Hoshino"]},
        {t: ["カガミ湖", "Mirror Lake"], story: ["湖の鏡まつりの大鏡が、いつの間にか偽物に。本物には右下に小さな傷がある。偽物は傷が左下にあった。", "鏡職人のレンは、写し絵を見ながら仕事をする。写し絵は鏡に映して描いたので、左右が逆だ。"], qs: [["偽物だと分かる点は？", [["傷の位置が逆", "The scratch is mirrored"], ["重さ", "Its weight"], ["枠の色", "The frame color"]]], ["左右が逆になった原因は？", [["鏡に映した写し絵", "A mirrored sketch"], ["夜の暗さ", "The dark"], ["湖の波", "Waves"]]], ["偽物を作ったのは？", [["鏡職人レン", "Ren the mirror maker"], ["湖の番人", "The lake keeper"], ["旅人", "A traveler"]]]], e: ["鏡職人レン", "Ren"]},
        {t: ["シズク谷", "Dewdrop Valley"], story: ["谷の水車が止まり、水路に石が詰められていた。石は川上の採石場のもの。石切りのゴウは前の日から熱で寝込んでいる。", "荷車の車輪に、ぬれた泥がついているのは、水車小屋のライバル、粉屋のモリだけだ。"], qs: [["ゴウを外してよい理由は？", [["寝込んでいた", "He was sick in bed"], ["力がない", "He is weak"], ["石が嫌い", "He hates stones"]]], ["石を運んだ道具は？", [["荷車", "A cart"], ["舟", "A boat"], ["風船", "A balloon"]]], ["水車が止まって得をするのは？", [["粉屋のモリ", "Mori the miller"], ["石切りのゴウ", "Go"], ["魚屋", "The fishmonger"]]]], e: ["粉屋モリ", "Mori"]},
        {t: ["ユメミ港", "Daydream Port"], story: ["出港の地図がすり替えられた。新しい地図のインクはまだ乾いていない。航海士のナミコは朝から手が青い。", "船長は字を書くのが苦手で、いつも代筆を頼む。見張りの少年は、一晩中マストの上にいた。"], qs: [["地図が書かれたのはいつ？", [["ついさっき", "Just now"], ["去年", "Last year"], ["百年前", "A century ago"]]], ["青い手が示すのは？", [["インクをさわった", "Touched ink"], ["寒かった", "Was cold"], ["魚をさわった", "Touched fish"]]], ["すり替えた可能性が高いのは？", [["航海士ナミコ", "Namiko"], ["船長", "The captain"], ["見張りの少年", "The lookout"]]]], e: ["航海士ナミコ", "Namiko"]},
        {t: ["アカリ大通り", "Lantern Avenue"], story: ["旅の終点。大通りのあかりが一つずつ消えていく。消える順は、点灯係のトウジが歩く順と同じ。彼は「風のせいだ」と言う。", "今夜は無風で、旗は一つも揺れていない。トウジの懐には、油を抜く小さな道具があった。"], qs: [["「風のせい」がうそだと分かるのは？", [["旗が揺れていない", "The flags are still"], ["空が暗い", "The sky is dark"], ["人が少ない", "Few people"]]], ["消える順から分かるのは？", [["トウジの歩く順", "Toji's route"], ["星の動き", "The stars"], ["川の流れ", "The river"]]], ["決め手の道具は？", [["油を抜く道具", "An oil drainer"], ["傘", "An umbrella"], ["地図", "A map"]]]], e: ["点灯係トウジ", "Toji"]}
    ];
    PBG.addSub({id: "legend", max: 20, icon: "📜", n: ["ARE伝説 〜ヒーローの冒険〜", "ARE Legend: Hero's Adventure", "ARE传说 〜英雄的冒险〜", "ARE 전설 〜히어로의 모험〜"],
        d: ["全国の事件を解決する簡単RPG。すれちがったNPCを仲間にできる。", "A simple RPG about solving cases across the land. Take NPC friends along.", "解决各地事件的简易RPG，可带上NPC做伙伴。", "전국의 사건을 해결하는 간단한 RPG. NPC를 동료로 데려갈 수 있어요."],
        how: ["話を読んで、「推理」で謎をとくか「戦う」で犯人に迫ろう。仲間がいると強いよ。", "Read the story, then use Deduce or Fight. Party members make you stronger.", "读故事后，用“推理”或“战斗”接近真相。有伙伴更强。", "이야기를 읽고 ‘추리’나 ‘싸우기’로 범인을 몰아붙이세요. 동료가 있으면 더 강해요."],
        start(c){
            const S = ST[c.stage - 1], T = c.T, party = c.party, pw = party.reduce((a, p) => a + p.pow, 0), host = c.host;
            let solved = 0, hp = 30 + c.stage * 5 + pw * 3, mhp = hp, ehp = 18 + c.stage * 10, emax = ehp, guard = false, page = 0, over = false;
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
            const QS = S.qs ? S.qs.map((q) => ({q: q[0], c: q[1]})) : [{q: S.q, c: S.c}];
            const deduce = () => {
                const Q = QS[solved % QS.length], order = [0, 1, 2];
                for(let k = 2; k > 0; k--){ const j = Math.floor(c.rng() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; }
                cmds.innerHTML = ""; say("🔍 " + c.esc(ts(Q.q)) + (page && QS.length > 1 ? "<br><small>📖 " + c.esc(S.story.join(" ")) + "</small>" : ""));
                order.forEach((i) => cmds.append(btn(c.esc(ts(Q.c[i])), () => {
                    cmds.innerHTML = "";
                    if(i === 0){ solved++; const d = 14 + c.stage * 2 + pw; ehp -= d; c.sfx("sel"); say("💡 " + T(["正解！相手のうそを見破った！ ", "Correct! You saw through the lie! ", "正确！识破了谎言！", "정답! 거짓말을 꿰뚫어 봤다! "]) + d); paint(); if(ehp <= 0) return win(); wait(() => { enemyTurn(); rebuild(); }); }
                    else{ c.sfx("off"); say("💧 " + T(["違った…", "Wrong…", "不对……", "틀렸다…"])); paint(); wait(() => { enemyTurn(); rebuild(); }); }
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
        ["10011001", "11111111", "11011011", "11111111", "01111110", "01111110", "00100100", "01100110"], ["00011000", "00111100", "01111110", "11111111", "01111110", "00011000", "00011000", "00111100"], ["01100110", "11111111", "11111111", "11111111", "01111110", "00111100", "00011000", "00011000"],
        // 11〜20（10×10。 ヒントだけで 解けることを 確認済み）
["0000110000","0001111000","0011111100","0111111110","1111111111","0111111110","0110110110","0110110110","0110000110","0111111110"],
["0000010000","0000111000","0001111100","0000111000","0001111100","0011111110","0001111100","0111111111","0000111000","0000111000"],
["0110000110","1111001111","1111111111","1111111111","1111111111","0111111110","0011111100","0001111000","0000110000","0000000000"],
["0000110000","0000111000","0000111100","0000110000","0000110000","1111111111","1111111111","0111111110","0011111100","1111111111"],
["0001111000","0111111110","1111111111","1111111111","0000110000","0000110000","0000110000","0000110100","0000111100","0000011000"],
["1100000011","1110000111","1111111111","1011111101","1111111111","1110110111","1111001111","0111111110","0011111100","0000000000"],
["0000110000","0001111000","0001001000","0001111000","0111111110","1111111111","1101111011","1101111011","0001111000","0011001100"],
["0011111000","0111100000","1111000000","1110000010","1110000111","1110000010","1111000000","0111100001","0011111111","0000111100"],
["0000011000","0000110000","0110110110","1111111111","1111111111","1111111111","1111111111","0111111110","0111111110","0011001100"],
["0011001100","0111111110","1111111111","1111111111","1111111111","0111111110","0011111100","0001111000","0001111000","0000110000"]
    ];
    const clue = (line) => { const o = []; let n = 0; for(const ch of line){ if(ch === "1") n++; else if(n){ o.push(n); n = 0; } } if(n) o.push(n); return o.length ? o : [0]; };
    PBG.addSub({id: "piece", max: 20, icon: "🧩", n: ["AREパズル 〜ぬりえロジック〜", "ARE Puzzle: Logic Paint", "ARE拼图 〜涂色逻辑〜", "ARE 퍼즐 〜색칠 로직〜"],
        d: ["数字のヒントから隠れた絵をぬりだそう。", "Use the number hints to reveal the hidden picture.", "根据数字提示涂出隐藏的图画。", "숫자 힌트로 숨은 그림을 칠하세요."],
        how: ["数字＝続けて塗るマスの数。マスをタップで塗る／もう一度で ×。全部合うとクリア。", "Numbers show runs of filled cells. Tap to fill, again for ×.", "数字表示连续涂格数。点击涂色，再点标×。", "숫자는 연속으로 칠할 칸 수. 탭하면 칠, 다시 탭하면 ×."],
        start(c){
            const P = PIC[c.stage - 1], n = P.length, rows = P.map(clue), cols = []; for(let x = 0; x < n; x++) cols.push(clue(P.map((r) => r[x]).join("")));
            const st = Array.from({length: n}, () => Array(n).fill(0)); let t0 = Date.now();
            const mx = Math.max(...cols.map((q) => q.length)), my = Math.max(...rows.map((q) => q.length)), cell = Math.floor(Math.min(34, ((c.host.clientWidth || 300) + 22 - my * 14 - 2 * n) / n));
            const wrap = el("div", "display:grid;grid-template-columns:" + (my * 14) + "px repeat(" + n + "," + cell + "px);gap:2px;justify-content:center;font-size:11px;margin:0 -12px"); c.host.appendChild(wrap);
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
    G.push({id: "shooting", max: 20, icon: "🚀", n: ["AREシューティング 〜星空防衛〜", "ARE Shooting: Star Defense", "ARE射击 〜星空防卫〜", "ARE 슈팅 〜별하늘 방어〜"],
        d: ["指で動かして自動でうつ。敵を倒して星を守ろう。", "Drag to move; your ship fires automatically.", "手指拖动飞船，自动射击，守护星球。", "손가락으로 움직이면 자동 발사. 적을 쓰러뜨려 별을 지켜요."],
        how: ["画面をなぞって自分の機体を動かす（キーもOK）。ノルマの数を倒す。敵を下まで通すとハートが減る。5ステージごとに大きなボスが出るよ。", "Drag to move (keys work too). Defeat the quota. Enemies that slip past cost a heart. A boss appears every 5th stage.", "拖动飞船移动（也可用键盘）。击败目标数量。敌人漏到底部会扣心。每5关出现首领。", "화면을 끌어 이동(키보드도 가능). 목표 수를 쓰러뜨리세요. 적이 지나가면 하트 감소. 5단계마다 보스 등장."],
        start(c){
            const W = 360, H = 480, rr = c.rng, S = c.stage, need = 14 + S * 3, isBoss = S % 5 === 0;
            let px = W / 2, hp = 4 + c.party.length, kills = 0, fire = 0, inv = 0, sp = .6, sh = 1.6, boss = null; const bl = [], en = [], drops = [];
            const st = Array.from({length: 60}, () => [rr() * 16 - 8, -1 - rr() * 3, rr() * 20 - 10, .05 + rr() * .09]);
            const v = c.view({w: W, h: H, sky: ["#050818", "#1c2456"], eye: [0, 21, 14], at: [0, 0, .3], fogr: [40, 70]});
            const X = (x) => (x - W / 2) / 30, Z = (y) => (y - H / 2) / 30;
            c.dbg = () => ({px, en, boss, drops, hp, set: (x) => { px = x; }});
            c.loop((dt) => {
                sp -= dt; fire -= dt; inv -= dt; const spd = 230 * dt;
                if(c.ptr.down) px += Math.max(-spd * 1.8, Math.min(spd * 1.8, c.ptr.x - px)); if(c.keys.ArrowLeft || c.keys.a) px -= spd; if(c.keys.ArrowRight || c.keys.d) px += spd; px = Math.max(16, Math.min(W - 16, px));
                if(fire <= 0){ fire = .2; bl.push({x: px, y: H - 56, vx: 0}); if(S >= 6){ bl.push({x: px - 8, y: H - 50, vx: -46}); bl.push({x: px + 8, y: H - 50, vx: 46}); } }
                if(sp <= 0 && kills + en.length < need){ sp = Math.max(.42, .95 - S * .028); en.push({x: 26 + rr() * (W - 52), y: -20, v: 52 + S * 4.2 + rr() * 30, k: Math.floor(rr() * 3), t: rr() * 6, hp: S >= 8 && rr() < .25 ? 3 : 1}); }
                if(isBoss && !boss && kills >= Math.floor(need / 2)){ boss = {x: W / 2, y: 90, t: 0, hp: 24 + S * 3, max: 24 + S * 3}; c.sfx("go"); v.shake(.6); }
                if(boss && boss.hp > 0){ boss.t += dt; boss.x = W / 2 + Math.sin(boss.t * (.8 + S * .02)) * 130; sh -= dt; if(sh <= 0){ sh = Math.max(.8, 1.7 - S * .04); drops.push({x: boss.x, y: boss.y + 20}); } }
                bl.forEach((b) => { b.y -= 420 * dt; b.x += b.vx * dt; }); en.forEach((e) => { e.t += dt; e.y += e.v * dt; if(e.k === 1) e.x = Math.max(20, Math.min(W - 20, e.x + Math.sin(e.t * 3) * 60 * dt)); });
                drops.forEach((d) => d.y += (120 + S * 4) * dt);
                for(const e of en) for(const b of bl) if(!b.d && !e.dead && Math.abs(e.x - b.x) < 19 && Math.abs(e.y - b.y) < 18){ b.d = 1; e.hp--; if(e.hp <= 0){ e.dead = 1; kills++; c.sfx("tap"); v.burst(X(e.x), .5, Z(e.y), ["#ffd86b", "#ff7ab0", "#8fd6ff"], 10); } }
                if(boss && boss.hp > 0) for(const b of bl) if(!b.d && Math.abs(boss.x - b.x) < 38 && Math.abs(boss.y - b.y) < 24){ b.d = 1; boss.hp--; if(boss.hp <= 0){ c.sfx("mile"); v.shake(.8); v.burst(X(boss.x), 1, Z(boss.y), ["#ffe27a", "#ff7ab0", "#ffffff"], 50, 1.6); } }
                const hurt = () => { hp--; inv = 1; c.sfx("off"); v.shake(.35); };
                for(const e of en) if(!e.dead && inv <= 0 && Math.abs(e.x - px) < 20 && Math.abs(e.y - (H - 40)) < 22){ e.dead = 1; hurt(); v.burst(X(e.x), .5, Z(e.y), "#ff6a6a", 12); }
                for(let i = drops.length - 1; i >= 0; i--){ const d = drops[i]; if(inv <= 0 && Math.abs(d.x - px) < 18 && Math.abs(d.y - (H - 40)) < 18){ hurt(); drops.splice(i, 1); } else if(d.y > H + 10) drops.splice(i, 1); }
                for(let i = en.length - 1; i >= 0; i--) if(en[i].dead || en[i].y > H + 20){ if(!en[i].dead){ hp--; c.sfx("off"); } en.splice(i, 1); }
                for(let i = bl.length - 1; i >= 0; i--) if(bl[i].d || bl[i].y < -10) bl.splice(i, 1);
                v.begin();
                st.forEach((s) => { s[2] += dt * (2 + s[3] * 30); if(s[2] > 10) s[2] = -10; v.box(s[0], s[1], s[2], s[3], s[3], s[3] * 3, "#cfd8ff", {e: 1}); });
                v.box(0, -.5, Z(H - 4), 13, .06, .12, "#5a7dff", {e: .8});
                en.forEach((e) => {
                    const x = X(e.x), z = Z(e.y), big = e.hp > 1 ? 1.3 : 1;
                    if(e.k === 0){ v.ball(x, .4, z, 1 * big, .8 * big, .9 * big, "#a06adf"); [-.2, .2].forEach((k) => { v.ball(x + k * big, .62 * big, z + .34 * big, .24, .24, .16, "#ffffff"); v.ball(x + k * big, .62 * big, z + .43 * big, .11, .11, .08, "#20104a"); }); v.cyl(x, .95 * big, z, .07, .4, .07, "#c9a0ff"); v.ball(x, 1.15 * big, z, .2, .2, .2, "#ffd23a", {e: .7}); }
                    else if(e.k === 1){ v.ball(x, .4, z, 1.25 * big, .35 * big, 1.25 * big, "#8fa4c4"); v.ball(x, .56, z, .6 * big, .5 * big, .6 * big, "#7ff0d0", {e: .4}); for(let k = 0; k < 4; k++){ const a = e.t * 4 + k * 1.57; v.ball(x + Math.cos(a) * .55 * big, .4, z + Math.sin(a) * .55 * big, .14, .14, .14, "#ffe27a", {e: 1}); } }
                    else { v.box(x, .4, z, .7 * big, .7 * big, .7 * big, "#b5663e", {rx: e.t * 2, ry: e.t * 1.4}); v.box(x, .4, z, .5 * big, .9 * big, .5 * big, "#8a4a2e", {rx: e.t * 2, rz: .8}); v.ball(x, .4, z - .7, .35, .35, .7, "#ffb03a", {e: .9, a: .7}); }
                });
                if(boss && boss.hp > 0){ const x = X(boss.x), z = Z(boss.y); v.ball(x, .7, z, 3, .9, 2.4, "#d0567a"); v.ball(x, 1.2, z, 1.6, 1.2, 1.4, "#ffd1e0", {e: .2}); [-.4, .4].forEach((k) => { v.ball(x + k, 1.35, z + .6, .4, .4, .2, "#ffffff"); v.ball(x + k, 1.3, z + .72, .2, .2, .1, "#30102a"); }); for(let k = 0; k < 8; k++){ const a = boss.t * 2 + k * .785; v.ball(x + Math.cos(a) * 1.5, .6, z + Math.sin(a) * 1.2, .26, .26, .26, "#ffe27a", {e: 1}); } v.label(x, 2.3, z, "❤ " + boss.hp + "/" + boss.max, {size: 13, color: "#ff9ab8"}); }
                drops.forEach((d) => { v.ball(X(d.x), .4, Z(d.y), .45, .45, .45, "#ff4a6a", {e: .8}); });
                bl.forEach((b) => v.box(X(b.x), .4, Z(b.y), .14, .14, .55, "#7df4ff", {e: 1}));
                if(inv <= 0 || Math.floor(inv * 10) % 2){
                    const x = X(px), z = Z(H - 40);
                    v.cone(x, .45, z - .25, .8, 1.5, .5, "#f4f6ff", {rx: -Math.PI / 2}); v.box(x, .35, z + .3, 1.7, .14, .55, "#4d7dff"); v.ball(x, .68, z, .42, .36, .6, "#7ff0ff", {e: .3});
                    [-.75, .75].forEach((k) => v.box(x + k, .5, z + .38, .16, .34, .5, "#ff6a8a")); v.cone(x, .42, z + .85 + Math.sin(v.time * 30) * .08, .34, .7, .3, "#ffb03a", {rx: Math.PI / 2, e: 1});
                }
                v.end(dt);
                c.hud("❤ " + Math.max(0, hp), "🎯 " + Math.min(kills, need) + "/" + need + (isBoss ? (boss && boss.hp <= 0 ? "　👑✓" : "　👑") : ""));
                if(hp <= 0) c.end(false); else if(kills >= need && (!isBoss || (boss && boss.hp <= 0))) c.end(true, kills * 10 + hp * 50);
                else if(kills + en.length < need && sp > 1) sp = 1;
            });
        }});
})();
