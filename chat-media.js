"use strict";
// ===== 投稿・ストーリー共通：1つの投稿（ストーリー）に、写真・動画を最大20個 =====
// ・選んだファイルの一覧（サムネイル・外す・並べかえ）／ドライブ優先のアップロード／めくって見られるギャラリー を共通にしています。
// ・保存のしかた：1つ目は image_path、2つ目以降は media_extra（配列）に入ります（古い版でも1つ目は見られます）。

const MEDIA_MAX = 20;

/** 投稿・ストーリーの行から、写真・動画の保存先を ならび順で取り出す */
function mediaPathsOf(row){
    return [row && row.image_path].concat((row && row.media_extra) || []).filter(Boolean);
}

function mediaKindOfPath(path){
    if(isPostPdfPath(path)) return "pdf";
    if(isPostVideoPath(path)) return drivePathId(path) ? "drivevideo" : "video";
    return "image";
}

/** ファイルの種類："image" | "video" | "pdf" | ""（対応していない） */
function mediaFileKind(file){
    if(!file) return "";
    const type = String(file.type || ""), name = String(file.name || "");
    if(type.startsWith("image/")) return "image";
    if(type.startsWith("video/")) return "video";
    if(isPostPdfFile(file)) return "pdf";
    if(!type){
        if(/\.(jpe?g|png|gif|webp|heic|heif|bmp|avif)$/i.test(name)) return "image";
        if(/\.(mp4|m4v|mov|webm|3gp)$/i.test(name)) return "video";
    }
    return "";
}

/** 選んだファイルのうち、使えるものだけを 上限（20個）まで足す。{add, skipped, over} を返す */
function mediaAcceptFiles(files, currentCount, allowPdf){
    const add = []; let skipped = 0, over = 0;
    for(const file of files || []){
        const kind = mediaFileKind(file);
        if(!kind || (kind === "pdf" && !allowPdf)){ skipped++; continue; }
        if(currentCount + add.length >= MEDIA_MAX){ over++; continue; }
        add.push(file);
    }
    return {add, skipped, over};
}

function mediaNoticeAfterAdd(result, allowPdf){
    if(result.over) showToast("写真・動画は1つにつき" + MEDIA_MAX + "個までです。（" + result.over + "個は追加しませんでした）");
    else if(result.skipped) showToast(allowPdf ? "写真・動画・PDFのファイルを選択してください。" : "写真・動画のファイルを選択してください。");
}

// ---- 選んだファイルのサムネイル（端末内だけで表示。アップロード前のもの） ----
const mediaObjUrls = new Map();
function mediaObjUrl(file){
    if(!mediaObjUrls.has(file)) mediaObjUrls.set(file, URL.createObjectURL(file));
    return mediaObjUrls.get(file);
}
function mediaObjRevoke(file){
    const url = mediaObjUrls.get(file);
    if(url){ try{ URL.revokeObjectURL(url); }catch(_e){} mediaObjUrls.delete(file); }
}

function mediaMove(list, index, dir){
    const to = index + dir;
    if(index < 0 || to < 0 || to >= list.length) return false;
    const item = list[index]; list[index] = list[to]; list[to] = item;
    return true;
}

/** ファイルの一覧（サムネイル＋ ◀ ▶ ×）。items: [{kind, url, name, isNew}]、attr(op, i): ボタンに付ける属性の文字列 */
function mediaTrayHtml(items, attr){
    return items.map((item, i) =>
        '<div class="mt-item" data-kind="' + escapeHtml(item.kind) + '">' +
        (item.kind === "image" && item.url ? '<img src="' + escapeHtml(item.url) + '" alt="">' : '<span class="mt-ico">' + (item.kind === "pdf" ? "📄" : "🎬") + '</span>') +
        '<span class="mt-no">' + (i + 1) + '</span>' +
        (item.isNew ? '<span class="mt-new">NEW</span>' : '') +
        '<span class="mt-name">' + escapeHtml(item.name || "") + '</span>' +
        '<span class="mt-ops"><button type="button" ' + attr("left", i) + ' aria-label="前へ"' + (i === 0 ? " disabled" : "") + '>◀</button>' +
        '<button type="button" ' + attr("right", i) + ' aria-label="後ろへ"' + (i === items.length - 1 ? " disabled" : "") + '>▶</button>' +
        '<button type="button" ' + attr("rm", i) + ' aria-label="外す">×</button></span></div>').join("");
}

