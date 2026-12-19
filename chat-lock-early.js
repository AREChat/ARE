"use strict";
// ===== 起動時ロック：画面が見えてしまう前に、いったん 隠す（chat.html の いちばん先頭で 読みこむ） =====
// ・その他 →「🔐 パスキー」で「起動時にパスキーで開く」を オンにした端末だけ、ここで 画面を隠します（ロック画面そのものは chat-passkey.js）。
// ・ロック画面が 20秒たっても 出なかったとき（通信が 極端に おそい時など）は、画面が 真っ白の ままに ならないよう 隠すのを やめます。
(function(){
    try{
        if(localStorage.getItem("are_pk_lock") !== "1" || sessionStorage.getItem("are_pk_open") === "1") return;
        document.documentElement.classList.add("pk-lock");
        const s = document.createElement("style");
        s.textContent = "html.pk-lock body>*:not(#pkLock){visibility:hidden!important}";
        (document.head || document.documentElement).appendChild(s);
        setTimeout(() => { if(!document.getElementById("pkLock")) document.documentElement.classList.remove("pk-lock"); }, 20000);
    }catch(_e){ /* 何もしない（ロックなしで ふつうに 開く） */ }
})();
