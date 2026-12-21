"use strict";

feat.posts = []; feat.postProfiles = new Map(); feat.postFiles = []; feat.postLinkFile = null; feat.postEdit = null; feat.postsLoadedAt = 0; feat.postReactions = new Map(); feat.postComments = new Map(); feat.commentProfiles = new Map(); feat.commentOpen = new Set(); feat.postEmojiPicker = new Set(); feat.postSelect = new Set();

// 投稿リアクション：ふだん出す4種類＋「＋」で全種類（虫は入れない）
const POST_REACTIONS_DEFAULT = ["👍","❤️","😂","😢"];
const POST_REACTIONS_ALL = ["👍","👎","👏","🙌","👐","🤲","🙏","✍️","💪","🤝","👋","❤️","🧡","💛","💚","💙","💜","🖤","🤍","🤎","💖","💗","💘","💝","💕","💞","💓","💔","😀","😄","😁","😆","😅","😂","🤣","☺️","😊","😇","🙂","🙃","😉","😌","😍","🥰","😘","😗","😙","😚","😋","😛","😝","😜","🤪","🤔","🤨","😐","😑","😶","🙄","😏","😒","😞","😔","😟","😕","🙁","☹️","😣","😖","😫","😩","🥺","😢","😭","😤","😠","😡","🤬","😳","🥵","🥶","😱","😨","😰","😥","😓","🤗","🤭","🤫","🤥","😴","🤤","😪","🎉","🎊","✨","🎈","🎁","🥳","🔥","💯","😮","😲","😯","😎","👀"];
// ★ サーバー（データベース）が いま うけつける 絵文字だけを ピッカーに 出す（それ以外を 押すと invalid_emoji で 失敗するため）。
//   ・投稿（post_reactions の CHECK）… 6種 ／ チャット（toggle_reaction）… 8種
//   ・sql/reaction_emoji_v1.sql を データベースに 流したら、REACTION_WIDE を true にすると 全種類（POST_REACTIONS_ALL）が 使える
//   ・ずれは node tools/check-reaction-emoji.js で 見つかる
const REACTION_WIDE = true;
const POST_REACTIONS_OK = ["👍","❤️","😂","😮","😢","🎉"];
const MSG_REACTIONS_OK = ["👍","❤️","😂","😮","😢","🙏","🎉","👀"];
const POST_PICK_LIST = REACTION_WIDE ? POST_REACTIONS_ALL : POST_REACTIONS_OK;

async function loadPosts(reset){
    const client = requireClient();
    try{
        let query = client.from("posts").select("id,author_id,body,image_path,media_extra,edited_at,created_at,visibility").order("created_at",{ascending:false}).limit(20);
        if(el.postFilter.value === "following"){
            const mine = await client.from("follows").select("followee_id").eq("follower_id",state.user.id);
            query = query.in("author_id",(mine.data || []).map((row) => row.followee_id).concat(state.user.id));
        }
        if(!reset && feat.posts.length) query = query.lt("created_at",feat.posts[feat.posts.length - 1].created_at);
        const result = await query;
        if(result.error) throw result.error;
        const rows = result.data || [];
        feat.posts = reset ? rows : feat.posts.concat(rows);
        el.postMore.hidden = rows.length < 20;
        const need = [...new Set(rows.map((r) => r.author_id))].filter((id) => !feat.postProfiles.has(id) || reset);
        if(need.length){
            const profiles = await client.from(TABLES.profiles).select("*").in("id",need);
            (profiles.data || []).forEach((p) => feat.postProfiles.set(p.id,p));
        }
        await loadPostSocialState(feat.posts);
        await signMediaPaths(rows.flatMap(mediaPathsOf));
        feat.postsLoadedAt = Date.now();
        renderPosts();
    }catch(error){ el.postFeed.innerHTML = '<div class="empty-list">' + escapeHtml(featError(error)) + '</div>'; }
}

