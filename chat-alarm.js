"use strict";
// ===== 通知の音（アラーム音）・毎朝7時のアラーム・未読のお知らせ =====
// ・通知の音は「アラーム音」（ピピピッ）。音量は小さめ（近所迷惑にならない程度）。スマホのマナーモード・音量ゼロのときは、もちろん鳴りません。
// ・音の出し分け（利用者の区分ごと。区分の名前は画面には来ないので、サーバーが返す quick の記号で見分けます）
//     友達（q3）＝アラームの音。いちばん大きい音量で 2回 鳴らす（Androidアプリでは、アラームの音量が小さいときは 最大にして鳴らす）
//     社員（q2）＝ふつうの音量（大きくも小さくもない）
//     管理者・家庭・その他＝いままでどおり（管理者・家庭はミュート／その他は小さめ）
//     ＋ 未読がたまるほど・日がたつほど、どの区分も だんだん大きく（chat-nag.js。管理者・家庭は対象外）
// ・管理者と「家庭」の人は、通知は ミュート（音なし・ポップアップだけ）。毎朝7時のアラームも 鳴らしません。
// ・毎朝7時：ARE を開いている間は、画面のポップアップ＋アラーム音。閉じている間は、サーバーからの通知（プッシュ）で知らせます
//   （サーバー側：cron「morning-alarm-push」＋ Edge Function「morning-push」。sql/morning_alarm_push_v1.sql）。
// ・未読があるとき：ARE を開いたとき／しばらくぶりに画面に戻ったとき、「未読が◯件あります」のポップアップを出します。
// ・ブラウザやOSの仕様で、閉じている間のプッシュ通知の「音」だけは、端末のふつうの通知音になります（Webアプリでは音を選べないため）。
//   そのかわり、ミュートの人には音もバイブも出さない通知（silent）にしています（sw.js）。

const al = {ctx:null, unreadAt:0, firstDone:false, backFlag:false, hiddenAt:0, timer:0, prefTimer:0, idleT:0, idleUntil:0};

/** 通知をミュートにする人か（管理者・家庭） */
function alMuted(){
    try{
        if(typeof feat !== "undefined" && feat.isAdmin) return true;
        const f = typeof segSt !== "undefined" && segSt.flags;
        if(f && (f.is_admin || f.quick === "q1" || f.restricted === true)) return true;
    }catch(_e){ /* 判断できなければ ミュートにしない */ }
    return false;
}

