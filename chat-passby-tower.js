"use strict";
// ===== ARE ランタンの塔 〜のぼれ！ 24かいの ローグライト・カードバトル〜（すれちがい ミニゲーム 21本目）=====
// ・ひろばの 人気ゲームを めざした 大型ゲーム。 1回の ぼうけん＝ 24かい。 6・12・18かいに 中ボス、24かいに 大ボス（4体の うち 1体）。
// ・毎かい 「どの へやに すすむか」を えらぶ：バトル／つよい てき／やすむ／おみせ／たからばこ／できごと。 カードを ふやして デッキを きたえよう。
// ・カード 33しゅるい（きょうか版も あり）／いぶつ（遺物）12／てき 23体／できごと 6／むずかしさ 0〜5／まいにち チャレンジ（ひがわりルール＋れんぞく ボーナス）。
// ・ひろばの「なかま」（あいさつした NPC）が いっしょに たたかう（タテ・ツルギ・ヤで はたらきが ちがう）。 あいさつすると コインも もらえる。
// ・ランタンコインで 「つよくなる」（さいだいHP・スタートコイン…）。 ずかん・きろく・じっせき（アチーブ）あり。 途中で とじても「つづきから」。
// ・名前・絵・せりふは すべて ARE オリジナル（絵文字だけ）。 虫は 出ません。 日本語／English／中文／한국어。
(function(){
    const PBG = window.PBG; if(!PBG || !PBG.T) return;
    const T = PBG.T, esc = PBG.esc, A = PBG.acts;
    const P = (s) => T((Array.isArray(s) ? s[0] : s).split("|"));
    const fill = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => (o && o[k] !== undefined) ? o[k] : m);
    const sfx = (n) => { try{ if(PBG.fx && PBG.fx.sfx) PBG.fx.sfx(n); }catch(_e){} };

    // ---------- ことば ----------
    const S = {
        title: "AREランタンの塔|ARE Lantern Tower|ARE 提灯之塔|ARE 등불의 탑",
        sub: "登れ！24階。カードを集めてボスを倒そう|Climb 24 floors! Collect cards and beat the boss|攀登24层！收集卡牌打倒首领|24층을 올라라! 카드를 모아 보스를 쓰러뜨려요",
        start: "▶ 始める|▶ Start|▶ 开始|▶ 시작",
        cont: "🔁 続きから|🔁 Continue|🔁 继续|🔁 이어하기",
        daily: "📅 今日のチャレンジ|📅 Daily Challenge|📅 今日挑战|📅 오늘의 챌린지",
        dailyDone: "✅ 今日はクリアずみ|✅ Done today|✅ 今日已完成|✅ 오늘 완료",
        ups: "🛠 強くなる|🛠 Upgrades|🛠 强化|🛠 강화",
        dex: "📖 図鑑・記録|📖 Collection & Records|📖 图鉴・记录|📖 도감・기록",
        how: "❓ 遊び方|❓ How to play|❓ 玩法|❓ 방법",
        list: "← ミニゲーム|← Mini-games|← 小游戏|← 미니게임",
        diff: "難しさ|Difficulty|难度|난이도",
        coin: "🏮 コイン|🏮 Coins|🏮 灯币|🏮 코인",
        floor: "{n}階|Floor {n}|第{n}层|{n}층",
        wins: "🏆 クリア|🏆 Wins|🏆 通关|🏆 클리어",
        runs: "冒険|Runs|次数|도전",
        best: "最高|Best|最高|최고",
        party: "いっしょに戦う仲間|Companions|同行伙伴|함께 싸울 동료",
        partyHint: "広場で仲間を選ぶといっしょに戦います|Pick companions in the Square to fight with you|在广场选择伙伴即可同行|광장에서 동료를 고르면 함께 싸워요",
        defComp: "ルミ|Lumi|鲁米|루미",
        map: "どの部屋に進む？|Which way?|前往哪个房间？|어디로 갈까?",
        battle: "バトル|Battle|战斗|전투", elite: "強い敵|Elite|精英|강적", boss: "ボス|Boss|首领|보스",
        rest: "休む|Rest|休息|휴식", shop: "お店|Shop|商店|상점", treasure: "宝箱|Treasure|宝箱|보물상자", event: "出来事|Event|事件|이벤트",
        energy: "⚡|⚡|⚡|⚡",
        endTurn: "ターン終わり|End turn|结束回合|턴 종료",
        deck: "デッキ|Deck|牌组|덱",
        draw: "山|Draw|抽牌堆|뽑을 덱", disc: "捨て|Discard|弃牌堆|버린 덱",
        pickCard: "カードを1枚選ぼう|Choose a card|选择一张卡牌|카드를 한 장 고르세요",
        skip: "取らない|Skip|跳过|건너뛰기",
        gotGold: "コイン +{n}|Gold +{n}|金币 +{n}|골드 +{n}",
        relicGot: "遺物を手に入れた！|Got a relic!|获得遗物！|유물 획득!",
        victory: "冒険成功！塔のてっぺんに着いた！|Victory! You reached the top!|冒险成功！登顶！|모험 성공! 정상에 도달!",
        defeat: "ここまで…！また挑戦しよう|Defeated… try again!|到此为止…再挑战吧！|여기까지…! 다시 도전해요",
        reward: "報酬|Rewards|奖励|보상",
        again: "もう一度|Play again|再来一次|다시 하기",
        home: "← 塔の入口|← Tower entrance|← 塔的入口|← 탑 입구",
        heal30: "ぐっすり寝る（HP +{n}）|Sleep (HP +{n})|睡觉（HP +{n}）|푹 자기 (HP +{n})",
        upgradeCard: "カードを強くする|Upgrade a card|强化一张卡牌|카드 강화하기",
        leave: "立ち去る|Leave|离开|떠나기",
        buy: "かう|Buy|购买|구매",
        sold: "売り切れ|Sold|售罄|품절",
        remove: "カードを1枚捨てる（{n}）|Remove a card ({n})|移除一张卡牌（{n}）|카드 1장 버리기 ({n})",
        food: "ご飯HP+{h}（{n}）|Meal HP+{h} ({n})|美食 HP+{h}（{n}）|식사 HP+{h} ({n})",
        needGold: "コインが足りない|Not enough gold|金币不足|골드가 부족해요",
        owned: "持っている遺物|Relics|持有遗物|보유 유물",
        mUp: "強くなる（ランタンコインでずっと強く）|Upgrades (permanent, bought with coins)|强化（用灯币永久提升）|강화 (코인으로 영구 강화)",
        lv: "Lv|Lv|Lv|Lv",
        maxed: "最大|MAX|已满|최대",
        ach: "実績|Achievements|成就|업적",
        cards: "カード|Cards|卡牌|카드",
        relics: "遺物|Relics|遗物|유물",
        foes: "敵|Foes|敌人|적",
        dayMod: "今日のルール|Today's rule|今日规则|오늘의 규칙",
        streak: "連続 {n}日|{n}-day streak|连续{n}天|{n}일 연속",
        newCard: "NEW",
        coinGain: "ランタンコイン +{n}|Lantern coins +{n}|灯币 +{n}|등불 코인 +{n}",
        floorReached: "到達：{n}階|Reached: floor {n}|到达：第{n}层|도달: {n}층",
        kills: "倒した敵 {n}体|Foes defeated: {n}|击败敌人 {n} 个|쓰러뜨린 적 {n}마리",
        selectTarget: "敵をタップでねらいをかえる|Tap a foe to target it|点击敌人切换目标|적을 탭해서 목표 변경",
        weak: "弱い（攻撃25%減る）|Weak (-25% damage dealt)|虚弱（攻击减少25%）|약화 (공격 25% 감소)",
        vuln: "脆い（うけるダメージ50%増える）|Vulnerable (+50% damage taken)|易伤（受到伤害增加50%）|취약 (받는 피해 50% 증가)",
        strn: "力（攻撃が増える）|Strength (more attack damage)|力量（攻击增加）|힘 (공격력 증가)",
        howText: "1) 24階を登る（6・12・18階に中ボス）。階ごとに進む部屋を選ぶ。2) バトルはカードで戦う。 ⚡（エネルギー）は毎ターン3。カードをタップで使い、「ターン終わり」で敵が動く。3) 敵の上のマークが「次の攻撃」。ブロックで防ごう。4) 勝ったらカードを1枚ゲット。デッキを鍛えよう。5) やられてもランタンコインがもらえる。「強くなる」でずっと強く！6) 広場で選んだ仲間がいっしょに戦うよ。|1) Climb 24 floors, choosing a room each time. 2) Battles use cards. You get 3 ⚡ each turn; tap cards to play them and press End turn. 3) The icon above a foe shows its next attack — use Block! 4) Win to add a card to your deck. 5) Even if you lose you earn Lantern coins — spend them on permanent upgrades. 6) Companions picked in the Square fight with you.|1）攀登24层，每层选择前往的房间。2）战斗用卡牌进行，每回合有3点⚡，点击卡牌使用，按“结束回合”后敌人行动。3）敌人头上的图标是下一次攻击，用格挡防御。4）获胜后可选一张卡牌加入牌组。5）失败也能获得灯币，用来永久强化。6）在广场选择的伙伴会一起战斗。|1) 24층을 오르며 매번 갈 방을 고릅니다. 2) 전투는 카드로 합니다. 매 턴 ⚡ 3, 카드를 탭해 사용하고 '턴 종료'를 누르면 적이 움직여요. 3) 적 위의 아이콘이 다음 공격이니 방어로 막으세요. 4) 이기면 카드를 1장 얻어요. 5) 져도 코인을 얻어 영구 강화에 쓸 수 있어요. 6) 광장에서 고른 동료가 함께 싸워요."
    };
    const t = (k, o) => fill(P(S[k]), o);

    // ---------- カード ----------
    // [id, "ja|en|zh|ko", cost, type(A=こうげき S=まもり P=力), eff, rarity]  eff: d=ダメージ D=ぜんたい hits=かいすう b=ブロック dr=ひく e=⚡ h=かいふく w=よわい v=脆い s=力 sd=じぶんに x=つかいきり
    const CARDS = [
        ["hit", "叩く|Hit|攻击|때리기", 1, "A", {d: 6}, -1],
        ["def", "守る|Guard|防御|막기", 1, "S", {b: 5}, -1],
        ["lit", "照らす|Shine|照亮|비추기", 2, "A", {d: 8, v: 2}, -1],
        ["strike", "一撃|Strike|一击|일격", 1, "A", {d: 9}, 0],
        ["twin", "二つきり|Double Cut|双斩|두 번 베기", 1, "A", {d: 5, hits: 2}, 0],
        ["shock", "怯ませ|Stagger|震慑|움찔", 1, "A", {d: 6, w: 2}, 0],
        ["pierce", "貫く|Pierce|穿刺|꿰뚫기", 1, "A", {d: 7, v: 2}, 0],
        ["wave", "波打ち|Wave|浪击|물결치기", 1, "A", {D: 5}, 0],
        ["spark", "火花|Spark|火花|불꽃", 0, "A", {d: 4}, 0],
        ["bash", "体当たり|Body Slam|冲撞|몸통박치기", 1, "A", {d: 6, b: 6}, 0],
        ["aegis", "分厚い守り|Thick Guard|厚实防御|두터운 방어", 1, "S", {b: 8}, 0],
        ["lantern", "ランタン|Lantern|提灯|등불", 1, "S", {b: 4, dr: 1}, 0],
        ["rest", "ひと休み|Breather|小憩|한숨 돌리기", 1, "S", {dr: 2}, 0],
        ["stare", "睨み|Glare|瞪视|노려보기", 1, "S", {w: 2, b: 3}, 0],
        ["snack", "一口ご飯|Snack|小点心|간식", 1, "S", {h: 6, x: 1}, 0],
        ["heavy", "大ぶり|Big Swing|大挥|크게 휘두르기", 2, "A", {d: 16}, 1],
        ["triple", "三連斬り|Triple Cut|三连斩|삼연참", 2, "A", {d: 4, hits: 3}, 1],
        ["rain", "夕立|Shower|骤雨|소나기", 2, "A", {D: 8}, 1],
        ["gamble", "無茶ぶり|Reckless|蛮干|무모한 일격", 0, "A", {d: 9, sd: 3}, 1],
        ["crit", "会心|Crit|会心|회심", 1, "A", {d: 11, v: 1}, 1],
        ["wall", "固い壁|Hard Wall|坚固之墙|단단한 벽", 2, "S", {b: 13}, 1],
        ["mend", "おまじない|Charm|护符|주문", 1, "S", {h: 4, b: 4}, 1],
        ["bright", "明るい未来|Bright Future|光明未来|밝은 미래", 1, "S", {dr: 3, sd: 2}, 1],
        ["vigor", "気合い|Spirit|气合|기합", 1, "P", {s: 1}, 1],
        ["focus", "集中|Focus|专注|집중", 0, "S", {e: 1, x: 1}, 1],
        ["finisher", "とどめ|Finisher|终结|마무리", 3, "A", {d: 26, x: 1}, 2],
        ["storm", "嵐|Storm|暴风|폭풍", 3, "A", {D: 15}, 2],
        ["resolve", "覚悟|Resolve|决心|각오", 2, "P", {s: 2}, 2],
        ["star", "星降り|Starfall|星落|별똥별", 2, "A", {D: 12, w: 1}, 2],
        ["holy", "聖なる光|Holy Light|圣光|성스러운 빛", 2, "S", {h: 10, b: 10}, 2],
        ["aura", "光の玉|Light Orb|光之珠|빛의 구슬", 1, "S", {e: 2, dr: 1, x: 1}, 2],
        ["flame", "ランタンの炎|Lantern Flame|提灯之焰|등불의 불꽃", 2, "A", {d: 10, hits: 2}, 2],
        ["shield", "広場の盾|Plaza Shield|广场之盾|광장의 방패", 2, "S", {b: 20, x: 1}, 2]
    ];
    const CD = {}; CARDS.forEach((c) => { CD[c[0]] = {id: c[0], n: c[1], cost: c[2], type: c[3], e: c[4], r: c[5]}; });
    const POOL = CARDS.filter((c) => c[5] >= 0).map((c) => c[0]);
    const up1 = (v) => Math.max(v + 1, Math.ceil(v * 1.3));
    function eff(id, up){
        const e = Object.assign({}, CD[id].e);
        if(up){ ["d", "D", "b", "h"].forEach((k) => { if(e[k]) e[k] = up1(e[k]); }); ["w", "v", "dr", "e", "s"].forEach((k) => { if(e[k]) e[k] += 1; }); }
        return e;
    }
    const TPL = {
        d: "ダメージ{n}|Deal {n}|造成{n}|피해 {n}", D: "全体に{n}|{n} to all|全体{n}|전체 {n}", b: "ブロック{n}|Block {n}|格挡{n}|방어 {n}",
        dr: "{n}枚ひく|Draw {n}|抽{n}张|{n}장 뽑기", e: "⚡+{n}|⚡+{n}|⚡+{n}|⚡+{n}", h: "HP+{n}|Heal {n}|回复{n}|HP+{n}",
        w: "弱い{n}|Weak {n}|虚弱{n}|약화 {n}", v: "脆い{n}|Vuln {n}|易伤{n}|취약 {n}", s: "力+{n}|Str +{n}|力量+{n}|힘+{n}",
        sd: "自分に{n}|Take {n}|自伤{n}|자해 {n}", x: "使い切り|Exhaust|消耗|소멸"
    };
    function descOf(id, up){
        const e = eff(id, up), out = [];
        ["d", "D", "b", "dr", "e", "h", "w", "v", "s", "sd"].forEach((k) => { if(e[k]){ let s = fill(P(TPL[k]), {n: e[k]}); if((k === "d") && e.hits) s += "×" + e.hits; out.push(s); } });
        if(e.x || CD[id].type === "P") out.push(P(TPL.x));
        return out.join(" ／ ");
    }
    const cname = (id, up) => P(CD[id].n) + (up ? "＋" : "");
    const TYCOL = {A: "#ff7a7a", S: "#6aa4ff", P: "#f4c752"};

    // ---------- いぶつ ----------
    const RELICS = {
        star: ["🌟", "星のかけら|Star Shard|星之碎片|별 조각", "バトルの初めに力+1|Start each battle with +1 Strength|战斗开始时力量+1|전투 시작 시 힘+1"],
        scarf: ["🧣", "赤いマフラー|Red Scarf|红围巾|빨간 목도리", "最大HP +12|Max HP +12|最大HP +12|최대 HP +12"],
        bag: ["👝", "袋|Pouch|小袋|주머니", "バトルのあとコイン +8|+8 gold after battles|战斗后金币+8|전투 후 골드 +8"],
        chick: ["🐥", "ひよこ人形|Chick Doll|小鸡玩偶|병아리 인형", "毎ターンブロック3|3 Block each turn|每回合格挡3|매 턴 방어 3"],
        map: ["🗺️", "古い地図|Old Map|旧地图|낡은 지도", "手札 +1枚|+1 card in hand|手牌+1|손패 +1"],
        soup: ["🍲", "暖かいスープ|Warm Soup|温热汤|따뜻한 수프", "バトルのあとHP +4|Heal 4 after battles|战斗后回复4|전투 후 HP +4"],
        charm: ["🧿", "お守り|Amulet|护身符|부적", "バトルの初めにブロック8|Start battles with 8 Block|战斗开始时格挡8|전투 시작 시 방어 8"],
        shoes: ["👟", "光る靴|Glow Shoes|发光鞋|빛나는 신발", "1ターン目 ⚡+1|+1 ⚡ on turn 1|第1回合⚡+1|첫 턴 ⚡+1"],
        fist: ["🥊", "固いこぶし|Hard Fist|硬拳套|단단한 주먹", "攻撃ダメージ +1|+1 attack damage|攻击伤害+1|공격 피해 +1"],
        mirror: ["🪞", "満月の鏡|Moon Mirror|满月之镜|보름달 거울", "初めに敵全員脆い2|Foes start Vulnerable 2|敌人开局易伤2|적 전원 취약 2로 시작"],
        drum: ["🥁", "勇気の太鼓|Brave Drum|勇气之鼓|용기의 북", "HP半分以下でダメージ +25%|+25% damage at half HP or less|HP一半以下伤害+25%|HP 절반 이하일 때 피해 +25%"],
        fire: ["🔥", "ぬくもりの火|Warm Fire|温暖之火|따뜻한 불", "休むときの回復 +50%|+50% rest healing|休息回复+50%|휴식 회복 +50%"]
    };
    const RK = Object.keys(RELICS);
    const hasR = (id) => !!(R && R.relics.indexOf(id) >= 0);

    // ---------- てき ----------
    const m = (o) => o;
    const FOES = {
        bubble: ["🫧", "シャボン|Bubble|泡泡|비눗방울", 14, [m({a: 5}), m({a: 7}), m({b: 6})], 1],
        ghost: ["👻", "お化け|Ghost|幽灵|유령", 18, [m({a: 6}), m({w: 1, a: 3}), m({a: 8})], 1],
        frog: ["🐸", "かえる|Frog|青蛙|개구리", 16, [m({a: 4, h: 2}), m({b: 5}), m({a: 9})], 1],
        rock: ["🪨", "岩ころ|Pebble|小石|돌멩이", 22, [m({b: 8}), m({a: 9}), m({a: 6})], 1],
        bat: ["🦇", "こうもり|Bat|蝙蝠|박쥐", 12, [m({a: 3, h: 3}), m({a: 5})], 1],
        shroom: ["🍄", "きのこ|Mushroom|蘑菇|버섯", 20, [m({s: 2}), m({a: 6}), m({a: 8})], 1],
        fox: ["🦊", "いたずらぎつね|Trick Fox|淘气狐狸|장난꾸러기 여우", 17, [m({v: 1, a: 4}), m({a: 9}), m({b: 7})], 1],
        robot: ["🤖", "ガラクタ ロボ|Junk Robot|废料机器人|고철 로봇", 36, [m({a: 10}), m({b: 12}), m({a: 7, h: 2})], 2],
        snake: ["🐍", "蛇|Snake|蛇|뱀", 30, [m({w: 2, a: 5}), m({a: 11}), m({a: 6, h: 2})], 2],
        gang: ["👺", "ノイズ団 ヒラ|Noise Grunt|噪音团喽啰|노이즈단 졸개", 32, [m({a: 8}), m({s: 2}), m({a: 12})], 2],
        bear: ["🐻", "熊|Bear|熊|곰", 44, [m({a: 14}), m({b: 10}), m({a: 10})], 2],
        ninja: ["🥷", "ノイズ忍者|Noise Ninja|噪音忍者|노이즈 닌자", 28, [m({a: 5, h: 3}), m({v: 2, b: 5}), m({a: 12})], 2],
        troll: ["🧌", "トロル|Troll|巨魔|트롤", 50, [m({a: 16}), m({b: 8, s: 1}), m({a: 12})], 2],
        wolf: ["🐺", "野良おおかみ|Wolf|野狼|늑대", 34, [m({a: 9, h: 2}), m({a: 13}), m({w: 1, a: 7})], 2],
        bigrock: ["🗿", "大岩|Great Rock|大岩|큰 바위", 70, [m({b: 14}), m({a: 16}), m({a: 10, v: 1})], 3],
        buchou: ["👹", "ノイズ団部長|Noise Boss|噪音团部长|노이즈단 부장", 66, [m({s: 2, a: 6}), m({a: 14}), m({a: 9, h: 2})], 3],
        babydrag: ["🐉", "子どもドラゴン|Baby Dragon|幼龙|아기 용", 62, [m({a: 12}), m({a: 7, w: 2}), m({a: 18})], 3],
        witch: ["🧙", "黒魔女|Dark Witch|黑魔女|흑마녀", 56, [m({v: 2, w: 2}), m({a: 15}), m({a: 8, h: 2})], 3],
        knight: ["🛡️", "ガラクタ ナイト|Junk Knight|废料骑士|고철 기사", 78, [m({b: 16}), m({a: 14}), m({a: 10, s: 1})], 3],
        shadow: ["🌑", "ノイズの影|Noise Shadow|噪音之影|노이즈의 그림자", 95, [m({a: 10, h: 2}), m({b: 15, s: 2}), m({a: 18}), m({w: 2, v: 2, a: 8})], 4],
        dragon: ["🐲", "広場のドラゴン|Plaza Dragon|广场之龙|광장의 용", 110, [m({a: 14}), m({a: 7, h: 3}), m({s: 3, b: 10}), m({a: 24})], 4],
        king: ["👑", "ノイズ王|Noise King|噪音王|노이즈 왕", 105, [m({s: 2, a: 8}), m({a: 13, h: 2}), m({b: 20}), m({a: 22, v: 1})], 4],
        vortex: ["🌀", "乱れ渦|Chaos Vortex|紊乱漩涡|혼돈의 소용돌이", 100, [m({w: 2, a: 10}), m({a: 5, h: 4}), m({v: 2, s: 2}), m({a: 20})], 4]
    };
    const TOP = 24;
    const FK = Object.keys(FOES), byTier = (n) => FK.filter((k) => FOES[k][4] === n);

    // ---------- できごと ----------
    const EVENTS = {
        spring: {i: "⛲", t: "不思議な泉|Mysterious Spring|神秘泉水|신비한 샘", d: "すきとおった水がわいている…|Crystal-clear water bubbles up…|清澈的泉水涌出…|맑은 물이 솟아요…",
            o: [["飲む（HP +15。3割でHP -8）|Drink (+15 HP, 30%: -8 HP)|喝（HP+15，30%概率HP-8）|마신다 (HP+15, 30%: HP-8)", "spring_drink"], ["立ち去る|Leave|离开|떠난다", "leave"]]},
        bag: {i: "👝", t: "落ちている袋|A Dropped Pouch|掉落的小袋|떨어진 주머니", d: "道ばたに袋が落ちている。|A pouch lies by the road.|路边有个小袋。|길가에 주머니가 떨어져 있어요.",
            o: [["拾う（コイン +30）|Take it (+30 gold)|捡起（金币+30）|줍는다 (골드 +30)", "bag_take"], ["触らない|Leave it|不碰|건드리지 않는다", "leave"]]},
        noise: {i: "👺", t: "ノイズ団の取引|Noise Gang's Deal|噪音团的交易|노이즈단의 거래", d: "「HPを少しよこせば、いいカードをやるぜ」|“Give me some HP and I'll give you a good card.”|“给我点HP，我就给你好卡。”|“HP를 좀 주면 좋은 카드를 주지.”",
            o: [["受ける（HP -10・強いカード）|Accept (-10 HP, a strong card)|接受（HP-10，获得强力卡牌）|받는다 (HP-10, 강한 카드)", "noise_deal"], ["断る|Refuse|拒绝|거절한다", "leave"]]},
        story: {i: "🧓", t: "旅の話|Traveler's Tale|旅人的故事|여행자의 이야기", d: "老人が「コイン20でとっておきの話を…」|An old man offers a tale for 20 gold.|老人说“20金币给你讲个绝招”。|노인이 “20골드에 비법을 알려주지”라고 해요.",
            o: [["聞く（コイン -20・力 +1）|Listen (-20 gold, +1 Strength)|听（金币-20，力量+1）|듣는다 (골드-20, 힘+1)", "story_buy"], ["立ち去る|Leave|离开|떠난다", "leave"]]},
        shrine: {i: "⛩️", t: "古い祠|Old Shrine|古老神龛|오래된 사당", d: "こけの生えた祠がある。|A mossy shrine stands here.|这里有座长满青苔的神龛。|이끼 낀 사당이 있어요.",
            o: [["祈る（最大HP +6）|Pray (Max HP +6)|祈祷（最大HP+6）|기도한다 (최대 HP+6)", "shrine_pray"], ["荒らす（遺物・HP -12）|Plunder (relic, -12 HP)|洗劫（遗物，HP-12）|뒤진다 (유물, HP-12)", "shrine_rob"], ["立ち去る|Leave|离开|떠난다", "leave"]]},
        onigiri: {i: "🍙", t: "おにぎり屋さん|Rice Ball Stall|饭团摊|주먹밥 가게", d: "いいにおいがする。|It smells great.|闻起来很香。|맛있는 냄새가 나요.",
            o: [["買う（コイン -20・HP +14）|Buy (-20 gold, +14 HP)|购买（金币-20，HP+14）|산다 (골드-20, HP+14)", "onigiri_buy"], ["あいさつ（HP +4）|Greet (+4 HP)|打招呼（HP+4）|인사한다 (HP+4)", "onigiri_greet"]]}
    };
    const EK = Object.keys(EVENTS);

    // ---------- つよくなる ----------
    const UPS = [
        ["hp", "最大HP|Max HP|最大HP|최대 HP", "冒険の初めの最大HP +6|+6 starting max HP|初始最大HP+6|시작 최대 HP +6", 5, [40, 70, 100, 140, 180]],
        ["gold", "スタートのコイン|Starting gold|初始金币|시작 골드", "初めからコイン +20|+20 starting gold|初始金币+20|시작 골드 +20", 5, [30, 50, 70, 90, 110]],
        ["str", "力|Strength|力量|힘", "初めから力 +1|+1 Strength at start|初始力量+1|시작 힘 +1", 3, [120, 220, 320]],
        ["heal", "休む力|Resting|休息力|휴식 회복", "休むときの回復 +10%|+10% rest healing|休息回复+10%|휴식 회복 +10%", 3, [60, 100, 140]],
        ["pick", "カード選び|Card choice|选卡|카드 선택", "報酬のカードが1枚増える|One more card choice|奖励多一张可选|보상 카드 선택지 +1", 1, [200]],
        ["relic", "スタートの遺物|Starting relic|初始遗物|시작 유물", "初めからランダムな遺物 +1|A random relic at start|开局随机遗物+1|시작 시 랜덤 유물 +1", 2, [150, 300]]
    ];

    // ---------- じっせき ----------
    const ACH = [
        ["a1", "初めてのクリア|First victory|首次通关|첫 클리어", (m_) => m_.wins >= 1],
        ["a2", "6階に到達|Reach floor 6|到达第6层|6층 도달", (m_) => m_.bestFloor >= 6],
        ["a3", "難しさ2を解放|Unlock difficulty 2|解锁难度2|난이도 2 해금", (m_) => m_.asc >= 2],
        ["a4", "敵を50体倒す|Defeat 50 foes|击败50个敌人|적 50마리 처치", (m_) => m_.kills >= 50],
        ["a5", "5回冒険する|Make 5 runs|冒险5次|5번 모험", (m_) => m_.runs >= 5],
        ["a6", "カードを20種類見る|See 20 cards|见到20种卡牌|카드 20종 확인", (m_) => Object.keys(m_.seen).length >= 20],
        ["a7", "今日のチャレンジをクリア|Clear a Daily Challenge|通关每日挑战|데일리 챌린지 클리어", (m_) => (m_.dwins || 0) >= 1],
        ["a8", "5日連続で遊ぶ|Play 5 days in a row|连续玩5天|5일 연속 플레이", (m_) => m_.streak >= 5]
    ];

    // ---------- ほぞん ----------
    const dayNo = () => PBG.dayNo();
    function META(){
        const s = PBG.sv(), d = s.tw || (s.tw = {});
        const def = {coin: 0, up: {}, runs: 0, wins: 0, bestFloor: 0, asc: 0, sel: 0, kills: 0, seen: {}, rseen: {}, ach: {}, streak: 0, last: -9, dwins: 0, ddone: -1, dbest: 0, run: null};
        Object.keys(def).forEach((k) => { if(d[k] === undefined) d[k] = def[k]; });
        return d;
    }
    const upLv = (id) => META().up[id] || 0;
    PBG.onMeet = ((prev) => (i, kind, p) => { if(prev) prev(i, kind, p); try{ const M = META(); M.coin += kind === "new" ? 10 : 2; }catch(_e){} })(PBG.onMeet);

    // ---------- 乱数 ----------
    let R = null, B = null;
    function rnd(){ R.rs = (R.rs + 0x6D2B79F5) >>> 0; let x = R.rs; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }
    const ri = (n) => Math.floor(rnd() * n);
    const pickOf = (arr) => arr[ri(arr.length)];
    function shuffle(a){ for(let i = a.length - 1; i > 0; i--){ const j = ri(i + 1); const x = a[i]; a[i] = a[j]; a[j] = x; } return a; }

    // ---------- 見た目 ----------
    function css(){
        if(document.getElementById("twCss")) return;
        const st = document.createElement("style"); st.id = "twCss";
        st.textContent = ".tw{min-width:0}.tw *{box-sizing:border-box}.tw .row{flex-wrap:wrap}.tw-top{display:flex;flex-wrap:wrap;gap:6px 10px;font-size:.86em;margin:4px 0;align-items:center}.tw-top b{white-space:nowrap}"
            + ".tw-bar{height:9px;border-radius:5px;background:rgba(255,255,255,.14);overflow:hidden;margin:3px 0}.tw-bar i{display:block;height:100%;background:linear-gradient(90deg,#ff7a7a,#ffb36b)}.tw-bar.me i{background:linear-gradient(90deg,#3ddc84,#8be9a8)}"
            + ".tw-foes{display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:6px;margin:6px 0}.tw-foe{display:block;width:100%;text-align:center;padding:6px 4px;border-radius:12px;border:2px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);font:inherit;color:inherit;min-width:0}"
            + ".tw-foe.sel{border-color:#f4c752;background:rgba(244,199,82,.12)}.tw-foe.dead{opacity:.25}.tw-foe .em{font-size:2.3em;line-height:1.1;display:block}.tw-foe small{display:block;font-size:.76em;opacity:.9;overflow-wrap:anywhere}.tw-int{font-weight:800;font-size:.9em}"
            + ".tw-me{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;padding:6px 8px;border-radius:12px;background:rgba(61,220,132,.08);border:1px solid rgba(61,220,132,.3);margin:6px 0;font-size:.9em}.tw-me .grow{flex:1 1 140px;min-width:0}"
            + ".tw-hand{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:6px;margin:6px 0}.tw-c{display:block;width:100%;text-align:left;border-radius:12px;padding:6px 7px;min-height:92px;border:2px solid var(--c,#888);background:rgba(255,255,255,.06);font:inherit;color:inherit;min-width:0;position:relative}"
            + ".tw-c b{display:block;font-size:.86em;padding-right:22px;overflow-wrap:anywhere}.tw-c small{display:block;font-size:.74em;opacity:.92;margin-top:2px;overflow-wrap:anywhere}.tw-c .co{position:absolute;right:4px;top:4px;min-width:20px;height:20px;border-radius:10px;background:var(--c,#888);color:#10182c;font-weight:900;font-size:.78em;text-align:center;line-height:20px}"
            + ".tw-c[disabled]{opacity:.38}.tw-c.rare{box-shadow:0 0 10px rgba(244,199,82,.55)}.tw-c.new:after{content:'NEW';position:absolute;left:4px;bottom:3px;font-size:.62em;font-weight:800;color:#f4c752}"
            + ".tw-node{display:block;width:100%;text-align:left;padding:10px 12px;border-radius:12px;font:inherit;margin:6px 0}.tw-box{padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16);margin:6px 0}"
            + ".tw-log{font-size:.8em;opacity:.9;min-height:2.4em;margin:4px 0;overflow-wrap:anywhere}.tw-chip{display:inline-block;padding:2px 7px;border-radius:9px;background:rgba(255,255,255,.1);margin:2px;font-size:.8em;max-width:100%;overflow-wrap:anywhere}"
            + ".tw-big{font-size:3em;text-align:center;line-height:1.2}.tw-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:5px}.tw-g .tw-chip{margin:0;text-align:center}.tw-dim{opacity:.35}"
            + "@keyframes twhit{0%{transform:translateX(0)}25%{transform:translateX(-5px)}50%{transform:translateX(5px)}100%{transform:translateX(0)}}.tw-hit{animation:twhit .25s}@keyframes twpop{0%{transform:scale(.8);opacity:.2}100%{transform:scale(1);opacity:1}}.tw-pop{animation:twpop .22s}"
            + "@media (prefers-reduced-motion:reduce){.tw-hit,.tw-pop{animation:none}}";
        document.head.appendChild(st);
    }
    // 3Dの 塔の 部屋（自分と 仲間と 敵）
    let stopScene = null;
    function scene(){
        if(stopScene){ stopScene(); stopScene = null; }
        const el = document.getElementById("tw3d"); if(!el || !PBG.d3 || !B || !R) return;
        let v; try{ v = PBG.d3.view(el, {w: 360, h: 180, sky: ["#120c2e", "#4a2f6a"], eye: [0, 3.5, 8.2], at: [0, .9, 0], fov: 34}); }catch(_e){ return; }
        const b = B, run = R, hit = B.sfx3d || {}; B.sfx3d = null;
        let raf = 0, last = 0, alive_ = true, t0 = 0;
        const frame = (now) => {
            if(!alive_) return; if(!el.isConnected){ alive_ = false; return; }
            const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; const t = v.time; t0 += dt;
            v.begin(); v.box(0, -.3, 0, 11, .55, 6, "#5b4a72");
            for(let i = -5; i <= 5; i++) v.box(i, -.01, 0, .92, .03, 5.6, i % 2 ? "#6c5a86" : "#62507c");
            v.box(0, 1.9, -3, 11, 4, .25, "#3b2d5c"); for(let i = -2; i <= 2; i++){ v.box(i * 2.2, 2.2, -2.83, .8, 1.2, .06, "#8fb8ff", {e: .5}); v.ball(i * 2.2, 2.82, -2.83, .8, .8, .08, "#8fb8ff", {e: .5}); }
            [-4.6, 4.6].forEach((x, k) => { v.cyl(x, 1, -2, .5, 2.2, .5, "#8a7aa8"); v.ball(x, 2.35 + Math.sin(t * 5 + k) * .05, -2, .5, .66, .5, "#ffb84a", {e: 1}); });
            PBG.d3.M.hero(v, -3.1, 0, .5, {ry: 1.6, s: .95, floor: 0});
            run.party.slice(0, 2).forEach((c, k) => { PBG.d3.M.monster(v, -4, 0, -.8 + k * 2, {s: .6, f: k * 7 + 3, face: 1}); v.label(-4, 1.25, -.8 + k * 2, c.e, {size: 15}); });
            const n = b.foes.length;
            b.foes.forEach((f, i) => {
                const x = 1.2 + i * (n > 2 ? 1.5 : 1.9) + (hit.f && hit.f[i] && t0 < .35 ? (Math.random() - .5) * .3 : 0), z = i % 2 ? -.7 : .3, big = b.kind === "boss" ? 1.9 : b.kind === "elite" && i === 0 ? 1.45 : .8 + f.tier * .12;
                if(f.hp > 0){ if(f.id === "ghost") PBG.d3.M.ghost(v, x, .1, z, big); else PBG.d3.M.monster(v, x, 0, z, {s: big, f: FK.indexOf(f.id), face: -1, boss: b.kind === "boss"}); v.label(x, big * 1.5 + .45, z, f.e, {size: b.kind === "boss" ? 30 : 20}); }
                else PBG.d3.M.monster(v, x, 0, z, {s: big, f: 0, down: true});
                if(i === b.tg && f.hp > 0) v.cone(x, big * 1.5 + 1.05 + Math.sin(t * 6) * .1, z, .3, -.35, .3, "#ffe27a", {e: 1});
            });
            v.end(dt); raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
        if(hit.f) b.foes.forEach((f, i) => { if(hit.f[i]) v.burst(1.2 + i * 1.9, 1, i % 2 ? -.7 : .3, ["#ffe27a", "#ffffff"], 16, .9); });
        if(hit.p){ v.burst(-3.1, 1.2, .5, "#ff7a7a", 14, .8); v.shake(.3); }
        stopScene = () => { alive_ = false; cancelAnimationFrame(raf); };
    }
    function show(html, title){
        css();
        const root = document.getElementById("twRoot");
        if(root){ root.innerHTML = html; return; }
        PBG.sheet(PBG.head("🏮 " + P(S.title), P(S.sub)) + '<div class="tw" id="twRoot">' + html + '</div>');
    }
    const btn = (label, act, d, cls) => '<button type="button"' + (cls ? ' class="' + cls + '"' : "") + ' data-t="pbg:' + act + '"' + (d ? " " + Object.keys(d).map((k) => 'data-' + k + '="' + esc(String(d[k])) + '"').join(" ") : "") + ">" + label + "</button>";
    const bar = (v, mx, cls) => '<div class="tw-bar ' + (cls || "") + '"><i style="width:' + Math.max(0, Math.min(100, v / Math.max(1, mx) * 100)) + '%"></i></div>';

    // ---------- なかま ----------
    function mates(){
        const s = PBG.sv(), ids = (s.party || []).slice(0, 2), out = [];
        ids.forEach((i) => { const p = PBG.npc(i), hl = (s.hl && s.hl[i]) || 1; out.push({n: p.name, e: p.emo, ty: p.ty, pow: p.pow, b: Math.floor(hl / 5)}); });
        if(!out.length) out.push({n: P(S.defComp), e: "🏮", ty: 2, pow: 2, b: 0});
        return out;
    }
    const TYN = [["🛡", "ターン初めにブロック|Block at turn start|回合开始格挡|턴 시작 방어"], ["⚔️", "最初の攻撃ダメージ +|First attack +dmg|首次攻击加伤|첫 공격 추가 피해"], ["🏹", "ターン初めに敵にダメージ|Hit a foe at turn start|回合开始攻击敌人|턴 시작 시 적 공격"]];
    const mateVal = (c) => c.ty === 0 ? 2 + c.pow + c.b : c.ty === 1 ? 1 + c.pow + c.b : 1 + c.pow + c.b;

    // ---------- ぼうけんの はじまり ----------
    const MODS = [
        ["💪", "力 +1でスタート|Start with +1 Strength|力量+1开局|힘+1로 시작"], ["💰", "コイン +60でスタート|Start with +60 gold|开局金币+60|골드 +60으로 시작"],
        ["🫧", "敵のHPが15%減る|Foes have 15% less HP|敌人HP减少15%|적 HP 15% 감소"], ["❤️", "最大HP +15|Max HP +15|最大HP+15|최대 HP +15"],
        ["🛡", "毎ターンブロック2|2 Block each turn|每回合格挡2|매 턴 방어 2"], ["🃏", "手札 +1枚|+1 card in hand|手牌+1|손패 +1"]
    ];
    const modOf = () => MODS[dayNo() % MODS.length];
    function newRun(daily){
        const M = META();
        const asc = daily ? Math.min(M.asc, 2) : Math.min(M.sel, M.asc);
        R = {rs: ((daily ? 777000 + dayNo() : (Date.now() & 0x7fffffff)) >>> 0), daily: !!daily, asc, f: 1, hp: 0, mhp: 0, gold: 0, str0: 0, deck: [], relics: [], phase: "map", opts: [], cur: null, kills: 0, buys: 0, mod: daily ? dayNo() % MODS.length : -1};
        R.deck = ["hit", "hit", "hit", "hit", "hit", "def", "def", "def", "def", "lit"].map((id) => ({id, up: 0}));
        R.mhp = 70 + 6 * upLv("hp") + (R.mod === 3 ? 15 : 0); R.hp = R.mhp;
        R.gold = 30 + 20 * upLv("gold") + (R.mod === 1 ? 60 : 0);
        R.str0 = upLv("str") + (R.mod === 0 ? 1 : 0);
        for(let k = 0; k < upLv("relic"); k++){ const left = RK.filter((r) => R.relics.indexOf(r) < 0); if(left.length) gainRelic(pickOf(left)); }
        R.party = mates();
        M.run = null; genOpts(); saveRun(); markSeen();
        sfx("go");
        view();
    }
    function saveRun(){ try{ META().run = JSON.parse(JSON.stringify(R)); PBG.save(); }catch(_e){} }
    function markSeen(){ const M = META(); R.deck.forEach((c) => { M.seen[c.id] = 1; }); R.relics.forEach((r) => { M.rseen[r] = 1; }); }
    function gainRelic(id){ if(R.relics.indexOf(id) >= 0) return; R.relics.push(id); if(id === "scarf"){ R.mhp += 12; R.hp += 12; } try{ META().rseen[id] = 1; }catch(_e){} }

    function genOpts(){
        const f = R.f; let o;
        if(f === TOP) o = ["boss"]; else if(f % 6 === 0) o = ["elite"];
        else if(f === 1) o = ["battle", "event"];
        else if(f % 6 === 5) o = f === TOP - 1 ? ["rest", "shop", "battle"] : ["rest", "battle", "event"];
        else {
            const W = [["battle", 40], ["event", 16], ["shop", 10], ["rest", 12], ["treasure", 8]]; if(f >= 3) W.push(["elite", 14]);
            o = []; const n = rnd() < .45 ? 3 : 2;
            while(o.length < n){ let tot = 0; W.forEach((w) => { if(o.indexOf(w[0]) < 0) tot += w[1]; }); let r = rnd() * tot; for(const w of W){ if(o.indexOf(w[0]) >= 0) continue; r -= w[1]; if(r <= 0){ o.push(w[0]); break; } } }
            if(o.indexOf("battle") < 0 && rnd() < .5) o[0] = "battle";
        }
        R.opts = o; R.phase = "map"; R.cur = null;
    }

    // ---------- がめん（ホーム）----------
    function home(){
        PBG.stop(); R = null; B = null;
        const M = META(), s = PBG.sv(), run = M.run;
        const mt = mates();
        const dd = M.ddone === dayNo();
        const mod = modOf();
        const ach = ACH.filter((a) => M.ach[a[0]]).length;
        const html = '<div class="tw-box"><div class="tw-top"><b>' + P(S.coin) + " " + M.coin + '</b><span>' + P(S.wins) + " " + M.wins + " / " + M.runs + '</span><span>' + P(S.best) + " " + fill(P(S.floor), {n: M.bestFloor}) + '</span>' + (M.streak > 1 ? "<span>🔥 " + fill(P(S.streak), {n: M.streak}) + "</span>" : "") + '</div>' +
            '<div class="tw-top"><span>' + P(S.party) + "：" + mt.map((c) => c.e + esc(c.n)).join(" ") + '</span></div><div class="meta">' + P(S.partyHint) + '</div></div>' +
            (run ? '<div class="row">' + btn(P(S.cont) + "（" + fill(P(S.floor), {n: run.f}) + "）", "t_resume") + '</div>' : "") +
            '<div class="tw-box"><b>' + P(S.diff) + " " + M.sel + (M.sel >= M.asc && M.asc > 0 ? " (MAX)" : "") + '</b> ' + btn("◀", "t_asc", {d: -1}, "button-secondary") + btn("▶", "t_asc", {d: 1}, "button-secondary") +
            '<div class="meta">' + (M.sel === 0 ? P(["普通|Normal|普通|보통"].join("")) : fill(P(["敵が強くなる（HP +{h}%・攻撃 +{a}）|Foes are tougher (HP +{h}%, attack +{a})|敌人更强（HP+{h}%，攻击+{a}）|적이 강해짐 (HP +{h}%, 공격 +{a})"].join("")), {h: M.sel * 8, a: M.sel})) + " ／ " + fill(P(["クリアで次の難しさが開く|Win to unlock the next level|通关后解锁下一难度|클리어하면 다음 난이도 해금"].join("")), {}) + '</div></div>' +
            '<div class="row">' + btn(P(S.start), "t_new") + '</div>' +
            '<div class="tw-box"><b>' + P(S.dayMod) + "：" + mod[0] + " " + esc(P(mod[1])) + '</b><div class="row">' + (dd ? '<span class="meta">' + P(S.dailyDone) + "</span>" : btn(P(S.daily), "t_daily")) + '</div></div>' +
            '<div class="row">' + btn(P(S.ups), "t_ups", null, "button-secondary") + btn(P(S.dex) + "（" + ach + "/" + ACH.length + "）", "t_dex", null, "button-secondary") + btn(P(S.how), "t_how", null, "button-secondary") + '</div>' +
            '<div class="row">' + btn(P(S.list), "menu", null, "button-secondary") + '</div>';
        const root = document.getElementById("twRoot"); if(root) root.innerHTML = html; else show(html);
    }
    function panel(inner){ show(inner + '<div class="row">' + btn(P(S.home), "t_home", null, "button-secondary") + "</div>"); }

    // ---------- 画面の出しわけ ----------
    function topBar(){
        return '<div class="tw-top"><b>🏮 ' + fill(P(S.floor), {n: R.f}) + '</b><span>❤️ ' + R.hp + "/" + R.mhp + '</span><span>🪙 ' + R.gold + '</span><span>🃏 ' + R.deck.length + "</span>" + (R.daily ? "<span>📅</span>" : "") + (R.asc ? "<span>⭐" + R.asc + "</span>" : "") + '</div>' +
            '<div>' + R.relics.map((r) => '<span class="tw-chip" title="' + esc(P(RELICS[r][2])) + '">' + RELICS[r][0] + " " + esc(P(RELICS[r][1])) + "</span>").join("") + "</div>";
    }
    function view(){
        if(!R) return home();
        const ph = R.phase;
        if(ph === "map") return viewMap();
        if(ph === "battle") return B ? viewBattle() : startNode(true);
        if(ph === "reward") return viewReward();
        if(ph === "rest") return viewRest();
        if(ph === "shop") return viewShop();
        if(ph === "treasure") return viewTreasure();
        if(ph === "event") return viewEvent();
        if(ph === "end") return viewEnd();
        home();
    }
    const NODEI = {battle: "⚔️", elite: "💀", boss: "👑", rest: "🏕️", shop: "🛒", treasure: "🎁", event: "❓"};
    function viewMap(){
        show(topBar() + '<h4 style="margin:8px 0 2px">' + P(S.map) + '</h4>' + R.opts.map((o, i) => '<button type="button" class="tw-node button-secondary" data-t="pbg:t_go" data-i="' + i + '">' + NODEI[o] + " <b>" + esc(P(S[o])) + "</b></button>").join("") +
            '<div class="row">' + btn(P(S.home), "t_home", null, "button-secondary") + "</div>");
    }
    function startNode(resume){
        const o = resume ? R.cur : R.opts[R.cur0];
        const ty = o.type || o;
        R.cur = R.cur && R.cur.type === ty ? R.cur : {type: ty};
        if(ty === "battle" || ty === "elite" || ty === "boss"){
            if(!R.cur.foes){
                let ids;
                if(ty === "boss") ids = [pickOf(byTier(4))];
                else if(ty === "elite") ids = R.f >= 18 ? [pickOf(byTier(3)), pickOf(byTier(2))] : [pickOf(byTier(3))];
                else { const tier = R.f <= 5 ? 1 : R.f <= 17 ? 2 : 3, pool = byTier(tier), n = tier === 3 ? 1 : (R.f >= 3 && R.f !== 7 && rnd() < .5 && tier === 1) || (R.f >= 9 && rnd() < .5) ? 2 : 1; ids = []; for(let k = 0; k < n; k++) ids.push(pickOf(pool)); if(tier === 2 && n === 1 && R.f >= 10) ids.push(pickOf(byTier(1))); if(tier === 3 && R.f >= 21) ids.push(pickOf(byTier(1))); }
                R.cur.foes = ids;
            }
            R.phase = "battle"; saveRun(); startBattle(R.cur.foes, ty);
        } else if(ty === "rest"){ R.phase = "rest"; saveRun(); viewRest(); }
        else if(ty === "shop"){
            if(!R.cur.stock){ R.cur.stock = {cards: shuffle(POOL.slice()).slice(0, 4).map((id) => ({id, up: 0, p: [45, 60, 80][CD[id].r] + ri(10), sold: 0})), relic: (() => { const left = RK.filter((r) => R.relics.indexOf(r) < 0); return left.length ? {id: pickOf(left), p: 110 + ri(30), sold: 0} : null; })(), rm: 50, food: 35, fd: 0}; }
            R.phase = "shop"; saveRun(); viewShop();
        } else if(ty === "treasure"){
            if(!R.cur.t){ const left = RK.filter((r) => R.relics.indexOf(r) < 0); R.cur.t = left.length && rnd() < .6 ? {r: pickOf(left)} : {g: 40 + ri(30)}; if(R.cur.t.r) gainRelic(R.cur.t.r); else R.gold += R.cur.t.g; }
            R.phase = "treasure"; saveRun(); viewTreasure();
        } else if(ty === "event"){ if(!R.cur.ev) R.cur.ev = pickOf(EK); R.phase = "event"; saveRun(); viewEvent(); }
    }
    const nextFloor = () => { if(R.f % 6 === 0) R.hp = Math.min(R.mhp, R.hp + Math.round(R.mhp * .4)); R.f++; R.cur = null; B = null; if(R.f > TOP){ finish(true); return; } genOpts(); saveRun(); view(); };

    // ---------- バトル ----------
    function mkFoe(id){
        const d = FOES[id], sc = 1 + 0.02 * R.f + 0.07 * R.asc - (R.mod === 2 ? 0.15 : 0);
        const hp = Math.max(5, Math.round(d[2] * sc));
        return {id, e: d[0], n: d[1], hp, mhp: hp, pat: d[3], i: 0, blk: 0, str: 0, weak: 0, vuln: 0, tier: d[4]};
    }
    function startBattle(ids, kind){
        B = {kind, foes: ids.map(mkFoe), hand: [], dr: shuffle(R.deck.map((c, k) => ({id: c.id, up: c.up, k}))), di: [], ex: [], en: 0, turn: 0, blk: 0, str: R.str0 + (hasR("star") ? 1 : 0), weak: 0, vuln: 0, tg: 0, log: [], over: null, fa: false, fx: {}, kills: 0};
        if(hasR("charm")) B.blk += 8;
        if(hasR("mirror")) B.foes.forEach((f) => { f.vuln += 2; });
        B.foes.forEach((f) => { f.intent = f.pat[0]; });
        beginTurn(); view();
    }
    function drawN(n){
        for(let k = 0; k < n; k++){
            if(B.hand.length >= 10) return;
            if(!B.dr.length){ if(!B.di.length) return; B.dr = shuffle(B.di); B.di = []; }
            B.hand.push(B.dr.pop());
        }
    }
    const alive = () => B.foes.filter((f) => f.hp > 0);
    function beginTurn(){
        B.turn++; B.fa = false; B.blk = 0; B.en = 3 + (B.turn === 1 && hasR("shoes") ? 1 : 0);
        if(hasR("chick")) B.blk += 3; if(R.mod === 4) B.blk += 2;
        R.party.forEach((c) => { if(c.ty === 0) B.blk += mateVal(c); });
        drawN(5 + (hasR("map") ? 1 : 0) + (R.mod === 5 ? 1 : 0));
        R.party.forEach((c) => { if(c.ty === 2){ const a = alive(); if(a.length){ hurt(pickOf(a), mateVal(c), true); } } });
        if(!alive().length){ winBattle(); return; }
        if(!B.foes[B.tg] || B.foes[B.tg].hp <= 0) B.tg = B.foes.indexOf(alive()[0]);
    }
    function hurt(f, base, atk){
        let v = base + B.str + (atk && hasR("fist") ? 1 : 0);
        if(atk && !B.fa){ B.fa = true; R.party.forEach((c) => { if(c.ty === 1) v += mateVal(c); }); }
        if(hasR("drum") && R.hp * 2 <= R.mhp) v *= 1.25;
        if(B.weak > 0) v *= .75;
        if(f.vuln > 0) v *= 1.5;
        v = Math.max(0, Math.floor(v));
        const ab = Math.min(f.blk, v); f.blk -= ab; f.hp -= v - ab; B.fx.f = B.fx.f || {}; B.fx.f[B.foes.indexOf(f)] = 1;
        if(f.hp <= 0){ f.hp = 0; B.kills++; }
        return v;
    }
    function playCard(i){
        if(!B || B.over || R.phase !== "battle") return;
        const c = B.hand[i]; if(!c) return; const d = CD[c.id];
        if(d.cost > B.en){ return; }
        const e = eff(c.id, c.up); let tg = B.foes[B.tg]; if(!tg || tg.hp <= 0){ tg = alive()[0]; B.tg = B.foes.indexOf(tg); }
        B.en -= d.cost; B.hand.splice(i, 1);
        if(e.d){ for(let k = 0; k < (e.hits || 1); k++){ const t2 = tg.hp > 0 ? tg : alive()[0]; if(t2) hurt(t2, e.d, true); } }
        if(e.D) alive().forEach((f) => hurt(f, e.D, true));
        if(e.b) B.blk += e.b;
        if(e.h){ R.hp = Math.min(R.mhp, R.hp + e.h); }
        if(e.w && tg) tg.weak += e.w; if(e.v && tg) tg.vuln += e.v;
        if(e.s) B.str += e.s;
        if(e.e) B.en += e.e;
        if(e.sd){ R.hp -= e.sd; B.fx.p = 1; }
        if(e.dr) drawN(e.dr);
        if(e.x || d.type === "P") B.ex.push(c); else B.di.push(c);
        sfx(d.type === "A" ? "tap" : "sel");
        if(R.hp <= 0){ B.over = "lose"; endBattle(); return; }
        if(!alive().length){ winBattle(); return; }
        if(B.foes[B.tg].hp <= 0) B.tg = B.foes.indexOf(alive()[0]);
        viewBattle();
    }
    function foeAct(f){
        f.blk = 0; const mv = f.intent;
        if(mv.b) f.blk += mv.b; if(mv.s) f.str += mv.s;
        if(mv.a){
            for(let k = 0; k < (mv.h || 1); k++){
                let v = mv.a + f.str + R.asc + Math.floor(R.f / 6); if(f.weak > 0) v *= .75; if(B.vuln > 0) v *= 1.5; v = Math.max(0, Math.floor(v));
                const ab = Math.min(B.blk, v); B.blk -= ab; const dm = v - ab; if(dm > 0){ R.hp -= dm; B.fx.p = 1; }
            }
        }
        if(mv.w) B.weak += mv.w; if(mv.v) B.vuln += mv.v;
        f.i++; f.intent = f.pat[f.i % f.pat.length];
    }
    function endTurn(){
        if(!B || B.over) return;
        B.di.push(...B.hand); B.hand = [];
        alive().forEach((f) => { foeAct(f); });
        alive().forEach((f) => { if(f.weak > 0) f.weak--; if(f.vuln > 0) f.vuln--; });
        if(B.weak > 0) B.weak--; if(B.vuln > 0) B.vuln--;
        if(R.hp <= 0){ B.over = "lose"; endBattle(); return; }
        beginTurn(); if(!B.over && R.phase === "battle") viewBattle();
    }
    function intentOf(mv){
        const o = [];
        if(mv.a) o.push("⚔" + (mv.h ? mv.a + "×" + mv.h : mv.a)); if(mv.b) o.push("🛡" + mv.b); if(mv.s) o.push("💪" + mv.s); if(mv.w) o.push("💧" + mv.w); if(mv.v) o.push("🔻" + mv.v);
        return o.join(" ");
    }
    function dmgPreview(f){ const mv = f.intent; if(!mv.a) return 0; let v = mv.a + f.str + R.asc + Math.floor(R.f / 6); if(f.weak > 0) v *= .75; if(B.vuln > 0) v *= 1.5; return Math.max(0, Math.floor(v)) * (mv.h || 1); }
    function viewBattle(){
        const fx = B.fx || {}; B.fx = {};
        const foes = B.foes.map((f, i) => '<button type="button" class="tw-foe' + (i === B.tg && f.hp > 0 ? " sel" : "") + (f.hp <= 0 ? " dead" : "") + (fx.f && fx.f[i] ? " tw-hit" : "") + '" data-t="pbg:t_tg" data-i="' + i + '"><span class="em">' + f.e + '</span><b style="font-size:.84em;overflow-wrap:anywhere">' + esc(P(f.n)) + '</b>' + bar(f.hp, f.mhp) + '<small>' + f.hp + "/" + f.mhp + (f.blk ? " 🛡" + f.blk : "") + (f.str ? " 💪" + f.str : "") + (f.weak ? " 💧" + f.weak : "") + (f.vuln ? " 🔻" + f.vuln : "") + '</small>' +
            (f.hp > 0 ? '<span class="tw-int">' + intentOf(f.intent) + (dmgPreview(f) && B.blk ? "" : "") + '</span>' : "") + '</button>').join("");
        const hand = B.hand.map((c, i) => { const d = CD[c.id], M = META(); return '<button type="button" class="tw-c' + (d.r === 2 ? " rare" : "") + '" style="--c:' + TYCOL[d.type] + '" data-t="pbg:t_play" data-i="' + i + '"' + (d.cost > B.en ? " disabled" : "") + '><span class="co">' + d.cost + '</span><b>' + esc(cname(c.id, c.up)) + '</b><small>' + esc(descOf(c.id, c.up)) + '</small></button>'; }).join("");
        const incoming = alive().reduce((a, f) => a + dmgPreview(f), 0);
        B.sfx3d = {f: fx.f, p: fx.p};
        show(topBar() + '<div class="pbg-play"><div id="tw3d"></div></div><div class="tw-foes">' + foes + '</div>' +
            '<div class="tw-me' + (fx.p ? " tw-hit" : "") + '"><div class="grow"><b>❤️ ' + R.hp + "/" + R.mhp + '</b>' + bar(R.hp, R.mhp, "me") + '</div><span>🛡 <b>' + B.blk + '</b></span><span>⚡ <b>' + B.en + '</b></span>' + (B.str ? "<span>💪" + B.str + "</span>" : "") + (B.weak ? "<span>💧" + B.weak + "</span>" : "") + (B.vuln ? "<span>🔻" + B.vuln + "</span>" : "") + (incoming ? '<span title="' + esc(P(["つぎに うける ダメージ|Incoming damage|将受到的伤害|받을 피해"].join(""))) + '">⚔→' + Math.max(0, incoming - B.blk) + '</span>' : "") + '</div>' +
            '<div class="tw-top">' + R.party.map((c) => '<span class="tw-chip">' + c.e + esc(c.n) + " " + TYN[c.ty][0] + mateVal(c) + '</span>').join("") + '<span class="meta">' + P(S.draw) + " " + B.dr.length + " ／ " + P(S.disc) + " " + B.di.length + '</span></div>' +
            '<div class="tw-hand tw-pop">' + hand + '</div><div class="row">' + btn(P(S.endTurn) + " ▶", "t_end") + '</div><div class="meta">' + P(S.selectTarget) + '</div>');
        scene();
    }
    function winBattle(){
        B.over = "win"; sfx("hi");
        const M = META(), kind = B.kind; R.kills += B.kills;
        let g = (8 + ri(10) + R.f) * (kind === "elite" ? 2 : 1) + (hasR("bag") ? 8 : 0); if(kind === "boss") g = 0;
        R.gold += g; if(hasR("soup")) R.hp = Math.min(R.mhp, R.hp + 4);
        if(kind === "boss"){ B = null; finish(true); return; }
        const n = 3 + upLv("pick"), cards = rollCards(n, kind === "elite");
        const rel = kind === "elite" ? (() => { const left = RK.filter((r) => R.relics.indexOf(r) < 0); return left.length ? pickOf(left) : null; })() : null;
        R.cur = {type: kind, rew: {g, cards, rel, took: false}}; if(rel) gainRelic(rel);
        R.phase = "reward"; B = null; saveRun(); viewReward();
        if(R.f % 6 === 0 && PBG.tale && PBG.tale.milestone) PBG.tale.milestone("tower", R.f, document.getElementById("twTail"));
    }
    function rollCards(n, elite){
        const out = [], W = elite ? [40, 40, 20] : [60, 32, 8];
        while(out.length < n){
            let r = rnd() * 100, rar = 0; for(let k = 0; k < 3; k++){ r -= W[k]; if(r <= 0){ rar = k; break; } }
            const pool = POOL.filter((id) => CD[id].r === rar && out.indexOf(id) < 0); if(!pool.length) continue; out.push(pickOf(pool));
        }
        return out;
    }
    function endBattle(){ B.over = "lose"; sfx("off"); B = null; finish(false); }
    function viewReward(){
        const r = R.cur.rew, M = META();
        show(topBar() + '<div class="tw-box"><b>🎉 ' + P(S.reward) + '</b><div>' + fill(P(S.gotGold), {n: r.g}) + (r.rel ? "<br>" + RELICS[r.rel][0] + " " + P(S.relicGot) + " " + esc(P(RELICS[r.rel][1])) + "：" + esc(P(RELICS[r.rel][2])) : "") + '</div></div>' +
            '<div id="twTail"></div>' + (r.took ? "" : '<h4 style="margin:8px 0 2px">' + P(S.pickCard) + '</h4><div class="tw-hand">' + r.cards.map((id, i) => '<button type="button" class="tw-c' + (CD[id].r === 2 ? " rare" : "") + (M.seen[id] ? "" : " new") + '" style="--c:' + TYCOL[CD[id].type] + '" data-t="pbg:t_take" data-i="' + i + '"><span class="co">' + CD[id].cost + '</span><b>' + esc(cname(id)) + '</b><small>' + esc(descOf(id)) + '</small></button>').join("") + '</div>') +
            '<div class="row">' + (r.took ? btn("▶ " + P(S.map), "t_next") : btn(P(S.skip), "t_skip", null, "button-secondary")) + "</div>");
    }
    // ---------- やすむ ----------
    function restHeal(){ return Math.round(R.mhp * (0.35 + 0.1 * upLv("heal")) * (hasR("fire") ? 1.5 : 1)); }
    function viewRest(){
        if(R.cur.upg){
            const list = R.deck.map((c, i) => ({c, i})).filter((x) => !x.c.up);
            show(topBar() + '<h4>' + P(S.upgradeCard) + '</h4><div class="tw-hand">' + (list.map((x) => '<button type="button" class="tw-c" style="--c:' + TYCOL[CD[x.c.id].type] + '" data-t="pbg:t_up" data-i="' + x.i + '"><span class="co">' + CD[x.c.id].cost + '</span><b>' + esc(cname(x.c.id, 1)) + '</b><small>' + esc(descOf(x.c.id, 1)) + '</small></button>').join("") || '<div class="meta">—</div>') + '</div><div class="row">' + btn(P(S.leave), "t_restback", null, "button-secondary") + "</div>");
            return;
        }
        show(topBar() + '<div class="tw-big">🏕️</div><div class="row">' + (R.cur.done ? "" : btn(fill(P(S.heal30), {n: restHeal()}), "t_sleep") + btn(P(S.upgradeCard), "t_upmenu")) + btn("▶ " + P(S.map), "t_next", null, R.cur.done ? "" : "button-secondary") + "</div>");
    }
    // ---------- おみせ ----------
    function viewShop(){
        const st = R.cur.stock;
        show(topBar() + '<h4 style="margin:6px 0">🛒 ' + P(S.shop) + '</h4><div class="tw-hand">' + st.cards.map((c, i) => '<button type="button" class="tw-c" style="--c:' + TYCOL[CD[c.id].type] + '" data-t="pbg:t_buyc" data-i="' + i + '"' + (c.sold ? " disabled" : "") + '><span class="co">' + CD[c.id].cost + '</span><b>' + esc(cname(c.id)) + '</b><small>' + esc(descOf(c.id)) + '</small><small><b>🪙' + (c.sold ? P(S.sold) : c.p) + '</b></small></button>').join("") + '</div>' +
            (st.relic ? '<div class="tw-box">' + RELICS[st.relic.id][0] + " <b>" + esc(P(RELICS[st.relic.id][1])) + "</b> — " + esc(P(RELICS[st.relic.id][2])) + '<div class="row">' + btn("🪙" + st.relic.p + " " + P(S.buy), "t_buyr", null, st.relic.sold ? "" : "") + "</div></div>" : "") +
            '<div class="row">' + btn(fill(P(S.food), {h: 15, n: st.food}), "t_food") + btn(fill(P(S.remove), {n: st.rm}), "t_rmmenu", null, "button-secondary") + btn("▶ " + P(S.map), "t_next", null, "button-secondary") + "</div>");
    }
    function viewRemove(){
        show(topBar() + '<h4>' + fill(P(S.remove), {n: R.cur.stock.rm}) + '</h4><div class="tw-hand">' + R.deck.map((c, i) => '<button type="button" class="tw-c" style="--c:' + TYCOL[CD[c.id].type] + '" data-t="pbg:t_rm" data-i="' + i + '"><span class="co">' + CD[c.id].cost + '</span><b>' + esc(cname(c.id, c.up)) + '</b><small>' + esc(descOf(c.id, c.up)) + '</small></button>').join("") + '</div><div class="row">' + btn(P(S.leave), "t_shopback", null, "button-secondary") + "</div>");
    }
    function viewTreasure(){
        const t = R.cur.t;
        show(topBar() + '<div class="tw-big">🎁</div><div class="tw-box">' + (t.r ? RELICS[t.r][0] + " " + P(S.relicGot) + "<br><b>" + esc(P(RELICS[t.r][1])) + "</b> — " + esc(P(RELICS[t.r][2])) : fill(P(S.gotGold), {n: t.g})) + '</div><div class="row">' + btn("▶ " + P(S.map), "t_next") + "</div>");
    }
    function viewEvent(){
        const ev = EVENTS[R.cur.ev];
        if(R.cur.msg){ show(topBar() + '<div class="tw-big">' + ev.i + '</div><div class="tw-box">' + esc(R.cur.msg) + '</div><div class="row">' + btn("▶ " + P(S.map), "t_next") + "</div>"); return; }
        show(topBar() + '<div class="tw-big">' + ev.i + '</div><div class="tw-box"><b>' + esc(P(ev.t)) + '</b><div>' + esc(P(ev.d)) + '</div></div>' + ev.o.map((o, i) => '<button type="button" class="tw-node button-secondary" data-t="pbg:t_ev" data-i="' + i + '">' + esc(P(o[0])) + '</button>').join(""));
    }
    function evDo(key){
        const M4 = (a) => P(a), say = (a) => { R.cur.msg = P(a); };
        if(key === "leave") say(["何もせずに立ち去った。|You walked away.|你什么也没做就离开了。|아무것도 하지 않고 떠났어요."]);
        else if(key === "spring_drink"){ if(rnd() < .3){ R.hp -= 8; say(["おなかが痛い…（HP -8）|Ouch, your stomach hurts… (-8 HP)|肚子疼…（HP-8）|배가 아파요… (HP-8)"]); } else { R.hp = Math.min(R.mhp, R.hp + 15); say(["元気が出た！（HP +15）|Refreshing! (+15 HP)|精神焕发！（HP+15）|기운이 났어요! (HP+15)"]); } }
        else if(key === "bag_take"){ R.gold += 30; say(["コインを30拾った！|Found 30 gold!|捡到30金币！|골드 30을 주웠어요!"]); }
        else if(key === "noise_deal"){ R.hp -= 10; const id = pickOf(POOL.filter((x) => CD[x].r === 2)); R.deck.push({id, up: 0}); META().seen[id] = 1; say(["強いカード「" + P(CD[id].n) + "」をもらった！|Got a strong card: " + P(CD[id].n) + "|获得强力卡牌：" + P(CD[id].n) + "|강한 카드를 받았어요: " + P(CD[id].n)]); }
        else if(key === "story_buy"){ if(R.gold < 20){ showToast(P(S.needGold)); return false; } R.gold -= 20; R.str0 += 1; say(["力 +1！ずっと強くなった。|Strength +1, permanently!|力量+1！永久提升。|힘 +1! 영구적으로 강해졌어요."]); }
        else if(key === "shrine_pray"){ R.mhp += 6; R.hp += 6; say(["最大HP +6！|Max HP +6!|最大HP+6！|최대 HP +6!"]); }
        else if(key === "shrine_rob"){ R.hp -= 12; const left = RK.filter((r) => R.relics.indexOf(r) < 0); if(left.length){ const r = pickOf(left); gainRelic(r); say(["遺物「" + P(RELICS[r][1]) + "」を手に入れた！（HP -12）|Got a relic: " + P(RELICS[r][1]) + " (-12 HP)|获得遗物：" + P(RELICS[r][1]) + "（HP-12）|유물 획득: " + P(RELICS[r][1]) + " (HP-12)"]); } else say(["何もなかった…（HP -12）|Nothing… (-12 HP)|什么都没有…（HP-12）|아무것도 없었어요… (HP-12)"]); }
        else if(key === "onigiri_buy"){ if(R.gold < 20){ showToast(P(S.needGold)); return false; } R.gold -= 20; R.hp = Math.min(R.mhp, R.hp + 14); say(["おいしい！（HP +14）|Yummy! (+14 HP)|真好吃！（HP+14）|맛있어요! (HP+14)"]); }
        else if(key === "onigiri_greet"){ R.hp = Math.min(R.mhp, R.hp + 4); say(["おまけをもらった！（HP +4）|Got a freebie! (+4 HP)|得到赠品！（HP+4）|덤을 받았어요! (HP+4)"]); }
        return true;
    }
    // ---------- おわり ----------
    function finish(win){
        const M = META();
        const base = R.f * 6 + R.kills + (win ? 120 : 0) + (R.asc * (win ? 30 : 0));
        let coins = base, firstDaily = false;
        if(R.daily && M.ddone !== dayNo()){ firstDaily = true; coins *= 2; M.ddone = dayNo(); M.streak = (M.last === dayNo() - 1) ? M.streak + 1 : 1; M.last = dayNo(); if(win){ M.dwins++; } coins += 10 * Math.min(M.streak, 7); }
        else if(!R.daily){ M.streak = (M.last === dayNo()) ? M.streak : ((M.last === dayNo() - 1) ? M.streak + 1 : 1); M.last = dayNo(); }
        const floor = win ? TOP : R.f;
        M.coin += coins; M.runs++; M.kills += R.kills; M.bestFloor = Math.max(M.bestFloor, floor);
        let unlocked = false, pcs = 0;
        if(win){ M.wins++; if(R.asc === M.asc && M.asc < 5){ M.asc++; M.sel = M.asc; unlocked = true; } pcs = R.asc + 1; const s = PBG.sv(); if(!M.pc) M.pc = {}; if(!M.pc[R.asc]){ M.pc[R.asc] = 1; s.pieces = (s.pieces || 0) + 3; pcs = 3; } else pcs = 0; }
        const newAch = []; ACH.forEach((a) => { if(!M.ach[a[0]] && a[2](M)){ M.ach[a[0]] = 1; M.coin += 50; newAch.push(a[1]); } });
        R.phase = "end"; R.res = {win, coins, floor, kills: R.kills, unlocked, pcs, newAch, firstDaily}; M.run = null; PBG.save(); sfx(win ? "mile" : "off");
        viewEnd();
        if(win && PBG.tale && PBG.tale.milestone) PBG.tale.milestone("tower", TOP, document.getElementById("twTail"));
    }
    function viewEnd(){
        const r = R.res;
        show('<div class="tw-big">' + (r.win ? "🏆" : "🏮") + '</div><h3 style="text-align:center;margin:4px 0">' + P(r.win ? S.victory : S.defeat) + '</h3><div id="twTail"></div><div class="tw-box"><div>' + fill(P(S.floorReached), {n: r.floor}) + '</div><div>' + fill(P(S.kills), {n: r.kills}) + '</div><div><b>' + fill(P(S.coinGain), {n: r.coins}) + '</b></div>' +
            (r.unlocked ? '<div>🔓 ' + P(["次の難しさが開いた！|Next difficulty unlocked!|解锁了下一难度！|다음 난이도 해금!"].join("")) + '</div>' : "") + (r.pcs ? '<div>🧩 +' + r.pcs + '</div>' : "") +
            r.newAch.map((a) => '<div>🏅 ' + esc(P(a)) + ' (+50)</div>').join("") + '</div><div class="row">' + btn(P(S.again), "t_new") + btn(P(S.home), "t_home", null, "button-secondary") + "</div>");
    }
    // ---------- つよくなる／ずかん／あそびかた ----------
    function viewUps(){
        const M = META();
        panel('<div class="tw-top"><b>' + P(S.coin) + " " + M.coin + '</b></div><div class="meta">' + P(S.mUp) + '</div>' + UPS.map((u) => { const lv = M.up[u[0]] || 0, full = lv >= u[3], cost = u[4][lv]; return '<div class="tw-box"><b>' + esc(P(u[1])) + '</b> ' + P(S.lv) + lv + "/" + u[3] + '<div class="meta">' + esc(P(u[2])) + '</div>' + (full ? '<span class="meta">' + P(S.maxed) + "</span>" : btn("🏮" + cost + " " + P(S.buy), "t_upbuy", {id: u[0]}, M.coin >= cost ? "" : "button-secondary")) + "</div>"; }).join(""));
    }
    function viewDex(){
        const M = META();
        panel('<h4>' + P(S.ach) + " " + ACH.filter((a) => M.ach[a[0]]).length + "/" + ACH.length + '</h4><div class="tw-g">' + ACH.map((a) => '<span class="tw-chip' + (M.ach[a[0]] ? "" : " tw-dim") + '">' + (M.ach[a[0]] ? "🏅 " : "🔒 ") + esc(P(a[1])) + '</span>').join("") + '</div>' +
            '<h4>' + P(S.cards) + " " + Object.keys(M.seen).filter((k) => CD[k]).length + "/" + CARDS.length + '</h4><div class="tw-g">' + CARDS.map((c) => '<span class="tw-chip' + (M.seen[c[0]] ? "" : " tw-dim") + '" style="border:1px solid ' + TYCOL[c[3]] + '">' + (M.seen[c[0]] ? esc(P(c[1])) : "？？？") + '</span>').join("") + '</div>' +
            '<h4>' + P(S.relics) + " " + Object.keys(M.rseen).filter((k) => RELICS[k]).length + "/" + RK.length + '</h4><div class="tw-g">' + RK.map((k) => '<span class="tw-chip' + (M.rseen[k] ? "" : " tw-dim") + '">' + (M.rseen[k] ? RELICS[k][0] + " " + esc(P(RELICS[k][1])) : "？？？") + '</span>').join("") + '</div>' +
            '<h4>' + P(S.foes) + " " + FK.length + '</h4><div class="tw-g">' + FK.map((k) => '<span class="tw-chip">' + FOES[k][0] + " " + esc(P(FOES[k][1])) + '</span>').join("") + '</div>');
    }
    function viewHow(){
        panel('<div class="tw-box">' + esc(P(S.howText)) + '</div><div class="tw-box">💧 ' + esc(P(S.weak)) + '<br>🔻 ' + esc(P(S.vuln)) + '<br>💪 ' + esc(P(S.strn)) + '<br>' + TYN.map((x) => x[0] + " " + esc(P(x[1]))).join("<br>") + '</div>');
    }

    // ---------- ボタンの うごき ----------
    const act = (name, fn) => { A[name] = async (node, d) => { try{ fn(node, d || {}); }catch(err){ if(window.console) console.error("[tower]", err); } }; };
    act("t_home", () => { PBG.stop(); R = null; B = null; home(); });
    act("t_new", () => newRun(false));
    act("t_daily", () => newRun(true));
    act("t_resume", () => { const run = META().run; if(!run) return home(); R = JSON.parse(JSON.stringify(run)); B = null; if(R.phase === "map" && R.f < TOP && R.opts && R.opts[0] === "boss") genOpts(); if(R.phase === "end") return home(); view(); });
    act("t_asc", (n, d) => { const M = META(); M.sel = Math.max(0, Math.min(M.asc, M.sel + (+d.d))); PBG.save(); home(); });
    act("t_how", viewHow); act("t_dex", viewDex); act("t_ups", viewUps);
    act("t_upbuy", (n, d) => { const M = META(), u = UPS.find((x) => x[0] === d.id); if(!u) return; const lv = M.up[u[0]] || 0, cost = u[4][lv]; if(lv >= u[3]) return; if(M.coin < cost){ showToast(P(S.needGold)); return; } M.coin -= cost; M.up[u[0]] = lv + 1; PBG.save(); sfx("hi"); viewUps(); });
    act("t_go", (n, d) => { if(!R || R.phase !== "map") return; R.cur0 = +d.i; startNode(false); });
    act("t_tg", (n, d) => { if(!B || B.over) return; if(B.foes[+d.i] && B.foes[+d.i].hp > 0){ B.tg = +d.i; viewBattle(); } });
    act("t_play", (n, d) => playCard(+d.i));
    act("t_end", () => endTurn());
    act("t_take", (n, d) => { const r = R.cur.rew; if(r.took) return; const id = r.cards[+d.i]; R.deck.push({id, up: 0}); META().seen[id] = 1; r.took = true; sfx("sel"); saveRun(); nextFloor(); });
    act("t_skip", () => { R.cur.rew.took = true; nextFloor(); });
    act("t_next", () => nextFloor());
    act("t_sleep", () => { R.hp = Math.min(R.mhp, R.hp + restHeal()); R.cur.done = 1; sfx("hi"); saveRun(); nextFloor(); });
    act("t_upmenu", () => { R.cur.upg = 1; viewRest(); });
    act("t_restback", () => { R.cur.upg = 0; viewRest(); });
    act("t_up", (n, d) => { const c = R.deck[+d.i]; if(!c || c.up) return; c.up = 1; sfx("hi"); saveRun(); nextFloor(); });
    act("t_buyc", (n, d) => { const c = R.cur.stock.cards[+d.i]; if(!c || c.sold) return; if(R.gold < c.p){ showToast(P(S.needGold)); return; } R.gold -= c.p; c.sold = 1; R.deck.push({id: c.id, up: 0}); META().seen[c.id] = 1; R.buys++; sfx("sel"); saveRun(); viewShop(); });
    act("t_buyr", () => { const r = R.cur.stock.relic; if(!r || r.sold) return; if(R.gold < r.p){ showToast(P(S.needGold)); return; } R.gold -= r.p; r.sold = 1; gainRelic(r.id); R.cur.stock.relic = null; sfx("sel"); saveRun(); viewShop(); });
    act("t_food", () => { const st = R.cur.stock; if(R.gold < st.food){ showToast(P(S.needGold)); return; } R.gold -= st.food; R.hp = Math.min(R.mhp, R.hp + 15); st.food += 10; sfx("hi"); saveRun(); viewShop(); });
    act("t_rmmenu", () => { if(R.gold < R.cur.stock.rm){ showToast(P(S.needGold)); return; } viewRemove(); });
    act("t_shopback", () => viewShop());
    act("t_rm", (n, d) => { const st = R.cur.stock; if(R.gold < st.rm || R.deck.length <= 5) { showToast(R.deck.length <= 5 ? "…" : P(S.needGold)); return; } R.gold -= st.rm; R.deck.splice(+d.i, 1); st.rm += 25; sfx("off"); saveRun(); viewShop(); });
    act("t_ev", (n, d) => { const ev = EVENTS[R.cur.ev], o = ev.o[+d.i]; if(!o || R.cur.msg) return; if(evDo(o[1]) === false) return; if(R.hp <= 0){ R.hp = 0; finish(false); return; } saveRun(); viewEvent(); });
    // 外から：ひらく
    PBG.tw = {home, state: () => ({R, B}), META, CD, eff, FOES};
    PBG.put({id: "tower", icon: "🏮", n: ["AREランタンの塔", "ARE Lantern Tower", "ARE 提灯之塔", "ARE 등불의 탑"],
        d: ["登れ24階！カードで戦うローグライト（毎日チャレンジ・仲間といっしょ）", "Climb 24 floors! A card-battle roguelike with daily challenges and your companions", "攀登24层！卡牌战斗肉鸽（每日挑战・伙伴同行）", "24층을 올라라! 카드 배틀 로그라이크 (데일리 챌린지・동료와 함께)"],
        how: ["カードで戦い、ご褒美でデッキを鍛えて24階のボスを倒そう。", "Fight with cards, grow your deck, and beat the boss on floor 24.", "用卡牌战斗、强化牌组，打倒第24层首领。", "카드로 싸우고 덱을 키워 24층 보스를 쓰러뜨리세요."],
        prog: (s) => { const M = s.tw || {}; return "🏆 " + (M.wins || 0) + " ／ 🏮" + (M.bestFloor || 0) + "/24"; }, open: home});
})();
