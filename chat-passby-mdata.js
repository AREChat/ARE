"use strict";
// ===== すれ違いタウン：モンスター 1000体 ＆ とくぎ・じゅもん 1000こ（ぜんぶ ARE オリジナル）=====
// ・モンスター＝20ファミリー × 10だんかい × 5しゅるい ＝ 1000体。 虫は 出ません。 名前は AREゲーム（自作）の なまえの くせに あわせた オリジナル。
// ・とくぎ＝10ぞくせい × 10しゅるい × 10だんかい ＝ 1000こ。 ほかの ゲームの なまえは つかいません。
// ・はいごう（2ひきを まぜる）は いつも おなじ けっかに なります（ふたりの ファミリー・だんかい・たしざん）。
(function(){
    const PBG = window.PBG = window.PBG || {games: []};
    const hash = (s) => { s = String(s); let h = 2166136261; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
    // ---- ファミリー（20）：[日本語, English, 中文, 한국어]、ぞくせい、しゅるい5つ（なまえ）----
    const FAM = [
        {n: ["たべもの", "Food", "食物", "음식"], e: 0, s: ["タマゴマン", "コムギガール", "チーズ丸", "ミソリン", "カレーピヨ"]},
        {n: ["さかな", "Fish", "鱼", "물고기"], e: 3, s: ["アジフライ丸", "サバラル", "イカリン", "タコッチ", "エビボーイ"]},
        {n: ["はな", "Flower", "花", "꽃"], e: 4, s: ["サクラン", "ヒマワリン", "チューリ丸", "バラガール", "ススキマン"]},
        {n: ["よる", "Night", "夜", "밤"], e: 7, s: ["ヨゾラバット", "ツキウサ丸", "ヤミネコン", "ホシミオバケ", "ネムリフクロ"]},
        {n: ["りゅう", "Dragon", "龙", "용"], e: 6, s: ["コリュウ", "ホムラリュウ", "ミズチ丸", "カミナリュウ", "ヒカリュウ"]},
        {n: ["きのこ", "Mushroom", "蘑菇", "버섯"], e: 5, s: ["シイタケン", "マツタケ丸", "シメジッタ", "エノキボーイ", "ナメコリン"]},
        {n: ["いわ", "Rock", "岩", "바위"], e: 5, s: ["イワゴン", "ツチクレ丸", "ダイヤッチ", "セキヒン", "ガンセキマン"]},
        {n: ["そうび", "Gear", "装备", "장비"], e: 6, s: ["ツルギ丸", "タテマン", "ヨロイガール", "ユミヤッタ", "ハンマーリン"]},
        {n: ["ゲーム", "Game", "游戏", "게임"], e: 1, s: ["ドットマン", "コインボーイ", "レバーン", "ステージくん", "ハイスコ丸"]},
        {n: ["ARE", "ARE", "ARE", "ARE"], e: 9, s: ["AREパイロ", "AREナビ", "AREロボ", "AREトーチ", "AREメイト"]},
        {n: ["ほし", "Star", "星", "별"], e: 8, s: ["ホシノコン", "ミルキー丸", "コメッタ", "ステラール", "ギンガマン"]},
        {n: ["そら", "Sky", "天空", "하늘"], e: 4, s: ["ツバメッタ", "ヒバリン", "ワシ丸", "ハトポン", "フクロリン"]},
        {n: ["うみ", "Sea", "海", "바다"], e: 3, s: ["クラゲマン", "カイガラ丸", "ヒトデッチ", "ウミガメン", "サンゴガール"]},
        {n: ["ほのお", "Flame", "火焰", "불꽃"], e: 0, s: ["ヒノコン", "ホムラン", "カエン丸", "ロウソクン", "タキビガール"]},
        {n: ["こおり", "Ice", "冰", "얼음"], e: 1, s: ["コオリン", "ユキダルマ", "ツララ丸", "フブキッチ", "シモバシラ"]},
        {n: ["かみなり", "Thunder", "雷", "번개"], e: 2, s: ["ピカリン", "イナズマ丸", "ライジンボーイ", "デンキガール", "ビリリッタ"]},
        {n: ["もり", "Forest", "森林", "숲"], e: 6, s: ["キツネッタ", "タヌキチ", "クマゴロウ", "リスポン", "シカ丸"]},
        {n: ["おんがく", "Music", "音乐", "음악"], e: 8, s: ["ドラムマン", "ピアノガール", "フエ丸", "ギターラル", "ウタウタ"]},
        {n: ["きかい", "Machine", "机械", "기계"], e: 9, s: ["ロボタロウ", "ギアマン", "ネジ丸", "バネッタ", "シャッタン"]},
        {n: ["ぬいぐるみ", "Plush", "玩偶", "인형"], e: 7, s: ["ネコポフ", "ウサポフ", "クマポフ", "ペンポフ", "パンポフ"]}
    ];
    const TIERP = ["ぷち", "ミニ", "", "フワ", "まる", "ゴー", "メカ", "星の", "超", "虹色"];
    const TIERN = [["ぷち", "Tiny", "迷你", "미니"], ["ミニ", "Small", "小", "소"], ["ふつう", "Normal", "普通", "보통"], ["フワ", "Fluffy", "蓬松", "푹신"], ["まる", "Round", "圆润", "동글"], ["ゴー", "Go", "冲锋", "고"], ["メカ", "Mecha", "机甲", "메카"], ["星の", "Star", "星之", "별의"], ["超", "Super", "超级", "초"], ["虹色", "Rainbow", "彩虹", "무지개"]];
    const RANK = ["G", "F", "E", "D", "C", "B", "A", "S", "SS", "SSS"];
    const LI = () => { let l = "ja"; try{ l = localStorage.getItem("are_lang") || "ja"; }catch(_e){} const k = ["ja", "en", "zh", "ko"].indexOf(l); return k < 0 ? 0 : k; };
    // ---- モンスター id＝ファミリー*50 + だんかい*5 + しゅるい ----
    const monId = (f, t, v) => f * 50 + t * 5 + v;
    function mon(id){
        id = ((id % 1000) + 1000) % 1000; const f = Math.floor(id / 50), t = Math.floor((id % 50) / 5), v = id % 5, F = FAM[f], h = hash("m" + id);
        const nm = TIERP[t] + F.s[v];
        const b = (x) => .8 + ((h >>> x) & 15) / 40;                         // 0.8〜1.175 の くせ
        return {id, f, t, v, name: nm, el: F.e, rank: RANK[t], bias: [b(0), b(4), b(8), b(12)], hue: (f * 18 + v * 5 + t * 3) % 360};
    }
    const famName = (f) => FAM[f].n[LI()] || FAM[f].n[0];
    // ---- とくぎ・じゅもん 1000：id＝ぞくせい*100 + しゅるい*10 + だんかい ----
    const EL = [["火花", "Spark", "火花", "불꽃"], ["氷結", "Frost", "冰冻", "얼음"], ["雷鳴", "Thunder", "雷鸣", "천둥"], ["水流", "Stream", "水流", "물줄기"], ["風切", "Gale", "风刃", "바람"], ["岩砕き", "Quake", "碎岩", "암석"], ["光輪", "Halo", "光轮", "광륜"], ["影縫い", "Shade", "影缝", "그림자"], ["星屑", "Stardust", "星尘", "별가루"], ["ARE", "ARE", "ARE", "ARE"]];
    const KIND = [["の術", "Art", "之术", "술"], ["ウェーブ", "Wave", "波", "웨이브"], ["ラッシュ", "Rush", "连击", "러시"], ["ドレイン", "Drain", "吸取", "드레인"], ["しずく", "Drops", "水滴", "방울"], ["シャワー", "Shower", "之雨", "샤워"], ["エール", "Cheer", "声援", "응원"], ["ガード", "Guard", "守护", "가드"], ["スパーク", "Zap", "电击", "스파크"], ["ミスト", "Mist", "迷雾", "미스트"]];
    const KDESC = [["てきを 1たい こうげき", "Hits one foe", "攻击单个敌人", "적 1명 공격"], ["てき ぜんいんを こうげき", "Hits all foes", "攻击全体敌人", "적 전체 공격"], ["3かい れんぞく こうげき", "Hits 3 times", "连续攻击3次", "3회 연속 공격"], ["あたえた ダメージの はんぶん かいふく", "Heals half the damage dealt", "回复伤害的一半", "준 피해의 절반 회복"], ["みかた1人を かいふく", "Heals one ally", "回复单个伙伴", "아군 1명 회복"], ["みかた ぜんいんを かいふく", "Heals the party", "回复全体伙伴", "아군 전체 회복"], ["こうげきを あげる（3ターン）", "Raises ATK (3 turns)", "提升攻击（3回合）", "공격력 상승(3턴)"], ["ぼうぎょを あげる（3ターン）", "Raises DEF (3 turns)", "提升防御（3回合）", "방어력 상승(3턴)"], ["てきの ぼうぎょを さげて こうげき", "Lowers foe DEF + hit", "降低敌人防御并攻击", "적 방어 낮추고 공격"], ["てきを ねむらせる（ときどき）", "May put foes to sleep", "有时让敌人睡着", "가끔 적을 재움"]];
    const TP = [["ちょい", "Mini ", "小", "미니 "], ["", "", "", ""], ["大", "Great ", "大", "대 "], ["超", "Super ", "超", "초 "], ["極み", "Ultra ", "极", "극 "], ["烈", "Fierce ", "烈", "열 "], ["真", "True ", "真", "진 "], ["天", "Heaven's ", "天", "천 "], ["神", "Divine ", "神", "신 "], ["星界", "Cosmic ", "星界", "성계 "]];
    function skill(id){
        id = ((id % 1000) + 1000) % 1000; const e = Math.floor(id / 100), k = Math.floor((id % 100) / 10), t = id % 10;
        const pw = Math.round((k === 5 ? 28 : k === 4 ? 40 : 14) * (1 + t * .6) * (k === 2 ? .55 : k === 1 ? .7 : 1)) + (k === 4 || k === 5 ? 20 : 8) + t * 3;
        return {id, e, k, t, pow: pw, mp: Math.max(1, Math.round((2 + t * 2.2) * (k === 1 || k === 5 ? 1.5 : k === 2 ? 1.3 : 1))),
            tgt: (k === 1 || k === 5) ? "all" : (k === 4 || k === 6 || k === 7 || k === 5) ? "ally" : "one", sup: k >= 4 && k <= 7};
    }
    const skillName = (id) => { const s = skill(id), L = LI(); return TP[s.t][L] + EL[s.e][L] + (L === 1 ? " " : "") + KIND[s.k][L]; };
    const skillDesc = (id) => KDESC[skill(id).k][LI()] || KDESC[skill(id).k][0];
    // いきものが もともと おぼえている とくぎ（3つ）：ファミリーの ぞくせい＋ くせの ちがう しゅるい
    function natural(id){
        const m = mon(id), h = hash("s" + id), el = m.el, t = m.t;
        const kinds = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], a = kinds[h % 10], b = kinds[(h >>> 4) % 10], c = (h >>> 9) % 10;
        const el2 = (el + 1 + ((h >>> 13) % 9)) % 10;
        return [el * 100 + (a === 4 || a === 5 ? 0 : a) * 10 + t, el * 100 + (b === 0 ? 1 : b) * 10 + Math.max(0, t - 1), el2 * 100 + c * 10 + Math.max(0, t - 2)];
    }
    // ---- つよさ ----
    function stat(m, lv, plus){
        const k = 1 + (plus || 0) / 100, T = m.t, L = lv || 1;
        const base = {hp: 28 + T * 20, atk: 7 + T * 5, def: 5 + T * 4, spd: 6 + T * 3};
        return {hp: Math.round(base.hp * m.bias[0] * (1 + L * .12) * k), atk: Math.round(base.atk * m.bias[1] * (1 + L * .09) * k), def: Math.round(base.def * m.bias[2] * (1 + L * .08) * k), spd: Math.round(base.spd * m.bias[3] * (1 + L * .03))};
    }
    // ---- はいごう ----
    function breed(a, b){   // a,b＝{id, lv, plus, sk}
        const A = mon(a.id), B = mon(b.id), lo = Math.min(a.id, b.id), hi = Math.max(a.id, b.id), h = hash("b" + lo + "_" + hi);
        let f;
        if(A.f === B.f) f = A.f; else { const fl = Math.min(A.f, B.f), fh = Math.max(A.f, B.f), mix = (fl * 7 + fh * 11 + (h % 19)) % 20; f = [fl, fh, mix][hash("f" + fl + "_" + fh) % 3]; }
        const plusAvg = ((a.plus || 0) + (b.plus || 0)) / 2, lvAvg = ((a.lv || 1) + (b.lv || 1)) / 2;
        let t = Math.floor((A.t + B.t) / 2) + (A.t === B.t ? 1 : 0) + (plusAvg >= 20 ? 1 : 0) + (lvAvg >= 30 ? 1 : 0) - ((A.t + B.t) <= 1 && h % 3 ? 1 : 0);
        t = Math.max(0, Math.min(9, t)); const v = h % 5, id = monId(f, t, v);
        const plus = Math.min(99, Math.floor(plusAvg / 2) + Math.floor(lvAvg / 10) + 1);
        const pool = [...(a.sk || []), ...(b.sk || [])].filter((x, i, ar) => ar.indexOf(x) === i), nat = natural(id), sk = nat.slice(0, 2);
        pool.map((x) => ({x, r: hash("i" + id + "_" + x)})).sort((p, q) => p.r - q.r).forEach((o) => { if(sk.length < 4 && sk.indexOf(o.x) < 0) sk.push(o.x); });
        return {id, lv: 1, plus, sk};
    }
    PBG.M = {FAM, N: 1000, SN: 1000, mon, skill, skillName, skillDesc, natural, stat, breed, monId, famName, hash, TIERN, EL, KIND, RANK};
})();