async function loadPostSocialState(posts){
    const ids = [...new Set(posts.map((post) => post.id))];
    if(!ids.length) return;
    const client = requireClient();
    const [reactions,comments] = await Promise.all([
        client.from("post_reactions").select("post_id,user_id,reaction").in("post_id",ids),
        client.from("post_comments").select("id,post_id,author_id,body,created_at").in("post_id",ids).order("created_at",{ascending:false}).limit(300)
    ]);
    if(reactions.error) throw reactions.error;
    if(comments.error) throw comments.error;
    feat.postReactions = new Map(); feat.postComments = new Map();
    for(const row of reactions.data || []){
        if(!feat.postReactions.has(row.post_id)) feat.postReactions.set(row.post_id,{counts:{},mine:""});
        const item = feat.postReactions.get(row.post_id); item.counts[row.reaction] = (item.counts[row.reaction] || 0) + 1;
        (item.users || (item.users = [])).push({user_id:row.user_id,reaction:row.reaction});
        if(row.user_id === state.user.id) item.mine = row.reaction;
    }
    const commentRows = comments.data || [];
    for(const row of commentRows){ if(!feat.postComments.has(row.post_id)) feat.postComments.set(row.post_id,[]); feat.postComments.get(row.post_id).push(row); }
    const idsNeeded = [...new Set(commentRows.map((row) => row.author_id))].filter((id) => !feat.commentProfiles.has(id));
    // 自分の投稿に「いいね」などを押した人の名前（投稿した本人にだけ見せる）
    const ownIds = new Set(posts.filter((post) => post.author_id === state.user.id).map((post) => post.id));
    for(const [postId,item] of feat.postReactions){
        if(!ownIds.has(postId)) continue;
        (item.users || []).forEach((u) => { if(!feat.commentProfiles.has(u.user_id) && !idsNeeded.includes(u.user_id)) idsNeeded.push(u.user_id); });
    }
    if(idsNeeded.length){ const profiles = await client.from(TABLES.profiles).select("id,display_name,avatar_url").in("id",idsNeeded); (profiles.data || []).forEach((profile) => feat.commentProfiles.set(profile.id,profile)); }
}

feat.signed = new Map();

/** 写真・動画の保存先の一覧から、見るためのURLを feat.signed に入れる（ドライブのものは そのまま、Supabase のものは署名つきURL） */
async function signMediaPaths(paths){
    const rest = driveFillSigned([...new Set((paths || []).filter(Boolean))]).filter((p) => !feat.signed.has(p));
    const got = await signedUrlsCached("post-images", rest);
    got.forEach((url, path) => feat.signed.set(path, url));
}

/** 署名つきURLを端末に控えて、同じURLを使い回す。
 *  毎回あたらしいURL（トークンがちがう）にすると、ブラウザの控え（キャッシュ）が効かず、同じ画像を何度も通信してしまう。
 *  7日ぶんのURLを作り、残りが36時間を切るまでは、同じURLを返す。 */
const SGN_TTL = 7 * 24 * 3600, SGN_KEEP = 36 * 3600 * 1000, SGN_MAX = 500;
let sgnMem = null, sgnKey = "";
function sgnStore(){
    const key = "are_sgn_v1_" + ((typeof state !== "undefined" && state.user && state.user.id) || "");
    if(sgnMem && sgnKey === key) return sgnMem;
    sgnKey = key; sgnMem = {};
    try{ sgnMem = JSON.parse(localStorage.getItem(key) || "{}") || {}; }catch(_e){ sgnMem = {}; }
    return sgnMem;
}
function sgnSave(){
    try{
        const m = sgnMem, keys = Object.keys(m);
        if(keys.length > SGN_MAX) keys.sort((a, b) => m[a].e - m[b].e).slice(0, keys.length - SGN_MAX).forEach((k) => { delete m[k]; });
        localStorage.setItem(sgnKey, JSON.stringify(m));
    }catch(_e){ /* 容量がいっぱいなら、控えなしで動く */ }
}
async function signedUrlsCached(bucket, paths){
    const out = new Map(), store = sgnStore(), now = Date.now(), need = [];
    [...new Set((paths || []).filter(Boolean))].forEach((path) => {
        const hit = store[bucket + "|" + path];
        if(hit && hit.u && hit.e > now + SGN_KEEP) out.set(path, hit.u); else need.push(path);
    });
    for(let index = 0; index < need.length; index += 100){
        const signed = await requireClient().storage.from(bucket).createSignedUrls(need.slice(index, index + 100), SGN_TTL);
        (signed.data || []).forEach((s) => {
            if(!s || !s.signedUrl || !s.path) return;
            out.set(s.path, s.signedUrl);
            store[bucket + "|" + s.path] = {u:s.signedUrl, e:now + SGN_TTL * 1000 - 60000};
        });
    }
    if(need.length) sgnSave();
    return out;
}

