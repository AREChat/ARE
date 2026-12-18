"use strict";
// ===== すべての機能は 常にオン。オフにしたいときは、管理者に「一括で」申告 =====
// ・個別のオン／オフボタンは ありません。すべての機能スイッチは、既存ユーザー・新規ユーザーに関係なく、
//   アプリを更新したあと（更新ボタンのあと）すべて オンにそろいます。
// ・オフにしたい人は「すべての機能を オフにしたい」と、管理者に一括で申請します（その他 → 機能のオン・オフ）。
//   管理者が「承認」した人だけ、一括でオフにできます。「却下」すると オンのまま（承認後の取り消しも できます）。
// ・管理者と、区分が「家族（家庭）」の人は、申告も承認も いらず、自由に オン／オフできます（enforce の対象外）。
// ・管理者は、自分のスイッチを いつでも自由に オン／オフできます（管理者画面の「機能オフ申請」に、全部を 切りかえるボタン）。
// ・サーバー側：sql/feature_lock_v1.sql（feature_off_requests。一括申請は feature_key = 'all'）。
//   通知の オン／オフは これとは別に、これまでどおり 管理者の許可（push_off_permits）が いります。
// ・自動読み上げ（新着メッセージ）と「予定」のアラーム まわり（音・ふるえ・読み上げ・通知）も、ここに ふくめました（2026-12-19）。
// ・対象にしていないもの：見た目を変えるもの（やさしい表示・高コントラスト）、位置情報の共有（近づいたらお知らせ）、確認なしで すぐ送る、
//   パスワード表示、省データモード、ローカルエンジン（接続先の設定が いる）、データ提供（待ち時間の目安）、通話中のマイク・カメラ。
//   「オンにすると 危ない・ふつうは オフで ありたい」ものや、そのとき だけの切りかえです。

