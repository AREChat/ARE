"use strict";
// ===== すべての機能は 常にオン。オフにしたいときは、「すべて」か「一部」を選んで、管理者に申告（2026-12-19 改） =====
// ・マイページのボタンを押すと、次の画面で「すべて」「一部」を選びます。「すべて」は 今までどおり 一括、「一部」は 機能を（複数）えらんで オン／オフします。
// ・区分ごとの決まり：管理者・家族 … 申告なしで 自由に オン／オフ ／ 友達・社員 … 申告して 管理者が許可すれば オン／オフ ／ その他 … 何があっても 常にオン（オフにできない）。
// ・申告は 機能ごと（feature_key = 機能の k）または 一括（"all"）。サーバー側は 既存の feature_off_requests のまま（キーが自由なので 変更なし）。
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
const fl = {permit:"", permits:{}, sel:new Set(), admin:false, ready:false, timer:null, rr:null};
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
/** 区分「その他」か（管理者・家族ではない。何があっても すべての機能は オン） */
function flOther(){
    try{
        if(flExempt()) return false;
        const f = typeof segSt !== "undefined" && segSt.flags;
        if(f && !f.provisional) return !!(f.other || f.quick === "q4" || f.show_users === false);
    }catch(_e){ /* 判断できないときは「その他」ではない扱い */ }
    return false;
}
/** 一括でオフにしてよいか（管理者・家族、または 管理者に「承認」された人。「その他」は いつでも不可） */
function flOffOk(){ return flExempt() || (!flOther() && fl.permit === "approved"); }
/** この機能だけ オフにしてよいか（一括の承認、または その機能の承認） */
function flOkFor(k){ return flExempt() || (!flOther() && (fl.permit === "approved" || fl.permits[k] === "approved")); }
function flSafeOn(it){ try{ return !!it.on(); }catch(_e){ return true; } }
function flAllOn(){ return FL_ITEMS.every(flSafeOn); }
function flSetAll(v){ FL_ITEMS.forEach((it) => { try{ if(flSafeOn(it) !== v) it.set(v); }catch(_e){ /* 次の項目へ */ } }); }

/** サーバーから 自分の許可の状態を取る（取れないときは、前回の控え。控えもないときは「許可なし」） */
async function flLoadPermit(){
    try{
        const r = await requireClient().rpc("my_feature_permits");
        if(r.error) throw r.error;
        const map = {}; (r.data || []).forEach((x) => { map[x.feature_key] = x.status; });
        fl.permits = map; fl.permit = map[FL_ALL] || ""; fl.ready = true;
        try{ localStorage.setItem(flKey(), JSON.stringify(map)); }catch(_e){ /* 控えは なくても よい */ }
    }catch(_e){
        if(!fl.ready){
            try{
                const raw = localStorage.getItem(flKey()) || "";
                const m = raw.charAt(0) === "{" ? JSON.parse(raw) : (raw ? {all:raw} : {});   // 古い控え（文字だけ）も読める
                fl.permits = m; fl.permit = m[FL_ALL] || "";
            }catch(_e2){ /* 控えなし */ }
        }
    }
}

