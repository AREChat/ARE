"use strict";
// ===== すべての機能は 常にオン／オフにしたいときは 管理者に申告 =====
// ・ここに並べた「機能スイッチ」は、既存ユーザー・新規ユーザーに関係なく、アプリを更新したあと（更新ボタンのあと）すべて オンにそろう。
// ・本人がオフにしようとすると 止めて、「管理者にオフ申請」を出せる案内を出す。管理者が「承認」したスイッチだけ、本人がオフにできる。「却下」すると オンのまま。
// ・管理者は 自分のスイッチを いつでも自由に オン／オフできる（管理者画面の「機能オフ申請」に、全部を自動で切りかえるボタンがある）。
// ・サーバー側：sql/feature_lock_v1.sql（feature_off_requests）。通知の オン／オフは これとは別に、これまでどおり 管理者の許可が いる（push_off_permits）。
// ・入れていないもの：見た目を変える もの（やさしい表示・高コントラスト）、位置情報の共有、確認なしで すぐ送る、パスワードの表示 など、
//   「オンにすると 危ない・ふつうは オフで ありたい」スイッチは、常時オンの 対象にしません。

const FL_ITEMS = [
    {k:"tel", label:"着信を受ける", kind:"btn", sel:"#telSetItem",
        on:() => typeof tel !== "undefined" ? !!tel.on : true, set:(v) => { if(v && typeof telSetOn === "function") telSetOn(true); }},
    {k:"lkv", label:"動画リンクの自動再生", kind:"btn", sel:"#lkvSetItem",
        on:() => typeof lkvAutoSetting === "function" ? lkvAutoSetting() : true, set:(v) => { try{ localStorage.setItem(LKV_KEY, v ? "1" : "0"); }catch(_e){} if(typeof lkvPaintSetting === "function") lkvPaintSetting(); }},
    {k:"lkvfile", label:"ファイルのプレビュー", kind:"btn", sel:"#lkvFileItem",
        on:() => typeof lkvFileOn === "function" ? lkvFileOn() : true, set:(v) => { try{ localStorage.setItem(LKV_FILE_KEY, v ? "1" : "0"); }catch(_e){} if(typeof lkvPaintFile === "function") lkvPaintFile(); }},
    {k:"vib", label:"通知・着信のバイブ", kind:"chk", sel:'[data-t="push:vib"]',
        on:() => typeof alVibOn === "function" ? alVibOn() : true, set:(v) => { if(typeof alVibSet === "function") alVibSet(v); }},
    {k:"smart", label:"スマート返信（返信の候補）", kind:"chk", sel:'[data-t="ai:smart"]',
        on:() => !(feat.ai && feat.ai.smart === false), set:(v) => { if(feat.ai) feat.ai.smart = v; try{ localStorage.setItem("are_smart", v ? "1" : "0"); }catch(_e){} }},
    {k:"sg", label:"予測変換", kind:"chk", sel:"#sgOn",
        on:() => { try{ return !!sgLoad().on; }catch(_e){ return true; } }, set:(v) => { try{ const d = sgLoad(); d.on = v; sgSave(); }catch(_e){} }},
    {k:"sgimp", label:"検索履歴を予測変換に使う", kind:"chk", sel:"#sgUseImp",
        on:() => { try{ return !!sgLoad().useImp; }catch(_e){ return true; } }, set:(v) => { try{ const d = sgLoad(); d.useImp = v; sgSave(); }catch(_e){} }},
    {k:"install", label:"アプリ化ボタンの表示", kind:"chk", sel:'[data-t="pf:install"]',
        on:() => prefGet("are_show_install", "1") === "1", set:(v) => { prefSet("are_show_install", v ? "1" : "0"); if(typeof hdrInstallPaint === "function") hdrInstallPaint(); }},
    {k:"pww", label:"雨・雪の日の朝のお知らせ", kind:"chk", sel:'[data-t="pw:weather"]',
        on:() => { try{ return !!pwInfoCfg().weather; }catch(_e){ return true; } }, set:(v) => { try{ const st = pwInfoCfg(); st.weather = v; st.wSet = 1; pwInfoSave(st); }catch(_e){} }},
    {k:"pwt", label:"電車の遅れ・運転の乱れのお知らせ", kind:"chk", sel:'[data-t="pw:transit"]',
        on:() => { try{ return !!pwInfoCfg().transit; }catch(_e){ return true; } }, set:(v) => { try{ const st = pwInfoCfg(); st.transit = v; st.tSet = 1; pwInfoSave(st); }catch(_e){} }},
    {k:"dg", label:"週刊ダイジェストのお知らせ", kind:"chk", sel:'[data-t="dg:notify"]',
        on:() => { try{ return !((cfRead("digest", {}) || {}).off); }catch(_e){ return true; } }, set:(v) => { try{ const s = cfRead("digest", {}) || {}; s.off = !v; cfWrite("digest", s); }catch(_e){} }}
];
const FL_SEL = FL_ITEMS.map((i) => i.sel).join(",");
const fl = {permits:{}, admin:false, ready:false, timer:null, tries:0};