const FL_ALL = "all";
const ITN_FL_KEYS = ["alarm", "sound", "vibrate", "speak", "speakAct", "notify"];   // 「予定」のアラーム まわりのスイッチ（まとめて 1項目）
const FL_ITEMS = [
    {k:"tel", label:"着信を受ける",
        on:() => typeof tel !== "undefined" ? !!tel.on : true, set:(v) => { if(typeof telSetOn === "function") telSetOn(v); }},
    {k:"lkv", label:"動画リンクの自動再生",
        on:() => typeof lkvAutoSetting === "function" ? lkvAutoSetting() : true, set:(v) => { try{ localStorage.setItem(LKV_KEY, v ? "1" : "0"); }catch(_e){} if(typeof lkvPaintSetting === "function") lkvPaintSetting(); }},
    {k:"lkvfile", label:"ファイルのプレビュー",
        on:() => typeof lkvFileOn === "function" ? lkvFileOn() : true, set:(v) => { try{ localStorage.setItem(LKV_FILE_KEY, v ? "1" : "0"); }catch(_e){} if(typeof lkvPaintFile === "function") lkvPaintFile(); }},
    {k:"vib", label:"通知・着信のバイブ",
        on:() => typeof alVibOn === "function" ? alVibOn() : true, set:(v) => { if(typeof alVibSet === "function") alVibSet(v); }},
    {k:"smart", label:"スマート返信（返信の候補）",
        on:() => !(feat.ai && feat.ai.smart === false) && !(feat.myai && feat.myai.smart === false),
        set:(v) => {
            if(feat.ai) feat.ai.smart = v;
            try{ localStorage.setItem("are_smart", v ? "1" : "0"); }catch(_e){}
            if(feat.myai && feat.myai.smart !== v){ feat.myai.smart = v; try{ if(typeof myaiSave === "function") myaiSave(); }catch(_e){} }
        }},
    {k:"sg", label:"予測変換",
        on:() => { try{ return !!sgLoad().on; }catch(_e){ return true; } }, set:(v) => { try{ sgLoad().on = v; sgSave(); }catch(_e){} }},
    {k:"sgimp", label:"検索履歴を予測変換に使う",
        on:() => { try{ return !!sgLoad().useImp; }catch(_e){ return true; } }, set:(v) => { try{ sgLoad().useImp = v; sgSave(); }catch(_e){} }},
    {k:"install", label:"アプリ化ボタンの表示",
        on:() => prefGet("are_show_install", "1") === "1", set:(v) => { prefSet("are_show_install", v ? "1" : "0"); if(typeof hdrInstallPaint === "function") hdrInstallPaint(); }},
    {k:"pww", label:"雨・雪の日の朝のお知らせ",
        on:() => { try{ return !!pwInfoCfg().weather; }catch(_e){ return true; } }, set:(v) => { try{ const st = pwInfoCfg(); st.weather = v; st.wSet = 1; pwInfoSave(st); }catch(_e){} }},
    {k:"pwt", label:"電車の遅れ・運転の乱れのお知らせ",
        on:() => { try{ return !!pwInfoCfg().transit; }catch(_e){ return true; } }, set:(v) => { try{ const st = pwInfoCfg(); st.transit = v; st.tSet = 1; pwInfoSave(st); }catch(_e){} }},
    {k:"rr", label:"既読を相手に表示する",
        on:() => fl.rr !== false, set:(v) => { fl.rr = v; flSaveRr(v); }},
    {k:"ar", label:"新着メッセージの自動読み上げ",
        on:() => easyCfg().auto, set:(v) => { const c = easyCfg(); c.auto = !!v; cfWrite("easy", c); if(typeof ez !== "undefined"){ ez.ready = false; ez.at = ""; } if(!v && typeof speakStop === "function") speakStop(); }},
    {k:"itn", label:"予定のアラーム（音・ふるえ・読み上げ・通知）",
        on:() => typeof itn === "undefined" || !itn.prefs || ITN_FL_KEYS.every((k) => itn.prefs[k] !== false),
        set:(v) => { if(typeof itn === "undefined" || !itn.prefs) return; ITN_FL_KEYS.forEach((k) => { itn.prefs[k] = !!v; }); if(typeof itnSaveLocal === "function") itnSaveLocal(); }},
    {k:"dg", label:"週刊ダイジェストのお知らせ",
        on:() => { try{ return !((cfRead("digest", {}) || {}).off); }catch(_e){ return true; } }, set:(v) => { try{ const s = cfRead("digest", {}) || {}; s.off = !v; cfWrite("digest", s); }catch(_e){} }}
];
const fl = {permit:"", admin:false, ready:false, timer:null, rr:null};
/** 「既読を相手に表示する」をサーバーに保存（ふだんは オン。オフにできるのは 承認された人・管理者・家族だけ） */
function flSaveRr(v){ try{ requireClient().rpc("set_my_read_receipts", {p_enabled:!!v}).then((r) => { if(r && r.error){ fl.rr = null; } }, () => { fl.rr = null; }); }catch(_e){ fl.rr = null; } }

function flKey(){ return "are_fl_permit_" + (state.user ? state.user.id : "x"); }
function flIsAdmin(){ return fl.admin || feat.isAdmin === true; }
/** 管理者・家族の区分は、申告なしで 自由に オン／オフできる（区分の見分けかたは、ウイルス画面を出さない人と同じ） */
function flExempt(){
    if(flIsAdmin()) return true;
    try{ return typeof virusNeverFor === "function" && virusNeverFor(); }catch(_e){ return false; }
}
/** 区分（管理者・家族かどうか）が わかっているか。わからないうちは 何も そろえない（家族の人の設定を まちがって変えないため） */
function flKnown(){
    if(flIsAdmin()) return true;
    try{ const f = typeof segSt !== "undefined" && segSt.flags; return !!f && (!f.provisional || f.quick !== undefined || f.is_admin !== undefined); }catch(_e){ return false; }
}
/** 一括でオフにしてよいか（管理者・家族、または 管理者に「承認」された人） */
function flOffOk(){ return flExempt() || fl.permit === "approved"; }
function flSafeOn(it){ try{ return !!it.on(); }catch(_e){ return true; } }
function flAllOn(){ return FL_ITEMS.every(flSafeOn); }
function flSetAll(v){ FL_ITEMS.forEach((it) => { try{ if(flSafeOn(it) !== v) it.set(v); }catch(_e){ /* 次の項目へ */ } }); }

