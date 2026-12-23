"use strict";
// ===== ARE伝説 〜ヒーローの冒険〜（すれ違いで なかまが ふえる）=====
// ・あるじは「ヒーロー」。 あいさつした NPC を なかまに（さいだい 3人）。 もういちど あいさつ（1日1回）すると その人の レベルが 上がる。
// ・おまかせバトル（なかまが じどうで たたかう）。 のらモンスターは 1000体の ずかん（chat-passby-mdata.js）から でてくる。
// ・たからばこから「チャーム」（100しゅるい）。 3つ そうびして つよくなる。 ものがたり編（10話）も のこしてあります。
(function(){
    const PBG = window.PBG; if(!PBG || !PBG.T || !PBG.M) return;
    const T = PBG.T, esc = PBG.esc, M = PBG.M;
    const AREA = [["ひだまり原", "Sunny Meadow", "暖阳原野", "햇살 들판"], ["せせらぎの谷", "Brook Valley", "溪流谷", "시냇물 계곡"], ["ささやき森", "Whisper Woods", "低语森林", "속삭임 숲"], ["茜岬", "Crimson Cape", "茜色海岬", "붉은 곶"], ["ゆらめく洞窟", "Flicker Cave", "摇曳洞窟", "일렁이는 동굴"], ["風の峠", "Windy Pass", "风之山口", "바람 고개"], ["星空砂漠", "Starlit Desert", "星空沙漠", "별빛 사막"], ["氷の岬", "Frost Cape", "冰之海岬", "얼음 곶"], ["雷山", "Thunder Peak", "雷鸣山", "번개 산"], ["ガラスの湖", "Glass Lake", "玻璃湖", "유리 호수"], ["光の森", "Glow Forest", "光之森", "빛의 숲"], ["夕焼け都市", "Sunset City", "夕照都市", "노을 도시"], ["鉄の渓谷", "Iron Gorge", "钢铁峡谷", "강철 협곡"], ["ふわふわ雲海", "Cloud Sea", "绵绵云海", "구름 바다"], ["眠りの城", "Sleeping Castle", "沉睡之城", "잠자는 성"], ["おもちゃ工場", "Toy Factory", "玩具工厂", "장난감 공장"], ["音楽谷", "Melody Dale", "音乐谷", "음악 계곡"], ["虹の橋", "Rainbow Bridge", "彩虹桥", "무지개 다리"], ["ARE本社", "ARE Tower", "ARE总部", "ARE 타워"], ["伝説の山", "Legend Mountain", "传说之山", "전설의 산"]];
    const CLS = [{ic: "⚔️", n: ["剣士", "Swordsman", "剑士", "검사"]}, {ic: "🔮", n: ["魔法使い", "Mage", "魔法师", "마법사"]}, {ic: "✨", n: ["僧侶", "Healer", "僧侣", "성직자"]}, {ic: "🏹", n: ["弓使い", "Archer", "弓手", "궁수"]}, {ic: "🗝️", n: ["盗賊", "Rogue", "盗贼", "도적"]}];
    const CK = [["指輪", "Ring", "戒指", "반지"], ["お守り", "Amulet", "护身符", "부적"], ["ブローチ", "Brooch", "胸针", "브로치"], ["バッジ", "Badge", "徽章", "배지"], ["スカーフ", "Scarf", "围巾", "스카프"], ["鏡", "Mirror", "镜子", "거울"], ["ふえ", "Flute", "笛子", "피리"], ["小石", "Pebble", "小石", "조약돌"], ["リボン", "Ribbon", "丝带", "리본"], ["ランプ", "Lamp", "提灯", "램프"]];
    const CT = [["白い", "White ", "白色", "하얀 "], ["青い", "Blue ", "蓝色", "파란 "], ["緑の", "Green ", "绿色", "초록 "], ["黄色い", "Yellow ", "黄色", "노란 "], ["赤い", "Red ", "红色", "빨간 "], ["紫の", "Purple ", "紫色", "보라 "], ["銀の", "Silver ", "银", "은 "], ["金の", "Golden ", "金", "금 "], ["星の", "Star ", "星之", "별의 "], ["虹色の", "Rainbow ", "彩虹", "무지개 "]];
    const STAT = ["hp", "atk", "def", "spd", "gold", "hp", "atk", "def", "spd", "gold"], STN = {hp: ["体力", "HP", "体力", "체력"], atk: ["攻撃", "ATK", "攻击", "공격"], def: ["防御", "DEF", "防御", "방어"], spd: ["素早さ", "SPD", "速度", "속도"], gold: ["コイン", "Coins", "金币", "코인"]};
    const charmName = (id) => T(CT[id % 10]).replace(/ $/, "") + (PBG.LI() === 1 ? " " : "") + T(CK[Math.floor(id / 10)]);
    const charmEff = (id) => ({st: STAT[Math.floor(id / 10)], v: 3 + (id % 10) * 2});
    const L = () => { const s = PBG.sv(); const g = s.lg || (s.lg = {gold: 30, area: 0, ch: {}, eq: [], hl: 1, xp: 0, fights: 0}); g.ch = g.ch || {}; g.eq = g.eq || []; return g; };
    const need = (lv) => 8 + lv * 6;
    const trainCost = (lv) => 12 + lv * 9;
    function charmBonus(g){ const b = {hp: 0, atk: 0, def: 0, spd: 0, gold: 0}; g.eq.forEach((id) => { const e = charmEff(id); b[e.st] += e.v * (1 + .1 * Math.min(5, (g.ch[id] || 1) - 1)); }); return b; }
    function member(lv, cl, name, ic, bonus){
        const k = (x) => 1 + (bonus ? bonus[x] / 100 : 0);
        const base = [{h: 1.15, a: 1.15, d: 1.15, s: 1}, {h: .85, a: 1.3, d: .8, s: 1.05}, {h: 1.05, a: .8, d: 1.1, s: .95}, {h: .9, a: 1.15, d: .85, s: 1.2}, {h: .95, a: 1, d: .9, s: 1.35}][cl];
        const mx = Math.round((60 + lv * 14) * base.h * k("hp"));
        return {name, ic, cl, lv, hp: mx, max: mx, atk: Math.round((8 + lv * 3.2) * base.a * k("atk")), def: Math.round((3 + lv * 1.6) * base.d * k("def")), spd: Math.round((10 + lv * .8) * base.s * k("spd")), ally: true};
    }
    function party(){
        const g = L(), s = PBG.sv(), b = charmBonus(g), arr = [member(g.hl, 0, T(["ヒーロー", "Hero", "英雄", "히어로"]), "🦸", b)];
        (s.party || []).forEach((i) => { const p = PBG.npc(i), lv = (s.hl && s.hl[i]) || 1; arr.push(member(lv + p.pow - 1, p.cl, p.name, p.emo, b)); });
        return arr;
    }
    function foes(area, bi){
        const boss = bi === 3, r = PBG.rngOf(area * 977 + bi * 31 + (L().fights * 7)), tier = Math.min(9, Math.floor((area - 1) / 2) + (boss ? 1 : 0)), n = boss ? 1 : 1 + Math.floor(r() * 3), out = [];
        for(let i = 0; i < n; i++){
            const f = Math.floor(r() * 20), m = M.mon(M.monId(f, Math.max(0, Math.min(9, tier - (r() < .3 ? 1 : 0))), Math.floor(r() * 5)));
            // つよさは なかま（レベルで まっすぐ ふえる）に あわせる。 エリア1〜40を とおして、そだてれば かならず 勝てる 曲線
            const E = area * 1.9 + bi * .6 + (boss ? 3 : 0), sf = (x) => Math.max(.8, Math.min(1.25, x)), st = {hp: (34 + E * 10) * sf(m.bias[0]), atk: Math.round((6 + E * 2.9) * sf(m.bias[1])), def: Math.round((2 + E * 1.25) * sf(m.bias[2])), spd: Math.round((8 + E * .8) * sf(m.bias[3]))};
            out.push({name: m.name, ic: ["🍙", "🐟", "🌸", "🌙", "🐉", "🍄", "🪨", "🛡️", "🎮", "🤖", "⭐", "🕊️", "🐚", "🔥", "❄️", "⚡", "🦊", "🎵", "⚙️", "🧸"][m.f], hp: Math.round(st.hp * (boss ? 2.2 : 1)), max: Math.round(st.hp * (boss ? 2.2 : 1)), atk: st.atk, def: st.def, spd: st.spd, ally: false, boss, f: m.f});
        }
        return out;
    }
    // ---- たたかい（じどう）：できごとの リストを つくって じゅんに みせる ----
    function sim(P, E, r){
        const ev = [], snap = () => [P.map((x) => x.hp), E.map((x) => x.hp)];
        for(let round = 1; round <= 40 && P.some((x) => x.hp > 0) && E.some((x) => x.hp > 0); round++){
            const order = [...P, ...E].filter((x) => x.hp > 0).sort((a, b) => b.spd - a.spd + (r() - .5) * 4);
            for(const a of order){
                if(a.hp <= 0 || !P.some((x) => x.hp > 0) || !E.some((x) => x.hp > 0)) continue;
                const mine = a.ally ? P : E, theirs = (a.ally ? E : P).filter((x) => x.hp > 0);
                let txt = "", act = null;
                if(a.ally && a.cl === 2 && mine.some((x) => x.hp > 0 && x.hp < x.max * .5) && round % 2){
                    const t = mine.filter((x) => x.hp > 0).sort((x, y) => x.hp / x.max - y.hp / y.max)[0], h = Math.round(a.atk * 2.2); t.hp = Math.min(t.max, t.hp + h);
                    act = {side: 0, i: P.indexOf(a), tside: 0, ti: P.indexOf(t), d: h, heal: 1};
                    txt = a.ic + a.name + "：" + M.skillName(0 * 100 + 40 + Math.min(9, Math.floor(a.lv / 12))) + " → " + t.name + " +" + h;
                } else {
                    const t = theirs[Math.floor(r() * theirs.length)], magic = a.ally && a.cl === 1 && round % 2 === 0, crit = r() < .1;
                    let d = Math.max(1, Math.round((a.atk * (magic ? 1.9 : 1) * (.9 + r() * .2) - t.def * (magic ? .2 : .5)) * (crit ? 1.6 : 1)));
                    if(a.cl === 3 && a.ally && r() < .25) d = Math.round(d * 1.5);
                    t.hp = Math.max(0, t.hp - d);
                    act = {side: a.ally ? 0 : 1, i: (a.ally ? P : E).indexOf(a), tside: a.ally ? 1 : 0, ti: (a.ally ? E : P).indexOf(t), d, magic, crit};
                    txt = a.ic + a.name + (magic ? "：" + M.skillName(Math.min(9, Math.floor(a.lv / 12))) : "") + " → " + t.ic + t.name + " −" + d + (crit ? " 💥" : "") + (t.hp <= 0 ? " ✖" : "");
                }
                ev.push({txt, s: snap(), act});
            }
        }
        return {ev, win: E.every((x) => x.hp <= 0)};
    }
    const hp = (x, v) => '<div style="min-width:70px;flex:1"><div style="font-size:.8em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + x.ic + esc(x.name) + '</div><div style="height:7px;border-radius:4px;background:rgba(255,255,255,.14);overflow:hidden"><div style="height:100%;width:' + Math.max(0, v / x.max * 100) + '%;background:' + (x.ally ? "#58d68d" : "#ec7063") + '"></div></div></div>';
    const MAXA = 40;   // 全40エリア（21から うら面）
    // 3Dの 戦い：なかま（左）と モンスター（右）。 state() の いまの HP と 直前の できごとを うつす
    function scene(el, P, E, state){
        if(!el || !PBG.d3) return () => {};
        let v; try{ v = PBG.d3.view(el, {w: 360, h: 220, sky: ["#1d2a5a", "#7a6ab0"], eye: [0, 5.6, 9.6], at: [0, .6, 0], fov: 36}); }catch(_e){ return () => {}; }
        let raf = 0, last = 0, alive = true, seen = -1, act = null, at = 0;
        const pos = (side, k, n) => [side * (2.3 + (k % 2) * .9), (k - (n - 1) / 2) * 1.05];
        const CLC = ["#ff8a5c", "#8a5ac0", "#f4f4ff", "#3f9a4a", "#6a6a80"];
        const frame = (now) => {
            if(!alive) return; if(!el.isConnected){ alive = false; return; }
            const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; const st = state(), t = v.time;
            if(st.n !== seen){ seen = st.n; act = st.act; at = t; if(act){ const tp = act.tside === 0 ? pos(-1, act.ti, P.length) : pos(1, act.ti, E.length); if(act.heal) v.burst(tp[0], 1, tp[1], ["#9be58a", "#ffffff"], 14, .6); else { v.burst(tp[0], .8, tp[1], act.magic ? ["#c87aff", "#8fd8ff"] : ["#ffe27a", "#ff8a5c"], act.crit ? 22 : 9, act.crit ? 1 : .6); if(act.crit) v.shake(.3); } v.pop(tp[0], 1.7, tp[1], (act.heal ? "+" : "−") + act.d, act.heal ? "#9be58a" : "#ffd0d0"); } }
            const lunge = (side, k) => act && act.side === (side < 0 ? 0 : 1) && act.i === k ? Math.sin(Math.min(1, (t - at) * 4) * Math.PI) * .9 : 0;
            v.begin(); v.box(0, -.3, 0, 11, .5, 6, "#5a7a58"); v.box(0, -.04, 0, 10, .03, 4.6, "#8a9a6a");
            PBG.d3.M.tree(v, -4.6, 0, -2.6, 1.1); PBG.d3.M.tree(v, 4.8, 0, -2.5, 1.3); PBG.d3.M.tree(v, .4, 0, -2.9, .8);
            P.forEach((m, k) => { const q = pos(-1, k, P.length), x = q[0] + lunge(-1, k), z = q[1]; if(st.hp[0][k] <= 0){ v.box(x, .1, z, .9, .2, .5, "#77708a"); return; } PBG.d3.M.hero(v, x, 0, z, {ry: 1.45, s: .82, color: CLC[m.cl], hat: k ? "#d9a441" : "#3d7bff", walk: lunge(-1, k) > .1, floor: 0});
                if(m.cl === 0) v.box(x + .42, .62, z + .2, .08, .8, .08, "#e8eeff", {rz: -.5 - lunge(-1, k)}); else if(m.cl === 1 || m.cl === 2){ v.cyl(x + .42, .6, z + .2, .07, 1, .07, "#8a5a34"); v.ball(x + .42, 1.14, z + .2, .22, .22, .22, m.cl === 1 ? "#c87aff" : "#9be58a", {e: .8}); } else if(m.cl === 3) v.tub(x + .42, .62, z + .2, .12, .8, .4, "#a8763a"); else v.cone(x + .42, .55, z + .2, .14, .5, .14, "#cfd6e6", {rz: -1.4}); });
            E.forEach((m, k) => { const q = pos(1, k, E.length); PBG.d3.M.monster(v, q[0] - lunge(1, k), 0, q[1], {s: m.boss ? 1.7 : 1, f: m.f, face: -1, boss: m.boss, down: st.hp[1][k] <= 0}); });
            v.end(dt); raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
        return () => { alive = false; cancelAnimationFrame(raf); };
    }
    function home(){
        PBG.stop(); const g = L(), P = party();
        const cards = P.map((m, k) => '<div class="pbg-npc" style="--h:' + (k * 70) + '"><span class="pbg-av">' + m.ic + '</span><span><b>' + esc(m.name) + ' Lv' + m.lv + '</b><small>' + CLS[m.cl].ic + esc(T(CLS[m.cl].n)) + ' ／ HP ' + m.max + ' ATK ' + m.atk + ' DEF ' + m.def + '</small></span></div>').join("");
        PBG.sheet(PBG.head("📜 " + T(["ARE伝説 〜ヒーローの冒険〜", "ARE Legend: Hero's Adventure", "ARE传说 〜英雄的冒险〜", "ARE 전설 〜히어로의 모험〜"]), T(["あいさつした人が仲間に！もう一度あいさつでレベルアップ。", "People you greet join your party! Greet again to level them up.", "打过招呼的人会成为伙伴！再次打招呼可升级。", "인사한 사람이 동료가 돼요! 다시 인사하면 레벨업."])) +
            '<div class="meta">🪙 ' + g.gold + '　🗺 ' + T(["クリア", "Cleared", "已通关", "클리어"]) + ' ' + g.area + T([" エリア", " areas", " 区域", " 지역"]) + '　💎 ' + Object.keys(g.ch).length + ' / 100</div>' + cards +
            '<div class="row"><button type="button" data-t="pbg:l_go" data-a="' + Math.min(MAXA, g.area + 1) + '">🗺 ' + T(["冒険に行く", "Adventure", "去冒险", "모험하기"]) + '：' + esc(T(AREA[g.area % 20])) + (g.area >= 20 ? " Ⅱ" : "") + '</button></div>' +
            '<div class="row"><button type="button" class="button-secondary" data-t="pbg:l_train">💪 ' + T(["ヒーロー訓練", "Train Hero", "训练英雄", "히어로 훈련"]) + ' 🪙' + trainCost(g.hl) + '</button><button type="button" class="button-secondary" data-t="pbg:l_charm">💎 ' + T(["チャーム", "Charms", "魔法饰品", "참"]) + '</button><button type="button" class="button-secondary" data-t="pbg:npc">👥 ' + T(["仲間・あいさつ", "Party / Greet", "伙伴·打招呼", "동료/인사"]) + '</button></div>' +
            '<div class="row"><button type="button" class="button-secondary" data-t="pbg:l_areas">🗺 ' + T(["エリア選び", "Choose area", "选择区域", "지역 선택"]) + '</button><button type="button" class="button-secondary" data-t="pbg:l_story">📖 ' + T(["物語編", "Story mode", "故事篇", "스토리 편"]) + '</button></div>' + PBG.back("menu"));
    }
    function areas(){
        const g = L(), arr = []; for(let k = 1; k <= Math.min(MAXA, g.area + 1); k++) arr.push('<button type="button" data-t="pbg:l_go" data-a="' + k + '">' + (k <= g.area ? "⭐" : "") + k + '<br><small>' + esc(T(AREA[(k - 1) % 20]).slice(0, 5)) + (k > 20 ? "Ⅱ" : "") + '</small></button>');
        PBG.sheet(PBG.head("🗺 " + T(["エリア選び", "Choose area", "选择区域", "지역 선택"])) + '<div class="pbg-st">' + arr.join("") + '</div><div class="row"><button type="button" class="button-secondary" data-t="pbg:l_home">← ' + T(["戻る", "Back", "返回", "뒤로"]) + '</button></div>');
    }
    function adventure(area, bi, P, log, got){
        const g = L(); P = P || party(); log = log || []; got = got || {gold: 0, xp: 0, chests: 0};
        const E = foes(area, bi), r = PBG.rngOf((Date.now() & 0xffffff) + bi), out = sim(P, E, r);
        let i = 0; const lines = [], total = out.ev.length;
        let stopScene = () => {}, timer = 0; const now = {n: 0, act: null, hp: [P.map((x) => x.hp), E.map((x) => x.hp)]};
        const draw = (s, a) => {
            now.n++; now.hp = s; now.act = a || null;
            const h = document.getElementById("lgBars"), m = document.getElementById("lgMsg"); if(!h || !m) return;
            h.innerHTML = '<div class="pbg-hud" style="gap:4px;flex-wrap:wrap">' + P.map((x, k) => hp(x, s[0][k])).join("") + '</div><div class="pbg-hud" style="gap:4px;flex-wrap:wrap;margin-top:6px">' + E.map((x, k) => hp(x, s[1][k])).join("") + '</div>';
            m.innerHTML = lines.slice(-4).join("<br>");
        };
        const step = () => {
            if(i < total){ const e = out.ev[i++]; lines.push(esc(e.txt)); draw(e.s, e.act); timer = setTimeout(step, 520); return; }
            stopScene();
            // おわり
            const gold = Math.round((area * 6 + bi * 3 + (bi === 3 ? 30 : 0)) * (1 + charmBonus(g).gold / 100)), xp = 4 + area * 2 + (bi === 3 ? 10 : 0), chest = bi === 3 || r() < .3;
            if(!out.win){ g.fights++; PBG.save(); PBG.sheet(PBG.head("💦 " + T(["全滅…", "Wiped out…", "全灭……", "전멸…"])) + '<div class="pbg-res"><div style="font-size:3em">💦</div><div class="meta">' + T(["チャームや訓練で強くなってまた挑戦！あいさつで仲間のレベルも上がるよ。", "Get stronger with charms and training, then try again! Greeting also levels your party.", "用饰品和训练变强再来挑战！打招呼也能给伙伴升级。", "참과 훈련으로 강해져서 다시 도전! 인사하면 동료 레벨도 올라요."]) + '</div></div><div class="row"><button type="button" data-t="pbg:l_go" data-a="' + area + '">' + T(["もう一度", "Retry", "再来一次", "다시 하기"]) + '</button><button type="button" class="button-secondary" data-t="pbg:l_home">← ' + T(["戻る", "Back", "返回", "뒤로"]) + '</button></div>'); return; }
            g.gold += gold; g.xp += xp; got.gold += gold; got.xp += xp; g.fights++;
            let lvup = 0; while(g.xp >= need(g.hl) && g.hl < 99){ g.xp -= need(g.hl); g.hl++; lvup++; }
            let cm = ""; if(chest){ const tier = Math.min(9, Math.floor(r() * (2 + area / 2))), id = Math.floor(r() * 10) * 10 + tier, had = g.ch[id] || 0; g.ch[id] = had + 1; cm = "🎁 💎" + charmName(id) + (had ? " (+" + had + ")" : " NEW!"); }
            PBG.save();
            const nx = bi < 3, clear = bi === 3, first = clear && area > g.area; if(first) g.area = area; PBG.save();
            PBG.sheet(PBG.head("🎉 " + esc(T(AREA[(area - 1) % 20])) + "  " + (bi === 3 ? "BOSS" : (bi + 1) + " / 3")) + '<div class="pbg-res"><div style="font-size:3em">' + (clear ? "👑" : "🎉") + '</div><div>🪙+' + gold + "　⭐ EXP+" + xp + (lvup ? "　🆙 Lv" + g.hl : "") + '</div>' + (cm ? '<div style="margin-top:6px">' + esc(cm) + '</div>' : "") + (clear ? '<h3>' + T(["エリア クリア！", "Area clear!", "区域通关！", "지역 클리어!"]) + '</h3>' : "") + '</div><div id="lgTail"></div><div class="row">' + (nx ? '<button type="button" data-t="pbg:l_go" data-a="' + area + '" data-b="' + (bi + 1) + '">' + T(["次の戦い ▶", "Next battle ▶", "下一场 ▶", "다음 전투 ▶"]) + '</button>' : area < MAXA ? '<button type="button" data-t="pbg:l_go" data-a="' + (area + 1) + '">' + T(["次のエリアへ ▶", "Next area ▶", "下一区域 ▶", "다음 지역 ▶"]) + '</button>' : "") + '<button type="button" class="button-secondary" data-t="pbg:l_home">← ' + T(["戻る", "Back", "返回", "뒤로"]) + '</button></div>');
            if(first && PBG.tale && PBG.tale.milestone) PBG.tale.milestone("legend", area, document.getElementById("lgTail"));
        };
        PBG.setCleanup(() => { clearTimeout(timer); stopScene(); });
        PBG.sheet(PBG.head("🗺 " + esc(T(AREA[(area - 1) % 20])) + (area > 20 ? " Ⅱ" : "") + "  " + (bi === 3 ? "👑 BOSS" : (bi + 1) + " / 3")) + '<div class="pbg-play"><div id="lgScene"></div></div><div id="lgBars"></div><div class="pbg-msg" id="lgMsg" style="min-height:6.6em"></div>' + (log.length ? '<div class="meta">' + log.join(" ／ ") + '</div>' : "") + '<div class="row"><button type="button" class="button-secondary" data-t="pbg:l_home">← ' + T(["撤退", "Retreat", "撤退", "후퇴"]) + '</button></div>');
        stopScene = scene(document.getElementById("lgScene"), P, E, () => now);
        draw(now.hp); timer = setTimeout(step, 700);
    }
    function charms(){
        const g = L(), ids = Object.keys(g.ch).map(Number).sort((a, b) => b % 10 - a % 10 || a - b);
        const rows = ids.map((id) => { const e = charmEff(id), on = g.eq.indexOf(id) >= 0; return '<button type="button" class="pbg-card" data-t="pbg:l_eq" data-i="' + id + '" style="' + (on ? "outline:2px solid #58d68d" : "") + '"><b>' + (on ? "✅ " : "") + "💎" + esc(charmName(id)) + '</b><small>' + esc(T(STN[e.st])) + ' +' + e.v + '%' + ((g.ch[id] || 1) > 1 ? " ×" + g.ch[id] : "") + '</small></button>'; }).join("");
        PBG.sheet(PBG.head("💎 " + T(["チャーム", "Charms", "魔法饰品", "참"]), T(["宝箱で集まるお守り（100種類）。3つまで装備。同じものが増えると効果もアップ。", "Collectibles from chests (100 kinds). Equip up to 3. Duplicates boost the effect.", "宝箱中的饰品（共100种），最多装备3个，重复获得会增强效果。", "보물상자에서 얻는 부적(100종). 최대 3개 장착, 중복되면 효과 증가."])) + '<div class="meta">' + T(["装備", "Equipped", "已装备", "장착"]) + ' ' + g.eq.length + ' / 3　💎 ' + ids.length + ' / 100</div><div class="pbg-grid">' + (rows || '<div class="meta">' + T(["まだありません。冒険で宝箱を開けよう。", "None yet. Open chests on adventures.", "还没有，去冒险开宝箱吧。", "아직 없어요. 모험에서 상자를 열어요."]) + '</div>') + '</div><div class="row"><button type="button" class="button-secondary" data-t="pbg:l_home">← ' + T(["戻る", "Back", "返回", "뒤로"]) + '</button></div>');
    }
    const A = PBG.acts;
    A.l_home = () => home(); A.l_areas = () => areas(); A.l_charm = () => charms();
    A.l_go = (n, d) => { PBG.stop(); adventure(Math.max(1, Math.min(MAXA, +d.a || 1)), +d.b || 0); };
    A.l_story = () => PBG.openGame("legend");
    A.l_train = () => { const g = L(), c = trainCost(g.hl); if(g.gold >= c && g.hl < 99){ g.gold -= c; g.hl++; PBG.save(); PBG.toast("🆙 Lv" + g.hl); } else PBG.toast(T(["コインが足りない！", "Not enough coins!", "金币不足！", "코인이 부족해요!"])); home(); };
    A.l_eq = (n, d) => { const g = L(), id = +d.i, at = g.eq.indexOf(id); if(at >= 0) g.eq.splice(at, 1); else if(g.eq.length < 3) g.eq.push(id); else PBG.toast(T(["3つまで", "Up to 3", "最多3个", "최대 3개"])); PBG.save(); charms(); };
    PBG.put({id: "legend", icon: "📜", n: ["ARE伝説 〜ヒーローの冒険〜", "ARE Legend: Hero's Adventure", "ARE传说 〜英雄的冒险〜", "ARE 전설 〜히어로의 모험〜"], d: ["あいさつした人が仲間に！チャームを集めてレベルアップ", "Greeted people join you! Collect charms and level up", "打过招呼的人成为伙伴！收集饰品并升级", "인사한 사람이 동료로! 참을 모으고 레벨업"], how: ["お任せバトルでエリアを進もう。宝箱からチャームを集めて装備。物語編もあります。", "Auto-battle through areas, collect charms from chests and equip them. Story mode is included.", "自动战斗推进区域，从宝箱收集并装备饰品。另有故事篇。", "자동 전투로 지역을 진행하고 상자에서 참을 모아 장착해요. 스토리 편도 있어요."], prog: (s) => "Lv" + ((s.lg && s.lg.hl) || 1) + " ／ 🗺" + ((s.lg && s.lg.area) || 0) + " ／ 💎" + Object.keys((s.lg && s.lg.ch) || {}).length, open: home});
})();
