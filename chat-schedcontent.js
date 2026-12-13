"use strict";
// ===== 投稿・ストーリーの予約投稿 =====
// ・投稿の入力欄の「🕒 予約」／ストーリー投稿画面の「🕒 予約」で、日時を決めて予約できます。
// ・写真や動画は、予約した時点で保存場所にアップロードしておき、時間になるとサーバーが自動で投稿します（端末を閉じていてもOK）。
// ・大きすぎる動画は、いつもどおり「リンクで投稿」の画面になり、そのリンクを入れた文章を予約します。
// ・予約中の一覧（取り消しもここから）は「📋 予約中」から開けます。失敗した予約もここに残ります。

function initSchedContent(){
    registerTool("sched", onSchedAction);
    const submit = el.postSubmit;
    if(submit && submit.parentNode && !document.getElementById("postSchedule")){
        const b1 = document.createElement("button");
        b1.type = "button"; b1.className = "button-secondary"; b1.id = "postSchedule"; b1.setAttribute("data-feature", "posts"); b1.textContent = "🕒 予約";
        const b2 = document.createElement("button");
        b2.type = "button"; b2.className = "button-secondary"; b2.id = "postScheduledList"; b2.setAttribute("data-feature", "posts"); b2.textContent = "📋 予約中"; b2.hidden = true;
        // 管理者だけ：過去の日付で投稿（いますぐ投稿・予約投稿は、だれでも今までどおり）
        const b3 = document.createElement("button");
        b3.type = "button"; b3.className = "button-secondary"; b3.id = "postPast"; b3.setAttribute("data-feature", "posts"); b3.textContent = "🕰 過去の日付で投稿"; b3.hidden = true;
        const syncPast = () => { b3.hidden = !feat.isAdmin; };
        syncPast(); [1500, 4000, 9000, 20000].forEach((ms) => setTimeout(syncPast, ms)); b3.__sync = syncPast;
        submit.parentNode.insertBefore(b3, submit);
        b3.addEventListener("click", startPastPost);
        submit.parentNode.insertBefore(b1, submit);
        submit.parentNode.insertBefore(b2, submit);
        b1.addEventListener("click", startSchedulePost);
        b2.addEventListener("click", () => openSchedList());
        schedUpdatePostBadge();
    }
}

/** 予約中（失敗もふくむ）の投稿が1件もなければ「📋 予約中」ボタンをかくす */
async function schedUpdatePostBadge(){
    try{ const pb = document.getElementById("postPast"); if(pb) pb.hidden = !feat.isAdmin; }catch(_e){}
    const b = document.getElementById("postScheduledList"); if(!b) return;
    try{
        const r = await requireClient().from("scheduled_posts").select("id", {count: "exact", head: true}).in("status", ["pending", "failed"]);
        if(r.error) throw r.error;
        b.hidden = !r.count;
    }catch(_e){ /* 失敗時は今の表示のままにする */ }
}

function schedLocalInput(date){
    const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return d.toISOString().slice(0, 16);
}

function schedAt(days, hour, minute){
    const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, minute || 0, 0, 0); return d;
}

/** 日時を選ぶ画面。kind: "post" | "story"。選んだら onDone(Date) を呼ぶ。 */
function openSchedPicker(kind, onDone){
    schedState.onDone = onDone; schedState.kind = kind;
    const now = new Date();
    const quick = [["1時間後", new Date(now.getTime() + 3600000)], ["今日 21:00", schedAt(0, 21)], ["明日 7:00", schedAt(1, 7)], ["明日 12:00", schedAt(1, 12)], ["明日 20:00", schedAt(1, 20)]]
        .filter(([, d]) => d.getTime() > now.getTime() + 90000);
    const first = quick.length ? quick[0][1] : new Date(now.getTime() + 600000);
    openSheet(toolHead("🕒 " + (kind === "story" ? "ストーリー" : "投稿") + "を予約", "決めた日時に自動で" + (kind === "story" ? "ストーリーが公開されます（公開から24時間見られます）。" : "投稿されます。") + "1分以上先〜30日以内で指定できます。") +
        '<label for="schedAt">投稿する日時</label><input id="schedAt" type="datetime-local" min="' + schedLocalInput(new Date(now.getTime() + 60000)) + '" value="' + schedLocalInput(first) + '">' +
        (quick.length ? '<div class="row" style="justify-content:flex-start;flex-wrap:wrap">' + quick.map(([label, d]) => '<button type="button" class="button-secondary" data-t="sched:quick" data-at="' + schedLocalInput(d) + '">' + label + '</button>').join("") + '</div>' : "") +
        '<div class="row"><button type="button" class="button-secondary" data-pm="close">やめる</button><button type="button" class="button" data-t="sched:go">この日時に予約する</button></div>');
}