/** サーバーから 自分の許可の状態を取る（取れないときは、前回の控え。控えもないときは「許可なし」） */
async function flLoadPermit(){
    try{
        const r = await requireClient().rpc("my_feature_permits");
        if(r.error) throw r.error;
        const row = (r.data || []).find((x) => x.feature_key === FL_ALL);
        fl.permit = row ? row.status : ""; fl.ready = true;
        try{ localStorage.setItem(flKey(), fl.permit); }catch(_e){ /* 控えは なくても よい */ }
    }catch(_e){
        if(!fl.ready){ try{ fl.permit = localStorage.getItem(flKey()) || ""; }catch(_e2){ /* 控えなし */ } }
    }
}

/** すべての機能スイッチを オンに そろえる（管理者・オフを承認された人は そのまま） */
function flEnforce(){
    if(!flKnown() || flOffOk()) return 0;
    let n = 0;
    FL_ITEMS.forEach((it) => { if(!flSafeOn(it)){ try{ it.set(true); n++; }catch(_e){ /* 次のときに もういちど */ } } });
    return n;
}

async function flRefresh(){
    try{ const a = await requireClient().rpc("is_current_user_admin"); fl.admin = a.data === true; }catch(_e){ fl.admin = feat.isAdmin === true; }
    await flLoadPermit();
    flEnforce();
    flPaintMe();
}

function flStatusText(){
    const st = fl.permit;
    return st === "pending" ? T("⏳ 申請ずみです。管理者の返事を まっています。") : st === "rejected" ? T("🚫 前回は 却下されました。もういちど 申請できます。") : "";
}

function openFeatLock(){
    const exempt = flOffOk(), on = flAllOn(), st = fl.permit;
    const body = exempt
        ? '<div class="row"><button type="button" class="button" data-t="flk:toggle">' + (on ? T("⏻ すべての機能を オフにする") : T("⏻ すべての機能を オンにする")) + '</button></div>'
        : (flStatusText() ? '<div class="admin-card">' + flStatusText() + '</div>' : "") +
          (st === "pending" ? "" : '<div class="row"><button type="button" class="button" data-t="flk:req">' + T("📨 管理者に すべての機能の オフを申請する") + '</button></div>');
    openSheet(toolHead(T("🔒 機能のオン・オフ（申告）"), T("すべての機能（「既読を相手に表示する」「新着メッセージの自動読み上げ」などを ふくむ）は 常にオンです。オフにしたいときは、管理者に まとめて申告します。")) +
        '<div class="admin-card"><b>' + (on ? T("いま：すべての機能が オン") : T("いま：オフの機能があります")) + '</b></div>' + body + toolClose());
    flLoadPermit().then(flPaintMe);
}

