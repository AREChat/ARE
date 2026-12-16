"use strict";
// ===== アプリ化（PWA）の便利機能 =====
//  ① 「📲 アプリの便利機能」（その他 → チャット・設定）：天気・電車の お知らせ／ミニ画面／新しい版の確認／共有の使い方
//  ② ほかのアプリの「共有」メニューから 受けとった 写真・文章・リンクを、投稿かチャットに 入れる（sw-pwa.js が 一時的に 預かっている）
//  ③ ホーム画面のアイコン長押し「投稿する」（?tab=posts）
//  サーバー（Supabase）は ふやしません。天気・電車は すでにある GAS（?action=info）から、判定は are-info-core.js。

TOOL_LIST.push(["pwa", "📲", "アプリの便利機能", "天気・電車のお知らせ／ミニ画面／ほかのアプリから「共有」で受けとる／新しい版の確認", "openPwaTools"]);
(function(){ const g = MO_CATS.find((c) => c[0] === "chat"); if(g && g[2].indexOf("pwa") < 0) g[2].push("pwa"); })();

const PW_PREFS = ["北海道","青森県","岩手県","宮城県","秋田県","山形県","福島県","茨城県","栃木県","群馬県","埼玉県","千葉県","東京都","神奈川県","新潟県","富山県","石川県","福井県","山梨県","長野県","岐阜県","静岡県","愛知県","三重県","滋賀県","京都府","大阪府","兵庫県","奈良県","和歌山県","鳥取県","島根県","岡山県","広島県","山口県","徳島県","香川県","愛媛県","高知県","福岡県","佐賀県","長崎県","熊本県","大分県","宮崎県","鹿児島県","沖縄県"];
const PW_KEY = "are_info_notify";
let pwTimer = 0;

// ---------- 天気・電車のお知らせ ----------
function pwInfoCfg(){
    let o = null;
    try{ o = JSON.parse(localStorage.getItem(PW_KEY) || "null"); }catch(_e){ o = null; }
    if(!o || typeof o !== "object") o = {pref: "", hour: 7, last: {}};
    // ★ 天気・電車のお知らせは、はじめから オン。自分で オン／オフを えらんだあと（wSet・tSet）は、えらんだとおりにする
    o.weather = o.wSet ? !!o.weather : true; o.transit = o.tSet ? !!o.transit : true;
    if(!o.pref){ try{ o.pref = localStorage.getItem("are_weather_pref") || "13"; }catch(_e){ o.pref = "13"; } }
    o.hour = Math.max(0, Math.min(23, Number(o.hour) | 0)); if(!o.last || typeof o.last !== "object") o.last = {};
    o.ads = String((window.ARE_CONFIG || {}).adsUrl || "").trim();
    return o;
}
async function pwInfoSave(st){
    try{ localStorage.setItem(PW_KEY, JSON.stringify(st)); }catch(_e){}
    try{ if("caches" in window){ const c = await caches.open("are-prefs"); await c.put(new URL("are-info.json", document.baseURI).href, new Response(JSON.stringify(st), {headers: {"Content-Type": "application/json"}})); } }catch(_e){}
}
async function pwShowNote(n){
    try{
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(n.title, {body: n.body, tag: n.tag, icon: "icon-192.png", badge: "icon-192.png", data: {room: ""}});
    }catch(_e){}
}
async function pwInfoRun(){
    const st = pwInfoCfg();
    if(!st.weather && !st.transit) return {notes: []};
    if(!("Notification" in window) || Notification.permission !== "granted" || !window.AREInfoCore) return {notes: []};
    const r = await AREInfoCore.run(st, async (u) => { const res = await fetch(u, {cache: "no-store"}); return res.json(); }, new Date());
    for(const n of r.notes) await pwShowNote(n);
    await pwInfoSave(r.st);
    return r;
}
function pwInfoStart(){
    clearInterval(pwTimer);
    const st = pwInfoCfg();
    if(!st.weather && !st.transit) return;
    if(!st.synced){ st.synced = true; pwInfoSave(st); }   // はじめからオンの設定も、閉じているとき用の控えに 書いておく
    setTimeout(() => { pwInfoRun().catch(() => {}); }, 12000);
    pwTimer = setInterval(() => { pwInfoRun().catch(() => {}); }, 30 * 60 * 1000);
}

