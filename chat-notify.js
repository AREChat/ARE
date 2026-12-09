"use strict";
// ===== 未読バッジ・新着ポップアップ =====
// ・チャット一覧に未読件数（赤い丸の数字）、左のタブにも合計、ブラウザのタブ名にも「(3)」と表示します。
// ・新しいメッセージが来たら画面の上にポップアップ（押すとそのチャットが開く）。ブラウザの通知を許可すれば、別のタブを見ていても通知されます。
// ・「どこまで読んだか」は、この端末のブラウザに保存するほか、サーバー（chat_room_members.last_read_at）にも記録されます。
//   別の端末（PC とスマホなど）で そのチャットを読むと、この端末の未読バッジ・ポップアップも自動で消えます
//   （サーバーの変更通知 ＋ 20 秒ごと／画面に戻ったときの確認。sql/read_sync_v1.sql）。
// ・ARE のページを開いている間だけ動きます（アプリを閉じている間のプッシュ通知は、無料の範囲ではできません）。

feat.unread = {};
const nf = {seen:{}, key:"", baseTitle:"", rooms:"", pop:null, timer:null, syncBusy:false, syncTimer:null, readTimer:null, readsChannel:null};

function nfLoad(){
    nf.key = "are_seen_" + state.user.id;
    try{ nf.seen = JSON.parse(localStorage.getItem(nf.key) || "{}") || {}; }catch(_e){ nf.seen = {}; }
}
function nfSave(){ try{ localStorage.setItem(nf.key, JSON.stringify(nf.seen)); }catch(_e){ /* 保存できなくても続ける */ } }

nf.liveNotif = {};   // room_id -> いま出しているブラウザ通知（Notification）。既読になったら閉じる
/** 画面の上に出ているポップアップが、その部屋のものなら消す（その部屋を読んだとき） */
function nfDropPop(roomId){
    if(nf.pop && nf.pop.dataset.room === roomId){ try{ nf.pop.remove(); }catch(_e){} nf.pop = null; clearTimeout(nf.timer); }
}
/** ブロック・ミュートした相手のメッセージか（サーバーの通知と同じく、この人たちの新着では知らせない） */
function nfSilencedSender(senderId){
    try{ const k = feat.blocks && feat.blocks.get ? feat.blocks.get(senderId) : null; return k === "block" || k === "mute"; }catch(_e){ return false; }
}
function nfMarkSeen(roomId, iso){
    if(!roomId) return;
    const now = new Date().toISOString();
    nf.seen[roomId] = iso && iso > now ? iso : now;
    nfSave();
    if(feat.unread[roomId]){ feat.unread[roomId] = 0; nfPaint(); }
    if(nf.liveNotif[roomId]){ try{ nf.liveNotif[roomId].close(); }catch(_e){} delete nf.liveNotif[roomId]; }
    nfDropPop(roomId);
    try{ pushCloseRoomNotifications(roomId); }catch(_e){}
}

/** サーバーに記録された「どこまで読んだか」（自分の分だけ）。取れなければ null */
async function nfFetchReads(){
    try{
        const r = await requireClient().rpc("get_my_reads");
        if(r.error || !Array.isArray(r.data)) return null;
        const map = {};
        r.data.forEach((row) => {
            if(!row || !row.room_id || !row.last_read_at) return;
            const d = new Date(row.last_read_at);
            if(!isNaN(d.getTime())) map[row.room_id] = d.toISOString();
        });
        return map;
    }catch(_e){ return null; }
}

/** 別の端末で読んだ時刻（サーバーの時刻）を取り込む。この端末の「既読の位置」より進んでいれば更新して true を返す。
    （別の端末が読んだ位置が、この端末より古いときは何もしない） */
function nfApplyRead(roomId, iso){
    if(!roomId || !iso) return false;
    const d = new Date(iso);
    if(isNaN(d.getTime())) return false;
    const v = d.toISOString();
    if(v <= (nf.seen[roomId] || "")) return false;
    nf.seen[roomId] = v;
    nfSave();
    nfDropPop(roomId);   // 別の端末で読まれた → 画面の上のポップアップも消す
    if(feat.unread[roomId]){
        // 別の端末で読まれた → この端末に出ている通知（ポップアップ・ブラウザ通知）も片づける
        if(nf.liveNotif[roomId]){ try{ nf.liveNotif[roomId].close(); }catch(_e){} delete nf.liveNotif[roomId]; }
        try{ pushCloseRoomNotifications(roomId); }catch(_e){}
    }
    return true;
}

