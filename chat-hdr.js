"use strict";
// ===== 上のバー（ARE のロゴの右がわ）：タブごとのボタン ＋「アプリとして追加」📲 =====
// ・ログアウトは「マイページ」だけに出します（ふだんは ほとんど使わないため）。
// ・チャット：📖 マニュアル／更新／📲 アプリ追加　　ユーザー：検索欄／更新　　投稿：更新　　その他：🔍 機能を検索　　マイページ：ログアウト
// ・ボタンの実体は、もとの場所から ここへ「移した」だけです。押したときの動きは 今までと同じです。
//   （もとの場所に 作られるボタン〈マニュアル・機能を検索〉は、作られたあとで ここへ移します）
// ・📲 は、Android の Chrome／パソコンの Chrome・Edge ではワンクリックでインストール。
//   iPhone／iPad は Apple の決まりで、ボタン1つでは追加できないため、「共有 →『ホーム画面に追加』」の手順を案内します。
const hdrSt = {tries:0, timer:0, help:false, more:false};

function hdrIsIos(){ return /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)); }
function hdrIsStandalone(){
    try{ return window.matchMedia("(display-mode: standalone)").matches || window.matchMedia("(display-mode: window-controls-overlay)").matches || navigator.standalone === true; }catch(_e){ return false; }
}

/** あとから作られるボタン（操作方法・機能を検索）を、上のバーへ うつす。まだ無ければ、少し待って もう一度 */
function hdrPlace(){
    if(!hdrSt.help){
        const a = document.getElementById("segHelpLink"), slot = document.querySelector(".ba-chats");
        if(a && slot){
            a.className = "button-secondary hdr-btn hdr-help"; a.textContent = "📖 マニュアル"; a.title = "マニュアル（使い方ガイドを開く）";
            slot.insertAdjacentElement("afterbegin", a);
            // 「📲 アプリ化」は、マニュアルの左にくるように
            const instBtn = document.getElementById("installAppButton");
            if(instBtn) slot.insertAdjacentElement("afterbegin", instBtn);
            hdrSt.help = true;
        }
    }
    if(!hdrSt.more){
        const inp = document.getElementById("moreSearch"), slot = document.querySelector(".ba-more");
        if(inp && slot){
            const wrap = inp.closest(".more-search");
            inp.placeholder = "🔍 機能を検索"; inp.title = "「その他」の機能を名前で探す（例：家計 / ゲーム / てんき）"; inp.setAttribute("aria-label", "機能を検索（その他）");
            slot.appendChild(inp); if(wrap) wrap.classList.add("hdr-moved"); hdrSt.more = true;
        }
    }
    // 「すべて／★お気に入り／🕘最近…」の切替ボタンも、検索欄のとなりへ移す
    if(!hdrSt.moreChips){
        const chips = document.getElementById("moChips"), slot = document.querySelector(".ba-more");
        if(chips && slot){
            const wrap = chips.closest(".more-search");
            slot.appendChild(chips); if(wrap) wrap.classList.add("hdr-moved"); hdrSt.moreChips = true;
        }
    }
    if(hdrSt.help && hdrSt.more && hdrSt.moreChips){ clearInterval(hdrSt.timer); hdrSt.timer = 0; }
    else if(++hdrSt.tries > 60){ clearInterval(hdrSt.timer); hdrSt.timer = 0; }   // 30秒たっても無ければ あきらめる（今までの場所のまま 使える）
}

