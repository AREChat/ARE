"use strict";
// ===== スクショ・画像・PDFを「貼り付け」「ドラッグ」「画面キャプチャ」で、すばやく送る =====
// ・チャット画面（相手のチャットを開いているとき）で Ctrl+V（スマホは「📋 貼り付け」ボタン）すると、送る前の確認が出ます。Enter か「送信」で送れます。
// ・「確認なしですぐ送る」にチェックすると、次からは貼り付けた瞬間に送信します（まちがえて送らないよう、最初はオフです）。
// ・ファイルを画面にドラッグしても同じように送れます。「🖥️ 画面を撮る」は、パソコンで画面（またはウィンドウ）を1枚撮って、そのまま送信前の確認に出します。
// ・チャット画面以外では、画像・ファイルの貼り付けはできません（protect.js が止めます）。文字の貼り付けはどこでもできます。

feat.qs = {files:[], tray:null, urls:[]};

function qsAuto(){ try{ return localStorage.getItem("are_qs_auto") === "1"; }catch(_e){ return false; } }

function qsKind(file){
    const t = String(file.type || "");
    const ext = fileExt(file);
    // 危険な拡張子（.svg など）は、ブラウザが画像や動画と言っても 送らない。.ts は ブラウザが「動画」と答えることがあるので、先に拡張子を見る
    if(FILE_BLOCKED_EXT.has(ext)) return null;
    if(FILE_MIME_BY_EXT[ext] && !FILE_TRUST_BROWSER_TYPE.has(ext)) return "file";
    if(t.startsWith("image/") && t !== "image/svg+xml") return "image";
    if(t.startsWith("video/")) return "video";
    if(FILE_MIME_BY_EXT[ext]) return "file";
    return null;
}

function qsStamp(){
    const d = new Date(), p = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
}
function qsName(file, i){
    const generic = /^(image|blob|screenshot)?\.?(png|jpe?g|gif|webp)?$/i.test(file.name || "");
    if(!file.name || generic){
        const ext = (file.type || "image/png").split("/")[1].replace("jpeg", "jpg").replace(/[^a-z0-9]/gi, "") || "png";
        return new File([file], "screenshot-" + qsStamp() + (i ? "-" + (i + 1) : "") + "." + ext, {type:file.type});
    }
    return file;
}


// ----- 投稿・ストーリーへの貼り付け -----
function qsStoryOpen(){ return Boolean(document.getElementById("stBody")) && Boolean(el.profileModal) && !el.profileModal.hidden; }
function qsPostTarget(target){
    if(!target || !target.closest) return false;
    if(!document.getElementById("postBody") || (el.profileModal && !el.profileModal.hidden)) return false;
    if(target.closest(".post-composer")) return true;
    // 投稿タブを開いていて、チャットを開いていないとき（入力欄以外でも貼り付けられる）
    const side = document.querySelector(".sidebar");
    return Boolean(side && side.dataset.tab === "posts" && !state.currentRoom && !target.closest("input,textarea,select,[contenteditable='true']"));
}
function qsFilesOnly(files, allowPdf){
    const ok = [], bad = [];
    files.forEach((f, i) => { const k = qsKind(f); if(k === "image" || k === "video" || (allowPdf && (fileExt(f) === "pdf" || f.type === "application/pdf"))) ok.push(qsName(f, i)); else bad.push(f.name || "ファイル"); });
    if(bad.length) showToast("入れられない形式です：" + bad.join("、") + "（写真・動画" + (allowPdf ? "・PDF" : "") + "が入れられます）");
    return ok;
}
function qsToPost(files){
    const ok = qsFilesOnly(files, true); if(!ok.length) return;
    postAddFiles(ok);
    showToast("投稿に " + ok.length + "個 入れました。");
}
function qsToStory(files){
    const ok = qsFilesOnly(files, false); if(!ok.length) return;
    storyAddFiles(ok);
    if(typeof storyTrayRefresh === "function") storyTrayRefresh();
    if(typeof storyPreviewRefresh === "function") storyPreviewRefresh();
    showToast("ストーリーに " + ok.length + "個 入れました。");
}
async function qsReadClipboardFiles(){
    if(!navigator.clipboard || !navigator.clipboard.read){ showToast("このブラウザでは、ボタンからの貼り付けに対応していません。Ctrl+V（または長押し→貼り付け）をお使いください。"); return null; }
    let items;
    try{ items = await navigator.clipboard.read(); }
    catch(_e){ showToast("クリップボードを読めませんでした。許可を確認してください。"); return null; }
    const files = [];
    for(const item of items){
        const type = item.types.find((t) => t.startsWith("image/") || t.startsWith("video/") || t === "application/pdf");
        if(!type) continue;
        const blob = await item.getType(type);
        files.push(new File([blob], type === "application/pdf" ? "clipboard-" + qsStamp() + ".pdf" : (type.startsWith("video/") ? "video." : "image.") + type.split("/")[1], {type}));
    }
    if(!files.length){ showToast("クリップボードに画像・動画・PDFがありません。"); return null; }
    return files;
}
async function qsClipboardTo(where){
    const files = await qsReadClipboardFiles(); if(!files) return;
    if(where === "story") qsToStory(files); else qsToPost(files);
}

