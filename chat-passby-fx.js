"use strict";
// ===== すれちがいタウン「ひろば」ごうか演出（2026-12-07）=====
// 既存の ひろばの コード（chat-passby-plaza.js）は 1文字も かえず、あとから「足す」だけの ファイルです。
// ・効果音（WebAudio で その場で つくる。 ファイルなし）／BGM（vendor/lazy/plaza-bgm.mp3。 CC0・パブリックドメインの 録音。 生成AIなし）
// ・Kokoro の やさしい声（日本語・English・中文。 vendor/lazy/plaza-voice/。 韓国語は 声なし）
// ・うごく 演出：ふわふわ光の つぶ（昼は 花びら）・ランタンの 列（ものがたりの 進み）・あいさつの ハート・紙ふぶき・ほし・タップの わ・選んだ人の リング・しゃしんの フラッシュ
// ・ものがたり（12章。 すれちがった 人数で ひらく。 絵は vendor/lazy/plaza-img/chNN.webp を おくと 出る。 ChatGPT 用 プロンプトは docs/PLAZA_IMAGE_PROMPTS.md）
// ・しゃしん（PNG ほぞん）／ プロコン（Switch Pro ほか）で あるく・えらぶ・あいさつ・ものがたり・しゃしん
// ・日本語／English／中文／한국어。 虫は 出ません。 名前も 絵も 声も ぜんぶ このアプリの オリジナルです。
(function(){
    const PBG = window.PBG; if(!PBG || !PBG.T || !PBG.plaza) return;
    const T = PBG.T, esc = PBG.esc, A = PBG.acts, ST = PBG.STORY || {miles: [], ch: [], img: [], style: ""};
    const W = 360, H = 232, X0 = 34, X1 = 318, Y0 = 146, Y1 = 218;
    const LS = "are_plz_fx", VB = "./vendor/lazy/plaza-voice/", BGM = "./vendor/lazy/plaza-bgm.mp3", IMGB = "./vendor/lazy/plaza-img/";
    let cfg = {bgm: 1, se: 1, vo: 1};
    try{ Object.assign(cfg, JSON.parse(localStorage.getItem(LS) || "{}")); }catch(_e){}
    const saveCfg = () => { try{ localStorage.setItem(LS, JSON.stringify(cfg)); }catch(_e){} };
    const reduce = () => { try{ return matchMedia("(prefers-reduced-motion: reduce)").matches; }catch(_e){ return false; } };
    const vlang = () => ["ja", "en", "zh", ""][PBG.LI()] || "";
    const night = () => { const h = new Date().getHours(); return h >= 18 || h < 6; };
    const rnd = (a, b) => a + Math.random() * (b - a);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    let fx = null, keepBgm = false, bg = null, vAud = null, vLast = 0, welcomed = false;

    // ---------- こうかおん（WebAudio）----------
    let ac = null, mg = null;
    function ctx(){
        if(!ac){ try{ const C = window.AudioContext || window.webkitAudioContext; ac = new C(); mg = ac.createGain(); mg.gain.value = .55; mg.connect(ac.destination); }catch(_e){ ac = null; } }
        if(ac && ac.state === "suspended") ac.resume().catch(() => {});
        return ac;
    }
    function tone(f, d, o){
        o = o || {}; const a = ctx(); if(!a) return; const t = a.currentTime + (o.at || 0), os = a.createOscillator(), g = a.createGain();
        os.type = o.type || "sine"; os.frequency.setValueAtTime(f, t); if(o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + d);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.v || .2, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
        os.connect(g); g.connect(mg); os.start(t); os.stop(t + d + .05);
    }
    function noise(d, o){
        o = o || {}; const a = ctx(); if(!a) return; const t = a.currentTime + (o.at || 0), n = Math.max(1, Math.floor(a.sampleRate * d)), buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
        for(let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
        const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = buf; f.type = o.type || "bandpass"; f.frequency.setValueAtTime(o.f0 || 1200, t); if(o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + d);
        g.gain.setValueAtTime(o.v || .2, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f); f.connect(g); g.connect(mg); s.start(t); s.stop(t + d + .05);
    }
    const SFX = {
        tap: () => tone(520, .07, {type: "triangle", v: .12, to: 740}),
        step: () => tone(170, .04, {type: "triangle", v: .05}),
        nav: () => tone(660, .05, {type: "square", v: .05}),
        sel: () => { tone(660, .09, {type: "sine", v: .14}); tone(990, .12, {type: "sine", v: .12, at: .07}); },
        hi: () => { [523, 659, 784].forEach((f, k) => tone(f, .16, {type: "triangle", v: .15, at: k * .075})); },
        arrive: () => { tone(1175, .5, {type: "sine", v: .12}); tone(1760, .6, {type: "sine", v: .07, at: .05}); },
        mile: () => { [523, 659, 784, 1047, 1319].forEach((f, k) => tone(f, .28, {type: "triangle", v: .17, at: k * .09})); tone(1568, .8, {type: "sine", v: .1, at: .5}); },
        go: () => { noise(.55, {f0: 300, f1: 3200, v: .16}); tone(330, .5, {type: "sawtooth", v: .06, to: 880}); },
        photo: () => { noise(.05, {type: "highpass", f0: 2500, v: .3}); noise(.08, {type: "highpass", f0: 1500, v: .22, at: .09}); },
        story: () => { noise(.18, {type: "bandpass", f0: 2200, f1: 700, v: .1}); [880, 1175].forEach((f, k) => tone(f, .22, {type: "sine", v: .08, at: .1 + k * .1})); },
        on: () => { tone(600, .08, {type: "triangle", v: .13}); tone(900, .1, {type: "triangle", v: .13, at: .07}); },
        off: () => { tone(700, .08, {type: "triangle", v: .1}); tone(450, .1, {type: "triangle", v: .1, at: .07}); }
    };
    function sfx(n, force){ if(!cfg.se && !force) return; try{ if(SFX[n]) SFX[n](); }catch(_e){} }

    // ---------- 声（Kokoro）----------
    let duck = 0, vPlayer = null;   // 声の部品は 1つを 使い回す（iPhone で 自動の声が 鳴るように）
    function setBgVol(){ if(bg) bg.volume = duck ? 3 / 7 : 1; }   // 声あり＝声7：BGM3、声なし＝BGM10（最大）
    function voice(id, force){
        const l = vlang(); if(!cfg.vo || !l) return null; const now = Date.now(); if(!force && now - vLast < 8000) return null; vLast = now;
        try{ if(vAud){ vAud.pause(); } }catch(_e){}
        let a; try{ a = vPlayer || (vPlayer = new Audio()); a.src = VB + l + "_" + id + ".mp3"; }catch(_e){ return null; }
        a.volume = 1; duck = 1; setBgVol();
        const done = () => { duck = 0; setBgVol(); };
        a.onended = done; a.onerror = done; a.play().catch(done); vAud = a; return a;
    }
    function bgmStart(){
        if(!cfg.bgm) return;
        try{
            if(!bg){
                bg = new Audio(BGM); bg.loop = true; bg.preload = "auto";
                bg.addEventListener("loadedmetadata", () => { try{ const p = +sessionStorage.getItem("are_plz_bgp") || 0; if(p > 0 && bg.duration) bg.currentTime = p % bg.duration; }catch(_e){} }, {once: true});
            }
            setBgVol(); const p = bg.play(); if(p && p.catch) p.catch(() => {});
        }catch(_e){}
    }
    function bgmStop(){
        if(!bg) return; const b = bg; try{ sessionStorage.setItem("are_plz_bgp", String(b.currentTime || 0)); }catch(_e){}
        let v = b.volume; const iv = setInterval(() => { v -= .04; if(v <= .01 || b.paused){ clearInterval(iv); try{ b.pause(); b.volume = 1; }catch(_e){} } else b.volume = v; }, 60);
    }

    // ---------- 絵（つぶ・ランタン・ハート・紙ふぶき）----------
    const CONF = ["#ffd86b", "#ff8fa3", "#7fd1ff", "#9be58a", "#c8a2ff", "#ffffff"];
    function burst(x, y, kind, n){
        if(!fx || reduce()) return; n = n || 14;
        for(let i = 0; i < n; i++){
            if(kind === "conf") fx.ps.push({k: "conf", x: x + rnd(-14, 14), y, vx: rnd(-60, 60), vy: rnd(-150, -60), g: 220, r: rnd(0, 6.28), vr: rnd(-8, 8), life: rnd(1.3, 2.2), t: 0, col: CONF[i % CONF.length]});
            else if(kind === "heart") fx.ps.push({k: "heart", x: x + rnd(-10, 10), y: y - 8, vx: rnd(-14, 14), vy: rnd(-44, -24), g: 0, life: rnd(1.1, 1.7), t: 0, col: i % 2 ? "#ff7a9c" : "#ffb3c6", s: rnd(3, 5.5)});
            else if(kind === "star") fx.ps.push({k: "star", x, y, vx: rnd(-50, 50), vy: rnd(-70, -10), g: 60, life: rnd(.7, 1.3), t: 0, col: "#ffe58a", s: rnd(2, 4)});
            else fx.ps.push({k: "dust", x: x + rnd(-6, 6), y: y + rnd(-2, 4), vx: rnd(-26, 26), vy: rnd(-22, -4), g: 20, life: rnd(.4, .8), t: 0, col: "#f1e6cf", s: rnd(1.5, 3)});
        }
    }
    function ring(x, y, col){ if(fx) fx.ps.push({k: "ring", x, y, vx: 0, vy: 0, g: 0, life: .6, t: 0, col: col || "#ffffff", s: 4}); }
    function heartPath(c, x, y, s){ c.beginPath(); c.moveTo(x, y + s * .35); c.bezierCurveTo(x - s, y - s * .5, x - s * .5, y - s * 1.3, x, y - s * .55); c.bezierCurveTo(x + s * .5, y - s * 1.3, x + s, y - s * .5, x, y + s * .35); c.closePath(); }
    function starPath(c, x, y, s){ c.beginPath(); for(let i = 0; i < 8; i++){ const r = i % 2 ? s * .45 : s, a = i * Math.PI / 4 - Math.PI / 2; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); }
    function unlocked(){ const n = PBG.passN ? PBG.passN() : 0; let k = 0; (ST.miles || []).forEach((m) => { if(n >= m) k++; }); return k; }
    function mkMotes(){
        const arr = [], nt = night(); for(let i = 0; i < 16; i++) arr.push({x: rnd(0, W), y: rnd(20, H), vx: rnd(-8, 8), vy: nt ? rnd(-5, 3) : rnd(4, 11), ph: rnd(0, 6.28), r: nt ? rnd(1.4, 2.6) : rnd(1.5, 2.6)});
        return arr;
    }
    function drawFx(dt){
        const c = fx.c, t = fx.t; c.setTransform(fx.dpr, 0, 0, fx.dpr, 0, 0); c.clearRect(0, 0, W, H);
        const nt = night(), rm = reduce();
        // ふわふわ（夜は 光の つぶ・昼は 花びら）
        if(!rm) fx.motes.forEach((m) => {
            m.ph += dt * 1.6; m.x += (m.vx + Math.sin(m.ph) * 9) * dt; m.y += m.vy * dt;
            if(m.y > H + 6) m.y = 12; if(m.y < 10) m.y = H; if(m.x < -6) m.x = W + 4; if(m.x > W + 6) m.x = -4;
            if(nt){ const a = .45 + .4 * Math.sin(m.ph * 1.7), g = c.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 4); g.addColorStop(0, "rgba(255,238,150," + a + ")"); g.addColorStop(1, "rgba(255,238,150,0)"); c.fillStyle = g; c.beginPath(); c.arc(m.x, m.y, m.r * 4, 0, 6.28); c.fill(); }
            else { c.save(); c.translate(m.x, m.y); c.rotate(m.ph); c.fillStyle = "rgba(255,220,230,.7)"; c.beginPath(); c.ellipse(0, 0, m.r * 1.6, m.r * .8, 0, 0, 6.28); c.fill(); c.restore(); }
        });
        // ランタンの 列（ひらいた ものがたりの かず）
        const u = unlocked(), n = (ST.miles || []).length || 12;
        for(let i = 0; i < n; i++){
            const x = 26 + i * ((W - 52) / (n - 1)), y = 11 + (rm ? 0 : Math.sin(t * 1.3 + i * .8) * 1.6), on = i < u;
            if(on){ const gl = c.createRadialGradient(x, y + 2, 0, x, y + 2, 12), fl = .75 + (rm ? 0 : .25 * Math.sin(t * 3 + i)); gl.addColorStop(0, "rgba(255,200,90," + (.55 * fl) + ")"); gl.addColorStop(1, "rgba(255,200,90,0)"); c.fillStyle = gl; c.beginPath(); c.arc(x, y + 2, 12, 0, 6.28); c.fill(); }
            c.fillStyle = on ? "#ffb347" : "rgba(160,170,190,.45)"; c.beginPath(); c.roundRect ? c.roundRect(x - 3.2, y - 1, 6.4, 7.5, 2.2) : c.rect(x - 3.2, y - 1, 6.4, 7.5); c.fill();
            c.strokeStyle = on ? "#fff3c4" : "rgba(220,225,240,.5)"; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x, y - 1); c.stroke();
        }
        // えらんだ 人の リング
        const P = PBG.plaza(); const sw = P && P.sel && P.ws.find((w) => w.key === P.sel && w.sel);
        if(sw && !rm){ const a = .6 + .3 * Math.sin(t * 5); c.strokeStyle = "rgba(255,230,140," + a + ")"; c.lineWidth = 1.6; c.beginPath(); c.ellipse(sw.x, sw.y + 1, 11 + Math.sin(t * 5) * 1.2, 4.2, 0, 0, 6.28); c.stroke(); }
        // つぶ
        for(let i = fx.ps.length - 1; i >= 0; i--){
            const p = fx.ps[i]; p.t += dt; if(p.t >= p.life){ fx.ps.splice(i, 1); continue; }
            p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.t / p.life; c.globalAlpha = Math.min(1, k * 1.6); c.fillStyle = p.col;
            if(p.k === "conf"){ p.r += p.vr * dt; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillRect(-2.2, -1.2, 4.4, 2.4); c.restore(); }
            else if(p.k === "heart"){ heartPath(c, p.x, p.y, p.s); c.fill(); }
            else if(p.k === "star"){ starPath(c, p.x, p.y, p.s * (.6 + k * .6)); c.fill(); }
            else if(p.k === "ring"){ c.globalAlpha = k * .8; c.strokeStyle = p.col; c.lineWidth = 1.6; c.beginPath(); c.ellipse(p.x, p.y, 3 + (1 - k) * 15, 1.5 + (1 - k) * 6, 0, 0, 6.28); c.stroke(); }
            else { c.beginPath(); c.arc(p.x, p.y, p.s * k + .4, 0, 6.28); c.fill(); }
            c.globalAlpha = 1;
        }
        if(fx.flash > 0){ c.fillStyle = "rgba(255,255,255," + fx.flash + ")"; c.fillRect(0, 0, W, H); fx.flash = Math.max(0, fx.flash - dt * 2.4); }
    }

    // ---------- じかん・できごとの かんち ----------
    function fxBan(msg, ms){
        const e = document.getElementById("plzFxBan"); if(!e) return; e.textContent = msg; e.hidden = false; clearTimeout(fx && fx.banT);
        if(fx) fx.banT = setTimeout(() => { e.hidden = true; }, ms || 5200);
    }
    function chapterTitle(i){ return T((ST.ch[i] || [[""]])[0]); }
    function watch(dt){
        const P = PBG.plaza(); if(!P) return;
        // あたらしい人（ゲートに ついた）
        P.ws.forEach((w) => {
            if(fx.seen.has(w.key)) return; fx.seen.add(w.key);
            if(!fx.init || w.me || w.follow) return;
            if(fx.t - fx.lastArr > .8){ fx.lastArr = fx.t; sfx("arrive"); burst(w.x, w.y - 10, "star", 6); const v = fx.t - fx.lastArrV > 14; if(v){ fx.lastArrV = fx.t; voice("arrive" + (1 + Math.floor(Math.random() * 3))); } }
        });
        fx.init = true;
        // えらんだ
        if(P.sel !== fx.sel){ fx.sel = P.sel; const w = P.sel && P.ws.find((x) => x.key === P.sel && x.sel); if(w){ sfx("sel"); burst(w.x, w.y - 14, "star", 6); } }
        // ゲームへ しゅっぱつ
        if(P.go && !fx.go){ fx.go = P.go; sfx("go"); voice("go", true); burst(P.me.x, P.me.y, "dust", 12); } else if(!P.go) fx.go = null;
        // ごほうび バナー（🎉）
        const ban = document.getElementById("plzBan");
        if(ban && !ban.hidden){ if(ban.textContent !== fx.ban){ fx.ban = ban.textContent; if(/🎉/.test(fx.ban)){ sfx("mile"); voice("mile", true); burst(W / 2, 70, "conf", 36); burst(W / 2 - 80, 90, "conf", 14); burst(W / 2 + 80, 90, "conf", 14); } } } else fx.ban = "";
        // ものがたりの あたらしい 章
        const u = unlocked(), s = PBG.sv(), ps = s.plzStory || (s.plzStory = {ack: 0});
        if(u > (ps.ack || 0)){ ps.ack = u; PBG.save(); sfx("story"); fxBan("📖 " + T(["物語 第" + u + "章「" + chapterTitle(u - 1) + "」が読めるよ！", "Story chapter " + u + " \"" + chapterTitle(u - 1) + "\" is open!", "故事第" + u + "章「" + chapterTitle(u - 1) + "」开启了！", "이야기 " + u + "장 \"" + chapterTitle(u - 1) + "\" 열림!"]), 6500); refreshBar(); }
        void dt;
    }

    // ---------- プロコン ----------
    const prevOff = window.ARE_PAD_OFF;
    window.ARE_PAD_OFF = function(){ return !!(fx && fx.walk) || (typeof prevOff === "function" && !!prevOff()); };
    function getPad(){ try{ const ps = navigator.getGamepads ? navigator.getGamepads() : []; for(let i = 0; i < ps.length; i++) if(ps[i] && ps[i].connected) return ps[i]; }catch(_e){} return null; }
    function edgeP(id, on){ const was = fx.hold[id]; fx.hold[id] = on; return on && !was; }
    function others(P){ return P.ws.filter((w) => !w.me && !w.follow).sort((a, b) => a.x - b.x); }
    function padStep(dt){
        const P = PBG.plaza(), p = getPad(); if(!P || !p){ return; }
        const b = p.buttons, ax = p.axes || [], pr = (i) => !!(b[i] && b[i].pressed);
        if(edgeP("sel8", pr(8))){ fx.walk = !fx.walk; sfx(fx.walk ? "on" : "off", true); PBG.toast(fx.walk ? T(["🎮 歩くモード（−でメニュー操作）", "🎮 Walk mode (− for menu control)", "🎮 行走模式（按−切换菜单操作）", "🎮 걷기 모드 (−로 메뉴 조작)"]) : T(["🎮 メニュー操作（−で歩くモード）", "🎮 Menu mode (− for walk mode)", "🎮 菜单操作（按−切换行走）", "🎮 메뉴 조작 (−로 걷기 모드)"])); return; }
        if(!fx.walk || P.go) return;
        const dx = (pr(15) ? 1 : 0) - (pr(14) ? 1 : 0) + (Math.abs(ax[0] || 0) > .3 ? ax[0] : 0), dy = (pr(13) ? 1 : 0) - (pr(12) ? 1 : 0) + (Math.abs(ax[1] || 0) > .3 ? ax[1] : 0);
        if(dx || dy){ const m = P.me, l = Math.hypot(dx, dy) || 1; m.tx = clamp(m.x + dx / l * 26, X0, X1); m.ty = clamp(m.y + dy / l * 18, Y0, Y1); m.sp = 52; fx.stepT -= dt; if(fx.stepT <= 0){ fx.stepT = .3; sfx("step"); } }
        if(edgeP("a", pr(1))){
            const cur = P.sel && P.ws.find((w) => w.key === P.sel && w.sel);
            if(cur && cur.npc && A.pl_hi){ A.pl_hi(null, {i: cur.id}); }
            else if(!cur){ const o = others(P).map((w) => ({w, d: Math.hypot(w.x - P.me.x, w.y - P.me.y)})).sort((a, c) => a.d - c.d)[0]; if(o && A.pl_sel){ A.pl_sel(null, {k: o.w.key}); } }
        }
        if(edgeP("b", pr(0)) && A.pl_sel){ A.pl_sel(null, {k: "__none"}); sfx("nav"); }
        [["l", 4, -1], ["r", 5, 1]].forEach((q) => { if(edgeP(q[0], pr(q[1]))){ const o = others(P); if(!o.length || !A.pl_sel) return; let k = o.findIndex((w) => w.key === P.sel); k = k < 0 ? (q[2] > 0 ? 0 : o.length - 1) : (k + q[2] + o.length) % o.length; A.pl_sel(null, {k: o[k].key}); } });
        if(edgeP("x", pr(3))) A.fx_story();
        if(edgeP("y", pr(2))) A.fx_photo();
        if(edgeP("zl", pr(6))) A.fx_bgm();
        if(edgeP("zr", pr(7)) && A.pl_all) A.pl_all();
        if(edgeP("plus", pr(9)) && PBG.openMenu) PBG.openMenu();
    }
    window.addEventListener("gamepadconnected", () => { if(fx) PBG.toast(T(["🎮 コントローラーがつながったよ！スティックで歩けます（ボタンの説明は 🎮）", "🎮 Controller connected! Walk with the stick (🎮 for button help)", "🎮 手柄已连接！用摇杆行走（🎮查看按键说明）", "🎮 컨트롤러 연결됨! 스틱으로 걷기 (🎮 버튼 설명)"])); });

    // ---------- ボタン・しゃしん ----------
    const cs = (on) => on ? "ON" : "OFF";
    function barHtml(){
        const b = (a, t, extra) => '<button type="button" class="button-secondary" data-t="pbg:' + a + '"' + (extra || "") + ">" + t + "</button>";
        return b("fx_bgm", "🎵 BGM " + cs(cfg.bgm), ' id="fxB1"') + b("fx_se", "🔊 " + T(["効果音", "SFX", "音效", "효과음"]) + " " + cs(cfg.se), ' id="fxB2"') + b("fx_vo", "🗣 " + T(["声", "Voice", "语音", "음성"]) + " " + (vlang() ? cs(cfg.vo) : "—"), ' id="fxB3"') +
            b("fx_story", "📖 " + T(["物語", "Story", "故事", "이야기"]) + " " + unlocked() + "/" + ((ST.miles || []).length || 12), ' id="fxB4"') + b("fx_photo", "📸 " + T(["写真", "Photo", "拍照", "사진"])) + b("fx_pad", "🎮");
    }
    function refreshBar(){ const e = document.getElementById("plzFxBar"); if(e) e.innerHTML = barHtml(); }
    function photo(){
        const P = PBG.plaza(), cv = document.getElementById("plzCv"); if(!P || !cv) return;
        sfx("photo"); voice("photo", true); if(fx) fx.flash = .85;
        const o = document.createElement("canvas"); o.width = 720; o.height = 464 + 44; const c = o.getContext("2d");
        c.drawImage(cv, 0, 0, 720, 464); if(fx) c.drawImage(fx.cv, 0, 0, 720, 464);
        c.fillStyle = "#10182c"; c.fillRect(0, 464, 720, 44); c.fillStyle = "#ffe9a8"; c.font = "bold 17px sans-serif"; c.textBaseline = "middle";
        const d = new Date(), z = (n) => String(n).padStart(2, "0"), ds = d.getFullYear() + "/" + z(d.getMonth() + 1) + "/" + z(d.getDate()) + " " + z(d.getHours()) + ":" + z(d.getMinutes());
        c.fillText("🌳 " + T(["すれ違いタウン広場", "Passing Town Square", "擦肩小镇广场", "스쳐가는 마을 광장"]) + "  " + (PBG.passN ? PBG.passN() : 0) + T(["人", " people", "人", "명"]), 14, 486); c.textAlign = "right"; c.fillText(ds, 706, 486);
        const name = "plaza_" + d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + "_" + z(d.getHours()) + z(d.getMinutes()) + z(d.getSeconds()) + ".png";
        const save = (blob) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(a.href); }, 4000); PBG.toast("📸 " + T(["写真を保存したよ", "Photo saved", "已保存照片", "사진을 저장했어요"])); };
        try{ o.toBlob((bl) => { if(bl) save(bl); }, "image/png"); }catch(_e){}
    }

    // ---------- ものがたり ----------
    const pad2 = (n) => String(n).padStart(2, "0");
    function copyText(t){
        const ok = () => PBG.toast("📋 " + T(["コピーしたよ。ChatGPTに貼ってね", "Copied. Paste it into ChatGPT", "已复制，粘贴到 ChatGPT 吧", "복사했어요. ChatGPT에 붙여넣기"]));
        try{ if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(t).then(ok, () => legacy()); return; } }catch(_e){}
        legacy();
        function legacy(){ const ta = document.createElement("textarea"); ta.value = t; ta.style.cssText = "position:fixed;left:-999px;top:0"; document.body.appendChild(ta); ta.select(); try{ document.execCommand("copy"); ok(); }catch(_e){} ta.remove(); }
    }
    function storyList(){
        keepBgm = true; const n = PBG.passN ? PBG.passN() : 0, u = unlocked();
        const rows = (ST.ch || []).map((c, i) => { const m = ST.miles[i], ok = n >= m; return '<button type="button" class="' + (ok ? "" : "button-secondary") + '" data-t="pbg:fx_ch" data-i="' + i + '"' + (ok ? "" : " disabled") + ">" + (ok ? "📖 " : "🔒 ") + (i + 1) + ". " + esc(ok ? T(c[0]) : "？？？") + (ok ? "" : "　" + T(["あと " + (m - n) + "人", (m - n) + " more", "还差" + (m - n) + "人", (m - n) + "명 남음"])) + "</button>"; }).join("");
        PBG.sheet(PBG.head("📖 " + T(["ランタンの物語", "The Lantern Story", "灯笼的故事", "랜턴 이야기"]), T(["すれ違う人が増えると、続きが開きます（今 " + n + "人 ／ 開いた章 " + u + "）", "More passers-by open more chapters (now " + n + " people / " + u + " chapters)", "路人越多，故事越长（现在" + n + "人／已开" + u + "章）", "스치는 사람이 늘면 이어져요 (지금 " + n + "명 / " + u + "장 열림)"])) +
            '<div class="fx-story fx-list">' + rows + "</div>" +
            '<div class="row"><button type="button" class="button-secondary" data-t="pbg:fx_imgp">🎨 ' + T(["絵のプロンプトをコピー（ChatGPT用）", "Copy art prompts (for ChatGPT)", "复制插画提示词（ChatGPT用）", "그림 프롬프트 복사 (ChatGPT용)"]) + '</button></div>' +
            '<div class="row"><button type="button" data-t="pbg:fx_plaza">🌳 ' + T(["広場へ戻る", "Back to the square", "回到广场", "광장으로"]) + '</button><button type="button" class="button-secondary" data-pm="close">' + T(["閉じる", "Close", "关闭", "닫기"]) + "</button></div>");
        sfx("story"); bgmStart(); watchBgm();
    }
    function chapter(i){
        keepBgm = true; const c = ST.ch[i]; if(!c) return storyList(); const n = PBG.passN ? PBG.passN() : 0; if(n < ST.miles[i]) return storyList();
        const s = PBG.sv(), ps = s.plzStory || (s.plzStory = {ack: 0}); ps.read = ps.read || {}; if(!ps.read[i]){ ps.read[i] = 1; PBG.save(); }
        const nid = "ch" + pad2(i + 1), canNext = i + 1 < ST.ch.length && n >= ST.miles[i + 1];
        PBG.sheet(PBG.head("📖 " + (i + 1) + ". " + esc(T(c[0])), T(["すれ違い " + ST.miles[i] + "人のお話", "Story for " + ST.miles[i] + " passers-by", "擦肩" + ST.miles[i] + "人的故事", "스침 " + ST.miles[i] + "명의 이야기"])) +
            '<div class="fx-story fx-ch"><img class="fx-img" alt="" src="' + IMGB + nid + '.webp" hidden><p class="fx-body">' + esc(T(c[1])) + "</p></div>" +
            '<div class="row">' + (vlang() ? '<button type="button" data-t="pbg:fx_read" data-id="' + nid + '">🔊 ' + T(["読む", "Read aloud", "朗读", "읽어주기"]) + "</button>" : "") + '<button type="button" class="button-secondary" data-t="pbg:fx_imgp" data-i="' + i + '">🎨 ' + T(["この章の絵プロンプト", "Art prompt", "本章插画提示词", "이 장 그림 프롬프트"]) + "</button></div>" +
            '<div class="row"><button type="button" class="button-secondary" data-t="pbg:fx_ch" data-i="' + (i - 1) + '"' + (i > 0 ? "" : " disabled") + '>◀</button><button type="button" class="button-secondary" data-t="pbg:fx_story">' + T(["目次", "Contents", "目录", "목차"]) + '</button><button type="button" class="button-secondary" data-t="pbg:fx_ch" data-i="' + (i + 1) + '"' + (canNext ? "" : " disabled") + '>▶</button></div>' +
            '<div class="row"><button type="button" data-t="pbg:fx_plaza">🌳 ' + T(["広場へ戻る", "Back to the square", "回到广场", "광장으로"]) + "</button></div>");
        const im = document.querySelector(".fx-img"); if(im){ im.addEventListener("load", () => { im.hidden = false; }); im.addEventListener("error", () => { im.remove(); }); if(im.complete && im.naturalWidth) im.hidden = false; }
        sfx("story"); bgmStart(); watchBgm();
    }
    let wIv = 0;
    function watchBgm(){
        clearInterval(wIv); wIv = setInterval(() => { if(!document.querySelector(".fx-story") && !document.getElementById("plzCv")){ clearInterval(wIv); keepBgm = false; bgmStop(); } }, 1200);
    }

    // ---------- ボタンの うごき（あとから 足す）----------
    A.fx_bgm = () => { cfg.bgm = cfg.bgm ? 0 : 1; saveCfg(); if(cfg.bgm){ bgmStart(); sfx("on", true); } else { bgmStop(); sfx("off", true); } refreshBar(); };
    A.fx_se = () => { cfg.se = cfg.se ? 0 : 1; saveCfg(); sfx(cfg.se ? "on" : "off", true); refreshBar(); };
    A.fx_vo = () => { if(!vlang()){ PBG.toast(T(["この言語の声はありません", "No voice for this language", "该语言暂无语音", "이 언어는 음성이 없어요"])); return; } cfg.vo = cfg.vo ? 0 : 1; saveCfg(); if(cfg.vo){ voice("welcome", true); } else { try{ if(vAud) vAud.pause(); }catch(_e){} duck = 0; setBgVol(); } sfx(cfg.vo ? "on" : "off"); refreshBar(); };
    A.fx_story = () => storyList();
    A.fx_ch = (n, d) => chapter(+d.i);
    A.fx_read = (n, d) => { voice(d.id, true); };
    A.fx_photo = () => photo();
    A.fx_plaza = () => { keepBgm = true; if(PBG.openPlaza) PBG.openPlaza(); };
    A.fx_imgp = (n, d) => { const i = d && d.i !== undefined && d.i !== "" ? +d.i : -1; copyText(ST.style + (i >= 0 && ST.img[i] ? "\n\n" + ST.img[i] : "")); };
    A.fx_pad = () => {
        PBG.sheet(PBG.head("🎮 " + T(["プロコンで遊ぶ", "Play with a controller", "用手柄游玩", "컨트롤러로 놀기"]), T(["Switch Proコンほか、つないだコントローラー", "Switch Pro and other controllers", "Switch Pro 等手柄", "Switch Pro 등 컨트롤러"])) +
            '<div class="fx-story"><p class="fx-body">' + [
                ["スティック／十字キー：歩く", "Stick / D-pad: walk", "摇杆／十字键：行走", "스틱／십자키: 걷기"], ["A：選んだ人にあいさつ（誰も選んでいなければ近くの人を選ぶ）", "A: greet the selected person (selects the nearest if none)", "A：向所选的人打招呼（未选择则选最近的人）", "A: 선택한 사람에게 인사 (없으면 가까운 사람 선택)"],
                ["B：選ぶのをやめる", "B: deselect", "B：取消选择", "B: 선택 해제"], ["L／R：前・次の人を選ぶ", "L / R: select previous / next person", "L／R：选择上一个／下一个人", "L/R: 이전/다음 사람 선택"], ["ZR：みんなにあいさつ", "ZR: greet everyone", "ZR：向大家打招呼", "ZR: 모두에게 인사"],
                ["X：物語　Y：写真　ZL：BGM", "X: story   Y: photo   ZL: BGM", "X：故事　Y：拍照　ZL：BGM", "X: 이야기  Y: 사진  ZL: BGM"], ["＋：ゲーム一覧", "+: game list", "＋：游戏列表", "+: 게임 목록"], ["−：歩くモード ⇄ メニュー操作", "−: walk mode ⇄ menu control", "−：行走模式 ⇄ 菜单操作", "−: 걷기 모드 ⇄ 메뉴 조작"]
            ].map((a) => esc(T(a))).join("<br>") + "</p></div>" +
            '<div class="row"><button type="button" data-t="pbg:fx_plaza">🌳 ' + T(["広場へ戻る", "Back to the square", "回到广场", "광장으로"]) + "</button></div>");
        keepBgm = true; watchBgm();
    };
    ["pl_hi", "pl_all", "pl_pt", "pl_col", "pl_skin", "pl_hat"].forEach((k) => {
        const o = A[k]; if(typeof o !== "function") return;
        A[k] = function(n, d){
            const r = o.apply(this, arguments), P = PBG.plaza();
            try{
                if(k === "pl_hi"){ const w = P && P.ws.find((x) => x.key === "n" + (d && d.i)); sfx("hi"); if(w) burst(w.x, w.y - 16, "heart", 7); voice("greet"); }
                else if(k === "pl_all"){ sfx("hi"); if(P) P.ws.filter((w) => w.npc).slice(0, 8).forEach((w) => burst(w.x, w.y - 16, "heart", 2)); voice("greet"); }
                else if(k === "pl_pt") sfx("nav"); else sfx("sel");
            }catch(_e){}
            return r;
        };
    });

    // ---------- はじまり／おわり ----------
    let cssDone = false;
    function css(){
        if(cssDone) return; cssDone = true; const st = document.createElement("style");
        st.textContent = ".plz-fx{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:6px 0 2px}.plz-fx button{padding:6px 10px;font-size:.82em;border-radius:10px}.plz-fxcv{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}"
            + ".plz-fxban{position:absolute;left:8px;right:8px;bottom:8px;padding:6px 10px;border-radius:10px;background:rgba(16,24,44,.88);color:#ffe9a8;font-size:.84em;text-align:center;border:1px solid rgba(255,233,168,.4);animation:plzFxIn .35s ease-out;pointer-events:none}"
            + "@keyframes plzFxIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){.plz-fxban{animation:none}}"
            + ".fx-list{display:grid;gap:6px;margin:8px 0}.fx-list button{text-align:left;padding:10px 12px;border-radius:10px;font:inherit;font-weight:700}.fx-list button[disabled]{opacity:.5}"
            + ".fx-ch{margin:8px 0}.fx-img{display:block;width:100%;max-height:260px;object-fit:cover;border-radius:12px;margin:0 0 10px}.fx-body{font-size:1.05em;line-height:1.9;margin:0 0 6px;white-space:pre-wrap}";
        document.head.appendChild(st);
    }
    function startFx(cv){
        css(); const wrap = cv.parentElement; if(!wrap) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2), ov = document.createElement("canvas"); ov.id = "plzFx"; ov.className = "plz-fxcv"; ov.width = W * dpr; ov.height = H * dpr; wrap.appendChild(ov);
        const ban = document.createElement("div"); ban.className = "plz-fxban"; ban.id = "plzFxBan"; ban.hidden = true; ban.setAttribute("role", "status"); wrap.appendChild(ban);
        const bar = document.createElement("div"); bar.className = "plz-fx"; bar.id = "plzFxBar"; bar.innerHTML = barHtml(); wrap.insertAdjacentElement("afterend", bar);
        fx = {cv: ov, c: ov.getContext("2d"), dpr, host: cv, ps: [], motes: mkMotes(), t: 0, last: performance.now(), seen: new Set(), init: false, sel: null, go: null, ban: "", banT: 0, lastArr: -9, lastArrV: -99, flash: 0, hold: {}, walk: true, stepT: 0, raf: 0};
        cv.addEventListener("pointerdown", (e) => { if(!fx) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height; ring(x, y, "#ffffff"); sfx("tap"); });
        keepBgm = false; bgmStart();
        if(!welcomed){ welcomed = true; setTimeout(() => { if(fx) voice(night() ? "night" : "welcome", true); }, 700); }
        const u = unlocked(), ps = PBG.sv().plzStory; if(ps && u <= (ps.ack || 0) && u > 0) { /* しずかに ランタンだけ */ }
        const loop = (now) => {
            const cur = document.getElementById("plzCv");
            if(!fx || !cur || cur !== fx.host){ endFx(); return; }
            fx.raf = requestAnimationFrame(loop);
            if(document.hidden){ fx.last = now; return; }
            const dt = Math.min(.06, (now - fx.last) / 1000); fx.last = now; fx.t += dt;
            try{ watch(dt); padStep(dt); drawFx(dt); }catch(_e){}
        };
        fx.raf = requestAnimationFrame((n) => { fx.last = n; loop(n); });
        PBG.fx.cur = fx;
    }
    function endFx(){
        if(fx){ cancelAnimationFrame(fx.raf); clearTimeout(fx.banT); fx = null; PBG.fx.cur = null; }
        try{ if(vAud) vAud.pause(); }catch(_e){} duck = 0;
        if(keepBgm) watchBgm(); else bgmStop();
    }
    // ひろばの canvas が あらわれたら はじめる（chat-passby-plaza.js には 手を 入れない）
    let tmo = 0;
    function check(){
        tmo = 0; const cv = document.getElementById("plzCv");
        if(cv && (!fx || fx.host !== cv)){ if(fx) endFx(); startFx(cv); }
    }
    const mo = new MutationObserver(() => { if(!tmo) tmo = setTimeout(check, 120); });
    mo.observe(document.body, {childList: true, subtree: true});
    PBG.fx = {cfg, sfx, tone: (f, d) => { if(cfg.se){ try{ tone(f, d, {type: "triangle", v: .16}); }catch(_e){} } }, voice, burst, photo, unlocked, cur: null, story: storyList, chapter, bgm: () => bg, padStep, check};
})();