/** 別の端末での既読を確認して、未読バッジを合わせる（20 秒ごと・画面に戻ったとき・通信が戻ったとき） */
async function nfSyncReads(){
    if(nf.syncBusy || !state.user || !(state.rooms || []).length) return;
    nf.syncBusy = true;
    try{
        const reads = await nfFetchReads();
        if(!reads) return;
        let needRecount = false;
        Object.keys(reads).forEach((id) => {
            const had = feat.unread[id] > 0;
            if(nfApplyRead(id, reads[id]) && had) needRecount = true;
        });
        if(needRecount) await nfRecount(true);
    }finally{ nf.syncBusy = false; }
}

/** サーバーからの変更通知（自分の last_read_at が変わった）を受けたとき */
function nfOnReadChange(row){
    if(!row || row.user_id !== state.user.id || !row.room_id || !row.last_read_at) return;
    const had = feat.unread[row.room_id] > 0;
    if(nfApplyRead(row.room_id, row.last_read_at) && had){
        clearTimeout(nf.readTimer);
        nf.readTimer = setTimeout(() => { nfRecount(true); }, 300);
    }
}

/** 一覧にある部屋の未読数を数え直す（部屋の一覧が変わったとき・戻ってきたとき）。
    「どこまで読んだか」は、サーバーに記録がある部屋はその時刻まで進める（別の端末で読んだ分）。
    この端末で初めて見る部屋は、サーバーの記録があればその続きから、なければ「いま」から数える */
async function nfRecount(skipReads){
    const rooms = state.rooms || [];
    if(!rooms.length) return;
    const reads = skipReads === true ? null : await nfFetchReads();
    const now = new Date().toISOString();
    let changed = false;
    rooms.forEach((r) => {
        const sv = reads && reads[r.id];
        if(!nf.seen[r.id]){ nf.seen[r.id] = sv && sv < now ? sv : now; changed = true; }
        else if(sv && sv > nf.seen[r.id]){ nf.seen[r.id] = sv; changed = true; }
    });
    if(changed) nfSave();
    const since = rooms.map((r) => nf.seen[r.id]).sort()[0];
    try{
        const res = await requireClient().from(TABLES.messages).select("room_id,created_at,sender_id").in("room_id", rooms.map((r) => r.id)).neq("sender_id", state.user.id).gt("created_at", since).order("created_at", {ascending:false}).limit(1000);
        if(res.error) return;
        const counts = {}, oldestBy = {};
        (res.data || []).forEach((m) => {
            if(m.created_at > (nf.seen[m.room_id] || "")){
                counts[m.room_id] = (counts[m.room_id] || 0) + 1;
                if(!oldestBy[m.room_id] || m.created_at < oldestBy[m.room_id]) oldestBy[m.room_id] = m.created_at;
            }
        });
        const cur = state.currentRoom && !document.hidden ? state.currentRoom.id : null;
        const before = nfTotal();
        feat.unread = {};
        Object.keys(counts).forEach((id) => { if(id !== cur) feat.unread[id] = counts[id]; });
        if(cur) nfMarkSeen(cur);
        nf.oldest = Object.keys(feat.unread).filter((id) => feat.unread[id] > 0 && oldestBy[id]).map((id) => oldestBy[id]).sort()[0] || "";   // いちばん古い未読の時刻（未読の催促 chat-nag.js が使う）
        nfPaint();
        // オフラインだった間などに届いた新着（リアルタイムでは受けとれなかった分）：数えてみたら ふえていたら、ポップアップで知らせる
        const after = nfTotal();
        if(nf.counted && after > before && !nf.pop && res.data && res.data[0]){
            const top = res.data[0], room = (state.rooms || []).find((r) => r.id === top.room_id);
            if(room && feat.unread[top.room_id] && !nfSilencedSender(top.sender_id)) nfPopup(room, {sender_id: top.sender_id, content: null, created_at: top.created_at, room_id: top.room_id}, after - before);
        }
        nf.counted = true;
    }catch(_e){ /* 取れなければそのまま */ }
}

function nfLabel(n){ return n > 99 ? "99+" : String(n); }

function nfTotal(){ return Object.values(feat.unread).reduce((a, b) => a + b, 0); }

