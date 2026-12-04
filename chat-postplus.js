"use strict";
// ===== 投稿画面の「＋」メニュー =====
// 投稿の入力欄の下には「ファイル」「貼り付け」「予約」「予約中」「過去の日付で投稿」…とボタンが並び、
// 画面がせまいと右側が隠れてしまっていた。そこで、見えるのは「📎 ファイル」「＋」「投稿」の3つだけにして、
// ほかのボタンは「＋」を押すとひらくメニューの中にまとめる。
// ボタンそのもの（id・クリックの処理）は動かすだけで作り直さないので、これまでの機能はそのまま動く。
// あとから足されるボタン（予約・過去の日付など）も、自動でメニューに入る。
(function(){
    function init(){
        const tools = document.querySelector(".post-composer .post-tools");
        if(!tools || document.getElementById("postPlus")) return;
        const composer = tools.closest(".post-composer") || tools.parentNode;
        const plus = document.createElement("button");
        plus.type = "button"; plus.id = "postPlus"; plus.className = "tool-button post-plus";
        plus.textContent = "＋"; plus.title = "そのほかの機能（貼り付け・予約・過去の日付で投稿など）";
        plus.setAttribute("aria-label", "そのほかの機能のメニューをひらく");
        plus.setAttribute("aria-haspopup", "menu"); plus.setAttribute("aria-expanded", "false");
        const menu = document.createElement("div");
        menu.id = "postPlusMenu"; menu.className = "post-plus-menu"; menu.setAttribute("role", "menu"); menu.hidden = true;
        const fileLabel = tools.querySelector("label.tool-button");
        if(fileLabel && fileLabel.nextSibling) tools.insertBefore(plus, fileLabel.nextSibling); else tools.appendChild(plus);
        composer.style.position = composer.style.position || "relative";
        composer.appendChild(menu);

        const submit = document.getElementById("postSubmit");
        const movable = (n) => n && n.nodeType === 1 && n !== plus && n !== submit && n !== fileLabel
            && n.tagName === "BUTTON";
        const sweep = () => {
            Array.from(tools.children).forEach((n) => {
                if(movable(n)){ n.classList.add("post-plus-item"); n.setAttribute("role", "menuitem"); menu.appendChild(n); }
            });
        };
        const close = () => { menu.hidden = true; plus.setAttribute("aria-expanded", "false"); plus.classList.remove("on"); };
        const open = () => { sweep(); menu.style.top = (tools.offsetTop + tools.offsetHeight) + "px"; menu.hidden = false; plus.setAttribute("aria-expanded", "true"); plus.classList.add("on"); };
        sweep();
        new MutationObserver(sweep).observe(tools, { childList: true });
        plus.addEventListener("click", (e) => { e.stopPropagation(); if(menu.hidden) open(); else close(); });
        // メニューの中のボタンを押したら閉じる（ボタン自身の処理は、そのまま動く）
        menu.addEventListener("click", (e) => { if(e.target.closest("button")) setTimeout(close, 0); });
        document.addEventListener("click", (e) => { if(!menu.hidden && !menu.contains(e.target) && e.target !== plus) close(); });
        window.addEventListener("keydown", (e) => { if(e.key === "Escape" && !menu.hidden){ close(); plus.focus(); } }, true);
    }
    if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
    // 貼り付けなどのボタンは あとから足されるので、念のため少しあとにも もう一度ととのえる
    setTimeout(init, 1500);
})();