const schedState = {onDone: null, kind: "", rows: new Map(), edit: null};

function startSchedulePost(){
    const hasBody = !!el.postBody.value.trim();
    if(!hasBody && !feat.postFiles.length){ showToast("予約する内容（文章か写真・動画）を入力してください。"); return; }
    if(Array.from(el.postBody.value).length > 500){ showToast("投稿は500文字以内で入力してください。"); return; }
    openSchedPicker("post", (when) => submitPost(undefined, when));
}

/** 管理者だけ：過去の日付で投稿する（日付を選ぶ画面 → 選んだ日時で投稿が作られる） */
function startPastPost(){
    if(!feat.isAdmin){ showToast("過去の日付で投稿できるのは管理者だけです。"); return; }
    const hasBody = !!el.postBody.value.trim();
    if(!hasBody && !feat.postFiles.length){ showToast("投稿する内容（文章か写真・動画）を入力してください。"); return; }
    if(Array.from(el.postBody.value).length > 500){ showToast("投稿は500文字以内で入力してください。"); return; }
    const now = new Date(), z = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const ago = (d, h) => { const x = new Date(now.getFullYear(), now.getMonth(), now.getDate() - d, h, 0, 0, 0); return x; };
    const quick = [["今日 0:00", z], ["昨日 12:00", ago(1, 12)], ["昨日 0:00", ago(1, 0)], ["1週間前", ago(7, 12)], ["1か月前", ago(30, 12)]].filter(([, d]) => d.getTime() < now.getTime() - 60000);
    const first = quick.length ? quick[0][1] : new Date(now.getTime() - 3600000);
    schedState.onDone = (when) => submitPost(undefined, undefined, when);
    openSheet(toolHead("🕰 過去の日付で投稿", "管理者だけの機能です。選んだ日時に投稿されたことになります（いま〜2020年1月1日のあいだ）。") +
        '<label for="pastAt">投稿した日時</label><input id="pastAt" type="datetime-local" min="2020-01-01T00:00" max="' + schedLocalInput(new Date(now.getTime() - 60000)) + '" value="' + schedLocalInput(first) + '">' +
        (quick.length ? '<div class="row" style="justify-content:flex-start;flex-wrap:wrap">' + quick.map(([label, d]) => '<button type="button" class="button-secondary" data-t="sched:pquick" data-at="' + schedLocalInput(d) + '">' + label + '</button>').join("") + '</div>' : "") +
        '<div class="row"><button type="button" class="button-secondary" data-pm="close">やめる</button><button type="button" class="button" data-t="sched:pgo">この日時で投稿する</button></div>');
}

function schedSummary(row){
    const text = String(row.body || "").replace(/\s+/g, " ").slice(0, 30);
    const paths = mediaPathsOf(row);
    const media = paths.length ? (isPostVideoPath(paths[0]) ? "🎬 " : isPostPdfPath(paths[0]) ? "📄 " : "📷 ") + (paths.length > 1 ? "×" + paths.length + " " : "") : "";
    return media + (text ? escapeHtml(text) : (paths.length ? "（写真・動画のみ）" : "（空）"));
}