function qsRoomOpen(){ return Boolean(state.currentRoom) && el.profileModal.hidden && !document.body.classList.contains("modal-open"); }

function initQuickSend(){
    window.__areAllowFilePaste = (target) => {
        if(qsStoryOpen() || qsPostTarget(target)) return true;
        if(!qsRoomOpen()) return false;
        if(!target || target === document.body || target === document.documentElement) return true;
        if(target.id === "messageInput") return true;
        return !target.closest("input,textarea,select,[contenteditable='true']");
    };
    document.addEventListener("paste", (event) => {
        const cd = event.clipboardData;
        if(!cd) return;
        const files = Array.from(cd.files || []);
        if(!files.length) return;
        // ストーリーの作成画面・投稿タブの入力欄では、ここに貼り付ける（チャットには送らない）
        if(qsStoryOpen()){ event.preventDefault(); qsToStory(files); return; }
        if(qsPostTarget(event.target)){ event.preventDefault(); qsToPost(files); return; }
        if(!qsRoomOpen()) return;
        if(!window.__areAllowFilePaste(event.target)) return;
        event.preventDefault();
        qsAdd(files);
    });
    // ファイルを ドラッグして、チャット・投稿・ストーリーに 入れる（画面の どこに 落としても、いまの画面に 入る。落とす場所は 点線の 枠で しめす）
    //  ・ストーリー作成画面 → ストーリー／投稿タブ（チャットを開いていないとき）→ 投稿／チャットを開いているとき → 送信前の確認
    //  ・それ以外の画面に 落としたときは、ブラウザが ファイルを 開いて アプリが 消えてしまわないよう、何もせず 案内だけ 出す
    const hasFiles = (event) => Boolean(event.dataTransfer) && Array.from(event.dataTransfer.types || []).includes("Files");
    const dropKind = () => {
        if(qsStoryOpen()) return "story";
        if(el.profileModal && !el.profileModal.hidden) return "";
        if(document.body.classList.contains("modal-open")) return "";
        if(qsRoomOpen()) return "chat";
        const side = document.querySelector(".sidebar");
        if(document.getElementById("postBody") && side && side.dataset.tab === "posts") return "post";
        return "";
    };
    const dropBox = (kind) => kind === "story" ? document.getElementById("profileSheet") : kind === "post" ? (document.querySelector(".post-composer") || document.getElementById("sidebar")) : kind === "chat" ? (document.querySelector("main.main") || document.body) : null;
    let dragBox = null, dragOff = 0;
    const dragMark = (box, label) => {
        if(dragBox && dragBox !== box) dragBox.classList.remove("qs-drag");
        dragBox = box;
        if(box){ box.classList.add("qs-drag"); box.setAttribute("data-qs-label", label ? T(label) : ""); }
    };
    const dragLabel = (kind) => kind === "story" ? "📖 ここに落とすと ストーリーに入ります" : kind === "post" ? "📷 ここに落とすと 投稿に入ります" : "💬 ここに落とすと 送る前の確認が出ます";
    document.addEventListener("dragover", (event) => {
        if(!hasFiles(event)) return;
        event.preventDefault();   // ブラウザが ファイルを 開いてしまわないように
        const kind = dropKind();
        try{ event.dataTransfer.dropEffect = kind ? "copy" : "none"; }catch(_e){ /* 無視 */ }
        dragMark(kind ? dropBox(kind) : null, kind ? dragLabel(kind) : "");
        clearTimeout(dragOff); dragOff = setTimeout(() => dragMark(null), 220);
    }, true);
    document.addEventListener("dragleave", (event) => { if(!event.relatedTarget) dragMark(null); }, true);
    document.addEventListener("drop", (event) => {
        if(!hasFiles(event)) return;
        event.preventDefault(); event.stopPropagation(); dragMark(null); clearTimeout(dragOff);
        const files = Array.from(event.dataTransfer.files || []); if(!files.length) return;
        const kind = dropKind();
        if(kind === "story") qsToStory(files);
        else if(kind === "post") qsToPost(files);
        else if(kind === "chat") qsAdd(files);
        else showToast("ここには入れられません。チャット・投稿・ストーリーの画面に ドラッグしてください。");
    }, true);
    // 投稿タブの「📋 貼り付け」ボタン（スマホ用）
    const pt = document.querySelector(".post-composer .post-tools");
    if(pt && !$("postPasteButton")){
        const pb = document.createElement("button");
        pb.type = "button"; pb.className = "tool-button"; pb.id = "postPasteButton"; pb.textContent = "📋 貼り付け";
        pb.addEventListener("click", () => runTool(() => qsClipboardTo("post")));
        pt.insertBefore(pb, pt.children[1] || null);
    }
    // 送信前の確認が出ているときは、入力欄が空なら Enter で送る
    el.messageInput.addEventListener("keydown", (event) => {
        if(event.key === "Enter" && !event.shiftKey && !event.isComposing && feat.qs.files.length && !el.messageInput.value.trim()){
            event.preventDefault(); event.stopImmediatePropagation(); qsSend();
        }
    }, true);
    const tools = document.querySelector(".composer-tools");
    if(tools){
        const paste = document.createElement("button");
        paste.type = "button"; paste.className = "tool-button"; paste.id = "qsPasteButton"; paste.setAttribute("data-needs-room", ""); paste.disabled = !state.currentRoom;
        paste.textContent = "📋 貼り付け";
        paste.addEventListener("click", () => runTool(qsFromClipboard));
        tools.appendChild(paste);
        if(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia){
            const cap = document.createElement("button");
            cap.type = "button"; cap.className = "tool-button"; cap.id = "qsCaptureButton"; cap.setAttribute("data-needs-room", ""); cap.disabled = !state.currentRoom;
            cap.textContent = "🖥️ 画面を撮る";
            cap.addEventListener("click", () => runTool(qsCapture));
            tools.appendChild(cap);
        }
    }
    addRoomHook(() => qsClear());
}