/** お試し（ゲスト）アカウントか（chat-guest.js が 判定したあと window.__areGuest に入れる） */
function alIsGuest(){
    try{ if(window.__areGuest === true) return true; if(window.__areGuest === false) return false; return !!state.user && localStorage.getItem("are_guest_" + state.user.id) === "1"; }catch(_e){ return false; }
}
// ===== バイブ（強）：デフォルトは オン。管理者・家庭は、なにがあっても オフ（ミュート通知）=====
//  友達＝バイブ（強）＋通知音（最大）／社員＝バイブ（強）＋通知音（ふつう）／お試し＝バイブ（強）＋通知音（最大）
function alVibOn(){ try{ return localStorage.getItem("are_vib_off") !== "1"; }catch(_e){ return true; } }
function alVibSet(on){ try{ if(on) localStorage.removeItem("are_vib_off"); else localStorage.setItem("are_vib_off", "1"); }catch(_e){} alSavePrefs(); }
const AL_VIB = {msg: [700, 150, 700, 150, 700], morning: [800, 200, 800, 200, 800, 200, 800, 200, 800], call: [800, 150, 800, 150, 800, 150, 800]};
function alVibrate(kind){
    if(alMuted() || !alVibOn()) return;
    try{ if(navigator.vibrate) navigator.vibrate(AL_VIB[kind] || AL_VIB.msg); }catch(_e){ /* バイブのない端末 */ }
}
/** 通話・着信のときだけ使う：音を「再生」あつかいに（Safari：audioSession）。ほかのアプリの音（YouTube など）は 止まる */
function alMaximize(){
    try{ if(navigator.audioSession && navigator.audioSession.type !== "playback") navigator.audioSession.type = "playback"; }catch(_e){}
}
// ===== 通知音は「ほかの音と まざる」あつかいで 鳴らす（2026-12-11）=====
//  ・iPhone で「再生」あつかい（playback）にすると、YouTube などの 動画や 音楽が 止まってしまうため、通知音では 使わない。
//  ・audioSession を「自動」（auto）に しておくと、Safari は 通知音（Web Audio）を「まざる」あつかい（ambient）に する
//    → 通知音は 鳴り、動画は 止まらない。ただし iPhone の 消音スイッチ（マナーモード）が オンのときは、通知音は 鳴らない
//    （ブラウザの しくみ上、「消音でも鳴る」と「ほかの音を 止めない」は 両方は できません）。
//  ・音の出口（AudioContext）は、鳴らすときだけ ひらき、鳴りおわったら 休ませる（suspend）。
//  ・通話中・着信中は さわらない（通話のほうが 大事なため）。audioSession が ない ブラウザ（Android など）では、何もしない。
function alInCall(){ try{ return typeof tel !== "undefined" && !!(tel.call || tel.incoming); }catch(_e){ return false; } }
function alMixMode(){
    try{ const s = navigator.audioSession; if(s && !alInCall() && s.type === "playback") s.type = "auto"; }catch(_e){}
}
/** sec 秒 たったら（鳴りおわったら）音の出口を 休ませる。ほかの音が もっと長く鳴る予定なら、そちらに あわせる */
function alIdleLater(sec){
    const until = Date.now() + Math.ceil(sec * 1000) + 300;
    if(al.idleT && al.idleUntil > until) return;
    clearTimeout(al.idleT); al.idleUntil = until;
    al.idleT = setTimeout(() => {
        al.idleT = 0;
        const c = al.ctx;
        try{
            if(c && c.state === "running" && typeof c.suspend === "function") c.suspend().then(alMixMode, alMixMode);
            else alMixMode();
        }catch(_e){ alMixMode(); }
    }, Math.max(0, until - Date.now()));
}
/** 通知音の種類：alarm＝友達 / normal＝社員 / keep＝いままでどおり（管理者・家庭・その他） */
function alTone(){
    try{
        if(alMuted()) return "keep";
        if(alIsGuest()) return "alarm";                  // お試しアカウント＝バイブ（強）＋通知音（最大）
        const f = typeof segSt !== "undefined" && segSt.flags;
        if(f && f.quick === "q3") return "alarm";
        if(f && f.quick === "q2") return "normal";
    }catch(_e){ /* 判断できなければ いままでどおり */ }
    return "keep";
}
/** 音の大きさ（WebAudio の gain）と 音色・回数 */
function alVoice(){
    const tone = alTone();
    let v;
    if(tone === "alarm") v = {peak: 1.0, type: "square", repeat: 2};
    else if(tone === "normal") v = {peak: 0.35, type: "sine", repeat: 1};
    else v = {peak: 0.16, type: "sine", repeat: 1};   // いままでどおり（小さめ）
    // 未読がたまるほど・日がたつほど、だんだん大きく（chat-nag.js。区分ごとの音量より小さくはならない。管理者・家庭は ミュートのまま）
    try{ if(typeof nagGain === "function") v.peak = Math.max(v.peak, nagGain()); }catch(_e){ /* 何もしない */ }
    return v;
}

function alCtx(){
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return null;
    alMixMode();
    if(!al.ctx){ try{ al.ctx = new AC(); }catch(_e){ return null; } }
    return al.ctx;
}
/** ピピピッ（アラーム音）。kind: "msg"＝みじかい（新着・未読） / "morning"＝朝のアラーム（長め）。ミュートの人は鳴らさない */
function alPlay(kind){
    if(alMuted()) return;
    if(typeof quietActive === "function" && quietActive()) return;   // しずかモード中は、鳴らさない・出さない
    alVibrate(kind === "morning" ? "morning" : "msg");
    try{
        const ctx = alCtx(); if(!ctx) return;
        const rp = ctx.state === "suspended" ? ctx.resume() : null;
        const t0 = ctx.currentTime + 0.03, vo = alVoice();
        // 1回分：高い音を ピ・ピ・ピ・ピッ と4つ
        const burst = (at) => [0, 0.2, 0.4, 0.6].forEach((dt, i) => {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = vo.type; o.frequency.value = i === 3 ? 1318 : 1046;
            const s = at + dt, e = s + 0.12;
            g.gain.setValueAtTime(0.0001, s);
            g.gain.exponentialRampToValueAtTime(vo.peak, s + 0.015);   // 音量：いままで 0.16（小さめ）／社員 0.35／友達 1.0（最大）
            g.gain.exponentialRampToValueAtTime(0.0001, e);
            o.connect(g); g.connect(ctx.destination);
            o.start(s); o.stop(e + 0.02);
        });
        if(kind === "morning"){ burst(t0); burst(t0 + 1.4); burst(t0 + 2.8); burst(t0 + 4.2); }
        else for(let k = 0; k < vo.repeat; k++) burst(t0 + k * 1.1);
        // 鳴りおわったら 音の出口を 休ませる（休んでいたときは、ひらきおわってから 数える）
        const idle = () => alIdleLater(kind === "morning" ? 5.2 : vo.repeat * 1.1 + 0.2);
        if(rp && rp.then) rp.then(idle, () => {}); else idle();
    }catch(_e){ /* 音が鳴らせない端末・まだ操作されていない画面では、そのまま黙る */ }
}