/** すべての機能スイッチを オンに そろえる（管理者・オフを承認された人は そのまま） */
function flEnforce(){
    if(!flKnown() || flExempt()) return 0;
    let n = 0;
    FL_ITEMS.forEach((it) => { if(!flOkFor(it.k) && !flSafeOn(it)){ try{ it.set(true); n++; }catch(_e){ /* 次のときに もういちど */ } } });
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

function flLabelOf(k){ if(k === FL_ALL) return T("すべての機能"); const it = FL_ITEMS.find((x) => x.k === k); return it ? T(it.label) : k; }
function flPermitText(st){ return st === "approved" ? T("✅ オフにできます（承認ずみ）") : st === "pending" ? T("⏳ 申請中") : st === "rejected" ? T("🚫 却下（オンのまま）") : ""; }
function flBackBtn(){ return '<button type="button" class="button-secondary" data-t="flk:home">' + T("← もどる") + '</button>'; }

/** 1つ目の画面：「すべて」か「一部」を選ぶ */
function openFeatLock(){
    const on = flAllOn(), other = flOther();
    const head = toolHead(T("🔒 機能のオン・オフ（申告）"), T("すべての機能は 常にオンです。オフにしたいときは「すべて」か「一部」を選んでください。"));
    const stat = '<div class="admin-card"><b>' + (on ? T("いま：すべての機能が オン") : T("いま：オフの機能があります")) + '</b></div>';
    if(other){
        openSheet(head + stat + '<div class="admin-card">' + T("あなたの区分では、すべての機能が 常にオンです（オフにはできません）。") + '</div>' + toolClose());
    }else{
        const who = flExempt() ? T("あなたは 申告なしで 自由に オン／オフできます。") : T("オフにするには、管理者に申告して 許可（承認）をもらいます。");
        openSheet(head + stat + '<div class="meta">' + who + '</div>' +
            '<div class="row"><button type="button" class="button" data-t="flk:all">' + T("すべて") + '</button>' +
            '<button type="button" class="button" data-t="flk:part">' + T("一部") + '</button></div>' + toolClose());
    }
    flLoadPermit().then(flPaintMe);
}

/** 「すべて」の画面（今までどおり：すべてを まとめて オン／オフ、または まとめて申告） */
function openFeatLockAll(){
    const exempt = flOffOk(), on = flAllOn(), st = fl.permit;
    const body = exempt
        ? '<div class="row"><button type="button" class="button" data-t="flk:toggle">' + (on ? T("⏻ すべての機能を オフにする") : T("⏻ すべての機能を オンにする")) + '</button></div>'
        : (flStatusText() ? '<div class="admin-card">' + flStatusText() + '</div>' : "") +
          (st === "pending" ? "" : '<div class="row"><button type="button" class="button" data-t="flk:req">' + T("📨 管理者に すべての機能の オフを申請する") + '</button></div>');
    openSheet(toolHead(T("🔒 機能のオン・オフ（すべて）"), T("すべての機能を まとめて オン／オフします。")) +
        '<div class="admin-card"><b>' + (on ? T("いま：すべての機能が オン") : T("いま：オフの機能があります")) + '</b></div>' + body + toolClose(flBackBtn()));
    flLoadPermit().then(flPaintMe);
}

/** 「一部」の画面：機能を（複数）えらんで オン／オフ。承認が いる区分は、えらんだ機能を 管理者に申告 */
function openFeatLockPart(){
    const free = flExempt();
    const rows = FL_ITEMS.map((it) => {
        const sel = fl.sel.has(it.k), on = flSafeOn(it);
        const st = free ? "" : (fl.permit === "approved" ? "approved" : (fl.permits[it.k] || ""));
        const note = [on ? T("オン") : T("オフ"), flPermitText(st)].filter(Boolean).join(" ・ ");
        return '<button type="button" class="' + (sel ? "button" : "button-secondary") + '" style="display:block;width:100%;text-align:left;margin:4px 0" data-t="flk:pick" data-k="' + escapeHtml(it.k) + '" aria-pressed="' + (sel ? "true" : "false") + '">' +
            (sel ? "☑ " : "☐ ") + escapeHtml(T(it.label)) + '<span class="meta" style="display:block">' + escapeHtml(note) + '</span></button>';
    }).join("");
    const n = fl.sel.size;
    const acts = free
        ? '<div class="row"><button type="button" class="button" data-t="flk:poff"' + (n ? "" : " disabled") + '>' + T("選んだ機能を オフにする") + '</button>' +
          '<button type="button" class="button" data-t="flk:pon"' + (n ? "" : " disabled") + '>' + T("選んだ機能を オンにする") + '</button></div>'
        : '<div class="row"><button type="button" class="button" data-t="flk:poff"' + (n ? "" : " disabled") + '>' + T("選んだ機能を オフにする（承認ずみのもの）") + '</button>' +
          '<button type="button" class="button" data-t="flk:preq"' + (n ? "" : " disabled") + '>' + T("📨 選んだ機能の オフを 管理者に申請する") + '</button>' +
          '<button type="button" class="button" data-t="flk:pon"' + (n ? "" : " disabled") + '>' + T("選んだ機能を オンにする") + '</button></div>';
    openSheet(toolHead(T("🔒 機能のオン・オフ（一部）"), T("機能を えらんで（いくつでも）オン／オフします。")) +
        '<div class="row"><button type="button" class="button-secondary" data-t="flk:selall">' + T("ぜんぶ えらぶ") + '</button><button type="button" class="button-secondary" data-t="flk:selnone">' + T("えらびなおす") + '</button></div>' +
        '<div>' + rows + '</div>' + acts + toolClose(flBackBtn()));
    flLoadPermit().then(flPaintMe);
}

/** マイページのボタン：1回タップで、次の画面（すべて／一部）が ひらく */
function flPaintMe(){
    const b = document.getElementById("flMeButton"); if(!b) return;
    const on = flAllOn(), pend = fl.permit === "pending" || Object.keys(fl.permits).some((k) => fl.permits[k] === "pending");
    b.textContent = flOffOk() ? (on ? T("🔒 機能オフ申告") : T("🔓 機能を すべてオンにする"))
        : pend ? T("⏳ 機能のオフを 申請中") : T("🔒 機能オフ申告");
}
async function flMeTap(){ fl.sel.clear(); openFeatLock(); }

async function flRequest(keys){
    const res = {approved:0, pending:0};
    for(const k of keys){
        const r = await requireClient().rpc("request_feature_off", {p_key:k, p_reason:null});
        if(r.error) throw r.error;
        const st = r.data === "approved" ? "approved" : "pending";
        fl.permits[k] = st; if(k === FL_ALL) fl.permit = st; res[st]++;
    }
    try{ localStorage.setItem(flKey(), JSON.stringify(fl.permits)); }catch(_e){}
    return res;
}
function flReqError(error){ return typeof isMissingBackend === "function" && isMissingBackend(error) ? T("この機能は 準備中です（サーバー側の準備ができていません）。") : featError(error); }

async function onFeatLockAction(action, node){
    if(action === "home"){ openFeatLock(); return; }
    if(action === "all"){ openFeatLockAll(); return; }
    if(action === "part"){ openFeatLockPart(); return; }
    if(action === "pick"){ const k = node && node.dataset ? node.dataset.k : ""; if(k){ if(fl.sel.has(k)) fl.sel.delete(k); else fl.sel.add(k); } openFeatLockPart(); return; }
    if(action === "selall"){ FL_ITEMS.forEach((it) => fl.sel.add(it.k)); openFeatLockPart(); return; }
    if(action === "selnone"){ fl.sel.clear(); openFeatLockPart(); return; }
    if(action === "pon"){
        const ks = [...fl.sel]; if(!ks.length) return;
        FL_ITEMS.forEach((it) => { if(ks.includes(it.k) && !flSafeOn(it)){ try{ it.set(true); }catch(_e){ /* 次へ */ } } });
        showToast(T("選んだ機能を オンにしました。")); openFeatLockPart(); flPaintMe(); return;
    }
    if(action === "poff"){
        const ks = [...fl.sel]; if(!ks.length) return;
        if(flOther()){ showToast(T("あなたの区分では、機能は 常にオンです。")); return; }
        const ok = ks.filter((k) => flOkFor(k)), ng = ks.filter((k) => !flOkFor(k));
        FL_ITEMS.forEach((it) => { if(ok.includes(it.k) && flSafeOn(it)){ try{ it.set(false); }catch(_e){ /* 次へ */ } } });
        showToast(ng.length ? T("承認ずみの {n}個を オフにしました。ほかは 管理者への申請が いります。", {n:ok.length}) : T("選んだ機能を オフにしました。"));
        openFeatLockPart(); flPaintMe(); return;
    }
    if(action === "preq"){
        const ks = [...fl.sel].filter((k) => !flOkFor(k) && fl.permits[k] !== "pending");
        if(!ks.length){ showToast(T("申請できる機能が ありません（承認ずみ・申請中のものは 除きます）。")); return; }
        node.disabled = true;
        try{ await flRequest(ks); showToast(T("{n}個の機能の オフを 申請しました。管理者の返事を おまちください。", {n:ks.length})); openFeatLockPart(); flPaintMe(); }
        catch(error){ node.disabled = false; showToast(flReqError(error)); }
        return;
    }
    if(action === "toggle"){
        if(!flOffOk()){ openFeatLockAll(); return; }
        flSetAll(!flAllOn());
        showToast(flAllOn() ? T("自分の全機能を オンにしました。") : T("自分の全機能を オフにしました。"));
        openFeatLockAll(); flPaintMe();
        return;
    }
    if(action === "req"){
        if(flOther()) return;
        node.disabled = true;
        try{
            const r = await flRequest([FL_ALL]);
            showToast(r.approved ? T("すでに 承認されています。オフにできます。") : T("申請しました。管理者の返事を おまちください。"));
            openFeatLockAll(); flPaintMe();
        }catch(error){ node.disabled = false; showToast(flReqError(error)); }
    }
}

// ---------- 管理者画面：オフ申請の 承認／却下 ＋ 自分のスイッチの 自動切りかえ ----------
async function renderAdminFeatOff(client){
    const r = await client.rpc("admin_list_feature_off_requests", {p_limit:200});
    if(r.error) throw r.error;
    const rows = (r.data || []), pend = rows.filter((x) => x.status === "pending"), done = rows.filter((x) => x.status !== "pending");
    const card = (x) => '<div class="admin-card"><b>' + escapeHtml(x.user_name || T("ユーザー")) + '</b> ・ ' + escapeHtml(flLabelOf(x.feature_key)) + '<div class="meta">' + escapeHtml(formatDate(x.created_at)) + (x.reason ? " ・ " + T("理由：{r}", {r:escapeHtml(x.reason)}) : "") +
        (x.status === "pending" ? "" : " ・ " + (x.status === "approved" ? T("✅ 承認ずみ（本人は オフにできます）") : T("🚫 却下ずみ（オンのまま）"))) + '</div>' +
        '<div class="row">' + (x.status === "approved" ? "" : '<button type="button" class="button" data-fl="ok" data-id="' + escapeHtml(x.id) + '">' + T("承認する") + '</button>') +
        (x.status === "rejected" ? "" : '<button type="button" class="button-secondary" data-fl="no" data-id="' + escapeHtml(x.id) + '">' + (x.status === "approved" ? T("取り消す（却下）") : T("却下する")) + '</button>') + '</div></div>';
    const allOn = flAllOn();
    el.adminBody.innerHTML =
        '<div class="admin-card"><b>' + T("🔁 自分（管理者）の機能スイッチ") + '</b><div class="meta">' + T("管理者は、自分のスイッチを いつでも 自由にオン／オフできます。いまは {s}。ボタンを押すと、自分の全スイッチを いっぺんに 切りかえます。", {s:allOn ? T("すべて オン") : T("オフの機能があります")}) + '</div>' +
        '<div class="row"><button type="button" class="button" data-fl="self">' + (allOn ? T("⏻ 自分の全機能を オフにする") : T("⏻ 自分の全機能を オンにする")) + '</button></div></div>' +
        '<div class="admin-card"><b>' + T("📨 オフ申請（承認待ち {n}件）", {n:pend.length}) + '</b><div class="meta">' + T("ユーザーが「すべての機能」または「一部の機能」の オフを申告したものです。承認すると、そのユーザーだけ オフにできます。") + '</div></div>' +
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