// ---------- 📲 アプリ化 ----------
// ・チャットタブの上のバー（マニュアルの左）に出す。気になる人は設定で非表示にできる（既定はオン）
function hdrInstallPaint(){
    const b = document.getElementById("installAppButton");
    if(b) b.hidden = hdrIsStandalone() || (typeof prefGet === "function" && prefGet("are_show_install", "1") !== "1");
    const it = document.getElementById("installAppItem"); if(it) it.hidden = hdrIsStandalone();
}
function hdrPlatform(){
    const ua = navigator.userAgent;
    if(hdrIsIos()) return "ios";
    if(/Android/i.test(ua)) return /Firefox/i.test(ua) ? "android-firefox" : "android";
    if(/Edg\//.test(ua)) return "edge";
    if(/Firefox/i.test(ua)) return "firefox";
    if(/Chrome|Chromium/.test(ua)) return "chrome";
    if(/Safari/i.test(ua) && /Macintosh/.test(ua)) return "safari-mac";
    return "other";
}
function hdrGuideHtml(kind){
    const li = (arr) => '<ol class="hdr-steps">' + arr.map((t) => "<li>" + t + "</li>").join("") + "</ol>";
    const G = {
        ios: ["📲 iPhone・iPad に追加する", li(["画面の下（iPad は上）の <b>「共有」ボタン</b>（四角から矢印が出ているマーク）をタップ", "<b>「ホーム画面に追加」</b>をタップ（見つからないときは、メニューを下へスクロール）", "右上の <b>「追加」</b>をタップ"]) +
            '<div class="meta">ホーム画面に「ARE」のアイコンができます。そこから開くと、アプリのように全画面で使えて、通知も受け取れます。</div><div class="meta">※ iPhone・iPad は Apple の決まりで、ボタン1つでは追加できません（上の3つの手順が必要です）。Safari で開くのがいちばん確実です。</div>'],
        android: ["📲 Android に追加する", li(["ブラウザ（Chrome など）の右上の <b>メニュー（︙）</b>をタップ", "<b>「アプリをインストール」</b>または<b>「ホーム画面に追加」</b>をタップ", "<b>「インストール」</b>（または「追加」）をタップ"]) +
            '<div class="meta">もしメニューに出てこないときは、Chrome で開き直してから、もう一度ためしてください。</div>'],
        "android-firefox": ["📲 Android（Firefox）に追加する", li(["右上の <b>メニュー（︙）</b>をタップ", "<b>「インストール」</b>をタップ"]) + '<div class="meta">出てこないときは、Chrome で開くと、ボタン1つで追加できます。</div>'],
        chrome: ["📲 パソコン（Chrome）に追加する", li(["アドレスバーの右はしの <b>「インストール」マーク</b>（画面に下向き矢印のアイコン）をクリック", "<b>「インストール」</b>をクリック"]) +
            '<div class="meta">マークが見つからないときは、右上のメニュー（︙）→「キャスト、保存、共有」→「ページをアプリとしてインストール」を選んでください。デスクトップとスタートメニューに「ARE」ができます。</div>'],
        edge: ["📲 パソコン（Edge）に追加する", li(["右上の <b>メニュー（…）</b>をクリック", "<b>「アプリ」</b> → <b>「このサイトをアプリとしてインストール」</b>をクリック", "<b>「インストール」</b>をクリック"])],
        "safari-mac": ["📲 Mac（Safari）に追加する", li(["画面上の <b>「ファイル」</b>メニューをクリック", "<b>「Dock に追加」</b>をクリック"])],
        firefox: ["📲 パソコンで追加するには", '<div class="meta">Firefox（パソコン版）には、アプリとして追加する機能がありません。<b>Chrome または Edge</b> で開くと、ワンクリックで追加できます。</div>'],
        other: ["📲 アプリとして追加する", '<div class="meta">お使いのブラウザのメニューから「アプリをインストール」「ホーム画面に追加」を探してください。<br>Android・パソコンは <b>Chrome または Edge</b>、iPhone・iPad は <b>Safari</b> がおすすめです。</div>']
    };
    const g = G[kind] || G.other;
    return '<div id="hdrInstallSheet"><h3 style="margin:0">' + g[0] + '</h3>' + g[1] + '<div class="row"><button type="button" class="button-secondary" data-pm="close">閉じる</button></div></div>';
}
// ---------- 🚀 電源を入れたら 自動で開く（スタートアップ登録の案内） ----------
// ・ウェブアプリが 自分で「パソコン／スマホの 起動時に 開く」設定を 入れる方法は、いまの ブラウザ・OS には ありません（Chrome の公式にも 開発者向けの設定は なし）。
//   なので「その端末の 持ち主が 1回だけ 設定する」手順を、端末ごとに ていねいに 出す。いちばん かんたんな 順に ならべる。
function hdrOs(){
    const ua = navigator.userAgent;
    if(hdrIsIos()) return "ios";
    if(/Android/i.test(ua)) return "android";
    if(/Windows/i.test(ua)) return "win";
    if(/Macintosh|Mac OS X/i.test(ua)) return "mac";
    if(/CrOS/i.test(ua)) return "cros";
    if(/Linux/i.test(ua)) return "linux";
    return "other";
}
function hdrStartupHtml(os){
    const li = (arr) => '<ol class="hdr-steps">' + arr.map((t) => "<li>" + t + "</li>").join("") + "</ol>";
    const edge = /Edg\//.test(navigator.userAgent), apps = edge ? "edge://apps" : "chrome://apps";
    const note = '<div class="meta">※ 設定は、その端末で 1回だけ。つぎからは 電源を入れて ログインすると、ARE が 自動で ひらきます。</div>';
    const need = "先に <b>「📲 アプリ化」</b>で ARE をインストールします（まだなら、その他 → 📲 アプリ化）";
    const G = {
        win: ["🚀 Windows：電源を入れたら ARE を自動で開く", li([need,
            "<b>かんたん（Chrome・Edge）</b>：アドレスバーに <b>" + apps + "</b> と入れて Enter → 「ARE」を<b>右クリック</b> → <b>「ログイン時にアプリを起動」</b>（英語表示は “Start app when you sign in”）にチェック",
            "<b>うまくいかないとき</b>：キーボードの <b>Windows キー ＋ R</b> → <b>shell:startup</b> と入れて Enter → 開いた フォルダに、デスクトップの「ARE」アイコンを <b>Alt を押しながらドラッグ</b>（ショートカットが入ります）"]) + note],
        mac: ["🚀 Mac：電源を入れたら ARE を自動で開く", li([need,
            "Finder で <b>「アプリケーション」→「Chrome アプリ」</b>（Edge は「Edge アプリ」）にある「ARE」を、Dock に ドラッグ",
            "Dock の「ARE」を<b>右クリック</b> → <b>「オプション」→「ログイン時に開く」</b>にチェック",
            "（別の方法）<b>システム設定 → 一般 → ログイン項目</b> の「＋」から「ARE」を足す"]) + note],
        linux: ["🚀 Linux：電源を入れたら ARE を自動で開く", li([need, "Chrome・Edge の <b>" + apps + "</b> で「ARE」を右クリック →「ログイン時にアプリを起動」にチェック",
            "出てこないときは、お使いの デスクトップの「自動起動するアプリ」に、ARE の ショートカットを 足してください"]) + note],
        cros: ["🚀 Chromebook：ログインしたら ARE を自動で開く", li([need, "ランチャーで「ARE」を右クリック →「ピン留め」をして、<b>設定 → ログイン時に開くアプリ</b>（機種により「起動時の動作」）に ARE を足す"]) + note],
        android: ["🚀 Android：電源を入れたら ARE を開く", '<div class="meta"><b>Android は、電源を入れたとき ウェブアプリを自動で開く仕組みが ありません</b>（OS の決まりで、アプリの側からは できません）。そのかわりに、つぎの方法が 使えます。</div>' +
            li(["<b>通知で すぐ開く</b>：「その他 → 通知」を オンに すると、新着が来たとき 通知から ワンタップで 開けます（電源を入れた あとも 届きます）",
                "<b>定型操作で 自動で開く</b>：お使いの 機種の <b>「定型モード／ルーティン」</b>（Samsung：モードとルーティン、Pixel：Google アシスタントの定型アクション など）で、「<b>充電器をつないだとき・朝の時刻・Wi‑Fi につながったとき</b>」→「アプリを開く」→「ARE」を えらぶ",
                "ホーム画面の <b>いちばん 下の段</b>に ARE を置くと、電源を入れて すぐ 1タップで 開けます"]) + '<div class="meta">※ 先に「📲 アプリ化」で ホーム画面に ARE を追加してください。</div>'],
        ios: ["🚀 iPhone・iPad：電源を入れたら ARE を開く", '<div class="meta"><b>iPhone・iPad は、電源を入れたとき アプリを自動で開く仕組みが ありません</b>（Apple の決まり）。かわりに「ショートカット」の オートメーションで、ほかの きっかけで 自動で開けます。</div>' +
            li(["先に <b>「📲 アプリ化」</b>で ホーム画面に ARE を追加（共有 →「ホーム画面に追加」）", "<b>「ショートカット」アプリ → オートメーション → ＋ → 新規オートメーション</b>",
                "きっかけを えらぶ：<b>「充電器」「アラーム」「時刻」「Wi‑Fi」</b>など（朝の「起床」や「充電器につないだとき」が おすすめ）",
                "「<b>アプリを開く</b>」→「<b>ARE</b>」を えらぶ →「<b>実行の前に尋ねる</b>」を オフにして 完了"]) + '<div class="meta">※ 機種や iOS の版で 名前が ちがうことが あります。</div>'],
        other: ["🚀 電源を入れたら ARE を開く", '<div class="meta">パソコンの <b>Chrome・Edge</b> で ARE を インストールしてから、<b>chrome://apps</b>（Edge は <b>edge://apps</b>）で「ARE」を右クリック →「ログイン時にアプリを起動」を えらんでください。スマホは、「定型操作／ショートカット」で 「アプリを開く」を 設定できます。</div>']
    };
    const g = G[os] || G.other;
    return '<div id="hdrInstallSheet"><h3 style="margin:0">' + g[0] + '</h3>' + g[1] + '<div class="row"><button type="button" class="button-secondary" data-pm="close">閉じる</button></div></div>';
}
function hdrStartupClick(){ openSheet(hdrStartupHtml(hdrOs())); }

// ===== パスワードを変える（ログアウトしないで、その他タブから）=====
// 本人確認：ログインID＋今のパスワードで、ログインの関数に問い合わせる（セッションは そのまま。別のアカウントなら 止める）。そのあと 認証の updateUser で 新しいパスワードに変える。
function hdrPwProblem(p){
    p = String(p || "");
    if(window.AREPasswordPolicy && window.AREPasswordPolicy.problem) return window.AREPasswordPolicy.problem(p);
    if(p.length < 8) return "パスワードは8文字以上にしてください。";
    if(p.length > 72) return "パスワードは72文字以内にしてください。";
    if(!/[A-Z]/.test(p)) return "パスワードに大文字（A〜Z）を1文字以上含めてください。";
    if(!/[a-z]/.test(p)) return "パスワードに小文字（a〜z）を1文字以上含めてください。";
    if(!/[0-9]|[^A-Za-z0-9]/.test(p)) return "パスワードに数字または記号を1文字以上含めてください。";
    return null;
}
function hdrJwtSub(tok){
    try{ const b = String(tok || "").split(".")[1].replace(/-/g, "+").replace(/_/g, "/"); return JSON.parse(decodeURIComponent(escape(atob(b + "===".slice((b.length + 3) % 4))))).sub || ""; }catch(_e){ return ""; }
}
function hdrPasswordClick(){
    const u = state.user || {};
    if(u.is_anonymous || (u.user_metadata && u.user_metadata.guest === true)){ showToast("お試しアカウントには パスワードがありません。登録すると パスワードを決められます。"); return; }
    openSheet('<h3 style="margin:0">🔑 パスワードを変える</h3>' +
        '<div class="meta">ログアウトしなくても 変えられます。まず 本人かどうかを たしかめるため、ログインIDと「今の」パスワードを 入れてください。</div>' +
        '<label for="pwId">ログインID</label><input id="pwId" type="text" maxlength="50" autocomplete="username" autocapitalize="off" spellcheck="false">' +
        '<label for="pwOld">今のパスワード</label><input id="pwOld" type="password" autocomplete="current-password">' +
        '<label for="pwNew">新しいパスワード</label><input id="pwNew" type="password" autocomplete="new-password">' +
        '<div class="meta">8〜72文字・大文字・小文字・数字か記号を それぞれ1文字以上</div>' +
        '<label for="pwNew2">新しいパスワード（もう一度）</label><input id="pwNew2" type="password" autocomplete="new-password">' +
        '<label style="display:flex;gap:6px;align-items:center"><input id="pwShow" type="checkbox"> パスワードを表示する</label>' +
        '<div id="pwMsg" class="meta" role="alert" style="min-height:1.4em"></div>' +
        '<div class="row"><button type="button" class="button-secondary" data-pm="close">キャンセル</button><button type="button" class="button" id="pwGo">パスワードを変える</button></div>');
    const g = (id) => document.getElementById(id), msg = (t) => { const m = g("pwMsg"); if(m) m.textContent = t; };
    g("pwShow").addEventListener("change", () => { const t = g("pwShow").checked ? "text" : "password"; ["pwOld", "pwNew", "pwNew2"].forEach((id) => { g(id).type = t; }); });
    const go = g("pwGo");
    go.addEventListener("click", async () => {
        const id = g("pwId").value.trim(), oldP = g("pwOld").value, n1 = g("pwNew").value, n2 = g("pwNew2").value;
        if(!id || !oldP){ msg("ログインIDと、今のパスワードを 入れてください。"); return; }
        const prob = hdrPwProblem(n1); if(prob){ msg(prob); return; }
        if(n1 !== n2){ msg("新しいパスワードが 2回で ちがっています。"); return; }
        if(n1 === oldP){ msg("今のパスワードと ちがうものに してください。"); return; }
        go.disabled = true; msg("たしかめています…");
        try{
            const sys = window.ARESystem, cfg = sys.getConfig();
            const r = await sys.callFunction(cfg.functions.login, {loginId: id, password: oldP});
            const sub = hdrJwtSub(r && (r.accessToken || r.access_token));
            if(!sub) throw new Error("本人確認の返事が読めませんでした。もう一度ためしてください。");
            if(!state.user || sub !== state.user.id) throw new Error("そのログインIDは、いま ログインしているアカウントのものではありません。");
            msg("変えています…");
            const up = await sys.client.auth.updateUser({password: n1});
            if(up.error) throw up.error;
            ["pwOld", "pwNew", "pwNew2"].forEach((x) => { g(x).value = ""; });
            showToast("パスワードを変えました。つぎのログインから 新しいパスワードを使ってください。");
            closeSheet();
        }catch(error){
            let t = String((error && error.message) || error || "");
            if(/same|different from the old/i.test(t)) t = "今のパスワードと ちがうものに してください。";
            else if(/weak|short|at least/i.test(t)) t = "このパスワードは 使えません。もっと長く、複雑にしてください。";
            else if(/reauth|nonce/i.test(t)) t = "安全のため、いちど ログインし直してから もう一度 ためしてください。";
            msg(t || "変えられませんでした。しばらくして もう一度ためしてください。");
            go.disabled = false;
        }
    });
    setTimeout(() => { try{ g("pwId").focus(); }catch(_e){} }, 50);
}


async function hdrInstallClick(){
    const ev = window.__areInstallEvent || (typeof feat !== "undefined" && feat.push && feat.push.installEvent) || null;
    if(ev){
        // ワンクリックでインストール（Android の Chrome／パソコンの Chrome・Edge）
        try{
            ev.prompt();
            const r = await ev.userChoice;
            window.__areInstallEvent = null; if(typeof feat !== "undefined" && feat.push) feat.push.installEvent = null;
            if(r && r.outcome === "accepted"){ showToast("アプリとして追加しました。ホーム画面（パソコンはデスクトップ）の「ARE」から開けます。電源を入れたら自動で開く設定は、その他 → 🚀 から。"); hdrInstallPaint(); }
            return;
        }catch(_e){ /* 一度使った合図などで失敗したら、手順の案内を出す */ }
    }
    openSheet(hdrGuideHtml(hdrPlatform()));
}

// ---------- 📲 アプリ化の「強制」表示 ----------
// ・管理者以外の全員に、ARE を開いた（ログインした）直後、「アプリ化」を押すまで 先へ進めない全画面の案内を出す
// ・「アプリ化」を押した回数（この端末）が 3回に なるまでは、開くたびに出す。3回以上押したら、もう強制しない
// ・すでにアプリとして開いている（ホーム画面から起動）ときは出さない
// ・iPhone／iPad：Apple の決まりで、ボタン1つでは追加できないので、「共有 → ホーム画面に追加」の手順を出す（Safari がいちばん確実）
// ・Android：Chrome のインストール画面を出す（出せないときは、メニューからの手順）
// ・LINE／Instagram などの「アプリ内ブラウザ」では追加できないので、ブラウザで開き直す案内（リンクのコピー）を出す
const HDR_FORCE_KEY = "are_install_taps";
function hdrForceTaps(){ try{ return parseInt(localStorage.getItem(HDR_FORCE_KEY) || "0", 10) || 0; }catch(_e){ return 0; } }
function hdrInAppBrowser(){ return /(Line\/|FBAN|FBAV|Instagram|MicroMessenger|Twitter|TikTok|Snapchat|; wv\))/i.test(navigator.userAgent); }
function hdrForceClose(){ const o = document.getElementById("hdrForce"); if(o) o.remove(); }
function hdrForceCss(){
    if(document.getElementById("hdrForceCss")) return;
    const css = document.createElement("style"); css.id = "hdrForceCss";
    css.textContent = "#hdrForce{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(6,10,22,.94);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}" +
        "#hdrForce .hf-box{max-width:420px;width:100%;box-sizing:border-box;padding:26px 22px;border-radius:20px;background:var(--panel,#121a33);border:1px solid var(--line,#2a3558);text-align:center;color:var(--text,#fff)}" +
        "#hdrForce h2{margin:10px 0 8px;font-size:20px}#hdrForce p{margin:6px 0;line-height:1.6}#hdrForce .hf-big{width:100%;min-height:56px;margin-top:16px;font-size:18px;font-weight:800;border-radius:14px}" +
        "#hdrForce .meta{margin-top:10px;font-size:12px}#hdrForce .hf-steps{text-align:left;margin:12px 0 0;padding-left:22px;line-height:1.7;font-size:14px}";
    document.head.appendChild(css);
}
function hdrForceShow(){
    if(document.getElementById("hdrForce")) return;
    if(hdrIsStandalone() || hdrForceTaps() >= 3) return;
    if(typeof feat !== "undefined" && feat.isAdmin) return;
    let cachedAdmin = "0"; try{ cachedAdmin = localStorage.getItem("are_is_admin_ui") || "0"; }catch(_e){}
    if(cachedAdmin === "1") return;
    hdrForceCss();
    const plat = hdrPlatform(), ios = plat === "ios", inapp = hdrInAppBrowser();
    const o = document.createElement("div"); o.id = "hdrForce"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "アプリ化のお願い");
    let hint, btn;
    if(inapp){
        hint = '<p><b>いまのブラウザ（アプリ内ブラウザ）では、アプリ化できません。</b></p><p>' + (ios ? 'Safari' : 'Chrome') + ' で開き直してください。下のボタンでリンクをコピーして、' + (ios ? 'Safari' : 'Chrome') + ' のアドレス欄に貼りつけると開けます。</p>';
        btn = '<button type="button" class="button hf-big" id="hdrForceCopy">🔗 リンクをコピー</button><button type="button" class="button-secondary hf-big" id="hdrForceLater" style="min-height:44px;font-size:14px;font-weight:600">あとで</button>';
    }else if(ios){
        hint = '<p>ホーム画面にアイコンができて、アプリのように すぐ開けます。通知も受け取れます。</p><ol class="hf-steps"><li>画面の下（iPad は上）の <b>共有ボタン</b>（四角に矢印）</li><li><b>「ホーム画面に追加」</b></li><li>右上の <b>「追加」</b></li></ol>';
        btn = '<button type="button" class="button hf-big" id="hdrForceBtn">📲 アプリ化する（手順を見る）</button>';
    }else{
        hint = '<p>ホーム画面（パソコンはデスクトップ）にアイコンができて、アプリのように すぐ開けます。通知も受け取れます。</p>';
        btn = '<button type="button" class="button hf-big" id="hdrForceBtn">📲 アプリ化する</button>';
    }
    o.innerHTML = '<div class="hf-box"><div style="font-size:52px" aria-hidden="true">📲</div><h2>ARE を「アプリ化」しましょう</h2>' + hint + btn +
        '<div class="meta">' + (inapp ? "" : "「アプリ化する」を押すと、先へ進めます。") + '</div></div>';
    document.body.appendChild(o);
    const go = o.querySelector("#hdrForceBtn");
    if(go) go.addEventListener("click", () => {
        try{ localStorage.setItem(HDR_FORCE_KEY, String(hdrForceTaps() + 1)); }catch(_e){}
        hdrForceClose();
        if(typeof runTool === "function") runTool(hdrInstallClick); else hdrInstallClick();
    });
    const cp = o.querySelector("#hdrForceCopy");
    if(cp) cp.addEventListener("click", async () => {
        const url = location.origin + location.pathname.replace(/[^/]*$/, "") + "index.html";
        try{ await navigator.clipboard.writeText(url); showToast("リンクをコピーしました。" + (ios ? "Safari" : "Chrome") + " に貼りつけて開いてください。"); }
        catch(_e){ window.prompt("このリンクをコピーして、" + (ios ? "Safari" : "Chrome") + " で開いてください。", url); }
    });
    const later = o.querySelector("#hdrForceLater"); if(later) later.addEventListener("click", hdrForceClose);
    window.addEventListener("are-installed", hdrForceClose, {once:true});   // 追加できたら、すぐ閉じる
    // 管理者だとわかったら、すぐ消す（管理者かどうかは、サーバーに聞くので すこし遅れてわかる）
    let n = 0; const t = setInterval(() => { if((typeof feat !== "undefined" && feat.isAdmin) || ++n > 20){ clearInterval(t); if(typeof feat !== "undefined" && feat.isAdmin) hdrForceClose(); } }, 500);
}

