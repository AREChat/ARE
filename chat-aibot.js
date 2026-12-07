"use strict";
// ===== カスタマイズAI（自分専用）=====
// ・入口：いちばん上のショートカットバーの「6つ目（🤖）」（はじめから入っています）と、「その他」の ツール。
// ・つかえる人：管理者・家庭（家族）・社員・友人。区分「その他」の人には 出さず、動きません（chat-segments.js の区分けを つかいます）。
//     区分が まだ わからない間（読み込み前・読み込み失敗）も 出しません（安全がわに たおす）。
// ・ひとりひとり 別々：記録・せってい（名前・キャラ設定）は、アカウントごとに この端末へ 別々に 保存します。URL・合言葉は 画面に 出しません（全員・管理者も）。
// ・ほかの人の情報は 一切 入りません：
//     この機能は、チャット（部屋・メッセージ・ユーザー一覧・プロフィール）を 読みません。
//     AIに送るのは「このbotの 画面で あなたが 打った 文章」と「キャラ設定」だけです。
// ・AIとの やりとりは あなたの Google Apps Script（GAS「AIbot」）だけを 通ります。Supabase には 何も 保存しません。
//     APIキーは GAS の「スクリプト プロパティ」にだけ 入れます。この ファイル・GitHub・ブラウザには 書きません。
// ・GASの URL と 合言葉は、サーバー（Supabase の private 表）にだけ 置き、画面には 出しません（GitHub にも 置きません）。
// ・会話の きろくは、この端末のブラウザにだけ 保存します（「きろくを消す」で 消せます）。

const AIB_MAX_SAVE = 80, AIB_SEND_LAST = 12, AIB_MAX_INPUT = 4000, AIB_MAX_PERSONA = 800, AIB_MAX_FILES = 10, AIB_IMG_SEND = 4, AIB_IMG_SIDE = 768;
const AIB_DEFAULT_PERSONA = "あなたは「カスタマイズAI」。持ち主だけの、気さくで やさしい 日本語の 相棒です。くだけた 話し言葉で、短めに（3〜5文）答えてください。わからないことは わからないと言い、むりに 作り話をしません。";
const AIB_TONES = [
    ["気さくな相棒", AIB_DEFAULT_PERSONA],
    ["ていねいな先生", "あなたは「カスタマイズAI」。ていねいで わかりやすい 先生です。むずかしい ことは たとえ話で 説明し、最後に ひとこと 確認の 質問をします。です・ます調で、短めに。"],
    ["おだやかな聞き役", "あなたは「カスタマイズAI」。おだやかな 聞き役です。まず 気持ちを うけとめてから、短く 返します。説教や 決めつけは しません。"],
    ["元気なコーチ", "あなたは「カスタマイズAI」。明るく 元気な コーチです。小さな 一歩を ほめて、次に やることを 1つだけ 提案します。短く、前向きに。"]
];

feat.aib = {busy:false, uid:"", shared:null, sharedTried:false, hist:[], cfg:{url:"", token:"", persona:AIB_DEFAULT_PERSONA, name:"", open:"sheet", qaFirst:true}, files:[], tab:false, loaded:false};

/** つかってよい人か：管理者／家庭／社員／友人。区分「その他」・区分が不明のあいだは false */
function aibAllowed(){
    try{
        const f = typeof segSt !== "undefined" ? segSt.flags : null;
        if(!f || f.provisional) return false;           // 区分が まだ わからない
        if(f.other) return false;                       // 区分「その他」
        return true;
    }catch(_e){ return false; }
}
function aibUid(){ return state.user ? state.user.id : "x"; }
function aibCfgKey(){ return "are_aibot_cfg_" + aibUid(); }
function aibHistKey(){ return "are_aibot_hist_" + aibUid(); }

function aibLoad(){
    const a = feat.aib;
    try{
        const c = JSON.parse(localStorage.getItem(aibCfgKey()) || "{}") || {};
        a.cfg.url = "";      // URL・合言葉は、画面からは 入れません（サーバーの共通の設定だけを つかいます）。前に入れた分も つかいません
        a.cfg.token = "";
        a.cfg.persona = typeof c.persona === "string" && c.persona.trim() ? c.persona.replace(/カスタマイズAIbot/g, "カスタマイズAI").slice(0, AIB_MAX_PERSONA) : AIB_DEFAULT_PERSONA;
        a.cfg.open = c.open === "tab" ? "tab" : "sheet";
        a.cfg.qaFirst = c.qaFirst !== false;
        a.cfg.name = typeof c.name === "string" && c.name.trim() && !/^(カスタマイズAI|カスタマイズAI|AIともぴー)$/.test(c.name.trim()) ? c.name.trim().slice(0, 20) : "";
        const h = JSON.parse(localStorage.getItem(aibHistKey()) || "[]");
        a.hist = Array.isArray(h) ? h.filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string").slice(-AIB_MAX_SAVE) : [];
    }catch(_e){ a.hist = []; }
    a.loaded = true; a.uid = aibUid();
}
/** アカウントが かわったら、そのアカウントの きろくを 読みなおす（ほかの人の きろくが 見えないように） */
function aibEnsure(){ if(!feat.aib.loaded || feat.aib.uid !== aibUid()){ feat.aib.busy = false; feat.aib.shared = null; feat.aib.sharedTried = false; aibLoad(); } }
function aibSaveCfg(){ try{ localStorage.setItem(aibCfgKey(), JSON.stringify(feat.aib.cfg)); }catch(_e){ showToast("保存できませんでした（ブラウザの保存容量がいっぱいかもしれません）。"); } }
function aibSaveHist(){ try{ localStorage.setItem(aibHistKey(), JSON.stringify(feat.aib.hist.slice(-AIB_MAX_SAVE))); }catch(_e){ /* 続行 */ } }

