"use strict";
// ===== カスタマイズAI：日常の相談・ファイルを つくる・覚えさせる・会話ログ（2026-12-06）=====
// ・日常の相談：「📖 ことばの意味」「🔤 読み方」「💬 ちょっと相談」のボタン。AI には「読み（ひらがな）→意味」を先に答えるよう そえる。
// ・ファイル：答えを txt / Word / Excel / PowerPoint / PDF / 画像 / MP3 / MP4 に（chat-aibot-make.js。この端末の中だけで 作る）。
// ・覚えさせる：自作エンジン使用中は エンジンの 記憶（このPC）。ふつうの AI のときは この端末の ブラウザにだけ。「保存する」を押したことだけ。
// ・会話ログ：管理者「以外」の人の会話（文字だけ）を GAS が ドライブに txt で保存し、管理者だけが アプリの「🗂 会話ログ」から 読める。利用者には 画面で 明記する。
//   ふつうの AI（GAS 経由）の会話は 保存する。ローカルエンジンの会話も 保存する（AIBX_LOG_LOCAL。既定は true。 管理者の会話だけは 保存しない）。
(function(){
    const AIBX_LOG_LOCAL = true;       // ローカルエンジン（このPC／別端末／この端末の中）の会話も 保存する（2026-12-07：既定を true に）。 保存したくない ときは false
    const MEM_MAX = 50, MEM_LEN = 200;
    const NOTICE = "📝 この会話は、安全と品質のため、管理者が 見られるように 文字だけ 保存されます（写真・ファイルの 中身は 保存しません）。";
    const ADDON = "\n【日常の相談】ことばの 意味・読み方を 聞かれたら、まず 読み（ひらがな）と 意味を 1〜2行で 答える。表は | 区切り、曲は C4 D4 E4:2 の 音名で 書くと ファイルにできる。";
    const q = (id) => document.getElementById(id);
    const esc = (s) => String(s == null ? "" : s).replace(/[<>&"]/g, (c) => ({"<": "&lt;", ">": "&gt;", "&": "&amp;", "\"": "&quot;"}[c]));
    const uid = () => { try{ return typeof aibUid === "function" ? aibUid() : "x"; }catch(_e){ return "x"; } };
    const isAdmin = () => { try{ return !!feat.isAdmin; }catch(_e){ return false; } };
    const engineOn = () => { try{ const L = window.TomopeeLocal; return !!(L && L.enabled() && L.up() !== false); }catch(_e){ return false; } };
    const lastAssistant = () => { try{ const h = feat.aib.hist; for(let i = h.length - 1; i >= 0; i--) if(h[i].role === "assistant" && h[i].content) return h[i].content; }catch(_e){} return ""; };
    const lastUser = () => { try{ const h = feat.aib.hist; for(let i = h.length - 1; i >= 0; i--) if(h[i].role === "user" && h[i].content) return h[i].content; }catch(_e){} return ""; };

    // ---------- 記憶（ふつうの AI のとき：この端末の ブラウザにだけ）----------
    const memKey = () => "are_aibot_mem_" + uid();
    function memLoad(){ try{ const j = JSON.parse(localStorage.getItem(memKey()) || "[]"); return Array.isArray(j) ? j.filter((m) => m && typeof m.text === "string") : []; }catch(_e){ return []; } }
    function memSave(list){ try{ localStorage.setItem(memKey(), JSON.stringify(list.slice(-MEM_MAX))); return true; }catch(_e){ return false; } }
    const grams = (s) => { const t = String(s).replace(/[\s、。，．,.!?！？「」『』（）()]/g, ""), out = new Set(); for(let i = 0; i < t.length - 1; i++) out.add(t.slice(i, i + 2)); return out; };
    function memRelevant(text){
        const list = memLoad(); if(!list.length) return [];
        const g = grams(text), sc = list.map((m, i) => { let n = 0; grams(m.text).forEach((x) => { if(g.has(x)) n++; }); return {m: m, n: n, i: i}; });
        const hit = sc.filter((x) => x.n > 0).sort((a, b) => b.n - a.n || b.i - a.i).slice(0, 3);
        return (hit.length ? hit : sc.slice(-2)).map((x) => x.m.text.slice(0, 70));
    }
    // AI に わたす キャラ設定：もとの設定 ＋ 日常の相談の そえ書き ＋（ふつうの AI なら）覚えさせたこと
    window.aibxPersona = function(persona, text, max){
        max = max || 800; const base = String(persona || ""); let mem = "";
        if(!engineOn()){ const r = memRelevant(text); if(r.length) mem = "\n【この人が 覚えさせたこと】" + r.map((x) => "・" + x).join(""); }
        const room = Math.max(120, max - ADDON.length - mem.length);
        return (typeof aibWho === "function" ? aibWho(base.slice(0, room)) : base.slice(0, room)) + ADDON + mem;
    };
    async function memAdd(text){
        text = String(text || "").trim().slice(0, MEM_LEN); if(!text) return {ok: false, error: "空です"};
        if(engineOn()){ const r = await window.TomopeeLocal.api("POST", "/api/memory/save", {kind: "long", text: text, confirm: true}); return r && r.ok ? {ok: true, where: "このPCの エンジン"} : {ok: false, error: (r && r.error) || "保存できませんでした"}; }
        const list = memLoad(); if(list.some((m) => m.text === text)) return {ok: true, where: "この端末"};
        list.push({t: Date.now(), text: text}); return memSave(list) ? {ok: true, where: "この端末"} : {ok: false, error: "保存できませんでした（ブラウザの 保存容量）"};
    }
    // 「〇〇って覚えて」を、AI に 送らず ここで 受ける（ふつうの AI のとき）。 true を返したら 送信しない
    window.aibxIntercept = async function(text, files){
        if(engineOn() || (files && files.length)) return false;
        const t = String(text || "").trim(), a = feat.aib, inp = q("aibIn");
        const recall = /(何を覚え|なにを覚え|覚えてること|覚えていること|記憶を見せ|記憶一覧|覚えてる？|覚えてる\?)/.test(t), save = !recall && /(覚えて|おぼえて|記憶して|メモして)/.test(t) && t.length <= 260;
        if(!recall && !save) return false;
        if(inp){ inp.value = ""; if(typeof aibCount === "function") aibCount(); }
        aibAppend("user", t); a.hist.push({role: "user", content: t});
        if(recall){
            const l = memLoad(), r = l.length ? "覚えていることは、これだよ。\n" + l.slice(-8).map((m) => "・" + m.text).join("\n") : "まだ、覚えていることはありません。「〇〇って覚えて」と話しかけてね。";
            aibAppend("assistant", r); a.hist.push({role: "assistant", content: r}); aibSaveHist(); return true;
        }
        let x = t.replace(/(を|って|こと)?(覚えておいて|おぼえておいて|覚えて|おぼえて|記憶して|メモしておいて|メモして)(ね|ください|下さい|ほしい|欲しい)?[。.!！]*$/, "").trim(); if(!x) x = t.replace(/^.*[：:]/, "").trim();
        const b = aibAppend("assistant", x ? "「" + x + "」を、この端末の 中だけの 記憶に 保存しますか？（まだ 保存していません）" : "何を 覚えれば いいか、いっしょに 書いてね。（例：「好きな色は青、覚えて」）");
        a.hist.push({role: "assistant", content: b ? b.textContent : ""}); aibSaveHist();
        if(x && b){
            const row = document.createElement("div"); row.style.cssText = "margin-top:6px;display:flex;gap:6px;flex-wrap:wrap";
            const yes = document.createElement("button"), no = document.createElement("button");
            yes.type = no.type = "button"; yes.className = "button"; no.className = "button-secondary"; yes.textContent = "💾 保存する"; no.textContent = "やめる";
            yes.addEventListener("click", async () => { yes.disabled = no.disabled = true; const r = await memAdd(x); row.textContent = r.ok ? "保存しました（" + r.where + "）" : "⚠ " + r.error; });
            no.addEventListener("click", () => { row.textContent = "保存しませんでした"; });
            row.append(yes, no); b.appendChild(row);
        }
        return true;
    };

    // ---------- 会話ログ（管理者以外。GAS が ドライブに txt で保存）----------
    let logConn = null, logTried = 0, logBusy = false;
    const logQKey = () => "are_aibot_logq_" + uid();
    const logQ = () => { try{ const j = JSON.parse(localStorage.getItem(logQKey()) || "[]"); return Array.isArray(j) ? j : []; }catch(_e){ return []; } };
    const logQSave = (l) => { try{ if(l.length) localStorage.setItem(logQKey(), JSON.stringify(l.slice(-30))); else localStorage.removeItem(logQKey()); }catch(_e){} };
    async function gasConn(){
        try{ const c = typeof aibConn === "function" ? aibConn() : null; if(c) return c; }catch(_e){}
        if(logConn) return logConn;
        if(Date.now() - logTried < 5 * 60 * 1000) return null;
        logTried = Date.now();
        try{ const r = await requireClient().rpc("my_aibot_config"); if(!r.error && r.data && typeof r.data.url === "string" && typeof r.data.token === "string" && r.data.token && aibUrlOk(r.data.url)) logConn = {url: r.data.url, token: r.data.token}; }catch(_e){}
        return logConn;
    }
    async function jwtOf(){ try{ const s = await requireClient().auth.getSession(); return s && s.data && s.data.session ? s.data.session.access_token : ""; }catch(_e){ return ""; } }
    const myName = () => { try{ return (typeof profileDisplayName === "function" && state.profile ? profileDisplayName(state.profile) : "") || "user"; }catch(_e){ return "user"; } };
    async function gasPost(conn, body, ms){
        const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), ms || 20000);
        try{
            const res = await fetch(conn.url, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify(body), redirect: "follow", credentials: "omit", referrerPolicy: "no-referrer", signal: ctl.signal});
            return await res.json();
        }catch(_e){ return null; }
        finally{ clearTimeout(timer); }
    }
    async function logFlush(){
        if(logBusy) return; const list = logQ(); if(!list.length) return;
        logBusy = true;
        try{
            const conn = await gasConn(), jwt = await jwtOf(); if(!conn || !jwt) return;
            const r = await gasPost(conn, {action: "aiblog", op: "add", token: conn.token, jwt: jwt, name: myName(), entries: list.slice(0, 6)});
            if(r && r.ok){ logQSave(logQ().slice(Math.min(6, list.length))); if(logQ().length){ logBusy = false; setTimeout(logFlush, 500); } }
        }finally{ logBusy = false; }
    }
    function logAdd(u, a, path){
        if(isAdmin()) return;                                   // 管理者の会話は 保存しない
        if(path === "local" && !AIBX_LOG_LOCAL) return;          // ローカルエンジンの会話は AIBX_LOG_LOCAL が false のときだけ 保存しない
        const l = logQ(); l.push({t: Date.now(), u: String(u || "").slice(0, 4000), a: String(a || "").slice(0, 4000), path: path}); logQSave(l); logFlush();
    }

    // ---------- 答えの あとに（ファイルの ボタン・会話ログ）----------
    window.aibxReply = function(bubble, userText, reply, path){
        try{
            logAdd(userText, reply, path);
            try{ localStorage.setItem("are_aibot_logok_" + uid(), "1"); }catch(_e){}
            if(!bubble) return;
            bubble._aibxText = String(reply || "");
            const fmt = window.AIBM ? window.AIBM.guessFormat(userText) : "";
            if(fmt){
                const row = document.createElement("div"); row.style.cssText = "margin-top:6px";
                const b = document.createElement("button"); b.type = "button"; b.className = "button"; b.setAttribute("data-t", "aibot:x-mk"); b.setAttribute("data-f", fmt);
                b.textContent = "⬇ " + window.AIBM.FORMATS[fmt].label + "を つくる"; row.appendChild(b); bubble.appendChild(row);
            }
        }catch(_e){ /* ボタンが 出ないだけ */ }
    };

    // ---------- 画面（ボタン群）----------
    // 「＋」ボタン：ことばの意味・読み方・相談・ファイル・記憶・会話ログ は すべて この中（2026-12-07）
    window.aibxPaint = function(){
        const log = q("aibLog"); if(!log || q("aibxBar")) return;
        const chip = (act, label, extra) => '<button type="button" class="button-secondary" data-t="aibot:' + act + '" style="padding:6px 12px;font-size:.92em;text-align:left"' + (extra || "") + ">" + label + "</button>";
        const bar = document.createElement("div"); bar.id = "aibxBar"; bar.hidden = true; bar.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px;margin:6px 0;padding:8px;border:1px solid rgba(255,255,255,.18);border-radius:12px";
        bar.hidden = true; bar.style.display = "none";
        bar.innerHTML = chip("x-q", "📖 ことばの意味", ' data-k="mean"') + chip("x-q", "🔤 読み方", ' data-k="read"') + chip("x-q", "💬 ちょっと相談", ' data-k="talk"') + chip("x-file", "📎 直前の答えを ファイルに") + chip("x-mem", "🧠 覚えさせる") + chip("x-memlist", "📒 記憶") + (isAdmin() ? chip("x-logs", "🗂 会話ログ（管理者）") : "");
        const mk = document.createElement("div"); mk.id = "aibxMk"; mk.style.cssText = "display:none;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0";
        log.insertAdjacentElement("afterend", bar); bar.insertAdjacentElement("afterend", mk);
        if(!isAdmin()){ const nt = document.createElement("div"); nt.className = "meta"; nt.id = "aibxNotice"; nt.style.cssText = "font-size:.8em;opacity:.85"; nt.textContent = NOTICE; mk.insertAdjacentElement("afterend", nt); }
        const send = q("aibSend");
        if(send && !q("aibxPlus")){ const pb = document.createElement("button"); pb.type = "button"; pb.id = "aibxPlus"; pb.className = "button-secondary"; pb.setAttribute("data-t", "aibot:x-plus"); pb.setAttribute("aria-label", "ひらく（ことばの意味・読み方・相談・ファイル・記憶）"); pb.style.cssText = "font-size:1.25em;font-weight:700;padding:6px 16px"; pb.textContent = "＋"; send.insertAdjacentElement("beforebegin", pb); }
        if(!isAdmin()){
            try{ if(!localStorage.getItem("are_aibot_logok_" + uid())) aibAppend("note", NOTICE); }catch(_e){}      // はじめて つかう人には 会話の 中にも 明記（さいしょの 送信まで）
        }
        logFlush();
    };
    function plusToggle(force){ const bar = q("aibxBar"); if(!bar) return; const show = force === undefined ? bar.style.display === "none" : !!force; bar.hidden = !show; bar.style.display = show ? "grid" : "none"; const pb = q("aibxPlus"); if(pb){ pb.textContent = show ? "×" : "＋"; pb.setAttribute("aria-expanded", show ? "true" : "false"); } }

    function pickFormat(node){
        const box = q("aibxMk"); if(!box) return;
        const A = window.AIBM; if(!A){ showToast("ファイル作成の 部品が 読みこめていません。"); return; }
        if(!lastAssistant()){ showToast("まだ 答えが ありません。さきに 話しかけてね。"); return; }
        if(box.style.display !== "none"){ box.style.display = "none"; return; }
        box.style.display = "flex";
        box.innerHTML = '<select id="aibxFmt" aria-label="ファイルの 種類">' + Object.keys(A.FORMATS).map((k) => '<option value="' + k + '">' + esc(A.FORMATS[k].label) + "</option>").join("") + '</select><button type="button" class="button" data-t="aibot:x-mk">⬇ つくる</button><span class="meta" id="aibxMsg"></span>';
        void node;
    }
    async function makeFile(node){
        const A = window.AIBM; if(!A) return;
        const bub = node.closest ? node.closest(".aib-msg") : null;
        const fmt = node.getAttribute("data-f") || (q("aibxFmt") && q("aibxFmt").value) || "txt";
        const text = (bub && bub._aibxText) || lastAssistant(); if(!text){ showToast("もとに する 答えが ありません。"); return; }
        const msg = q("aibxMsg"), btn = node; const old = btn.textContent;
        btn.disabled = true; btn.textContent = "つくっています…"; if(msg) msg.textContent = fmt === "mp4" ? "動画は 録画するので 数十秒 かかります。このまま おまちください。" : "";
        try{
            const r = await A.build(fmt, text); A.download(r);
            showToast("できました");
            if(msg){ msg.innerHTML = "<div>できました：" + esc(r.name) + "</div>" + (r.note ? "<div>" + esc(r.note) + "</div>" : ""); }
        }catch(e){
            const m = String(e && e.message || e), t = m === "mp3_lib" ? "MP3 の 部品が 読みこめませんでした。ネットワークを 確かめて もういちど。" : m === "mp4_unsupported" ? "この ブラウザでは 動画の 録画が できません。" : m === "webp_unsupported" ? "この ブラウザは WebP に できません。PNG か JPEG を ためしてください。" : "つくれませんでした。（" + m.slice(0, 60) + "）";
            showToast(t); if(msg) msg.textContent = t;
        }finally{ btn.disabled = false; btn.textContent = old; }
    }

    // ---------- 記憶の画面（ふつうの AI のとき）----------
    function memScreen(){
        const l = memLoad();
        openSheet(toolHead("📒 覚えさせたこと（この端末の ブラウザだけ）", "「保存する」を 押したことだけが ここに あります。AI に 聞くとき、関係しそうな ものが 少しだけ 添えられます。") +
            '<div>' + (l.length ? l.slice().reverse().map((m, i) => '<div class="meta" style="display:flex;gap:6px;align-items:center;margin:4px 0"><span style="flex:1;word-break:break-word">' + esc(m.text) + '</span><button type="button" class="button-secondary" data-t="aibot:x-memdel" data-i="' + (l.length - 1 - i) + '" style="padding:2px 8px">消す</button></div>').join("") : '<div class="meta">まだ ありません。「🧠 覚えさせる」や「〇〇って覚えて」で 追加できます。</div>') + "</div>" +
            '<div class="row"><button type="button" class="button-secondary" data-t="aibot:back">もどる</button></div>');
    }

    // ---------- 管理者：会話ログを 読む ----------
    async function logsScreen(filter){
        if(!isAdmin()) return;
        const conn = await gasConn(), jwt = await jwtOf(); if(!conn || !jwt){ showToast("GAS に つながりません。しばらくして もういちど。"); return; }
        showToast("会話ログを よんでいます…");
        const r = await gasPost(conn, {action: "aiblog", op: "list", token: conn.token, jwt: jwt, q: filter || ""}, 30000);
        if(!r || !r.ok){ showToast("よめませんでした" + (r && r.code ? "（" + r.code + "）" : "") + "。GAS を 新しい版に 更新したか 確かめてください。"); return; }
        openSheet(toolHead("🗂 会話ログ（管理者だけ）", "管理者「以外」の人との 会話（文字だけ）が、1日 1人 1ファイルで ドライブに 保存されています。古い ものは 自動で ごみ箱へ 行きます。") +
            '<div class="row"><input id="aibxLq" type="search" placeholder="名前・日付で さがす（例：20261206）" value="' + esc(filter || "") + '"><button type="button" class="button-secondary" data-t="aibot:x-logs">さがす</button></div>' +
            '<div class="meta">' + r.total + '件' + (r.total > r.files.length ? "（新しい " + r.files.length + "件を 表示）" : "") + "</div>" +
            '<div style="max-height:46vh;overflow:auto;display:grid;gap:4px" data-i18n-skip>' + (r.files.length ? r.files.map((f) => '<button type="button" class="button-secondary" data-t="aibot:x-logread" data-n="' + esc(f.name) + '" style="text-align:left;word-break:break-all">' + esc(f.name) + "（" + Math.max(1, Math.round(f.size / 1024)) + "KB）</button>").join("") : '<div class="meta">まだ ありません。</div>') + "</div>" +
            '<div class="row"><button type="button" class="button-secondary" data-t="aibot:back">もどる</button></div>');
    }
    async function logRead(name){
        const conn = await gasConn(), jwt = await jwtOf(); if(!conn || !jwt) return;
        const r = await gasPost(conn, {action: "aiblog", op: "read", token: conn.token, jwt: jwt, name: name}, 30000);
        if(!r || !r.ok){ showToast("よめませんでした。"); return; }
        window._aibxLogCur = {name: name, text: r.text};
        openSheet(toolHead("🗂 " + esc(name), "管理者だけが 見られます。") + '<pre data-i18n-skip style="white-space:pre-wrap;word-break:break-word;max-height:52vh;overflow:auto;font-size:.85em;margin:0">' + esc(r.text) + "</pre>" + (r.cut ? '<div class="meta">（長いので 先頭の 部分だけ）</div>' : "") +
            '<div class="row"><button type="button" class="button-secondary" data-t="aibot:x-logs">← 一覧</button><button type="button" class="button" data-t="aibot:x-logsave">⬇ txt で 保存</button><button type="button" class="button-secondary" data-t="aibot:x-logdel" data-n="' + esc(name) + '">🗑 ごみ箱へ</button></div>');
    }

    window.aibxAction = async function(act, node){
        if(act === "x-plus"){ plusToggle(); return; }
        if(act !== "x-mk") plusToggle(false);
        if(act === "x-q"){
            const k = node.getAttribute("data-k"), inp = q("aibIn"); if(!inp) return;
            const tpl = k === "mean" ? ["「", "」の 意味を 教えて"] : k === "read" ? ["「", "」の 読み方を 教えて"] : ["ちょっと 相談したいことが あるんだ。", ""];
            inp.value = tpl[0] + tpl[1]; inp.focus(); const p = tpl[0].length; try{ inp.setSelectionRange(p, p); }catch(_e){} if(typeof aibCount === "function") aibCount(); return;
        }
        if(act === "x-file"){ pickFormat(node); return; }
        if(act === "x-mk"){ await makeFile(node); return; }
        if(act === "x-mem"){
            const cur = (lastUser() || "").replace(/\n【.*$/s, "").slice(0, MEM_LEN), t = window.prompt("AI に 覚えさせたいことを 書いてください（" + MEM_LEN + "文字まで。保存したことだけ 覚えます）", cur); if(t == null) return;
            const r = await memAdd(t); showToast(r.ok ? "覚えました（" + r.where + "）" : (r.error || "保存できませんでした")); return;
        }
        if(act === "x-memlist"){ if(engineOn() && typeof aibLocalAction === "function"){ await aibLocalAction("l-mem", node); return; } memScreen(); return; }
        if(act === "x-memdel"){ const l = memLoad(), i = parseInt(node.getAttribute("data-i"), 10); if(i >= 0 && i < l.length){ l.splice(i, 1); memSave(l); } memScreen(); return; }
        if(act === "x-logs"){ const i = q("aibxLq"); await logsScreen(i ? i.value.trim() : ""); return; }
        if(act === "x-logread"){ await logRead(node.getAttribute("data-n") || ""); return; }
        if(act === "x-logsave"){ const c = window._aibxLogCur; if(c && window.AIBM){ window.AIBM.download({blob: new Blob(["﻿", c.text], {type: "text/plain;charset=utf-8"}), name: c.name}); } return; }
        if(act === "x-logdel"){
            const n = node.getAttribute("data-n") || ""; if(!n || !window.confirm("このログを ごみ箱へ 入れますか？\n" + n)) return;
            const conn = await gasConn(), jwt = await jwtOf(); if(!conn || !jwt) return;
            const r = await gasPost(conn, {action: "aiblog", op: "trash", token: conn.token, jwt: jwt, name: n}, 30000); showToast(r && r.ok ? "ごみ箱へ 入れました" : "できませんでした"); await logsScreen(""); return;
        }
    };
})();