function postBulkBarHtml(){
    if(!feat.isAdmin || !feat.postSelect.size) return "";
    return '<div class="post-bulkbar" id="postBulkBar"><span class="meta">' + feat.postSelect.size + '件を選択中</span>' +
        '<button type="button" class="button-secondary" data-postbulk-clear="1">選択を解除</button>' +
        '<button type="button" class="button" data-postbulk-admin="1">選択した投稿を管理者として削除</button></div>';
}
function renderPosts(){
    if(!feat.posts.length){ el.postFeed.innerHTML = '<div class="empty-list">まだ投稿がありません。最初の投稿をしてみましょう。</div>'; return; }
    el.postFeed.innerHTML = postBulkBarHtml() + feat.posts.map((post) => {
        const author = feat.postProfiles.get(post.author_id) || {};
        const own = post.author_id === state.user.id;
        const mediaPaths = mediaPathsOf(post);
        const mediaHtml = mediaCarouselHtml(mediaPaths.map((path) => mediaSlideHtml(path,feat.signed.get(path) || "")));
        const social = feat.postReactions.get(post.id) || {counts:{},mine:""};
        const comments = feat.postComments.get(post.id) || [];
        const visibleComments = comments.slice(0,3);
        const visibility = {public:"🌐 全体公開",followers:"👥 フォロワーのみ",private:"🔒 自分のみ"}[post.visibility] || "🌐 全体公開";
        // 既定は4種類。すでに誰かが押した絵文字（既定の4種類以外）は、カウントが消えないよう引き続き表示する
        const extraEmojis = Object.keys(social.counts).filter((e) => !POST_REACTIONS_DEFAULT.includes(e) && social.counts[e] > 0);
        const quickEmojis = POST_REACTIONS_DEFAULT.concat(extraEmojis);
        const rxChip = (emoji) => '<button type="button" class="post-reaction' + (social.mine === emoji ? ' on' : '') + '" data-reaction="' + emoji + '" data-post="' + escapeHtml(post.id) + '" aria-pressed="' + (social.mine === emoji) + '">' + emoji + '<span>' + (social.counts[emoji] || 0) + '</span></button>';
        const pickerOpen = feat.postEmojiPicker.has(post.id);
        return '<article class="post"><div class="post-head">' + miniAvatar(author) +
            '<div><button class="post-name" type="button" data-author="' + escapeHtml(post.author_id) + '">' + escapeHtml(profileDisplayName(author)) + '</button><div class="post-time">' + escapeHtml(formatDateTime(post.created_at)) + (post.edited_at ? '<span class="post-edited"> ・編集済み</span>' : '') + (own ? '<span class="post-vis"> ・' + visibility + '</span>' : '') + '</div></div></div>' +
            (post.body ? '<div class="post-body">' + linkifyPostBody(post.body) + '</div>' : '') +
            mediaHtml +
            '<div class="post-reactions">' + quickEmojis.map(rxChip).join("") +
            '<button type="button" class="post-reaction post-emoji-more' + (pickerOpen ? ' on' : '') + '" data-emoji-toggle="' + escapeHtml(post.id) + '" aria-expanded="' + pickerOpen + '" aria-label="ほかの絵文字">＋</button>' +
            '<button type="button" class="post-comment-toggle" data-comment-toggle="' + escapeHtml(post.id) + '">💬 ' + comments.length + '</button></div>' +
            (pickerOpen ? '<div class="post-emoji-picker">' + POST_PICK_LIST.map((emoji) => '<button type="button" class="post-emoji-pick' + (social.mine === emoji ? ' on' : '') + '" data-reaction="' + emoji + '" data-post="' + escapeHtml(post.id) + '">' + emoji + '</button>').join("") + '</div>' : "") +
            (feat.commentOpen.has(post.id) ? '<div class="post-comments">' + visibleComments.map((comment) => '<div class="post-comment">' + miniAvatar(feat.commentProfiles.get(comment.author_id)) + '<div><button class="post-name" type="button" data-comment-author="' + escapeHtml(comment.author_id) + '">' + escapeHtml(profileDisplayName(feat.commentProfiles.get(comment.author_id))) + '</button> <span class="post-time">' + escapeHtml(formatDateTime(comment.created_at)) + '</span><div>' + escapeHtml(comment.body) + '</div></div>' + (comment.author_id === state.user.id ? '<button type="button" class="post-comment-delete" data-comment-delete="' + escapeHtml(comment.id) + '" aria-label="コメントを削除">×</button>' : '') + '</div>').join("") + (comments.length > 3 ? '<div class="meta">新しいコメント3件を表示しています</div>' : '') + '<div class="post-comment-compose"><textarea rows="2" maxlength="500" data-comment-input="' + escapeHtml(post.id) + '" placeholder="コメントを入力（500文字まで）"></textarea><button type="button" class="button-secondary" data-comment-post="' + escapeHtml(post.id) + '">送信</button></div></div>' : '') +
            '<div class="post-actions">' + (post.visibility !== "private" ? '<button type="button" data-postshare="' + escapeHtml(post.id) + '">🔗 共有</button>' : '') + (own ? '<button type="button" data-postedit="' + escapeHtml(post.id) + '">✏ 編集</button><button type="button" data-postdel="' + escapeHtml(post.id) + '">削除</button>' + (Object.values(social.counts).reduce((a,b) => a + b,0) > 0 ? '<button type="button" data-postlikes="' + escapeHtml(post.id) + '">👍 いいね（' + Object.values(social.counts).reduce((a,b) => a + b,0) + '）</button>' : '') : '<button type="button" data-postreport="' + escapeHtml(post.id) + '">🚩 通報</button>' + (feat.isAdmin ? '<label class="post-select"><input type="checkbox" data-post-select="' + escapeHtml(post.id) + '"' + (feat.postSelect.has(post.id) ? " checked" : "") + '> 選択</label><button type="button" data-postadmin="' + escapeHtml(post.id) + '">管理者として削除</button>' : '')) + '</div></article>';
    }).join("");
}

