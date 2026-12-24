"use strict";
// ===== ログイン画面：「🔐 生体認証（パスキー）で開く」ボタン =====
// ・ブラウザは、画面を開いた だけで 指紋・顔の 確認を 自動で 出すことを 禁止しているので、必ず ボタンを タップして もらいます。
// ・ボタンは、この端末が パスキーに 対応していて、Supabase の パスキーの スイッチが オンの ときだけ 出ます。
// ・ぜんぶ だめでも、下の ログインID＋パスワードの フォームは そのまま 使えます。
document.addEventListener("DOMContentLoaded", async () => {
    const box = document.getElementById("passkeyBox"), btn = document.getElementById("passkeyLogin"), st = document.getElementById("passkeyStatus");
    if(!box || !btn || !window.AREPasskey) return;
    const invite = new URLSearchParams(window.location.search).get("invite");
    const chatUrl = "./chat.html" + (invite ? "?invite=" + encodeURIComponent(invite) : "");
    const say = (m, bad) => { if(st){ st.textContent = m || ""; st.dataset.state = bad ? "error" : "success"; } };
    try{
        if(!(await window.AREPasskey.available())) return;
    }catch(_e){ return; }
    // この端末で パスキーを 使ったことがある人には、いちばん上に 大きく 出す。
    // はじめての端末では、画面が下に のびて「お試し」ボタンが かくれないように、「新規登録」の列に 小さく 出す。
    const used = !!(window.AREPasskey.hasRegistered && window.AREPasskey.hasRegistered());
    const row = document.getElementById("showRegister") && document.getElementById("showRegister").parentElement;
    if(!used && row){
        const hint = document.getElementById("passkeyHint");
        if(hint) hint.hidden = true;
        btn.style.whiteSpace = "nowrap";
        btn.className = "button-secondary";
        btn.style.width = "";
        btn.textContent = "🔐 パスキー";
        btn.title = "指紋・顔・画面ロックで入る（パスキーは、ログインしたあと「その他」で登録します）";
        btn.setAttribute("aria-label", "生体認証（パスキー）で開く");
        row.appendChild(btn);
        box.style.margin = "0";
    }
    box.hidden = false;
    btn.addEventListener("click", async () => {
        if(btn.disabled) return;
        btn.disabled = true; say("端末の確認を 待っています…");
        try{
            await window.AREPasskey.signIn();
            say("ログインしました。チャットを ひらきます…");
            window.location.replace(chatUrl);
        }catch(error){
            say(window.AREPasskey.explain(error), true);
            btn.disabled = false;
        }
    });
});
