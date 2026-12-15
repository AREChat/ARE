"use strict";
// ===== ウイルス画面の「超豪華な演出」（見た目と音だけ。サーバーとは話さない）=====
//   virus.js が reveal() のあとで VXFX.start(() => 演出だけか) を呼ぶ。
//   ・はじまりの幕：黒い画面に解析ログ → 3・2・1 のカウントダウン（ゆれ・赤いフラッシュ・音・振動）→「感染開始」
//   ・そのあと：感染拡大マップ（ひろがる赤い輪）／感染率メーター／端末の情報（この端末の中で読むだけ・外には送らない）
//                ふえつづける偽の警告ウィンドウ／サイレンと心音（ミュートできる）／ときどき画面がゆれる
//   ・虫・気持ちわるい絵は 一切つかわない。「動きを減らす」設定のときは、幕・ゆれ・ウィンドウ・光を出さない
//   ・文字は日本語で DOM に入れる → i18n.js が 4 言語に置きかえる（canvas の文字だけ AREI18N.t を通す）
(function(){
    if(window.VXFX) return;
    var $ = function(id){ return document.getElementById(id); };
    var reduce = false;
    try{ reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }catch(_e){}
    var T = function(s){ try{ return window.AREI18N ? window.AREI18N.t(s) : s; }catch(_e){ return s; } };
    var started = false, stopped = false, getSoft = function(){ return true; };
    var timers = [];
    function later(fn, ms){ var id = setTimeout(fn, ms); timers.push(id); return id; }
    function el(tag, cls, txt, parent){
        var e = document.createElement(tag); if(cls) e.className = cls; if(txt != null) e.textContent = txt;
        if(parent) parent.appendChild(e); return e;
    }

    // ---------- 音：サイレン＋心音（WebAudio。ブラウザの決まりで、最初のタッチのあとに鳴りはじめる） ----------
    var ac = null, master = null, sirenTimer = 0, beatTimer = 0, muted = false;
    try{ muted = localStorage.getItem("are_vx_mute") === "1"; }catch(_e){}
    function audioInit(){
        if(ac || stopped) return;
        try{
            var AC = window.AudioContext || window.webkitAudioContext; if(!AC) return;
            ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ac.destination);
        }catch(_e){ ac = null; }
    }
    function audioResume(){ audioInit(); try{ if(ac && ac.state === "suspended") ac.resume(); }catch(_e){} }
    function beep(freq, dur, vol, type){
        if(!ac || !master || muted || ac.state !== "running") return;
        try{
            var o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime;
            o.type = type || "square"; o.frequency.value = freq;
            g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
            o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
        }catch(_e){}
    }
    function siren(){   // 2.4秒で ひと周りする 上がり下がりの音（大きすぎない）
        if(!ac || !master || muted || ac.state !== "running" || sirenTimer) return;
        try{
            var o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime;
            o.type = "sawtooth"; g.gain.value = 0.045;
            for(var i = 0; i < 40; i++){ o.frequency.setValueAtTime(i % 2 ? 560 : 920, t0 + i * 1.2); o.frequency.linearRampToValueAtTime(i % 2 ? 920 : 560, t0 + i * 1.2 + 1.1); }
            o.connect(g); g.connect(master); o.start(t0);
            sirenTimer = 1; siren.o = o; siren.g = g;
        }catch(_e){ sirenTimer = 0; }
    }
    function sirenStop(){ try{ if(siren.o){ siren.o.stop(); siren.o = null; } }catch(_e){} sirenTimer = 0; }
    function heartbeat(){
        if(beatTimer) return;
        beatTimer = setInterval(function(){ if(stopped) return; beep(58, 0.16, 0.5, "sine"); setTimeout(function(){ beep(52, 0.2, 0.35, "sine"); }, 170); }, 900);
    }
    function vibe(p){ try{ if(!muted && navigator.vibrate) navigator.vibrate(p); }catch(_e){} }
    function setMuted(m){
        muted = !!m; try{ localStorage.setItem("are_vx_mute", muted ? "1" : "0"); }catch(_e){}
        if(master) master.gain.value = muted ? 0 : 0.5;
        var b = $("vxMute"); if(b){ b.textContent = muted ? "🔇 音：切" : "🔊 音：入"; b.setAttribute("aria-pressed", muted ? "true" : "false"); }
        if(muted){ try{ navigator.vibrate && navigator.vibrate(0); }catch(_e){} }
    }

    // ---------- ゆれ・フラッシュ ----------
    function shake(ms){
        if(reduce) return; var v = $("vx"); if(!v) return;
        v.classList.add("vx-shake"); later(function(){ v.classList.remove("vx-shake"); }, ms || 420);
    }
    function flash(){
        if(reduce) return; var f = el("div", "vx-burst", null, $("vx")); later(function(){ if(f.parentNode) f.parentNode.removeChild(f); }, 600);
    }

    // ---------- はじまりの幕 ----------
    function intro(done){
        if(reduce){ done(); return; }
        var box = el("div", "vx-boot", null, document.body); box.id = "vxBoot"; box.setAttribute("aria-hidden", "true");
        var log = el("div", "vx-boot-log", null, box), big = el("div", "vx-boot-big", null, box);
        var lines = ["接続を 検出しました", "発言ログを 解析しています", "不適切な言葉を 確認しました", "▶ 「おしおきウイルス」を 起動します"];
        var ended = false;
        function end(){
            if(ended) return; ended = true;
            big.className = "vx-boot-big vx-slam"; big.textContent = "感染開始"; shake(700); flash(); beep(110, .5, .4, "sawtooth"); vibe([200, 80, 300]);
            later(function(){ box.classList.add("vx-boot-out"); later(function(){ if(box.parentNode) box.parentNode.removeChild(box); done(); }, 520); }, 760);
        }
        box.addEventListener("pointerdown", function(){ audioResume(); if(getSoft()){ ended = true; for(var i = 0; i < timers.length; i++) clearTimeout(timers[i]); timers = []; if(box.parentNode) box.parentNode.removeChild(box); done(); } });
        lines.forEach(function(s, i){ later(function(){ var l = el("div", "vx-boot-line", s, log); l.style.animationDelay = "0s"; beep(900 + i * 120, .05, .12, "square"); }, 260 + i * 430); });
        var t0 = 260 + lines.length * 430 + 200;
        [3, 2, 1].forEach(function(n, i){
            later(function(){ big.className = "vx-boot-big vx-pop"; big.textContent = String(n); void big.offsetWidth; shake(380); flash(); beep(300 - i * 40, .22, .35, "square"); vibe(90); }, t0 + i * 800);
        });
        later(end, t0 + 3 * 800);
    }

    // ---------- 本体のパーツ ----------
    function buildPanels(){
        var scan = document.querySelector(".vx-scan"), body = document.querySelector(".vx-body"); if(!scan || !body) return;
        // 感染率メーター（リング）＋感染拡大マップ
        var row = el("div", "vx-fx-row"); row.setAttribute("aria-hidden", "true");
        var gauge = el("div", "vx-gauge", null, row);
        gauge.innerHTML = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="vx-g-bg"/><circle cx="50" cy="50" r="42" class="vx-g-fg" id="vxG"/></svg><b id="vxGn">0%</b><span>感染率</span>';
        var mapw = el("div", "vx-map", null, row); var cv = el("canvas", "vx-map-cv", null, mapw); cv.id = "vxMap"; el("span", "vx-map-t", "感染拡大マップ", mapw);
        body.insertBefore(row, scan);
        // 端末の情報（この端末のなかで読むだけ）
        var info = el("div", "vx-info"); info.setAttribute("aria-hidden", "true");
        el("div", "vx-info-h", "▼ あなたの端末の情報を 読み取りました", info);
        var pf = ""; try{ pf = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || ""; }catch(_e){}
        var rows = [["画面", (screen.width || 0) + " × " + (screen.height || 0)], ["向き・言語", (navigator.language || "-") + " / " + (pf || "-")], ["時刻", new Date().toLocaleTimeString()]];
        rows.forEach(function(r){ var d = el("div", "vx-info-r", null, info); el("span", "", r[0], d); var b = el("b", "", r[1], d); b.setAttribute("data-i18n-skip", ""); });
        el("div", "vx-info-n", "※この端末の中で 表示しているだけです。外には 送られません。", info);
        body.insertBefore(info, scan.nextSibling);
        // 音のボタン
        var m = el("button", "vx-mute", "", document.body); m.type = "button"; m.id = "vxMute"; m.addEventListener("click", function(){ audioResume(); setMuted(!muted); });
        setMuted(muted);
        // 感染率メーターと地図を動かす
        var g = $("vxG"), gn = $("vxGn"), pct = 0;
        var CIRC = 2 * Math.PI * 42; if(g){ g.style.strokeDasharray = CIRC.toFixed(1); g.style.strokeDashoffset = CIRC.toFixed(1); }
        setInterval(function(){
            if(stopped) return; pct = Math.min(99, pct + Math.random() * 3.2); if(pct >= 99 && Math.random() < .08) pct = 61 + Math.random() * 20;
            if(g) g.style.strokeDashoffset = (CIRC * (1 - pct / 100)).toFixed(1); if(gn) gn.textContent = Math.floor(pct) + "%";
        }, 380);
        try{
            var ctx = cv.getContext("2d"), dots = [], rings = [], w = 0, h = 0, last = 0;
            function fit(){ w = cv.width = cv.clientWidth || 280; h = cv.height = cv.clientHeight || 120; dots = []; for(var y = 8; y < h; y += 12) for(var x = 8; x < w; x += 12) dots.push([x, y]); }
            fit(); addEventListener("resize", fit);
            (function loop(now){
                requestAnimationFrame(loop);
                if(stopped || document.hidden || now - last < 50) return; last = now;
                if(Math.random() < .09 && rings.length < 7) rings.push({ x: Math.random() * w, y: Math.random() * h, r: 0 });
                ctx.clearRect(0, 0, w, h);
                for(var i = 0; i < dots.length; i++){
                    var d = dots[i], hot = 0;
                    for(var j = 0; j < rings.length; j++){ var dx = d[0] - rings[j].x, dy = d[1] - rings[j].y; if(dx * dx + dy * dy < rings[j].r * rings[j].r) hot = 1; }
                    ctx.fillStyle = hot ? "rgba(255,70,70,.95)" : "rgba(255,150,150,.22)"; ctx.fillRect(d[0] - 1, d[1] - 1, 2, 2);
                }
                for(var k = rings.length - 1; k >= 0; k--){
                    var rg = rings[k]; rg.r += 2.4; ctx.strokeStyle = "rgba(255,230,120," + Math.max(0, .8 - rg.r / 160) + ")"; ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, 6.2832); ctx.stroke();
                    if(rg.r > 150) rings.splice(k, 1);
                }
            })(0);
        }catch(_e){ /* 地図が出なくても、警告画面は出る */ }
    }

    // 偽の警告ウィンドウ（さわれない・数に上限あり）
    var LN = window.VXLINES || {}, POP = LN.pop && LN.pop.length ? LN.pop : ["ファイルを 暗号化しています… 87%", "言葉づかい を 監視中", "ARE警察が みています"];
    function rnd(a){ return a[(Math.random() * a.length) | 0]; }
    function popups(){
        if(reduce) return;
        var n = 0, layer = el("div", "vx-pops", null, $("vx")); layer.setAttribute("aria-hidden", "true");
        (function spawn(){
            if(stopped) return;
            var w = el("div", "vx-win", null, layer), tb = el("div", "vx-win-t", null, w);
            el("span", "", "⚠ ARE", tb); el("i", "", "✕", tb); el("div", "vx-win-b", (n++ % 3 === 0) ? POP[(Math.random() * POP.length) | 0] : POP[n % POP.length], w);
            var room = Math.max(4, layer.clientWidth - w.offsetWidth - 8); w.style.left = (4 + Math.random() * room) + "px"; w.style.top = (14 + Math.random() * 62) + "%"; w.style.transform = "rotate(" + ((Math.random() * 8 - 4).toFixed(1)) + "deg)";
            beep(660, .06, .08, "square");
            while(layer.children.length > 10) layer.removeChild(layer.firstChild);
            later(spawn, 700 + Math.random() * 700);
        })();
        (function wobble(){ if(stopped) return; later(function(){ shake(320); beep(90, .25, .3, "sawtooth"); vibe(60); wobble(); }, 3800 + Math.random() * 3600); })();
    }


    // ---------- 超派手の追加演出（2026-12-15）：電光ニュース・さけびのふきだし・大見出し・ふってくる警告マーク・自爆カウントダウン ----------
    //   ※ 画面ぜんたいの 点滅は 1秒に 2回 以下（光に 敏感な人への 配慮）。「動きを減らす」設定のときは 出さない
    function ticker(){
        if(reduce || !LN.ticker) return;
        ["t", "b"].forEach(function(pos, k){
            var bar = el("div", "vx-tick " + pos, null, $("vx")); bar.setAttribute("aria-hidden", "true");
            var arr = LN.ticker.slice(), n = arr.length, out = "";
            for(var q = 0; q < n; q++){ var idx = (q * 7 + k * 11) % n; out += "　★　" + arr[idx]; }
            var span = el("span", "", out + out, bar); span.style.animationDuration = (160 + k * 40) + "s"; if(k) span.style.animationDirection = "reverse";
        });
    }
    function shouts(){
        if(reduce || !LN.shout) return;
        var layer = el("div", "vx-shouts", null, $("vx")); layer.setAttribute("aria-hidden", "true");
        (function go(){
            if(stopped) return;
            var b = el("div", "vx-shout", rnd(LN.shout), layer), side = Math.random() < .5;
            b.style.left = (side ? 2 + Math.random() * 22 : 40 + Math.random() * 22) + "%"; b.style.top = (14 + Math.random() * 70) + "%";
            b.style.transform = "rotate(" + ((Math.random() * 10 - 5).toFixed(1)) + "deg)";
            beep(520 + Math.random() * 300, .07, .09, "triangle");
            later(function(){ if(b.parentNode) b.parentNode.removeChild(b); }, 2600);
            while(layer.children.length > 4) layer.removeChild(layer.firstChild);
            later(go, 1500 + Math.random() * 900);
        })();
    }
    function banner(){
        if(reduce || !LN.big) return;
        var b = el("div", "vx-banner", null, $("vx")); b.setAttribute("aria-hidden", "true");
        var i = 0;
        (function go(){
            if(stopped) return;
            b.textContent = LN.big[i++ % LN.big.length]; b.className = "vx-banner"; void b.offsetWidth; b.className = "vx-banner vx-banner-on";
            vibe(40); later(go, 3200);
        })();
    }
    function emojiRain(){
        if(reduce) return;
        var layer = el("div", "vx-emos", null, $("vx")); layer.setAttribute("aria-hidden", "true");
        var E = ["⚠️", "🚨", "🔥", "💥", "❗", "⛔", "🆘", "💣", "🛑", "📛"];
        (function go(){
            if(stopped) return;
            if(layer.children.length < 22){
                var d = el("span", "vx-emo", rnd(E), layer); d.style.left = (Math.random() * 96) + "%"; d.style.fontSize = (18 + Math.random() * 30) + "px"; d.style.animationDuration = (3.2 + Math.random() * 3) + "s";
                later(function(){ if(d.parentNode) d.parentNode.removeChild(d); }, 6600);
            }
            later(go, 260);
        })();
    }
    function countdown(){
        var body = document.querySelector(".vx-body"), head = document.querySelector(".vx-head"); if(!body) return;
        var c = el("div", "vx-count", null, null); c.setAttribute("aria-hidden", "true");
        el("span", "", "システム 完全破壊まで", c); var t = el("b", "", "00:59", c);
        body.insertBefore(c, body.firstChild);
        var left = 59;
        (function go(){
            if(stopped) return;
            var m = ("0" + Math.floor(left / 60)).slice(-2), sec = ("0" + (left % 60)).slice(-2); t.textContent = m + ":" + sec;
            c.classList.toggle("vx-count-hot", left < 15);
            if(left < 15) beep(880, .05, .1, "square");
            left = left <= 0 ? 59 : left - 1; later(go, 1000);
        })();
    }
    function extras(){ ticker(); shouts(); banner(); emojiRain(); countdown(); }

    // ---------- おわびの 演出（ごめんなさいを 押したあと）----------
    //   大きな「ごめんなさい」が 何どもあらわれ、おわびのことば→「許しましょう」→ cb() で 次へ（ログイン画面など）
    function apology(cb, soundOk){
        var sorry = LN.sorry || ["ごめんなさい！"], forgive = LN.forgive || ["許します。"];
        stopped = true; for(var q = 0; q < timers.length; q++) clearTimeout(timers[q]); timers = [];
        sirenStop(); if(beatTimer){ clearInterval(beatTimer); beatTimer = 0; }
        ["vx-pops", "vx-shouts", "vx-emos", "vx-banner", "vx-tick"].forEach(function(c){ var n = document.querySelectorAll("." + c); for(var i = 0; i < n.length; i++) if(n[i].parentNode) n[i].parentNode.removeChild(n[i]); });
        stopped = false;
        var box = el("div", "vx-sorry", null, document.body); box.setAttribute("aria-live", "polite");
        var big = el("div", "vx-sorry-big", "", box), sub = el("div", "vx-sorry-sub", "", box), hearts = el("div", "vx-sorry-fall", null, box);
        var n = 0, total = reduce ? 6 : 14;
        var tm = setInterval(function(){ if(hearts.children.length < 40){ var h = el("span", "", rnd(["🙇", "💦", "🌸", "✨", "💮", "🙏", "⭐"]), hearts); h.style.left = (Math.random() * 96) + "%"; h.style.fontSize = (16 + Math.random() * 26) + "px"; h.style.animationDuration = (2.2 + Math.random() * 2) + "s"; } }, 140);
        (function step(){
            if(n < total){
                var line = rnd(sorry); big.textContent = line; big.className = "vx-sorry-big"; void big.offsetWidth; big.className = "vx-sorry-big vx-sorry-pop";
                sub.textContent = (n + 1) + " / " + total; beep(420 + n * 30, .12, .14, "sine"); vibe(30); n++; setTimeout(step, reduce ? 500 : 420);
            }else{
                big.className = "vx-sorry-big vx-sorry-ok"; big.textContent = rnd(forgive); sub.textContent = "";
                beep(660, .2, .2, "sine"); setTimeout(function(){ beep(880, .3, .2, "sine"); }, 180);
                setTimeout(function(){ clearInterval(tm); if(cb) cb(); }, 2600);
            }
        })();
    }

    function stop(){
        stopped = true; for(var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
        sirenStop(); if(beatTimer){ clearInterval(beatTimer); beatTimer = 0; }
        try{ if(ac) ac.close(); }catch(_e){} ac = null; try{ navigator.vibrate && navigator.vibrate(0); }catch(_e){}
        var m = $("vxMute"); if(m && m.parentNode) m.parentNode.removeChild(m);
        var l = document.querySelector(".vx-pops"); if(l && l.parentNode) l.parentNode.removeChild(l);
    }

    function start(softGetter){
        if(started) return; started = true; if(softGetter) getSoft = softGetter;
        ["pointerdown", "touchstart", "keydown"].forEach(function(t){ document.addEventListener(t, function(){ if(stopped) return; audioResume(); if(ac && ac.state === "running"){ siren(); heartbeat(); } }, true); });
        try{ audioInit(); if(ac && ac.state === "running"){ siren(); heartbeat(); } }catch(_e){}
        buildPanels();
        intro(function(){ audioResume(); if(ac && ac.state === "running"){ siren(); heartbeat(); } popups(); extras(); });
    }
    window.VXFX = { start: start, stop: stop, setMuted: setMuted, apology: apology, shake: shake, beep: beep };
})();
