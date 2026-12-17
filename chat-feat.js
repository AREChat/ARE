"use strict";

const STATUS_LABELS = {online:"オンライン",busy:"取り込み中",away:"待機中"};

const ONLINE_WINDOW_MS = 2 * 60 * 1000;

const IDLE_MS = 5 * 60 * 1000;

const FEAT_ERRORS = {
    item_kind_invalid:"この種類は使えません。", item_title_invalid:"題名・名前は 1〜100文字で入力してください。", item_text_invalid:"本文の長さが正しくありません（ひとこと：1〜200文字／メモ：500文字まで）。", item_data_invalid:"内容が正しくありません。",
    item_parent_invalid:"もとのカードが見つかりません。", item_closed:"このカードは完成しているので、もう書けません。", capsule_invalid:"タイムカプセルの内容が正しくありません。", capsule_text_invalid:"タイムカプセルの文章は 1〜4000文字です。", too_many_capsules:"封をしたまま たまっているカプセルが多すぎます（10個まで）。",
    secret_wrong:"部屋コードか合言葉が ちがいます。", secret_phrase_invalid:"合言葉は 4〜30文字で入力してください。", room_full:"この部屋は、いっぱいで入れません。", segment_blocked:"この部屋には、入れません。",
    already_requested:"すでに削除を申請済みです。", not_allowed:"この操作はできません。", only_text_editable:"テキストのメッセージのみ編集できます。",
    room_suspended:"このチャットは停止中です。", send_at_out_of_range:"送信日時は30秒後〜30日以内で指定してください。", admin_only:"この操作ができるのは管理者だけです。", past_date_out_of_range:"過去の日付は、いまより前〜2020年1月1日のあいだで指定してください。",
    too_many_scheduled:"予約がいっぱいです（メッセージは50件、投稿とストーリーはそれぞれ30件まで）。先に取り消してください。", forbidden:"管理者権限がありません。", message_length_invalid:"メッセージの長さが正しくありません。", schedule_text_too_long:"予約送信は4,000文字までです。",
    guest_limit:"お試しアカウントは、管理者以外の人には5件までしかメッセージを送れません。登録すると制限なく使えます。",
    request_not_pending:"この申請はすでに処理されています。",
    reason_required:"理由を2文字以上で入力してください。", confirm_mismatch:"確認用の表示名が一致しません。",
    group_name_invalid:"グループ名は1〜40文字で入力してください。", group_members_invalid:"メンバーは1〜49人まで選んでください。", notice_too_long:"注意事項は500文字以内です。",
    link_title_invalid:"リンクの名前は1〜60文字で入力してください。", link_url_invalid:"リンクは https:// で始まるURLを入力してください。", too_many_links:"リンクは20件までです。",
    poll_question_invalid:"質問は1〜100文字で入力してください。", poll_options_invalid:"選択肢は2〜6個（各50文字以内）で入力してください。",
    post_too_long:"投稿は500文字以内で入力してください。", post_empty:"投稿の内容を入力してください。", invalid_image_path:"画像の保存先が正しくありません。",
    bio_too_long:"自己紹介は150文字以内です。", status_too_long:"ステータスメッセージは60文字以内です。", invalid_avatar_url:"アイコン画像のURLが正しくありません。", invalid_display_name:"表示名は1〜30文字で入力してください。",
    verification_note_required:"本人確認の方法を5文字以上で入力してください。", user_not_found:"対象のユーザーが見つかりません。",
    cannot_target_admin:"管理者アカウントは再発行の対象にできません。", rate_limited:"短時間に操作しすぎです。時間をおいてください（通報は1日10件まで）。",
    blocked:"このユーザーにはメッセージを送れません（ブロック中）。", too_many_pins:"固定できるのは1チャットあたり10件までです。", invalid_emoji:"その絵文字は使えません。", query_invalid:"検索ワードは1〜50文字で入力してください。",
    story_empty:"ひとこと、または写真を入力してください。", story_too_long:"ひとことは200文字以内です。", invalid_bg:"背景色が正しくありません。", too_many_stories:"ストーリーは同時に10件までです。",
    invalid_game:"このゲームは記録できません。", invalid_score:"スコアが正しくありません。", too_many_rows:"登録できる件数の上限（500件）に達しました。",
    nickname_invalid:"名前は1〜20文字で入力してください。", board_title_invalid:"タイトルは1〜60文字で入力してください。", board_options_invalid:"候補は2〜10個（各30文字以内）で入力してください。",
    board_closed:"この日程調整は締め切られています。", invalid_reason:"理由を選んでください。", cannot_report_self:"自分自身は通報できません。",
    not_sharing:"位置の共有が終了しています。もう一度開始してください。", invalid_location:"位置情報が正しくありません。", invalid_ttl:"消える時間の指定が正しくありません。",
    too_many_media:"写真・動画は1つにつき20個までです。", meta_too_large:"飾りと機能の設定が大きすぎます。", invalid_meta:"飾りと機能の設定が正しくありません。", invalid_kind:"この操作はできません。", invalid_value:"入力の内容が正しくありません。",
    poll_incomplete:"投票は、質問と2つの選択肢を入力してください。", question_incomplete:"質問ボックスの質問を入力してください。", countdown_incomplete:"カウントダウンは、イベント名と日時を入力してください。", too_many_ids:"一度に調べる件数が多すぎます。",
    invalid_timezone:"タイムゾーンを確認してください（例：Asia/Tokyo）。", too_many_auto_reply_rules:"自動応答は最大20件まで登録できます。", invalid_auto_reply_flag:"自動応答の状態が正しくありません。"
};

