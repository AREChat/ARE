"use strict";
// ===== ARE合戦 〜町を守れ〜（すれ違いで へいしが ふえる）=====
// ・さいしょに 1000人の へいし。 ステージ1の てきは 300人、そこから どんどん ふえる（全40ステージ。21からは ゆるやかに ふえる）。
// ・NPCに あいさつ → その人の「ふるさとの 人口」ぶん へいしが ふえる。 ざいりょうで おしろを きょうか（かべ・へいしゃ・ものみ・かじば）。
// ・へいしゅは 3つ（タテ・ツルギ・ヤ）の さんすくみ。 てきの 3つの なみに どの へいしを ぶつけるか えらぶ。 2かい かてば しょうり。
// ・てきは「ノイズ団」。 ぜんぶ ARE の オリジナル。 虫は 出ません。
(function(){
    const PBG = window.PBG; if(!PBG || !PBG.T) return;
    const T = PBG.T, esc = PBG.esc;
    const TY = [{ic: "🛡", n: ["タテ兵", "Shield", "盾兵", "방패병"]}, {ic: "⚔️", n: ["ツルギ兵", "Sword", "剑兵", "검병"]}, {ic: "🏹", n: ["ヤ兵", "Archer", "弓兵", "궁병"]}];   // タテ＞ツルギ＞ヤ＞タテ
    const beats = (a, b) => (a === 0 && b === 1) || (a === 1 && b === 2) || (a === 2 && b === 0);
    const CN = ["ココロ", "ミドリ", "アカツキ", "ユウナギ", "シオカゼ", "ナナイロ", "ハナビ", "ツムギ", "ホタテ", "ミナモ", "ヤマビコ", "ソラマメ", "タマユラ", "キラメキ", "ヨイヤミ", "ハルカゼ", "ウタカタ", "ナミマ", "トキメキ", "アマノガワ"];
    const castleN = [["壁", "Wall", "城墙", "성벽"], ["兵舎", "Barracks", "兵营", "병영"], ["物見やぐら", "Watchtower", "瞭望塔", "망루"], ["鍛冶場", "Forge", "铁匠铺", "대장간"]];
    const castleD = [["やられる兵士が減る（1レベルで4%）", "Fewer losses (4% per level)", "减少损失（每级4%）", "손실 감소(레벨당 4%)"], ["兵士の上限 ＆ あいさつで増える兵士 +5%", "Troop cap & +5% recruits per level", "兵力上限，招募+5%", "병력 상한, 모집 +5%"], ["レベル1：敵の兵種／レベル3：数／レベル5：報酬が見える", "Lv1 foe types / Lv3 counts / Lv5 rewards", "1级见兵种/3级见人数/5级见奖励", "Lv1 병종 / Lv3 수 / Lv5 보상 공개"], ["攻撃 +5%", "ATK +5%", "攻击+5%", "공격 +5%"]];
    const W = () => { const s = PBG.sv(); const w = s.war || (s.war = {sol: [340, 330, 330], mat: 3, cl: 0, cs: [0, 0, 0, 0], win: 0, lose: 0}); w.sol = w.sol || [340, 330, 330]; w.cs = w.cs || [0, 0, 0, 0]; return w; };
    const tot = (w) => w.sol[0] + w.sol[1] + w.sol[2];
    const cap = (w) => 3000 + 1500 * w.cs[1];
    const MAXK = 40;
    // 1〜20は 1.31倍ずつ、21〜40は 800人ずつ（お城を さいだいまで 強化して、兵種を あわせれば 勝てる 数）
    const stageN = (k) => Math.round((k <= 20 ? 300 * Math.pow(1.31, k - 1) : 300 * Math.pow(1.31, 19) + (k - 20) * 800) / 10) * 10;
    function enemy(k){
        const r = PBG.rngOf(k * 131 + 7), E = stageN(k), sh = [.25, .3, .45];
        const waves = sh.map((p, j) => ({ty: Math.floor(r() * 3), n: Math.max(1, Math.round(E * p * (.9 + r() * .2)))}));
        const nm = CN[(k - 1) % CN.length] + (k > 20 ? "Ⅱ" : "");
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
        const next = Math.min(MAXK, w.cl + 1);
        const rows = TY.map((t, i) => '<div style="margin:4px 0"><div class="pbg-hud"><span>' + t.ic + " " + esc(T(t.n)) + '</span><b>' + w.sol[i] + '</b></div>' + bar(w.sol[i], Math.max(1, tot(w)), ["#6aa4ff", "#ff7a7a", "#7fe08a"][i]) + '</div>').join("");
        PBG.sheet(PBG.head("⚔️ " + T(["ARE合戦 〜町を守れ〜", "ARE Clash: Defend the Town", "ARE合战 〜守护小镇〜", "ARE 합전 〜마을을 지켜라〜"]), T(["あいさつで兵士が増える！ノイズ団を倒して国を取り戻そう。", "Greet people to grow your army! Beat the Noise Gang and win back the realms.", "打招呼就能增加士兵！击败噪音团，夺回国度。", "인사하면 병사가 늘어요! 노이즈단을 물리치고 나라를 되찾자."])) +
            '<div class="meta">👥 ' + T(["兵士", "Troops", "士兵", "병사"]) + ' <b>' + tot(w) + '</b> / ' + cap(w) + '　🧱 ' + T(["材料", "Materials", "材料", "재료"]) + ' <b>' + w.mat + '</b>　🏆 ' + w.cl + T([" ステージ クリア", " cleared", " 关已通", " 클리어"]) + '</div>' + rows +
            '<div class="row"><button type="button" data-t="pbg:k_prep" data-k="' + next + '">⚔ ' + T(["ステージ", "Stage ", "第", "스테이지 "]) + next + (T(["", "", "关", ""])) + ' ' + T(["に出陣！", "Attack!", "出征！", "출진!"]) + '</button></div>' +
            '<div class="row"><button type="button" class="button-secondary" data-t="pbg:k_stages">🗺 ' + T(["ステージ選び", "Choose stage", "选关", "스테이지 선택"]) + '</button><button type="button" class="button-secondary" data-t="pbg:k_castle">🏰 ' + T(["お城強化", "Upgrade castle", "强化城堡", "성 강화"]) + '</button></div>' +
            '<div class="row"><button type="button" class="button-secondary" data-t="pbg:k_train">🔄 ' + T(["兵種入れ替え", "Retrain troops", "转换兵种", "병종 전환"]) + '</button><button type="button" class="button-secondary" data-t="pbg:k_friend">🤝 ' + T(["友だち勝負", "Friend duel", "朋友对决", "친구 대결"]) + '</button><button type="button" class="button-secondary" data-t="pbg:npc">👥 ' + T(["あいさつへ", "Greet people", "去打招呼", "인사하러"]) + '</button></div>' +
            '<div class="meta">' + T(["三すくみ：タテ＞ツルギ＞ヤ＞タテ（勝つと1.6倍、負けると0.65倍）", "Triangle: Shield > Sword > Archer > Shield (1.6x on advantage, 0.65x at disadvantage)", "三角克制：盾>剑>弓>盾（克制1.6倍，被克0.65倍）", "삼각 상성: 방패>검>궁>방패 (유리 1.6배, 불리 0.65배)"]) + '</div>' + PBG.back("menu"));
    }
    function stages(){
        const w = W(), from = Math.max(1, Math.min(MAXK - 9, Math.floor(w.cl / 10) * 10 + 1)), arr = [];
        for(let k = from; k < Math.min(MAXK + 1, from + 10); k++){ const e = enemy(k); arr.push('<button type="button" data-t="pbg:k_prep" data-k="' + k + '"' + (k > w.cl + 1 ? " disabled" : "") + '>' + (k <= w.cl ? "⭐" : "") + k + '<br><small>' + e.E + '</small></button>'); }
        PBG.sheet(PBG.head("🗺 " + T(["ステージ選び", "Choose stage", "选关", "스테이지 선택"]), T(["数は敵の総力", "Number = enemy total", "数字为敌军总数", "숫자는 적 총 병력"])) + '<div class="pbg-st">' + arr.join("") + '</div>' + '<div class="row"><button type="button" class="button-secondary" data-t="pbg:k_home">← ' + T(["戻る", "Back", "返回", "뒤로"]) + '</button></div>');
    }
    function prep(k){
        const w = W(), e = enemy(k), sc = scoutLv(w); sel = e; fight = null;
        const wv = e.waves.map((x, j) => '<div class="pbg-npc" style="--h:' + (j * 90) + '"><span class="pbg-av">' + (sc >= 1 ? TY[x.ty].ic : "❓") + '</span><span><b>' + T(["波", "Wave ", "第", "第"]) + (j + 1) + (T(["", "", "波", "파"])) + (j === 2 ? " " + T(["（ボス）", "(boss)", "(首领)", "(보스)"]) : "") + '</b><small>' + (sc >= 2 ? x.n + " " + T(["人", " troops", "人", "명"]) : "？") + (sc >= 1 ? " ／ " + esc(T(TY[x.ty].n)) : "") + '</small></span></div>').join("");
        const ctl = [0, 1, 2].map((j) => '<div class="row" style="align-items:center"><span>' + T(["波", "W", "第", "제"]) + (j + 1) + '</span>' + TY.map((t, i) => '<button type="button" class="' + (asg[j] === i ? "" : "button-secondary") + '" data-t="pbg:k_asg" data-j="' + j + '" data-i="' + i + '" data-k="' + k + '" style="min-height:40px">' + t.ic + ' ' + w.sol[i] + '</button>').join("") + '</div>').join("");
        const ally = Math.min(6, (PBG.sv().party || []).length);
        PBG.sheet(PBG.head("⚔ " + T(["ステージ ", "Stage ", "第", "스테이지 "]) + k + " " + esc(e.name) + T(["の国", " Realm", "国", " 나라"]), T(["ノイズ団総力 ", "Noise Gang total ", "噪音团总兵力 ", "노이즈단 총병력 "]) + e.E) + wv +
            '<div class="meta">' + T(["どの兵士をぶつける？（同じ兵士を2回選ぶと半分ずつ）", "Pick which troops face each wave (a troop type used twice is split).", "每波派哪种兵？（同一兵种选两次会平分）", "각 파에 어떤 병사를 보낼까? (같은 병종을 두 번 고르면 반씩)"]) + (ally ? "　🤝+" + ally * 8 + "%" : "") + (sc < 1 ? "　👀 " + T(["物見やぐらで敵が見える", "Watchtower reveals foes", "瞭望塔可侦察敌军", "망루로 적을 볼 수 있어요"]) : "") + '</div>' + ctl +
            '<div class="row"><button type="button" data-t="pbg:k_go" data-k="' + k + '">🚩 ' + T(["出陣！", "Attack!", "出征！", "출진!"]) + '</button><button type="button" class="button-secondary" data-t="pbg:k_home">← ' + T(["戻る", "Back", "返回", "뒤로"]) + '</button></div>');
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
    // 3Dの 戦場：波ごとに 両軍が 走って ぶつかる
    function field(el, state){
        if(!el || !PBG.d3) return () => {};
        let v; try{ v = PBG.d3.view(el, {w: 360, h: 230, sky: ["#2a3a7a", "#e8a070"], eye: [0, 7.2, 9.4], at: [0, .2, 0], fov: 36}); }catch(_e){ return () => {}; }
        const COL = ["#4d7dff", "#ff5a5a", "#4cc46a"]; let raf = 0, last = 0, alive = true;
        const unit = (x, z, col, ty, dir, hop, down) => {
            if(down){ v.box(x, .08, z, .46, .14, .24, "#77708a"); return; }
            v.ball(x, .3 + hop, z, .3, .42, .3, col); v.ball(x, .62 + hop, z, .26, .26, .26, "#ffd9b8"); v.ball(x, .72 + hop, z, .3, .16, .3, col);
            if(ty === 0) v.box(x + dir * .2, .34 + hop, z, .08, .34, .3, "#dfe6ff"); else if(ty === 1) v.box(x + dir * .22, .48 + hop, z, .06, .46, .07, "#f4f6ff", {rz: -dir * .6}); else { v.cyl(x + dir * .2, .4 + hop, z, .05, .5, .05, "#a8763a"); v.cone(x + dir * .2, .7 + hop, z, .12, .14, .12, "#dfe6ff"); }
        };
        const frame = (now) => {
            if(!alive) return; if(!el.isConnected){ alive = false; return; }
            const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; const st = state(), l = st.line, t = v.time;
            if(st.t0 === undefined) st.t0 = t;
            const k = Math.min(1, (t - st.t0) / .8), hit = k >= 1;
            v.begin(); v.box(0, -.3, 0, 12, .5, 6, "#6a9a58"); v.box(0, -.04, 0, 1.6, .03, 5.6, "#c9a878");
            [-5, 5].forEach((x, i) => { v.box(x, .7, -1.6, 1.4, 1.4, 1.2, i ? "#5a4a7a" : "#d9c59a"); v.cone(x, 1.75, -1.6, 2, .8, 1.8, i ? "#3a2a5a" : "#e0605a", {ry: .78}); v.cyl(x, 2.5, -1.6, .06, .8, .06, "#eeeeee"); v.box(x + .3, 2.75, -1.6, .55, .34, .05, i ? "#b05ad6" : "#ffd23a"); });
            PBG.d3.M.tree(v, -3.2, 0, -2.4, 1); PBG.d3.M.tree(v, 3, 0, -2.5, 1.2);
            if(l){
                if(st.played !== l && hit){ st.played = l; v.burst(0, .8, 0, ["#ffe27a", "#ffffff", "#ff8a5c"], 30, 1.2); v.shake(.4); if(PBG.fx && PBG.fx.sfx) PBG.fx.sfx(l.ok ? "hi" : "off"); }
                const big = Math.max(l.n, l.en, 1), nl = Math.max(3, Math.round(24 * l.n / big)), nr = Math.max(3, Math.round(24 * l.en / big));
                const draw = (cnt, dir, col, ty, lose) => { for(let i = 0; i < cnt; i++){ const c = Math.floor(i / 6), r = i % 6, x = dir * -(4.2 - k * 3.5 + c * .55), z = (r - 2.5) * .62 + (c % 2) * .2, gone = hit && (lose ? i % 4 !== 0 : i % 5 === 0); unit(x, z, col, ty, dir, gone ? 0 : Math.abs(Math.sin(t * (hit ? 14 : 9) + i)) * (hit && !lose ? .22 : .1), gone); } };
                draw(nl, 1, COL[l.ty], l.ty, !l.ok); draw(nr, -1, "#8a4ac8", l.ety, l.ok);
                v.label(-2.6, 2, 0, "⚔ " + l.n, {size: 17, color: "#bfe0ff"}); v.label(2.6, 2, 0, "👾 " + l.en, {size: 17, color: "#e8c0ff"});
                if(hit) v.label(0, 2.7, 0, l.ok ? "✅" : "❌", {size: 26});
            }
            v.end(dt); raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
        return () => { alive = false; cancelAnimationFrame(raf); };
    }
    function show(e, res, opts){
        let i = 0, timer = 0, shown = false, stopField = () => {}; const box = [], st = {line: null};
        PBG.setCleanup(() => { clearTimeout(timer); stopField(); });
        PBG.sheet(PBG.head("⚔ " + T(["ステージ ", "Stage ", "第", "스테이지 "]) + (e.k || "") + " " + esc(e.name)) + '<div class="pbg-play"><div id="kScene"></div></div><div id="kLog" style="line-height:1.7"></div><div id="kTail"><div class="meta">…</div></div>');
        const el = (id) => document.getElementById(id);
        stopField = field(el("kScene"), () => st);
        const render = () => {
            const w = W(), log = el("kLog"), tail = el("kTail"); if(!log || !tail) return;
            log.innerHTML = box.join("");
            if(i < res.lines.length || shown) return;
            shown = true;
            tail.innerHTML = '<div class="pbg-res"><div style="font-size:2.4em">' + (res.win ? "🏆" : "🛡") + '</div><h3>' + (res.win ? T(["勝利！", "Victory!", "胜利！", "승리!"]) : T(["負けた…", "Defeat…", "败北…", "패배…"])) + '</h3><div>' + T(["やられた兵士", "Lost", "损失士兵", "잃은 병사"]) + ' ' + res.loseTotal + (res.win ? "　＋" + res.rew.sol + " ⚔　＋" + res.rew.mat + " 🧱" : "") + '</div><div class="meta">' + T(["兵士残り", "Troops left", "剩余士兵", "남은 병사"]) + ' ' + tot(w) + '</div></div>' +
                '<div class="row">' + (res.win && !opts.friend && e.k < MAXK ? '<button type="button" data-t="pbg:k_prep" data-k="' + (e.k + 1) + '">' + T(["次のステージへ ▶", "Next stage ▶", "下一关 ▶", "다음 스테이지 ▶"]) + '</button>' : "") + '<button type="button" class="button-secondary" data-t="pbg:k_castle">🏰 ' + T(["お城", "Castle", "城堡", "성"]) + '</button><button type="button" class="button-secondary" data-t="pbg:k_home">⚔ ' + T(["本拠地へ", "Home", "回本营", "본거지로"]) + '</button></div>';
            if(res.win && !opts.friend && PBG.tale && PBG.tale.milestone) PBG.tale.milestone("sengoku", e.k, tail);
        };
        const step = () => {
            if(i < res.lines.length){
                const l = res.lines[i++]; st.line = l; st.t0 = undefined;
                timer = setTimeout(() => {
                    box.push('<div class="pbg-npc" style="--h:' + (l.ok ? 130 : 0) + '"><span class="pbg-av">' + (l.ok ? "✅" : "❌") + '</span><span><b>' + T(["波", "Wave ", "第", "제"]) + (l.j + 1) + (T(["", "", "波", "파"])) + '</b><small>' + TY[l.ty].ic + l.n + ' vs ' + TY[l.ety].ic + l.en + (l.adv > 0 ? "　👍 " + T(["相性◎", "advantage", "克制", "상성 유리"]) : l.adv < 0 ? "　👎 " + T(["相性×", "disadvantage", "被克", "상성 불리"]) : "") + "　−" + l.lost + '</small></span></div>');
                    render(); timer = setTimeout(step, 700);
                }, 900);
            } else render();
        };
        step();
    }
    function go(k, friend){
        const w = W(), e = friend || enemy(k);
        if(tot(w) < 10){ PBG.toast(T(["兵士が足りない！あいさつで増やそう", "Not enough troops! Greet people to recruit.", "士兵不足！去打招呼招募吧", "병사가 부족해요! 인사로 늘려요"])); return; }
        const res = resolve(w, e, {friend: !!friend}); show(e, res, {friend: !!friend});
    }
    function castle(){
        const w = W();
        const rows = castleN.map((n, i) => { const L = w.cs[i], max = 10, c = upCost(L); return '<div class="pbg-npc" style="--h:' + (200 + i * 40) + '"><span class="pbg-av">' + ["🧱", "🏠", "🗼", "🔨"][i] + '</span><span><b>' + esc(T(n)) + ' Lv' + L + '</b><small>' + esc(T(castleD[i])) + '</small></span><button type="button" data-t="pbg:k_up" data-i="' + i + '"' + (L >= max || w.mat < c ? " disabled" : "") + '>' + (L >= max ? "MAX" : "🧱" + c) + '</button></div>'; }).join("");
        PBG.sheet(PBG.head("🏰 " + T(["お城強化", "Castle upgrades", "强化城堡", "성 강화"]), T(["材料はあいさつと勝利でもらえます。", "Materials come from greetings and wins.", "材料可通过打招呼和胜利获得。", "재료는 인사와 승리로 얻어요."])) + '<div class="meta">🧱 ' + w.mat + '</div>' + rows + '<div class="row"><button type="button" class="button-secondary" data-t="pbg:k_home">← ' + T(["戻る", "Back", "返回", "뒤로"]) + '</button></div>');
    }
    function train(){
        const w = W();
        const mv = (a, b) => '<button type="button" class="button-secondary" data-t="pbg:k_mv" data-a="' + a + '" data-b="' + b + '"' + (w.sol[a] < 100 ? " disabled" : "") + '>' + TY[a].ic + '→' + TY[b].ic + ' 100</button>';
        PBG.sheet(PBG.head("🔄 " + T(["兵種入れ替え", "Retrain troops", "转换兵种", "병종 전환"]), T(["100人ずつほかの兵種に訓練。敵にあわせて整えよう。", "Retrain 100 at a time to counter the next foe.", "每次100人转换兵种，针对敌军调整。", "100명씩 다른 병종으로 훈련해요."])) + TY.map((t, i) => '<div class="meta">' + t.ic + ' ' + esc(T(t.n)) + ' <b>' + w.sol[i] + '</b></div>').join("") + '<div class="row">' + [[0, 1], [1, 2], [2, 0], [1, 0], [2, 1], [0, 2]].map((p) => mv(p[0], p[1])).join("") + '</div><div class="row"><button type="button" class="button-secondary" data-t="pbg:k_home">← ' + T(["戻る", "Back", "返回", "뒤로"]) + '</button></div>');
    }
    function friendList(){
        const s = PBG.sv(), met = Object.keys(s.met).map(Number); const r = PBG.rngOf(PBG.dayNo() * 31 + met.length); const pick = [];
        for(let n = 0; n < Math.min(5, met.length); n++) pick.push(met[Math.floor(r() * met.length)]);
        const u = pick.filter((x, i, a) => a.indexOf(x) === i);
        PBG.sheet(PBG.head("🤝 " + T(["友だち勝負", "Friend duel", "朋友对决", "친구 대결"]), T(["あいさつした人の軍と試し合い。勝つと兵士がもらえる。", "Test your army against someone you've greeted. Win to gain troops.", "与打过招呼的人切磋。获胜可得士兵。", "인사한 사람의 군대와 겨뤄요. 이기면 병사를 얻어요."])) +
            (u.map((i) => { const p = PBG.npc(i), lv = (s.hl && s.hl[i]) || 1; return '<div class="row" style="align-items:center;justify-content:space-between">' + PBG.card(p, false) + '<button type="button" data-t="pbg:k_duel" data-i="' + i + '">⚔ ' + (p.pop * 4 + lv * 20) + '</button></div>'; }).join("") || '<div class="meta">' + T(["まずNPCにあいさつしよう。", "Greet some NPCs first.", "先去给NPC打招呼吧。", "먼저 NPC에게 인사해요."]) + '</div>') + '<div class="row"><button type="button" class="button-secondary" data-t="pbg:k_home">← ' + T(["戻る", "Back", "返回", "뒤로"]) + '</button></div>');
    }
    function duel(i){
        const p = PBG.npc(i), lv = (PBG.sv().hl && PBG.sv().hl[i]) || 1, E = p.pop * 4 + lv * 20, r = PBG.rngOf(i * 17 + PBG.dayNo());
        const waves = [.25, .3, .45].map((q) => ({ty: Math.floor(r() * 3), n: Math.round(E * q)}));
        go(0, {k: 0, name: p.name, E, waves, rew: {sol: Math.round(E * .2), mat: 1}, fr: 1});
    }
    const A = PBG.acts;
    A.k_home = () => home(); A.k_stages = () => stages(); A.k_castle = () => castle(); A.k_train = () => train(); A.k_friend = () => friendList();
    A.k_prep = (n, d) => prep(Math.max(1, Math.min(MAXK, +d.k || 1))); A.k_go = (n, d) => go(+d.k);
    A.k_asg = (n, d) => { asg[+d.j] = +d.i; prep(+d.k); };
    A.k_up = (n, d) => { const w = W(), i = +d.i, c = upCost(w.cs[i]); if(w.mat >= c && w.cs[i] < 10){ w.mat -= c; w.cs[i]++; PBG.save(); PBG.toast("🏰 " + T(castleN[i]) + " Lv" + w.cs[i]); } castle(); };
    A.k_mv = (n, d) => { const w = W(), a = +d.a, b = +d.b; if(w.sol[a] >= 100){ w.sol[a] -= 100; w.sol[b] += 100; PBG.save(); } train(); };
    A.k_duel = (n, d) => duel(+d.i);
    PBG.put({id: "sengoku", icon: "⚔️", n: ["ARE合戦 〜町を守れ〜", "ARE Clash: Defend the Town", "ARE合战 〜守护小镇〜", "ARE 합전 〜마을을 지켜라〜"], d: ["あいさつで兵士が増える合戦ゲーム（最初は1000人！）", "Grow your army by greeting people (start with 1000!)", "靠打招呼增兵的合战游戏（初始1000人）", "인사로 병사가 늘어나는 합전 게임(처음 1000명!)"], how: ["敵の波にあわせて兵士を並べ、お城を強化して全40ステージ制覇をめざそう！", "Match troops to enemy waves, upgrade your castle, and conquer all 40 stages!", "根据敌军波次布阵，强化城堡，征服全部40关！", "적의 파에 맞춰 병사를 배치하고 성을 강화해 40스테이지를 제패하세요!"], prog: (s) => "⚔ " + (s.war ? tot(s.war) : 1000) + " ／ 🏆" + ((s.war && s.war.cl) || 0), open: home});
})();