/** マイページのボタン：1回タップするだけ。管理者・家族・承認ずみの人は オン／オフを切りかえ、それ以外は その場で 管理者に申告する */
function flPaintMe(){
    const b = document.getElementById("flMeButton"); if(!b) return;
    const on = flAllOn(), st = fl.permit;
    b.textContent = flOffOk() ? (on ? T("🔒 機能オフ申告") : T("🔓 機能を すべてオンにする"))
        : st === "pending" ? T("⏳ 機能のオフを 申請中") : T("🔒 機能オフ申告");
}
async function flMeTap(){
    if(flOffOk()){ flSetAll(!flAllOn()); showToast(flAllOn() ? T("自分の全機能を オンにしました。") : T("自分の全機能を オフにしました。")); flPaintMe(); return; }
    if(fl.permit === "pending"){ showToast(T("申請ずみです。管理者の返事を まっています。")); return; }
    const b = document.getElementById("flMeButton"); if(b) b.disabled = true;
    try{
        const r = await requireClient().rpc("request_feature_off", {p_key:FL_ALL, p_reason:null});
        if(r.error) throw r.error;
        fl.permit = r.data === "approved" ? "approved" : "pending";
        try{ localStorage.setItem(flKey(), fl.permit); }catch(_e){}
        showToast(r.data === "approved" ? T("すでに 承認されています。オフにできます。") : T("申請しました。管理者の返事を おまちください。"));
    }catch(error){ showToast(typeof isMissingBackend === "function" && isMissingBackend(error) ? T("この機能は 準備中です（サーバー側の準備ができていません）。") : featError(error)); }
    finally{ if(b) b.disabled = false; flPaintMe(); }
}

async function onFeatLockAction(action, node){
    if(action === "toggle"){
        if(!flOffOk()){ openFeatLock(); return; }
        flSetAll(!flAllOn());
        showToast(flAllOn() ? T("自分の全機能を オンにしました。") : T("自分の全機能を オフにしました。"));
        openFeatLock(); flPaintMe();
        return;
    }
    if(action === "req"){
        node.disabled = true;
        try{
            const r = await requireClient().rpc("request_feature_off", {p_key:FL_ALL, p_reason:null});
            if(r.error) throw r.error;
            fl.permit = r.data === "approved" ? "approved" : "pending";
            try{ localStorage.setItem(flKey(), fl.permit); }catch(_e){}
            showToast(r.data === "approved" ? T("すでに 承認されています。オフにできます。") : T("申請しました。管理者の返事を おまちください。"));
            openFeatLock(); flPaintMe();
        }catch(error){ node.disabled = false; showToast(typeof isMissingBackend === "function" && isMissingBackend(error) ? T("この機能は 準備中です（サーバー側の準備ができていません）。") : featError(error)); }
    }
}

// ---------- 管理者画面：オフ申請の 承認／却下 ＋ 自分のスイッチの 自動切りかえ ----------
async function renderAdminFeatOff(client){
    const r = await client.rpc("admin_list_feature_off_requests", {p_limit:200});
    if(r.error) throw r.error;
    const rows = (r.data || []).filter((x) => x.feature_key === FL_ALL), pend = rows.filter((x) => x.status === "pending"), done = rows.filter((x) => x.status !== "pending");
    const card = (x) => '<div class="admin-card"><b>' + escapeHtml(x.user_name || T("ユーザー")) + '</b> ・ ' + T("すべての機能") + '<div class="meta">' + escapeHtml(formatDate(x.created_at)) + (x.reason ? " ・ " + T("理由：{r}", {r:escapeHtml(x.reason)}) : "") +
        (x.status === "pending" ? "" : " ・ " + (x.status === "approved" ? T("✅ 承認ずみ（本人は オフにできます）") : T("🚫 却下ずみ（オンのまま）"))) + '</div>' +
        '<div class="row">' + (x.status === "approved" ? "" : '<button type="button" class="button" data-fl="ok" data-id="' + escapeHtml(x.id) + '">' + T("承認する") + '</button>') +
        (x.status === "rejected" ? "" : '<button type="button" class="button-secondary" data-fl="no" data-id="' + escapeHtml(x.id) + '">' + (x.status === "approved" ? T("取り消す（却下）") : T("却下する")) + '</button>') + '</div></div>';
    const allOn = flAllOn();
    el.adminBody.innerHTML =
        '<div class="admin-card"><b>' + T("🔁 自分（管理者）の機能スイッチ") + '</b><div class="meta">' + T("管理者は、自分のスイッチを いつでも 自由にオン／オフできます。いまは {s}。ボタンを押すと、自分の全スイッチを いっぺんに 切りかえます。", {s:allOn ? T("すべて オン") : T("オフの機能があります")}) + '</div>' +
        '<div class="row"><button type="button" class="button" data-fl="self">' + (allOn ? T("⏻ 自分の全機能を オフにする") : T("⏻ 自分の全機能を オンにする")) + '</button></div></div>' +
        '<div class="admin-card"><b>' + T("📨 オフ申請（承認待ち {n}件）", {n:pend.length}) + '</b><div class="meta">' + T("ユーザーが「すべての機能を オフにしたい」と まとめて申告したものです。承認すると、そのユーザーだけ オフにできます。") + '</div></div>' +
        (pend.length ? pend.map(card).join("") : '<div class="empty-list">' + T("承認待ちの申請は ありません。") + '</div>') +
        (done.length ? '<div class="meta" style="margin:10px 0 4px">' + T("これまでの 判断") + '</div>' + done.map(card).join("") : "");
    if(!el.adminBody.__flBound){
        el.adminBody.__flBound = true;
        el.adminBody.addEventListener("click", async (event) => {
            const b = event.target.closest("[data-fl]"); if(!b) return;
            if(b.dataset.fl === "self"){ flSetAll(!flAllOn()); showToast(flAllOn() ? T("自分の全機能を オンにしました。") : T("自分の全機能を オフにしました。")); renderAdmin(); return; }
            b.disabled = true;
            try{
                const d = await requireClient().rpc("admin_decide_feature_off", {p_id:b.dataset.id, p_approve:b.dataset.fl === "ok"});
                if(d.error) throw d.error;
                showToast(b.dataset.fl === "ok" ? T("承認しました（本人は オフにできます）。") : T("却下しました（オンのままです）。"));
                renderAdmin(); if(typeof refreshAdminBadge === "function") refreshAdminBadge();
            }catch(error){ b.disabled = false; showToast(featError(error)); }
        });
    }
}