async function qsFromClipboard(){
    if(!state.currentRoom){ showToast("先にチャットを開いてください。"); return; }
    if(!navigator.clipboard || !navigator.clipboard.read){ showToast("このブラウザでは、ボタンからの貼り付けに対応していません。Ctrl+V（または長押し→貼り付け）をお使いください。"); return; }
    let items;
    try{ items = await navigator.clipboard.read(); }
    catch(_e){ showToast("クリップボードを読めませんでした。許可を確認してください。"); return; }
    const files = [];
    for(const item of items){
        const type = item.types.find((t) => t.startsWith("image/") || t === "application/pdf");
        if(!type) continue;
        const blob = await item.getType(type);
        files.push(new File([blob], type === "application/pdf" ? "clipboard-" + qsStamp() + ".pdf" : "image." + type.split("/")[1], {type}));
    }
    if(!files.length){ showToast("クリップボードに画像やPDFがありません。"); return; }
    qsAdd(files);
}

async function qsCapture(){
    if(!state.currentRoom){ showToast("先にチャットを開いてください。"); return; }
    let stream;
    try{ stream = await navigator.mediaDevices.getDisplayMedia({video:true, audio:false}); }
    catch(_e){ showToast("画面を撮れませんでした（許可されなかった可能性があります）。"); return; }
    try{
        const video = document.createElement("video");
        video.srcObject = stream; video.muted = true;
        await video.play();
        await new Promise((r) => setTimeout(r, 350));
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth; canvas.height = video.videoHeight;
        canvas.getContext("2d").drawImage(video, 0, 0);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
        if(!blob) throw new Error("画像にできませんでした。");
        qsAdd([new File([blob], "screenshot-" + qsStamp() + ".png", {type:"image/png"})]);
    }finally{ stream.getTracks().forEach((t) => t.stop()); }
}