const feat = {known:new Map(),readTimes:[],readKey:"",adminReads:null,adminReadKey:"",lastActivity:Date.now(),timers:[],partnerReadAt:null,pending:new Set(),editingId:null,isAdmin:false,adminView:"rooms",msgBulkMode:false,msgSelect:new Set(),msgBulkFrom:"",msgBulkTo:""};

/** 指定したチャットへメッセージ（JSON）を送る。「消えるメッセージ」がオンなら、期限つきで送る */
function sendRpcContent(roomId, content){
    const ttl = Number(feat.ttl) || 0;
    return ttl > 0
        ? requireClient().rpc("send_timed_message", {p_room_id:roomId, p_content:content, p_ttl_seconds:ttl})
        : requireClient().rpc("send_message", {p_room_id:roomId, p_content:content});
}

function sendPayloadToRoom(roomId, payload){ return sendRpcContent(roomId, JSON.stringify(payload)); }

function featError(error){
    if(isMissingBackend(error)) return "この機能は未実装です（サーバー側の準備ができていません）。";
    const text = String(error?.message || "");
    for(const key in FEAT_ERRORS){ if(text.includes(key)) return FEAT_ERRORS[key]; }
    return getErrorMessage(error);
}

// ===== 機能どうしをつなぐ共通部品（各機能は別ファイル。1つ壊れても他は動く） =====
const renderHooks = [], roomHooks = [], msgTools = [], payloadDecorators = [], payloadSentHooks = [];

/** 新しい種類のメッセージ（日程調整・連絡先・ライブ位置など）の吹き出しを、各機能が登録する */
const extraBubbles = {};
function renderExtraBubble(item){
    const make = extraBubbles[item.type];
    try{ if(make){ const html = make(item); if(html) return html; } }catch(error){ console.error("[ARE bubble]", error); }
    return '<div class="bubble">（この版では表示できないメッセージです）</div>';
}

function addRenderHook(fn){ renderHooks.push(fn); }
function addRoomHook(fn){ roomHooks.push(fn); }
function addMsgTool(def){ msgTools.push(def); }
function addPayloadDecorator(fn){ payloadDecorators.push(fn); }
function addPayloadSentHook(fn){ payloadSentHooks.push(fn); }

function runHooks(list,arg){
    list.forEach((fn) => { try{ fn(arg); }catch(error){ console.error("[ARE hook]",error); } });
}
function afterRenderMessages(){ runHooks(renderHooks); }
function runRoomHooks(){ runHooks(roomHooks,state.currentRoom); }
function afterPayloadSent(payload){ runHooks(payloadSentHooks,payload); }

function buildTextPayload(text){
    const payload = {type:"text",text};
    payloadDecorators.forEach((fn) => { try{ fn(payload); }catch(error){ console.error("[ARE decorator]",error); } });
    return payload;
}

