"use strict";
// ===== おしおき画面（演出）=====
// ・「削除待ち」のとき（修正依頼の部屋での即アウトなど）：「ごめんなさい、申しません」を押すと、サーバー側でアカウントが完全に消えます。
// ・NG発言のあと（1回目から毎回。?warn=1）：同じ画面の「演出だけ」。数秒あとにボタンが押せるようになり、押すとチャットにもどります（アカウントは消えません）
// ・押すまでは：ページを離れる操作に確認を出す／全画面化を試みる／キー操作・右クリックを止める（ブラウザの仕様上、タブを閉じる操作そのものは止められません）
// ・閉じても、サーバー側が「削除待ち」のままなので、次にログインしたとき必ずこの画面に戻ります
(function(){
    var params = new URLSearchParams(location.search), preview = params.get("preview") === "1";
    var warn = params.get("warn") === "1", warnN = parseInt(params.get("n"), 10) || 0;
    var login = params.get("login") === "1", loginN = parseInt(params.get("n"), 10) || 0;   // ログインの失敗が多い人（ログイン前の画面から。サーバーとは 話さない）
    var other = params.get("other") === "1";   // 区分「その他」の人の不正検知（管理者が解除するまで。アカウントは消えません）
    var soft = preview || warn || login;   // 演出だけ（アカウントは消えない・画面ロックもゆるめる）。サーバーが「削除待ち」のときだけ、あとで false にもどす
    var $ = function(id){ return document.getElementById(id); };
    var done = false, locked = false;
    var client = null;

    // ★ 管理者・家族（家庭）の区分には、この画面を ぜったいに 見せない（URLを直接ひらいても、プレビューでも チャットへもどす）。
    //   確認がおわるまで 画面はかくす。この端末に前回の区分が保存されていれば、通信をまたずに すぐ もどす。
    function neverCached(){
        try{
            var uid = "";
            for(var i = 0; i < localStorage.length; i++){
                var k = localStorage.key(i);
                if(/^sb-.*-auth-token$/.test(k)){
                    var j = JSON.parse(localStorage.getItem(k) || "null");
                    uid = (j && j.user && j.user.id) || (j && j.currentSession && j.currentSession.user && j.currentSession.user.id) || uid;
                }
            }
            if(!uid) return false;
            var c = JSON.parse(localStorage.getItem("are_ui_flags_" + uid) || "null");
            return !!(c && (c.is_admin === true || c.restricted === true || c.quick === "q1"));
        }catch(_e){ return false; }
    }
    document.documentElement.style.visibility = "hidden";
    if(neverCached()){ location.replace("./chat.html"); return; }
    var showTimer = setTimeout(function(){ document.documentElement.style.visibility = ""; }, 4000);
    function reveal(){ clearTimeout(showTimer); document.documentElement.style.visibility = ""; }

    function msg(t){ $("vxMsg").textContent = t || ""; }

    // ---- 見た目の演出 ----
    var files = 0, inf = 0, tick = 0;
    var LN = window.VXLINES || {};
    var LOG = LN.log && LN.log.length ? LN.log : ["C:\\おしおき\\うざい.exe を検出","メモリ領域 0x7F3A を書きかえ中…","「ごめんなさい」が見つかりません","きょうの反省ポイント: 0","ARE警察が あなたを みています","言葉づかい.dll が こわれています","やさしさ.dat が みつかりません","感染を ひろげています…"];
    setInterval(function(){
        files += Math.floor(Math.random() * 480) + 90; inf += Math.floor(Math.random() * 17) + 2; tick++;
        $("vxFiles").textContent = files.toLocaleString("ja-JP"); $("vxInf").textContent = inf.toLocaleString("ja-JP");
        $("vxBar").style.width = Math.min(99, (tick * 3) % 140) + "%";
        var log = $("vxLog"); log.textContent += (log.textContent ? "\n" : "") + LOG[Math.floor(Math.random() * LOG.length)];
        var lines = log.textContent.split("\n"); if(lines.length > 6) log.textContent = lines.slice(-6).join("\n");
    }, 450);

    // 赤い文字の雨（0と1とHEXだけ。30fps・非表示の間は止まる・「動きを減らす」設定のときは出さない）
    (function(){
        try{
            var h1 = document.querySelector("h1"); if(h1) h1.setAttribute("data-t", h1.textContent);
            if(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
            var cv = $("vxRain"), ctx = cv && cv.getContext("2d"); if(!ctx) return;
            var chars = "01ABCDEF▮▯", cols = 0, drops = [], last = 0;
            function fit(){ cv.width = cv.clientWidth || innerWidth; cv.height = cv.clientHeight || innerHeight; cols = Math.ceil(cv.width / 16); drops = []; for(var i = 0; i < cols; i++) drops.push(Math.random() * -40); }
            fit(); addEventListener("resize", fit);
            (function tick(now){
                requestAnimationFrame(tick);
                if(document.hidden || now - last < 33) return; last = now;
                ctx.fillStyle = "rgba(20,0,0,.16)"; ctx.fillRect(0, 0, cv.width, cv.height);
                ctx.font = "14px ui-monospace,Menlo,Consolas,monospace";
                for(var i = 0; i < cols; i++){
                    ctx.fillStyle = Math.random() < .06 ? "#ffd0d0" : "#ff2a2a";
                    ctx.fillText(chars[(Math.random() * chars.length) | 0], i * 16, drops[i] * 16);
                    if(drops[i] * 16 > cv.height && Math.random() > .975) drops[i] = 0;
                    drops[i] += 1;
                }
            })(0);
        }catch(_e){ /* 雨が出なくても、警告画面は出る */ }
    })();

    // ---- 他の操作ができないようにする ----
    window.addEventListener("beforeunload", function(e){ if(done || soft) return; e.preventDefault(); e.returnValue = "ウイルスが残っています。反省して あやまるまで 閉じられません。"; return e.returnValue; });
    ["contextmenu","selectstart","dragstart","copy","cut","paste"].forEach(function(t){ document.addEventListener(t, function(e){ if(t === "selectstart" && e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName || "")) return; e.preventDefault(); }, true); });
    document.addEventListener("keydown", function(e){
        if(done || soft) return;
        var onBtn = e.target === $("vxSorry");
        if(onBtn && (e.key === "Enter" || e.key === " ")) return; // ボタンはキーボードでも押せる
        e.preventDefault(); e.stopPropagation();
    }, true);
    function goFull(){
        var d = document.documentElement;
        try{
            if(!document.fullscreenElement && d.requestFullscreen){
                d.requestFullscreen().then(function(){ if(navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(["Escape","F5","F11","KeyW","KeyT","KeyN","KeyR"]).catch(function(){}); }).catch(function(){});
            }
        }catch(_e){}
    }
    ["pointerdown","touchstart"].forEach(function(t){ document.addEventListener(t, function(){ if(!done && !soft) goFull(); }, true); });
    document.addEventListener("fullscreenchange", function(){ if(!document.fullscreenElement && !done && !soft) msg("画面を もどします。どこかを タップしてください。"); });
    document.addEventListener("visibilitychange", function(){ if(!document.hidden && !done) $("vxSorry").focus(); });

    // ---- 反省の誓い：誓いの言葉を 手で 打つまで「ごめんなさい」が 押せない（コピペ不可）。演出だけの画面（警告・ログイン失敗・プレビュー）で出す ----
    var oathOk = false, timerOk = true;
    function updateBtn(){
        var b = $("vxSorry"); if(!b) return;
        var ok = oathOk && timerOk; b.disabled = !ok;
        b.classList.toggle("vx-ready", ok);
        if(ok){ b.textContent = "ごめんなさい、申しません"; }
        else if(!oathOk){ b.textContent = "誓いの言葉を 打ってください"; }
    }
    function setupOath(){
        var OATH = LN.oath || "もう二度と絶対にウイルス画面に飛ばないようにします";
        var rn = function(a){ return a[(Math.random() * a.length) | 0]; };
        var box = document.createElement("div"); box.className = "vx-oath";
        box.innerHTML = '<h2>✍ 反省の 誓い</h2><p class="vx-oath-lead"></p><div class="vx-oath-text" id="vxOathT" data-i18n-skip></div>' +
            '<input id="vxOathIn" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="誓いの言葉" placeholder="ここに 誓いの言葉を 打つ">' +
            '<div class="vx-meter" aria-hidden="true"><i id="vxMeter"></i></div><div class="vx-meter-t" id="vxMeterT"></div><div class="vx-oath-hint" id="vxOathH" role="status"></div>';
        var btn = $("vxSorry"); btn.parentNode.insertBefore(box, btn);
        box.querySelector(".vx-oath-lead").textContent = (LN.oathLead || ["下の 誓いの言葉を 手で 打ってください。"]).join(" ");
        var inp = $("vxOathIn"), tv = $("vxOathT"), mt = $("vxMeter"), mtt = $("vxMeterT"), hh = $("vxOathH");
        var lastOk = -1, bad = false;
        function norm(x){ return String(x || "").replace(/[\s　]+/g, ""); }
        function paint(){
            var v = norm(inp.value), n = 0;
            while(n < v.length && n < OATH.length && v.charAt(n) === OATH.charAt(n)) n++;
            var html = "", i;
            for(i = 0; i < OATH.length; i++){
                var ch = OATH.charAt(i).replace(/[<>&]/g, "");
                if(i < n) html += '<span class="ok">' + ch + '</span>';
                else if(i < v.length) html += '<span class="ng">' + ch + '</span>';
                else html += '<span class="todo">' + ch + '</span>';
            }
            tv.innerHTML = html;
            var pr = n / OATH.length, M = LN.meter || ["反省ゼロ", "反省マックス"];
            mt.style.width = Math.round(pr * 100) + "%"; mtt.textContent = M[Math.min(M.length - 1, Math.floor(pr * (M.length - 1) + (pr >= 1 ? 1 : 0)))] + "（" + Math.round(pr * 100) + "%）";
            var isBad = v.length > n;
            if(isBad && !bad && LN.oathBad){ hh.textContent = rn(LN.oathBad); try{ window.VXFX && window.VXFX.shake(260); window.VXFX && window.VXFX.beep(150, .2, .3, "sawtooth"); }catch(_e){} }
            else if(!isBad && v === OATH){ hh.textContent = "誓いの言葉が そろいました。「ごめんなさい」を 押してください。"; }
            else if(!isBad && bad){ hh.textContent = "その調子です。つづけて ください。"; }
            else if(!isBad && n !== lastOk && n > 0 && LN.oathHint && n % 4 === 0){ hh.textContent = rn(LN.oathHint); }
            bad = isBad; lastOk = n;
            oathOk = (v === OATH); updateBtn();
        }
        inp.addEventListener("input", paint); inp.addEventListener("compositionend", paint);
        ["paste", "drop", "cut", "copy"].forEach(function(t){ inp.addEventListener(t, function(e){ e.preventDefault(); hh.textContent = "コピペは できません。手で 打ってください。"; }); });
        paint();
        oathOk = false; updateBtn();
    }
    function setupLogin(){
        var lead = document.querySelector(".vx-lead"), warn2 = document.querySelector(".vx-warn");
        var sc = LN.scold || {}, arr = loginN >= 10 ? sc.high : loginN >= 5 ? sc.mid : sc.low;
        if(lead) lead.innerHTML = "ログインに <b>" + (loginN || 3) + "回</b> 失敗しました。<br><b>不正アクセスの うたがい</b>で 端末を 隔離します。";
        if(warn2) warn2.innerHTML = (arr && arr.length ? arr[(Math.random() * arr.length) | 0] + "<br>" : "") + "反省して あやまるまで、ログイン画面には もどれません。";
        $("vxPrev").textContent = "（ログインの失敗が ふえるほど 来やすくなる 演出画面です。アカウントは 消えません。誓いの言葉を 打つと ログイン画面に もどれます）";
    }

    // ---- サーバーとの連携 ----
    async function init(){
        try{
            if(login){   // ログイン前：サーバーとは 話さない（管理者・家族は 前回の区分が 端末に あれば 上の neverCached で もどされる）
                reveal(); setupLogin(); setupOath(); locked = true; timerOk = false; updateBtn(); msg("");
                try{ if(window.VXFX) window.VXFX.start(function(){ return soft; }); }catch(_e){}
                setTimeout(function(){ timerOk = true; updateBtn(); try{ $("vxOathIn").focus(); }catch(_e){} }, 4500);
                return;
            }
            client = window.ARESystem.client;
            var s = await client.auth.getSession();
            if(!s.data || !s.data.session){ location.replace("./index.html"); return; }
            var r = await client.rpc("my_access");
            if(r.error) throw r.error;
            var a = r.data || {};
            if(a.admin){ done = true; location.replace("./chat.html"); return; }   // 管理者は ぜったいに この画面へ来ない（プレビューも なし）
            try{
                var pf = await client.rpc("my_ui_flags"), pd = pf.data || {};
                if(!pf.error && (pd.is_admin === true || pd.restricted === true || pd.quick === "q1")){ done = true; location.replace("./chat.html"); return; }   // 家族
            }catch(_e){ /* 取れなければ、前回の区分（neverCached）で止めている */ }
            reveal();
            try{ if(window.VXFX) window.VXFX.start(function(){ return soft; }); }catch(_e){ /* 演出が出なくても、画面は出る */ }
            if(other){
                var fr = await client.rpc("my_ui_flags");
                var fd = fr.data || {};
                if(fr.error || !(fd.virus === true && fd.other)){ location.replace("./chat.html"); return; }
                soft = true;
                var lead = document.querySelector(".vx-lead"), warn2 = document.querySelector(".vx-warn");
                if(lead) lead.innerHTML = "不正な操作を 検知しました。<br><b>「保護モード」</b>に 入ります。";
                if(warn2) warn2.innerHTML = "管理者が 解除するまで、メッセージは 送れません。<br>解除されたら「もう一度確認する」を 押してください。";
                $("vxPrev").textContent = "（区分「その他」の保護モードです。管理者が解除するまで、この画面になります。アカウントは消えません）";
                locked = true;
                $("vxSorry").textContent = "もう一度確認する"; $("vxSorry").style.animation = "none"; $("vxSorry").disabled = false; $("vxOut").hidden = false;
                msg(""); return;
            }
            if(preview){
                if(!a.admin){ location.replace("./chat.html"); return; }
                $("vxPrev").textContent = "（管理者プレビュー：ボタンを押してもアカウントは消えません）";
            }else if(a.ng_pending){
                soft = false;   // 本物（削除待ち）：これまでどおり
            }else if(warn && !a.admin){
                $("vxPrev").textContent = "（警告の演出です。これで" + (warnN || "1") + "回目です。アカウントは消えません。5回目から1分間の凍結（回数がふえるたびに2倍）、100回でアカウントが削除されます）";
            }else{
                location.replace("./chat.html"); return;
            }
            locked = true;
            if(soft){
                // 演出だけの画面：誓いの言葉を 打つ（＋警告のときは 5秒ほど 反省する）
                setupOath(); timerOk = !(warn && !preview);
                if(!timerOk){
                    var left = 5;
                    var timer = setInterval(function(){ left--; if(left <= 0){ clearInterval(timer); timerOk = true; updateBtn(); try{ $("vxOathIn").focus(); }catch(_e){} } }, 1000);
                }
                updateBtn(); msg("");
            }else{
                $("vxSorry").disabled = false; $("vxSorry").focus();
                msg("どこかを タップすると 全画面になります。");
            }
        }catch(error){
            console.error("[ARE virus]", error);
            msg("つながりません。通信を 確認して ページを 開きなおしてください。");
        }
    }
    $("vxOut").addEventListener("click", async function(){
        $("vxOut").disabled = true;
        try{ await (window.AREAuth ? window.AREAuth.logout() : client.auth.signOut()); }catch(_e){}
        location.replace("./index.html");
    });
    $("vxSorry").addEventListener("click", async function(){
        if(!locked || done) return;
        if(other){
            $("vxSorry").disabled = true; msg("確認しています…");
            try{
                var fr = await client.rpc("my_ui_flags");
                var fd = fr.data || {};
                if(!fr.error && !(fd.virus === true && fd.other)){ location.replace("./chat.html"); return; }
            }catch(_e){ /* つながらなくても、この画面のまま */ }
            msg("まだ保護モードです。管理者が解除するまでお待ちください。"); $("vxSorry").disabled = false; return;
        }
        $("vxSorry").disabled = true; msg("あやまっています…");
        try{
            if(soft){
                var dest = login ? "./login.html" : "./chat.html";
                done = true;
                if(window.VXFX && window.VXFX.apology) window.VXFX.apology(function(){ location.replace(dest); }); else location.replace(dest);
                return;
            }
            var r = await client.rpc("ng_apologize");
            if(r.error) throw r.error;
            done = true; try{ if(window.VXFX) window.VXFX.stop(); }catch(_e){}
            try{ await client.auth.signOut({scope:"local"}); }catch(_e){}
            try{ localStorage.clear(); sessionStorage.clear(); }catch(_e){}
            try{ if(document.fullscreenElement) document.exitFullscreen(); }catch(_e){}
            $("vx").hidden = true; $("vxBye").hidden = false;
            setTimeout(function(){ location.replace("./index.html"); }, 3500);
        }catch(error){
            console.error("[ARE virus]", error);
            $("vxSorry").disabled = false; msg("うまくいきませんでした。もういちど押してください。");
        }
    });
    init();
})();