function qsAdd(files){
    const ok = [], bad = [];
    files.forEach((f, i) => { const k = qsKind(f); if(k) ok.push(qsName(f, i)); else bad.push(f.name || "ファイル"); });
    if(bad.length) showToast("送れない形式です：" + bad.join("、") + "（画像・動画・PDF・Office・テキスト・ZIP など約114種類が送れます。ヘルプの「送れるファイルの種類」を見てください）");
    if(!ok.length) return;
    const merged = feat.qs.files.concat(ok);
    if(merged.length > 10) showToast("一度に送れるのは 10個までです。のこりの " + (merged.length - 10) + "個は、送ったあとで もういちど選んでください。");
    feat.qs.files = merged.slice(0, 10);
    if(qsAuto()){ qsSend(); return; }
    qsPaint();
}

function qsClear(){
    feat.qs.files = [];
    feat.qs.urls.forEach((u) => URL.revokeObjectURL(u)); feat.qs.urls = [];
    if(feat.qs.tray){ feat.qs.tray.remove(); feat.qs.tray = null; }
}

function qsPaint(){
    feat.qs.urls.forEach((u) => URL.revokeObjectURL(u)); feat.qs.urls = [];
    if(!feat.qs.tray){
        const tray = document.createElement("div");
        tray.className = "qs-tray"; tray.id = "qsTray";
        const composer = document.querySelector(".composer");
        composer.insertBefore(tray, composer.querySelector(".composer-tools"));
        tray.addEventListener("click", (event) => {
            const b = event.target.closest("[data-qs]"); if(!b) return;
            if(b.dataset.qs === "send") runTool(qsSend);
            else if(b.dataset.qs === "cancel") qsClear();
            else if(b.dataset.qs === "rm"){ feat.qs.files.splice(Number(b.dataset.i), 1); if(feat.qs.files.length) qsPaint(); else qsClear(); }
        });
        tray.addEventListener("change", (event) => { if(event.target.id === "qsAuto"){ try{ localStorage.setItem("are_qs_auto", event.target.checked ? "1" : "0"); }catch(_e){ /* 無視 */ } } });
        feat.qs.tray = tray;
    }
    feat.qs.tray.innerHTML = '<div class="qs-items">' + feat.qs.files.map((f, i) => {
        let thumb = '<span class="qs-doc">📄</span>';
        if((f.type || "").startsWith("image/")){ const u = URL.createObjectURL(f); feat.qs.urls.push(u); thumb = '<img src="' + u + '" alt="">'; }
        else if((f.type || "").startsWith("video/")) thumb = '<span class="qs-doc">🎞️</span>';
        return '<div class="qs-item">' + thumb + '<small>' + escapeHtml(f.name) + '</small><button type="button" class="qs-x" data-qs="rm" data-i="' + i + '" aria-label="外す">×</button></div>';
    }).join("") + '</div><div class="qs-bar"><button type="button" class="button" data-qs="send">' + feat.qs.files.length + '件を送信（Enter）</button><button type="button" class="button-secondary" data-qs="cancel">やめる</button><label class="meta"><input type="checkbox" id="qsAuto"' + (qsAuto() ? " checked" : "") + '> 次から確認なしですぐ送る</label></div>';
}

async function qsSend(){
    const files = feat.qs.files.slice();
    if(!files.length || !state.currentRoom) return;
    qsClear();
    const groups = {image:[], video:[], file:[]};
    files.forEach((f) => groups[qsKind(f)].push(f));
    // 写真と動画が、合わせて2つ以上あるときは、1つのメッセージにまとめる（めくって見られる）
    const together = (groups.image.length + groups.video.length) > 1;
    const bag = together ? [] : undefined;
    const bagWhen = groupWhen();
    if(groups.image.length) await handleFiles(groups.image, "image", bag);
    for(const v of groups.video) await handleFiles([v], "video", bag);
    if(bag && bag.length) await sendImageGroup(bag, bagWhen);
    if(groups.file.length) await handleFiles(groups.file, "file");
}
