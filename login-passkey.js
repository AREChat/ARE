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