async function openSchedList(){
    if(schedState.edit){ schedState.edit.items.forEach((item) => { if(item.file) mediaObjRevoke(item.file); }); schedState.edit = null; }
    openSheet(toolHead("📋 予約中の投稿・ストーリー", "時間になると自動で公開されます。「編集」で日時・文章・写真や動画を直せます。「削除」すると、アップロード済みの写真・動画も消えます。") +
        '<div id="schedBox"><div class="empty-list">読み込み中...</div></div>' + toolClose());
    return loadSchedList();
}

async function loadSchedList(){
    const box = document.getElementById("schedBox"); if(!box) return;
    try{
        const client = requireClient();
        const [posts, stories] = await Promise.all([
            client.from("scheduled_posts").select("id,body,image_path,media_extra,visibility,send_at,status,error").in("status", ["pending", "failed"]).order("send_at", {ascending: true}).limit(60),
            client.from("scheduled_stories").select("id,body,image_path,media_extra,meta,bg,send_at,status,error").in("status", ["pending", "failed"]).order("send_at", {ascending: true}).limit(60)
        ]);
        if(posts.error) throw posts.error;
        if(stories.error) throw stories.error;
        const rows = [].concat((posts.data || []).map((r) => Object.assign({kind: "post"}, r)), (stories.data || []).map((r) => Object.assign({kind: "story"}, r)))
            .sort((a, b) => new Date(a.send_at) - new Date(b.send_at));
        if(!document.getElementById("schedBox")) return;
        schedState.rows = new Map(rows.map((r) => [r.kind + ":" + r.id, r]));
        box.innerHTML = rows.length ? rows.map((r) =>
            '<div class="sched-item"><span>' + (r.kind === "story" ? "📖 ストーリー" : "📷 投稿") + '　' + escapeHtml(formatDateTime(r.send_at)) + '<br>' + schedSummary(r) +
            (r.status === "failed" ? '<br><b style="color:#ffb4a8">⚠ 投稿できませんでした：' + escapeHtml(String(r.error || "").slice(0, 80)) + '</b>' : "") + '</span>' +
            '<span style="display:flex;gap:6px;flex-shrink:0"><button type="button" class="button-secondary" data-t="sched:edit" data-kind="' + r.kind + '" data-id="' + escapeHtml(r.id) + '">' + (r.status === "failed" ? "直す" : "編集") + '</button>' +
            '<button type="button" class="button-secondary" data-t="sched:cancel" data-kind="' + r.kind + '" data-id="' + escapeHtml(r.id) + '">削除</button></span></div>').join("")
            : '<div class="empty-list">予約中のものはありません。</div>';
    }catch(error){ box.innerHTML = '<div class="empty-list">' + escapeHtml(featError(error)) + '</div>'; }
}

async function openSchedEdit(kind, id){
    const r = schedState.rows.get(kind + ":" + id);
    if(!r){ showToast("予約が見つかりません。一覧を開き直してください。"); return; }
    const max = kind === "story" ? 200 : 500;
    const paths = mediaPathsOf(r);
    schedState.edit = {kind, id, items: paths.map((path) => ({path, file: null})), origPaths: paths.slice()};
    try{ await signMediaPaths(paths); }catch(_e){}
    const vis = kind === "post"
        ? '<label for="seVis">公開範囲</label><select id="seVis">' + [["public", "全員"], ["followers", "フォロワーのみ"], ["private", "自分のみ"]].map(([v, t]) => '<option value="' + v + '"' + (r.visibility === v ? " selected" : "") + '>' + t + '</option>').join("") + '</select>'
        : '<label for="seBg">背景の色</label><select id="seBg">' + [["blue", "青"], ["pink", "ピンク"], ["green", "緑"], ["orange", "オレンジ"], ["purple", "紫"]].map(([v, t]) => '<option value="' + v + '"' + (r.bg === v ? " selected" : "") + '>' + t + '</option>').join("") + '</select>';
    openSheet(toolHead("✏ 予約を編集", (kind === "story" ? "ストーリー" : "投稿") + "の文章・日時・写真や動画（追加・削除・並べかえ）を直せます。") +
        '<label for="seBody">文章（' + max + '文字まで）</label><textarea id="seBody" rows="4" maxlength="' + max + '">' + escapeHtml(r.body || "") + '</textarea>' + vis +
        '<div class="meta">写真・動画 <span id="seCount"></span></div>' +
        '<div id="seTray" class="mt-tray"></div>' +
        '<div class="row" style="justify-content:flex-start"><button type="button" class="tool-button" data-t="sched:eadd">＋ 写真・動画を追加</button></div>' +
        '<label for="seAt">投稿する日時</label><input id="seAt" type="datetime-local" min="' + schedLocalInput(new Date(Date.now() + 60000)) + '" value="' + schedLocalInput(new Date(Math.max(new Date(r.send_at).getTime(), Date.now() + 120000))) + '">' +
        (r.status === "failed" ? '<div class="meta">前回は投稿できませんでした。直して保存すると、もう一度予約されます。</div>' : "") +
        '<div class="row"><button type="button" class="button-secondary" data-t="sched:list">もどる</button><button type="button" class="button" data-t="sched:save" data-kind="' + kind + '" data-id="' + escapeHtml(id) + '">保存する</button></div>');
    schedEditRefreshTray();
}