function isPostPdfPath(path){ return /\.pdf$/i.test(String(path || "")); }
function isPostPdfFile(file){ return !!file && (file.type === "application/pdf" || /\.pdf$/i.test(String(file.name || ""))); }
function postPdfName(path){
    const base = String(path || "").split("/").pop().replace(/\.pdf$/i,"");
    const m = base.match(/^[0-9a-f-]{36}-(.+)$/i);
    return (m ? m[1] : "PDF") + ".pdf";
}
function postPdfSafeName(file){
    return String(file.name || "").replace(/\.pdf$/i,"").normalize("NFKD").replace(/[^A-Za-z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,30) || "file";
}
function isPostVideoPath(path){ return /\.(mp4|m4v|mov|webm)$/i.test(String(path || "")); }

/** 投稿の文章の中の https:// を、押せるリンクにする（先に全体をエスケープしてから変換するので、HTMLは入りこめない） */
function linkifyPostBody(text){
    return escapeHtml(text).replace(/https:\/\/[^\s<>"']+/g,(raw) => {
        const trail = (raw.match(/[.,;:!?)\]、。）」]+$/) || [""])[0];
        const url = raw.slice(0,raw.length - trail.length);
        const safe = safeHttpUrl(url.replace(/&amp;/g,"&"));
        return safe ? '<a href="' + escapeHtml(safe) + '" target="_blank" rel="noopener noreferrer">' + url + '</a>' + trail : raw;
    });
}

// 投稿の動画：50MB・5分までは そのまま投稿。大きすぎる／長すぎる／保存場所が容量でことわった動画は、リンクにして投稿する。
const POST_VIDEO_LIMIT_KEY = "are_post_video_limit";
function postVideoLimitBytes(){
    let learned = 0;
    try{ learned = Number(localStorage.getItem(POST_VIDEO_LIMIT_KEY)) || 0; }catch(_e){}
    return learned > 0 ? Math.min(MAX_VIDEO_BYTES,learned) : MAX_VIDEO_BYTES;
}
function rememberPostVideoRejected(bytes){
    try{ const cur = Number(localStorage.getItem(POST_VIDEO_LIMIT_KEY)) || Infinity; localStorage.setItem(POST_VIDEO_LIMIT_KEY,String(Math.min(cur,Math.max(1,bytes - 1)))); }catch(_e){}
}

/** 投稿の入力欄：選んだ写真・動画の一覧（サムネイル・外す・並べかえ）を描きなおす */
function postTrayItems(){
    return feat.postFiles.map((file) => ({kind: mediaFileKind(file), url: mediaFileKind(file) === "image" ? mediaObjUrl(file) : "", name: String(file.name || "").slice(0,40)}));
}
function refreshPostAttachName(){
    const tray = $("postPreview");
    if(tray){
        tray.hidden = !feat.postFiles.length;
        tray.innerHTML = feat.postFiles.length ? mediaTrayHtml(postTrayItems(), (op, i) => 'data-pf="' + op + '" data-i="' + i + '"') : "";
    }
    const total = feat.postFiles.reduce((sum, f) => sum + (f.size || 0), 0);
    el.postImageName.textContent = feat.postFiles.length ? feat.postFiles.length + "個（" + formatAttachmentSize(total) + "）" : "";
}

/** 「📎 ファイル」で選んだものを、一覧に足す（写真・動画・PDF、あわせて20個まで） */
function postAddFiles(files){
    const result = mediaAcceptFiles(files, feat.postFiles.length, true);
    result.add.forEach((file) => feat.postFiles.push(file));
    mediaNoticeAfterAdd(result, true);
    refreshPostAttachName();
}

function onPostTrayClick(event){
    const button = event.target.closest("[data-pf]");
    if(!button) return;
    const i = Number(button.dataset.i), op = button.dataset.pf;
    if(op === "rm"){ const gone = feat.postFiles.splice(i, 1)[0]; if(gone) mediaObjRevoke(gone); }
    else if(op === "left") mediaMove(feat.postFiles, i, -1);
    else if(op === "right") mediaMove(feat.postFiles, i, 1);
    refreshPostAttachName();
}