/** メッセージの中身を短い文字にする（返信・固定・転送・検索で共通） */
function messageSummary(item){
    if(!item) return "";
    if(item.type === "text") return String(item.text || "");
    if((item.type === "image" || item.type === "video") && Array.isArray(item.more) && item.more.length) return "[写真・動画 " + (1 + item.more.length) + "件] " + String(item.text || "");
    if(item.type === "poll") return "[アンケート] " + String(item.question || "");
    if(item.type === "game") return "[対戦] " + String((VS_GAMES[item.game] || (typeof CG_GAMES !== "undefined" ? CG_GAMES[item.cg] : null) || {}).name || "ゲーム");
    if(item.type === "location") return "[位置情報] " + String(item.label || "現在地");
    if(item.type === "board") return "[日程調整] " + String(item.title || "");
    if(item.type === "contact") return "[連絡先] " + String(item.name || "");
    if(item.type === "live") return "[ライブ位置共有]";
    if(item.type === "call") return item.result === "ended" ? "[通話] " + Math.floor((Number(item.sec) || 0) / 60) + "分" + ((Number(item.sec) || 0) % 60) + "秒" : "[不在着信]";
    if(item.type === "itin") return "[行動予定表] " + String(item.title || "");
    if(item.type === "capsule") return "[タイムカプセル] " + String(item.text || "").slice(0, 40);
    if(item.type === "yosegaki_open") return "[寄せ書き] " + String(item.title || "");
    if(item.type === "yosegaki") return "[寄せ書きカード] " + String(item.title || "");
    if(item.type === "bday") return "[誕生日] " + String(item.name || "");
    if(item.type === "quiz") return "[ミニ検定] " + String(item.title || "");
    const label = {image:"画像",video:"動画",audio:"音声",file:"ファイル"}[item.type] || "添付";
    return "[" + label + "] " + String(item.name || "");
}

function roomTitle(room){
    if(!room) return "";
    return room.is_group ? (room.name || "グループ") : profileDisplayName(room.partner);
}

function senderName(message){
    if(message.sender_id === state.user.id) return "あなた";
    return profileDisplayName(feat.known.get(message.sender_id) || (state.currentPartner && state.currentPartner.id === message.sender_id ? state.currentPartner : null));
}

function jumpToMessage(id,createdAt){
    const row = el.messages.querySelector('article[data-mid="' + String(id).replace(/[^0-9a-z-]/gi,"") + '"]');
    if(!row){ jumpToMessageFar(id,createdAt); return false; }   // 読み込んでいる範囲より古いとき：その日時から読み込み直して、たどり着く（2026-12-13）
    row.scrollIntoView({block:"center",behavior:"smooth"});
    row.classList.add("flash");
    setTimeout(() => row.classList.remove("flash"),1800);
    return true;
}

// 読み込んでいる範囲（新しい500件）より古いメッセージへ：そのメッセージの少し前から読み込み直して、見つけて光らせる
async function jumpToMessageFar(id,createdAt){
    const room = state.currentRoom;
    if(!room || feat.jumpFar) return false;
    feat.jumpFar = true;
    try{
        let at = createdAt;
        if(!at){
            const one = await requireClient().from(TABLES.messages).select("created_at").eq("id",id).eq("room_id",room.id).maybeSingle();
            at = one && one.data ? one.data.created_at : "";
        }
        const t = at ? new Date(at).getTime() : NaN;
        if(!isFinite(t)){ showToast("そのメッセージは、見つかりませんでした。"); return false; }
        feat.histFrom = new Date(t - 1000).toISOString();
        for(let i = 0; i < 20 && state.loadingMessages; i++) await new Promise((res) => setTimeout(res,100));
        await loadMessages(false,true);
        if(!state.currentRoom || state.currentRoom.id !== room.id) return false;
        const row = el.messages.querySelector('article[data-mid="' + String(id).replace(/[^0-9a-z-]/gi,"") + '"]');
        if(!row){ showToast("そのメッセージは、見つかりませんでした（消された可能性があります）。"); return false; }
        row.scrollIntoView({block:"center"});
        row.classList.add("flash");
        setTimeout(() => row.classList.remove("flash"),1800);
        return true;
    }catch(_e){ showToast("そのメッセージまで読み込めませんでした。もう一度ためしてください。"); return false; }
    finally{ feat.jumpFar = false; }
}

function escapeRegExp(text){ return String(text).replace(/[.*+?^${}()|[\]\\]/g,"\\$&"); }