// ---- 見る側：1つなら そのまま、2つ以上ならめくれるギャラリー ----
function mediaSlideHtml(path, url, o){
    o = o || {};
    const u = safeHttpUrl(url || "");
    if(!u) return '<div class="mg-missing">（読み込めません）</div>';
    const kind = mediaKindOfPath(path);
    if(kind === "pdf") return '<a class="post-pdf" href="' + escapeHtml(u) + '" target="_blank" rel="noopener noreferrer">📄 <b>' + escapeHtml(postPdfName(path)) + '</b><span>PDFを開く</span></a>';
    if(kind === "drivevideo") return '<a class="post-pdf" href="' + escapeHtml(u) + '" target="_blank" rel="noopener noreferrer">🎬 <b>動画</b><span>ドライブで開く</span></a>';
    if(kind === "video") return '<video class="post-video" controls playsinline preload="metadata" src="' + escapeHtml(u) + '"></video>';
    return '<a href="' + escapeHtml(u) + '" target="_blank" rel="noopener noreferrer"><img class="post-img" src="' + escapeHtml(u) + '" alt="' + escapeHtml(o.alt || "投稿画像") + '" loading="lazy"></a>';
}

/** slides: すでにHTMLになったスライドの配列。1つ以下なら そのまま返す */
function mediaCarouselHtml(slides){
    if(!slides || slides.length <= 1) return (slides && slides[0]) || "";
    const dots = slides.map((_s, i) => '<i' + (i === 0 ? ' class="on"' : '') + '></i>').join("");
    return '<div class="mg at-start" data-i="0"><div class="mg-track" tabindex="0" role="group" aria-label="写真・動画">' +
        slides.map((html) => '<div class="mg-slide">' + html + '</div>').join("") + '</div>' +
        '<span class="mg-count">1/' + slides.length + '</span>' +
        '<button type="button" class="mg-nav prev" data-mg-nav="-1" aria-label="前へ">‹</button>' +
        '<button type="button" class="mg-nav next" data-mg-nav="1" aria-label="次へ">›</button>' +
        '<div class="mg-dots">' + dots + '</div></div>';
}

(function(){
    function sync(track){
        const box = track.closest(".mg"); if(!box) return;
        const n = track.children.length, w = track.clientWidth || 1;
        const i = Math.max(0, Math.min(n - 1, Math.round(track.scrollLeft / w)));
        const count = box.querySelector(".mg-count"); if(count) count.textContent = (i + 1) + "/" + n;
        const dots = box.querySelectorAll(".mg-dots i"); for(let k = 0; k < dots.length; k++) dots[k].classList.toggle("on", k === i);
        box.dataset.i = String(i);
        box.classList.toggle("at-start", i === 0); box.classList.toggle("at-end", i === n - 1);
    }
    document.addEventListener("scroll", (event) => {
        const t = event.target;
        if(t && t.classList && t.classList.contains("mg-track")) sync(t);
    }, true);
    document.addEventListener("click", (event) => {
        const button = event.target && event.target.closest ? event.target.closest("[data-mg-nav]") : null;
        if(!button) return;
        event.preventDefault();
        const box = button.closest(".mg"), track = box && box.querySelector(".mg-track");
        if(!track) return;
        const dir = Number(button.dataset.mgNav) || 1;
        track.scrollBy({left: dir * track.clientWidth, behavior: "smooth"});
    }, true);
})();

// ---- アップロード（ドライブ優先。置けないときだけ Supabase へ） ----
function mediaLinkError(file, reason, single){
    const error = new Error("video_link");
    error.linkFile = file; error.linkReason = reason; error.single = !!single;
    return error;
}

/** Supabase に置いたファイル（ドライブのものは対象外）を、あとから消す。失敗は無視する */
function mediaRemoveFromStorage(paths){
    const list = (paths || []).filter((p) => p && !drivePathId(p));
    if(!list.length) return;
    try{ const r = requireClient().storage.from("post-images").remove(list); if(r && typeof r.catch === "function") r.catch(() => {}); }catch(_e){}
}

async function mediaUploadImage(file, ctx, say, supa){
    const client = requireClient(), uid = state.user.id;
    const blob = await resizeImage(file, ctx.maxW || 1280, 0.85);
    let path = null;
    if(driveFirstOn()){
        try{
            const dup = await driveStoreBlob(blob, (ctx.tag || "post") + ".jpg", "image/jpeg", "image", (text) => say("📷 " + text));
            path = drivePath(uid, dup.id, "jpg");
        }catch(driveError){
            console.error("[ARE drive media]", driveError);
            if(!ctx.warned){ ctx.warned = true; showToast("ドライブに置けなかったので、そのまま投稿します。"); }
        }
    }
    if(!path){
        path = uid + "/" + crypto.randomUUID() + ".jpg";
        const up = await client.storage.from("post-images").upload(path, blob, {contentType:"image/jpeg", cacheControl:"31536000", upsert:false});
        if(up.error) throw up.error;
        supa.push(path);
    }
    return {path, blob, kind:"image"};
}

