"use strict";
// ===== すれ違いタウン：NPC 1万人 ＆ ミニゲーム21本（2026-12-06）=====
// ・NPC（ゲームの中の住人）は 全部で 10000人。 1日100人ずつ 町に あらわれる（2026-12-06 から。100日で 全員）。 すれ違わなくても あいさつして あそべます。
// ・ミニゲーム21本。 6本（合戦・伝説・パズル・迷宮・牧場・配合バトル）は 育てて すすむ ゲーム（chat-passby-kassen/legend/piece/maze/mranch.js）、のこりは 20ステージ制。 すすみぐあい・ベストは この端末にだけ ほぞん（サーバーは つかいません）。
// ・名前・絵・せりふは ぜんぶ このアプリの オリジナル。 虫は 出ません。 日本語／English／中文／한국어。
// ・ゲームの本体は chat-passby-g1〜g4.js（window.PBG.games に ならべる）。 ここは 土台（NPC・メニュー・ステージえらび・けっか表示）。
(function(){
    const PBG = window.PBG = window.PBG || {games: []};
    const LS = "are_pbg_v1";
    const lang = () => { let l = "ja"; try{ l = localStorage.getItem("are_lang") || "ja"; }catch(_e){} return ["ja", "en", "zh", "ko"].indexOf(l) >= 0 ? l : "ja"; };
    const LI = () => ["ja", "en", "zh", "ko"].indexOf(lang());
    // T(["日本語","English","中文","한국어"]) → いまの 言語の 文字（なければ 日本語）
    const T = (a) => (typeof a === "string") ? a : (a[LI()] || (LI() > 0 && a[1]) || a[0]);
    PBG.T = T;
    const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({"<": "&lt;", ">": "&gt;", "&": "&amp;", "\"": "&quot;"}[c]));
    PBG.esc = esc;
    const DEF = () => ({met: {}, clear: {}, best: {}, party: [], pieces: 0});
    const load = () => { try{ const j = JSON.parse(localStorage.getItem(LS) || "null"); if(j && j.met) return j; }catch(_e){} return DEF(); };
    let SV = null; const sv = () => SV || (SV = load());
    const save = () => { try{ localStorage.setItem(LS, JSON.stringify(sv())); }catch(_e){} };
    PBG.sv = sv; PBG.save = save;
    const rngOf = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    PBG.rngOf = rngOf;

    // ---------- NPC 10000人（番号から いつも おなじ 人が できる）----------
    const NPC_N = 10000, DAY0 = Date.UTC(2026, 11, 5, 15, 0, 0);   // 2026-12-06 0:00（日本時間）
    const SYL = ["ア", "イ", "ウ", "エ", "オ", "カ", "キ", "ク", "ケ", "コ", "サ", "シ", "ス", "セ", "ソ", "タ", "チ", "ツ", "テ", "ト", "ナ", "ニ", "ネ", "ノ", "ハ", "ヒ", "フ", "ヘ", "ホ", "マ", "ミ", "ム", "メ", "モ", "ヤ", "ユ", "ヨ", "ラ", "リ", "ル", "レ", "ロ", "ワ", "ダ", "ジ", "ブ", "ベ", "ボ", "ガ", "ゴ", "ザ", "ゾ", "パ", "ピ", "ポ", "ン", "ー"];
    const EMO = ["🧑", "👩", "👨", "🧓", "👴", "👵", "🧑‍🍳", "🧑‍🎤", "🧑‍🚀", "🧑‍🌾", "🧑‍🏫", "🧑‍🎨", "🧙", "🧚", "🦸", "🥷", "🤴", "👸", "🧑‍✈️", "🧑‍🔧", "🧑‍🔬", "🧑‍🎓", "🤖", "👻", "🐱", "🐶", "🐰", "🐻", "🦊", "🐼", "🐧", "🐯"];
    const JOB = [["旅人", "Traveler", "旅人", "여행자"], ["パン屋さん", "Baker", "面包师", "제빵사"], ["先生", "Teacher", "老师", "선생님"], ["冒険家", "Adventurer", "冒险家", "모험가"], ["鍛冶屋", "Blacksmith", "铁匠", "대장장이"], ["絵描き", "Painter", "画家", "화가"], ["釣り人", "Angler", "钓鱼人", "낚시꾼"], ["畑の人", "Farmer", "农夫", "농부"], ["歌うたい", "Singer", "歌手", "가수"], ["博士", "Professor", "博士", "박사"], ["警察官", "Officer", "警察", "경찰"], ["郵便屋さん", "Mail carrier", "邮递员", "집배원"], ["記者", "Reporter", "记者", "기자"], ["コックさん", "Cook", "厨师", "요리사"], ["魔法使い", "Magician", "魔法师", "마법사"], ["看板むすめ", "Shop star", "招牌娘", "간판 소녀"]];
    const TW1 = ["光", "月", "山", "海", "花", "風", "星", "雲", "森", "川", "空", "雪", "朝日", "夕日", "虹", "泉"], TW2 = ["が丘", "の町", "ムラ", "台", "浜", "坂", "ヶ原", "島", "の里", "港"];
    const GRT = [
        ["こんにちは！ぼくは{n}。{g}が好きなんだ。", "Hi! I'm {n}. I love {g}.", "你好！我是{n}，最喜欢{g}。", "안녕! 나는 {n}. {g}을(를) 좋아해."],
        ["{h}から来たよ。{n}です。よろしくね！", "I'm {n} from {h}. Nice to meet you!", "我是来自{h}的{n}，请多关照！", "{h}에서 온 {n}이야. 잘 부탁해!"],
        ["やあ、{n}だよ。いっしょに{g}、遊ばない？", "Hey, {n} here. Want to play {g} together?", "嗨，我是{n}。要不要一起玩{g}？", "안녕, {n}야. 같이 {g} 할래?"],
        ["{n}といいます。今日もいい天気ですね。", "My name is {n}. Nice weather today.", "我叫{n}。今天天气真好。", "저는 {n}예요. 오늘 날씨 좋네요."],
        ["{n}、参上！{g}なら負けないよ！", "{n} has arrived! I won't lose at {g}!", "{n}登场！玩{g}我可不会输！", "{n} 등장! {g}라면 지지 않아!"],
        ["はじめまして、{n}です。{h}で{j}をしています。", "Nice to meet you, I'm {n}, a {j} from {h}.", "初次见面，我是{n}，在{h}当{j}。", "처음 뵙겠습니다, {h}에서 {j}로 일하는 {n}입니다."]
    ];
    const npcCache = {};
    function npc(i){
        if(npcCache[i]) return npcCache[i];
        const r = rngOf(i * 7919 + 17), n = 3 + (r() < .55 ? 1 : 0); let name = "";
        for(let k = 0; k < n; k++){ let s = SYL[Math.floor(r() * (SYL.length - 2))]; if(k === 0 && (s === "ン" || s === "ー")) s = "ア"; name += s; }
        if(r() < .2) name += "ン";
        const emo = EMO[Math.floor(r() * EMO.length)], job = JOB[Math.floor(r() * JOB.length)], hue = Math.floor(r() * 360), home = TW1[Math.floor(r() * TW1.length)] + TW2[Math.floor(r() * TW2.length)], gi = Math.floor(r() * 20), gt = Math.floor(r() * GRT.length);
        const pop = 20 + Math.floor(r() * r() * 480), ty = Math.floor(r() * 3), cl = Math.floor(r() * 5);   // pop＝ふるさとの 人口（合戦で もらえる へいし）／ty＝へいしゅ／cl＝ヒーローの しょくぎょう
        return npcCache[i] = {id: i, name, emo, job, hue, home, gi, gt, pow: 1 + Math.floor(r() * 5), pop, ty, cl};
    }
    PBG.npc = npc; PBG.NPC_N = NPC_N;
    const jstDays = () => Math.max(0, Math.floor((Date.now() - DAY0) / 86400000));
    const todayFirst = () => Math.min(NPC_N - 100, jstDays() * 100);          // きょう あらわれる 100人の はじめの 番号
    const availN = () => Math.min(NPC_N, (jstDays() + 1) * 100);               // これまでに あらわれた 人数
    PBG.availN = availN;
    const gname = (gi) => { const g = PBG.games[gi]; return g ? T(g.n) : ""; };
    const greet = (p) => T(GRT[p.gt]).replace("{n}", p.name).replace("{g}", gname(p.gi)).replace("{h}", p.home).replace("{j}", T(p.job));
    const metN = () => Object.keys(sv().met).length;
    // あいさつ：はじめて＝"new"（ピース・へいし・ざいりょう・たまごが もらえる）／ 2回目からは 1日1回 "again"（ヒーローの レベルが 上がる）／ おなじ日は false
    const dayNo = () => Math.floor((Date.now() - DAY0) / 86400000);
    function meet(i){
        const s = sv(); const today = dayNo(); s.hl = s.hl || {}; s.again = s.again || {};
        let kind = false;
        if(!s.met[i]){ s.met[i] = Date.now(); s.pieces = (s.pieces || 0) + 1; s.hl[i] = 1; s.again[i] = today; kind = "new"; }
        else if(s.again[i] !== today){ s.again[i] = today; s.hl[i] = Math.min(99, (s.hl[i] || 1) + 1); kind = "again"; }
        if(kind && PBG.onMeet){ try{ PBG.onMeet(i, kind, npc(i)); }catch(_e){} }
        if(kind) save(); return kind;
    }
    PBG.meet = meet;
    const card = (p, big) => '<div class="pbg-npc" style="--h:' + p.hue + '"><span class="pbg-av">' + p.emo + '</span><span><b>' + esc(p.name) + '</b><small>' + esc(T(p.job)) + ' ／ ' + esc(p.home) + '</small>' + (big ? '<small>' + esc(greet(p)) + '</small>' : "") + '</span></div>';

    // ---------- 見た目（ふつうの スタイルシートを 1回だけ 足す）----------
    function css(){
        if(document.getElementById("pbgCss")) return;
        const st = document.createElement("style"); st.id = "pbgCss";
        st.textContent = ".pbg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:8px 0}.pbg-card{display:block;text-align:left;border:1px solid rgba(255,255,255,.18);border-radius:12px;padding:8px 10px;background:rgba(120,140,255,.12);color:inherit;cursor:pointer;font:inherit}.pbg-card b{display:block}.pbg-card small{opacity:.8;display:block;font-size:.78em}"
            + ".pbg-npc{display:flex;gap:8px;align-items:center;padding:6px 8px;border-radius:10px;background:hsla(var(--h),70%,60%,.16);border:1px solid hsla(var(--h),70%,70%,.4);margin:4px 0}.pbg-npc small{display:block;opacity:.85;font-size:.78em}.pbg-av{font-size:1.8em}"
            + ".pbg-st{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:8px 0}.pbg-st button{padding:10px 0;border-radius:10px;font:inherit;font-weight:800}.pbg-st button[disabled]{opacity:.35}"
            + ".pbg-play{touch-action:manipulation;user-select:none;-webkit-user-select:none}.pbg-play canvas{width:100%;max-width:420px;display:block;margin:6px auto;border-radius:12px;background:#10182c;touch-action:none}"
            + ".pbg-hud{display:flex;justify-content:space-between;gap:8px;font-size:.9em;margin:2px 2px}.pbg-pad{display:grid;grid-template-columns:repeat(3,56px);grid-template-rows:repeat(2,52px);gap:6px;justify-content:center;margin:6px 0}.pbg-pad button{font-size:1.4em;border-radius:12px}.pbg-pad button{touch-action:none}.pbg-pad .u{grid-column:2;grid-row:1}.pbg-pad .l{grid-column:1;grid-row:2}.pbg-pad .d{grid-column:2;grid-row:2}.pbg-pad .r{grid-column:3;grid-row:2}"
            + ".pbg-res{text-align:center;padding:10px}.pbg-res h3{margin:6px 0}.pbg-cells{display:grid;gap:2px;margin:6px auto;justify-content:center}.pbg-cells button{padding:0;border-radius:4px;font:inherit;min-width:0}.pbg-row{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin:6px 0}.pbg-row button{padding:8px 12px;border-radius:10px;font:inherit}.pbg-msg{min-height:3em;background:rgba(255,255,255,.07);border-radius:10px;padding:8px;margin:6px 0;line-height:1.6}";
        document.head.appendChild(st);
    }

    // ---------- 画面 ----------
    PBG.subs = {};
    PBG.addSub = (g) => { PBG.subs[g.id] = g; };
    PBG.put = (g) => { const k = PBG.games.findIndex((x) => x.id === g.id || (g.replaces && x.id === g.replaces)); if(k >= 0) PBG.games[k] = g; else PBG.games.push(g); };
    const gref = (i) => (typeof i === "string" && !/^\d+$/.test(i)) ? PBG.subs[i] : PBG.games[+i];
    PBG.acts = {};
    const sheet = (h) => { css(); openSheet(h); };
    PBG.sheet = sheet;
    const head = (a, sub) => toolHead(a, sub || ""); PBG.head = head;
    const back = (to, label) => '<div class="row"><button type="button" class="button-secondary" data-t="pbg:' + to + '">' + (label || T(["← 戻る", "← Back", "← 返回", "← 뒤로"])) + '</button><button type="button" class="button-secondary" data-pm="close">' + T(["閉じる", "Close", "关闭", "닫기"]) + '</button></div>';
    let cleanup = null; const stop = () => { if(cleanup){ try{ cleanup(); }catch(_e){} cleanup = null; } };
    PBG.stop = stop; PBG.setCleanup = (f) => { stop(); cleanup = f; }; PBG.back = back; PBG.toast = (m) => { try{ showToast(m); }catch(_e){} };

    const TOP4 = ["sengoku", "legend", "piece", "meikyu"];   // ふだん 出す 4本。 のこりは「＋」で ひらく
    function gridHtml(s){
        const all = PBG.games.map((g, i) => i), top = TOP4.map((id) => PBG.games.findIndex((g) => g.id === id)).filter((i) => i >= 0), rest = all.filter((i) => top.indexOf(i) < 0), open = !!PBG.gmore;
        const card = (i) => { const g = PBG.games[i]; return '<button type="button" class="pbg-card" data-t="pbg:game" data-i="' + i + '"><b>' + g.icon + " " + esc(T(g.n)) + '</b><small>' + (g.prog ? esc(g.prog(s)) : (s.clear[g.id] || 0) + " / " + (g.max || 10)) + '</small></button>'; };
        return (open ? top.concat(rest) : top).map(card).join("") + (rest.length ? '<button type="button" class="pbg-card" data-t="pbg:gmore" aria-expanded="' + open + '"><b>' + (open ? "－ " + T(["閉じる", "Close", "收起", "닫기"]) : "＋ " + T(["ほかのゲーム", "More games", "更多游戏", "다른 게임"])) + '</b><small>' + (open ? "" : rest.length + T(["本", " more", "款", "개"])) + '</small></button>' : "");
    }
    function openMenu(){
        stop(); const s = sv(), tot = Object.values(s.clear).reduce((a, b) => a + (b || 0), 0);
        sheet(head("🎮 " + T(["すれ違いミニゲーム", "Passing Mini-games", "擦肩小游戏", "스쳐가는 미니게임"]), T(["21本。あいさつでピース・兵士・たまごが集まる！すれ違わなくても遊べます。", "21 games. Greetings bring pieces, troops and eggs! Play anytime, even without passing anyone.", "共21款。打招呼可获得碎片、士兵和蛋！不用擦肩也能玩。", "21개. 인사하면 조각·병사·알을 얻어요! 스쳐가지 않아도 즐길 수 있어요."])) +
            '<div class="meta">👥 NPC ' + metN() + " / " + NPC_N + '　🧩 ' + (s.pieces || 0) + '　⚔ ' + (s.war ? s.war.sol[0] + s.war.sol[1] + s.war.sol[2] : 1000) + '</div>' +
            '<div id="pbgTown"></div>' + (PBG.tale && LI() === 0 ? '<div class="meta">🏮 町のお店（建物）をタップするとゲームへ。まんなかの大ランタンをタップすると物語が聞けます。</div>' : "") + '<div class="pbg-grid">' + gridHtml(s) + '</div>' +
            '<div class="row"><button type="button" data-t="pbg:npc">👥 ' + T(["NPCの人", "Townsfolk (NPC)", "镇上的居民", "마을 사람들"]) + '</button><button type="button" class="button-secondary" data-t="pbg:main">🌳 ' + T(["広場へ", "To the square", "回广场", "광장으로"]) + '</button></div>');
        if(PBG.tale) PBG.tale.town(document.getElementById("pbgTown"));
    }
    function openGame(i){
        stop(); const g = gref(i), s = sv(), c = s.clear[g.id] || 0;
        if(g.open){ css(); g.open(); return; }
        sheet(head(g.icon + " " + esc(T(g.n)), esc(T(g.d))) + '<div class="pbg-st">' + Array.from({length: g.max || 10}, (_, k) => k + 1).map((n) => '<button type="button" data-t="pbg:play" data-i="' + i + '" data-s="' + n + '"' + (n > c + 1 ? " disabled" : "") + '>' + (n <= c ? "⭐" : "") + n + '</button>').join("") + '</div>' +
            (PBG.tale ? PBG.tale.buttons(g) : "") + '<div class="meta">' + esc(T(g.how)) + '</div>' + back("menu"));
    }
    function playStage(i, st){
        stop(); const g = gref(i), s = sv(); let ended = false;
        if(PBG.tale && PBG.tale.before(g, st, () => playStage(i, st))) return;
        sheet(head(g.icon + " " + esc(T(g.n)) + "  " + T(["ステージ", "Stage", "第", "스테이지"]) + " " + st + (LI() === 2 ? "关" : "")) + '<div class="pbg-play"><div class="pbg-hud"><span id="pbgH1"></span><span id="pbgH2"></span></div><div id="pbgHost"></div><div id="pbgPad"></div></div><div class="row"><button type="button" class="button-secondary" data-t="pbg:game" data-i="' + i + '">' + T(["やめる", "Quit", "退出", "그만두기"]) + '</button></div>');
        const host = document.getElementById("pbgHost"), offs = [];
        const ctx = {
            host, stage: st, party: (s.party || []).map(npc), T, esc, rng: rngOf(Date.now() & 0xffffff), rngOf, sv: s,
            hud(a, b){ const e1 = document.getElementById("pbgH1"), e2 = document.getElementById("pbgH2"); if(e1 && a !== undefined) e1.textContent = a; if(e2 && b !== undefined) e2.textContent = b; },
            canvas(w, h){ const cv = document.createElement("canvas"); cv.width = w; cv.height = h; host.appendChild(cv); return cv; },
            view(o){ return PBG.d3.view(host, o); },
            sfx(n){ if(PBG.fx && PBG.fx.sfx) PBG.fx.sfx(n); }, tone(f, d){ if(PBG.fx && PBG.fx.tone) PBG.fx.tone(f, d); },
            on(t, ev, fn, o){ t.addEventListener(ev, fn, o); offs.push(() => t.removeEventListener(ev, fn, o)); },
            loop(fn){ let last = performance.now(), id = 0, alive = true; const f = (n) => { if(!alive) return; if(!host.isConnected){ stop(); return; } const dt = Math.min(.05, (n - last) / 1000); last = n; fn(dt); id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); offs.push(() => { alive = false; cancelAnimationFrame(id); }); },
            timer(fn, ms){ const id = setInterval(fn, ms); offs.push(() => clearInterval(id)); return id; },
            wait(fn, ms){ const id = setTimeout(fn, ms); offs.push(() => clearTimeout(id)); return id; },
            keys: {}, ptr: {x: 0, y: 0, down: false},
            pad(){ const el = document.getElementById("pbgPad"); el.innerHTML = '<div class="pbg-pad"><button type="button" class="u" data-k="ArrowUp">▲</button><button type="button" class="l" data-k="ArrowLeft">◀</button><button type="button" class="d" data-k="ArrowDown">▼</button><button type="button" class="r" data-k="ArrowRight">▶</button></div>';
                el.querySelectorAll("[data-k]").forEach((b) => { const k = b.dataset.k; const dn = (e) => { ctx.keys[k] = true; ctx.press && ctx.press(k); e.preventDefault(); }, up = () => { ctx.keys[k] = false; }; b.addEventListener("pointerdown", dn); b.addEventListener("pointerup", up); b.addEventListener("pointerleave", up); b.addEventListener("pointercancel", up); }); },
            end(win, score){
                if(ended) return; ended = true; stop();
                const best = s.best[g.id] || (s.best[g.id] = {}), isBest = score !== undefined && score > (best[st] || 0); if(isBest) best[st] = score;
                if(win && (s.clear[g.id] || 0) < st) s.clear[g.id] = st; save(); if(win && g.onWin){ try{ g.onWin(st); }catch(_e){} }
                const nx = win && st < (g.max || 10);
                const show = () => {
                    sheet(head(g.icon + " " + esc(T(g.n))) + '<div class="pbg-res"><div id="pbgParty">' + (PBG.tale ? "" : '<div style="font-size:3em">' + (win ? "🎉" : "💦") + '</div>') + '</div><h3>' + (win ? T(["ステージ クリア！", "Stage clear!", "过关！", "스테이지 클리어!"]) : T(["残念…", "Too bad…", "可惜……", "아쉽다…"])) + '</h3>' + (score !== undefined ? '<div>' + T(["スコア", "Score", "得分", "점수"]) + ' <b>' + score + '</b>' + (isBest ? " 🏆 " + T(["ベスト！", "Best!", "最佳！", "최고 기록!"]) : "") + '</div>' : "") + '</div>' +
                        '<div class="row">' + (nx ? '<button type="button" data-t="pbg:play" data-i="' + i + '" data-s="' + (st + 1) + '">' + T(["次へ ▶", "Next ▶", "下一关 ▶", "다음 ▶"]) + '</button>' : "") + '<button type="button" data-t="pbg:play" data-i="' + i + '" data-s="' + st + '">' + T(["もう一度", "Retry", "再来一次", "다시 하기"]) + '</button><button type="button" class="button-secondary" data-t="pbg:game" data-i="' + i + '">' + T(["ステージ選び", "Stages", "选关", "스테이지 선택"]) + '</button></div>');
                    if(PBG.fx && PBG.fx.sfx) PBG.fx.sfx(win ? "mile" : "off");
                    if(PBG.tale) PBG.tale.party(document.getElementById("pbgParty"), win, g.id);
                };
                if(!(PBG.tale && PBG.tale.after(g, st, win, show))) show();
            }
        };
        cleanup = () => { offs.forEach((f) => { try{ f(); }catch(_e){} }); offs.length = 0; };
        const kd = (e) => { ctx.keys[e.key] = true; if(ctx.press) ctx.press(e.key); if(e.key.indexOf("Arrow") === 0 || e.key === " ") e.preventDefault(); }, ku = (e) => { ctx.keys[e.key] = false; };
        ctx.on(window, "keydown", kd); ctx.on(window, "keyup", ku);
        ctx.on(host, "pointermove", (e) => { const cv = host.querySelector("canvas"); if(!cv) return; const r = cv.getBoundingClientRect(); ctx.ptr.x = (e.clientX - r.left) * (+cv.dataset.lw || cv.width) / r.width; ctx.ptr.y = (e.clientY - r.top) * (+cv.dataset.lh || cv.height) / r.height; });
        ctx.on(host, "pointerdown", (e) => { ctx.ptr.down = true; const cv = host.querySelector("canvas"); if(cv){ const r = cv.getBoundingClientRect(); ctx.ptr.x = (e.clientX - r.left) * (+cv.dataset.lw || cv.width) / r.width; ctx.ptr.y = (e.clientY - r.top) * (+cv.dataset.lh || cv.height) / r.height; } });
        ctx.on(window, "pointerup", () => { ctx.ptr.down = false; });
        PBG.cur = ctx;
        try{ g.start(ctx); }catch(err){ host.textContent = "error: " + (err && err.message); }
        fit(host.parentNode);
    }
    // せまい画面で 下が かくれるときは、ゲームの 部分が 上に来る位置まで 自動で スクロールする
    function fit(box){
        const sh = box && box.closest(".sheet"); if(!sh) return;
        sh.scrollTop = 0; const a = sh.getBoundingClientRect(), b = box.getBoundingClientRect();
        if(b.bottom > a.bottom) sh.scrollTop = b.top - a.top - 4;
    }
    // ---------- NPC 一覧 ----------
    let npcTab = "today", npcPage = 0;
    function openNpc(tab, page){
        stop(); if(tab) npcTab = tab; if(page !== undefined) npcPage = page;
        const first = todayFirst(), s = sv(), PER = 20;
        let ids = [];
        if(npcTab === "today"){ for(let k = 0; k < 100; k++) ids.push(first + k); }
        else if(npcTab === "met"){ ids = Object.keys(s.met).map(Number).sort((a, b) => s.met[b] - s.met[a]); }
        else { for(let k = first - 1; k >= 0; k--) ids.push(k); }
        const pages = Math.max(1, Math.ceil(ids.length / PER)); npcPage = Math.min(npcPage, pages - 1);
        const list = ids.slice(npcPage * PER, npcPage * PER + PER).map((i) => { const p = npc(i), m = !!s.met[i]; return '<div class="row" style="align-items:center;justify-content:space-between;gap:6px">' + card(p, m) + (m ? '<button type="button" class="button-secondary" data-t="pbg:party" data-i="' + i + '">' + ((s.party || []).indexOf(i) >= 0 ? "✅" : "➕") + " " + T(["仲間", "Party", "伙伴", "동료"]) + '</button>' + (s.again && s.again[i] === dayNo() ? "" : '<button type="button" data-t="pbg:hello" data-i="' + i + '">👋Lv↑</button>') : '<button type="button" data-t="pbg:hello" data-i="' + i + '">👋 ' + T(["あいさつ", "Say hi", "打招呼", "인사"]) + '</button>') + '</div>'; }).join("");
        const tb = (k, a) => '<button type="button" class="' + (npcTab === k ? "" : "button-secondary") + '" data-t="pbg:ntab" data-k="' + k + '">' + a + '</button>';
        sheet(head("👥 " + T(["NPCの人（1万人）", "Townsfolk (10,000 NPCs)", "镇上的居民（1万人）", "마을 사람들 (1만 명)"]), T(["1日100人ずつ町に現れます。あいさつすると「ピース」がもらえます。", "100 new townsfolk arrive each day. Say hi to get a Piece.", "每天会有100位居民来到小镇。打招呼可获得“碎片”。", "하루 100명씩 마을에 나타나요. 인사하면 ‘조각’을 받아요."])) +
            '<div class="meta">' + T(["現れた人", "Arrived", "已到访", "도착"]) + " " + availN() + " / " + NPC_N + "　" + T(["あいさつ済み", "Met", "已问候", "인사함"]) + " " + metN() + "　🧩 " + T(["ピース", "Pieces", "碎片", "조각"]) + " " + (s.pieces || 0) + '</div>' +
            '<div class="row">' + tb("today", T(["今日の100人", "Today's 100", "今日100人", "오늘의 100명"])) + tb("past", T(["これまでの人", "Earlier", "以前的人", "지난 사람들"])) + tb("met", T(["あいさつ済み", "Met", "已问候", "인사함"])) + '</div>' +
            (npcTab === "today" ? '<div class="row"><button type="button" data-t="pbg:hellos">👋 ' + T(["このページのみんなにあいさつ", "Greet everyone on this page", "向本页所有人打招呼", "이 페이지 모두에게 인사"]) + '</button></div>' : "") +
            (list || '<div class="meta">' + T(["まだいません。", "None yet.", "还没有。", "아직 없어요."]) + '</div>') +
            '<div class="row"><button type="button" class="button-secondary" data-t="pbg:npage" data-p="' + Math.max(0, npcPage - 1) + '">◀</button><span class="meta">' + (npcPage + 1) + " / " + pages + '</span><button type="button" class="button-secondary" data-t="pbg:npage" data-p="' + Math.min(pages - 1, npcPage + 1) + '">▶</button></div>' + back("menu"));
    }
    function hello(i){ const p = npc(i), got = meet(i); showToast(got === "new" ? "👋 " + p.name + "：" + greet(p) + "  +🧩1 +⚔" + p.pop : got === "again" ? "👋 " + p.name + "：" + greet(p) + "  ⭐Lv↑" : p.name + "：" + greet(p)); }
    async function onAction(action, node){
        const d = node && node.dataset || {};
        if(PBG.acts[action]){ await PBG.acts[action](node, d); return; }
        if(action === "menu") openMenu();
        else if(action === "gmore"){ PBG.gmore = !PBG.gmore; openMenu(); }
        else if(action === "main"){ stop(); if(typeof openPassby === "function") await openPassby(); else closeSheet(); }
        else if(action === "game") openGame(d.i);
        else if(action === "play") playStage(d.i, +d.s);
        else if(action === "npc") openNpc("today", 0);
        else if(action === "ntab") openNpc(d.k, 0);
        else if(action === "npage") openNpc(null, +d.p);
        else if(action === "hello"){ hello(+d.i); openNpc(); }
        else if(action === "hellos"){ const first = todayFirst(); let n = 0; for(let k = npcPage * 20; k < Math.min(100, npcPage * 20 + 20); k++) if(meet(first + k)) n++; showToast("👋 " + n + " " + T(["人にあいさつ！🧩+" + n, " greeted! 🧩+" + n, "人已问候！🧩+" + n, "명에게 인사! 🧩+" + n])); openNpc(); }
        else if(action === "party"){ const s = sv(), i = +d.i, p = s.party || (s.party = []), at = p.indexOf(i); if(at >= 0) p.splice(at, 1); else if(p.length < 3) p.push(i); else showToast(T(["仲間は3人まで", "Up to 3 party members", "伙伴最多3人", "동료는 최대 3명"])); save(); openNpc(); }
    }
    PBG.play = (id, st) => playStage(id, st); PBG.openGame = openGame; PBG.openMenu = openMenu; PBG.todayFirst = todayFirst; PBG.dayNo = dayNo; PBG.metN = metN; PBG.greet = greet; PBG.card = card; PBG.LI = LI;
    PBG.menuHtml = () => '<button type="button" data-t="pb:main">🌳 ' + T(["広場", "Square", "广场", "광장"]) + '</button><button type="button" data-t="pbg:menu">🎮 ' + T(["ミニゲーム（21）", "Mini-games (21)", "小游戏（21）", "미니게임 (21)"]) + '</button><button type="button" data-t="pbg:npc">👥 ' + T(["NPC 1万人", "10,000 NPCs", "1万居民", "NPC 1만 명"]) + '</button>';
    window.pbgMenuHtml = PBG.menuHtml;
    window.initPassbyPlay = function(){ registerTool("pbg", onAction); if(PBG.startAuto) PBG.startAuto(); };
    window.openPbgMenu = openMenu;
})();