/** スマホ幅：会話の上の小さなボタン（画面サイズ・検索・ブロック・通知・名前変更など）は 最初は隠して、「⋯」で出す */
function hdrInitDots(){
    const head = document.querySelector(".chat-header"), person = head && head.querySelector(".person-text");
    if(!head || !person || document.getElementById("hdrMoreBtn")) return;
    const b = document.createElement("button");
    b.type = "button"; b.id = "hdrMoreBtn"; b.className = "button-secondary hdr-dots"; b.textContent = "⋯";
    b.title = "そのほかのボタン（画面サイズ・検索・名前変更など）"; b.setAttribute("aria-label", "そのほかのボタンを出す・かくす"); b.setAttribute("aria-expanded", "false");
    person.insertAdjacentElement("afterend", b);
    const set = (on) => { head.classList.toggle("hdr-open", on); b.setAttribute("aria-expanded", on ? "true" : "false"); };
    b.addEventListener("click", () => set(!head.classList.contains("hdr-open")));
    // 別の相手のチャットを開いたら、また かくす
    const t = document.getElementById("chatTitle");
    if(t && window.MutationObserver) new MutationObserver(() => set(false)).observe(t, {childList: true, characterData: true, subtree: true});
}

function initHdr(){
    hdrInitDots();
    const css = document.createElement("style");
    css.textContent = "#hdrInstallSheet .hdr-steps{margin:10px 0 6px;padding-left:22px;line-height:1.7}#hdrInstallSheet .hdr-steps li{margin:4px 0}#hdrInstallSheet .meta{margin:6px 0}";
    document.head.appendChild(css);
    const su = document.getElementById("startupAppItem");
    if(su) su.addEventListener("click", () => runTool ? runTool(hdrStartupClick) : hdrStartupClick());
    const pw = document.getElementById("passwordItem");
    if(pw) pw.addEventListener("click", () => runTool ? runTool(hdrPasswordClick) : hdrPasswordClick());
    const b = document.getElementById("installAppButton"), it = document.getElementById("installAppItem");
    if(it) it.addEventListener("click", () => runTool ? runTool(hdrInstallClick) : hdrInstallClick());
    if(b || it){
        if(b) b.addEventListener("click", () => runTool ? runTool(hdrInstallClick) : hdrInstallClick());
        hdrInstallPaint();
        try{ window.matchMedia("(display-mode: standalone)").addEventListener("change", hdrInstallPaint); }catch(_e){ /* 古いブラウザ */ }
        window.addEventListener("are-installed", hdrInstallPaint);
        window.addEventListener("appinstalled", hdrInstallPaint);
        // 早取りした合図を、通知の設定画面（chat-push.js）とも 共有する
        if(window.__areInstallEvent && typeof feat !== "undefined" && feat.push && !feat.push.installEvent) feat.push.installEvent = window.__areInstallEvent;
        window.addEventListener("are-install-ready", () => { if(typeof feat !== "undefined" && feat.push && !feat.push.installEvent) feat.push.installEvent = window.__areInstallEvent; });
    }
    hdrPlace();
    if(!(hdrSt.help && hdrSt.more && hdrSt.moreChips)) hdrSt.timer = setInterval(hdrPlace, 500);
    setTimeout(hdrForceShow, 1200);   // 開いた（ログインした）直後に、アプリ化の案内を出す（管理者は除く）
}