function flKey(){ return "are_fl_permits_" + (state.user ? state.user.id : "x"); }
function flItem(node){ return FL_ITEMS.find((it) => node.matches && node.matches(it.sel)); }
function flOffOk(it){ return fl.admin || feat.isAdmin === true || fl.permits[it.k] === "approved"; }
function flSafeOn(it){ try{ return !!it.on(); }catch(_e){ return true; } }

/** サーバーから 自分の許可の状態を取る（取れないときは、前回の控え。控えもないときは「許可なし」） */
async function flLoadPermits(){
    try{
        const r = await requireClient().rpc("my_feature_permits");
        if(r.error) throw r.error;
        const m = {}; (r.data || []).forEach((x) => { m[x.feature_key] = x.status; });
        fl.permits = m; fl.ready = true;
        try{ localStorage.setItem(flKey(), JSON.stringify(m)); }catch(_e){ /* 控えは なくても よい */ }
    }catch(_e){
        if(!fl.ready){ try{ const c = JSON.parse(localStorage.getItem(flKey()) || "null"); if(c && typeof c === "object") fl.permits = c; }catch(_e2){ /* 控えなし */ } }
    }
}

/** すべての機能スイッチを オンに そろえる（管理者・オフを承認された項目は そのまま） */
function flEnforce(){
    if(fl.admin || feat.isAdmin === true) return 0;
    let n = 0;
    FL_ITEMS.forEach((it) => {
        if(flOffOk(it)) return;
        if(!flSafeOn(it)){ try{ it.set(true); n++; }catch(_e){ /* 次のときに もういちど */ } }
    });
    return n;
}

async function flRefresh(){
    try{ const a = await requireClient().rpc("is_current_user_admin"); fl.admin = a.data === true; }catch(_e){ fl.admin = feat.isAdmin === true; }
    await flLoadPermits();
    flEnforce();
}

function flAskHtml(it){
    const st = fl.permits[it.k], lab = T(it.label);
    return toolHead(T("🔒 「{f}」は 常にオンです", {f:escapeHtml(lab)}), T("すべての機能は、はじめから 常にオンになっています。オフにしたいときは、管理者に申告してください（管理者が承認すると、オフにできます）。")) +
        '<div class="admin-card">' + (st === "pending" ? T("⏳ 申請ずみです。管理者の返事を まっています。") : st === "rejected" ? T("🚫 前回は 却下されました。もういちど 申請できます。") : T("オフの申請は、まだ 出していません。")) + '</div>' +
        (st === "pending" ? "" : '<label for="flReason">' + T("理由（かんたんに・200文字まで）") + '</label><input id="flReason" type="text" maxlength="200" autocomplete="off"><div class="row"><button type="button" class="button" data-t="fl:req" data-k="' + escapeHtml(it.k) + '">' + T("📨 管理者に オフを申請する") + '</button></div>') +
        '<div class="row"><button type="button" class="button-secondary" data-pm="close">' + T("閉じる") + '</button><button type="button" class="button-secondary" data-t="fl:list">' + T("機能の一覧") + '</button></div>';
}

