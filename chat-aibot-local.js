"use strict";
// ===== ローカルエンジン接続（2026-12-06／2026-12-07 改名・スマホ対応）=====
// ・このPCで動かす ローカルエンジン（localengine/）へ、http://127.0.0.1:<ポート>/api/… で つなぐ。
// ・スマホ・タブレット：①PCの エンジンを HTTPS の トンネル経由で つなぐ（URL＋接続コード。エンジンを --remote で 起動）／②エンジンが なくても、この端末の 中だけで 動く「端末内エンジン」（chat-aibot-device.js。よくある質問・計算・記憶）。
// ・この経路では Supabase（my_aibot_config など）にも、GAS・有料API にも つながない。会話・記憶は このPCの SQLite だけ。
// ・エンジンが止まっている ときは、案内を出し、ブラウザ内の QA.json（静的ファイル）で 答えられる ものだけ 答える。勝手に ほかへ 切りかえない。
// ・ひみつの かぎ（トークン）は エンジンが じどうで わたす（/api/pair・許可ずみの サイトの ブラウザだけ）。 この ブラウザの localStorage にだけ 置く（GitHub・HTML・ログには 書かない）。
(function(){
    const LS = "are_tomopee_local_v1";
    const DEF = {on: true, port: 8787, token: "", url: "", dev: null};   // url＝別端末の エンジンの HTTPS の住所（空なら このPC）／dev＝端末内エンジン（null＝じどう：スマホ・タブレットで 使う、true/false＝固定）
    const isMobile = () => { try{ return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "") || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); }catch(_e){ return false; } };
    let devActive = false;   // 端末内エンジンを つかっている（じどう：スマホ・タブレットで PC エンジンが なく、クラウドの AI も 使えない とき）
    const deviceOk = () => !!window.TomopeeDevice && (load().dev === true || devActive);
    // 本物の エンジンが 見つからない とき、端末内エンジンを つかうか きめる（dev=true なら いつでも／じどう＝スマホ・タブレットで クラウドの AI も ない とき）
    async function decide(){
        const c = load(); devActive = false; if(!window.TomopeeDevice || c.dev === false) return false;
        if(c.dev === true){ devActive = true; return true; }
        if(isMobile() && !String(c.url || "").trim()){ try{ if(typeof aibLoadShared === "function") await aibLoadShared(); }catch(_e){} devActive = !(typeof aibConn === "function" && aibConn()); }
        return devActive;
    }
    let cfg = null, lastStatus = null, upState = null, upAt = 0;
    const load = () => { if(cfg) return cfg; try{ cfg = Object.assign({}, DEF, JSON.parse(localStorage.getItem(LS) || "{}")); }catch(_e){ cfg = Object.assign({}, DEF); } return cfg; };
    const save = () => { try{ localStorage.setItem(LS, JSON.stringify(load())); }catch(_e){} };
    const base = () => { const u = String(load().url || "").trim().replace(/\/+$/, ""); return u || "http://127.0.0.1:" + (parseInt(load().port, 10) || 8787); };
    const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({"<": "&lt;", ">": "&gt;", "&": "&amp;", "\"": "&quot;"}[c]));
    const T = {
        down: "ローカルエンジンが 見つかりません",
        auth: "ローカルエンジンに つなげませんでした。もういちど 起動して ください。",
        origin: "このサイトは ローカルエンジンに 許可されていません。"
    };

    // じどうの ペアリング：エンジンが 「このサイト（許可ずみ）」の ブラウザに だけ ひみつの かぎを わたす。 入力は いらない
    let pairing = null;
    async function pair(){
        if(String(load().url || "").trim()) return {ok: false, code: "auth", error: "接続コードを 入れてください（せってい）"};
        if(pairing) return pairing;
        pairing = (async () => {
            try{
                const r = await fetch(base() + "/api/pair", {method: "GET", credentials: "omit", referrerPolicy: "no-referrer"});
                if(r.status === 403) return {ok: false, code: "origin", error: T.origin};
                const j = await r.json(); if(j && j.ok && typeof j.token === "string" && j.token.length >= 16){ load().token = j.token.slice(0, 100); save(); return {ok: true}; }
                return {ok: false, code: "auth", error: T.auth};
            }catch(_e){ return {ok: false, code: "down", error: T.down}; }
            finally{ setTimeout(() => { pairing = null; }, 1500); }
        })();
        return pairing;
    }
    async function apiReal(method, path, body, ms, again){
        if(!(load().token || "").trim() && path !== "/api/health"){ const pr = await pair(); if(!pr.ok) return pr; }
        const c = load(), ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), ms || 130000);
        try{
            const r = await fetch(base() + path, {method, headers: Object.assign({"X-Tomopee-Token": c.token || ""}, body !== undefined ? {"Content-Type": "application/json"} : {}), body: body !== undefined ? JSON.stringify(body) : undefined, credentials: "omit", referrerPolicy: "no-referrer", signal: ctl.signal});
            let j = null; try{ j = await r.json(); }catch(_e){ j = null; }
            if(!j || typeof j !== "object") return {ok: false, status: r.status, code: "down", error: T.down};   // JSON が 返らない ＝ エンジンでは ない もの
            if(r.status === 401){ if(!again){ const pr = await pair(); if(pr.ok) return apiReal(method, path, body, ms, true); } return {ok: false, status: 401, code: "auth", error: T.auth}; }
            if(r.status === 403) return {ok: false, status: 403, code: "origin", error: T.origin};
            return Object.assign({status: r.status}, j);
        }catch(e){ return {ok: false, status: 0, code: "down", error: T.down}; }
        finally{ clearTimeout(timer); }
    }
    // まず 本物の エンジン（このPC／別端末）。 見つからなければ、スマホ・タブレットでは この端末の 中の エンジンが こたえる
    async function api(method, path, body, ms, again){
        const r = await apiReal(method, path, body, ms, again);
        if(r && r.code === "down" && deviceOk()){ try{ return await window.TomopeeDevice.handle(method, path, body); }catch(e){ return {ok: false, status: 500, error: String(e && e.message || e)}; } }
        return r;
    }
    async function ping(){ const h0 = await apiReal("GET", "/api/health", undefined, 2500); if(!h0.ok && h0.code === "down") await decide(); const h = h0.ok ? h0 : await api("GET", "/api/health", undefined, 2500); if(!h.ok) return h; const s = await api("GET", "/api/engine/status", undefined, 5000); lastStatus = s.ok ? s : null; return s.ok ? s : s; }

    window.TomopeeLocal = {
        // 「オン」が はじめから（2026-12-06）。 つなぐ ための 入力は いらない（エンジンを 起動すると じどうで ペアリング）。 エンジンが 見つからない ときは じどうで ふつうの AI に もどる
        enabled: () => !!load().on,
        up: () => upState,
        usable: () => { const c = load(); return !!c.on && (upState === true || (upState === null && !(isMobile() && c.dev !== true && !String(c.url || "").trim()))); },
        reachable: async () => {
            if(!load().on) return false;
            if(upState != null && Date.now() - upAt < 30000) return upState;
            const h = await apiReal("GET", "/api/health", undefined, 1500); let ok = !!(h && h.ok);
            if(ok && !(load().token || "").trim()){ const pr = await pair(); ok = !!pr.ok; }
            if(!ok && (!h || h.code === "down")) ok = await decide();      // 本物が なくても、端末内エンジンが こたえる
            upState = ok; upAt = Date.now(); return upState;
        },
        cfg: load, save, api, apiReal, ping, base, isMobile, deviceOk, decide,
        status: () => lastStatus
    };

    // ---------- チャット送信（aibSend から呼ばれる）----------
    window.aibSendLocal = async function(text, files){
        const a = feat.aib, inp = document.getElementById("aibIn");
        a.busy = true; const btn = document.getElementById("aibSend"); if(btn) btn.disabled = true;
        const note = files.length ? aibFileNote(files) : "";
        const userText = (text || "（つけたものを 見てください）") + (note ? "\n" + note : "");
        if(inp) inp.value = ""; aibCount();
        const ub = aibAppend("user", userText); aibAttachToBubble(ub, files);
        a.hist.push({role: "user", content: userText}); aibSaveHist(); a.files = []; aibPaintTray();
        const wait = aibAppend("assistant", "…考え中…");
        let extra = ""; try{ extra = await aibReadTexts(files); }catch(_e){ extra = ""; }
        const body = {message: (text || "つけたものを 見てください").slice(0, 2000), session: "web" + String(typeof aibUid === "function" ? aibUid() : "").replace(/[^A-Za-z0-9]/g, "").slice(0, 16), persona: (typeof aibxPersona === "function" ? aibxPersona(a.cfg.persona, text, 1400) : a.cfg.persona)};
        if(extra) body.attachments = [{name: "添付", text: extra.slice(0, 8000)}];
        const r = await api("POST", "/api/chat", body);
        a.busy = false; const b2 = document.getElementById("aibSend"); if(b2) b2.disabled = false;
        let reply = "", via = "", failed = "";
        if(r && r.ok && typeof r.reply === "string"){ reply = r.reply; via = r.via || ""; }
        else{
            failed = (r && r.error) || T.down;
            if(r && r.code === "down"){ let qa = ""; try{ qa = await aibQaAnswer(text); }catch(_e){} if(qa){ reply = qa; via = "qa-browser"; failed = ""; } }
        }
        if(failed){ if(wait){ wait.className = "aib-msg note"; wait.textContent = "⚠ " + failed; } a.hist.pop(); aibSaveHist(); return; }
        if(wait){
            wait.textContent = reply;
            const tag = {qa: "QA", "qa-weak": "QA（近い質問）", llm: "ローカルAI" + (r.model ? "：" + r.model : ""), calc: "計算", memory: "記憶", "memory-proposal": "記憶（確認）", file: "ファイル", tool: "ツール", fallback: "案内", "qa-browser": "ブラウザ内QA"}[via] || via;
            if(typeof feat !== "undefined" && feat.isAdmin){ const d = document.createElement("div"); d.style.cssText = "margin-top:4px;font-size:10px;opacity:.6"; d.textContent = "🖥 ローカルエンジン" + (r.device ? "（この端末）" : "") + "：" + tag + (r.ms ? "（" + r.ms + "ms）" : ""); wait.appendChild(d); }
            if(r.memoryProposal){
                const row = document.createElement("div"); row.style.cssText = "margin-top:6px;display:flex;gap:6px;flex-wrap:wrap";
                const yes = document.createElement("button"); yes.type = "button"; yes.className = "button"; yes.textContent = "💾 保存する";
                const no = document.createElement("button"); no.type = "button"; no.className = "button-secondary"; no.textContent = "やめる";
                yes.addEventListener("click", async () => { yes.disabled = no.disabled = true; const s = await api("POST", "/api/memory/save", {kind: r.memoryProposal.kind, text: r.memoryProposal.text, confirm: true}); row.textContent = s.ok ? "✅ 保存しました" : "⚠ 保存できませんでした"; });
                no.addEventListener("click", () => { row.textContent = "保存しませんでした"; });
                row.append(yes, no); wait.appendChild(row);
            }
        }
        a.hist.push({role: "assistant", content: reply.slice(0, 4000)}); aibSaveHist(); try{ if(typeof aibxReply === "function") aibxReply(wait, text, reply, "local"); }catch(_e){}
        const log = document.getElementById("aibLog"); if(log) log.scrollTop = log.scrollHeight;
    };

    // ---------- 設定・記憶の画面 ----------
    function screen(){
        const c = load(), s = lastStatus, mob = isMobile();
        const st = s ? '<div class="meta" style="color:#7be07b">✅ ' + (s.device ? "この端末の 中で 動いています" : "つながっています") + '　QA ' + s.qa.valid + '件 ／ 記憶 ' + s.memory.count + '件' + (s.llm.available ? " ／ ローカルAI：" + esc(s.llm.model) : "") + '</div>' : "";
        openSheet(toolHead("🖥 ローカルエンジン", "") +
            '<label class="check"><input type="checkbox" id="tplOn"' + (c.on ? " checked" : "") + '> ローカルエンジンを つかう</label>' +
            '<label class="check"><input type="checkbox" id="tplDev"' + (c.dev === true ? " checked" : "") + '> この端末の 中だけで 動かす</label>' +
            '<details style="margin:8px 0"' + (c.url ? " open" : "") + '><summary>📱 別の 端末の PC に つなぐ</summary>' +
            '<label for="tplUrl">住所（https://…）</label><input id="tplUrl" type="url" inputmode="url" placeholder="https://" value="' + esc(c.url || "") + '" autocomplete="off">' +
            '<label for="tplCode">接続コード</label><input id="tplCode" type="password" autocomplete="off" placeholder="' + (c.url && c.token ? "（入力ずみ）" : "LE1.…") + '"></details>' +
            st + '<div class="row"><button type="button" class="button" data-t="aibot:l-save">保存して 確認</button><button type="button" class="button-secondary" data-t="aibot:l-mem">📒 記憶</button>' +
            (!mob && !c.url && c.token ? '<button type="button" class="button-secondary" data-t="aibot:l-code">📱 スマホ用 接続コード</button>' : "") +
            '<button type="button" class="button-secondary" data-t="aibot:back">もどる</button></div>');
    }
    async function memScreen(){
        const r = await api("GET", "/api/memory/list?limit=100");
        if(!r.ok){ showToast(r.error || T.down); return; }
        const kinds = {short: "短期", long: "長期", knowledge: "知識", work: "作業"};
        openSheet(toolHead("📒 " + ((typeof aibLabel === "function") ? aibLabel() : "カスタマイズAI") + "の 記憶", "保存を 許した ことだけが ここに あります。直す・消す・バックアップが できます。") +
            '<div id="tplMem">' + (r.items.length ? r.items.map((m) => '<div class="meta" style="display:flex;gap:6px;align-items:center;margin:4px 0"><span style="flex:1;word-break:break-word"><b>' + (kinds[m.kind] || m.kind) + '</b>　' + esc(m.text) + '</span><button type="button" class="button-secondary" data-t="aibot:l-edit" data-i="' + m.id + '">✏</button><button type="button" class="button-secondary" data-t="aibot:l-del" data-i="' + m.id + '">🗑</button></div>').join("") : '<div class="meta">まだ ありません。AIに「〇〇って覚えて」と 話しかけると、保存するか 聞かれます。</div>') + '</div>' +
            '<div class="row"><button type="button" class="button-secondary" data-t="aibot:l-backup">⬇ バックアップ</button><button type="button" class="button-secondary" data-t="aibot:l-restore">⬆ 復元</button><input type="file" id="tplFile" accept="application/json,.json" hidden><button type="button" class="button-secondary" data-t="aibot:l-open">もどる</button></div>');
        const f = document.getElementById("tplFile");
        if(f) f.addEventListener("change", async () => {
            const file = f.files && f.files[0]; if(!file) return;
            try{ const j = JSON.parse(await file.text()); const rr = await api("POST", "/api/memory/restore", {backup: j, replace: window.confirm("いまの記憶を 消して、このバックアップに 入れかえますか？（キャンセル＝足すだけ）")}); showToast(rr.ok ? rr.restored + "件を 復元しました" : (rr.error || "復元できませんでした")); }catch(_e){ showToast("バックアップの ファイルが 読めません"); }
            memScreen();
        });
    }
    window.aibLocalAction = async function(act, node){
        const c = load();
        if(act === "l-open"){ screen(); return; }
        if(act === "l-toggle"){
            c.on = !c.on; save(); upState = null; devActive = false; if(!c.on) lastStatus = null;
            const b = document.getElementById("aibLeToggle"); if(b && typeof aibLeLabel === "function") b.textContent = aibLeLabel();
            showToast(c.on ? "ローカルエンジンを オンにしました" : "ローカルエンジンは オフになっています"); if(c.on) ping(); return;
        }
        if(act === "l-save"){
            const on = document.getElementById("tplOn"), dv = document.getElementById("tplDev"), ue = document.getElementById("tplUrl"), ce = document.getElementById("tplCode");
            if(on){
                const np = c.port || 8787;
                let url = ue ? String(ue.value || "").trim() : c.url || "";
                if(url){ try{ const u = new URL(url); const okHost = /(^|\.)(trycloudflare\.com|ts\.net|ngrok-free\.app|ngrok\.app)$/.test(u.hostname); if(!(u.protocol === "https:" && okHost) && !(/^(127\.0\.0\.1|localhost)$/.test(u.hostname))) throw 0; url = u.origin; }catch(_e){ showToast("住所は https://… の トンネル（trycloudflare.com・ts.net・ngrok）の ものを 入れてください"); return; } }
                if(url !== (c.url || "")){ c.token = ""; }
                c.url = url;
                const code = ce ? String(ce.value || "").trim() : "";
                if(code){ const m = /^LE1\.(tpk_[0-9a-f]{20,80})$/.exec(code.replace(/\s+/g, "")); if(!m){ showToast("接続コードの 形が ちがいます（LE1.…）"); return; } c.token = m[1]; }
                if(url && !c.token){ showToast("接続コードを 入れてください"); return; }
                c.on = on.checked; c.port = np; const mob = isMobile(), want = !!(dv && dv.checked); void mob; c.dev = want ? true : null; save(); upState = null; devActive = false;
            }
            const r = c.on ? await ping() : {ok: true}; if(!c.on) lastStatus = null;
            showToast(c.on ? (r.ok ? "ローカルエンジンを オンにしました" : (r.error || T.down)) : "ローカルエンジンは オフになっています"); screen(); return;
        }
        if(act === "l-code"){
            const t = (c.token || "").trim(); if(!t){ showToast(T.down); return; }
            const code = "LE1." + t, ok = () => showToast("コピーしました");
            try{ if(navigator.clipboard && navigator.clipboard.writeText){ await navigator.clipboard.writeText(code); ok(); return; } }catch(_e){}
            const ta = document.createElement("textarea"); ta.value = code; ta.style.cssText = "position:fixed;left:-999px"; document.body.appendChild(ta); ta.select(); try{ document.execCommand("copy"); ok(); }catch(_e){ showToast(T.down); } ta.remove(); return;
        }
        if(act === "l-mem"){ await ping(); memScreen(); return; }
        if(act === "l-del"){ const id = node.getAttribute("data-i"); if(!window.confirm("この記憶を 消しますか？")) return; const r = await api("DELETE", "/api/memory/" + encodeURIComponent(id)); showToast(r.ok ? "消しました" : (r.error || "消せませんでした")); memScreen(); return; }
        if(act === "l-edit"){ const id = node.getAttribute("data-i"); const cur = node.parentNode.querySelector("span").textContent.replace(/^\S+\s+/, ""); const t = window.prompt("記憶を 直す（2000文字まで）", cur); if(t === null) return; const r = await api("PUT", "/api/memory/" + encodeURIComponent(id), {text: t, tags: ""}); showToast(r.ok ? "直しました" : (r.error || "直せませんでした")); memScreen(); return; }
        if(act === "l-backup"){ const r = await api("GET", "/api/memory/export"); if(!r.ok){ showToast(r.error || T.down); return; } delete r.ok; const b = new Blob([JSON.stringify(r, null, 1)], {type: "application/json"}), u = URL.createObjectURL(b), a = document.createElement("a"); a.href = u; a.download = "tomopee-memory-" + new Date().toISOString().slice(0, 10) + ".json"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000); return; }
        if(act === "l-restore"){ const f = document.getElementById("tplFile"); if(f) f.click(); return; }
    };
})();