function pwNoteHtml(perm){
    if(perm === "denied") return "⚠ 通知が ブラウザで 禁止されています。ブラウザの せっていで 許可してください。";
    if(perm === "unsupported") return "このブラウザでは 通知を 使えません。";
    if(perm === "granted") return "✅ 通知は 許可されています。オンの お知らせが とどきます。";
    return '通知の許可が まだです（お知らせは はじめから オンです）。<div class="row"><button type="button" class="button" data-t="pw:allow">🔔 通知を 許可する</button></div>';
}
function openPwaTools(){
    const st = pwInfoCfg(), perm = ("Notification" in window) ? Notification.permission : "unsupported";
    const hours = []; for(let h = 5; h <= 12; h++) hours.push('<option value="' + h + '"' + (h === st.hour ? " selected" : "") + ">" + h + "時</option>");
    openSheet(toolHead("📲 アプリの便利機能", "ホーム画面に入れたアプリで、より便利に使えます。サーバーは ふやしません（無料の範囲です）。") +
        '<div class="admin-card"><b>🌧 天気のお知らせ</b>' +
        '<label class="row" style="gap:8px;justify-content:flex-start"><input type="checkbox" data-t="pw:weather"' + (st.weather ? " checked" : "") + '> 雨・雪の日の朝に 知らせる</label>' +
        '<div class="row" style="flex-wrap:wrap;justify-content:flex-start"><select id="pwPref" data-t="pw:pref" aria-label="地域">' + PW_PREFS.map((n, i) => '<option value="' + (i + 1) + '"' + (String(i + 1) === String(st.pref) ? " selected" : "") + ">" + n + "</option>").join("") + '</select>' +
        '<select id="pwHour" data-t="pw:hour" aria-label="時刻">' + hours.join("") + '</select><span class="meta">以降に 1日1回（降水確率 60%以上 または 雪）</span></div></div>' +
        '<div class="admin-card"><b>🚃 電車のお知らせ（都営）</b>' +
        '<label class="row" style="gap:8px;justify-content:flex-start"><input type="checkbox" data-t="pw:transit"' + (st.transit ? " checked" : "") + '> 遅れ・運転の乱れが あったら 知らせる</label></div>' +
        '<div class="meta" id="pwNote">' + pwNoteHtml(perm) + '</div>' +
        '<div class="admin-card"><b>🪟 ミニ画面</b><div class="meta">未読の数・天気・今日の1問の入口だけの、小さな画面です。小さなウィンドウや 分割画面に 置いておけます。</div><div class="row"><button type="button" class="button" data-t="pw:mini">ミニ画面を ひらく</button></div></div>' +
        '<div class="admin-card"><b>📤 ほかのアプリから 共有で受けとる</b><div class="meta">写真・文章・リンクを、ほかのアプリの「共有」メニューで「ARE」を えらぶと、投稿かチャットに 入れられます（Android の Chrome・Edge で ホーム画面に 入れたアプリ。iPhone では まだ 使えません）。</div></div>' +
        '<div class="admin-card"><b>🔄 新しい版</b><div class="meta" id="pwVer">新しい版が あるか 確認します。</div><div class="row"><button type="button" class="button-secondary" data-t="pw:upd">いま 確認して 更新する</button></div></div>' +
        toolClose());
    // はじめからオンなので、許可をまだ たずねていなければ、この画面を ひらいた（＝タップした）ときに 1回だけ たずねる
    if(perm === "default" && !st.asked && (st.weather || st.transit)){ st.asked = true; pwInfoSave(st); pwAllow(); }
}
async function pwAllow(){
    const ok = await pwAsk();
    const note = $("pwNote"); if(note) note.innerHTML = pwNoteHtml(("Notification" in window) ? Notification.permission : "unsupported");
    if(ok){ pwRegisterPeriodic(); pwInfoStart(); pwInfoRun().catch(() => {}); }
    return ok;
}
async function pwAsk(){
    if(!("Notification" in window)) return false;
    if(Notification.permission === "granted") return true;
    if(Notification.permission === "denied") return false;
    try{ return (await Notification.requestPermission()) === "granted"; }catch(_e){ return false; }
}
async function pwRegisterPeriodic(){
    try{ const reg = await navigator.serviceWorker.ready; if(reg.periodicSync) await reg.periodicSync.register("are-info", {minInterval: 6 * 3600 * 1000}); }catch(_e){}
}
async function onPwaToolAction(action, node){
    const st = pwInfoCfg();
    if(action === "weather" || action === "transit"){
        const on = !!node.checked;
        if(on && !(await pwAsk())){ node.checked = false; showToast("通知が 許可されていないため、オンに できませんでした。"); return; }
        st[action] = on; st[action === "weather" ? "wSet" : "tSet"] = true; st.last = st.last || {}; if(action === "weather") st.last.w = "";
        await pwInfoSave(st); if(on) pwRegisterPeriodic(); pwInfoStart();
        showToast(on ? "オンにしました。" : "オフにしました。");
        if(on) pwInfoRun().catch(() => {});
        return;
    }
    if(action === "allow"){ const ok = await pwAllow(); showToast(ok ? "通知を 許可しました。" : "通知が 許可されませんでした。"); return; }
    if(action === "pref"){ st.pref = String(node.value); st.last.w = ""; try{ localStorage.setItem("are_weather_pref", st.pref); localStorage.removeItem("are_weather_place"); }catch(_e){} await pwInfoSave(st); return; }
    if(action === "hour"){ st.hour = Number(node.value) || 7; st.last.w = ""; await pwInfoSave(st); return; }
    if(action === "mini"){ try{ window.open("mini.html", "aremini", "popup,width=360,height=560"); }catch(_e){ location.href = "mini.html"; } return; }
    if(action === "upd"){
        const note = $("pwVer"); if(note) note.textContent = "確認しています…";
        try{
            const reg = await navigator.serviceWorker.getRegistration(); if(reg) await reg.update();
            if(note) note.textContent = "確認しました。1秒後に 読みこみなおします。";
        }catch(_e){ if(note) note.textContent = "確認できませんでした。読みこみなおします。"; }
        try{ if(typeof flOnUpdate === "function") await Promise.race([flOnUpdate(), new Promise((res) => setTimeout(res, 6000))]); }catch(_e){}
        setTimeout(() => { if(window.areHardReload) window.areHardReload(); else location.reload(); }, 1000);
    }
}
registerTool("pw", onPwaToolAction);

