"use strict";
// ===== ARE合戦 〜まちを まもれ〜（すれ違いで へいしが ふえる）=====
// ・さいしょに 1000人の へいし。 ステージ1の てきは 300人、そこから どんどん ふえる（20ステージ＋その先）。
// ・NPCに あいさつ → その人の「ふるさとの 人口」ぶん へいしが ふえる。 ざいりょうで おしろを きょうか（かべ・へいしゃ・ものみ・かじば）。
// ・へいしゅは 3つ（タテ・ツルギ・ヤ）の さんすくみ。 てきの 3つの なみに どの へいしを ぶつけるか えらぶ。 2かい かてば しょうり。
// ・てきは「ノイズ団」。 ぜんぶ ARE の オリジナル。 虫は 出ません。
(function(){
    const PBG = window.PBG; if(!PBG || !PBG.T) return;
    const T = PBG.T, esc = PBG.esc;
    const TY = [{ic: "🛡", n: ["タテ兵", "Shield", "盾兵", "방패병"]}, {ic: "⚔️", n: ["ツルギ兵", "Sword", "剑兵", "검병"]}, {ic: "🏹", n: ["ヤ兵", "Archer", "弓兵", "궁병"]}];   // タテ＞ツルギ＞ヤ＞タテ
    const beats = (a, b) => (a === 0 && b === 1) || (a === 1 && b === 2) || (a === 2 && b === 0);
    const CN = ["ココロ", "ミドリ", "アカツキ", "ユウナギ", "シオカゼ", "ナナイロ", "ハナビ", "ツムギ", "ホタテ", "ミナモ", "ヤマビコ", "ソラマメ", "タマユラ", "キラメキ", "ヨイヤミ", "ハルカゼ", "ウタカタ", "ナミマ", "トキメキ", "アマノガワ"];
    const castleN = [["かべ", "Wall", "城墙", "성벽"], ["へいしゃ", "Barracks", "兵营", "병영"], ["ものみやぐら", "Watchtower", "瞭望塔", "망루"], ["かじば", "Forge", "铁匠铺", "대장간"]];
    const castleD = [["やられる へいしが へる（1レベルで 4%）", "Fewer losses (4% per level)", "减少损失（每级4%）", "손실 감소(레벨당 4%)"], ["へいしの うえげん ＆ あいさつで ふえる へいし +5%", "Troop cap & +5% recruits per level", "兵力上限，招募+5%", "병력 상한, 모집 +5%"], ["レベル1：てきの へいしゅ／レベル3：かず／レベル5：ほうしゅうが みえる", "Lv1 foe types / Lv3 counts / Lv5 rewards", "1级见兵种/3级见人数/5级见奖励", "Lv1 병종 / Lv3 수 / Lv5 보상 공개"], ["こうげき +5%", "ATK +5%", "攻击+5%", "공격 +5%"]];
    const W = () => { const s = PBG.sv(); const w = s.war || (s.war = {sol: [340, 330, 330], mat: 3, cl: 0, cs: [0, 0, 0, 0], win: 0, lose: 0}); w.sol = w.sol || [340, 330, 330]; w.cs = w.cs || [0, 0, 0, 0]; return w; };
    const tot = (w) => w.sol[0] + w.sol[1] + w.sol[2];
    const cap = (w) => 3000 + 1500 * w.cs[1];
    const stageN = (k) => Math.round(300 * Math.pow(1.3, k - 1) / 10) * 10;
    function enemy(k){
        const r = PBG.rngOf(k * 131 + 7), E = stageN(k), sh = [.25, .3, .45];
        const waves = sh.map((p, j) => ({ty: Math.floor(r() * 3), n: Math.max(1, Math.round(E * p * (.9 + r() * .2)))}));
        const nm = CN[(k - 1) % CN.length] + (k > 20 ? "Ⅱ".repeat(Math.min(3, Math.floor((k - 1) / 20))) : "");
        return {k, name: nm, E, waves, rew: {sol: Math.round(E * .15), mat: k + 2}};
    }
    const addSol = (w, ty, n) => { const room = Math.max(0, cap(w) - tot(w)); const a = Math.min(room, Math.round(n)); w.sol[ty] += a; return a; };
    PBG.onMeet = ((prev) => (i, kind, p) => {
        if(prev) prev(i, kind, p);
        const w = W(), bonus = 1 + .05 * w.cs[1];
        if(kind === "new"){ addSol(w, p.ty, p.pop * bonus); w.mat += 1; } else addSol(w, p.ty, p.pop * .2 * bonus);
    })(PBG.onMeet);
    const bar = (v, mx, c) => '<div style="height:8px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden"><div style="height:100%;width:' + Math.max(2, Math.min(100, v / mx * 100)) + '%;background:' + c + '"></div></div>';
    const scoutLv = (w) => w.cs[2] >= 5 ? 3 : w.cs[2] >= 3 ? 2 : w.cs[2] >= 1 ? 1 : 0;
    const upCost = (L) => 4 + L * L * 3;
    let sel = null, asg = [0, 1, 2], fight = null;

    function home(){
        PBG.stop(); const w = W(), s = PBG.sv(); fight = null;
        const next = w.cl + 1;
        const rows = TY.map((t, i) => '<div style="margin:4px 0"><div class="pbg-hud"><span>' + t.ic + " " + esc(T(t.n)) + '</span><b>' + w.sol[i] + '</b></div>' + bar(w.sol[i], Math.max(1, tot(w)), ["#6aa4ff", "#ff7a7a", "#7fe08a"][i]) + '</div>').join("");
        PBG.sheet(PBG.head("⚔️ " + T(["ARE合戦 〜まちを まもれ〜", "ARE Clash: Defend the Town", "ARE合战 〜守护小镇〜", "ARE 합전 〜마을을 지켜라〜"]), T(["あいさつで へいしが ふえる！ ノイズ団を たおして くにを とりもどそう。", "Greet people to grow your army! Beat the Noise Gang and win back the realms.", "打招呼就能增加士兵！击败噪音团，夺回国度。", "인사하면 병사가 늘어요! 노이즈단을 물리치고 나라를 되찾자."])) +
            '<div class="meta">👥 ' + T(["へいし", "Troops", "士兵", "병사"]) + ' <b>' + tot(w) + '</b> / ' + cap(w) + '　🧱 ' + T(["ざいりょう", "Materials", "材料", "재료"]) + ' <b>' + w.mat + '</b>　🏆 ' + w.cl + T([" ステージ クリア", " cleared", " 关已通", " 클리어"]) + '</div>' + rows +
            '<div class="row"><button type="button" data-t="pbg:k_prep" data-k="' + next + '">⚔ ' + T(["ステージ", "Stage ", "第", "스테이지 "]) + next + (T(["", "", "关", ""])) + ' ' + T(["に しゅつじん！", "Attack!", "出征！", "출진!"]) + '</button></div>' +
            '<div class="row"><button type="button" class="button-secondary" data-t="pbg:k_stages">🗺 ' + T(["ステージえらび", "Choose stage", "选关", "스테이지 선택"]) + '</button><button type="button" class="button-secondary" data-t="pbg:k_castle">🏰 ' + T(["おしろ きょうか", "Upgrade castle", "强化城堡", "성 강화"]) + '</button></div>' +
            '<div class="row"><button type="button" class="button-secondary" data-t="pbg:k_train">🔄 ' + T(["へいしゅ いれかえ", "Retrain troops", "转换兵种", "병종 전환"]) + '</button><button type="button" class="button-secondary" data-t="pbg:k_friend">🤝 ' + T(["ともだち しょうぶ", "Friend duel", "朋友对决", "친구 대결"]) + '</button><button type="button" class="button-secondary" data-t="pbg:npc">👥 ' + T(["あいさつへ", "Greet people", "去打招呼", "인사하러"]) + '</button></div>' +
            '<div class="meta">' + T(["三すくみ：タテ＞ツルギ＞ヤ＞タテ（かつと 1.6ばい、まけると 0.65ばい）", "Triangle: Shield > Sword > Archer > Shield (1.6x on advantage, 0.65x at disadvantage)", "三角克制：盾>剑>弓>盾（克制1.6倍，被克0.65倍）", "삼각 상성: 방패>검>궁>방패 (유리 1.6배, 불리 0.65배)"]) + '</div>' + PBG.back("menu"));
    }
    function stages(){
        const w = W(), from = Math.max(1, Math.floor(w.cl / 10) * 10 + 1), arr = [];
        for(let k = from; k < from + 10; k++){ const e = enemy(k); arr.push('<button type="button" data-t="pbg:k_prep" data-k="' + k + '"' + (k > w.cl + 1 ? " disabled" : "") + '>' + (k <= w.cl ? "⭐" : "") + k + '<br><small>' + e.E + '</small></button>'); }
        PBG.sheet(PBG.head("🗺 " + T(["ステージえらび", "Choose stage", "选关", "스테이지 선택"]), T(["かずは てきの そうりょく", "Number = enemy total", "数字为敌军总数", "숫자는 적 총 병력"])) + '<div class="pbg-st">' + arr.join("") + '</div>' + '<div class="row"><button type="button" class="button-secondary" data-t="pbg:k_home">← ' + T(["もどる", "Back", "返回", "뒤로"]) + '</button></div>');
    }
    function prep(k){
        const w = W(), e = enemy(k), sc = scoutLv(w); sel = e; fight = null;
        const wv = e.waves.map((x, j) => '<div class="pbg-npc" style="--h:' + (j * 90) + '"><span class="pbg-av">' + (sc >= 1 ? TY[x.ty].ic : "❓") + '</span><span><b>' + T(["なみ", "Wave ", "第", "第"]) + (j + 1) + (T(["", "", "波", "파"])) + (j === 2 ? " " + T(["（ボス）", "(boss)", "(首领)", "(보스)"]) : "") + '</b><small>' + (sc >= 2 ? x.n + " " + T(["人", " troops", "人", "명"]) : "？") + (sc >= 1 ? " ／ " + esc(T(TY[x.ty].n)) : "") + '</small></span></div>').join("");
        const ctl = [0, 1, 2].map((j) => '<div class="row" style="align-items:center"><span>' + T(["なみ", "W", "第", "제"]) + (j + 1) + '</span>' + TY.map((t, i) => '<button type="button" class="' + (asg[j] === i ? "" : "button-secondary") + '" data-t="pbg:k_asg" data-j="' + j + '" data-i="' + i + '" data-k="' + k + '">' + t.ic + ' ' + w.sol[i] + '</button>').join("") + '</div>').join("");
        const ally = Math.min(6, (PBG.sv().party || []).length);
        PBG.sheet(PBG.head("⚔ " + T(["ステージ ", "Stage ", "第", "스테이지 "]) + k + " " + esc(e.name) + T(["の くに", " Realm", "国", " 나라"]), T(["ノイズ団 そうりょく ", "Noise Gang total ", "噪音团总兵力 ", "노이즈단 총병력 "]) + e.E) + wv +
            '<div class="meta">' + T(["どの へいしを ぶつける？（おなじ へいしを 2かい えらぶと はんぶんずつ）", "Pick which troops face each wave (a troop type used twice is split).", "每波派哪种兵？（同一兵种选两次会平分）", "각 파에 어떤 병사를 보낼까? (같은 병종을 두 번 고르면 반씩)"]) + (ally ? "　🤝+" + ally * 8 + "%" : "") + (sc < 1 ? "　👀 " + T(["ものみやぐらで てきが みえる", "Watchtower reveals foes", "瞭望塔可侦察敌军", "망루로 적을 볼 수 있어요"]) : "") + '</div>' + ctl +
            '<div class="row"><button type="button" data-t="pbg:k_go" data-k="' + k + '">🚩 ' + T(["しゅつじん！", "Attack!", "出征！", "출진!"]) + '</button><button type="button" class="button-secondary" data-t="pbg:k_home">← ' + T(["もどる", "Back", "返回", "뒤로"]) + '</button></div>');
    }
    function power(w, ty, n){
        const forge = 1 + .05 * w.cs[3], ally = 1 + .08 * Math.min(6, (PBG.sv().party || []).length);
        return n * forge * ally;
    }
    function resolve(w, e, opts){
        opts = opts || {}; const used = [0, 0, 0]; asg.forEach((t) => used[t]++);
        const r = PBG.rngOf((Date.now() & 0xffffff) + e.k), lines = []; let won = 0, loseTotal = 0;
        e.waves.forEach((x, j) => {
            const ty = asg[j], n = Math.floor(w.sol[ty] / used[ty]), P = power(w, ty, n) * (beats(ty, x.ty) ? 1.6 : beats(x.ty, ty) ? .65 : 1) * (.92 + r() * .16), ok = P >= x.n;
            const lost = Math.round(Math.min(n, x.n * (ok ? .3 : .75)) * (1 - .04 * w.cs[0]));
            loseTotal += lost; w.sol[ty] = Math.max(0, w.sol[ty] - lost); if(ok) won++;
            lines.push({j, ty, ety: x.ty, n, en: x.n, ok, lost, adv: beats(ty, x.ty) ? 1 : beats(x.ty, ty) ? -1 : 0});
        });
        const win = won >= 2, rew = {sol: 0, mat: 0};
        if(win){
            const first = !e.fr && e.k > w.cl; if(!opts.friend && e.k > w.cl) w.cl = e.k;
            const m = first ? 1 : .5; rew.sol = Math.round(e.rew.sol * m); rew.mat = Math.round(e.rew.mat * m);
            [0, 1, 2].forEach((i) => addSol(w, i, rew.sol / 3)); w.mat += rew.mat; w.win++;
        } else w.lose++;
        PBG.save(); return {lines, win, rew, won, loseTotal};
    }
    function show(e, res, opts){
        let i = 0; const box = [];
        const render = () => {
            const w = W();
            PBG.sheet(PBG.head((res.win ? "🎉 " : "💦 ") + T(["ステージ ", "Stage ", "第", "스테이지 "]) + e.k + " " + esc(e.name)) + '<div id="kLog" style="line-height:1.7">' + box.join("") + '</div>' +
                (i >= res.lines.length ? '<div class="pbg-res"><div style="font-size:2.4em">' + (res.win ? "🏆" : "🛡") + '</div><h3>' + (res.win ? T(["しょうり！", "Victory!", "胜利！", "승리!"]) : T(["まけた…", "Defeat…", "败北…", "패배…"])) + '</h3><div>' + T(["やられた へいし", "Lost", "损失士兵", "잃은 병사"]) + ' ' + res.loseTotal + (res.win ? "　＋" + res.rew.sol + " ⚔　＋" + res.rew.mat + " 🧱" : "") + '</div><div class="meta">' + T(["へいし のこり", "Troops left", "剩余士兵", "남은 병사"]) + ' ' + tot(w) + '</div></div>' +
                    '<div class="row">' + (res.win && !opts.friend ? '<button type="button" data-t="pbg:k_prep" data-k="' + (e.k + 1) + '">' + T(["つぎの ステージへ ▶", "Next stage ▶", "下一关 ▶", "다음 스테이지 ▶"]) + '</button>' : "") + '<button type="button" class="button-secondary" data-t="pbg:k_castle">🏰 ' + T(["おしろ", "Castle", "城堡", "성"]) + '</button><button type="button" class="button-secondary" data-t="pbg:k_home">⚔ ' + T(["本拠地へ", "Home", "回本营", "본거지로"]) + '</button></div>' : '<div class="meta">…</div>'));
        };
        const step = () => {
            if(i < res.lines.length){
                const l = res.lines[i++];
                box.push('<div class="pbg-npc" style="--h:' + (l.ok ? 130 : 0) + '"><span class="pbg-av">' + (l.ok ? "✅" : "❌") + '</span><span><b>' + T(["なみ", "Wave ", "第", "제"]) + (l.j + 1) + (T(["", "", "波", "파"])) + '</b><small>' + TY[l.ty].ic + l.n + ' vs ' + TY[l.ety].ic + l.en + (l.adv > 0 ? "　👍 " + T(["あいしょう◎", "advantage", "克制", "상성 유리"]) : l.adv < 0 ? "　👎 " + T(["あいしょう×", "disadvantage", "被克", "상성 불리"]) : "") + "　−" + l.lost + '</small></span></div>');
                render(); PBG.setCleanup((() => { const id = setTimeout(step, 700); return () => clearTimeout(id); })());
            } else render();
        };
        step();
    }
    function go(k, friend){
        const w = W(), e = friend || enemy(k);
        if(tot(w) < 10){ PBG.toast(T(["へいしが たりない！ あいさつで ふやそう", "Not enough troops! Greet people to recruit.", "士兵不足！去打招呼招募吧", "병사가 부족해요! 인사로 늘려요"])); return; }
        const res = resolve(w, e, {friend: !!friend}); show(e, res, {friend: !!friend});
    }
    function castle(){
        const w = W();
        const rows = castleN.map((n, i) => { const L = w.cs[i], max = 10, c = upCost(L); return '<div class="pbg-npc" style="--h:' + (200 + i * 40) + '"><span class="pbg-av">' + ["🧱", "🏠", "🗼", "🔨"][i] + '</span><span><b>' + esc(T(n)) + ' Lv' + L + '</b><small>' + esc(T(castleD[i])) + '</small></span><button type="button" data-t="pbg:k_up" data-i="' + i + '"' + (L >= max || w.mat < c ? " disabled" : "") + '>' + (L >= max ? "MAX" : "🧱" + c) + '</button></div>'; }).join("");
        PBG.sheet(PBG.head("🏰 " + T(["おしろ きょうか", "Castle upgrades", "强化城堡", "성 강화"]), T(["ざいりょうは あいさつと しょうりで もらえます。", "Materials come from greetings and wins.", "材料可通过打招呼和胜利获得。", "재료는 인사와 승리로 얻어요."])) + '<div class="meta">🧱 ' + w.mat + '</div>' + rows + '<div class="row"><button type="button" class="button-secondary" data-t="pbg:k_home">← ' + T(["もどる", "Back", "返回", "뒤로"]) + '</button></div>');
    }
    function train(){
        const w = W();
        const mv = (a, b) => '<button type="button" class="button-secondary" data-t="pbg:k_mv" data-a="' + a + '" data-b="' + b + '"' + (w.sol[a] < 100 ? " disabled" : "") + '>' + TY[a].ic + '→' + TY[b].ic + ' 100</button>';
        PBG.sheet(PBG.head("🔄 " + T(["へいしゅ いれかえ", "Retrain troops", "转换兵种", "병종 전환"]), T(["100人ずつ ほかの へいしゅに くんれん。 てきに あわせて ととのえよう。", "Retrain 100 at a time to counter the next foe.", "每次100人转换兵种，针对敌军调整。", "100명씩 다른 병종으로 훈련해요."])) + TY.map((t, i) => '<div class="meta">' + t.ic + ' ' + esc(T(t.n)) + ' <b>' + w.sol[i] + '</b></div>').join("") + '<div class="row">' + [[0, 1], [1, 2], [2, 0], [1, 0], [2, 1], [0, 2]].map((p) => mv(p[0], p[1])).join("") + '</div><div class="row"><button type="button" class="button-secondary" data-t="pbg:k_home">← ' + T(["もどる", "Back", "返回", "뒤로"]) + '</button></div>');
    }
    function friendList(){
        const s = PBG.sv(), met = Object.keys(s.met).map(Number); const r = PBG.rngOf(PBG.dayNo() * 31 + met.length); const pick = [];
        for(let n = 0; n < Math.min(5, met.length); n++) pick.push(met[Math.floor(r() * met.length)]);
        const u = pick.filter((x, i, a) => a.indexOf(x) === i);
        PBG.sheet(PBG.head("🤝 " + T(["ともだち しょうぶ", "Friend duel", "朋友对决", "친구 대결"]), T(["あいさつした ひとの ぐんと ためしあい。 かつと へいしが もらえる。", "Test your army against someone you've greeted. Win to gain troops.", "与打过招呼的人切磋。获胜可得士兵。", "인사한 사람의 군대와 겨뤄요. 이기면 병사를 얻어요."])) +
            (u.map((i) => { const p = PBG.npc(i), lv = (s.hl && s.hl[i]) || 1; return '<div class="row" style="align-items:center;justify-content:space-between">' + PBG.card(p, false) + '<button type="button" data-t="pbg:k_duel" data-i="' + i + '">⚔ ' + (p.pop * 4 + lv * 20) + '</button></div>'; }).join("") || '<div class="meta">' + T(["まず NPCに あいさつしよう。", "Greet some NPCs first.", "先去给NPC打招呼吧。", "먼저 NPC에게 인사해요."]) + '</div>') + '<div class="row"><button type="button" class="button-secondary" data-t="pbg:k_home">← ' + T(["もどる", "Back", "返回", "뒤로"]) + '</button></div>');
    }
    function duel(i){
        const p = PBG.npc(i), lv = (PBG.sv().hl && PBG.sv().hl[i]) || 1, E = p.pop * 4 + lv * 20, r = PBG.rngOf(i * 17 + PBG.dayNo());
        const waves = [.25, .3, .45].map((q) => ({ty: Math.floor(r() * 3), n: Math.round(E * q)}));
        go(0, {k: 0, name: p.name, E, waves, rew: {sol: Math.round(E * .2), mat: 1}, fr: 1});
    }
    const A = PBG.acts;
    A.k_home = () => home(); A.k_stages = () => stages(); A.k_castle = () => castle(); A.k_train = () => train(); A.k_friend = () => friendList();
    A.k_prep = (n, d) => prep(Math.max(1, +d.k || 1)); A.k_go = (n, d) => go(+d.k);
    A.k_asg = (n, d) => { asg[+d.j] = +d.i; prep(+d.k); };
    A.k_up = (n, d) => { const w = W(), i = +d.i, c = upCost(w.cs[i]); if(w.mat >= c && w.cs[i] < 10){ w.mat -= c; w.cs[i]++; PBG.save(); PBG.toast("🏰 " + T(castleN[i]) + " Lv" + w.cs[i]); } castle(); };
    A.k_mv = (n, d) => { const w = W(), a = +d.a, b = +d.b; if(w.sol[a] >= 100){ w.sol[a] -= 100; w.sol[b] += 100; PBG.save(); } train(); };
    A.k_duel = (n, d) => duel(+d.i);
    PBG.put({id: "sengoku", icon: "⚔️", n: ["ARE合戦 〜まちを まもれ〜", "ARE Clash: Defend the Town", "ARE合战 〜守护小镇〜", "ARE 합전 〜마을을 지켜라〜"], d: ["あいさつで へいしが ふえる 合戦ゲーム（最初は1000人！）", "Grow your army by greeting people (start with 1000!)", "靠打招呼增兵的合战游戏（初始1000人）", "인사로 병사가 늘어나는 합전 게임(처음 1000명!)"], how: ["てきの なみに あわせて へいしを ならべ、おしろを きょうかして ステージ20の さきまで！", "Match troops to enemy waves, upgrade your castle, and push past stage 20!", "根据敌军波次布阵，强化城堡，向第20关之后挺进！", "적의 파에 맞춰 병사를 배치하고 성을 강화해 20스테이지 너머로!"], prog: (s) => "⚔ " + (s.war ? tot(s.war) : 1000) + " ／ 🏆" + ((s.war && s.war.cl) || 0), open: home});
})();