function schedEditItems(){
    return schedState.edit.items.map((item) => {
        const k = item.file ? mediaFileKind(item.file) : mediaKindOfPath(item.path);
        const kind = k === "image" ? "image" : k === "pdf" ? "pdf" : "video";
        return {kind, url: item.file ? (kind === "image" ? mediaObjUrl(item.file) : "") : (kind === "image" ? (feat.signed.get(item.path) || "") : ""), name: item.file ? String(item.file.name || "").slice(0, 40) : (kind === "pdf" ? postPdfName(item.path) : ""), isNew: !!item.file};
    });
}

function schedEditRefreshTray(){
    const e = schedState.edit, tray = document.getElementById("seTray"); if(!e || !tray) return;
    tray.innerHTML = e.items.length ? mediaTrayHtml(schedEditItems(), (op, i) => 'data-t="sched:etray" data-op="' + op + '" data-i="' + i + '"') : '<div class="meta">写真・動画はありません。</div>';
    const count = document.getElementById("seCount"); if(count) count.textContent = "（" + e.items.length + "/" + MEDIA_MAX + "）";
}

function schedEditTray(node){
    const e = schedState.edit; if(!e) return;
    const i = Number(node.dataset.i), op = node.dataset.op;
    if(op === "rm"){ const gone = e.items.splice(i, 1)[0]; if(gone && gone.file) mediaObjRevoke(gone.file); }
    else if(op === "left") mediaMove(e.items, i, -1);
    else if(op === "right") mediaMove(e.items, i, 1);
    schedEditRefreshTray();
}

function schedEditAdd(){
    const e = schedState.edit; if(!e) return;
    const input = document.createElement("input");
    input.type = "file"; input.multiple = true; input.accept = e.kind === "story" ? "image/*,video/*" : "image/*,video/*,application/pdf,.pdf"; input.style.display = "none";
    const allowPdf = e.kind !== "story";
    input.addEventListener("change", () => {
        const files = Array.from(input.files || []); input.remove();
        const result = mediaAcceptFiles(files, e.items.length, allowPdf);
        result.add.forEach((file) => e.items.push({path: "", file}));
        mediaNoticeAfterAdd(result, allowPdf);
        schedEditRefreshTray();
    });
    document.body.appendChild(input); input.click();
}