document.addEventListener("click", (event) => {
    const node = event.target && event.target.closest ? event.target.closest(FL_SEL) : null;
    if(!node) return;
    const it = flItem(node); if(!it) return;
    if(flOffOk(it)) return;
    // この押しかたで オフになるか？（ボタンは いまの状態の 逆／チェックは 押したあとの 状態）
    const willBeOn = it.kind === "btn" ? !flSafeOn(it) : (it.inv ? !node.checked : !!node.checked);
    if(willBeOn) return;                      // オンにするのは いつでも できる
    event.preventDefault(); event.stopImmediatePropagation();
    if(it.kind === "chk") node.checked = !it.inv;   // 見た目も もとの（オンの）まま
    openSheet(flAskHtml(it));
}, true);

function openFeatLock(){
    fl.admin = fl.admin || feat.isAdmin === true;
    const rows = FL_ITEMS.map((it) => {
        const on = flSafeOn(it), st = fl.permits[it.k], free = flOffOk(it);
        const note = fl.admin || feat.isAdmin ? T("管理者は 自由に オン／オフできます") : st === "approved" ? T("✅ オフが 承認されています（オフにできます）") : st === "pending" ? T("⏳ オフを 申請中") : st === "rejected" ? T("🚫 却下（オンのまま）") : T("常にオン");
        return '<div class="admin-card"><b>' + (on ? "🟢" : "⚪") + " " + escapeHtml(T(it.label)) + '</b><div class="meta">' + T("いま：{s}　／　{n}", {s:on ? T("オン") : T("オフ"), n:note}) + '</div>' +
            (free || st === "pending" ? "" : '<div class="row"><button type="button" class="button-secondary" data-t="fl:ask" data-k="' + escapeHtml(it.k) + '">' + T("オフにしたい（管理者に申告）") + '</button></div>') + '</div>';
    }).join("");
    openSheet(toolHead(T("🔒 機能のオン・オフ（申告）"), T("すべての機能は 常にオンです。オフにしたい機能は、管理者に申告して、承認されたものだけ オフにできます。")) + rows + toolClose());
    flLoadPermits();
}

async function onFeatLockAction(action, node){
    if(action === "list") return openFeatLock();
    const it = FL_ITEMS.find((x) => x.k === (node && node.dataset ? node.dataset.k : ""));
    if(!it) return;
    if(action === "ask"){ openSheet(flAskHtml(it)); return; }
    if(action === "req"){
        const reason = ((document.getElementById("flReason") || {}).value || "").trim();
        node.disabled = true;
        try{
            const r = await requireClient().rpc("request_feature_off", {p_key:it.k, p_reason:reason || null});
            if(r.error) throw r.error;
            fl.permits[it.k] = r.data === "approved" ? "approved" : "pending";
            try{ localStorage.setItem(flKey(), JSON.stringify(fl.permits)); }catch(_e){}
            showToast(r.data === "approved" ? T("すでに 承認されています。オフにできます。") : T("申請しました。管理者の返事を おまちください。"));
            closeSheet();
        }catch(error){ node.disabled = false; showToast(typeof isMissingBackend === "function" && isMissingBackend(error) ? T("この機能は 準備中です（サーバー側の準備ができていません）。") : featError(error)); }
    }
}

// ---------- 管理者画面：オフ申請の 承認／却下 ＋ 自分のスイッチの 自動切りかえ ----------
function flAdminAllOn(){ return FL_ITEMS.every((it) => flSafeOn(it)); }
function flAdminSetAll(v){ FL_ITEMS.forEach((it) => { try{ if(flSafeOn(it) !== v) it.set(v); }catch(_e){ /* 次の項目へ */ } }); }