// ---------- 画面の上のポップアップ（新着と同じ見た目）----------
function alPopup(title, body, onClick, ms){
    try{
        if(nf.pop) nf.pop.remove();
        const pop = document.createElement("button");
        pop.type = "button"; pop.className = "nf-pop";
        pop.innerHTML = '<strong>' + escapeHtml(title) + '</strong><span>' + escapeHtml(body) + '</span>';
        pop.addEventListener("click", () => { pop.remove(); if(nf.pop === pop) nf.pop = null; if(onClick) onClick(); });
        document.body.appendChild(pop); nf.pop = pop;
        clearTimeout(nf.timer);
        nf.timer = setTimeout(() => { pop.remove(); if(nf.pop === pop) nf.pop = null; }, ms || 8000);
    }catch(_e){ /* 出せなくても続ける */ }
}
/** 画面を見ていないとき、サーバーのプッシュがオフの端末でだけ、ブラウザの通知も出す */
function alBrowserNotify(title, body, tag){
    if(typeof quietActive === "function" && quietActive()) return;   // しずかモード中は、鳴らさない・出さない
    try{
        let pushOn = false;
        try{ pushOn = typeof pushState === "function" && pushState() === "on"; }catch(_e){ pushOn = false; }
        if(pushOn || !("Notification" in window) || Notification.permission !== "granted" || !document.hidden) return;
        const n = new Notification(title, {body, tag, silent: alMuted(), icon:"icon-192.png"});
        n.onclick = () => { window.focus(); n.close(); };
    }catch(_e){ /* 通知できない端末 */ }
}

// ---------- 未読のお知らせ ----------
function alUnreadNotify(){
    if(typeof quietActive === "function" && quietActive()) return;   // しずかモード中は、鳴らさない・出さない
    const total = typeof nfTotal === "function" ? nfTotal() : 0;
    if(!total) return;
    const now = Date.now();
    if(now - al.unreadAt < 10 * 60 * 1000) return;   // 10分以内に出したばかりなら、重ねて出さない
    al.unreadAt = now;
    const first = Object.keys(feat.unread).filter((id) => feat.unread[id] > 0)[0];
    const msg = "未読のメッセージが " + total + " 件あります";
    alPopup("📨 未読があります", msg, () => { if(first && typeof nfOpenRoom === "function") nfOpenRoom(first); }, 9000);
    alPlay("msg");
    alBrowserNotify("ARE：未読があります", msg, "unread-summary");
}