async function saveSchedEdit(node){
    const kind = node.dataset.kind, id = node.dataset.id;
    const e = schedState.edit && schedState.edit.id === id ? schedState.edit : null;
    const body = (document.getElementById("seBody") || {}).value || "";
    const when = new Date((document.getElementById("seAt") || {}).value || "");
    if(isNaN(when.getTime()) || when.getTime() < Date.now() + 60000){ showToast("日時は1分以上先を指定してください。"); return; }
    if(when.getTime() > Date.now() + 30 * 86400000){ showToast("予約は30日先までです。"); return; }
    if(e && !body.trim() && !e.items.length && kind !== "story"){ showToast("文章か写真・動画のどちらかは必要です。"); return; }
    node.disabled = true;
    const label = node.textContent;
    let up = null, saved = false;
    try{
        const client = requireClient();
        const args = kind === "story"
            ? {p_id: id, p_body: body, p_bg: (document.getElementById("seBg") || {}).value || "blue", p_send_at: when.toISOString()}
            : {p_id: id, p_body: body, p_visibility: (document.getElementById("seVis") || {}).value || "public", p_send_at: when.toISOString()};
        if(e){
            const fresh = e.items.filter((item) => item.file);
            if(fresh.length) up = await mediaUploadFiles(fresh.map((item) => item.file), {maxW: kind === "story" ? 1080 : 1280, tag: kind === "story" ? "story" : "post", progress: (text) => { node.textContent = text; }});
            let k = 0;
            const paths = e.items.map((item) => item.file ? up.items[k++].path : item.path);
            if(JSON.stringify(paths) !== JSON.stringify(e.origPaths)) args.p_paths = paths;
        }
        const result = await client.rpc(kind === "story" ? "update_scheduled_story" : "update_scheduled_post", args);
        if(result.error) throw result.error;
        saved = true;
        mediaRemoveFromStorage(Array.isArray(result.data) ? result.data : []);
        if(e){ e.items.forEach((item) => { if(item.file) mediaObjRevoke(item.file); }); schedState.edit = null; }
        showToast("予約を直しました。");
        await openSchedList();
    }catch(error){
        if(up && !saved) mediaRemoveFromStorage(up.supa);
        if(!mediaHandleUploadError(error)) showToast(featError(error));
        node.disabled = false; node.textContent = label;
    }
}

async function cancelSched(node){
    if(!window.confirm("この予約を削除しますか？（写真・動画も消えます）")) return;
    node.disabled = true;
    try{
        const client = requireClient();
        const result = await client.rpc(node.dataset.kind === "story" ? "cancel_scheduled_story" : "cancel_scheduled_post", {p_id: node.dataset.id});
        if(result.error) throw result.error;
        const row = schedState.rows.get(node.dataset.kind + ":" + node.dataset.id);
        mediaRemoveFromStorage([result.data].concat((row && row.media_extra) || []));
        showToast("予約を削除しました。");
        await loadSchedList();
        if(node.dataset.kind !== "story") schedUpdatePostBadge();
    }catch(error){ showToast(featError(error)); node.disabled = false; }
}

function onSchedAction(action, node){
    if(action === "quick"){ const i = document.getElementById("schedAt"); if(i) i.value = node.dataset.at; return; }
    if(action === "pquick"){ const i = document.getElementById("pastAt"); if(i) i.value = node.dataset.at; return; }
    if(action === "pgo"){
        if(!feat.isAdmin){ showToast("過去の日付で投稿できるのは管理者だけです。"); return; }
        const i = document.getElementById("pastAt"), when = new Date(i ? i.value : "");
        if(isNaN(when.getTime()) || when.getTime() >= Date.now() - 30000){ showToast("いまより前の日時を指定してください。"); return; }
        if(when.getTime() < Date.UTC(2020, 0, 1)){ showToast("2020年より前は指定できません。"); return; }
        const fn = schedState.onDone; schedState.onDone = null; closeSheet(); if(fn) fn(when); return;
    }
    if(action === "list") return openSchedList();
    if(action === "cancel") return cancelSched(node);
    if(action === "edit") return openSchedEdit(node.dataset.kind, node.dataset.id);
    if(action === "save") return saveSchedEdit(node);
    if(action === "etray") return schedEditTray(node);
    if(action === "eadd") return schedEditAdd();
    if(action === "go"){
        const i = document.getElementById("schedAt");
        const when = new Date(i ? i.value : "");
        if(isNaN(when.getTime()) || when.getTime() < Date.now() + 60000){ showToast("日時は1分以上先を指定してください。"); return; }
        if(when.getTime() > Date.now() + 30 * 86400000){ showToast("予約は30日先までです。"); return; }
        const fn = schedState.onDone; schedState.onDone = null;
        closeSheet();
        if(fn) fn(when);
    }
}
