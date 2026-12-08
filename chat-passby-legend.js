"use strict";
// ===== ARE伝説 〜ヒーローの ぼうけん〜（すれ違いで なかまが ふえる）=====
// ・あるじは「ヒーロー」。 あいさつした NPC を なかまに（さいだい 3人）。 もういちど あいさつ（1日1回）すると その人の レベルが 上がる。
// ・おまかせバトル（なかまが じどうで たたかう）。 のらモンスターは 1000体の ずかん（chat-passby-mdata.js）から でてくる。
// ・たからばこから「チャーム」（100しゅるい）。 3つ そうびして つよくなる。 ものがたり編（10話）も のこしてあります。
(function(){
    const PBG = window.PBG; if(!PBG || !PBG.T || !PBG.M) return;
    const T = PBG.T, esc = PBG.esc, M = PBG.M;
    const AREA = [["ひだまり原", "Sunny Meadow", "暖阳原野", "햇살 들판"], ["せせらぎの谷", "Brook Valley", "溪流谷", "시냇물 계곡"], ["ささやき森", "Whisper Woods", "低语森林", "속삭임 숲"], ["あかね岬", "Crimson Cape", "茜色海岬", "붉은 곶"], ["ゆらめく洞くつ", "Flicker Cave", "摇曳洞窟", "일렁이는 동굴"], ["かぜのとうげ", "Windy Pass", "风之山口", "바람 고개"], ["ほしぞら砂漠", "Starlit Desert", "星空沙漠", "별빛 사막"], ["こおりの岬", "Frost Cape", "冰之海岬", "얼음 곶"], ["いかずち山", "Thunder Peak", "雷鸣山", "번개 산"], ["ガラスの湖", "Glass Lake", "玻璃湖", "유리 호수"], ["ひかりの森", "Glow Forest", "光之森", "빛의 숲"], ["ゆうやけ都市", "Sunset City", "夕照都市", "노을 도시"], ["てつの渓谷", "Iron Gorge", "钢铁峡谷", "강철 협곡"], ["ふわふわ雲海", "Cloud Sea", "绵绵云海", "구름 바다"], ["ねむりの城", "Sleeping Castle", "沉睡之城", "잠자는 성"], ["おもちゃ工場", "Toy Factory", "玩具工厂", "장난감 공장"], ["おんがく谷", "Melody Dale", "音乐谷", "음악 계곡"], ["にじの橋", "Rainbow Bridge", "彩虹桥", "무지개 다리"], ["ARE本社", "ARE Tower", "ARE总部", "ARE 타워"], ["でんせつの 山", "Legend Mountain", "传说之山", "전설의 산"]];
    const CLS = [{ic: "⚔️", n: ["けんし", "Swordsman", "剑士", "검사"]}, {ic: "🔮", n: ["まほうつかい", "Mage", "魔法师", "마법사"]}, {ic: "✨", n: ["そうりょ", "Healer", "僧侣", "성직자"]}, {ic: "🏹", n: ["ゆみつかい", "Archer", "弓手", "궁수"]}, {ic: "🗝️", n: ["とうぞく", "Rogue", "盗贼", "도적"]}];
    const CK = [["ゆびわ", "Ring", "戒指", "반지"], ["おまもり", "Amulet", "护身符", "부적"], ["ブローチ", "Brooch", "胸针", "브로치"], ["バッジ", "Badge", "徽章", "배지"], ["スカーフ", "Scarf", "围巾", "스카프"], ["かがみ", "Mirror", "镜子", "거울"], ["ふえ", "Flute", "笛子", "피리"], ["こいし", "Pebble", "小石", "조약돌"], ["リボン", "Ribbon", "丝带", "리본"], ["ランプ", "Lamp", "提灯", "램프"]];
    const CT = [["しろい", "White ", "白色", "하얀 "], ["あおい", "Blue ", "蓝色", "파란 "], ["みどりの", "Green ", "绿色", "초록 "], ["きいろい", "Yellow ", "黄色", "노란 "], ["あかい", "Red ", "红色", "빨간 "], ["むらさきの", "Purple ", "紫色", "보라 "], ["ぎんの", "Silver ", "银", "은 "], ["きんの", "Golden ", "金", "금 "], ["ほしの", "Star ", "星之", "별의 "], ["にじいろの", "Rainbow ", "彩虹", "무지개 "]];
    const STAT = ["hp", "atk", "def", "spd", "gold", "hp", "atk", "def", "spd", "gold"], STN = {hp: ["たいりょく", "HP", "体力", "체력"], atk: ["こうげき", "ATK", "攻击", "공격"], def: ["ぼうぎょ", "DEF", "防御", "방어"], spd: ["すばやさ", "SPD", "速度", "속도"], gold: ["コイン", "Coins", "金币", "코인"]};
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
            const f = Math.floor(r() * 20), m = M.mon(M.monId(f, Math.max(0, Math.min(9, tier - (r() < .3 ? 1 : 0))), Math.floor(r() * 5))), lv = Math.max(1, Math.round(area * 2.4 + bi * 1.5 + (boss ? 6 : 0))), st = M.stat(m, lv, 0);
            out.push({name: m.name, ic: ["🍙", "🐟", "🌸", "🌙", "🐉", "🍄", "🪨", "🛡️", "🎮", "🤖", "⭐", "🕊️", "🐚", "🔥", "❄️", "⚡", "🦊", "🎵", "⚙️", "🧸"][m.f], hp: Math.round(st.hp * (boss ? 2.2 : 1)), max: Math.round(st.hp * (boss ? 2.2 : 1)), atk: st.atk, def: st.def, spd: st.spd, ally: false, boss});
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
                let txt = "";
                if(a.ally && a.cl === 2 && mine.some((x) => x.hp > 0 && x.hp < x.max * .5) && round % 2){
                    const t = mine.filter((x) => x.hp > 0).sort((x, y) => x.hp / x.max - y.hp / y.max)[0], h = Math.round(a.atk * 2.2); t.hp = Math.min(t.max, t.hp + h);
                    txt = a.ic + a.name + "：" + M.skillName(0 * 100 + 40 + Math.min(9, Math.floor(a.lv / 12))) + " → " + t.name + " +" + h;
                } else {
                    const t = theirs[Math.floor(r() * theirs.length)], magic = a.ally && a.cl === 1 && round % 2 === 0, crit = r() < .1;
                    let d = Math.max(1, Math.round((a.atk * (magic ? 1.9 : 1) * (.9 + r() * .2) - t.def * (magic ? .2 : .5)) * (crit ? 1.6 : 1)));
                    if(a.cl === 3 && a.ally && r() < .25) d = Math.round(d * 1.5);
                    t.hp = Math.max(0, t.hp - d);
                    txt = a.ic + a.name + (magic ? "：" + M.skillName(Math.min(9, Math.floor(a.lv / 12))) : "") + " → " + t.ic + t.name + " −" + d + (crit ? " 💥" : "") + (t.hp <= 0 ? " ✖" : "");
                }
                ev.push({txt, s: snap()});
            }
        }
        return {ev, win: E.every((x) => x.hp <= 0)};
    }
    const hp = (x, v) => '<div style="min-width:70px;flex:1"><div style="font-size:.8em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + x.ic + esc(x.name) + '</div><div style="height:7px;border-radius:4px;background:rgba(255,255,255,.14);overflow:hidden"><div style="height:100%;width:' + Math.max(0, v / x.max * 100) + '%;background:' + (x.ally ? "#58d68d" : "#ec7063") + '"></div></div></div>';
    function home(){
        PBG.stop(); const g = L(), P = party();
        const cards = P.map((m, k) => '<div class="pbg-npc" style="--h:' + (k * 70) + '"><span class="pbg-av">' + m.ic + '</span><span><b>' + esc(m.name) + ' Lv' + m.lv + '</b><small>' + CLS[m.cl].ic + esc(T(CLS[m.cl].n)) + ' ／ HP ' + m.max + ' ATK ' + m.atk + ' DEF ' + m.def + '</small></span></div>').join("");
        PBG.sheet(PBG.head("📜 " + T(["ARE伝説 〜ヒーローの ぼうけん〜", "ARE Legend: Hero's Adventure", "ARE传说 〜英雄的冒险〜", "ARE 전설 〜히어로의 모험〜"]), T(["あいさつした ひとが なかまに！ もういちど あいさつで レベルアップ。", "People you greet join your party! Greet again to level them up.", "打过招呼的人会成为伙伴！再次打招呼可升级。", "인사한 사람이 동료가 돼요! 다시 인사하면 레벨업."])) +
            '<div class="meta">🪙 ' + g.gold + '　🗺 ' + T(["クリア", "Cleared", "已通关", "클리어"]) + ' ' + g.area + T([" エリア", " areas", " 区域", " 지역"]) + '　💎 ' + Object.keys(g.ch).length + ' / 100</div>' + cards +
            '<div class="row"><button type="button" data-t="pbg:l_go" data-a="' + (g.area + 1) + '">🗺 ' + T(["ぼうけんに いく", "Adventure", "去冒险", "모험하기"]) + '：' + esc(T(AREA[g.area % 20])) + (g.area >= 20 ? " Ⅱ" : "") + '</button></div>' +
            '<div class="row"><button type="button" class="button-secondary" data-t="pbg:l_train">💪 ' + T(["ヒーロー くんれん", "Train Hero", "训练英雄", "히어로 훈련"]) + ' 🪙' + trainCost(g.hl) + '</button><button type="button" class="button-secondary" data-t="pbg:l_charm">💎 ' + T(["チャーム", "Charms", "魔法饰品", "참"]) + '</button><button type="button" class="button-secondary" data-t="pbg:npc">👥 ' + T(["なかま・あいさつ", "Party / Greet", "伙伴·打招呼", "동료/인사"]) + '</button></div>' +
            '<div class="row"><button type="button" class="button-secondary" data-t="pbg:l_areas">🗺 ' + T(["エリアえらび", "Choose area", "选择区域", "지역 선택"]) + '</button><button type="button" class="button-secondary" data-t="pbg:l_story">📖 ' + T(["ものがたり編", "Story mode", "故事篇", "스토리 편"]) + '</button></div>' + PBG.back("menu"));
    }
    function areas(){
        const g = L(), arr = []; for(let k = 1; k <= Math.min(20, g.area + 1); k++) arr.push('<button type="button" data-t="pbg:l_go" data-a="' + k + '">' + (k <= g.area ? "⭐" : "") + k + '<br><small>' + esc(T(AREA[k - 1]).slice(0, 5)) + '</small></button>');
        PBG.sheet(PBG.head("🗺 " + T(["エリアえらび", "Choose area", "选择区域", "지역 선택"])) + '<div class="pbg-st">' + arr.join("") + '</div><div class="row"><button type="button" class="button-secondary" data-t="pbg:l_home">← ' + T(["もどる", "Back", "返回", "뒤로"]) + '</button></div>');
    }
    function adventure(area, bi, P, log, got){
        const g = L(); P = P || party(); log = log || []; got = got || {gold: 0, xp: 0, chests: 0};
        const E = foes(area, bi), r = PBG.rngOf((Date.now() & 0xffffff) + bi), out = sim(P, E, r);
        let i = 0; const lines = [], total = out.ev.length;
        const draw = (s) => {
            PBG.sheet(PBG.head("🗺 " + esc(T(AREA[(area - 1) % 20])) + "  " + (bi === 3 ? "👑 BOSS" : (bi + 1) + " / 3")) + '<div class="pbg-hud" style="gap:4px;flex-wrap:wrap">' + P.map((x, k) => hp(x, s[0][k])).join("") + '</div><div class="pbg-hud" style="gap:4px;flex-wrap:wrap;margin-top:6px">' + E.map((x, k) => hp(x, s[1][k])).join("") + '</div><div class="pbg-msg" style="max-height:11em;overflow:auto">' + lines.slice(-6).join("<br>") + '</div>' + (log.length ? '<div class="meta">' + log.join(" ／ ") + '</div>' : ""));
        };
        const step = () => {
            if(i < total){ const e = out.ev[i++]; lines.push(esc(e.txt)); draw(e.s); PBG.setCleanup((() => { const id = setTimeout(step, 420); return () => clearTimeout(id); })()); return; }
            // おわり
            const gold = Math.round((area * 6 + bi * 3 + (bi === 3 ? 30 : 0)) * (1 + charmBonus(g).gold / 100)), xp = 4 + area * 2 + (bi === 3 ? 10 : 0), chest = bi === 3 || r() < .3;
            if(!out.win){ g.fights++; PBG.save(); PBG.sheet(PBG.head("💦 " + T(["ぜんめつ…", "Wiped out…", "全灭……", "전멸…"])) + '<div class="pbg-res"><div style="font-size:3em">💦</div><div class="meta">' + T(["チャームや くんれんで つよくなって また ちょうせん！ あいさつで なかまの レベルも 上がるよ。", "Get stronger with charms and training, then try again! Greeting also levels your party.", "用饰品和训练变强再来挑战！打招呼也能给伙伴升级。", "참과 훈련으로 강해져서 다시 도전! 인사하면 동료 레벨도 올라요."]) + '</div></div><div class="row"><button type="button" data-t="pbg:l_go" data-a="' + area + '">' + T(["もういちど", "Retry", "再来一次", "다시 하기"]) + '</button><button type="button" class="button-secondary" data-t="pbg:l_home">← ' + T(["もどる", "Back", "返回", "뒤로"]) + '</button></div>'); return; }
            g.gold += gold; g.xp += xp; got.gold += gold; got.xp += xp; g.fights++;
            let lvup = 0; while(g.xp >= need(g.hl) && g.hl < 99){ g.xp -= need(g.hl); g.hl++; lvup++; }
            let cm = ""; if(chest){ const tier = Math.min(9, Math.floor(r() * (2 + area / 2))), id = Math.floor(r() * 10) * 10 + tier, had = g.ch[id] || 0; g.ch[id] = had + 1; cm = "🎁 💎" + charmName(id) + (had ? " (+" + had + ")" : " NEW!"); }
            PBG.save();
            const nx = bi < 3, clear = bi === 3; if(clear && area > g.area) g.area = area; PBG.save();
            PBG.sheet(PBG.head("🎉 " + esc(T(AREA[(area - 1) % 20])) + "  " + (bi === 3 ? "BOSS" : (bi + 1) + " / 3")) + '<div class="pbg-res"><div style="font-size:3em">' + (clear ? "👑" : "🎉") + '</div><div>🪙+' + gold + "　⭐ EXP+" + xp + (lvup ? "　🆙 Lv" + g.hl : "") + '</div>' + (cm ? '<div style="margin-top:6px">' + esc(cm) + '</div>' : "") + (clear ? '<h3>' + T(["エリア クリア！", "Area clear!", "区域通关！", "지역 클리어!"]) + '</h3>' : "") + '</div><div class="row">' + (nx ? '<button type="button" data-t="pbg:l_go" data-a="' + area + '" data-b="' + (bi + 1) + '">' + T(["つぎの たたかい ▶", "Next battle ▶", "下一场 ▶", "다음 전투 ▶"]) + '</button>' : '<button type="button" data-t="pbg:l_go" data-a="' + (area + 1) + '">' + T(["つぎの エリアへ ▶", "Next area ▶", "下一区域 ▶", "다음 지역 ▶"]) + '</button>') + '<button type="button" class="button-secondary" data-t="pbg:l_home">← ' + T(["もどる", "Back", "返回", "뒤로"]) + '</button></div>');
        };
        draw([P.map((x) => x.hp), E.map((x) => x.hp)]); PBG.setCleanup((() => { const id = setTimeout(step, 600); return () => clearTimeout(id); })());
    }
    function charms(){
        const g = L(), ids = Object.keys(g.ch).map(Number).sort((a, b) => b % 10 - a % 10 || a - b);
        const rows = ids.map((id) => { const e = charmEff(id), on = g.eq.indexOf(id) >= 0; return '<button type="button" class="pbg-card" data-t="pbg:l_eq" data-i="' + id + '" style="' + (on ? "outline:2px solid #58d68d" : "") + '"><b>' + (on ? "✅ " : "") + "💎" + esc(charmName(id)) + '</b><small>' + esc(T(STN[e.st])) + ' +' + e.v + '%' + ((g.ch[id] || 1) > 1 ? " ×" + g.ch[id] : "") + '</small></button>'; }).join("");
        PBG.sheet(PBG.head("💎 " + T(["チャーム", "Charms", "魔法饰品", "참"]), T(["たからばこで あつまる おまもり（100しゅるい）。 3つまで そうび。 おなじものが ふえると こうかも アップ。", "Collectibles from chests (100 kinds). Equip up to 3. Duplicates boost the effect.", "宝箱中的饰品（共100种），最多装备3个，重复获得会增强效果。", "보물상자에서 얻는 부적(100종). 최대 3개 장착, 중복되면 효과 증가."])) + '<div class="meta">' + T(["そうび", "Equipped", "已装备", "장착"]) + ' ' + g.eq.length + ' / 3　💎 ' + ids.length + ' / 100</div><div class="pbg-grid">' + (rows || '<div class="meta">' + T(["まだ ありません。 ぼうけんで たからばこを あけよう。", "None yet. Open chests on adventures.", "还没有，去冒险开宝箱吧。", "아직 없어요. 모험에서 상자를 열어요."]) + '</div>') + '</div><div class="row"><button type="button" class="button-secondary" data-t="pbg:l_home">← ' + T(["もどる", "Back", "返回", "뒤로"]) + '</button></div>');
    }
    const A = PBG.acts;
    A.l_home = () => home(); A.l_areas = () => areas(); A.l_charm = () => charms();
    A.l_go = (n, d) => adventure(Math.max(1, +d.a || 1), +d.b || 0);
    A.l_story = () => PBG.openGame("legend");
    A.l_train = () => { const g = L(), c = trainCost(g.hl); if(g.gold >= c && g.hl < 99){ g.gold -= c; g.hl++; PBG.save(); PBG.toast("🆙 Lv" + g.hl); } else PBG.toast(T(["コインが たりない！", "Not enough coins!", "金币不足！", "코인이 부족해요!"])); home(); };
    A.l_eq = (n, d) => { const g = L(), id = +d.i, at = g.eq.indexOf(id); if(at >= 0) g.eq.splice(at, 1); else if(g.eq.length < 3) g.eq.push(id); else PBG.toast(T(["3つまで", "Up to 3", "最多3个", "최대 3개"])); PBG.save(); charms(); };
    PBG.put({id: "legend", icon: "📜", n: ["ARE伝説 〜ヒーローの ぼうけん〜", "ARE Legend: Hero's Adventure", "ARE传说 〜英雄的冒险〜", "ARE 전설 〜히어로의 모험〜"], d: ["あいさつした ひとが なかまに！ チャームを あつめて レベルアップ", "Greeted people join you! Collect charms and level up", "打过招呼的人成为伙伴！收集饰品并升级", "인사한 사람이 동료로! 참을 모으고 레벨업"], how: ["おまかせバトルで エリアを すすもう。 たからばこから チャームを あつめて そうび。 ものがたり編も あります。", "Auto-battle through areas, collect charms from chests and equip them. Story mode is included.", "自动战斗推进区域，从宝箱收集并装备饰品。另有故事篇。", "자동 전투로 지역을 진행하고 상자에서 참을 모아 장착해요. 스토리 편도 있어요."], prog: (s) => "Lv" + ((s.lg && s.lg.hl) || 1) + " ／ 🗺" + ((s.lg && s.lg.area) || 0) + " ／ 💎" + Object.keys((s.lg && s.lg.ch) || {}).length, open: home});
})();
