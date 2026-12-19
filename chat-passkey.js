"use strict";
// ===== 🔐 パスキー：その他の画面（登録・一覧・削除）と、起動時のロック画面 =====
//  ・ログイン画面の「パスキーで開く」は login-passkey.js。ここは ログインしたあとの 画面です。
//  ・仕組みと 部品は are-passkey.js（AREPasskey）。サーバーの スイッチが オフの間は、「🔐 パスキー」の ボタンも 出ません。
//  ・「起動時のロック」は この端末だけの 設定で、画面を 隠す しくみです（端末の中の ログイン情報を 暗号化する ものでは ありません）。
(function(){
    const PK = () => window.AREPasskey;
    const LOCK_AFTER_MS = 3 * 60 * 1000;   // アプリを はなれて 3分以上たったら、もどった時に また ロック
    let hiddenAt = 0, busy = false;

    function isGuestUser(u){ return !!(u && (u.is_anonymous || (u.user_metadata && u.user_metadata.guest === true))); }
    function deviceName(){
        const ua = navigator.userAgent || "", d = new Date();
        const kind = /iPhone|iPad|iPod/.test(ua) ? "iPhone/iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac/.test(ua) ? "Mac" : /CrOS/.test(ua) ? "Chromebook" : "この端末";
        return "ARE " + kind + " " + d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    }
    function fmtDate(s){ try{ const d = new Date(s); return isNaN(d) ? "" : d.getFullYear() + "/" + (d.getMonth() + 1) + "/" + d.getDate(); }catch(_e){ return ""; } }

    // ---------- その他 →「🔐 パスキー」 ----------
    async function openPasskeySheet(){
        const u = (typeof state !== "undefined" && state.user) || {};
        if(isGuestUser(u)){ showToast("お試しアカウントでは パスキーを 使えません。登録すると 使えます。"); return; }
        if(!PK() || !PK().supported()){ showToast("この ブラウザ・端末では パスキーを 使えません。"); return; }
        openSheet('<h3 style="margin:0">🔐 パスキー（指紋・顔・画面ロックで ひらく）</h3><div class="meta">しらべています…</div>');
        let rows = [], err = "";
        try{ rows = await PK().list(); }catch(e){ err = PK().explain(e); }
        const lockOn = PK().lockOn();
        let h = '<h3 style="margin:0">🔐 パスキー（指紋・顔・画面ロックで ひらく）</h3>' +
            '<div class="meta">この端末の 指紋・顔・画面ロックで、パスワードなしで ログイン／ロック解除できます。ログインIDや パスワードは そのまま 使えます（パスキーは 追加の 入り口です）。</div>';
        if(err) h += '<div class="meta" role="alert">⚠ ' + escapeHtml(err) + '</div>';
        h += '<div style="margin:8px 0 4px"><b>登録ずみの パスキー（' + rows.length + '）</b></div>';
        if(!rows.length && !err) h += '<div class="meta">まだ ありません。下の ボタンで この端末を 登録してください。</div>';
        rows.forEach((r) => {
            h += '<div class="row" style="align-items:center;gap:8px"><div style="flex:1;min-width:0;overflow-wrap:anywhere">🔑 ' + escapeHtml(r.friendly_name || "パスキー") +
                '<div class="meta">登録 ' + escapeHtml(fmtDate(r.created_at)) + (r.last_used_at ? '／最後に使った日 ' + escapeHtml(fmtDate(r.last_used_at)) : "") + '</div></div>' +
                '<button type="button" class="button-secondary" data-pkdel="' + escapeHtml(String(r.id)) + '">削除</button></div>';
        });
        h += '<div class="row"><button type="button" class="button" id="pkReg">➕ この端末を 登録する</button></div>' +
            '<label style="display:flex;gap:8px;align-items:flex-start;margin-top:10px"><input id="pkLockCk" type="checkbox"' + (lockOn ? " checked" : "") + ' style="margin-top:3px"><span>この端末で、ARE を ひらくとき（起動時）は パスキーで ロック解除する<br><span class="meta">アプリを 3分以上 はなれて もどったときも ロックします。この端末だけの 設定です。</span></span></label>' +
            '<div id="pkMsg" class="meta" role="status" aria-live="polite" style="min-height:1.4em"></div>' +
            '<div class="row"><button type="button" class="button-secondary" data-pm="close">閉じる</button></div>';
        openSheet(h);
        const g = (id) => document.getElementById(id), msg = (t) => { const m = g("pkMsg"); if(m) m.textContent = t || ""; };
        g("pkReg").addEventListener("click", async () => {
            const b = g("pkReg"); b.disabled = true; msg("端末の確認を 待っています…");
            try{
                if(!(await PK().available(true))) throw Object.assign(new Error("passkeys disabled"), {code: "passkey_disabled"});
                await PK().register(deviceName());
                showToast("この端末の パスキーを 登録しました。");
                openPasskeySheet();
            }catch(e){ msg("⚠ " + PK().explain(e)); b.disabled = false; }
        });
        g("pkLockCk").addEventListener("change", () => {
            const ck = g("pkLockCk");
            if(ck.checked && !PK().hasRegistered() && !rows.length){ ck.checked = false; msg("先に、上の ボタンで この端末の パスキーを 登録してください。"); return; }
            PK().setLock(ck.checked);
            try{ if(ck.checked) sessionStorage.setItem("are_pk_open", "1"); }catch(_e){}   // いま 使っている間は ロックしない（つぎに ひらいた時から）
            msg(ck.checked ? "オンにしました。つぎに ARE を ひらいた時から ロックされます。" : "オフにしました。");
        });
        document.querySelectorAll("[data-pkdel]").forEach((b) => b.addEventListener("click", async () => {
            if(!confirm("このパスキーを 削除しますか？（この端末では、パスキーで ひらけなくなります）")) return;
            b.disabled = true;
            try{ await PK().remove(b.getAttribute("data-pkdel")); showToast("削除しました。"); openPasskeySheet(); }
            catch(e){ msg("⚠ " + PK().explain(e)); b.disabled = false; }
        }));
    }

    // ---------- 起動時のロック画面 ----------
    function unlocked(){
        try{ sessionStorage.setItem("are_pk_open", "1"); }catch(_e){}
        document.documentElement.classList.remove("pk-lock");
        const w = document.getElementById("pkLock"); if(w) w.remove();
    }
    function showLock(){
        if(document.getElementById("pkLock")) return;
        document.documentElement.classList.add("pk-lock");
        const w = document.createElement("div");
        w.id = "pkLock"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", "ロック画面");
        w.style.cssText = "position:fixed;inset:0;z-index:2147483600;background:linear-gradient(160deg,#13204b,#2563eb);color:#fff;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;visibility:visible";
        const ok = PK() && PK().supported();
        w.innerHTML = '<div style="max-width:360px;width:100%;text-align:center">' +
            '<div style="font-size:46px;line-height:1">🔒</div><h2 style="margin:8px 0 4px;font-size:22px">ARE</h2>' +
            '<p style="margin:0 0 16px;opacity:.9;font-size:14px">ロックされています。指紋・顔・画面ロックで ひらきます。</p>' +
            (ok ? '<button type="button" id="pkUnlock" style="width:100%;min-height:52px;border-radius:12px;border:0;background:#fff;color:#13204b;font-size:17px;font-weight:700">🔐 生体認証（パスキー）で開く</button>' : '<p style="font-size:13px">この端末・ブラウザでは パスキーを 使えません。</p>') +
            '<div id="pkLockMsg" role="alert" style="min-height:1.6em;margin:10px 0;font-size:13px"></div>' +
            '<button type="button" id="pkPw" style="width:100%;min-height:44px;border-radius:12px;border:1px solid rgba(255,255,255,.6);background:transparent;color:#fff;font-size:14px">パスワードで ログインしなおす</button></div>';
        document.body.appendChild(w);
        const msg = (t) => { const m = document.getElementById("pkLockMsg"); if(m) m.textContent = t || ""; };
        const un = document.getElementById("pkUnlock");
        if(un) un.addEventListener("click", async () => {
            if(busy) return; busy = true; un.disabled = true; msg("端末の確認を 待っています…");
            try{
                const r = await PK().signIn({transfer: false});
                let cur = null; try{ const s = await window.ARESystem.client.auth.getSession(); cur = s && s.data && s.data.session && s.data.session.user; }catch(_e){}
                if(cur && r.user && cur.id !== r.user.id){ msg("このパスキーは、いま ログインしているアカウントのものでは ありません。"); }
                else unlocked();
            }catch(e){ msg(PK().explain(e)); }
            busy = false; un.disabled = false;
        });
        document.getElementById("pkPw").addEventListener("click", async () => {
            if(!confirm("ログアウトして、ログインIDと パスワードで ログインしなおします。よろしいですか？")) return;
            try{ await window.AREAuth.logout(); }catch(_e){}
            window.location.replace("./login.html");
        });
        setTimeout(() => { try{ (un || document.getElementById("pkPw")).focus(); }catch(_e){} }, 50);
    }

    async function init(){
        const b = document.getElementById("passkeyItem");
        // ロック：設定が オンで、まだ この起動で ロック解除していなければ 出す
        if(PK() && PK().lockOn() && sessionStorage.getItem("are_pk_open") !== "1") showLock();
        document.addEventListener("visibilitychange", () => {
            if(document.hidden){ hiddenAt = Date.now(); return; }
            if(hiddenAt && Date.now() - hiddenAt >= LOCK_AFTER_MS && PK() && PK().lockOn()){
                try{ sessionStorage.removeItem("are_pk_open"); }catch(_e){}
                showLock();
            }
            hiddenAt = 0;
        });
        if(!b) return;
        b.addEventListener("click", () => (typeof runTool === "function" ? runTool(openPasskeySheet) : openPasskeySheet()));
        // サーバーの スイッチが オンで、この端末が 対応しているときだけ ボタンを 出す
        try{
            if(PK() && PK().supported() && (await PK().available())) b.hidden = false;
            else if(PK() && PK().lockOn()) b.hidden = false;   // ロックを使っている端末は、止める手段を 残す
        }catch(_e){}
    }
    if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