// ---------- 毎朝7時のアラーム（ARE を開いているとき）----------
function alDay(){ const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
function alMorningKey(){ return "are_morning_" + (state.user ? state.user.id : ""); }
/** force：サーバーからの朝の通知を受け取ったとき（時間の判定は しない） */
function alMorningCheck(force){
    if(typeof quietActive === "function" && quietActive()) return;   // しずかモード中は、鳴らさない・出さない
    if(!state.user || alMuted()) return;
    const d = new Date(), mins = d.getHours() * 60 + d.getMinutes();
    if(!force && !(mins >= 420 && mins < 450)) return;   // 7:00〜7:29 のあいだだけ（それより遅く開いたときは 鳴らさない）
    let last = ""; try{ last = localStorage.getItem(alMorningKey()) || ""; }catch(_e){ /* 保存できなくても続ける */ }
    if(last === alDay()) return;   // きょうは もう知らせた
    try{ localStorage.setItem(alMorningKey(), alDay()); }catch(_e){ /* 何もしない */ }
    const total = typeof nfTotal === "function" ? nfTotal() : 0;
    const body = total ? "未読のメッセージが " + total + " 件あります。今日も いちにち よろしくね。" : "今日も ARE で、いいいちにちを！";
    alPopup("☀️ おはようございます（朝7時）", body, null, 15000);
    alPlay("morning");
    alBrowserNotify("☀️ おはようございます", body, "morning-alarm");
}

// ---------- ミュートかどうかを、サービスワーカー（閉じている間の通知）にも伝える ----------
function alSavePrefs(){
    try{
        if(!("caches" in window) || !state.user) return;
        const body = JSON.stringify({muted: alMuted(), vib: alVibOn(), tone: alTone(), at: Date.now(), quiet: (typeof quietCfg === "function" ? quietCfg() : null)});
        try{ if(window.AREAndroid && window.AREAndroid.setTone) window.AREAndroid.setTone(alMuted() ? "mute" : (alTone() === "keep" ? "" : alTone())); }catch(_e){ /* アプリでなければ 何もしない */ }
        caches.open("are-prefs").then((c) => c.put(new Request(new URL("are-prefs.json", location.href).href), new Response(body, {headers:{"Content-Type":"application/json"}}))).catch(() => {});
    }catch(_e){ /* 保存できなくても続ける */ }
}

function initAlarm(){
    // 音は「いちど画面を触ったあと」でないと鳴らせないので、最初のタッチ／クリックで準備しておく
    //  （準備だけして すぐ休ませる。「まざる」あつかいなので、このタッチで YouTube などは 止まらない）
    const unlock = () => { const c = alCtx(); if(c && c.state === "suspended") c.resume().catch(() => {}); alIdleLater(0.2); };
    ["pointerdown", "keydown", "touchstart"].forEach((t) => document.addEventListener(t, unlock, {once:true, passive:true}));

    // 新着メッセージのポップアップが出るとき、アラーム音も鳴らす（ミュートの人は鳴らない）
    if(typeof nfPopup === "function"){
        const origPopup = nfPopup;
        nfPopup = function(room, m){
            const r = origPopup.apply(this, arguments);
            try{ if(!(m && typeof nfSilencedSender === "function" && nfSilencedSender(m.sender_id))) alPlay("msg"); }catch(_e){ /* 何もしない */ }
            return r;
        };
    }
    // 未読の数え直しが終わったあと：開いた直後／しばらくぶりに戻ったときに、未読のお知らせを出す
    if(typeof nfRecount === "function"){
        const origRecount = nfRecount;
        nfRecount = async function(){
            const r = await origRecount.apply(this, arguments);
            try{
                if(!al.firstDone && (state.rooms || []).length){ al.firstDone = true; alUnreadNotify(); }
                else if(al.backFlag){ al.backFlag = false; alUnreadNotify(); }
            }catch(_e){ /* 何もしない */ }
            return r;
        };
    }
    document.addEventListener("visibilitychange", () => {
        if(document.hidden){ al.hiddenAt = Date.now(); return; }
        if(al.hiddenAt && Date.now() - al.hiddenAt > 5 * 60 * 1000) al.backFlag = true;   // 5分以上はなれていた
        alMorningCheck(false); alSavePrefs();
    });
    // 朝7時：20秒ごとに時刻を見る（ARE を開いている間だけ動く）
    al.timer = setInterval(() => alMorningCheck(false), 20000);
    feat.timers.push(al.timer);
    alMorningCheck(false);
    // サーバーからの朝の通知（プッシュ）が、開いている画面に届いたとき：ここでポップアップ＋音を出す
    try{
        if("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", (event) => {
            const d = event.data || {};
            if(d.type === "morning-alarm") alMorningCheck(true);
            else if(d.type === "alarm-sound") alPlay("msg");
        });
    }catch(_e){ /* 何もしない */ }
    // ミュートかどうかの記録（区分がわかるのは、起動して少しあと）
    alSavePrefs();
    [3000, 10000, 30000].forEach((ms) => setTimeout(alSavePrefs, ms));
    al.prefTimer = setInterval(alSavePrefs, 10 * 60 * 1000);
    feat.timers.push(al.prefTimer);
}
