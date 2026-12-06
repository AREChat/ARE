"use strict";
// ===== AIともぴー Ultimate：ローカルエンジン接続（2026-12-06）=====
// ・このPCで動かす ARE_Tomopee_Engine（tomopee-engine/）へ、http://127.0.0.1:<ポート>/api/… で つなぐ。
// ・この経路では Supabase（my_aibot_config など）にも、GAS・有料API にも つながない。会話・記憶は このPCの SQLite だけ。
// ・エンジンが止まっている ときは、案内を出し、ブラウザ内の QA.json（静的ファイル）で 答えられる ものだけ 答える。勝手に ほかへ 切りかえない。
// ・合いかぎ（トークン）は この ブラウザの localStorage にだけ 置く（GitHub・HTML・ログには 書かない）。
(function(){
    const LS = "are_tomopee_local_v1";
    const DEF = {on: true, port: 8787, token: ""};
    let cfg = null, lastStatus = null, upState = null, upAt = 0;
    const load = () => { if(cfg) return cfg; try{ cfg = Object.assign({}, DEF, JSON.parse(localStorage.getItem(LS) || "{}")); }catch(_e){ cfg = Object.assign({}, DEF); } return cfg; };
    const save = () => { try{ localStorage.setItem(LS, JSON.stringify(load())); }catch(_e){} };
    const base = () => "http://127.0.0.1:" + (parseInt(load().port, 10) || 8787);
    const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({"<": "&lt;", ">": "&gt;", "&": "&amp;", "\"": "&quot;"}[c]));
    const T = {
        down: "ローカルエンジン（このPCで動かす AIともぴー）が 見つかりません。\n① tomopee-engine を 起動する　② ⚙せってい →「🖥 ローカルエンジン」で ポートと 合いかぎを 確認する。\n（クラウドの AI や サーバーへは、勝手に つなぎません。QA.json の よくある質問には 答えられます）",
        auth: "合いかぎ（トークン）が 違います。エンジンを 起動した 画面に 出る「合いかぎ」を、⚙せってい →「🖥 ローカルエンジン」に 貼りつけてください。",
        origin: "このサイトの 住所（Origin）が、エンジンの config の allowedOrigins に 入っていません。"
    };

    async function api(method, path, body, ms){
        const c = load(), ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), ms || 130000);
        try{
            const r = await fetch(base() + path, {method, headers: Object.assign({"X-Tomopee-Token": c.token || ""}, body !== undefined ? {"Content-Type": "application/json"} : {}), body: body !== undefined ? JSON.stringify(body) : undefined, credentials: "omit", referrerPolicy: "no-referrer", signal: ctl.signal});
            let j = {}; try{ j = await r.json(); }catch(_e){}
            if(r.status === 401) return {ok: false, status: 401, code: "auth", error: T.auth};
            if(r.status === 403) return {ok: false, status: 403, code: "origin", error: T.origin};
            return Object.assign({status: r.status}, j);
        }catch(e){ return {ok: false, status: 0, code: "down", error: T.down}; }
        finally{ clearTimeout(timer); }
    }
    async function ping(){ const h = await api("GET", "/api/health", undefined, 2500); if(!h.ok) return h; const s = await api("GET", "/api/engine/status", undefined, 5000); lastStatus = s.ok ? s : null; return s.ok ? s : s; }

    window.TomopeeLocal = {
        // 「オン」が はじめから（2026-12-06）。 ただし 合いかぎ（token）を いれた人だけ じっさいに つかう。 エンジンが 見つからない ときは じどうで ふつうの AI に もどる
        enabled: () => !!(load().on && (load().token || "").trim()),
        up: () => upState,
        usable: () => !!(load().on && (load().token || "").trim()) && upState !== false,
        reachable: async () => {
            if(!(load().on && (load().token || "").trim())) return false;
            if(upState != null && Date.now() - upAt < 30000) return upState;
            const h = await api("GET", "/api/health", undefined, 1500); upState = !!(h && h.ok); upAt = Date.now(); return upState;
        },
        cfg: load, save, api, ping, base,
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
        const wait = aibAppend("assistant", "…考え中（このPCの中で）…");
        let extra = ""; try{ extra = await aibReadTexts(files); }catch(_e){ extra = ""; }
        const body = {message: (text || "つけたものを 見てください").slice(0, 2000), session: "web" + String(typeof aibUid === "function" ? aibUid() : "").replace(/[^A-Za-z0-9]/g, "").slice(0, 16), persona: a.cfg.persona};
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
            const d = document.createElement("div"); d.style.cssText = "margin-top:4px;font-size:10px;opacity:.6"; d.textContent = "🖥 このPCで処理：" + tag + (r.ms ? "（" + r.ms + "ms）" : ""); wait.appendChild(d);
            if(r.memoryProposal){
                const row = document.createElement("div"); row.style.cssText = "margin-top:6px;display:flex;gap:6px;flex-wrap:wrap";
                const yes = document.createElement("button"); yes.type = "button"; yes.className = "button"; yes.textContent = "💾 保存する";
                const no = document.createElement("button"); no.type = "button"; no.className = "button-secondary"; no.textContent = "やめる";
                yes.addEventListener("click", async () => { yes.disabled = no.disabled = true; const s = await api("POST", "/api/memory/save", {kind: r.memoryProposal.kind, text: r.memoryProposal.text, confirm: true}); row.textContent = s.ok ? "✅ 保存しました（このPCの中だけ）" : "⚠ 保存できませんでした"; });
                no.addEventListener("click", () => { row.textContent = "保存しませんでした"; });
                row.append(yes, no); wait.appendChild(row);
            }
        }
        a.hist.push({role: "assistant", content: reply.slice(0, 4000)}); aibSaveHist();
        const log = document.getElementById("aibLog"); if(log) log.scrollTop = log.scrollHeight;
    };

    // ---------- 設定・記憶の画面 ----------
    function screen(){
        const c = load(), s = lastStatus;
        const st = s ? '<div class="meta" style="color:#7be07b">✅ つながっています　QA ' + s.qa.valid + '件 ／ 記憶 ' + s.memory.count + '件 ／ ローカルAI：' + (s.llm.available ? esc(s.llm.model) : "なし（QA・記憶だけ）") + '</div>' : '<div class="meta">まだ 確認していません。</div>';
        openSheet(toolHead("🖥 ローカルエンジン（AIともぴー Ultimate）", "このPCで動かす エンジンに つなぐと、AIの 処理・記憶が ぜんぶ このPCの中だけで 行われます。Supabase・有料APIは つかいません。") +
            '<label class="check"><input type="checkbox" id="tplOn"' + (c.on ? " checked" : "") + '> ローカルエンジンを つかう（ONの あいだは、GAS・サーバーの AI設定には つながりません）</label>' +
            '<label for="tplPort">ポート</label><input id="tplPort" type="number" min="1024" max="65535" value="' + esc(c.port) + '">' +
            '<label for="tplTok">合いかぎ（エンジン起動時に 表示。人に見せない）</label><input id="tplTok" type="password" autocomplete="off" value="' + esc(c.token) + '" placeholder="tpk_…">' +
            st + '<div class="row"><button type="button" class="button" data-t="aibot:l-save">保存して 確認</button><button type="button" class="button-secondary" data-t="aibot:l-mem">📒 記憶を 見る・直す</button><button type="button" class="button-secondary" data-t="aibot:back">もどる</button></div>');
    }
    async function memScreen(){
        const r = await api("GET", "/api/memory/list?limit=100");
        if(!r.ok){ showToast(r.error || T.down); return; }
        const kinds = {short: "短期", long: "長期", knowledge: "知識", work: "作業"};
        openSheet(toolHead("📒 AIともぴーの記憶（このPCの中だけ）", "保存を 許した ことだけが ここに あります。直す・消す・バックアップが できます。") +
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
        if(act === "l-save"){
            const on = document.getElementById("tplOn"), p = document.getElementById("tplPort"), t = document.getElementById("tplTok");
            if(on){ c.on = on.checked; c.port = Math.max(1024, Math.min(65535, parseInt(p.value, 10) || 8787)); c.token = (t.value || "").trim().slice(0, 100); save(); }
            const r = c.on ? await ping() : {ok: true}; if(!c.on) lastStatus = null;
            showToast(c.on ? (r.ok ? "つながりました" : (r.error || T.down)) : "ローカルエンジンを OFF にしました（これまでの 方法に もどります）"); screen(); return;
        }
        if(act === "l-mem"){ await ping(); memScreen(); return; }
        if(act === "l-del"){ const id = node.getAttribute("data-i"); if(!window.confirm("この記憶を 消しますか？")) return; const r = await api("DELETE", "/api/memory/" + encodeURIComponent(id)); showToast(r.ok ? "消しました" : (r.error || "消せませんでした")); memScreen(); return; }
        if(act === "l-edit"){ const id = node.getAttribute("data-i"); const cur = node.parentNode.querySelector("span").textContent.replace(/^\S+\s+/, ""); const t = window.prompt("記憶を 直す（2000文字まで）", cur); if(t === null) return; const r = await api("PUT", "/api/memory/" + encodeURIComponent(id), {text: t, tags: ""}); showToast(r.ok ? "直しました" : (r.error || "直せませんでした")); memScreen(); return; }
        if(act === "l-backup"){ const r = await api("GET", "/api/memory/export"); if(!r.ok){ showToast(r.error || T.down); return; } delete r.ok; const b = new Blob([JSON.stringify(r, null, 1)], {type: "application/json"}), u = URL.createObjectURL(b), a = document.createElement("a"); a.href = u; a.download = "tomopee-memory-" + new Date().toISOString().slice(0, 10) + ".json"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000); return; }
        if(act === "l-restore"){ const f = document.getElementById("tplFile"); if(f) f.click(); return; }
    };
})();