// 保存場所（post-images）が動画の種類を受けつけない設定のとき：1時間のあいだは、アップロードを試さずに すぐリンク投稿にする
const POST_VIDEO_MIME_KEY = "are_post_video_mime_block";
function postVideoMimeBlocked(kind){ try{ return Date.now() - (Number(localStorage.getItem(POST_VIDEO_MIME_KEY + (kind === "pdf" ? "_pdf" : ""))) || 0) < 3600000; }catch(_e){ return false; } }
function postVideoErrorIsMime(error){ return /mime type|not supported|invalid_mime|unsupported/i.test(String((error && (error.message || error.error)) || error || "")); }

function clearPostAttachments(){
    feat.postFiles.forEach(mediaObjRevoke);
    el.postBody.value = ""; el.postImage.value = ""; el.postVideo.value = ""; feat.postFiles = []; el.postImageName.textContent = "";
    refreshPostAttachName();
}

async function submitPost(extra, sendAtArg, pastAtArg){
    const linkText = typeof extra === "string" ? extra : "";
    // 過去の日付で投稿（管理者だけ。サーバー側でも管理者かどうかを確かめる）
    const pastAt = pastAtArg instanceof Date ? pastAtArg : (linkText ? feat.postPastAt || null : null);
    feat.postPastAt = pastAt;
    // 予約投稿：日時は「🕒 予約」から渡される。大きい動画をリンクにする途中の画面をはさんでも、日時を覚えておく。
    let sendAt = sendAtArg instanceof Date ? sendAtArg : (linkText ? feat.postSendAt || null : null);
    feat.postSendAt = sendAt;
    let body = el.postBody.value;
    if(linkText) body = (body.trim() ? body.replace(/\s+$/,"") + "\n" : "") + linkText;
    const files = linkText ? [] : feat.postFiles.slice();
    if(!body.trim() && !files.length){ showToast("投稿の内容か写真・動画を入力してください。"); return; }
    if(Array.from(body).length > 500){ showToast(linkText ? "文章とリンクをあわせて500文字以内にしてください。" : "投稿は500文字以内で入力してください。"); return; }
    el.postSubmit.disabled = true;
    const client = requireClient();
    let up = null, created = false;
    try{
        if(files.length) up = await mediaUploadFiles(files, {maxW:1280, tag:"post", progress:(text) => { el.postImageName.textContent = text; }});
        const paths = up ? up.items.map((item) => item.path) : [];
        const visibility = document.getElementById("postVisibility")?.value || "public";
        const result = pastAt
            ? await client.rpc("admin_create_post_at",{p_body:body,p_paths:paths,p_visibility:visibility,p_created_at:pastAt.toISOString()})
            : sendAt
            ? await client.rpc("schedule_post_media",{p_body:body,p_paths:paths,p_visibility:visibility,p_send_at:sendAt.toISOString()})
            : await client.rpc("create_post_media",{p_body:body,p_paths:paths,p_visibility:visibility});
        if(result.error){
            // 保存場所は受けとったのに、投稿の登録でことわられた動画（1つだけのとき）は、リンクで投稿するよう案内する
            if(files.length === 1 && mediaFileKind(files[0]) !== "image" && up){ mediaRemoveFromStorage(up.supa); up = null; openPostVideoLinkSheet(files[0],"upload"); return; }
            throw result.error;
        }
        created = true;
        clearPostAttachments();
        feat.postSendAt = null;
        feat.postPastAt = null;
        if(sendAt){ showToast(formatDateTime(sendAt.toISOString()) + " に投稿を予約しました。（「📋 予約中」で確認・取り消しできます）"); if(typeof schedUpdatePostBadge === "function") schedUpdatePostBadge(); return; }
        showToast(pastAt ? formatDateTime(pastAt.toISOString()) + " の日付で投稿しました。" : "投稿しました。");
        await loadPosts(true);
    }catch(error){
        if(up && !created) mediaRemoveFromStorage(up.supa);
        if(!mediaHandleUploadError(error, openPostVideoLinkSheet)) showToast(featError(error));
    }finally{ el.postSubmit.disabled = false; refreshPostAttachName(); }
}