/** 共通の設定（URL・合言葉）を サーバーから受け取る。区分「その他」には サーバーが渡さない。メモリにだけ置き、端末には 保存しない */
async function aibLoadShared(){
    if(window.TomopeeLocal && window.TomopeeLocal.usable()) return;      // ローカルエンジン使用中は Supabase（my_aibot_config）に つながない
    const a = feat.aib;
    if(a.shared || a.sharedTried && a.sharedUid === aibUid()) return;
    if(a.sharedBusy) return;
    a.sharedBusy = true;
    try{
        const r = await requireClient().rpc("my_aibot_config");
        if(!r.error){                                   // 答えが返った（渡さない人には null）。通信しっぱいのときは、あとで もういちど ためす
            a.sharedTried = true; a.sharedUid = aibUid();
            if(r.data && aibUrlOk(r.data.url) && typeof r.data.token === "string" && r.data.token) a.shared = {url:r.data.url, token:r.data.token};
        }
    }catch(_e){ /* 通信しっぱい：自分の設定だけで つかう */ }
    a.sharedBusy = false;
}
/** いま つかう URL と 合言葉（サーバーの共通の設定だけ。画面には 出さず、変えることも できません） */
function aibConn(){
    const a = feat.aib;
    if(a.shared) return {url:a.shared.url, token:a.shared.token, own:false};
    return null;
}

/** GAS の URL か（https://script.google.com/macros/s/…/exec の形だけ ゆるす） */
function aibUrlOk(u){ return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(String(u || "").trim()); }

// ---------- 入口（ピン止め・ツール）----------
function initAiBot(){
    registerTool("aibot", onAiBotAction);
    ensureAibotCss();
    try{ if(new URLSearchParams(location.search).get("aibot") === "1") aibBootTab(); }catch(_e){ /* ふつうの画面のまま */ }
    const sync = () => aibotSyncEntrances();
    sync();
    feat.timers.push(setInterval(sync, 2500));   // 管理者かどうかが わかってから 出す／出さない
}

function aibotSyncEntrances(){
    const show = aibAllowed();
    const old = document.getElementById("aibotPin"); if(old) old.remove();   // 以前の「チャット一覧の上のカード」は もう出さない（ショートカットの6つ目に入っています）
    const tool = document.querySelector('[data-tool="aibot"]');
    if(tool){ tool.style.display = show ? "" : "none"; }
    if(show && !feat.aib.shared && !feat.aib.sharedTried){
        const L = window.TomopeeLocal;
        if(L && L.enabled()){      // ローカルエンジンが 使えるか 先に 確かめる（使えるなら Supabase へは つながない）。 使えなければ 共通設定を 受け取る
            if(!feat.aib.probing){ feat.aib.probing = true; L.reachable().catch(() => false).then(() => { feat.aib.probing = false; if(!L.usable()) aibLoadShared(); }); }
        }else aibLoadShared();
    }
    if(typeof qkPaintBar === "function") qkPaintBar();   // ショートカットの 6つ目の出し入れ
}
/** 名前：ふつうの 人は「カスタマイズAI」。「AIともぴー」と 呼ぶのは 管理者だけ（2026-12-07） */
function aibLabel(){ return feat.isAdmin ? "AIともぴー" : "カスタマイズAI"; }
function aibWho(t){ return feat.isAdmin ? String(t || "").replace(/カスタマイズAI|カスタマイズAI/g, "AIともぴー") : String(t || "").replace(/カスタマイズAI/g, "カスタマイズAI"); }
function aibName(){ return feat.aib.cfg.name || aibLabel(); }

