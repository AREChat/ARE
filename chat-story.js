"use strict";
// ===== ストーリー（24時間で見られる投稿）とアーカイブ =====
// ・いまのストーリー：見られるのは「自分」と「自分がフォローしている人」だけ（サーバー側のルールで制限）。
// ・1つのストーリーに、写真・動画を最大20個まで入れられます（1つ目は image_path、2つ目以降は media_extra）。
// ・飾りと機能（meta）：文字スタイル／絵文字スタンプ／投票（2択）／質問ボックス／カウントダウン／フィルター。
//   見る人は リアクションを送れ、持ち主は「見た人・反応・投票・回答」を見られます（story_acts。サーバー側の関数だけが読み書き）。
// ・アーカイブ：公開終了後の7日間、自分だけが見られるアーカイブに残ります。端末保存が確認できた投稿は、その後サーバーから削除されます。
// ・会話履歴のZIP保存（chat-history.js）には、自分のストーリー（アーカイブ含む）も入ります。

const STORY_BG = {blue:"#2d4fd6", pink:"#d63d8a", green:"#1f9d6b", orange:"#e0802a", purple:"#7b47d6"};
const STORY_BG_NAMES = {blue:"青", pink:"ピンク", green:"緑", orange:"オレンジ", purple:"紫"};
const STORY_COLUMNS = "id,user_id,body,image_path,media_extra,meta,bg,created_at,expires_at";
const ARCHIVE_PAGE = 30;

// 飾りの選択肢（他の人が送ってきた meta は、ここにあるものだけを使って表示する＝安全のため）
const STORY_FONTS = {sans:"ゴシック", serif:"明朝", round:"丸文字", mono:"等幅"};
const STORY_TXT_COLORS = {white:"#ffffff", black:"#111111", yellow:"#ffe14d", pink:"#ff8fc4", cyan:"#7de3ff"};
const STORY_TXT_COLOR_NAMES = {white:"白", black:"黒", yellow:"黄", pink:"ピンク", cyan:"水色"};
const STORY_TXT_POS = {top:"上寄せ", mid:"中央", bot:"下寄せ"};
const STORY_FILTERS = {none:"フィルターなし", mono:"モノクロ", sepia:"セピア", warm:"あたたか", cool:"ひんやり", vivid:"あざやか", fade:"ふんわり", dream:"ゆめ"};
const STORY_STICKERS = ["❤️","😂","😍","🔥","✨","🎉","🥳","😎","👍","👏","🙌","💯","🌸","🌈","☀️","🌙","⭐","🍰","🍕","🍜","🍣","☕","🎵","🎮","📷","✈️","🏖️","🐶","🐱","🐰","🐻","🐼","🦊","🐧","🐢","🐠","🚗","🚀","💪","🙏","😭","🤔","😴","🥺","🎁","🎂"];
const STORY_REACTS = ["❤️","😂","😮","😢","👏","🔥"];
const STORY_MAX_STICKERS = 6;

function storyFresh(){
    return {files:[], bg:"blue", body:"", tab:"", sendAt:null, pendingVideo:null, archiveFrom:0, archiveTotal:0, archiveRows:[], meta:storyMetaFresh()};
}
function storyMetaFresh(){
    return {tx:{on:false, f:"sans", c:"white", s:2, p:"bot", b:0}, st:[], poll:{on:false, q:"", a:"", b:""}, q:{on:false, t:""}, cd:{on:false, t:"", at:""}, fl:"none"};
}
feat.story = storyFresh();
feat.storyRows = new Map();      // 画面に出したストーリーの行（id → 行）。反応を押したときの描きなおしに使う
feat.storyActs = new Map();      // id → {views, react:{絵文字:数}, myReact, vote:{a,b}, myVote, answered, myAnswer}
feat.storyIO = null;
const storyUrls = new Map();     // 端末に保存した写真の表示用URL（"ストーリーid:番号" → blob URL）
let storyViewed = null;

function storyClamp(value, lo, hi){ return Math.max(lo, Math.min(hi, value)); }
function storyText(value, max){ return typeof value === "string" ? Array.from(value).slice(0, max).join("") : ""; }

/** 他の人が送ってきた meta を、表示してよい形だけにして返す（なければ null） */
function storyMetaSafe(meta){
    if(!meta || typeof meta !== "object" || Array.isArray(meta)) return null;
    const out = {};
    const tx = meta.tx;
    if(tx && typeof tx === "object") out.tx = {f:STORY_FONTS[tx.f] ? tx.f : "sans", c:STORY_TXT_COLORS[tx.c] ? tx.c : "white", s:[1,2,3].includes(Number(tx.s)) ? Number(tx.s) : 2, p:STORY_TXT_POS[tx.p] ? tx.p : "bot", b:tx.b ? 1 : 0};
    if(Array.isArray(meta.st)){
        const list = meta.st.slice(0, STORY_MAX_STICKERS).filter((x) => x && typeof x === "object" && STORY_STICKERS.includes(x.e))
            .map((x) => ({e:x.e, x:storyClamp(Number(x.x) || 50, 2, 98), y:storyClamp(Number(x.y) || 50, 2, 98), z:[1,2,3].includes(Number(x.z)) ? Number(x.z) : 2}));
        if(list.length) out.st = list;
    }
    if(meta.poll && typeof meta.poll === "object"){ const q = storyText(meta.poll.q, 40), a = storyText(meta.poll.a, 20), b = storyText(meta.poll.b, 20); if(q && a && b) out.poll = {q, a, b}; }
    if(meta.q && typeof meta.q === "object"){ const t = storyText(meta.q.t, 40); if(t) out.q = {t}; }
    if(meta.cd && typeof meta.cd === "object"){ const t = storyText(meta.cd.t, 30), at = new Date(meta.cd.at); if(t && !isNaN(at.getTime())) out.cd = {t, at:at.toISOString()}; }
    if(typeof meta.fl === "string" && meta.fl !== "none" && STORY_FILTERS[meta.fl]) out.fl = meta.fl;
    return Object.keys(out).length ? out : null;
}

function storyDbOpen(){
    return new Promise((resolve,reject) => {
        const request = indexedDB.open("are-story-archive-v1",1);
        request.onupgradeneeded = () => { const db = request.result; if(!db.objectStoreNames.contains("stories")){ const store = db.createObjectStore("stories",{keyPath:"id"}); store.createIndex("user_id","user_id",{unique:false}); } };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error("端末の保存領域を開けませんでした。"));
    });
}

async function storyLocalPut(story){
    const db = await storyDbOpen();
    await new Promise((resolve,reject) => { const tx = db.transaction("stories","readwrite"); tx.objectStore("stories").put(story); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error || new Error("端末への保存に失敗しました。")); });
    db.close();
    if(navigator.storage?.persist) await navigator.storage.persist().catch(() => false);
}

async function storyLocalGet(id){
    const db = await storyDbOpen();
    const value = await new Promise((resolve,reject) => { const request = db.transaction("stories","readonly").objectStore("stories").get(id); request.onsuccess = () => resolve(request.result || null); request.onerror = () => reject(request.error); });
    db.close();
    return value;
}

async function storyLocalList(userId){
    const db = await storyDbOpen();
    const values = await new Promise((resolve,reject) => { const request = db.transaction("stories","readonly").objectStore("stories").index("user_id").getAll(userId); request.onsuccess = () => resolve(request.result || []); request.onerror = () => reject(request.error); });
    db.close();
    return values;
}