async function mediaUploadVideoLike(file, isPdf, single, ctx, say, supa){
    const client = requireClient(), uid = state.user.id;
    const ext = isPdf ? "pdf" : ((fileExt(file) || "mp4").replace(/[^a-z0-9]/gi, "").toLowerCase() || "mp4");
    const vext = isPostVideoPath("x." + ext) ? ext : "mp4";
    const kind = isPdf ? "pdf" : "video";
    if(driveFirstOn()){
        try{
            const dup = await driveUploadSimple(file, isPdf ? "file" : "video", (text) => say((isPdf ? "📄 " : "🎬 ") + text));
            return {path: drivePath(uid, dup.id, isPdf ? "pdf" : vext), blob:null, kind};
        }catch(driveError){
            console.error("[ARE drive media]", driveError);
            if(!ctx.warned){ ctx.warned = true; showToast("ドライブに置けなかったので、そのまま投稿します。"); }
        }
    }
    if(file.size > postVideoLimitBytes()) throw mediaLinkError(file, "size", single);
    if(postVideoMimeBlocked(isPdf ? "pdf" : "video")) throw mediaLinkError(file, "upload", single);
    if(!isPdf){
        let duration = 0;
        try{ duration = await getVideoDuration(file); }
        catch(_e){ const e = new Error("video_unreadable"); e.unreadable = true; throw e; }
        if(duration > MAX_VIDEO_SECONDS) throw mediaLinkError(file, "long", single);
    }
    const path = uid + "/" + crypto.randomUUID() + (isPdf ? "-" + postPdfSafeName(file) : "") + "." + (isPdf ? "pdf" : vext);
    const up = await uploadVideoWithProgress(client, path, file, isPdf ? "application/pdf" : resolveMime(file), (text) => say("🎬 " + text), "post-images");
    if(up.error){
        if(videoLinkErrorIsSize(up.error)){ rememberPostVideoRejected(file.size); throw mediaLinkError(file, "upload", single); }
        if(postVideoErrorIsMime(up.error)){ try{ localStorage.setItem(POST_VIDEO_MIME_KEY + (isPdf ? "_pdf" : ""), String(Date.now())); }catch(_e){} throw mediaLinkError(file, "upload", single); }
        throw up.error;
    }
    supa.push(path);
    return {path, blob:null, kind};
}

/**
 * files（File の配列）を順番にアップロードする。
 * 返り値：{items:[{path, blob, kind}], supa:[Supabase に置いたパス（あとで取り消すとき用）]}
 * ctx: {maxW, tag, progress(text)}。途中で失敗したら、それまでに Supabase に置いた分は消して例外を投げる。
 */
async function mediaUploadFiles(files, ctx){
    ctx = ctx || {};
    const out = [], supa = [], total = files.length;
    try{
        for(let i = 0; i < total; i++){
            const file = files[i], prefix = total > 1 ? "(" + (i + 1) + "/" + total + ") " : "";
            const say = (text) => { if(typeof ctx.progress === "function") ctx.progress(prefix + text); };
            const kind = mediaFileKind(file);
            if(kind === "image") out.push(await mediaUploadImage(file, ctx, say, supa));
            else out.push(await mediaUploadVideoLike(file, kind === "pdf", total === 1, ctx, say, supa));
        }
        return {items: out, supa};
    }catch(error){
        mediaRemoveFromStorage(supa);
        throw error;
    }
}

/** アップロードの失敗が「動画が大きい・長い」などの案内で済むものなら、案内を出して true を返す */
function mediaHandleUploadError(error, openLinkSheet){
    if(error && error.linkFile){
        if(error.single && typeof openLinkSheet === "function") openLinkSheet(error.linkFile, error.linkReason);
        else showToast("「" + String(error.linkFile.name || "動画").slice(0, 30) + "」は大きすぎる（または長すぎる）ため入れられません。外してから、もう一度お試しください。");
        return true;
    }
    if(error && error.unreadable){ showToast("この動画は読み込めませんでした。別の動画を選んでください。"); return true; }
    return false;
}