function ensureAibotCss(){
    if(document.getElementById("aibotCss")) return;
    const s = document.createElement("style"); s.id = "aibotCss";
    s.textContent = ".aib-pin{width:100%;text-align:left;margin:6px 0;border:2px solid #ffb84a;background:linear-gradient(135deg,rgba(255,184,74,.18),rgba(255,122,74,.12))}" +
        ".aib-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;position:sticky;top:0;z-index:6;background:var(--panel,#16213a);padding:2px 0 6px;margin:0 0 2px}.aib-barl,.aib-barr{display:inline-flex;align-items:center;gap:8px}" +
        "#profileSheet .sheet-x.aib-x{position:static;float:none;margin:0;flex:none}.aib-ico{width:44px;height:44px;border-radius:50%;border:1px solid var(--border,#ccc);background:var(--panel,#fff);color:inherit;font-size:20px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0}.aib-act{display:flex;gap:8px}.aib-act>button{flex:1 1 0;min-height:44px}" +
        ".aib-log{max-height:46vh;min-height:140px;overflow:auto;display:flex;flex-direction:column;gap:6px;padding:6px 2px}" +
        ".aib-msg{max-width:86%;padding:8px 12px;border-radius:14px;white-space:pre-wrap;word-break:break-word;line-height:1.5}" +
        ".aib-msg.user{align-self:flex-end;background:var(--accent,#2f6df6);color:#fff;border-bottom-right-radius:4px}" +
        ".aib-msg.assistant{align-self:flex-start;background:rgba(127,127,127,.18);border-bottom-left-radius:4px}" +
        ".aib-msg.note{align-self:center;font-size:.85em;opacity:.75;background:none}" +
        ".aib-in{width:100%;min-height:54px;resize:vertical}" +
        ".aib-tray{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}.aib-tray:empty{display:none}" +
        ".aib-chip{display:flex;align-items:center;gap:6px;max-width:210px;padding:3px 6px 3px 3px;border-radius:10px;border:1px solid rgba(127,127,127,.4);background:rgba(127,127,127,.12);font-size:12px}" +
        ".aib-chip img{width:34px;height:34px;object-fit:cover;border-radius:7px}.aib-chip .ic{width:34px;height:34px;display:flex;align-items:center;justify-content:center;font-size:20px}" +
        ".aib-chip .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}.aib-chip button{border:0;background:none;color:inherit;cursor:pointer;font-size:14px;padding:2px 4px}" +
        ".aib-cnt{text-align:right;font-size:11px;opacity:.65;margin:2px 4px}" +
        ".aib-att{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:4px}.aib-att img{width:88px;height:88px;object-fit:cover;border-radius:10px}.aib-att span{font-size:12px;padding:3px 8px;border-radius:8px;background:rgba(255,255,255,.22)}" +
        "body.aib-tab #profileModal{padding:0!important;align-items:stretch!important;justify-content:center!important;background:var(--bg,#0e1626)!important}" +
        "body.aib-tab #profileSheet{width:100vw!important;max-width:1180px!important;height:100vh!important;height:100dvh!important;max-height:none!important;border-radius:0!important;display:flex;flex-direction:column;padding:12px 18px 14px!important;box-sizing:border-box}" +
        "body.aib-tab #profileSheet .sheet-x{display:none!important}" +
        "body.aib-tab .aib-log{flex:1 1 auto;max-height:none!important;min-height:0;gap:10px;padding:10px 4px}" +
        "body.aib-tab .aib-msg{max-width:min(74%,820px);font-size:16px;padding:10px 15px;line-height:1.65}" +
        "body.aib-tab .aib-in{min-height:86px;font-size:16px}" +
        "body.aib-tab .aib-att img{width:150px;height:150px}";
    document.head.appendChild(s);
}