async function storyLocalRemove(id){
    const db = await storyDbOpen();
    await new Promise((resolve,reject) => { const tx = db.transaction("stories","readwrite"); tx.objectStore("stories").delete(id); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
    db.close();
    for(const key of Array.from(storyUrls.keys())) if(key.startsWith(id + ":")){ try{ URL.revokeObjectURL(storyUrls.get(key)); }catch(_e){} storyUrls.delete(key); }
}

async function storyAckLocal(id){
    const result = await requireClient().rpc("ack_story_local_save",{p_story_id:id});
    if(result.error) throw result.error;
}

/** 端末に残す記録。items: [{blob, path, video, hadVideo}]（写真・動画のならび順）。古い版でも読めるよう、1つ目は従来の名前でも入れる */
function storyRecord(row, items){
    const first = items[0] || {};
    return {id:row.id, user_id:row.user_id, body:row.body || "", bg:row.bg || "blue", created_at:row.created_at, expires_at:row.expires_at, meta:row.meta || null, items,
        blob:first.blob || null, image_path:first.path || "", content_type:first.blob?.type || "", had_video:!!first.hadVideo, saved_at:new Date().toISOString()};
}

/** 端末の記録から、写真・動画の一覧を取り出す（古い版で作った記録は 1つだけ） */
function storyItemsOfRecord(record){
    if(!record) return [];
    if(Array.isArray(record.items)) return record.items;
    if(!record.blob && !record.image_path && !record.had_video) return [];
    return [{blob:record.blob || null, path:record.image_path || "", video:!!record.had_video, hadVideo:!!record.had_video}];
}

async function storyCacheRemote(row){
    if(row.user_id !== state.user.id) return null;
    const existing = await storyLocalGet(row.id);
    if(existing && (existing.items || !(row.media_extra || []).length)){ await storyAckLocal(row.id); return existing; }
    const items = [];
    for(const path of mediaPathsOf(row)){
        const isVideo = isPostVideoPath(path), isDrive = !!drivePathId(path);
        let blob = null;
        if(!isVideo && !isDrive){
            const signedUrl = feat.signed.get(path);
            if(!signedUrl) throw new Error("ストーリー画像の保存リンクを取得できませんでした。");
            const response = await fetch(signedUrl);
            if(!response.ok) throw new Error("ストーリー画像を端末へ保存できませんでした。");
            blob = await response.blob();
        }
        items.push({blob, path:isDrive ? path : "", video:isVideo, hadVideo:isVideo && !isDrive});
    }
    const record = storyRecord(row, items);
    await storyLocalPut(record);
    await storyAckLocal(row.id);
    return record;
}

function storyBlobUrl(key, blob){
    if(!storyUrls.has(key)) storyUrls.set(key, URL.createObjectURL(blob));
    return storyUrls.get(key);
}

function initStory(){
    registerTool("story", onStoryAction);
    el.profileModal.addEventListener("pointerdown", onStoryPointerDown);
}

function storyTabs(active){
    return '<div class="row" style="justify-content:flex-start"><button type="button" class="' + (active === "now" ? "button" : "button-secondary") + '" data-t="story:list">📖 いまのストーリー</button>' +
        '<button type="button" class="' + (active === "archive" ? "button" : "button-secondary") + '" data-t="story:archive">🗂️ アーカイブ</button></div>';
}

function openStory(){
    openSheet(toolHead("📖 ストーリー", "24時間公開した後、7日間アーカイブに残ります。画像と本文は端末にも自動保存します。") +
        storyTabs("now") +
        '<div class="row" style="justify-content:flex-start"><button type="button" class="button" data-t="story:new">＋ ストーリーを投稿</button><button type="button" class="button-secondary" data-t="sched:list">📋 予約中</button></div>' +
        '<div id="stList" class="st-list"><div class="empty-list">読み込み中...</div></div>' + toolClose());
    return loadStories();
}

async function signStoryImages(rows){
    await signMediaPaths(rows.flatMap(mediaPathsOf));
}

// ----- 反応（見た人・リアクション・投票・回答） -----

function storyActsGet(id){
    let acts = feat.storyActs.get(id);
    if(!acts){ acts = {views:0, react:{}, myReact:"", vote:{a:0, b:0}, myVote:"", answered:false, myAnswer:""}; feat.storyActs.set(id, acts); }
    return acts;
}

/** まとめて取りよせる（1回の通信で50件まで）。失敗しても、ストーリーの表示はそのまま続ける */
async function loadStoryActs(ids){
    const list = [...new Set((ids || []).filter(Boolean))];
    for(let index = 0; index < list.length; index += 50){
        const chunk = list.slice(index, index + 50);
        try{
            const result = await requireClient().rpc("story_summary",{p_ids:chunk});
            if(result.error) throw result.error;
            chunk.forEach((id) => feat.storyActs.delete(id));
            for(const row of result.data || []){
                const acts = storyActsGet(row.story_id), n = Number(row.n) || 0;
                if(row.kind === "view") acts.views += n;
                else if(row.kind === "react"){ acts.react[row.value] = (acts.react[row.value] || 0) + n; if(row.mine) acts.myReact = row.value; }
                else if(row.kind === "vote" && (row.value === "a" || row.value === "b")){ acts.vote[row.value] += n; if(row.mine) acts.myVote = row.value; }
                else if(row.kind === "answer"){ acts.answered = true; acts.myAnswer = String(row.value || ""); }
            }
        }catch(error){ console.warn("[ARE story acts]", error); }
    }
}

async function storyActRpc(id, kind, value){
    const result = await requireClient().rpc("story_act",{p_story_id:id, p_kind:kind, p_value:value || ""});
    if(result.error) throw result.error;
}

function storyViewedSet(){
    if(storyViewed) return storyViewed;
    storyViewed = new Set();
    try{ JSON.parse(sessionStorage.getItem("are_story_viewed") || "[]").forEach((id) => storyViewed.add(id)); }catch(_e){}
    return storyViewed;
}

/** 他の人のストーリーを見たことを、1回だけ知らせる（持ち主の「見た人」に出る） */
function storyMarkViewed(id){
    const row = feat.storyRows.get(id), seen = storyViewedSet();
    if(!id || seen.has(id) || (row && row.user_id === state.user.id)) return;
    seen.add(id);
    try{ sessionStorage.setItem("are_story_viewed", JSON.stringify(Array.from(seen).slice(-300))); }catch(_e){}
    storyActRpc(id, "view", "").catch(() => {});
}

function storyObserveCards(){
    if(feat.storyIO){ feat.storyIO.disconnect(); feat.storyIO = null; }
    if(!("IntersectionObserver" in window)) return;
    feat.storyIO = new IntersectionObserver((entries) => {
        entries.forEach((entry) => { if(entry.isIntersecting){ storyMarkViewed(entry.target.dataset.sid); feat.storyIO && feat.storyIO.unobserve(entry.target); } });
    }, {threshold:0.6});
    document.querySelectorAll('#stList .st-card[data-own="0"][data-archived="0"]').forEach((card) => feat.storyIO.observe(card));
}

/** 反応を押したあとの描きなおし（見ている画面に合わせて、そのストーリーだけ） */
function storyRepaint(id){
    if($("usView") && feat.userStory.rows.some((row) => row.id === id)) return paintUserStory();
    const card = document.querySelector('.st-card[data-sid="' + String(id).replace(/[^0-9a-z-]/gi, "") + '"]'), row = feat.storyRows.get(id);
    if(card && row){
        const archived = card.dataset.archived === "1";
        card.outerHTML = storyCard(row, archived);
        if(!archived) storyObserveCards();
    }
}

async function storyDoReact(id, emoji){
    const acts = storyActsGet(id);
    if(!STORY_REACTS.includes(emoji) || acts.myReact === emoji) return;
    await storyActRpc(id, "react", emoji);
    if(acts.myReact) acts.react[acts.myReact] = Math.max(0, (acts.react[acts.myReact] || 0) - 1);
    acts.react[emoji] = (acts.react[emoji] || 0) + 1; acts.myReact = emoji;
    storyRepaint(id);
}

async function storyDoVote(id, choice){
    const acts = storyActsGet(id);
    if((choice !== "a" && choice !== "b") || acts.myVote === choice) return;
    await storyActRpc(id, "vote", choice);
    if(acts.myVote) acts.vote[acts.myVote] = Math.max(0, acts.vote[acts.myVote] - 1);
    acts.vote[choice] += 1; acts.myVote = choice;
    storyRepaint(id);
}

async function storyDoAnswer(id){
    const input = document.getElementById("sa-" + id), text = String(input ? input.value : "").trim();
    if(!text){ showToast("こたえを入力してください。"); return; }
    await storyActRpc(id, "answer", text);
    const acts = storyActsGet(id); acts.answered = true; acts.myAnswer = Array.from(text).slice(0, 100).join("");
    showToast("こたえを送りました。（持ち主にだけ届きます）");
    storyRepaint(id);
}

/** 持ち主だけが開ける：見た人・反応・投票・回答の一覧 */
async function openStoryDetail(id){
    openSheet(toolHead("📊 見た人と反応", "このストーリーを見た人・反応・投票・回答は、あなたにだけ表示されます。") +
        '<div id="sdBox"><div class="empty-list">読み込み中...</div></div>' +
        '<div class="row"><button type="button" class="button-secondary" data-t="story:list">もどる</button><button type="button" class="button-secondary" data-pm="close">閉じる</button></div>');
    try{
        const client = requireClient();
        const result = await client.rpc("story_owner_detail",{p_story_id:id});
        if(result.error) throw result.error;
        const rows = result.data || [];
        const need = [...new Set(rows.map((r) => r.user_id))].filter((uid) => !feat.known.has(uid));
        if(need.length){
            const profiles = await client.from(TABLES.profiles).select("*").in("id", need);
            (profiles.data || []).forEach((p) => feat.known.set(p.id, p));
        }
        const name = (uid) => escapeHtml(profileDisplayName(feat.known.get(uid)));
        const of = (kind) => rows.filter((r) => r.kind === kind);
        const row = feat.storyRows.get(id), meta = row ? storyMetaSafe(row.meta) : null;
        const views = of("view"), reacts = of("react"), votes = of("vote"), answers = of("answer");
        let html = '<div class="sd-sec"><b>👁 見た人</b> <span class="st-count">' + views.length + '</span>' +
            (views.length ? '<ul>' + views.map((r) => '<li>' + name(r.user_id) + ' <span class="meta">' + escapeHtml(storyDate(r.created_at)) + '</span></li>').join("") + '</ul>' : '<div class="meta">まだ見た人はいません。</div>') + '</div>';
        html += '<div class="sd-sec"><b>😊 リアクション</b> <span class="st-count">' + reacts.length + '</span>' +
            (reacts.length ? '<ul>' + reacts.map((r) => '<li>' + escapeHtml(STORY_REACTS.includes(r.value) ? r.value : "❤️") + ' ' + name(r.user_id) + '</li>').join("") + '</ul>' : '<div class="meta">まだリアクションはありません。</div>') + '</div>';
        if(meta && meta.poll){
            const a = votes.filter((r) => r.value === "a"), b = votes.filter((r) => r.value === "b");
            html += '<div class="sd-sec"><b>📊 ' + escapeHtml(meta.poll.q) + '</b>' +
                '<div>' + escapeHtml(meta.poll.a) + '： <span class="st-count">' + a.length + '</span> ' + (a.length ? '<span class="meta">' + a.map((r) => name(r.user_id)).join("、") + '</span>' : '') + '</div>' +
                '<div>' + escapeHtml(meta.poll.b) + '： <span class="st-count">' + b.length + '</span> ' + (b.length ? '<span class="meta">' + b.map((r) => name(r.user_id)).join("、") + '</span>' : '') + '</div></div>';
        }
        if(meta && meta.q){
            html += '<div class="sd-sec"><b>❓ ' + escapeHtml(meta.q.t) + '</b> <span class="st-count">' + answers.length + '</span>' +
                (answers.length ? '<ul>' + answers.map((r) => '<li><b>' + name(r.user_id) + '</b>： ' + escapeHtml(String(r.value || "").slice(0, 100)) + '</li>').join("") + '</ul>' : '<div class="meta">まだ回答はありません。</div>') + '</div>';
        }
        if($("sdBox")) $("sdBox").innerHTML = html;
    }catch(error){ if($("sdBox")) $("sdBox").innerHTML = '<div class="empty-list">' + escapeHtml(featError(error)) + '</div>'; }
}

async function loadStories(){
    const box = $("stList");
    if(!box) return;
    const client = requireClient();
    try{
        const result = await client.from("stories").select(STORY_COLUMNS)
            .gt("expires_at", new Date().toISOString()).order("created_at", {ascending:false}).limit(60);
        if(result.error) throw result.error;
        const rows = result.data || [];
        const ids = [...new Set(rows.map((r) => r.user_id))].filter((id) => id !== state.user.id && !feat.known.has(id));
        if(ids.length){
            const profiles = await client.from(TABLES.profiles).select("*").in("id", ids);
            (profiles.data || []).forEach((p) => feat.known.set(p.id, p));
        }
        await signStoryImages(rows);
        const ownRows = rows.filter((row) => row.user_id === state.user.id);
        for(const row of ownRows){
            try{ const saved = await storyCacheRemote(row); if(saved) row.localItems = storyItemsOfRecord(saved); }
            catch(error){ console.warn("ストーリーの端末保存を再試行します。",error); }
        }
        await loadStoryActs(rows.map((row) => row.id));
        if(!$("stList")) return;
        $("stList").innerHTML = rows.length ? rows.map((r) => storyCard(r, false)).join("") : '<div class="empty-list">表示できるストーリーはありません。ユーザーをフォローするか、自分で投稿してみましょう。</div>';
        storyObserveCards();
    }catch(error){ if($("stList")) $("stList").innerHTML = '<div class="empty-list">' + escapeHtml(featError(error)) + '</div>'; }
}

function storyDate(value){
    const d = new Date(value);
    return d.getFullYear() + "/" + String(d.getMonth() + 1).padStart(2, "0") + "/" + String(d.getDate()).padStart(2, "0") + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

// ----- 1つのストーリーの描画 -----

/** 写真・動画の「枠」の一覧。サーバーの行でも、端末だけに残った記録でも、同じ形にそろえる */
function storySlots(story){
    if(story.localOnly) return (story.localItems || []).map((item) => ({path:item.path || "", blob:item.blob || null, video:!!item.video, hadVideo:!!item.hadVideo}));
    return mediaPathsOf(story).map((path, i) => {
        const local = story.localItems && story.localItems[i];
        return {path, blob:local && local.blob ? local.blob : null, video:isPostVideoPath(path), hadVideo:false};
    });
}

function storySlotHtml(story, slot, index, meta){
    const fl = meta && meta.fl ? " st-f-" + meta.fl : "";
    const driveId = slot.path ? drivePathId(slot.path) : "";
    const url = slot.path ? safeHttpUrl(feat.signed.get(slot.path) || drivePathUrl(slot.path) || "") : "";
    if(slot.video){
        if(slot.hadVideo && !url) return '<div class="meta" style="color:#fff">🎬 動画は、公開終了から7日で削除されました。</div>';
        if(driveId) return url ? '<a class="button-secondary" href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">🎬 動画をドライブで開く</a>' : '<div class="mg-missing">（読み込めません）</div>';
        return url ? '<video class="st-video' + fl + '" controls playsinline preload="metadata" src="' + escapeHtml(url) + '"></video>' : '<div class="mg-missing">（読み込めません）</div>';
    }
    const src = slot.blob ? storyBlobUrl(story.id + ":" + index, slot.blob) : url;
    return src ? '<img class="st-img' + fl + '" src="' + escapeHtml(src) + '" alt="ストーリーの写真" loading="lazy">' : '<div class="mg-missing">（読み込めません）</div>';
}

function storyCountdownHtml(cd){
    const diff = new Date(cd.at).getTime() - Date.now();
    let text;
    if(diff <= 0) text = "その日になりました！";
    else{
        const days = Math.floor(diff / 86400000), hours = Math.floor((diff % 86400000) / 3600000), mins = Math.floor((diff % 3600000) / 60000);
        text = days > 0 ? "あと" + days + "日" + hours + "時間" : hours > 0 ? "あと" + hours + "時間" + mins + "分" : "あと" + Math.max(1, mins) + "分";
    }
    return '<div class="st-cd"><span class="st-cd-t">⏳ ' + escapeHtml(cd.t) + '</span><span class="st-cd-n">' + text + '</span></div>';
}

/** 写真・動画のうえに、スタンプ・文字・カウントダウンを重ねた「ステージ」 */
function storyStageHtml(o){
    const meta = o.meta, tx = meta && meta.tx;
    let inner = o.mediaHtml || "";
    if(meta && meta.st) inner += meta.st.map((s, i) => '<span class="st-sticker z' + s.z + (o.edit ? " st-edit" : "") + '" style="left:' + s.x.toFixed(1) + '%;top:' + s.y.toFixed(1) + '%"' + (o.edit ? ' data-si="' + i + '"' : "") + '>' + s.e + '</span>').join("");
    if(tx && o.body) inner += '<div class="st-text p-' + tx.p + (tx.b ? " boxed" : "") + ' st-ff-' + tx.f + ' st-fc-' + tx.c + ' st-fs-' + tx.s + '">' + linkifyPostBody(o.body) + '</div>';
    if(meta && meta.cd) inner += storyCountdownHtml(meta.cd);
    return '<div class="st-stage' + (o.hasMedia ? "" : " st-nomedia") + '">' + inner + '</div>';
}

/** ストーリーの下に出す「投票・質問・リアクション・反応の数」 */
function storyWidgetsHtml(story, archived){
    const meta = storyMetaSafe(story.meta), own = story.user_id === state.user.id, acts = feat.storyActs.get(story.id) || null, id = escapeHtml(story.id);
    let html = "";
    if(meta && meta.poll){
        const v = acts ? acts.vote : {a:0, b:0}, total = (v.a || 0) + (v.b || 0), mine = acts ? acts.myVote : "";
        const show = own || archived || !!mine;
        const opt = (key, label) => { const n = v[key] || 0, pct = total ? Math.round(n * 100 / total) : 0;
            return '<button type="button" class="st-opt' + (mine === key ? " on" : "") + '" data-t="story:vote" data-id="' + id + '" data-v="' + key + '"' + (own || archived ? " disabled" : "") + '>' +
                (show ? '<i style="width:' + pct + '%"></i>' : "") + '<span>' + escapeHtml(label) + '</span>' + (show ? '<b>' + pct + '% (' + n + ')</b>' : "") + '</button>'; };
        html += '<div class="st-poll"><div class="st-q">📊 ' + escapeHtml(meta.poll.q) + '</div>' + opt("a", meta.poll.a) + opt("b", meta.poll.b) + (show ? '<div class="st-note">' + total + '票</div>' : "") + '</div>';
    }
    if(meta && meta.q){
        html += '<div class="st-qbox"><div class="st-q">❓ ' + escapeHtml(meta.q.t) + '</div>' +
            (own || archived ? '<div class="st-note">こたえは、投稿した人の「📊 見た人と反応」にだけ届きます。</div>'
                : acts && acts.answered ? '<div class="st-note">こたえを送りました ✓</div><div class="st-mine">' + escapeHtml(acts.myAnswer) + '</div>'
                : '<div class="st-qrow"><input id="sa-' + id + '" maxlength="100" placeholder="こたえを書く（投稿した人にだけ届きます）"><button type="button" class="button-secondary" data-t="story:answer" data-id="' + id + '">送る</button></div>') + '</div>';
    }
    if(!archived){
        if(own){
            const reacts = acts ? STORY_REACTS.filter((e) => (acts.react[e] || 0) > 0).map((e) => e + (acts.react[e])).join(" ") : "";
            html += '<div class="st-stats"><span>👁 ' + (acts ? acts.views : 0) + '</span>' + (reacts ? '<span>' + escapeHtml(reacts) + '</span>' : "") +
                '<button type="button" class="button-secondary" data-t="story:detail" data-id="' + id + '">📊 見た人と反応</button></div>';
        }else{
            html += '<div class="st-react">' + STORY_REACTS.map((e) => '<button type="button" class="st-rx' + (acts && acts.myReact === e ? " on" : "") + '" data-t="story:react" data-id="' + id + '" data-e="' + e + '" aria-label="' + e + '">' + e + (acts && acts.react[e] ? '<span>' + acts.react[e] + '</span>' : "") + '</button>').join("") + '</div>';
        }
    }
    return html;
}

/** opt.slide を渡すと、その番号の写真・動画だけを出す（見るときの1枚ずつ表示用）。渡さなければ、めくれるギャラリー */
function storyCard(story, archived, opt){
    opt = opt || {};
    feat.storyRows.set(story.id, story);
    const own = story.user_id === state.user.id;
    const name = own ? "あなた" : profileDisplayName(feat.known.get(story.user_id));
    const color = STORY_BG[story.bg] || STORY_BG.blue;
    const meta = storyMetaSafe(story.meta);
    const slots = storySlots(story);
    const index = typeof opt.slide === "number" ? [opt.slide] : slots.map((_s, i) => i);
    const mediaHtml = mediaCarouselHtml(index.filter((i) => slots[i]).map((i) => storySlotHtml(story, slots[i], i, meta)));
    let foot;
    if(archived){
        foot = '<span>' + escapeHtml(storyDate(story.created_at)) + ' に投稿' + (story.localOnly ? ' ・端末に保存済み' : '') + '</span><span class="st-actions">' +
            (own && !story.localOnly ? '<button type="button" class="button-secondary" data-t="story:detail" data-id="' + escapeHtml(story.id) + '">📊 見た人と反応</button>' : '') +
            '<button type="button" class="button-secondary" data-t="story:repost" data-id="' + escapeHtml(story.id) + '">もう一度投稿</button>' +
            '<button type="button" class="button-secondary" data-t="story:del" data-id="' + escapeHtml(story.id) + '" data-from="archive"' + (story.localOnly ? ' data-local-only="true"' : '') + '>削除</button></span>';
    }else{
        const left = Math.max(0, new Date(story.expires_at).getTime() - Date.now());
        const hours = Math.floor(left / 3600000), mins = Math.floor((left % 3600000) / 60000);
        foot = '<span>' + escapeHtml(name) + ' ・ あと' + hours + '時間' + mins + '分</span>' +
            (own ? '<button type="button" class="button-secondary" data-t="story:del" data-id="' + escapeHtml(story.id) + '">削除</button>' : '<button type="button" class="button-secondary" data-t="story:report" data-id="' + escapeHtml(story.id) + '">🚩 通報</button>');
    }
    const overlayText = !!(meta && meta.tx);
    return '<div class="st-card" style="background:' + color + '" data-sid="' + escapeHtml(story.id) + '" data-own="' + (own ? 1 : 0) + '" data-archived="' + (archived ? 1 : 0) + '">' +
        storyStageHtml({mediaHtml, hasMedia:!!mediaHtml, meta, body:story.body || "", edit:false}) +
        (story.body && !overlayText ? '<div class="st-body">' + linkifyPostBody(story.body) + '</div>' : '') +
        storyWidgetsHtml(story, archived) +
        '<div class="st-foot">' + foot + '</div></div>';
}

// ----- アーカイブ -----

async function openStoryArchive(){
    feat.story.archiveFrom = 0;
    openSheet(toolHead("🗂️ ストーリーのアーカイブ", "公開終了から7日間はサーバーに保管し、その後は端末の保存領域に残します。端末保存が確認できると、サーバー上の画像と投稿は自動削除されます。") +
        storyTabs("archive") + '<div id="stArcCount" class="meta"></div><div id="stList" class="st-list"><div class="empty-list">読み込み中...</div></div><div id="stMore"></div>' + toolClose());
    return loadArchive(true);
}

async function loadArchive(first){
    try{
        const box = $("stList");
        if(!box) return;
        if(first){
            const client = requireClient(), now = Date.now(), cutoff = new Date(now - 7 * 86400000).toISOString();
            const result = await client.from("stories").select(STORY_COLUMNS,{count:"exact"}).eq("user_id",state.user.id).lte("expires_at",new Date(now).toISOString()).gt("expires_at",cutoff).order("created_at",{ascending:false}).range(0,999);
            if(result.error) throw result.error;
            const serverRows = result.data || [];
            await signStoryImages(serverRows);
            const localRows = await storyLocalList(state.user.id).catch(() => []);
            const serverIds = new Set(serverRows.map((row) => row.id));
            const merged = serverRows.slice();
            for(const local of localRows) if(!serverIds.has(local.id) && !merged.some((row) => row.id === local.id)) merged.push({id:local.id,user_id:local.user_id,body:local.body,bg:local.bg,created_at:local.created_at,expires_at:local.expires_at,meta:local.meta || null,localItems:storyItemsOfRecord(local),image_path:"",media_extra:[],localOnly:true});
            merged.sort((a,b) => new Date(b.created_at) - new Date(a.created_at));
            feat.story.archiveRows = merged;
            feat.story.archiveTotal = merged.length;
            feat.story.archiveFrom = 0;
        }
        const from = feat.story.archiveFrom, rows = feat.story.archiveRows.slice(from,from + ARCHIVE_PAGE);
        const remotePage = rows.filter((row) => !row.localOnly);
        await signStoryImages(remotePage);
        for(const row of remotePage){
            try{ const saved = await storyCacheRemote(row); if(saved) row.localItems = storyItemsOfRecord(saved); }
            catch(error){ console.warn("ストーリーの端末保存を再試行します。",error); }
        }
        const html = rows.map((row) => storyCard(row,true)).join("");
        if(first) box.innerHTML = html || '<div class="empty-list">アーカイブはまだありません。ストーリーは公開終了後7日間ここに残り、その後は端末に保存されます。</div>';
        else box.insertAdjacentHTML("beforeend",html);
        feat.story.archiveFrom = from + rows.length;
        if($("stArcCount")) $("stArcCount").textContent = "全 " + feat.story.archiveTotal + " 件";
        if($("stMore")) $("stMore").innerHTML = feat.story.archiveFrom < feat.story.archiveTotal ? '<div class="row"><button type="button" class="button-secondary" data-t="story:more">さらに読み込む</button></div>' : "";
    }catch(error){ if($("stList")) $("stList").innerHTML = '<div class="empty-list">' + escapeHtml(featError(error)) + '</div>'; }
}

async function repostStory(button){
    const client = requireClient();
    button.disabled = true;
    const copiedSupa = [];
    try{
        const got = await client.from("stories").select(STORY_COLUMNS).eq("id",button.dataset.id).maybeSingle();
        if(got.error) throw got.error;
        const local = !got.data ? await storyLocalGet(button.dataset.id) : null;
        const story = got.data || local;
        if(!story) throw new Error("このストーリーは端末にもサーバーにも見つかりません。");
        const copied = [];
        if(local){
            for(const item of storyItemsOfRecord(local)){
                if(item.blob){
                    const path = state.user.id + "/" + crypto.randomUUID() + ".jpg";
                    const copy = await client.storage.from("post-images").upload(path,item.blob,{contentType:item.blob.type || "image/jpeg",cacheControl:"31536000",upsert:false});
                    if(copy.error) throw copy.error;
                    copiedSupa.push(path); copied.push(path);
                }else if(item.path && drivePathId(item.path)){
                    copied.push(state.user.id + "/drive-" + drivePathId(item.path) + "." + ((/\.([A-Za-z0-9]{1,5})$/.exec(item.path) || [0, "jpg"])[1].toLowerCase()));
                }
            }
        }else{
            for(const path of mediaPathsOf(story)){
                if(drivePathId(path)){
                    copied.push(state.user.id + "/drive-" + drivePathId(path) + "." + ((/\.([A-Za-z0-9]{1,5})$/.exec(path) || [0, "jpg"])[1].toLowerCase()));   // ドライブのファイルは コピーせず、同じものを使う
                }else{
                    const ext = (/\.([A-Za-z0-9]{2,5})$/.exec(path) || [0, "jpg"])[1].toLowerCase();
                    const dest = state.user.id + "/" + crypto.randomUUID() + "." + ext;
                    const copy = await client.storage.from("post-images").copy(path, dest);
                    if(copy.error) throw copy.error;
                    copiedSupa.push(dest); copied.push(dest);
                }
            }
        }
        const meta = storyMetaSafe(story.meta);
        const result = await client.rpc("create_story_media",{p_body:story.body || null,p_paths:copied,p_bg:story.bg || "blue",p_meta:meta});
        if(result.error) throw result.error;
        const created = await client.from("stories").select(STORY_COLUMNS).eq("id",result.data).single();
        if(!created.error){ await signStoryImages([created.data]); await storyCacheRemote(created.data); }
        showToast("ストーリーをもう一度投稿しました。");
        await openStory();
    }catch(error){
        mediaRemoveFromStorage(copiedSupa);
        showToast(featError(error));
        button.disabled = false;
    }
}

// ----- 投稿 -----

function onStoryAction(action, node, event){
    if(action === "new") return storyCompose(false);
    if(action === "new-keep") return storyCompose(true);
    if(action === "list") return openStory();
    if(action === "archive") return openStoryArchive();
    if(action === "more") return loadArchive(false);
    if(action === "repost") return repostStory(node);
    if(action === "bg"){ feat.story.bg = node.dataset.bg; document.querySelectorAll("[data-t='story:bg']").forEach((b) => b.classList.toggle("on", b === node)); storyPreviewRefresh(); return; }
    if(action === "photo"){
        return openPhotoChooser({multiple:true, allowEdit:false, onFiles:(files) => { storyAddFiles(files); storyCompose(true); }});
    }
    if(action === "paste") return qsClipboardTo("story");
    if(action === "report"){
        const sr = feat.storyRows.get(node.dataset.id);
        if(sr && typeof openReport === "function") openReport({target:sr.user_id, ctx:{label:"ストーリー", quote:sr.body || "（写真・動画のストーリー）", id:sr.id}});
        return;
    }
    if(action === "video"){
        const input = document.createElement("input"); input.type = "file"; input.accept = "video/*"; input.multiple = true; input.style.display = "none";
        input.onchange = () => { const files = Array.from(input.files || []); input.remove(); if(files.length){ storyAddFiles(files); storyTrayRefresh(); } };
        document.body.appendChild(input); input.click(); return;
    }
    if(action === "tray"){
        const i = Number(node.dataset.i), op = node.dataset.op, files = feat.story.files;
        if(op === "rm"){ const gone = files.splice(i, 1)[0]; if(gone) mediaObjRevoke(gone); }
        else if(op === "left") mediaMove(files, i, -1);
        else if(op === "right") mediaMove(files, i, 1);
        return storyTrayRefresh();
    }
    if(action === "schedule"){
        if(!storyHasContent()){ showToast("ひとこと、または写真・動画を入力してください。"); return; }
        try{ storyBuildMeta(); }catch(error){ showToast(featError(error)); return; }
        return openSchedPicker("story", (when) => postStory(null, when));
    }
    if(action === "vlinkgo") return storyVideoLinkGo();
    if(action === "user") return openUserStories(node.dataset.id);
    if(action === "prev") return userStoryStep(-1);
    if(action === "next") return userStoryStep(1);
    if(action === "post") return postStory(node);
    if(action === "del") return deleteStory(node);
    if(action === "detail") return openStoryDetail(node.dataset.id);
    if(action === "react") return storyDoReact(node.dataset.id, node.dataset.e);
    if(action === "vote") return storyDoVote(node.dataset.id, node.dataset.v);
    if(action === "answer") return storyDoAnswer(node.dataset.id);
    if(action === "tab"){ feat.story.tab = feat.story.tab === node.dataset.tab ? "" : node.dataset.tab; return storyPanelRefresh(); }
    if(action === "in") return storyInput(node);
    if(action === "tog"){ storyToggle(node.dataset.k, !!node.checked); storyPanelRefresh(); return storyPreviewRefresh(); }
    if(action === "txset"){ const tx = feat.story.meta.tx; const key = node.dataset.k; tx[key] = key === "s" ? Number(node.dataset.v) : key === "b" ? (tx.b ? 0 : 1) : node.dataset.v; storyPanelRefresh(); return storyPreviewRefresh(); }
    if(action === "stk"){
        const list = feat.story.meta.st;
        if(list.length >= STORY_MAX_STICKERS){ showToast("スタンプは" + STORY_MAX_STICKERS + "個までです。"); return; }
        list.push({e:node.dataset.e, x:30 + (list.length * 11) % 45, y:30 + (list.length * 13) % 40, z:2});
        storyPanelRefresh(); return storyPreviewRefresh();
    }
    if(action === "stkrm"){ feat.story.meta.st.splice(Number(node.dataset.i), 1); storyPanelRefresh(); return storyPreviewRefresh(); }
    if(action === "stksz"){ const s = feat.story.meta.st[Number(node.dataset.i)]; if(s){ s.z = s.z % 3 + 1; storyPanelRefresh(); storyPreviewRefresh(); } return; }
    if(action === "fl"){ feat.story.meta.fl = node.dataset.v; storyPanelRefresh(); return storyPreviewRefresh(); }
}

// ---- 作成画面の部品 ----

function storyAddFiles(files){
    const result = mediaAcceptFiles(files, feat.story.files.length, false);
    result.add.forEach((file) => feat.story.files.push(file));
    mediaNoticeAfterAdd(result, false);
}

function storyHasContent(){
    const st = feat.story, m = st.meta;
    return !!(String(st.body || "").trim() || st.files.length || m.st.length || (m.poll.on && m.poll.q.trim()) || (m.q.on && m.q.t.trim()) || (m.cd.on && m.cd.t.trim()));
}

/** 作成画面の設定から、サーバーに送る meta を作る。足りない入力があれば、案内の例外を投げる */
function storyBuildMeta(){
    const m = feat.story.meta, out = {};
    if(m.tx.on) out.tx = {f:m.tx.f, c:m.tx.c, s:m.tx.s, p:m.tx.p, b:m.tx.b ? 1 : 0};
    if(m.st.length) out.st = m.st.map((s) => ({e:s.e, x:Math.round(s.x * 10) / 10, y:Math.round(s.y * 10) / 10, z:s.z}));
    if(m.poll.on){
        const q = m.poll.q.trim(), a = m.poll.a.trim(), b = m.poll.b.trim();
        if(!q || !a || !b) throw new Error("poll_incomplete");
        out.poll = {q, a, b};
    }
    if(m.q.on){ const t = m.q.t.trim(); if(!t) throw new Error("question_incomplete"); out.q = {t}; }
    if(m.cd.on){
        const t = m.cd.t.trim(), at = new Date(m.cd.at);
        if(!t || isNaN(at.getTime())) throw new Error("countdown_incomplete");
        out.cd = {t, at:at.toISOString()};
    }
    if(m.fl && m.fl !== "none") out.fl = m.fl;
    return Object.keys(out).length ? out : null;
}

function storyToggle(key, on){
    const m = feat.story.meta;
    if(key === "cd" && on && !m.cd.at){ const d = new Date(Date.now() + 86400000); d.setHours(9, 0, 0, 0); m.cd.at = d.toISOString(); }
    if(m[key]) m[key].on = on;
}

/** 入力欄が変わるたびに呼ばれる（打っている途中の入力欄は 描きなおさない） */
function storyInput(node){
    const st = feat.story, m = st.meta, k = node.dataset.k, v = node.value;
    if(k === "body") st.body = v;
    else if(k === "poll-q") m.poll.q = v;
    else if(k === "poll-a") m.poll.a = v;
    else if(k === "poll-b") m.poll.b = v;
    else if(k === "q-t") m.q.t = v;
    else if(k === "cd-t") m.cd.t = v;
    else if(k === "cd-at"){ const d = new Date(v); if(!isNaN(d.getTime())) m.cd.at = d.toISOString(); }
    storyPreviewRefresh();
}

function storyLocalInput(iso){
    const d = new Date(iso); if(isNaN(d.getTime())) return "";
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function storyPreviewHtml(){
    const st = feat.story, first = st.files[0], kind = first ? mediaFileKind(first) : "";
    const meta = storyMetaSafe(storyBuildMetaLoose());
    const fl = meta && meta.fl ? " st-f-" + meta.fl : "";
    const mediaHtml = !first ? "" : kind === "image" ? '<img class="st-img' + fl + '" src="' + escapeHtml(mediaObjUrl(first)) + '" alt="">' : '<div class="st-vidph">🎬 ' + escapeHtml(String(first.name || "").slice(0, 30)) + '</div>';
    return storyStageHtml({mediaHtml, hasMedia:!!mediaHtml, meta, body:String(st.body || ""), edit:true}) +
        (st.body && !(meta && meta.tx) ? '<div class="st-body">' + linkifyPostBody(String(st.body)) + '</div>' : "") +
        (st.files.length > 1 ? '<div class="st-note">＋あと' + (st.files.length - 1) + '個（見る人は めくって見ます）</div>' : "");
}

/** プレビュー用：入力が途中でもエラーにせず、いまの状態をそのまま meta の形にする */
function storyBuildMetaLoose(){
    const m = feat.story.meta, out = {};
    if(m.tx.on) out.tx = {f:m.tx.f, c:m.tx.c, s:m.tx.s, p:m.tx.p, b:m.tx.b};
    if(m.st.length) out.st = m.st;
    if(m.poll.on) out.poll = {q:m.poll.q.trim(), a:m.poll.a.trim(), b:m.poll.b.trim()};
    if(m.q.on) out.q = {t:m.q.t.trim()};
    if(m.cd.on) out.cd = {t:m.cd.t.trim(), at:m.cd.at};
    if(m.fl && m.fl !== "none") out.fl = m.fl;
    return out;
}

function storyPreviewRefresh(){
    const box = $("stPrev"); if(!box) return;
    box.style.background = STORY_BG[feat.story.bg] || STORY_BG.blue;
    box.innerHTML = storyPreviewHtml();
}

function storyTrayItems(){
    return feat.story.files.map((file) => ({kind:mediaFileKind(file), url:mediaFileKind(file) === "image" ? mediaObjUrl(file) : "", name:String(file.name || "").slice(0, 40)}));
}

function storyTrayRefresh(){
    const tray = $("stTray");
    if(tray){
        tray.hidden = !feat.story.files.length;
        tray.innerHTML = feat.story.files.length ? mediaTrayHtml(storyTrayItems(), (op, i) => 'data-t="story:tray" data-op="' + op + '" data-i="' + i + '"') : "";
    }
    const count = $("stCount"); if(count) count.textContent = feat.story.files.length ? "（" + feat.story.files.length + "/" + MEDIA_MAX + "）" : "";
    storyPreviewRefresh();
}

const STORY_TABS = [["tx","文字"],["st","スタンプ"],["poll","投票"],["q","質問"],["cd","カウントダウン"],["fl","フィルター"]];

function storyTabActive(key){
    const m = feat.story.meta;
    return key === "tx" ? m.tx.on : key === "st" ? m.st.length > 0 : key === "fl" ? m.fl !== "none" : !!m[key].on;
}

function storyPanelHtml(){
    const st = feat.story, m = st.meta, tab = st.tab;
    const chip = (on, attrs, label, cls) => '<button type="button" class="st-chip' + (cls ? " " + cls : "") + (on ? " on" : "") + '" ' + attrs + '>' + label + '</button>';
    const tog = (key, label) => '<label class="st-tog"><input type="checkbox" data-t="story:tog" data-k="' + key + '"' + (m[key].on ? " checked" : "") + '> ' + label + '</label>';
    if(tab === "tx"){
        return tog("tx", "文字を写真の上に重ねて飾る") + (m.tx.on ?
            '<div class="st-row">' + Object.keys(STORY_FONTS).map((k) => chip(m.tx.f === k, 'data-t="story:txset" data-k="f" data-v="' + k + '"', STORY_FONTS[k], "st-ff-" + k)).join("") + '</div>' +
            '<div class="st-row">' + Object.keys(STORY_TXT_COLORS).map((k) => '<button type="button" class="st-dot' + (m.tx.c === k ? " on" : "") + '" data-t="story:txset" data-k="c" data-v="' + k + '" style="background:' + STORY_TXT_COLORS[k] + '" aria-label="' + STORY_TXT_COLOR_NAMES[k] + '"></button>').join("") +
            [1,2,3].map((n) => chip(m.tx.s === n, 'data-t="story:txset" data-k="s" data-v="' + n + '" aria-label="文字の大きさ"', "A", "st-sz" + n)).join("") + '</div>' +
            '<div class="st-row">' + Object.keys(STORY_TXT_POS).map((k) => chip(m.tx.p === k, 'data-t="story:txset" data-k="p" data-v="' + k + '"', STORY_TXT_POS[k])).join("") + chip(!!m.tx.b, 'data-t="story:txset" data-k="b"', "文字の背景") + '</div>'
            : '<div class="meta">オフのときは、ひとことは写真の下に表示されます。</div>');
    }
    if(tab === "st"){
        return '<div class="meta">押して足すと、写真の上に出ます。ドラッグして動かせます（' + m.st.length + '/' + STORY_MAX_STICKERS + '）</div>' +
            '<div class="st-grid">' + STORY_STICKERS.map((e) => '<button type="button" class="st-emo" data-t="story:stk" data-e="' + e + '" aria-label="' + e + '">' + e + '</button>').join("") + '</div>' +
            (m.st.length ? '<div class="st-row">' + m.st.map((s, i) => '<span class="st-chip">' + s.e + ' <button type="button" data-t="story:stksz" data-i="' + i + '" aria-label="大きさをかえる">' + ["S","M","L"][s.z - 1] + '</button><button type="button" data-t="story:stkrm" data-i="' + i + '" aria-label="外す">×</button></span>').join("") + '</div>' : "");
    }
    if(tab === "poll"){
        return tog("poll", "投票（2択）をつける") + (m.poll.on ?
            '<input id="spQ" data-t="story:in" data-live="1" data-k="poll-q" maxlength="40" value="' + escapeHtml(m.poll.q) + '" placeholder="質問（40文字まで）">' +
            '<div class="st-row"><input id="spA" data-t="story:in" data-live="1" data-k="poll-a" maxlength="20" value="' + escapeHtml(m.poll.a) + '" placeholder="選択肢A"><input id="spB" data-t="story:in" data-live="1" data-k="poll-b" maxlength="20" value="' + escapeHtml(m.poll.b) + '" placeholder="選択肢B"></div>' +
            '<div class="meta">結果は、投票した人と あなたに表示されます。</div>' : "");
    }
    if(tab === "q"){
        return tog("q", "質問ボックスをつける") + (m.q.on ?
            '<input id="sqT" data-t="story:in" data-live="1" data-k="q-t" maxlength="40" value="' + escapeHtml(m.q.t) + '" placeholder="質問（40文字まで）">' +
            '<div class="meta">見た人のこたえは、あなたにだけ届きます。</div>' : "");
    }
    if(tab === "cd"){
        return tog("cd", "カウントダウンをつける") + (m.cd.on ?
            '<input id="scT" data-t="story:in" data-live="1" data-k="cd-t" maxlength="30" value="' + escapeHtml(m.cd.t) + '" placeholder="イベント名（30文字まで）">' +
            '<input id="scAt" type="datetime-local" data-t="story:in" data-live="1" data-k="cd-at" value="' + escapeHtml(storyLocalInput(m.cd.at)) + '">' : "");
    }
    if(tab === "fl"){
        return '<div class="st-row">' + Object.keys(STORY_FILTERS).map((k) => chip(m.fl === k, 'data-t="story:fl" data-v="' + k + '"', STORY_FILTERS[k])).join("") + '</div><div class="meta">写真や動画に、色あいの効果をかけます（元の写真はそのまま残ります）。</div>';
    }
    return '<div class="meta">上のボタンから、文字の飾り・スタンプ・投票・質問・カウントダウン・フィルターを選べます。</div>';
}

function storyPanelRefresh(){
    const panel = $("stPanel"); if(!panel) return;
    panel.innerHTML = storyPanelHtml();
    document.querySelectorAll("[data-t='story:tab']").forEach((b) => { b.classList.toggle("on", b.dataset.tab === feat.story.tab); b.classList.toggle("has", storyTabActive(b.dataset.tab)); });
}

function storyCompose(keep){
    if(!keep) feat.story = storyFresh();
    const s = feat.story;
    openSheet(toolHead("📖 ストーリーを投稿", "24時間公開され、その後7日間アーカイブに残ります。本文と写真は端末にも自動保存します。") +
        '<div class="row" style="justify-content:flex-start;align-items:center"><button type="button" class="tool-button" data-t="story:photo">📷 写真を追加</button><button type="button" class="tool-button" data-t="story:video">🎬 動画を追加</button><button type="button" class="tool-button" data-t="story:paste">📋 貼り付け</button><span class="meta" id="stCount"></span></div>' +
        '<div id="stTray" class="mt-tray" hidden></div>' +
        '<div class="meta">写真・動画は、1つにつき' + MEDIA_MAX + '個まで入れられます。Googleドライブに保管します（動画は 見るためのリンクになります）。ドライブの中身は自動では消えません。</div>' +
        '<div id="stPrev" class="st-card st-prev"></div>' +
        '<textarea id="stBody" rows="3" maxlength="200" data-t="story:in" data-live="1" data-k="body" placeholder="ひとこと（200文字まで）">' + escapeHtml(s.body || "") + '</textarea>' +
        '<div class="row" style="justify-content:flex-start">' + Object.keys(STORY_BG).map((key) =>
            '<button type="button" class="st-dot' + (key === s.bg ? " on" : "") + '" data-t="story:bg" data-bg="' + key + '" style="background:' + STORY_BG[key] + '" aria-label="' + STORY_BG_NAMES[key] + '"></button>').join("") + '</div>' +
        '<div class="meta"><b>✨ 飾りと機能</b></div>' +
        '<div class="st-tabs">' + STORY_TABS.map(([key, label]) => '<button type="button" class="st-tab' + (s.tab === key ? " on" : "") + (storyTabActive(key) ? " has" : "") + '" data-t="story:tab" data-tab="' + key + '">' + label + '</button>').join("") + '</div>' +
        '<div id="stPanel" class="st-panel"></div>' +
        '<div class="row"><button type="button" class="button-secondary" data-t="story:list">キャンセル</button><button type="button" class="button-secondary" data-t="story:schedule">🕒 予約</button><button type="button" class="button" data-t="story:post">投稿する</button></div>');
    storyPanelRefresh();
    storyTrayRefresh();
}

/** プレビューの上で、スタンプをドラッグして動かす */
function onStoryPointerDown(event){
    const sticker = event.target.closest && event.target.closest(".st-sticker[data-si]");
    if(!sticker) return;
    const stage = sticker.closest(".st-stage"), i = Number(sticker.dataset.si), item = feat.story.meta.st[i];
    if(!stage || !item) return;
    event.preventDefault();
    const rect = stage.getBoundingClientRect();
    const move = (ev) => {
        item.x = storyClamp((ev.clientX - rect.left) / Math.max(1, rect.width) * 100, 2, 98);
        item.y = storyClamp((ev.clientY - rect.top) / Math.max(1, rect.height) * 100, 2, 98);
        sticker.style.left = item.x.toFixed(1) + "%"; sticker.style.top = item.y.toFixed(1) + "%";
    };
    const up = () => { document.removeEventListener("pointermove", move); document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", up); };
    document.addEventListener("pointermove", move); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
}

async function postStory(button, sendAtArg, linkText){
    const st = feat.story;
    if(button) st.sendAt = null;
    if(sendAtArg instanceof Date) st.sendAt = sendAtArg;
    const sendAt = st.sendAt || null;
    const typed = ($("stBody") ? $("stBody").value : (st.body || "")).trim();
    st.body = typed;
    const body = linkText ? (typed ? typed + "\n" : "") + linkText : typed;
    const files = linkText ? [] : st.files.slice();
    let meta = null;
    try{ meta = storyBuildMeta(); }catch(error){ showToast(featError(error)); return; }
    if(!body && !files.length && !(meta && (meta.st || meta.poll || meta.q || meta.cd))){ showToast("ひとこと、または写真・動画を入力してください。"); return; }
    if(Array.from(body).length > 200){ showToast(linkText ? "ひとこととリンクをあわせて200文字以内にしてください。" : "ひとことは200文字以内です。"); return; }
    if(button) button.disabled = true;
    const client = requireClient();
    let up = null, postedId = null;
    const idle = () => { if(button) button.disabled = false; };
    try{
        if(files.length) up = await mediaUploadFiles(files, {maxW:1080, tag:"story", progress:(text) => { if(button) button.textContent = text; }});
        const paths = up ? up.items.map((item) => item.path) : [];
        if(sendAt){
            const scheduled = await client.rpc("schedule_story_media",{p_body:body || null,p_paths:paths,p_bg:st.bg,p_send_at:sendAt.toISOString(),p_meta:meta});
            if(scheduled.error) throw scheduled.error;
            postedId = scheduled.data; st.sendAt = null;
            files.forEach(mediaObjRevoke);
            showToast(storyDate(sendAt.toISOString()) + " にストーリーを予約しました。（「📋 予約中」で確認・取り消しできます）");
            await openStory();
            return;
        }
        const result = await client.rpc("create_story_media",{p_body:body || null,p_paths:paths,p_bg:st.bg,p_meta:meta});
        if(result.error) throw result.error;
        postedId = result.data;
        const created = await client.from("stories").select(STORY_COLUMNS).eq("id",result.data).single();
        if(created.error) throw created.error;
        // 端末にも控える：写真はそのまま、動画は（ドライブのときだけ）リンクを。ドライブに置いていない動画は、端末には入れない
        const items = up ? up.items.map((item) => ({blob:item.kind === "image" ? item.blob : null, path:item.kind !== "image" && drivePathId(item.path) ? item.path : "", video:item.kind === "video", hadVideo:item.kind === "video" && !drivePathId(item.path)})) : [];
        await storyLocalPut(storyRecord(created.data, items));
        await storyAckLocal(created.data.id);
        files.forEach(mediaObjRevoke);
        showToast(files.some((f) => mediaFileKind(f) === "video") ? "ストーリーを投稿しました。" : "ストーリーを投稿し、端末にも保存しました。");
        await openStory();
    }catch(error){
        if(up && !postedId) mediaRemoveFromStorage(up.supa);
        if(mediaHandleUploadError(error, openStoryVideoLinkSheet)){ idle(); if(button) button.textContent = "投稿する"; return; }
        showToast(postedId && !sendAt ? "投稿しましたが端末保存の確認ができませんでした。アーカイブを開いて再保存してください。" : featError(error));
        idle(); if(button) button.textContent = "投稿する";
    }
}

/** 動画が大きすぎるとき：YouTube・ドライブなどに置いた動画の https:// リンクを、ひとことに入れて投稿する */
function openStoryVideoLinkSheet(file, reason){
    const why = reason === "long" ? "5分をこえているため" : reason === "upload" ? "保存場所がいっぱい（またはこの種類を受けつけない）ため" : "大きすぎて（" + formatAttachmentSize(postVideoLimitBytes()) + "をこえている）";
    feat.story.pendingVideo = file;
    openSheet(toolHead("🎬 動画をリンクでストーリーに","「" + escapeHtml(String(file.name || "動画").slice(0,60)) + "」は、" + why + "そのまま投稿できません。") +
        '<div class="meta">YouTube（限定公開）・Googleドライブ・OneDrive などに動画を置いて、その <b>https:// のリンク</b> を貼ってください。リンクを知っている人だけ見られる設定にすると安心です。ひとこととあわせて200文字以内です。' +
        (feat.story.sendAt ? '<br>（予約した日時に、このリンクが投稿されます）' : '') + '</div>' +
        '<label for="svUrl">動画のリンク（https://）</label><input id="svUrl" type="url" inputmode="url" autocomplete="off" placeholder="https://…">' +
        '<div class="row"><button type="button" class="button-secondary" data-t="story:new-keep">もどる</button><button type="button" class="button" data-t="story:vlinkgo">' + (feat.story.sendAt ? "リンクで予約する" : "リンクで投稿する") + '</button></div>');
    setTimeout(() => { const i = document.getElementById("svUrl"); if(i) i.focus(); },50);
}

async function storyVideoLinkGo(){
    const raw = String((document.getElementById("svUrl") || {}).value || "").trim();
    if(!raw){ showToast("動画のリンクを貼ってください。"); return; }
    const url = safeHttpUrl(raw);
    if(!url || !/^https:\/\//i.test(raw)){ showToast("https:// で始まるリンクを入れてください。"); return; }
    const f = feat.story.pendingVideo, name = f ? String(f.name || "").slice(0,30) : "";
    return postStory(null, undefined, "🎬 動画" + (name ? "（" + name + "）" : "") + "\n" + url);
}

async function deleteStory(button){
    const archived = button.dataset.from === "archive";
    if(!confirm(archived ? "このストーリーをアーカイブから完全に削除しますか？（元に戻せません）" : "このストーリーを削除しますか？\n（アーカイブにも残りません）")) return;
    button.disabled = true;
    const client = requireClient();
    try{
        if(button.dataset.localOnly === "true"){
            await storyLocalRemove(button.dataset.id);
            button.closest(".st-card")?.remove();
            feat.story.archiveRows = feat.story.archiveRows.filter((row) => row.id !== button.dataset.id);
            feat.story.archiveTotal = Math.max(0,feat.story.archiveTotal - 1);
            feat.story.archiveFrom = Math.max(0,feat.story.archiveFrom - 1);
            if($("stArcCount")) $("stArcCount").textContent = "全 " + feat.story.archiveTotal + " 件";
            return;
        }
        const row = feat.storyRows.get(button.dataset.id);
        const result = await client.rpc("delete_story", {p_id:button.dataset.id});
        if(result.error) throw result.error;
        mediaRemoveFromStorage([result.data].concat((row && row.media_extra) || []));
        await storyLocalRemove(button.dataset.id).catch(() => {});
        feat.storyRows.delete(button.dataset.id); feat.storyActs.delete(button.dataset.id);
        const card = button.closest(".st-card");
        if(archived && card){ card.remove(); feat.story.archiveRows = feat.story.archiveRows.filter((row) => row.id !== button.dataset.id); feat.story.archiveTotal = Math.max(0, feat.story.archiveTotal - 1); feat.story.archiveFrom = Math.max(0, feat.story.archiveFrom - 1); if($("stArcCount")) $("stArcCount").textContent = "全 " + feat.story.archiveTotal + " 件"; }
        else await loadStories();
    }catch(error){ showToast(featError(error)); button.disabled = false; }
}


// ----- 他の人のストーリーを見る（プロフィール／ユーザーの長押し・右クリックから） -----
// 見られるのは「フォローしている人」の、投稿から24時間以内のストーリーだけ（サーバー側のルールで制限）。
// 1つのストーリーに写真・動画が複数あるときは、1枚ずつ（上の進み具合の線も 1枚ごと）めくって見ます。
feat.userStory = {rows:[], slides:[], i:0, uid:""};

function storySlidesOf(rows){
    const slides = [];
    rows.forEach((row, ri) => { const n = mediaPathsOf(row).length; if(n <= 1) slides.push({ri, si:null}); else for(let si = 0; si < n; si++) slides.push({ri, si}); });
    return slides;
}

async function openUserStories(userId){
    if(!userId) return;
    if(userId === state.user.id) return openStory();
    openSheet(toolHead("📖 ストーリー", "読み込み中...") + '<div id="usView"><div class="empty-list">読み込み中...</div></div>' + toolClose());
    const client = requireClient();
    try{
        const result = await client.from("stories").select(STORY_COLUMNS).eq("user_id", userId)
            .gt("expires_at", new Date().toISOString()).order("created_at", {ascending:true}).limit(20);
        if(result.error) throw result.error;
        const rows = result.data || [];
        if(!feat.known.has(userId)){
            const p = await client.from(TABLES.profiles).select("*").eq("id", userId).maybeSingle();
            if(p.data) feat.known.set(userId, p.data);
        }
        await signStoryImages(rows);
        await loadStoryActs(rows.map((row) => row.id));
        const slides = storySlidesOf(rows);
        let start = 0;
        if(rows.length){ const last = rows.length - 1; start = Math.max(0, slides.findIndex((s) => s.ri === last)); }
        feat.userStory = {rows, slides, i:start, uid:userId};
        paintUserStory();
    }catch(error){ if($("usView")) $("usView").innerHTML = '<div class="empty-list">' + escapeHtml(featError(error)) + '</div>'; }
}

function userStoryStep(d){
    const u = feat.userStory;
    u.i = Math.max(0, Math.min(u.slides.length - 1, u.i + d));
    paintUserStory();
}

function paintUserStory(){
    const box = $("usView"); if(!box) return;
    const u = feat.userStory, name = profileDisplayName(feat.known.get(u.uid));
    if(!u.slides.length){
        box.innerHTML = '<div class="empty-list">' + escapeHtml(name) + ' さんのストーリーはありません。<br><span class="meta">（24時間以内の投稿だけ、フォローしている人の分が見られます）</span></div>';
        return;
    }
    const cur = u.slides[u.i], row = u.rows[cur.ri];
    const bars = u.slides.map((_r, k) => '<span style="flex:1;height:4px;border-radius:2px;background:' + (k <= u.i ? "#fff" : "#fff5") + '"></span>').join("");
    box.innerHTML = '<div style="display:flex;gap:4px;margin-bottom:8px">' + bars + '</div>' +
        '<div class="meta" style="margin-bottom:6px">' + escapeHtml(name) + ' さん ・ ' + (u.i + 1) + ' / ' + u.slides.length + '</div>' +
        storyCard(row, false, cur.si === null ? {} : {slide:cur.si}) +
        '<div class="row"><button type="button" class="button-secondary" data-t="story:prev"' + (u.i === 0 ? " disabled" : "") + '>◀ まえ</button>' +
        '<button type="button" class="button-secondary" data-t="story:next"' + (u.i >= u.slides.length - 1 ? " disabled" : "") + '>つぎ ▶</button></div>';
    storyMarkViewed(row.id);
}
