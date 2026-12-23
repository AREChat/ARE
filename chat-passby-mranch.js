"use strict";
// ===== ARE牧場 〜まぜて うまれる〜 ／ ARE配合バトル 〜100の とうぎじょう〜 =====
// ・モンスター 1000体（20ファミリー×10だんかい×5しゅるい）。 ふたりを まぜる「はいごう」で あたらしい なかまが うまれる。
// ・とくぎ・じゅもん 1000こ。 はいごうで とくぎを うけつぐ。 あいさつで「たまご」、まいにち スカウト3かい。
// ・ARE配合バトル：3体の チームで コマンドバトル（100ステージ）。 かてば けいけんち・コイン、ときどき てきが なかまに！
// ・名前・絵は すべて ARE オリジナル（ほかの ゲームの ものは つかいません）。 虫は 出ません。
(function(){
    const PBG = window.PBG; if(!PBG || !PBG.T || !PBG.M) return;
    const T = PBG.T, esc = PBG.esc, M = PBG.M, LIM = 60;
    const FI = ["🍙", "🐟", "🌸", "🌙", "🐉", "🍄", "🪨", "🛡️", "🎮", "🤖", "⭐", "🕊️", "🐚", "🔥", "❄️", "⚡", "🦊", "🎵", "⚙️", "🧸"];
    const R = () => { const s = PBG.sv(); const r = s.mr || (s.mr = {box: [], uid: 1, seen: {}, eggs: [], gold: 50, day: -1, sc: 0, team: [], clr: 0, br: 0, init: 0}); r.box = r.box || []; r.seen = r.seen || {}; r.eggs = r.eggs || []; r.team = r.team || []; return r; };
    const find = (r, u) => r.box.find((x) => x.u === u);
    const expNeed = (lv) => 12 + lv * 8;
    const label = (x) => FI[M.mon(x.id).f] + esc(M.mon(x.id).name);
    const add = (r, id, lv, plus, sk) => { if(r.box.length >= LIM) return null; const m = {u: r.uid++, id, lv: lv || 1, exp: 0, plus: plus || 0, sk: (sk || M.natural(id)).slice(0, 4)}; r.box.push(m); r.seen[id] = 1; return m; };
    function init(){ const r = R(); if(!r.init){ r.init = 1; [M.monId(13, 0, 0), M.monId(12, 0, 0), M.monId(2, 0, 0)].forEach((id) => add(r, id, 3, 0)); r.team = r.box.slice(0, 3).map((x) => x.u); PBG.save(); } return r; }
    const eggMon = (npcId) => { const h = M.hash("egg" + npcId); return M.monId(h % 20, Math.floor(h / 32) % 3, Math.floor(h / 512) % 5); };
    PBG.onMeet = ((prev) => (i, kind, p) => { if(prev) prev(i, kind, p); if(kind === "new"){ const r = R(); if(r.eggs.length < 99) r.eggs.push(i); } })(PBG.onMeet);
    const bk = (to) => '<div class="row"><button type="button" class="button-secondary" data-t="pbg:r_' + (to || "home") + '">← ' + T(["戻る", "Back", "返回", "뒤로"]) + '</button></div>';
    const statLine = (x) => { const m = M.mon(x.id), s = M.stat(m, x.lv, x.plus); return "HP " + s.hp + " ATK " + s.atk + " DEF " + s.def + " SPD " + s.spd; };
    function home(msg){
        PBG.stop(); const r = init(), seen = Object.keys(r.seen).length, own = new Set(r.box.map((x) => x.id)).size;
        PBG.sheet(PBG.head("🧬 " + T(["ARE牧場 〜まぜて生まれる〜", "ARE Ranch: Mix & Hatch", "ARE牧场 〜配合诞生〜", "ARE 목장 〜섞어서 태어나요〜"]), T(["1000体のモンスターを集めよう。2匹をまぜると新しい仲間が生まれます。", "Collect 1000 monsters. Mix two to make a new friend.", "收集1000只怪物，将两只配合可诞生新伙伴。", "1000마리 몬스터를 모아요. 두 마리를 섞으면 새 친구가 태어나요."])) +
            '<div class="meta">📖 ' + T(["図鑑", "Dex", "图鉴", "도감"]) + ' ' + seen + ' / 1000　🏠 ' + r.box.length + ' / ' + LIM + '　🥚 ' + r.eggs.length + '　🪙 ' + r.gold + '</div>' + (msg ? '<div class="pbg-msg">' + msg + '</div>' : "") +
            '<div class="row"><button type="button" data-t="pbg:r_hatch"' + (r.eggs.length ? "" : " disabled") + '>🥚 ' + T(["たまごを孵す", "Hatch eggs", "孵蛋", "알 부화"]) + '</button><button type="button" data-t="pbg:r_scout"' + (r.day === PBG.dayNo() && r.sc >= 3 ? " disabled" : "") + '>🔍 ' + T(["スカウト（1日3回）", "Scout (3/day)", "招募（每日3次）", "스카우트(하루 3회)"]) + '</button></div>' +
            '<div class="row"><button type="button" data-t="pbg:r_breed0">🧪 ' + T(["配合", "Breed", "配合", "배합"]) + '</button><button type="button" class="button-secondary" data-t="pbg:r_box" data-p="0">🏠 ' + T(["ボックス", "Box", "牧场", "박스"]) + '</button><button type="button" class="button-secondary" data-t="pbg:r_dex" data-f="0">📖 ' + T(["図鑑", "Dex", "图鉴", "도감"]) + '</button></div>' +
            '<div class="row"><button type="button" class="button-secondary" data-t="pbg:r_bat">⚔ ' + T(["配合バトルへ", "Go to battles", "去配合对战", "배합 배틀로"]) + '</button><button type="button" class="button-secondary" data-t="pbg:npc">👥 ' + T(["あいさつでたまご", "Greet for eggs", "打招呼得蛋", "인사로 알 얻기"]) + '</button></div>' +
            '<div class="meta">' + T(["配合のヒント：同じ段階どうしをまぜると段階が一つ上がる。レベルとプラスが高いともっと！二人のファミリーで生まれるファミリーが決まる。", "Tip: mixing two of the same tier raises the tier. Higher levels and plus values help. The parents' families decide the child's family.", "提示：同阶段配合可提升一阶；等级和加成越高越好。亲代家族决定子代家族。", "팁: 같은 단계끼리 섞으면 단계가 올라요. 레벨과 플러스가 높을수록 좋아요. 부모의 패밀리가 아이의 패밀리를 정해요."]) + '</div>' + PBG.back("menu"));
    }
    function hatch(){
        const r = init(); if(!r.eggs.length) return home(); let out = [];
        while(r.eggs.length && r.box.length < LIM){ const n = r.eggs.shift(), id = eggMon(n), m = add(r, id, 1, 0); out.push(FI[M.mon(id).f] + M.mon(id).name); }
        PBG.save(); home("🥚→ " + out.join("、") + (r.eggs.length ? "　(" + T(["ボックスがいっぱい！", "Box full!", "牧场已满！", "박스가 가득 찼어요!"]) + ")" : ""));
    }
    function scout(){
        const r = init(), d = PBG.dayNo(); if(r.day !== d){ r.day = d; r.sc = 0; } if(r.sc >= 3) return home(); r.sc++;
        const rr = PBG.rngOf(Date.now() & 0xffffff), id = M.monId(Math.floor(rr() * 20), Math.floor(rr() * 3), Math.floor(rr() * 5));
        const m = add(r, id, 1 + Math.floor(rr() * 4), 0); PBG.save();
        home(m ? "🔍 " + FI[M.mon(id).f] + M.mon(id).name + T([" が仲間になった！", " joined you!", " 加入了！", " 이(가) 동료가 되었어요!"]) : T(["ボックスがいっぱいです。", "The box is full.", "牧场已满。", "박스가 가득 찼어요."]));
    }
    function box(p, pick){
        PBG.stop(); const r = init(), PER = 10, pages = Math.max(1, Math.ceil(r.box.length / PER)); p = Math.max(0, Math.min(pages - 1, p || 0));
        const list = r.box.slice(p * PER, p * PER + PER).map((x) => '<button type="button" class="pbg-card" data-t="pbg:' + (pick || "r_mon") + '" data-u="' + x.u + '"' + (pick ? ' data-s="' + pick.slice(-1) + '"' : "") + '><b>' + (r.team.indexOf(x.u) >= 0 ? "⭐" : "") + label(x) + ' Lv' + x.lv + (x.plus ? "+" + x.plus : "") + '</b><small>' + esc(T(M.TIERN[M.mon(x.id).t])) + ' ' + M.mon(x.id).rank + ' ／ ' + esc(M.famName(M.mon(x.id).f)) + '</small></button>').join("");
        PBG.sheet(PBG.head("🏠 " + T(["ボックス", "Box", "牧场", "박스"]), r.box.length + " / " + LIM) + '<div class="pbg-grid">' + (list || '<div class="meta">—</div>') + '</div><div class="row"><button type="button" class="button-secondary" data-t="pbg:r_box" data-p="' + Math.max(0, p - 1) + '">◀</button><span class="meta">' + (p + 1) + " / " + pages + '</span><button type="button" class="button-secondary" data-t="pbg:r_box" data-p="' + Math.min(pages - 1, p + 1) + '">▶</button></div>' + bk());
    }
    function detail(u){
        const r = init(), x = find(r, u); if(!x) return box(0); const m = M.mon(x.id), inT = r.team.indexOf(u) >= 0;
        PBG.sheet(PBG.head(FI[m.f] + " " + esc(m.name), esc(T(M.TIERN[m.t])) + " " + m.rank + " ／ " + esc(M.famName(m.f)) + " ／ " + esc(T(M.EL[m.el]))) + '<div class="meta">Lv ' + x.lv + (x.plus ? " ＋" + x.plus : "") + '　EXP ' + x.exp + ' / ' + expNeed(x.lv) + '</div><div class="meta">' + statLine(x) + '</div>' +
            '<div class="pbg-msg">' + x.sk.map((id) => "✦ <b>" + esc(M.skillName(id)) + "</b>　MP" + M.skill(id).mp + "　<small>" + esc(M.skillDesc(id)) + "</small>").join("<br>") + '</div>' +
            '<div class="row"><button type="button" data-t="pbg:r_team" data-u="' + u + '">' + (inT ? "⭐ " + T(["チームから外す", "Remove from team", "移出队伍", "팀에서 빼기"]) : "➕ " + T(["チームに加える（3体まで）", "Add to team (max 3)", "加入队伍（最多3只）", "팀에 넣기(최대 3마리)"])) + '</button><button type="button" class="button-secondary" data-t="pbg:r_free" data-u="' + u + '">👋 ' + T(["逃がす（コイン+" + (5 + m.t * 5) + "）", "Release (+" + (5 + m.t * 5) + " coins)", "放生（+" + (5 + m.t * 5) + "金币）", "놓아주기(+" + (5 + m.t * 5) + "코인)"]) + '</button></div>' + bk("box"));
    }
    let bA = 0;
    function breedPick(step, pageNo){
        const r = init(); PBG.stop();
        if(r.box.length < 2){ home(T(["モンスターが2体いないと配合できません。", "You need two monsters to breed.", "至少需要2只怪物才能配合。", "배합하려면 몬스터가 2마리 필요해요."])); return; }
        const PER = 10, cand = r.box.filter((x) => step === 0 || x.u !== bA), pages = Math.max(1, Math.ceil(cand.length / PER)); pageNo = Math.max(0, Math.min(pages - 1, pageNo || 0));
        const list = cand.slice(pageNo * PER, pageNo * PER + PER).map((x) => '<button type="button" class="pbg-card" data-t="pbg:r_bp" data-u="' + x.u + '" data-s="' + step + '"><b>' + label(x) + ' Lv' + x.lv + (x.plus ? "+" + x.plus : "") + '</b><small>' + esc(T(M.TIERN[M.mon(x.id).t])) + ' ／ ' + esc(M.famName(M.mon(x.id).f)) + '</small></button>').join("");
        PBG.sheet(PBG.head("🧪 " + T(["配合", "Breed", "配合", "배합"]), step === 0 ? T(["1匹目の親を選ぶ", "Choose the first parent", "选择第一只亲代", "첫 번째 부모 고르기"]) : T(["2匹目の親を選ぶ（1匹目：", "Choose the second parent (first: ", "选择第二只亲代（第一只：", "두 번째 부모 고르기(첫 번째: "]) + (step ? esc(M.mon(find(r, bA).id).name) + "）" : "")) + '<div class="pbg-grid">' + list + '</div><div class="row"><button type="button" class="button-secondary" data-t="pbg:r_bpg" data-s="' + step + '" data-p="' + Math.max(0, pageNo - 1) + '">◀</button><span class="meta">' + (pageNo + 1) + " / " + pages + '</span><button type="button" class="button-secondary" data-t="pbg:r_bpg" data-s="' + step + '" data-p="' + Math.min(pages - 1, pageNo + 1) + '">▶</button></div>' + bk());
    }
    function breedConfirm(ub){
        const r = init(), a = find(r, bA), b = find(r, ub); if(!a || !b) return home();
        const c = M.breed(a, b), cm = M.mon(c.id), known = !!r.seen[c.id];
        PBG.sheet(PBG.head("🧪 " + T(["配合の確認", "Confirm breeding", "确认配合", "배합 확인"])) + '<div class="pbg-npc" style="--h:200"><span class="pbg-av">' + FI[M.mon(a.id).f] + '</span><span><b>' + esc(M.mon(a.id).name) + ' Lv' + a.lv + '</b><small>' + esc(M.famName(M.mon(a.id).f)) + '</small></span></div><div class="pbg-npc" style="--h:320"><span class="pbg-av">' + FI[M.mon(b.id).f] + '</span><span><b>' + esc(M.mon(b.id).name) + ' Lv' + b.lv + '</b><small>' + esc(M.famName(M.mon(b.id).f)) + '</small></span></div>' +
            '<div class="pbg-msg">' + T(["生まれるモンスター：", "Result: ", "诞生的怪物：", "태어날 몬스터: "]) + (known ? FI[cm.f] + "<b>" + esc(cm.name) + "</b>（" + esc(T(M.TIERN[cm.t])) + "）" : "<b>？？？</b>　" + esc(M.famName(cm.f)) + "…" ) + '<br><small>' + T(["二人はいなくなります。図鑑に載ると先にわかります。", "The parents are used up. Seen monsters are revealed in advance.", "亲代会消失。已在图鉴中的怪物可提前得知。", "부모는 사라져요. 도감에 있는 몬스터는 미리 알 수 있어요."]) + '</small></div>' +
            '<div class="row"><button type="button" data-t="pbg:r_bgo" data-u="' + ub + '">🧪 ' + T(["配合する！", "Breed!", "配合！", "배합!"]) + '</button><button type="button" class="button-secondary" data-t="pbg:r_breed0">← ' + T(["選び直す", "Choose again", "重新选择", "다시 고르기"]) + '</button></div>');
    }
    function breedGo(ub){
        const r = init(), a = find(r, bA), b = find(r, ub); if(!a || !b) return home();
        const c = M.breed(a, b); r.box = r.box.filter((x) => x.u !== a.u && x.u !== b.u); r.team = r.team.filter((u) => u !== a.u && u !== b.u);
        const m = add(r, c.id, 1, c.plus, c.sk); r.br++; if(!r.team.length || r.team.length < 3 && m) r.team.push(m.u); PBG.save();
        const cm = M.mon(c.id);
        PBG.sheet(PBG.head("✨ " + T(["配合成功！", "Breeding success!", "配合成功！", "배합 성공!"])) + '<div class="pbg-res"><div style="font-size:3.2em">' + FI[cm.f] + '</div><h3>' + esc(cm.name) + '</h3><div class="meta">' + esc(T(M.TIERN[cm.t])) + " " + cm.rank + " ／ " + esc(M.famName(cm.f)) + " ／ ＋" + c.plus + '</div><div class="pbg-msg">' + c.sk.map((id) => "✦ " + esc(M.skillName(id))).join("<br>") + '</div></div><div class="row"><button type="button" data-t="pbg:r_breed0">🧪 ' + T(["もう一度", "Again", "再来一次", "再来一次"]).replace("再来一次", T(["もう一度", "Again", "再来一次", "다시"])) + '</button><button type="button" class="button-secondary" data-t="pbg:r_home">← ' + T(["戻る", "Back", "返回", "뒤로"]) + '</button></div>');
    }
    function dex(f){
        const r = init(); f = Math.max(0, Math.min(19, f || 0));
        let cells = ""; for(let i = 0; i < 50; i++){ const id = f * 50 + i, seen = !!r.seen[id], own = r.box.some((x) => x.id === id); cells += '<div style="font-size:.72em;padding:3px 4px;border-radius:6px;background:' + (own ? "rgba(88,214,141,.25)" : seen ? "rgba(120,160,255,.18)" : "rgba(255,255,255,.06)") + ';overflow:hidden;white-space:nowrap;text-overflow:ellipsis">' + (seen ? esc(M.mon(id).name) : "？？？") + '</div>'; }
        PBG.sheet(PBG.head("📖 " + T(["図鑑", "Dex", "图鉴", "도감"]) + "　" + FI[f] + esc(M.famName(f)), Object.keys(r.seen).length + " / 1000") + '<div class="row" style="flex-wrap:wrap">' + FI.map((e, k) => '<button type="button" class="' + (k === f ? "" : "button-secondary") + '" style="padding:4px 8px" data-t="pbg:r_dex" data-f="' + k + '">' + e + '</button>').join("") + '</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(105px,1fr));gap:4px;margin:8px 0">' + cells + '</div>' + bk());
    }
    // ====================== ARE配合バトル ======================
    const ELB = (e) => (e + 3) % 10;     // ぞくせい e は ELB(e) に つよい
    const eadv = (e, d) => d === ELB(e) ? 1.4 : (e === ELB(d) ? .75 : 1);
    const mk = (src, ally, name) => { const m = M.mon(src.id), st = M.stat(m, src.lv, src.plus); return {m, name: FI[m.f] + m.name, ally, lv: src.lv, hp: st.hp, max: st.hp, atk: st.atk, def: st.def, spd: st.spd, mp: 20 + m.t * 6 + Math.round(src.lv * .8), mpm: 20 + m.t * 6 + Math.round(src.lv * .8), sk: src.sk || M.natural(src.id), u: src.u, buf: {a: 0, d: 0, dd: 0, sl: 0}, plus: src.plus || 0}; };
    const MAXB = 100;
    const stageFoes = (n) => { const r = PBG.rngOf(n * 733 + 5), cnt = Math.min(3, 1 + Math.floor(n / 12) + (r() < .4 ? 1 : 0)), tier = Math.min(9, Math.floor(n / 9.5)), out = []; for(let i = 0; i < cnt; i++){ const id = M.monId(Math.floor(r() * 20), Math.max(0, tier - (r() < .35 ? 1 : 0)), Math.floor(r() * 5)); out.push(mk({id, lv: Math.min(99, Math.round(2 + n * .97 + (n % 5 === 0 ? 4 : 0))), plus: Math.floor(n / 4.5)}, false)); } return out; };
    let B = null;
    // 3Dの 闘技場
    function arena(el, b){
        if(!el || !PBG.d3) return () => {};
        let v; try{ v = PBG.d3.view(el, {w: 360, h: 190, sky: ["#20164a", "#8a5a8a"], eye: [0, 5.4, 9.4], at: [0, .5, 0], fov: 34}); }catch(_e){ return () => {}; }
        let raf = 0, last = 0, alive = true;
        const frame = (now) => {
            if(!alive) return; if(!el.isConnected){ alive = false; return; }
            const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; const t = v.time;
            v.begin(); v.cyl(0, -.3, 0, 12, .5, 7, "#8a7a68"); v.cyl(0, -.03, 0, 9.6, .03, 5.4, "#c9b394");
            for(let i = 0; i < 9; i++){ const x = -5.2 + i * 1.3; v.box(x, .55, -3.3, .3, 1.1, .3, "#d9c59a"); v.ball(x, 1.25, -3.3, .3, .3 + Math.sin(t * 6 + i) * .05, .3, i % 2 ? "#ffb03a" : "#ff7a5a", {e: 1}); }
            const side = (arr, dir) => arr.forEach((m, k) => { const z = (k - (arr.length - 1) / 2) * 1.5, x = dir * (2.4 + (k % 2) * .5); PBG.d3.M.monster(v, x, 0, z, {s: 1.05, f: m.m.f, face: -dir, down: m.hp <= 0}); if(m.hp > 0){ const w = Math.max(.02, m.hp / m.max); v.box(x - .5 + w * .5, 1.75, z, w, .1, .1, m.ally ? "#58d68d" : "#ec7063", {e: .8}); } });
            side(b.P, -1); side(b.E, 1); v.label(0, 1.9, 0, "VS", {size: 18, color: "#ffe27a"});
            v.end(dt); raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
        return () => { alive = false; cancelAnimationFrame(raf); };
    }
    function bat(){
        PBG.stop(); const r = init(), st = r.clr + 1;
        PBG.sheet(PBG.head("⚔ " + T(["ARE配合バトル 〜100の闘技場〜", "ARE Breed Battle: 100 Arenas", "ARE配合对战 〜100座斗技场〜", "ARE 배합 배틀 〜100개의 경기장〜"]), T(["3体のチームでコマンドバトル。勝つと時々敵が仲間に！", "Command battles with a team of 3. Foes may join you after a win!", "3只队伍的指令战斗，获胜后敌人有时会加入！", "3마리 팀으로 커맨드 배틀. 이기면 적이 동료가 되기도 해요!"])) +
            '<div class="meta">🏟 ' + T(["クリア", "Cleared", "已通关", "클리어"]) + ' ' + r.clr + ' / ' + MAXB + '　🪙 ' + r.gold + '</div>' + (r.team.length ? '<div class="pbg-grid">' + r.team.map((u) => { const x = find(r, u); return x ? '<div class="pbg-card"><b>' + label(x) + ' Lv' + x.lv + '</b><small>' + statLine(x) + '</small></div>' : ""; }).join("") + '</div>' : '<div class="meta">' + T(["ボックスでチームを決めよう（⭐）", "Pick your team in the Box (⭐)", "请先在牧场里选择队伍（⭐）", "박스에서 팀을 정해요(⭐)"]) + '</div>') +
            '<div class="row"><button type="button" data-t="pbg:r_fight" data-n="' + Math.min(MAXB, st) + '"' + (r.team.length ? "" : " disabled") + '>⚔ ' + T(["ステージ ", "Stage ", "第", "스테이지 "]) + Math.min(MAXB, st) + ' ' + T(["に挑戦", "Challenge", "挑战", "도전"]) + '</button></div><div class="row"><button type="button" class="button-secondary" data-t="pbg:r_box" data-p="0">🏠 ' + T(["チームを変える", "Edit team", "更换队伍", "팀 바꾸기"]) + '</button><button type="button" class="button-secondary" data-t="pbg:r_stg">🗺 ' + T(["ステージ選び", "Choose stage", "选关", "스테이지 선택"]) + '</button><button type="button" class="button-secondary" data-t="pbg:r_home">🧬 ' + T(["牧場へ", "Ranch", "牧场", "목장"]) + '</button></div>' + PBG.back("menu"));
    }
    function stagePick(){
        const r = init(), from = Math.min(MAXB - 9, Math.floor(r.clr / 10) * 10 + 1), a = []; for(let k = from; k < from + 10 && k <= MAXB; k++) a.push('<button type="button" data-t="pbg:r_fight" data-n="' + k + '"' + (k > r.clr + 1 || !r.team.length ? " disabled" : "") + '>' + (k <= r.clr ? "⭐" : "") + k + '</button>');
        PBG.sheet(PBG.head("🗺 " + T(["ステージ選び", "Choose stage", "选关", "스테이지 선택"])) + '<div class="pbg-st">' + a.join("") + '</div>' + bk("bat"));
    }
    function start(n){
        const r = init(); const mine = r.team.map((u) => find(r, u)).filter(Boolean).map((x) => mk(x, true)); if(!mine.length) return bat();
        B = {n, P: mine, E: stageFoes(n), turn: 1, cmd: [], i: 0, log: [], rng: PBG.rngOf(Date.now() & 0xffffff), over: 0}; cmdScreen();
    }
    const bars = (arr) => '<div class="pbg-hud" style="gap:4px;flex-wrap:wrap;margin:3px 0">' + arr.map((x) => '<div style="min-width:90px;flex:1;opacity:' + (x.hp > 0 ? 1 : .35) + '"><div style="font-size:.78em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(x.name) + ' Lv' + x.lv + (x.buf.sl > 0 ? "💤" : "") + '</div><div style="height:7px;border-radius:4px;background:rgba(255,255,255,.14);overflow:hidden"><div style="height:100%;width:' + Math.max(0, x.hp / x.max * 100) + '%;background:' + (x.ally ? "#58d68d" : "#ec7063") + '"></div></div>' + (x.ally ? '<div style="font-size:.7em;opacity:.8">' + x.hp + '/' + x.max + ' MP' + x.mp + '</div>' : "") + '</div>').join("") + '</div>';
    function cmdScreen(){
        PBG.stop(); const b = B, alive = b.P.filter((x) => x.hp > 0); while(b.i < b.P.length && b.P[b.i].hp <= 0) b.i++;
        if(b.i >= b.P.length) return round();
        const a = b.P[b.i], foes = b.E.filter((x) => x.hp > 0);
        const skb = a.sk.map((id, k) => { const s = M.skill(id); return '<button type="button" class="button-secondary" data-t="pbg:r_cmd" data-c="s' + k + '"' + (a.mp < s.mp ? " disabled" : "") + '>✦' + esc(M.skillName(id)) + '<br><small>MP' + s.mp + '</small></button>'; }).join("");
        PBG.sheet(PBG.head("⚔ " + T(["ステージ ", "Stage ", "第", "스테이지 "]) + b.n + "　" + T(["ターン", "Turn ", "回合", "턴 "]) + b.turn) + '<div class="pbg-play"><div id="mbScene"></div></div>' + bars(b.E) + bars(b.P) + '<div class="pbg-msg"><b>' + esc(a.name) + '</b> ' + T(["どうする？", "What will it do?", "怎么办？", "어떻게 할까?"]) + '</div><div class="row"><button type="button" data-t="pbg:r_cmd" data-c="a">⚔ ' + T(["戦う", "Attack", "攻击", "공격"]) + '</button><button type="button" class="button-secondary" data-t="pbg:r_cmd" data-c="g">🛡 ' + T(["防御", "Guard", "防御", "방어"]) + '</button></div><div class="row" style="flex-wrap:wrap">' + skb + '</div><div class="row"><button type="button" class="button-secondary" data-t="pbg:r_bat">' + T(["逃げる", "Flee", "逃跑", "도망"]) + '</button></div>');
        PBG.setCleanup(arena(document.getElementById("mbScene"), b));
    }
    function pickTarget(foes){ return foes[Math.floor(B.rng() * foes.length)]; }
    function act(a, c, ev){
        const b = B, mine = a.ally ? b.P : b.E, theirs = a.ally ? b.E : b.P, foes = theirs.filter((x) => x.hp > 0), friends = mine.filter((x) => x.hp > 0); if(!foes.length) return;
        if(a.buf.sl > 0){ a.buf.sl--; ev.push(a.name + " 💤"); return; }
        const atk = a.atk * (a.buf.a > 0 ? 1.4 : 1), dmg = (t, pw, el) => Math.max(1, Math.round((atk * pw / 30 * (.9 + b.rng() * .2) - t.def * (t.buf.d > 0 ? 1.4 : 1) * (t.buf.dd > 0 ? .7 : 1) * .4) * eadv(el, t.m.el) * (t.guard ? .5 : 1) * (b.rng() < .06 ? 1.6 : 1)));
        if(c === "g"){ a.guard = 1; ev.push(a.name + " 🛡"); return; }
        if(c === "a"){ const t = pickTarget(foes), d = dmg(t, 30, a.m.el); t.hp = Math.max(0, t.hp - d); ev.push(a.name + " → " + t.name + " −" + d + (t.hp <= 0 ? " ✖" : "")); return; }
        const sid = a.sk[+c.slice(1)], s = M.skill(sid), nm = M.skillName(sid); a.mp -= s.mp; const k = s.k;
        if(k === 0 || k === 8 || k === 3){ const t = pickTarget(foes), d = dmg(t, s.pow * (k === 8 ? .8 : 1), s.e * 1 === s.e ? s.e : a.m.el); t.hp = Math.max(0, t.hp - d); if(k === 8) t.buf.dd = 3; if(k === 3) a.hp = Math.min(a.max, a.hp + Math.round(d / 2)); ev.push(a.name + "：" + nm + " → " + t.name + " −" + d + (t.hp <= 0 ? " ✖" : "")); }
        else if(k === 1){ const o = []; foes.forEach((t) => { const d = Math.round(dmg(t, s.pow * .7, s.e)); t.hp = Math.max(0, t.hp - d); o.push(t.name + " −" + d + (t.hp <= 0 ? "✖" : "")); }); ev.push(a.name + "：" + nm + " → " + o.join(" ")); }
        else if(k === 2){ const t = pickTarget(foes); let tot = 0; for(let i = 0; i < 3; i++){ const tt = t.hp > 0 ? t : pickTarget(foes.filter((x) => x.hp > 0).length ? foes.filter((x) => x.hp > 0) : foes); const d = Math.round(dmg(tt, s.pow * .5, s.e)); tt.hp = Math.max(0, tt.hp - d); tot += d; } ev.push(a.name + "：" + nm + " → " + t.name + " −" + tot + " ×3"); }
        else if(k === 4){ const t = friends.sort((x, y) => x.hp / x.max - y.hp / y.max)[0], h = Math.round(s.pow * (1 + a.lv * .06)); t.hp = Math.min(t.max, t.hp + h); ev.push(a.name + "：" + nm + " → " + t.name + " +" + h); }
        else if(k === 5){ const h = Math.round(s.pow * .6 * (1 + a.lv * .06)); friends.forEach((t) => t.hp = Math.min(t.max, t.hp + h)); ev.push(a.name + "：" + nm + " → ALL +" + h); }
        else if(k === 6){ friends.forEach((t) => t.buf.a = 3); ev.push(a.name + "：" + nm + " ⬆ATK"); }
        else if(k === 7){ friends.forEach((t) => t.buf.d = 3); ev.push(a.name + "：" + nm + " ⬆DEF"); }
        else if(k === 9){ const t = pickTarget(foes); if(b.rng() < .4 + s.t * .04){ t.buf.sl = 2; ev.push(a.name + "：" + nm + " → " + t.name + " 💤"); } else ev.push(a.name + "：" + nm + " … " + T(["効かなかった", "no effect", "没有效果", "효과가 없었다"])); }
    }
    function round(){
        const b = B, ev = [], all = [...b.P, ...b.E].filter((x) => x.hp > 0);
        all.forEach((x) => { if(x.ally) return; const ok = x.sk.map((id, k) => ({k, s: M.skill(id)})).filter((o) => o.s.mp <= x.mp && o.s.k !== 4 && o.s.k !== 5 && o.s.k !== 6 && o.s.k !== 7); x.cmd = (ok.length && b.rng() < .5) ? "s" + ok[Math.floor(b.rng() * ok.length)].k : "a"; });
        all.sort((p, q) => q.spd * (.9 + b.rng() * .2) - p.spd * (.9 + b.rng() * .2));
        all.forEach((x) => { if(x.hp <= 0) return; if(!b.P.some((y) => y.hp > 0) || !b.E.some((y) => y.hp > 0)) return; act(x, x.cmd || "a", ev); });
        b.P.concat(b.E).forEach((x) => { x.guard = 0; x.cmd = null; if(x.hp > 0){ x.mp = Math.min(x.mpm, x.mp + 2); ["a", "d", "dd"].forEach((k) => { if(x.buf[k] > 0) x.buf[k]--; }); } });
        b.log = ev; b.turn++; b.i = 0;
        const win = !b.E.some((x) => x.hp > 0), lose = !b.P.some((x) => x.hp > 0);
        PBG.stop(); PBG.sheet(PBG.head("⚔ " + T(["ステージ ", "Stage ", "第", "스테이지 "]) + b.n) + '<div class="pbg-play"><div id="mbScene"></div></div>' + bars(b.E) + bars(b.P) + '<div class="pbg-msg" style="max-height:12em;overflow:auto">' + ev.map(esc).join("<br>") + '</div><div class="row"><button type="button" data-t="pbg:r_after" data-w="' + (win ? 1 : lose ? 2 : 0) + '">' + (win || lose ? T(["結果へ ▶", "Result ▶", "查看结果 ▶", "결과 ▶"]) : T(["次のターン ▶", "Next turn ▶", "下一回合 ▶", "다음 턴 ▶"])) + '</button></div>');
        PBG.setCleanup(arena(document.getElementById("mbScene"), b));
    }
    function after(w){
        const b = B, r = init(); if(w === 0){ b.cmd = []; b.i = 0; return cmdScreen(); }
        if(w === 2){ PBG.sheet(PBG.head("💦 " + T(["全滅…", "Wiped out…", "全灭……", "전멸…"])) + '<div class="pbg-res"><div class="meta">' + T(["配合で強いモンスターを生み出してまた挑戦！", "Breed stronger monsters and try again!", "配合出更强的怪物再来挑战！", "배합으로 더 강한 몬스터를 만들어 다시 도전!"]) + '</div></div><div class="row"><button type="button" data-t="pbg:r_fight" data-n="' + b.n + '">' + T(["もう一度", "Retry", "再来一次", "다시"]) + '</button><button type="button" class="button-secondary" data-t="pbg:r_bat">← ' + T(["戻る", "Back", "返回", "뒤로"]) + '</button></div>'); return; }
        PBG.stop(); const first = b.n > r.clr; if(first) r.clr = b.n;
        const coin = 8 + b.n * 4, exp = 14 + b.n * 7; r.gold += coin; let lv = 0; const msg = [];
        b.P.forEach((p) => { const x = find(r, p.u); if(!x) return; x.exp += exp; while(x.exp >= expNeed(x.lv) && x.lv < 99){ x.exp -= expNeed(x.lv); x.lv++; lv++; if(x.lv % 5 === 0) x.plus = Math.min(99, (x.plus || 0) + 1); } });
        const f = b.E[Math.floor(b.rng() * b.E.length)]; let join = "";
        if(b.rng() < .28 + (b.E.length === 1 ? .12 : 0) && r.box.length < LIM){ const mm = add(r, f.m.id, Math.max(1, Math.round(f.lv * .6)), 0); if(mm) join = "🎉 " + f.name + T([" が仲間になりたそうにしている！仲間になった！", " wants to join! It joined you!", " 想加入你！成为了伙伴！", " 이(가) 동료가 되고 싶어 해요! 동료가 됐어요!"]); }
        if(first){ const s = PBG.sv(); s.pieces = (s.pieces || 0) + 2; }
        PBG.save();
        PBG.sheet(PBG.head("🎉 " + T(["勝利！", "Victory!", "胜利！", "승리!"])) + '<div class="pbg-res"><div style="font-size:3em">🏆</div><div>🪙+' + coin + '　⭐EXP+' + exp + (lv ? "　🆙×" + lv : "") + (first ? "　🧩+2" : "") + '</div>' + (join ? '<div class="pbg-msg">' + esc(join) + '</div>' : "") + '</div><div id="mbTail"></div><div class="row">' + (b.n < MAXB ? '<button type="button" data-t="pbg:r_fight" data-n="' + (b.n + 1) + '">' + T(["次のステージ ▶", "Next stage ▶", "下一关 ▶", "다음 스테이지 ▶"]) + '</button>' : "") + '<button type="button" class="button-secondary" data-t="pbg:r_breed0">🧪 ' + T(["配合", "Breed", "配合", "배합"]) + '</button><button type="button" class="button-secondary" data-t="pbg:r_bat">← ' + T(["戻る", "Back", "返回", "뒤로"]) + '</button></div>');
        if(first && PBG.tale && PBG.tale.milestone) PBG.tale.milestone("mbattle", b.n, document.getElementById("mbTail"));
    }
    const A = PBG.acts;
    A.r_home = () => home(); A.r_hatch = () => hatch(); A.r_scout = () => scout(); A.r_box = (n, d) => box(+d.p || 0);
    A.r_mon = (n, d) => detail(+d.u); A.r_dex = (n, d) => dex(+d.f || 0);
    A.r_team = (n, d) => { const r = init(), u = +d.u, at = r.team.indexOf(u); if(at >= 0) r.team.splice(at, 1); else if(r.team.length < 3) r.team.push(u); else PBG.toast(T(["3体まで", "Up to 3", "最多3只", "최대 3마리"])); PBG.save(); detail(u); };
    A.r_free = (n, d) => { const r = init(), x = find(r, +d.u); if(x){ if(r.box.length <= 1){ PBG.toast("…"); return; } r.gold += 5 + M.mon(x.id).t * 5; r.box = r.box.filter((y) => y.u !== x.u); r.team = r.team.filter((u) => u !== x.u); PBG.save(); } box(0); };
    A.r_breed0 = () => breedPick(0, 0); A.r_bpg = (n, d) => breedPick(+d.s, +d.p);
    A.r_bp = (n, d) => { if(+d.s === 0){ bA = +d.u; breedPick(1, 0); } else breedConfirm(+d.u); };
    A.r_bgo = (n, d) => breedGo(+d.u);
    A.r_bat = () => bat(); A.r_stg = () => stagePick(); A.r_fight = (n, d) => start(Math.max(1, Math.min(MAXB, +d.n || 1)));
    A.r_cmd = (n, d) => { const b = B; if(!b) return bat(); const a = b.P[b.i]; if(a){ a.cmd = d.c; } b.i++; cmdScreen(); };
    A.r_after = (n, d) => after(+d.w);
    PBG.put({id: "ranch", icon: "🧬", n: ["ARE牧場 〜まぜて生まれる〜", "ARE Ranch: Mix & Hatch", "ARE牧场 〜配合诞生〜", "ARE 목장 〜섞어서 태어나요〜"], d: ["1000体のモンスターを集めて2匹をまぜる配合ゲーム", "Collect 1000 monsters and breed two into a new friend", "收集1000只怪物，通过配合诞生新伙伴", "1000마리 몬스터를 모아 두 마리를 섞는 배합 게임"], how: ["あいさつでたまご、毎日スカウト。2匹をまぜて強い仲間を生み出し、図鑑1000を目指そう。", "Eggs from greetings, daily scouting. Mix two monsters into stronger ones and fill the 1000-entry dex.", "靠打招呼得蛋、每日招募；配合更强的伙伴，目标图鉴1000！", "인사로 알, 매일 스카우트. 두 마리를 섞어 강한 동료를 만들고 도감 1000을 노려요."], prog: (s) => "📖 " + Object.keys((s.mr && s.mr.seen) || {}).length + " / 1000", open: home});
    PBG.put({id: "mbattle", icon: "🏟", n: ["ARE配合バトル 〜100の闘技場〜", "ARE Breed Battle: 100 Arenas", "ARE配合对战 〜100座斗技场〜", "ARE 배합 배틀 〜100개의 경기장〜"], d: ["育てたモンスター3体でコマンドバトル！", "Command battles with your team of 3!", "用培养的3只怪物进行指令战斗！", "키운 몬스터 3마리로 커맨드 배틀!"], how: ["特技・呪文1000個の中からチームの技で戦おう。勝つと経験値・コイン。時々敵が仲間に！", "Fight with your team's skills (1000 exist!). Win for EXP and coins; foes may join you.", "用队伍的技能战斗（共1000种）。获胜得经验和金币，敌人有时会加入。", "팀의 기술로 싸워요(1000종). 이기면 경험치·코인, 적이 동료가 되기도!"], prog: (s) => "🏟 " + ((s.mr && s.mr.clr) || 0) + " / 100", open: bat});
})();