/** 動画が大きすぎるとき：YouTube・ドライブなどに置いた動画の https:// リンクを、投稿の文章に入れて投稿する */
function openPostVideoLinkSheet(file,reason){
    feat.postLinkFile = file;
    const why = reason === "long" ? "5分をこえているため" : reason === "upload" ? "保存場所がいっぱい（またはこの種類を受けつけない）ため" : "大きすぎて（" + formatAttachmentSize(postVideoLimitBytes()) + "をこえるため）";
    const pdf = isPostPdfFile(file);
    openSheet(toolHead(pdf ? "📄 PDFをリンクで投稿" : "🎬 動画をリンクで投稿","「" + escapeHtml(String(file.name || (pdf ? "PDF" : "動画")).slice(0,60)) + "」は、" + why + "そのまま投稿できません。") +
        '<div class="meta">' + (pdf ? "Googleドライブ・OneDrive などにPDFを置いて" : "YouTube（限定公開）・Googleドライブ・OneDrive などに動画を置いて") + ', その <b>https:// のリンク</b> を貼ってください。投稿の文章のあとに、押して開けるリンクとして入ります。</div>' +
        '<label for="pvUrl">動画のリンク（https://）</label><input id="pvUrl" type="url" inputmode="url" autocomplete="off" placeholder="https://…">' +
        '<div class="row"><button type="button" class="button-secondary" data-pm="close">やめる</button><button type="button" class="button" data-t="pvlink:send">リンクで投稿する</button></div>');
    setTimeout(() => { const i = document.getElementById("pvUrl"); if(i) i.focus(); },50);
}