// ---------- 画面 ----------
function openAiBot(){
    if(!aibAllowed()){ showToast("この機能は、いまのアカウントでは つかえません。"); return; }
    aibEnsure();
    if(!feat.aib.tab && feat.aib.cfg.open === "tab" && aibOpenTab()) return;      // 「新しいタブで ひらく」を えらんでいる人は、新しいタブへ
    aibRenderMain();
    if(!aibConn()) aibLoadShared().then(() => { if(aibConn() && document.getElementById("aibLog") && !el.profileModal.hidden) aibRenderMain(); });
}
/** せってい画面の ローカルエンジン ボタン：オン／オフを きりかえるだけ */
function aibLeLabel(){ const L = window.TomopeeLocal; const on = !L || L.cfg().on; return "🖥 ローカルエンジン：" + (on ? "オン" : "オフ"); }
function aibEngineTagHtml(){
    const L = window.TomopeeLocal, tap = (t) => '<button type="button" data-t="aibot:l-open" style="background:none;border:0;padding:0;margin:0;font:inherit;color:inherit;text-align:left;cursor:pointer">' + t + "</button>";
    if(!L) return "🖥 ローカルエンジン：なし";
    return tap(L.cfg().on ? "🖥 ローカルエンジン：オン" : "🖥 ローカルエンジン：オフ");
}
function aibProbeTag(){ try{ const L = window.TomopeeLocal; if(L && L.enabled()) L.reachable().then(() => { const e = document.getElementById("aibEngineTag"); if(e) e.innerHTML = aibEngineTagHtml(); }); }catch(_e){} }
function aibRenderMain(){
    const a = feat.aib, ready = !!aibConn() || !!(window.TomopeeLocal && window.TomopeeLocal.enabled());
    const ico = (act, ic, label, extra) => '<button type="button" class="aib-ico" data-t="aibot:' + act + '" aria-label="' + label + '" title="' + label + '"' + (extra || "") + '>' + ic + '</button>';
    openSheet('<div class="aib-bar" id="aibBar"><span class="aib-barl" id="aibBarL">' + ico("settings", "⚙", "せってい") + '</span><span class="aib-barr">' + (a.tab ? ico("exit", "⏏", "このタブを 閉じる") : ico("tab", "🗗", "新しいタブで ひらく")) + '</span></div>' +
        toolHead("🤖 " + escapeHtml(aibName()), "") +
        '<div class="meta" id="aibEngineTag">' + aibEngineTagHtml() + '</div>' +
        (ready ? "" : '<div class="meta" style="color:#ff9a4a">⚠ じゅんび中です。少し まってから もういちど ひらいてください。ずっと このままのときは、管理者に 伝えてください。</div>') +
        '<div class="aib-log" id="aibLog" aria-live="polite"></div>' +
        '<div class="aib-tray" id="aibTray"></div>' +
        '<textarea id="aibIn" class="aib-in" maxlength="' + AIB_MAX_INPUT + '" placeholder="ここに 書いて「送る」（Ctrl+Enter でも 送れます。' + AIB_MAX_INPUT + '文字まで）"></textarea>' +
        '<div class="aib-cnt"><span id="aibCnt">0</span> / ' + AIB_MAX_INPUT + ' 文字　／　写真・動画・ファイルは ' + AIB_MAX_FILES + 'こまで</div>' +
        '<input type="file" id="aibFiles" multiple hidden>' +
        '<div class="row aib-act"><button type="button" class="button-secondary" data-t="aibot:attach">📎 ファイル選択</button><button type="button" class="button" id="aibSend" data-t="aibot:send">送る</button></div>');
    try{ const x = el.profileSheet.querySelector(".sheet-x"), L = document.getElementById("aibBarL"); if(x && L){ x.classList.add("aib-x"); L.insertBefore(x, L.firstChild); } }catch(_e){ /* × は そのまま */ }
    aibProbeTag();
    const log = document.getElementById("aibLog");
    a.hist.forEach((m) => aibAppend(m.role, m.content));
    const inp = document.getElementById("aibIn");
    inp.addEventListener("keydown", (e) => { if(e.key === "Enter" && (e.ctrlKey || e.metaKey) && !e.isComposing){ e.preventDefault(); aibSend(); } });
    inp.addEventListener("input", aibCount);
    inp.addEventListener("paste", (e) => { try{ const fl = e.clipboardData && e.clipboardData.files; if(fl && fl.length){ e.preventDefault(); aibAddFiles(fl); } }catch(_e){ /* ふつうの 貼りつけ */ } });
    const fi = document.getElementById("aibFiles");
    if(fi) fi.addEventListener("change", () => { aibAddFiles(fi.files); fi.value = ""; });
    aibPaintTray(); aibCount();
    try{ if(typeof aibxPaint === "function") aibxPaint(); }catch(_e){ /* ボタンが 出ないだけ */ }
    log.scrollTop = log.scrollHeight;
}
// ===== 新しいタブ（大きな画面）=====
function aibTabUrl(){ try{ return new URL("chat.html?aibot=1", location.href).href; }catch(_e){ return "chat.html?aibot=1"; } }
/** 新しいタブで ひらく。ひらけたら true（ポップアップが ブロックされたら false） */
function aibOpenTab(){
    let w = null;
    try{ w = window.open(aibTabUrl(), "_blank"); }catch(_e){ w = null; }
    if(!w) return false;
    try{ w.opener = null; }catch(_e){ /* 何もしない */ }
    try{ closeSheet(); }catch(_e){ /* 何もしない */ }
    return true;
}
function aibExitTab(){
    feat.aib.exited = true;
    try{ window.close(); }catch(_e){ /* 何もしない */ }
    setTimeout(() => { try{ location.href = new URL("chat.html", location.href).href; }catch(_e){ /* 何もしない */ } }, 400);
}
/** ?aibot=1 で ひらかれたとき：ログインが わかったら、大きな画面で カスタマイズAIを ひらく */
function aibBootTab(){
    feat.aib.tab = true;
    const mark = () => { try{ document.body.classList.add("aib-tab"); document.title = aibLabel(); }catch(_e){ /* 何もしない */ } };
    if(document.body) mark(); else document.addEventListener("DOMContentLoaded", mark);
    let n = 0;
    const t = setInterval(() => {
        n++;
        if(state.user && aibAllowed()){ clearInterval(t); try{ openAiBot(); }catch(_e){ /* 何もしない */ } aibWatchTab(); }
        else if(n > 120){ clearInterval(t); try{ showToast("この機能は、いまのアカウントでは つかえません。"); }catch(_e){ /* 何もしない */ } }
    }, 500);
}
function aibWatchTab(){
    // 大きな画面では、まちがって 閉じても すぐ もどす
    feat.timers.push(setInterval(() => { try{ if(feat.aib.tab && !feat.aib.exited && el.profileModal.hidden) openAiBot(); }catch(_e){ /* 何もしない */ } }, 1200));
}