/** 「更新」ボタンを押した瞬間（＝画面をさわった直後）に呼ばれる：すべての機能スイッチをオンにそろえ、通知も1回の操作で オンにする。
 *  通知は、すでにオンの人には 何も聞かない。オフにしてよいと管理者に承認された人（are_push_optout）には 何もしない。 */
async function flOnUpdate(){
    try{ localStorage.setItem("are_fl_apply", "1"); }catch(_e){ /* なくてもよい */ }
    try{ flEnforce(); }catch(_e){ /* 次の起動で もういちど */ }
    try{
        if(!state.user || typeof pushState !== "function" || feat.push.sub) return;
        if(localStorage.getItem("are_push_optout_" + state.user.id)) return;
        if(pushState() !== "off") return;
        await pushEnable();    // 許可ずみなら 何も聞かず 登録だけ／まだなら この操作の中で 1回だけ たずねる
    }catch(_e){ /* 断られたときは 何もしない（ふだんの案内に まかせる） */ }
}

function initFeatLock(){
    registerTool("flk", onFeatLockAction);
    const me = document.getElementById("flMeButton");
    if(me){ me.addEventListener("click", () => runTool(flMeTap)); flPaintMe(); }
    const run = () => { flRefresh().catch(() => {}); };
    let fresh = false; try{ fresh = localStorage.getItem("are_fl_apply") === "1"; if(fresh) localStorage.removeItem("are_fl_apply"); }catch(_e){}
    setTimeout(run, fresh ? 500 : 1800);                     // 起動のあと、すべての機能が 準備できてから そろえる
    setTimeout(flEnforce, 6000);                              // 念のため もういちど
    setTimeout(flEnforce, 15000);                             // 区分の答えが おそかったときのため
    window.addEventListener("are-prefs-synced", () => setTimeout(flEnforce, 300));   // 別の端末の設定が 届いたあとも オンにもどす
    window.addEventListener("focus", () => setTimeout(run, 300));
    fl.timer = setInterval(() => { if(!document.hidden) run(); }, 120000);          // 管理者の 承認・却下を 2分ごとに 反映
    if(feat.timers) feat.timers.push(fl.timer);
}
