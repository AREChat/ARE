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

// ---- 「電源を入れたら自動で開く」の 手順（日本語以外）。 日本語は 上の hdrStartupHtml ----
const HDR_SU = {
    en: {
        need: "First install ARE with <b>“📲 Install app”</b> (if not yet: More → 📲 Install app)",
        note: "※ You only set this once per device. From then on, ARE opens by itself when you turn on and sign in.", close: "Close",
        win: ["🚀 Windows: open ARE automatically at startup", [
            "<b>Easy way (Chrome / Edge)</b>: type <b>{APPS}</b> in the address bar and press Enter → <b>right-click</b> “ARE” → check <b>“Start app when you sign in”</b>",
            "<b>If that doesn't work</b>: press <b>Windows key + R</b> → type <b>shell:startup</b> and press Enter → <b>hold Alt and drag</b> the desktop “ARE” icon into the folder that opens (this makes a shortcut)"]],
        mac: ["🚀 Mac: open ARE automatically at startup", [
            "In Finder, open <b>Applications → Chrome Apps</b> (Edge: “Edge Apps”) and drag “ARE” to the Dock",
            "<b>Right-click</b> “ARE” in the Dock → <b>Options → Open at Login</b>",
            "(Another way) <b>System Settings → General → Login Items</b> → “＋” → add “ARE”"]],
        linux: ["🚀 Linux: open ARE automatically at startup", [
            "In Chrome / Edge, open <b>{APPS}</b>, right-click “ARE” and check “Start app when you sign in”",
            "If it doesn't appear, add an ARE shortcut to your desktop's “Startup Applications”"]],
        cros: ["🚀 Chromebook: open ARE automatically at sign-in", [
            "Right-click “ARE” in the launcher → “Pin”, then add ARE under <b>Settings → Apps to open at login</b> (on some models “On startup”)"]],
        android: ["🚀 Android: open ARE after turning on", "<b>Android has no way to open a web app automatically at power-on</b> (an OS rule; apps can't do it). These work instead:",
            ["<b>Open from a notification</b>: turn on “More → Notifications” and tap the notification when something new arrives (they arrive after power-on too)",
             "<b>Open with a routine</b>: in your phone's <b>Modes/Routines</b> (Samsung: Modes and Routines; Pixel: Google Assistant routines, etc.), choose a trigger such as <b>plugging in the charger, a morning time, or connecting to Wi‑Fi</b> → “Open app” → “ARE”",
             "Put ARE on the <b>bottom row</b> of your home screen to open it with one tap right after power-on"], "※ First add ARE to the home screen with “📲 Install app”."],
        ios: ["🚀 iPhone / iPad: open ARE after turning on", "<b>iPhone / iPad has no way to open an app automatically at power-on</b> (Apple's rule). Instead, a Shortcuts automation can open it on other triggers.",
            ["First add ARE to the home screen with <b>“📲 Install app”</b> (Share → “Add to Home Screen”)", "<b>Shortcuts app → Automation → ＋ → New Automation</b>",
             "Pick a trigger: <b>Charger, Alarm, Time of Day, Wi‑Fi</b>, etc. (waking up in the morning or plugging in the charger works well)",
             "Choose “<b>Open App</b>” → “<b>ARE</b>” → turn off “<b>Ask Before Running</b>” and finish"], "※ Names may differ by model and iOS version."],
        other: ["🚀 Open ARE when you turn on your device", "Install ARE from <b>Chrome / Edge</b> on a computer, then open <b>chrome://apps</b> (Edge: <b>edge://apps</b>), right-click “ARE” and choose “Start app when you sign in”. On phones, set “Open app” in a routine / Shortcuts automation."]
    },
    zh: {
        need: "请先用<b>“📲 安装应用”</b>安装 ARE（还没装：更多 → 📲 安装应用）",
        note: "※ 每台设备只需设置一次。之后开机并登录时，ARE 会自动打开。", close: "关闭",
        win: ["🚀 Windows：开机后自动打开 ARE", [
            "<b>简单方法（Chrome / Edge）</b>：在地址栏输入 <b>{APPS}</b> 并回车 → <b>右键</b>点击“ARE” → 勾选<b>“登录时启动应用”</b>（英文界面为 “Start app when you sign in”）",
            "<b>不行的话</b>：按 <b>Windows 键 + R</b> → 输入 <b>shell:startup</b> 并回车 → 在打开的文件夹中，<b>按住 Alt 拖入</b>桌面上的“ARE”图标（会生成快捷方式）"]],
        mac: ["🚀 Mac：开机后自动打开 ARE", [
            "在访达中打开<b>“应用程序”→“Chrome 应用”</b>（Edge 为“Edge 应用”），把“ARE”拖到 Dock",
            "在 Dock 中<b>右键</b>“ARE” → <b>“选项”→“登录时打开”</b>",
            "（另一种方法）<b>系统设置 → 通用 → 登录项</b> → 点“＋”添加“ARE”"]],
        linux: ["🚀 Linux：开机后自动打开 ARE", [
            "在 Chrome / Edge 打开 <b>{APPS}</b>，右键“ARE” → 勾选“登录时启动应用”",
            "若没有该选项，请把 ARE 的快捷方式添加到桌面的“开机启动应用”中"]],
        cros: ["🚀 Chromebook：登录后自动打开 ARE", [
            "在启动器中右键“ARE” →“固定”，再把 ARE 添加到<b>设置 → 登录时打开的应用</b>（部分机型为“启动时”）"]],
        android: ["🚀 Android：开机后打开 ARE", "<b>Android 没有开机时自动打开网页应用的机制</b>（系统规定，应用无法做到）。可改用以下方法：",
            ["<b>通过通知快速打开</b>：开启“更多 → 通知”，有新消息时点通知即可打开（开机后同样会收到）",
             "<b>用例行程序自动打开</b>：在手机的<b>“模式/例行程序”</b>（Samsung：模式和例程；Pixel：Google 助理例程等）中，选择<b>接上充电器、早晨的时间、连上 Wi‑Fi</b> 等触发条件 →“打开应用”→“ARE”",
             "把 ARE 放在主屏幕<b>最下面一排</b>，开机后一点就能打开"], "※ 请先用“📲 安装应用”把 ARE 添加到主屏幕。"],
        ios: ["🚀 iPhone / iPad：开机后打开 ARE", "<b>iPhone / iPad 没有开机时自动打开应用的机制</b>（Apple 的规定）。不过可以用“快捷指令”的自动化，在其他时机自动打开。",
            ["请先用<b>“📲 安装应用”</b>把 ARE 添加到主屏幕（分享 →“添加到主屏幕”）", "<b>“快捷指令”App → 自动化 → ＋ → 新建自动化</b>",
             "选择触发条件：<b>“充电器”“闹钟”“时间”“Wi‑Fi”</b>等（推荐早晨“起床”或“接上充电器”）",
             "选择“<b>打开 App</b>”→“<b>ARE</b>”→ 关闭“<b>运行前询问</b>”并完成"], "※ 名称可能因机型和 iOS 版本而异。"],
        other: ["🚀 开机后打开 ARE", "请先在电脑的 <b>Chrome / Edge</b> 中安装 ARE，然后打开 <b>chrome://apps</b>（Edge 为 <b>edge://apps</b>），右键“ARE”并选择“登录时启动应用”。手机请在例行程序/快捷指令中设置“打开应用”。"]
    },
    ko: {
        need: "먼저 <b>“📲 앱 설치”</b>로 ARE를 설치하세요 (아직이면: 더보기 → 📲 앱 설치)",
        note: "※ 설정은 기기마다 한 번만 하면 돼요. 그 뒤로는 전원을 켜고 로그인하면 ARE가 자동으로 열려요.", close: "닫기",
        win: ["🚀 Windows: 전원을 켜면 ARE 자동으로 열기", [
            "<b>간단한 방법 (Chrome · Edge)</b>: 주소창에 <b>{APPS}</b> 입력 후 Enter → “ARE”를 <b>오른쪽 클릭</b> → <b>“로그인 시 앱 시작”</b> 체크 (영어 표시는 “Start app when you sign in”)",
            "<b>안 될 때</b>: <b>Windows 키 + R</b> → <b>shell:startup</b> 입력 후 Enter → 열린 폴더에 바탕화면의 “ARE” 아이콘을 <b>Alt를 누른 채 드래그</b> (바로가기가 만들어져요)"]],
        mac: ["🚀 Mac: 전원을 켜면 ARE 자동으로 열기", [
            "Finder에서 <b>“응용 프로그램”→“Chrome 앱”</b> (Edge는 “Edge 앱”)에 있는 “ARE”를 Dock으로 드래그",
            "Dock의 “ARE”를 <b>오른쪽 클릭</b> → <b>“옵션”→“로그인 시 열기”</b> 체크",
            "(다른 방법) <b>시스템 설정 → 일반 → 로그인 항목</b>에서 “＋”로 “ARE” 추가"]],
        linux: ["🚀 Linux: 전원을 켜면 ARE 자동으로 열기", [
            "Chrome · Edge의 <b>{APPS}</b>에서 “ARE”를 오른쪽 클릭 → “로그인 시 앱 시작” 체크",
            "나타나지 않으면, 데스크톱의 “시작 프로그램”에 ARE 바로가기를 추가하세요"]],
        cros: ["🚀 Chromebook: 로그인하면 ARE 자동으로 열기", [
            "런처에서 “ARE”를 오른쪽 클릭 →“고정”한 뒤, <b>설정 → 로그인 시 열 앱</b>(기종에 따라 “시작 시 동작”)에 ARE를 추가"]],
        android: ["🚀 Android: 전원을 켜면 ARE 열기", "<b>Android는 전원을 켤 때 웹앱을 자동으로 여는 기능이 없어요</b> (OS 규칙이라 앱에서는 할 수 없어요). 대신 아래 방법을 쓸 수 있어요:",
            ["<b>알림으로 바로 열기</b>: “더보기 → 알림”을 켜면 새 소식이 올 때 알림을 눌러 열 수 있어요 (전원을 켠 뒤에도 와요)",
             "<b>루틴으로 자동 열기</b>: 기기의 <b>“모드/루틴”</b>(Samsung: 모드 및 루틴, Pixel: Google 어시스턴트 루틴 등)에서 <b>충전기 연결, 아침 시간, Wi‑Fi 연결</b> 등을 조건으로 → “앱 열기” → “ARE” 선택",
             "홈 화면의 <b>맨 아래 줄</b>에 ARE를 두면 전원을 켠 직후 한 번 눌러 열 수 있어요"], "※ 먼저 “📲 앱 설치”로 홈 화면에 ARE를 추가하세요."],
        ios: ["🚀 iPhone · iPad: 전원을 켜면 ARE 열기", "<b>iPhone · iPad는 전원을 켤 때 앱을 자동으로 여는 기능이 없어요</b> (Apple 규칙). 대신 “단축어”의 자동화로 다른 조건에서 자동으로 열 수 있어요.",
            ["먼저 <b>“📲 앱 설치”</b>로 홈 화면에 ARE를 추가 (공유 →“홈 화면에 추가”)", "<b>“단축어” 앱 → 자동화 → ＋ → 새로운 자동화</b>",
             "조건 선택: <b>“충전기”, “알람”, “시간”, “Wi‑Fi”</b> 등 (아침 “기상”이나 “충전기 연결”을 추천)",
             "“<b>앱 열기</b>”→“<b>ARE</b>” 선택 → “<b>실행 전에 묻기</b>”를 끄고 완료"], "※ 기종이나 iOS 버전에 따라 이름이 다를 수 있어요."],
        other: ["🚀 전원을 켜면 ARE 열기", "컴퓨터의 <b>Chrome · Edge</b>에서 ARE를 설치한 뒤 <b>chrome://apps</b>(Edge는 <b>edge://apps</b>)에서 “ARE”를 오른쪽 클릭 →“로그인 시 앱 시작”을 선택하세요. 스마트폰은 루틴/단축어에서 “앱 열기”를 설정할 수 있어요."]
    }
};
function hdrStartupHtmlL(os, lang){
    const T = HDR_SU[lang]; if(!T) return null;
    const apps = /Edg\//.test(navigator.userAgent) ? "edge://apps" : "chrome://apps";
    const ol = (a) => '<ol class="hdr-steps">' + a.map((t) => "<li>" + t.replace(/\{APPS\}/g, apps) + "</li>").join("") + "</ol>";
    const g = T[os] || T.other, note = '<div class="meta">' + T.note + "</div>";
    let body;
    if(Array.isArray(g[1])) body = ol([T.need].concat(g[1])) + (os === "cros" || os === "win" || os === "mac" || os === "linux" ? note : "");
    else body = '<div class="meta">' + g[1] + "</div>" + (g[2] ? ol(g[2]) : "") + (g[3] ? '<div class="meta">' + g[3] + "</div>" : "");
    return '<div id="hdrInstallSheet"><h3 style="margin:0">' + g[0] + "</h3>" + body + '<div class="row"><button type="button" class="button-secondary" data-pm="close">' + T.close + "</button></div></div>";
}
function hdrStartupClick(){
    let lg = "ja"; try{ lg = (window.AREI18N && window.AREI18N.lang) || "ja"; }catch(_e){}
    openSheet((lg !== "ja" && hdrStartupHtmlL(hdrOs(), lg)) || hdrStartupHtml(hdrOs()));
}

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