// ===== 文字数・ファイル（写真・動画・ほか。10こまで）=====
function aibCount(){ const i = document.getElementById("aibIn"), c = document.getElementById("aibCnt"); if(i && c) c.textContent = String(i.value.length); }
// ファイルの 10しゅるい：写真・動画・音声・PDF・Word・Excel・スライド・テキスト・圧縮ファイル・そのほか
const AIB_KIND = {image:["🖼", "写真", "まい"], video:["🎬", "動画", "こ"], audio:["🎵", "音声", "こ"], pdf:["📕", "PDF", "こ"], word:["📝", "Word", "こ"], excel:["📊", "Excel", "こ"], slide:["📽", "スライド", "こ"], text:["📄", "テキスト", "こ"], zip:["🗜", "圧縮ファイル", "こ"], file:["📎", "そのほか", "こ"]};
function aibKind(f){
    const t = String(f.type || "").toLowerCase(), n = String(f.name || "").toLowerCase();
    if(/^image\//.test(t) || /\.(jpe?g|png|gif|webp|bmp|heic|heif|avif|svg)$/.test(n)) return "image";
    if(/^video\//.test(t) || /\.(mp4|mov|m4v|webm|mkv|avi|3gp)$/.test(n)) return "video";
    if(/^audio\//.test(t) || /\.(mp3|wav|m4a|aac|ogg|flac|opus)$/.test(n)) return "audio";
    if(t === "application/pdf" || /\.pdf$/.test(n)) return "pdf";
    if(/\.(docx?|dotx|odt|rtf|pages)$/.test(n)) return "word";
    if(/\.(xlsx?|xlsm|ods|numbers)$/.test(n)) return "excel";
    if(/\.(pptx?|odp|key)$/.test(n)) return "slide";
    if(/^text\//.test(t) || /\.(txt|md|csv|tsv|json|log|xml|html?|css|js|ts|py|java|c|cpp|cs|go|rs|sh|yml|yaml|ini|sql|srt|vtt)$/.test(n)) return "text";
    if(/\.(zip|7z|rar|tar|gz|tgz)$/.test(n)) return "zip";
    return "file";
}
function aibCleanName(n){ return String(n || "").replace(/[\u0000-\u001f\u007f<>]/g, "").slice(0, 40) || "名前なし"; }
function aibAddFiles(list){
    const a = feat.aib; let over = 0;
    Array.from(list || []).forEach((f) => {
        if(!f) return;
        if(a.files.some((x) => x.file.name === f.name && x.file.size === f.size && x.file.lastModified === f.lastModified)) return;
        if(a.files.length >= AIB_MAX_FILES){ over++; return; }
        const kind = aibKind(f); let url = "";
        if(kind === "image"){ try{ url = URL.createObjectURL(f); }catch(_e){ url = ""; } }
        a.files.push({file:f, kind, name:aibCleanName(f.name), size:f.size || 0, url});
    });
    if(over) showToast("写真・動画・ファイルは " + AIB_MAX_FILES + "こまでです。");
    aibPaintTray();
}
function aibPaintTray(){
    const tr = document.getElementById("aibTray"); if(!tr) return;
    tr.innerHTML = feat.aib.files.map((f, i) =>
        '<div class="aib-chip" title="' + escapeHtml(f.name) + '">' + (f.url ? '<img src="' + f.url + '" alt="">' : '<span class="ic">' + AIB_KIND[f.kind][0] + '</span>') +
        '<span class="nm">' + escapeHtml(f.name) + '</span><button type="button" data-t="aibot:rmfile" data-i="' + i + '" aria-label="はずす">✕</button></div>').join("");
}
/** AI に 送る「つけたもの」のメモ（名前・種類だけ。中身は 写真だけ 小さくして 別に 送る） */
function aibFileNote(files){
    const by = {}; files.forEach((f) => { (by[f.kind] = by[f.kind] || []).push(f); });
    const parts = Object.keys(by).map((k) => { const l = by[k], K = AIB_KIND[k]; return K[1] + " " + l.length + K[2] + "（" + l.slice(0, 3).map((f) => f.name).join("・") + (l.length > 3 ? " ほか" : "") + "）"; });
    return "【つけたもの】" + parts.join("／");
}
/** QA.json で 添付に こたえるための 目印ことば */
function aibFileMarks(files){
    if(!files || !files.length) return "";
    if(files.length >= AIB_MAX_FILES) return " 添付10こ";
    const ks = Array.from(new Set(files.map((f) => f.kind)));
    if(ks.length >= 2) return " 添付いろいろ";      // QA.json は 長い ことばほど つよく あたるので、目印は 1つだけ 付ける
    const M = {image:"添付写真", video:"添付動画", audio:"添付音声", pdf:"添付PDF", word:"添付Word", excel:"添付Excel", slide:"添付スライド", text:"添付テキスト", zip:"添付圧縮", file:"添付ファイル"};
    return " " + (M[ks[0]] || "添付ファイル");
}
function aibAttachToBubble(node, files){
    if(!node || !files || !files.length) return;
    const box = document.createElement("div"); box.className = "aib-att";
    files.forEach((f) => {
        if(f.url){ const im = document.createElement("img"); im.src = f.url; im.alt = f.name; box.appendChild(im); }
        else { const sp = document.createElement("span"); sp.textContent = AIB_KIND[f.kind][0] + " " + f.name; box.appendChild(sp); }
    });
    node.insertBefore(box, node.firstChild);
}
/** 写真を 小さな JPEG（長い辺 768px）にして、4まいまで AI に 見せる */
function aibShrink(file){
    return new Promise((resolve) => {
        let url = "", done = false;
        const fin = (v) => { if(done) return; done = true; try{ if(url) URL.revokeObjectURL(url); }catch(_e){} resolve(v); };
        try{
            url = URL.createObjectURL(file);
            const im = new Image();
            im.onload = () => {
                try{
                    let side = AIB_IMG_SIDE, q = 0.72, out = "";
                    for(let k = 0; k < 3; k++){
                        const sc = Math.min(1, side / Math.max(im.naturalWidth || 1, im.naturalHeight || 1));
                        const c = document.createElement("canvas"); c.width = Math.max(1, Math.round((im.naturalWidth || 1) * sc)); c.height = Math.max(1, Math.round((im.naturalHeight || 1) * sc));
                        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
                        out = c.toDataURL("image/jpeg", q);
                        if(out.length <= 300000) break;
                        side = Math.round(side * 0.7); q = Math.max(0.45, q - 0.12);
                    }
                    fin(out.length <= 320000 ? out : "");
                }catch(_e){ fin(""); }
            };
            im.onerror = () => fin("");
            im.src = url;
            setTimeout(() => fin(""), 8000);
        }catch(_e){ fin(""); }
    });
}
/** 文字の ファイル（txt・csv・コードなど）は、はじめの 部分（2500文字）だけ AI に 読んでもらう（3つまで） */
async function aibReadTexts(files){
    const ts = (files || []).filter((f) => f.kind === "text" && f.size <= 5 * 1024 * 1024).slice(0, 3); let out = "";
    for(const f of ts){
        try{
            const raw = await f.file.slice(0, 20000).text();
            const t = raw.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").slice(0, 2500);
            if(t.trim()) out += "\n【ファイルの中身（はじめの部分）：" + f.name + "】\n" + t + (raw.length > 2500 || f.size > 20000 ? "\n…（このあとは 省略）" : "") + "\n";
        }catch(_e){ /* 読めない ファイルは とばす */ }
    }
    return out.trim();
}
async function aibMakeImages(files){
    const imgs = (files || []).filter((f) => f.kind === "image" && !/\.(svg|gif)$/i.test(f.name)).slice(0, AIB_IMG_SEND);
    const out = await Promise.all(imgs.map((f) => aibShrink(f.file)));
    return out.filter(Boolean);
}

function aibAppend(role, text){
    const log = document.getElementById("aibLog"); if(!log) return null;
    const d = document.createElement("div"); d.className = "aib-msg " + role; d.textContent = text; log.appendChild(d); log.scrollTop = log.scrollHeight; return d;
}

function aibRenderSettings(){
    const c = feat.aib.cfg;
    openSheet(toolHead("⚙ " + escapeHtml(aibName()) + " の せってい", "ここに 入れた 内容は、この端末の ブラウザにだけ 保存されます。") +
        '<label for="aibName">bot の 名前（20文字まで）</label><input id="aibName" type="text" maxlength="20" value="' + escapeHtml(aibName()) + '">' +
        '<label for="aibTone">キャラ（ひな形）</label><select id="aibTone" data-t="aibot:tone"><option value="">えらぶと 下の 欄に 入ります</option>' + AIB_TONES.map((t, i) => '<option value="' + i + '">' + escapeHtml(t[0]) + "</option>").join("") + "</select>" +
        '<label for="aibOpen">ひらきかた</label><select id="aibOpen"><option value="sheet"' + (c.open !== "tab" ? " selected" : "") + '>このまま（小さな画面）</option><option value="tab"' + (c.open === "tab" ? " selected" : "") + '>新しいタブ（大きな画面）</option></select>' +
        '<label class="check"><input type="checkbox" id="aibQaFirst"' + (c.qaFirst !== false ? " checked" : "") + '> よくある質問（QA.json）に あてはまる ときは、AI を つかわずに 先に こたえる（AI の 無料枠を 節約）</label>' +
        '<label for="aibPersona">キャラ設定（' + AIB_MAX_PERSONA + '文字まで。自由に 書きかえられます）</label><textarea id="aibPersona" rows="6" maxlength="' + AIB_MAX_PERSONA + '">' + escapeHtml(aibWho(c.persona)) + "</textarea>" +
        '<div class="row"><button type="button" class="button-secondary" id="aibLeToggle" data-t="aibot:l-toggle">' + aibLeLabel() + '</button><button type="button" class="button-secondary" id="aibClear" data-t="aibot:clear">🗑 きろくを消す</button></div>' +
        '<div class="row"><button type="button" class="button-secondary" data-t="aibot:back">もどる</button><button type="button" class="button" data-t="aibot:save">保存</button></div>');
}

// ---------- 動作 ----------
function onAiBotAction(act, node){
    if(!aibAllowed()) return;
    if(act.indexOf("l-") === 0 && typeof aibLocalAction === "function"){ aibLocalAction(act, node); return; }
    if(act.indexOf("x-") === 0 && typeof aibxAction === "function"){ aibxAction(act, node); return; }   // 日常の相談・ファイル・記憶・会話ログ（chat-aibot-extra.js）
    aibEnsure();
    if(act === "open") openAiBot();
    else if(act === "send") aibSend();
    else if(act === "settings") aibRenderSettings();
    else if(act === "attach"){ const fi = document.getElementById("aibFiles"); if(fi) fi.click(); }
    else if(act === "tab"){ if(!aibOpenTab(true)) showToast("新しいタブを ひらけませんでした。ブラウザの ポップアップ ブロックを ゆるしてください。"); }
    else if(act === "exit") aibExitTab();
    else if(act === "rmfile"){ const i = parseInt(node.getAttribute("data-i"), 10); const f = feat.aib.files.splice(i, 1)[0]; if(f && f.url) try{ URL.revokeObjectURL(f.url); }catch(_e){} aibPaintTray(); }
    else if(act === "back") aibRenderMain();
    else if(act === "tone"){ const i = parseInt(node.value, 10); if(AIB_TONES[i]) document.getElementById("aibPersona").value = AIB_TONES[i][1]; }
    else if(act === "save"){
        const c = feat.aib.cfg;
        c.name = document.getElementById("aibName").value.trim().slice(0, 20); if(/^(カスタマイズAI|カスタマイズAI|AIともぴー)$/.test(c.name)) c.name = "";
        c.persona = document.getElementById("aibPersona").value.trim().slice(0, AIB_MAX_PERSONA) || AIB_DEFAULT_PERSONA;
        const qf = document.getElementById("aibQaFirst"); c.qaFirst = !qf || qf.checked;
        const op = document.getElementById("aibOpen"); c.open = op && op.value === "tab" ? "tab" : "sheet";
        aibSaveCfg(); aibotSyncEntrances(); showToast("保存しました。"); aibRenderMain();
    }
    else if(act === "clear"){
        if(!window.confirm("このbotとの きろくを ぜんぶ 消しますか？（この端末の中だけの きろくです）")) return;
        feat.aib.hist = []; aibSaveHist(); aibRenderMain(); showToast("きろくを 消しました。");
    }
}

// ===== Grok が つかえない ときは、QA.json（よくある質問）から こたえる =====
let aibQaList = null;
async function aibQaLoad(){
    if(aibQaList) return aibQaList;
    aibQaList = [];
    try{
        const r = await fetch("./QA.json");
        if(r.ok){ const j = await r.json(); (Array.isArray(j) ? j : []).forEach((x) => { if(x && typeof x.answer === "string" && Array.isArray(x.keywords)) aibQaList.push({keys:x.keywords.map(String), a:x.answer}); }); }
    }catch(_e){ /* なくても動く */ }
    return aibQaList;
}
function aibQaNorm(t){ return typeof myaiNorm === "function" ? myaiNorm(t) : String(t || "").normalize("NFKC").toLowerCase().replace(/\s+/g, ""); }
/** strict＝AI を つかう 前の 先どり用（まちがえて こたえない よう、はっきり あてはまる ものだけ） */
async function aibQaAnswer(question, strict){
    const list = await aibQaLoad(); if(!list.length) return "";
    const nq = aibQaNorm(question); if(!nq) return "";
    const qg = typeof myaiGrams === "function" ? myaiGrams(question) : null;
    let best = null, score = 0;
    list.forEach((it) => it.keys.forEach((k) => {
        const nk = aibQaNorm(k); if(nk.length < 2) return;
        let sc = 0;
        if(nq === nk) sc = 2 + nk.length / 100;
        else if(nk.length >= (strict ? 4 : 3) && nk.length >= nq.length * (strict ? 0.5 : 0.4) && nq.includes(nk)) sc = 1 + nk.length / 100;   // 長い キーワードに あたるほど つよい（みじかい ことばの 偶然の あたりは さける）
        else if(qg && typeof myaiSim === "function" && nk.length >= 4 && nq.length >= 5){ const sm = myaiSim(qg, myaiGrams(k)); if(sm >= (strict ? 0.8 : 0.65)) sc = sm; }
        if(sc > score){ score = sc; best = it; }
    }));
    return best ? best.a : "";
}

async function aibSend(){
    const a = feat.aib, inp = document.getElementById("aibIn"); if(!inp || a.busy) return;
    const text = inp.value.trim(), files = a.files.slice(); if(!text && !files.length) return;
    let useLocal = false; try{ useLocal = !!(window.TomopeeLocal && window.TomopeeLocal.enabled() && await window.TomopeeLocal.reachable()); }catch(_e){ useLocal = false; }   // エンジンが ひらいて いなければ ふつうの AI（QA.json→Gemini）
    if(!useLocal && typeof aibxIntercept === "function"){ try{ if(await aibxIntercept(text, files)) return; }catch(_e){ /* そのまま AI へ */ } }   // 「〇〇って覚えて」は ここで 受ける
    // AI の 無料枠を 守るため、QA.json に あてはまる 質問は、AI を つかわずに 先に こたえる（写真・ファイルが ある ときと、長い 文章は AI へ）
    if(!files.length && text.length <= 120 && a.cfg.qaFirst !== false && !useLocal){      // ローカルエンジン使用中は、エンジンが（記憶・計算の見きわめのあとで）QAを引く
        let hit = ""; try{ hit = await aibQaAnswer(text, true); }catch(_e){ hit = ""; }
        if(hit){
            inp.value = ""; aibCount();
            aibAppend("user", text); a.hist.push({role:"user", content:text});
            const rb = aibAppend("assistant", hit); a.hist.push({role:"assistant", content:hit.slice(0, 4000)}); aibSaveHist(); try{ if(typeof aibxReply === "function") aibxReply(rb, text, hit, "cloud"); }catch(_e){}
            if(rb && feat.isAdmin){ try{ const d = document.createElement("div"); d.className = "aib-why"; d.style.cssText = "margin-top:4px;font-size:10px;opacity:.6"; d.textContent = "🔧 こたえた AI：QA.json（API は つかっていません）"; rb.appendChild(d); }catch(_e){} }
            return;
        }
    }
    if(useLocal && typeof aibSendLocal === "function"){ await aibSendLocal(text, files); return; }   // このPCのエンジン。サーバー・GAS・有料APIへは 行かない
    let conn = aibConn();
    if(!conn){ await aibLoadShared(); conn = aibConn(); }
    if(!conn){ showToast("まだ じゅんびが できていません。少し まってから もういちど ためしてください。"); return; }
    a.busy = true; const btn = document.getElementById("aibSend"); if(btn) btn.disabled = true;
    const note = files.length ? aibFileNote(files) : "";
    const userText = (text || "（つけたものを 見てください）") + (note ? "\n" + note : "");
    inp.value = ""; aibCount();
    const ub = aibAppend("user", userText); aibAttachToBubble(ub, files);
    a.hist.push({role:"user", content:userText}); aibSaveHist();
    a.files = []; aibPaintTray();
    const wait = aibAppend("assistant", "…考え中…");
    let imgs = [], extra = ""; try{ imgs = await aibMakeImages(files); }catch(_e){ imgs = []; } try{ extra = await aibReadTexts(files); }catch(_e){ extra = ""; }
    // 送るのは「このbotの画面の会話（さいごの数件）」と「キャラ設定」だけ。チャットの部屋・ほかの人の情報は 一切 入れない。
    const body = {token:conn.token, system:(typeof aibxPersona === "function" ? aibxPersona(a.cfg.persona, text) : a.cfg.persona), messages:a.hist.slice(-AIB_SEND_LAST).map((m) => ({role:m.role, content:m.content.slice(0, AIB_MAX_INPUT + 700)}))};
    if(imgs.length) body.images = imgs;
    if(extra){ const L = body.messages[body.messages.length - 1]; if(L && L.role === "user") L.content = (L.content + "\n" + extra).slice(0, AIB_MAX_INPUT + 8200); }
    let reply = "", failed = "", failCode = "", via = "";
    try{
        const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 45000);
        const res = await fetch(conn.url, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body:JSON.stringify(body), redirect:"follow", credentials:"omit", referrerPolicy:"no-referrer", signal:ctl.signal});
        clearTimeout(timer);
        const j = await res.json();
        if(j && j.ok && typeof j.reply === "string"){ reply = j.reply; via = String(j.via || "").slice(0, 20); }
        else{ failCode = String(j && j.code || ""); failed = aibErrText(j && j.code, j && j.error); }
    }catch(error){ failed = error && error.name === "AbortError" ? "時間がかかりすぎました。もういちど 送ってみてください。" : "GAS に つながりませんでした。URL・公開の せってい（アクセスできるユーザー：全員）・ネットを 確認してください。"; }
    a.busy = false; const b2 = document.getElementById("aibSend"); if(b2) b2.disabled = false;
    if(failed){
        // Grok に つながらない・エラー（クレジットぎれ など）の ときは、エラーを 見せずに QA.json から こたえる。あてはまる ものが 無いときは、やさしい ことわり。
        let qa = ""; try{ qa = await aibQaAnswer(text + aibFileMarks(files)); }catch(_e){}
        if(qa){ reply = qa; failed = ""; }
        else if(failCode === "auth" || failCode === "setup" || failCode === "limit" || failCode === "input"){ if(wait){ wait.className = "aib-msg note"; wait.textContent = "⚠ " + failed; } a.hist.pop(); aibSaveHist(); return; }
        else{
            if(wait){ wait.className = "aib-msg note"; wait.textContent = "いま AI が おやすみ中です。よくある質問に あてはまる こたえが 見つかりませんでした。少し あとで もういちど ためしてください。"; aibShowWhy(wait, failCode, failed); }
            a.hist.pop(); aibSaveHist(); return;
        }
    }
    if(failed){ if(wait){ wait.className = "aib-msg note"; wait.textContent = "⚠ " + failed; } a.hist.pop(); aibSaveHist(); return; }
    if(wait){ wait.textContent = reply; if(via && feat.isAdmin){ try{ const d = document.createElement("div"); d.className = "aib-why"; d.style.cssText = "margin-top:4px;font-size:10px;opacity:.6"; d.textContent = "🔧 こたえた AI：" + via; wait.appendChild(d); }catch(_e){} } }
    a.hist.push({role:"assistant", content:reply.slice(0, 4000)}); aibSaveHist();
    try{ if(typeof aibxReply === "function") aibxReply(wait, text, reply, "cloud"); }catch(_e){ /* ボタン・ログだけ */ }
    const log = document.getElementById("aibLog"); if(log) log.scrollTop = log.scrollHeight;
}
/** 管理者にだけ、「おやすみ中」になった本当の原因を 小さく 見せる（ほかの人には 今までどおり） */
function aibShowWhy(node, code, failed){
    try{
        if(!feat.isAdmin || !node) return;
        const t = String(failed || "");
        let hint = "";
        if(/(xai|groq|gemini|cerebras|openrouter|mistral|pollinations):/.test(t)) hint = "→ ためした AI が ぜんぶ だめでした（名前：理由）。GAS の スクリプト プロパティに、無料の AI の キー（GROQ_API_KEY など）を 足すと きりかわります。";
        else if(/credit|billing|balance|spending|quota|insufficient|payment|402/i.test(t)) hint = "→ AI（xAI）の利用枠（クレジット）が なくなっている かも。xAI の画面で 残高を 見てください。";
        else if(/model/i.test(t)) hint = "→ モデルの名前が 古い かも。GAS の スクリプト プロパティ XAI_MODEL を 見てください（空なら grok-4.7）。";
        else if(/401|403|api key|unauthor|forbidden|permission/i.test(t)) hint = "→ xAI の APIキーが 正しくない／期限ぎれ かも。GAS の XAI_API_KEY を 見てください。";
        else if(/429|rate/i.test(t)) hint = "→ AI側の 回数制限。少し まてば なおります。";
        else if(/GAS に つながりません/.test(t)) hint = "→ GAS に つながりません。デプロイ（ウェブアプリ）が 有効か、URL が 今のものか を 見てください。";
        else if(/時間がかかりすぎ/.test(t)) hint = "→ GAS か AI の 返事が 45秒 こえました。";
        const d = document.createElement("div"); d.className = "aib-why";
        d.style.cssText = "margin-top:6px;padding-top:6px;border-top:1px dashed rgba(255,255,255,.25);font-size:11px;opacity:.9;white-space:pre-wrap;word-break:break-word";
        d.textContent = "🔧 管理者だけに 見える 原因：" + (code ? "[" + code + "] " : "") + t + (hint ? "\n" + hint : "");
        node.appendChild(d);
    }catch(_e){ /* 表示だけ */ }
}
function aibErrText(code, msg){
    if(code === "auth") return "AIbot の じゅんびが ととのっていません。管理者に 伝えてください。";
    if(code === "limit") return "きょうの 回数の 上限に なりました（無料の 範囲を まもるため）。あした また つかえます。";
    if(code === "setup") return "AIbot の じゅんびが ととのっていません。管理者に 伝えてください。";
    if(code === "upstream") return "AI 側で エラーが 出ました。少し まって もういちど。" + (msg ? "（" + String(msg).slice(0, 220) + "）" : "");
    if(code === "input") return "送る 文章が 長すぎる、または 空です。";
    return "うまく いきませんでした。" + (msg ? "（" + String(msg).slice(0, 80) + "）" : "");
}
