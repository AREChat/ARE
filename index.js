(function () {
    "use strict";

    // 起動画面を5秒間表示してからログイン画面へ移動します。
    const redirectDelayMs = 5000;
    const invite = new URLSearchParams(window.location.search).get("invite");
    const loginPageUrl = "./login.html" + (invite ? "?invite=" + encodeURIComponent(invite) : "");

    const timer = window.setTimeout(function () {
        window.location.replace(loginPageUrl);
    }, redirectDelayMs);

    // 画面の下の説明（スマホ・PC・すれ違いの案内）を読もうとして スクロールした人は、自動で ログイン画面へ 移さない
    let stopped = false;
    function stopRedirect() {
        if (stopped || window.scrollY < 8) return;
        stopped = true;
        window.clearTimeout(timer);
        const msg = document.querySelector(".redirect-message");
        if (msg) msg.textContent = "下に ARE の 説明が あります。 ログイン画面へは「ARE を ひらく」から";
        window.removeEventListener("scroll", stopRedirect);
    }
    window.addEventListener("scroll", stopRedirect, { passive: true });
})();