async function onPostVideoLinkAction(action){
    if(action !== "send") return;
    const raw = String((document.getElementById("pvUrl") || {}).value || "").trim();
    if(!raw){ showToast("動画のリンクを貼ってください。"); return; }
    const url = safeHttpUrl(raw);
    if(!url || !/^https:\/\//i.test(raw)){ showToast("https:// で始まるリンクを入れてください。"); return; }
    const file = feat.postLinkFile, name = file ? String(file.name || "").slice(0,40) : "";
    closeSheet();
    await submitPost((isPostPdfFile(file) ? "📄 PDF" : "🎬 動画") + (name ? "（" + name + "）" : "") + "\n" + url);
}

async function onFeedClick(event){
    const author = event.target.closest("[data-author]");
    if(author){ openProfileView(feat.postProfiles.get(author.dataset.author)); return; }
    const commentAuthor = event.target.closest("[data-comment-author]");
    if(commentAuthor){ const profile = feat.commentProfiles.get(commentAuthor.dataset.commentAuthor) || await requireClient().from(TABLES.profiles).select("*").eq("id",commentAuthor.dataset.commentAuthor).maybeSingle().then((result) => result.data); if(profile) openProfileView(profile); return; }
    const reaction = event.target.closest("[data-reaction]");
    if(reaction){
        const postId = reaction.dataset.post, emoji = reaction.dataset.reaction, current = feat.postReactions.get(postId)?.mine;
        reaction.disabled = true;
        try{
            const client = requireClient();
            const result = current === emoji ? await client.from("post_reactions").delete().eq("post_id",postId).eq("user_id",state.user.id) : await client.from("post_reactions").upsert({post_id:postId,user_id:state.user.id,reaction:emoji},{onConflict:"post_id,user_id"});
            if(result.error) throw result.error;
            feat.postEmojiPicker.delete(postId);
            await loadPostSocialState(feat.posts); renderPosts();
        }catch(error){ showToast(featError(error)); reaction.disabled = false; }
        return;
    }
    const emojiToggle = event.target.closest("[data-emoji-toggle]");
    if(emojiToggle){ const id = emojiToggle.dataset.emojiToggle; feat.postEmojiPicker.has(id) ? feat.postEmojiPicker.delete(id) : feat.postEmojiPicker.add(id); renderPosts(); return; }
    const commentToggle = event.target.closest("[data-comment-toggle]");
    if(commentToggle){ const id = commentToggle.dataset.commentToggle; feat.commentOpen.has(id) ? feat.commentOpen.delete(id) : feat.commentOpen.add(id); renderPosts(); return; }
    const commentSubmit = event.target.closest("[data-comment-post]");
    if(commentSubmit){
        const postId = commentSubmit.dataset.commentPost, input = el.postFeed.querySelector('[data-comment-input="' + postId + '"]'), body = (input?.value || "").trim();
        if(!body){ showToast("コメントを入力してください。"); return; }
        if(Array.from(body).length > 500){ showToast("コメントは500文字以内で入力してください。"); return; }
        commentSubmit.disabled = true;
        try{ const result = await requireClient().from("post_comments").insert({post_id:postId,author_id:state.user.id,body}); if(result.error) throw result.error; await loadPostSocialState(feat.posts); feat.commentOpen.add(postId); renderPosts(); }
        catch(error){ showToast(featError(error)); commentSubmit.disabled = false; }
        return;
    }
    const commentDelete = event.target.closest("[data-comment-delete]");
    if(commentDelete){
        try{ const result = await requireClient().from("post_comments").delete().eq("id",commentDelete.dataset.commentDelete); if(result.error) throw result.error; await loadPostSocialState(feat.posts); renderPosts(); }
        catch(error){ showToast(featError(error)); }
        return;
    }
    const select = event.target.closest("[data-post-select]");
    if(select){
        const id = select.dataset.postSelect;
        if(select.checked) feat.postSelect.add(id); else feat.postSelect.delete(id);
        renderPosts();
        return;
    }
    const bulkClear = event.target.closest("[data-postbulk-clear]");
    if(bulkClear){ feat.postSelect.clear(); renderPosts(); return; }
    const bulkAdmin = event.target.closest("[data-postbulk-admin]");
    if(bulkAdmin){
        const ids = Array.from(feat.postSelect);
        if(!ids.length) return;
        const reason = window.prompt("選択した" + ids.length + "件の投稿を管理者として削除します。理由を入力してください（記録されます）。","");
        if(reason === null) return;
        bulkAdmin.disabled = true;
        let ok = 0, fail = 0;
        for(const id of ids){
            try{
                const result = await requireClient().rpc("admin_delete_post",{p_post_id:id,p_reason:reason});
                if(result.error) throw result.error;
                ok++;
            }catch(error){ fail++; }
        }
        feat.postSelect.clear();
        await loadPosts(true);
        showToast(fail ? (ok + "件削除しました（" + fail + "件は失敗）") : (ok + "件削除しました"));
        return;
    }
    const rep = event.target.closest("[data-postreport]");
    if(rep){
        const rp0 = feat.posts.find((x) => x.id === rep.dataset.postreport);
        if(rp0 && typeof openReport === "function") openReport({target:rp0.author_id, ctx:{label:"投稿", quote:rp0.body || "（写真・動画の投稿）", id:rp0.id}});
        return;
    }
    const likes = event.target.closest("[data-postlikes]");
    if(likes){ openPostLikes(likes.dataset.postlikes); return; }
    const edit = event.target.closest("[data-postedit]");
    if(edit){ openPostEdit(edit.dataset.postedit); return; }
    const del = event.target.closest("[data-postdel]");
    const adm = event.target.closest("[data-postadmin]");
    try{
        if(del){
            if(!window.confirm("この投稿を削除しますか？")) return;
            const row = feat.posts.find((p) => p.id === del.dataset.postdel);
            const result = await requireClient().rpc("delete_my_post",{p_post_id:del.dataset.postdel});
            if(result.error) throw result.error;
            mediaRemoveFromStorage([result.data].concat((row && row.media_extra) || []));
            await loadPosts(true);
        }else if(adm){
            const reason = window.prompt("管理者として投稿を削除します。理由を入力してください（記録されます）。","");
            if(reason === null) return;
            const result = await requireClient().rpc("admin_delete_post",{p_post_id:adm.dataset.postadmin,p_reason:reason});
            if(result.error) throw result.error;
            feat.postSelect.delete(adm.dataset.postadmin);
            await loadPosts(true);
        }
    }catch(error){ showToast(featError(error)); }
}


// ===== 投稿の編集（文章・公開範囲・写真や動画の追加／削除／並べかえ） =====
function postEditItems(){
    return feat.postEdit.items.map((item) => {
        const kind = item.file ? mediaFileKind(item.file) : (mediaKindOfPath(item.path) === "image" ? "image" : mediaKindOfPath(item.path) === "pdf" ? "pdf" : "video");
        return {kind, url: item.file ? (kind === "image" ? mediaObjUrl(item.file) : "") : (kind === "image" ? (feat.signed.get(item.path) || "") : ""), name: item.file ? String(item.file.name || "").slice(0,40) : (kind === "pdf" ? postPdfName(item.path) : ""), isNew: !!item.file};
    });
}

function openPostEdit(id){
    const post = feat.posts.find((p) => p.id === id);
    if(!post || post.author_id !== state.user.id){ showToast("この投稿は編集できません。一覧を更新してください。"); return; }
    const paths = mediaPathsOf(post);
    feat.postEdit = {id, body:post.body || "", vis:post.visibility || "public", items:paths.map((path) => ({path, file:null})), origPaths:paths.slice()};
    const e = feat.postEdit;
    openSheet(toolHead("✏ 投稿を編集", "文章・公開範囲・写真や動画（追加・削除・並べかえ）を直せます。") +
        '<label for="peBody">文章（500文字まで）</label><textarea id="peBody" rows="4" maxlength="500">' + escapeHtml(e.body) + '</textarea>' +
        '<label for="peVis">公開範囲</label><select id="peVis">' + [["public","全体公開"],["followers","フォロワーのみ"],["private","自分のみ"]].map(([v,t]) => '<option value="' + v + '"' + (e.vis === v ? " selected" : "") + '>' + t + '</option>').join("") + '</select>' +
        '<div class="meta">写真・動画 <span id="peCount"></span></div>' +
        '<div id="peTray" class="mt-tray"></div>' +
        '<div class="row" style="justify-content:flex-start"><button type="button" class="tool-button" data-t="pedit:add">＋ 写真・動画を追加</button></div>' +
        '<div class="row"><button type="button" class="button-secondary" data-pm="close">やめる</button><button type="button" class="button" data-t="pedit:save">保存する</button></div>');
    postEditRefreshTray();
}

function postEditGather(){
    const e = feat.postEdit; if(!e) return;
    const body = $("peBody"), vis = $("peVis");
    if(body) e.body = body.value;
    if(vis) e.vis = vis.value;
}

function postEditRefreshTray(){
    const e = feat.postEdit, tray = $("peTray"); if(!e || !tray) return;
    tray.innerHTML = e.items.length ? mediaTrayHtml(postEditItems(), (op, i) => 'data-t="pedit:tray" data-op="' + op + '" data-i="' + i + '"') : '<div class="meta">写真・動画はありません。</div>';
    const count = $("peCount"); if(count) count.textContent = "（" + e.items.length + "/" + MEDIA_MAX + "）";
}

function onPostEditAction(action, node){
    const e = feat.postEdit;
    if(!e) return;
    if(action === "tray"){
        const i = Number(node.dataset.i), op = node.dataset.op;
        if(op === "rm"){ const gone = e.items.splice(i, 1)[0]; if(gone && gone.file) mediaObjRevoke(gone.file); }
        else if(op === "left") mediaMove(e.items, i, -1);
        else if(op === "right") mediaMove(e.items, i, 1);
        postEditRefreshTray(); return;
    }
    if(action === "add"){
        const input = document.createElement("input");
        input.type = "file"; input.multiple = true; input.accept = "image/*,video/*,application/pdf,.pdf"; input.style.display = "none";
        input.addEventListener("change", () => {
            const files = Array.from(input.files || []); input.remove();
            const result = mediaAcceptFiles(files, e.items.length, true);
            result.add.forEach((file) => e.items.push({path:"", file}));
            mediaNoticeAfterAdd(result, true);
            postEditRefreshTray();
        });
        document.body.appendChild(input); input.click(); return;
    }
    if(action === "save") return savePostEdit(node);
}

async function savePostEdit(button){
    const e = feat.postEdit; if(!e) return;
    postEditGather();
    if(Array.from(e.body).length > 500){ showToast("投稿は500文字以内で入力してください。"); return; }
    if(!e.body.trim() && !e.items.length){ showToast("文章か写真・動画のどちらかは必要です。"); return; }
    button.disabled = true;
    const label = button.textContent, client = requireClient();
    let up = null, saved = false;
    try{
        const fresh = e.items.filter((item) => item.file);
        if(fresh.length) up = await mediaUploadFiles(fresh.map((item) => item.file), {maxW:1280, tag:"post", progress:(text) => { button.textContent = text; }});
        let k = 0;
        const paths = e.items.map((item) => item.file ? up.items[k++].path : item.path);
        const changed = JSON.stringify(paths) !== JSON.stringify(e.origPaths);
        const result = await client.rpc("edit_my_post",{p_post_id:e.id,p_body:e.body,p_visibility:e.vis,p_paths:changed ? paths : null});
        if(result.error) throw result.error;
        saved = true;
        mediaRemoveFromStorage(result.data || []);
        e.items.forEach((item) => { if(item.file) mediaObjRevoke(item.file); });
        feat.postEdit = null;
        closeSheet();
        showToast("投稿を直しました。");
        await loadPosts(true);
    }catch(error){
        if(up && !saved) mediaRemoveFromStorage(up.supa);
        if(!mediaHandleUploadError(error)) showToast(featError(error));
        button.disabled = false; button.textContent = label;
    }
}


/** 自分の投稿に「いいね」などを押した人の一覧（投稿した本人だけ。ほかの人には、ボタンも出ません） */
function openPostLikes(postId){
    const post = (feat.posts || []).find((x) => x.id === postId);
    if(!post || post.author_id !== state.user.id){ showToast("この一覧は、投稿した本人だけが見られます。"); return; }
    const users = (feat.postReactions.get(postId) || {}).users || [];
    const rows = users.map((u) => {
        const prof = feat.commentProfiles.get(u.user_id);
        const name = u.user_id === state.user.id ? "あなた" : (prof ? profileDisplayName(prof) : "（名前がわかりません）");
        return '<div class="row" style="justify-content:flex-start;gap:10px;align-items:center">' + (prof ? miniAvatar(prof) : "") + '<span style="font-size:20px">' + escapeHtml(u.reaction) + '</span><span>' + escapeHtml(name) + '</span></div>';
    }).join("");
    openSheet(toolHead("👍 いいねした人", "この一覧は、投稿した本人（あなた）にだけ見えます。") + (rows || '<div class="empty-list">まだ、いません。</div>') + toolClose());
}