/** アプリのアイコンの右上に出す未読件数（アプリとして入れたとき。件数は、閉じている間にも通知で増える） */
function nfAppBadge(total, force){
    try{
        if(nf.lastAppBadge === total && !force) return; nf.lastAppBadge = total;
        if(total > 0 && navigator.setAppBadge) navigator.setAppBadge(Math.min(total,999)).catch(() => {});
        else if(!total && navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
        if(window.caches) caches.open("are-prefs").then((c) => c.put(new URL("are-badge.json", location.href).href, new Response(JSON.stringify({n: Math.min(total,999), t: Date.now()}), {headers: {"Content-Type": "application/json"}}))).catch(() => {});
    }catch(_e){}
}

/** 一覧・左タブ・タブ名に反映 */
function nfPaint(){
    document.querySelectorAll("#roomList [data-room-id]").forEach((b) => {
        const n = feat.unread[b.dataset.roomId] || 0;
        let badge = b.querySelector(".nf-badge");
        if(!n){ if(badge) badge.remove(); b.classList.remove("has-unread"); return; }
        if(!badge){ badge = document.createElement("span"); badge.className = "nf-badge"; b.appendChild(badge); }
        badge.textContent = nfLabel(n); badge.setAttribute("aria-label", "未読" + n + "件");
        b.classList.add("has-unread");
    });
    const total = nfTotal(), rail = document.querySelector('.rail-btn[data-tab="chats"]');
    if(rail){
        let badge = rail.querySelector(".nf-badge");
        if(!total){ if(badge) badge.remove(); }
        else{ if(!badge){ badge = document.createElement("span"); badge.className = "nf-badge nf-rail"; rail.appendChild(badge); } badge.textContent = nfLabel(total); }
    }
    document.title = (total ? "(" + total + ") " : "") + nf.baseTitle;
    nfAppBadge(total);
    try{ if(typeof cfPaintRooms === "function") cfPaintRooms(); }catch(_e){}
}

function nfNotifyBanner(){
    const list = el.roomList;
    if(!list || list.querySelector(".nf-ask") || !("Notification" in window) || Notification.permission !== "default") return;
    const b = document.createElement("button");
    b.type = "button"; b.className = "nf-ask button-secondary";
    b.textContent = "🔔 新着をブラウザの通知でも受け取る";
    b.addEventListener("click", async () => {
        try{ const p = await Notification.requestPermission(); showToast(p === "granted" ? "通知をオンにしました。" : "通知は許可されませんでした。"); }catch(_e){ /* 無視 */ }
        b.remove();
    });
    list.prepend(b);
}

function nfOpenRoom(roomId){
    const room = (state.rooms || []).find((r) => r.id === roomId);
    if(room) selectRoom(room, room.partner);
}

function nfPopup(room, m, extraCount){
    if(m && nfSilencedSender(m.sender_id)) return;   // ブロック・ミュートした相手の新着では、ポップアップも通知も出さない
    const group = Boolean(room.is_group);
    const roomName = group ? (room.name || "グループ") : profileDisplayName(room.partner);
    const who = group ? profileDisplayName(feat.known.get(m.sender_id)) + "（" + roomName + "）" : roomName;
    let body = "";
    try{ body = m.content ? contentLine(m.content) : (extraCount > 1 ? "新しいメッセージが " + extraCount + " 件 届いています" : "新しいメッセージが届いています"); }catch(_e){ body = "新しいメッセージ"; }
    body = String(body || "").replace(/\s+/g, " ").slice(0, 80);
    if(nf.pop) nf.pop.remove();
    const pop = document.createElement("button");
    pop.type = "button"; pop.className = "nf-pop";
    pop.innerHTML = '<strong>💬 ' + escapeHtml(who) + '</strong><span>' + escapeHtml(body) + '</span>';
    pop.dataset.room = room.id;
    pop.addEventListener("click", () => { pop.remove(); nfOpenRoom(room.id); });
    document.body.appendChild(pop); nf.pop = pop;
    clearTimeout(nf.timer);
    nf.timer = setTimeout(() => { pop.remove(); if(nf.pop === pop) nf.pop = null; }, 6000);
    // サーバーからの通知（プッシュ）がオンの端末では、そちらが出るので、ここでは出さない（二重に鳴らさない）。
    // 出すときも、プッシュと同じ tag（room-部屋ID）にして、同じチャットの通知は 1 つにまとまるようにする
    let pushOn = false;
    try{ pushOn = typeof pushState === "function" && pushState() === "on"; }catch(_e){ pushOn = false; }
    // サーバーからの通知が届かなかったとき（通信が切れていた・登録が古い など）の ためにも、ここで出す。同じ tag なので 二重には ならない。
    if("Notification" in window && Notification.permission === "granted" && document.hidden){
        try{
            const n = new Notification("ARE：" + who, {body, tag:"room-" + room.id});
            n.onclick = () => { window.focus(); nfOpenRoom(room.id); n.close(); };
            nf.liveNotif[room.id] = n;
        }catch(_e){ /* 通知できない端末 */ }
    }
}

function nfOnInsert(m){
    if(m && m.room_id){ try{ if(typeof cfTouch === "function") cfTouch(m.room_id, m.created_at || new Date().toISOString()); }catch(_e){} }
    if(!m || m.sender_id === state.user.id) return;
    const room = (state.rooms || []).find((r) => r.id === m.room_id);
    if(!room){
        // はじめての相手・新しい部屋：一覧を読みこみ直してから、ポップアップを出す（これまでは、出なかった）
        nf.pending = (nf.pending || []).concat([m]).slice(-20);
        if(typeof loadRooms === "function" && !nf.pendingTimer){
            nf.pendingTimer = setTimeout(async () => {
                nf.pendingTimer = null;
                try{ await loadRooms(); }catch(_e){}
                const list = nf.pending || []; nf.pending = [];
                list.forEach((x) => { if((state.rooms || []).some((r) => r.id === x.room_id)) nfOnInsert(x); });
            }, 500);
        }
        return;
    }
    // すでに「読んだ」ことになっているメッセージ（別の端末で先に読んでいた・通信が不安定で同じ通知が遅れて／二重に届いた）は、
    // いまさら未読にしない＝ポップアップも出さない。（通知が来ていないのにポップアップが出る不具合の原因だった）
    if(m.created_at && nf.seen[m.room_id] && m.created_at <= nf.seen[m.room_id]) return;
    if(state.currentRoom && state.currentRoom.id === m.room_id && !document.hidden){
        nfMarkSeen(m.room_id, m.created_at);
        try{ markRead(); }catch(_e){ /* 8 秒ごとの確認でも記録される */ }   // すぐサーバーに記録 → ほかの端末の未読も すぐ消える
        return;
    }
    feat.unread[m.room_id] = (feat.unread[m.room_id] || 0) + 1;
    try{ if(typeof cfTouch === "function") cfTouch(m.room_id, m.created_at); }catch(_e){}
    nfPaint();
    nfPopup(room, m);
}

// ===== 「編集したよ」「アップしたよ」のお知らせ（sql/notice_events_v1.sql が必要。なければ何も起きない）=====
// ・メッセージの編集／投稿・ストーリーズのアップロード・編集 → 見られる人の画面にポップアップ（＋音）。ブラウザの通知が許可されていて画面を見ていないときは、ブラウザの通知も出す
// ・管理者が編集したときは、サーバー側で お知らせ自体が作られない（管理者かどうかは 画面には出ない）
// ・ブロック・ミュートした相手／しずかモード中は 出さない。ストーリーズを まとめて何枚も上げたときは、45秒に1回だけ
const NF_NOTICE = {
    msg_edit: {title: "✏️ メッセージの編集", text: "{name}さんがメッセージを編集しました"},
    post_new: {title: "📝 投稿", text: "{name}さんが投稿をアップロードしました"},
    post_edit: {title: "📝 投稿の編集", text: "{name}さんが投稿を編集しました"},
    story_new: {title: "📖 ストーリーズ", text: "{name}さんがストーリーズをアップロードしました"},
    story_edit: {title: "📖 ストーリーズの編集", text: "{name}さんがストーリーズを編集しました"}
};
nf.noticeLast = {}; nf.noticeNames = {};
async function nfNoticeName(uid){
    let p = feat.known && feat.known.get(uid);
    if(!p && nf.noticeNames[uid] === undefined){
        nf.noticeNames[uid] = null;
        try{
            const r = await requireClient().from(TABLES.profiles).select("*").eq("id", uid).maybeSingle();
            if(r && r.data){ p = r.data; if(feat.known) feat.known.set(uid, p); }
        }catch(_e){ /* 名前が取れなくても 知らせる */ }
    }
    return p ? profileDisplayName(p) : T("だれか");
}
async function nfOnNotice(row){
    try{
        if(!row || !NF_NOTICE[row.kind] || !state.user || row.actor_id === state.user.id) return;
        if(nfSilencedSender(row.actor_id)) return;
        if(typeof quietActive === "function" && quietActive()) return;
        const key = row.kind + ":" + row.actor_id, now = Date.now();
        if(nf.noticeLast[key] && now - nf.noticeLast[key] < 45000) return;
        nf.noticeLast[key] = now;
        const def = NF_NOTICE[row.kind], name = await nfNoticeName(row.actor_id);
        const title = T(def.title), body = T(def.text, {name});
        const go = () => {
            try{
                if(row.kind === "msg_edit") nfOpenRoom(row.room_id);
                else if(row.kind.indexOf("story") === 0 && typeof openStory === "function") openStory();
                else if(typeof setTab === "function") setTab("posts");
            }catch(_e){ /* 開けなくても 続ける */ }
        };
        if(typeof alPopup === "function") alPopup(title, body, go, 7000);
        try{ if(typeof alPlay === "function") alPlay("msg"); }catch(_e){ /* 音が出なくても続ける */ }
        if("Notification" in window && Notification.permission === "granted" && document.hidden){
            try{ const n = new Notification("ARE：" + title, {body, tag:"notice-" + row.kind + "-" + row.actor_id, icon:"icon-192.png"}); n.onclick = () => { window.focus(); go(); n.close(); }; }catch(_e){ /* 通知できない端末 */ }
        }
    }catch(error){ console.warn("[ARE notice]", error); }
}
function nfSubscribeNotices(){
    try{
        const ch = requireClient().channel("are-notices");
        ch.on("postgres_changes", {event:"INSERT", schema:"public", table:"notice_events"}, (payload) => nfOnNotice(payload.new)).subscribe((status) => {
            // SQL をまだ流していない（表がない）ときは、つづけて つなぎ直そうとしないで やめる
            if(status === "CHANNEL_ERROR" || status === "TIMED_OUT"){ try{ requireClient().removeChannel(ch); }catch(_e){} }
        });
    }catch(_e){ /* お知らせが使えなくても、ほかは ふつうに動く */ }
}

function initNotify(){
    nfLoad();
    nf.baseTitle = document.title.replace(/^\(\d+\)\s*/, "");
    // 一覧を描き直すたびにバッジをつけ直す
    const orig = renderRooms;
    renderRooms = function(){
        orig.apply(this, arguments);
        nfPaint(); nfNotifyBanner();
        const ids = (state.rooms || []).map((r) => r.id).join(",");
        if(ids !== nf.rooms){ nf.rooms = ids; nfRecount(); }
    };
    addRoomHook((room) => { if(room) nfMarkSeen(room.id); });
    // スマホは、アプリを離れるとき（ホームへ戻る・切りかえる）に、アイコンの数字をもう一度つけ直す（OS側で消えていることがあるため）
    const nfReBadge = () => { try{ nfAppBadge(nfTotal(), true); }catch(_e){} };
    window.addEventListener("pagehide", nfReBadge);
    document.addEventListener("visibilitychange", () => {
        if(document.hidden){ nfReBadge(); return; }
        if(state.currentRoom) nfMarkSeen(state.currentRoom.id);
        nfRecount();
    });
    requireClient().channel("are-inbox").on("postgres_changes", {event:"INSERT", schema:"public", table:TABLES.messages}, (payload) => nfOnInsert(payload.new)).subscribe();
    nfSubscribeNotices();
    feat.timers.push(setInterval(() => { if(!document.hidden) nfRecount(); }, 60000));   // 取りこぼし対策
    // ===== 未読の同期：ほかの端末で読んだら、この端末の未読も消える =====
    // ① サーバーの変更通知：自分の last_read_at が変わったら すぐ反映（sql/read_sync_v1.sql で通知を有効にしてある）
    try{
        nf.readsChannel = requireClient().channel("are-reads").on("postgres_changes", {event:"UPDATE", schema:"public", table:TABLES.members, filter:"user_id=eq." + state.user.id}, (payload) => nfOnReadChange(payload.new)).subscribe();
    }catch(_e){ /* 通知が使えなくても、下の ② ③ で同期される */ }
    // ② 20 秒ごとの確認（通知の取りこぼし対策・画面が見えているときだけ）
    feat.timers.push(setInterval(() => { if(!document.hidden) nfSyncReads(); }, 20000));
    // ③ 画面に戻ったとき・ウィンドウが選ばれたとき・通信が戻ったとき
    window.addEventListener("focus", () => { nfSyncReads(); });
    window.addEventListener("online", () => { nfSyncReads(); nfRecount(); });   // 通信が戻ったとき：切れていた間の新着も 数えて 知らせる
    if(state.rooms && state.rooms.length){ nf.rooms = state.rooms.map((r) => r.id).join(","); nfRecount(); nfNotifyBanner(); }
}
