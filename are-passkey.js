"use strict";
// ===== パスキー（指紋・顔・端末のロック解除）で ログイン／ロック解除 =====
// ・ログイン画面（login.html）と チャット画面（chat.html）で 共通で使います。
// ・もとの supabase-js（2.45.4）は パスキーに 対応していないので、そのまま です。
//   パスキーを 使うときだけ、新しい supabase-js（vendor/supabase/supabase-js-2.120.1.umd.js）を あとから 読みこみ、
//   ・ログイン：新しい側で signInWithPasskey() → できた ログイン情報を、いつもの側（ARESystem.client）に 受けわたす
//   ・登録　　：いつもの側の ログイン情報を 新しい側に 貸して、registerPasskey() を 実行
//   という 形に しています（ほかの画面や チャットの動きには 一切 ふれません）。
// ・Supabase の「Authentication → Passkeys」が オフの間は、パスキーの ボタンは 出ません（available() が false）。
// ・サーバーに 秘密は 持ちません。端末の中の 鍵は、この端末の 外に 出ません。

(function(){
    const LIB = "vendor/supabase/supabase-js-2.120.1.umd.js";
    const AV_KEY = "are_pk_avail", LOCK_KEY = "are_pk_lock", REG_KEY = "are_pk_registered";
    let lib = null, loading = null, tmp = null;

    function cfg(){ return (window.ARESystem && window.ARESystem.getConfig && window.ARESystem.getConfig()) || {}; }
    function supported(){
        try{ return !!(window.isSecureContext && window.PublicKeyCredential && navigator.credentials && navigator.credentials.create && navigator.credentials.get); }
        catch(_e){ return false; }
    }
    function loadLib(){
        if(lib) return Promise.resolve(lib);
        if(loading) return loading;
        loading = new Promise((resolve, reject) => {
            const prev = window.supabase, s = document.createElement("script");
            s.src = new URL(LIB, document.baseURI).href;
            const restore = () => { try{ window.supabase = prev; }catch(_e){} };   // いつもの supabase-js を すぐ もとに もどす
            s.onload = () => {
                const now = window.supabase; restore();
                if(!now || typeof now.createClient !== "function"){ loading = null; reject(new Error("パスキー用の部品を 読みこめませんでした。")); return; }
                lib = now; resolve(lib);
            };
            s.onerror = () => { restore(); loading = null; reject(new Error("パスキー用の部品を 読みこめませんでした。ネットの調子を たしかめてください。")); };
            document.head.appendChild(s);
        });
        return loading;
    }
    // 新しい側の道具（ログイン情報は 持ちつづけない・自動更新もしない：いつもの側と 取りあわないため）
    async function client(){
        const L = await loadLib(), c = cfg();
        if(!c.supabaseUrl || !c.supabasePublishableKey) throw new Error("接続の設定が 見つかりません。");
        return L.createClient(c.supabaseUrl, c.supabasePublishableKey, {
            auth: {persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, experimental: {passkey: true}}
        });
    }

    // ---------- この サーバーで パスキーが 使えるか（Supabase の スイッチが オンか） ----------
    async function available(force){
        if(!supported()) return false;
        try{
            const o = JSON.parse(localStorage.getItem(AV_KEY) || "null");
            if(!force && o && typeof o.t === "number" && Date.now() - o.t < (o.ok ? 12 * 3600e3 : 30 * 60e3)) return !!o.ok;
        }catch(_e){}
        let ok = false;
        try{
            const c = cfg(), ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 8000);
            const r = await fetch(c.supabaseUrl + "/auth/v1/passkeys/authentication/options", {
                method: "POST", headers: {"Content-Type": "application/json", apikey: c.supabasePublishableKey}, body: "{}", signal: ctl.signal
            });
            clearTimeout(tm);
            ok = r.ok;   // 404 passkey_disabled（スイッチが オフ）なら false
        }catch(_e){ return false; }   // つながらなかった時は 控えず、あとで もう一度 しらべる
        try{ localStorage.setItem(AV_KEY, JSON.stringify({ok: ok, t: Date.now()})); }catch(_e){}
        return ok;
    }

    function explain(error){
        const name = String((error && error.name) || ""), msg = String((error && error.message) || error || ""), code = String((error && (error.code || error.error_code)) || "");
        if(code === "passkey_disabled" || /passkeys? (are )?disabled/i.test(msg)) return "パスキーは まだ 使えません（管理者が オンにしていません）。パスワードで ログインしてください。";
        if(name === "NotAllowedError" || /not allowed|cancel|abort|timed out|timeout/i.test(msg + name)) return "キャンセルされたか、時間が すぎました。もう一度 ためすか、パスワードで ログインしてください。";
        if(name === "SecurityError" || /relying party|rp.?id|origin|security/i.test(msg)) return "このアドレスでは パスキーを 使えない設定です（管理者の設定を たしかめてください）。";
        if(/not.*found|no.*credential|passkey.*not/i.test(msg)) return "この端末に、ARE の パスキーが 見つかりません。先に ログインして、その他 →「🔐 パスキー」から 登録してください。";
        if(/does not support webauthn|NotSupported/i.test(msg + name)) return "この ブラウザ・端末では パスキーを 使えません。パスワードで ログインしてください。";
        if(/rate|too many|429/i.test(msg + code)) return "短い時間に 何度も 試されました。少し待って、もう一度 ためしてください。";
        return msg || "パスキーを 使えませんでした。パスワードで ログインしてください。";
    }

    // ---------- パスキーで ログイン（ログインID・パスワードは いらない） ----------
    // opts.transfer = false なら、いつもの側へは 渡さず、だれの ログインかだけ 返す（ロック解除用）
    async function signIn(opts){
        if(!supported()) throw new Error("この ブラウザ・端末では パスキーを 使えません。");
        const c = await client();
        const r = await c.auth.signInWithPasskey();
        if(r.error || !r.data || !r.data.session) throw r.error || new Error("パスキーで ログインできませんでした。");
        const s = r.data.session, user = r.data.user || s.user || null;
        if(opts && opts.transfer === false){
            try{ await c.auth.signOut({scope: "local"}); }catch(_e){}   // ロック解除の たびに できる ログインの 控えを 残さない
            return {session: null, user: user};
        }
        const main = window.ARESystem && window.ARESystem.client;
        if(!main) throw new Error("ログインの仕組みが 読みこまれていません。");
        const set = await main.auth.setSession({access_token: s.access_token, refresh_token: s.refresh_token});
        if(set.error) throw set.error;
        try{ localStorage.setItem(REG_KEY, "1"); }catch(_e){}
        return {session: set.data.session, user: set.data.user || user};
    }

    // ---------- この端末の パスキーを 登録（ログイン中だけ） ----------
    async function withSession(fn){
        const main = window.ARESystem && window.ARESystem.client;
        if(!main) throw new Error("ログインの仕組みが 読みこまれていません。");
        const cur = await main.auth.getSession();   // 期限が 近ければ ここで 更新される
        const s = cur && cur.data && cur.data.session;
        if(!s) throw new Error("ログインしていません。先に ログインしてください。");
        const c = await client();
        const set = await c.auth.setSession({access_token: s.access_token, refresh_token: s.refresh_token});
        if(set.error) throw set.error;
        return fn(c);
    }
    async function register(friendlyName){
        if(!supported()) throw new Error("この ブラウザ・端末では パスキーを 使えません。");
        return withSession(async (c) => {
            const r = await c.auth.registerPasskey();
            if(r.error || !r.data) throw r.error || new Error("パスキーを 登録できませんでした。");
            const nm = String(friendlyName || "").trim().slice(0, 120);
            if(nm && r.data.id){ try{ await c.auth.passkey.update({passkeyId: r.data.id, friendlyName: nm}); }catch(_e){} }
            try{ localStorage.setItem(REG_KEY, "1"); }catch(_e){}
            return r.data;
        });
    }
    async function list(){
        return withSession(async (c) => { const r = await c.auth.passkey.list(); if(r.error) throw r.error; return r.data || []; });
    }
    async function remove(id){
        return withSession(async (c) => { const r = await c.auth.passkey.delete({passkeyId: id}); if(r.error) throw r.error; return true; });
    }

    // ---------- 起動時ロック（この端末だけの 設定） ----------
    function lockOn(){ try{ return localStorage.getItem(LOCK_KEY) === "1"; }catch(_e){ return false; } }
    function setLock(on){ try{ if(on) localStorage.setItem(LOCK_KEY, "1"); else localStorage.removeItem(LOCK_KEY); }catch(_e){} }
    function hasRegistered(){ try{ return localStorage.getItem(REG_KEY) === "1"; }catch(_e){ return false; } }

    window.AREPasskey = Object.freeze({supported, available, signIn, register, list, remove, explain, lockOn, setLock, hasRegistered});
})();