// ---------- 共有で 受けとったものを 投稿・チャットに 入れる ----------
async function pwShareMeta(){
    if(!("caches" in window)) return null;
    try{
        const c = await caches.open("are-share"), r = await c.match(new URL("meta", document.baseURI).href);
        if(!r) return null;
        const m = await r.json();
        if(!m || Date.now() - Number(m.t) > 15 * 60 * 1000){ await pwShareClear(); return null; }
        return m;
    }catch(_e){ return null; }
}
async function pwShareClear(){ try{ await caches.delete("are-share"); }catch(_e){} }
async function pwShareFiles(m){
    const out = [], c = await caches.open("are-share");
    for(const f of (m.files || [])){
        try{
            const r = await c.match(new URL(String(f.key), document.baseURI).href); if(!r) continue;
            const b = await r.blob();
            out.push(new File([b], decodeURIComponent(r.headers.get("X-Name") || f.name || "file"), {type: f.type || b.type || "application/octet-stream"}));
        }catch(_e){}
    }
    return out;
}
const pwBytes = (n) => n >= 1048576 ? (n / 1048576).toFixed(1) + "MB" : Math.max(1, Math.round(n / 1024)) + "KB";
const pwShareText = (m) => [m.title, m.text, m.url].filter((x, i, a) => x && a.indexOf(x) === i).join("\n").slice(0, 500);
async function pwShowShare(m){
    const files = m.files || [], text = pwShareText(m);
    const rooms = (state.rooms || []).slice(0, 8), cur = state.currentRoom;
    const btn = (id, label) => '<button type="button" class="button-secondary" data-t="ps:chat" data-room="' + escapeHtml(id) + '">💬 ' + label + "</button>";
    const list = (cur ? btn(cur.id, escapeHtml(roomTitle(cur)) + "（いま ひらいている相手）") : "") +
        rooms.filter((r) => !cur || r.id !== cur.id).map((r) => btn(r.id, escapeHtml(roomTitle(r)))).join("");
    openSheet(toolHead("📤 共有を うけとりました", "どちらに 入れますか？（まだ 何も 送っていません）") +
        (text ? '<div class="admin-card" style="white-space:pre-wrap;word-break:break-word">' + escapeHtml(text) + "</div>" : "") +
        (files.length ? '<div class="admin-card"><b>ファイル ' + files.length + " 個</b><br>" + files.map((f) => escapeHtml(f.name) + "（" + pwBytes(f.size) + "）").join("<br>") + "</div>" : "") +
        '<div class="row" style="flex-direction:column;align-items:stretch;gap:8px">' +
        '<button type="button" class="button" data-t="ps:post">📝 投稿の下書きに 入れる</button>' +
        '<div class="meta">💬 チャットに 入れる相手を えらぶ' + (files.length ? "（ファイルは えらぶと すぐ 送られます）" : "（文章は 入力欄に 入るだけです）") + "</div>" +
        (list || '<div class="meta">（相手の一覧が まだ 読みこまれていません）</div>') +
        '<button type="button" class="button-danger" data-t="ps:drop">すてる</button></div>' + toolClose());
}
async function onShareAction(action, node){
    const m = await pwShareMeta();
    if(action === "drop"){ await pwShareClear(); closeSheet(); showToast("すてました。"); return; }
    if(!m){ closeSheet(); showToast("共有の内容が 見つかりません（時間が たちすぎたかも しれません）。"); return; }
    if(action === "post"){
        closeSheet(); setTab("posts");
        const text = pwShareText(m); if(text && el.postBody) el.postBody.value = text;
        const files = await pwShareFiles(m); if(files.length && typeof postAddFiles === "function") postAddFiles(files);
        await pwShareClear(); showToast("投稿の下書きに 入れました。内容を 見て「投稿」を 押してください。");
        return;
    }
    if(action === "chat"){
        const id = node && node.dataset ? node.dataset.room : "";
        const room = (state.rooms || []).find((r) => r.id === id) || (state.currentRoom && state.currentRoom.id === id ? state.currentRoom : null);
        if(!room){ showToast("相手を えらんでください。"); return; }
        closeSheet();
        if(!state.currentRoom || state.currentRoom.id !== room.id) await selectRoom(room, room.partner);
        const text = pwShareText(m); if(text && el.messageInput){ el.messageInput.value = (el.messageInput.value ? el.messageInput.value + "\n" : "") + text; el.messageInput.focus(); }
        const files = await pwShareFiles(m); if(files.length) await handleFiles(files, "file");
        await pwShareClear(); showToast(files.length ? "ファイルを 送っています。" : "入力欄に 入れました。内容を 見て 送ってください。");
    }
}
registerTool("ps", onShareAction);

// ---------- 起動のとき ----------
function pwWhenReady(fn){
    let n = 0; const t = setInterval(() => {
        n++;
        if(typeof state !== "undefined" && state.user && el.profileSheet && el.sidebar && (state.rooms.length || n > 16)){ clearInterval(t); fn(); }
        else if(n > 60) clearInterval(t);
    }, 500);
}
pwWhenReady(async () => {
    const p = new URLSearchParams(location.search);
    if(p.get("tab") === "posts") setTab("posts");
    const m = await pwShareMeta();
    if(m && (m.files && m.files.length || pwShareText(m))) await pwShowShare(m);
    if(p.has("share") || p.has("tab")){ try{ const u = new URL(location.href); u.searchParams.delete("share"); u.searchParams.delete("tab"); history.replaceState(null, "", u.pathname + (u.search || "") + u.hash); }catch(_e){} }
    pwInfoStart();
});
window.AREPwaChat = {infoRun: pwInfoRun, infoCfg: pwInfoCfg, shareMeta: pwShareMeta};