async function renderAdminFeatOff(client){
    const r = await client.rpc("admin_list_feature_off_requests", {p_limit:200});
    if(r.error) throw r.error;
    const labelOf = (k) => T((FL_ITEMS.find((x) => x.k === k) || {label:k}).label);
    const rows = r.data || [], pend = rows.filter((x) => x.status === "pending"), done = rows.filter((x) => x.status !== "pending");
    const card = (x) => '<div class="admin-card"><b>' + escapeHtml(x.user_name || T("ユーザー")) + '</b> ・ ' + escapeHtml(labelOf(x.feature_key)) + '<div class="meta">' + escapeHtml(formatDate(x.created_at)) + (x.reason ? " ・ " + T("理由：{r}", {r:escapeHtml(x.reason)}) : "") +
        (x.status === "pending" ? "" : " ・ " + (x.status === "approved" ? T("✅ 承認ずみ（本人は オフにできます）") : T("🚫 却下ずみ（オンのまま）"))) + '</div>' +
        '<div class="row">' + (x.status === "approved" ? "" : '<button type="button" class="button" data-fl="ok" data-id="' + escapeHtml(x.id) + '">' + T("承認する") + '</button>') +
        (x.status === "rejected" ? "" : '<button type="button" class="button-secondary" data-fl="no" data-id="' + escapeHtml(x.id) + '">' + (x.status === "approved" ? T("取り消す（却下）") : T("却下する")) + '</button>') + '</div></div>';
    const allOn = flAdminAllOn();
    el.adminBody.innerHTML =
        '<div class="admin-card"><b>' + T("🔁 自分（管理者）の機能スイッチ") + '</b><div class="meta">' + T("管理者は、自分のスイッチを いつでも 自由にオン／オフできます。いまは {s}。ボタンを押すと、自分の全スイッチを いっぺんに 切りかえます。", {s:allOn ? T("すべて オン") : T("オフの機能があります")}) + '</div>' +
        '<div class="row"><button type="button" class="button" data-fl="self">' + (allOn ? T("⏻ 自分の全機能を オフにする") : T("⏻ 自分の全機能を オンにする")) + '</button></div></div>' +
        '<div class="admin-card"><b>' + T("📨 オフ申請（承認待ち {n}件）", {n:pend.length}) + '</b><div class="meta">' + T("ユーザーが「この機能をオフにしたい」と申告したものです。承認すると、そのユーザーだけ その機能を オフにできます。") + '</div></div>' +
        (pend.length ? pend.map(card).join("") : '<div class="empty-list">' + T("承認待ちの申請は ありません。") + '</div>') +
        (done.length ? '<div class="meta" style="margin:10px 0 4px">' + T("これまでの 判断") + '</div>' + done.map(card).join("") : "");
    if(!el.adminBody.__flBound){
        el.adminBody.__flBound = true;
        el.adminBody.addEventListener("click", async (event) => {
            const b = event.target.closest("[data-fl]"); if(!b) return;
            if(b.dataset.fl === "self"){ flAdminSetAll(!flAdminAllOn()); showToast(flAdminAllOn() ? T("自分の全機能を オンにしました。") : T("自分の全機能を オフにしました。")); renderAdmin(); return; }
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

/** 「更新」ボタンを押した瞬間（＝画面をさわった直後）に呼ばれる：すべての機能スイッチをオンにそろえ、通知も 1回の操作で オンにする。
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
    registerTool("fl", onFeatLockAction);
    const run = () => { flRefresh().catch(() => {}); };
    let fresh = false; try{ fresh = localStorage.getItem("are_fl_apply") === "1"; if(fresh) localStorage.removeItem("are_fl_apply"); }catch(_e){}
    setTimeout(run, fresh ? 500 : 1800);                                   // 起動のあと、すべての機能が 準備できてから そろえる
    setTimeout(flEnforce, 6000);                              // 念のため もういちど
    window.addEventListener("are-prefs-synced", () => setTimeout(flEnforce, 300));   // 別の端末の設定が 届いたあとも オンにもどす
    window.addEventListener("focus", () => setTimeout(run, 300));
    fl.timer = setInterval(() => { if(!document.hidden) run(); }, 120000);          // 管理者の 承認・却下を 2分ごとに 反映
    feat.timers && feat.timers.push(fl.timer);
}
