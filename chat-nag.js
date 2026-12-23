"use strict";
// ===== 未読の催促（音を だんだん大きく／1週間をこえたら 5分ごとに催促） =====
// ・対象：管理者・家庭の人を のぞく全員（その他・社員・友達）。管理者・家庭の人は、今までどおり ミュート（鳴らさない）。
// ・未読が ふえるほど、日がたつほど、新着のアラーム音を だんだん大きくします（強さ 0〜5）。
//     強さ 0・1＝その区分の ふだんの音 ／ 2＝少し大きく ／ 3＝大きく ／ 4＝かなり大きく ／ 5＝いちばん大きく（最大）
//     （友達は もともと最大です。社員・その他は、強さが上がるほど 最大に近づきます）
//     未読の件数：1〜2件＝1 ／ 3〜5件＝2 ／ 6〜9件＝3 ／ 10〜19件＝4 ／ 20件以上＝5
//     いちばん古い未読から：〜1日＝1 ／ 2日＝2 ／ 4日＝3 ／ 7日＝4 ／ 14日＝5   （どちらか強いほう）
// ・いちばん古い未読が 7日（1週間）をこえたら：5分ごとに、ポップアップで「未読件数があります 今すぐ確認しましょう」と出し、
//   アラーム音・着信音・通知音を ぜんぶ鳴らし、強いバイブ（ふるえ）も 出します。読むと とまります。
// ・ARE を閉じている間は、サーバーから 5分ごとに プッシュ（Edge Function「nag-push」＋ cron「nag-push-5min」。sql/unread_nag_v1.sql）。
//   ※ 閉じている間の「音」は、ブラウザやスマホの決まりで、端末のふつうの通知音になります（強いバイブは 出ます）。
// ・友達・社員の区分（2026-12-23）：「待機中（5分以上さわっていない）」か「1日以上の未読」があるあいだ、1時間ごとに、
//   ポップアップを出しなおして、アラーム音を いちばん大きく鳴らします。さわって 待機中でなくなり、古い未読も なくなれば とまります。
//   閉じている間は、サーバーから 1時間ごとの通知（1日以上の未読がある人。sql/nag_hourly_v1.sql）。
// ・Supabase への負荷：この画面は、新しく問い合わせません（未読を数えるときの結果を、そのまま使います）。

const nag = {lastAt:0, timer:0, hourAt:0};
const NAG_HOUR = 60 * 60 * 1000;           // 友達・社員の催促の間隔：1時間
const NAG_EVERY = 5 * 60 * 1000;          // 催促の間隔：5分
const NAG_WEEK_DAYS = 7;                  // 催促をはじめる：いちばん古い未読が 7日をこえたら
const NAG_GAIN = [0.16, 0.16, 0.3, 0.45, 0.65, 1.0];   // 強さ 0〜5 のときの、アラーム音の大きさ（0.16 が、今までの大きさ）
const NAG_VIBE = [800, 200, 800, 200, 800, 200, 800, 200, 800];   // 強いバイブ

/** 催促の対象か（管理者・家庭の人は のぞく） */
function nagOn(){ try{ return !!state.user && !alMuted(); }catch(_e){ return false; } }

/** いちばん古い未読から 何日たったか（わからなければ 0） */
function nagOldestDays(){
    const o = typeof nf !== "undefined" ? nf.oldest : "";
    if(!o) return 0;
    const t = Date.parse(o);
    return isNaN(t) ? 0 : Math.max(0, (Date.now() - t) / 86400000);
}

/** 強さ 0〜5（未読の件数と、古さの、強いほう） */
function nagLevel(n, days){
    n = n == null ? (typeof nfTotal === "function" ? nfTotal() : 0) : n;
    days = days == null ? nagOldestDays() : days;
    if(!n) return 0;
    const byCount = n >= 20 ? 5 : n >= 10 ? 4 : n >= 6 ? 3 : n >= 3 ? 2 : 1;
    const byDays = days >= 14 ? 5 : days >= 7 ? 4 : days >= 4 ? 3 : days >= 2 ? 2 : 1;
    return Math.max(byCount, byDays);
}

/** アラーム音の大きさ（chat-alarm.js の alPlay が使う）。対象でない人は いつもの 0.16 */
function nagGain(){
    if(!nagOn()) return NAG_GAIN[1];
    return NAG_GAIN[nagLevel()] || NAG_GAIN[1];
}

/** アラーム音・着信音・通知音を ぜんぶ、つづけて鳴らす（約8秒）＋ 強いバイブ。音の大きさは 端末の音量にもよる */
function nagBlast(max){
    try{ if(navigator.vibrate && (typeof alVibOn !== "function" || alVibOn())) navigator.vibrate(NAG_VIBE); }catch(_e){ /* バイブが ない端末 */ }   // 設定で バイブを切っている人は ふるえない
    try{
        const ctx = alCtx(); if(!ctx) return;
        const rp = ctx.state === "suspended" ? ctx.resume() : null;
        const t0 = ctx.currentTime + 0.05;
        const tone = (freq, at, dur, vol, wave) => {
            const o = ctx.createOscillator(), g = ctx.createGain(), s = t0 + at, e = s + dur;
            o.type = wave || "sine"; o.frequency.value = freq;
            g.gain.setValueAtTime(0.0001, s);
            const top = max ? 1.0 : vol;   // max：いちばん大きく
            g.gain.exponentialRampToValueAtTime(top, s + 0.015);
            g.gain.setValueAtTime(top, Math.max(s + 0.02, e - 0.03));
            g.gain.exponentialRampToValueAtTime(0.0001, e);
            o.connect(g); g.connect(ctx.destination); o.start(s); o.stop(e + 0.02);
        };
        // ① 通知音（ポーン・ポーン）
        tone(880, 0, 0.22, 0.8); tone(1319, 0.25, 0.3, 0.8);
        // ② 着信音（リリリリ…：高低2つの音を すばやく6回）
        for(let i = 0; i < 6; i++){ const o = 0.9 + i * 0.2; tone(1319, o, 0.11, 0.45, "square"); tone(988, o + 0.1, 0.09, 0.4, "square"); }
        tone(1760, 2.25, 0.5, 0.5, "triangle");
        // ③ アラーム音（ピ・ピ・ピ・ピッ を 3回）
        for(let b = 0; b < 3; b++){
            const base = 3.2 + b * 1.4;
            [0, 0.2, 0.4, 0.6].forEach((dt, i) => tone(i === 3 ? 1318 : 1046, base + dt, 0.12, 0.8));
        }
        // 鳴りおわったら 音の出口を 休ませる（chat-alarm.js）
        const idle = () => { if(typeof alIdleLater === "function") alIdleLater(7.2); };
        if(rp && rp.then) rp.then(idle, () => {}); else idle();
    }catch(_e){ /* 音が鳴らせない端末・まだ操作されていない画面では、そのまま黙る */ }
}

/** 催促を 1回 出す。force：サーバーの催促が 画面に届いたとき（古さの確認は しない）。出したら true */
function nagFire(force){
    if(!nagOn()) return false;
    const total = typeof nfTotal === "function" ? nfTotal() : 0;
    if(!total) return false;
    if(!force && nagOldestDays() < NAG_WEEK_DAYS) return false;
    const now = Date.now();
    if(now - nag.lastAt < (force ? 90 * 1000 : NAG_EVERY - 5000)) return false;   // 出したばかりなら、重ねて出さない
    nag.lastAt = now;
    const msg = "未読件数があります（" + total + "件）。今すぐ確認しましょう！";
    const first = Object.keys(feat.unread).filter((id) => feat.unread[id] > 0)[0];
    alPopup("📨 未読件数があります", msg, () => { if(first && typeof nfOpenRoom === "function") nfOpenRoom(first); }, 20000);
    nagBlast();
    try{
        let pushOn = false;
        try{ pushOn = typeof pushState === "function" && pushState() === "on"; }catch(_e){ pushOn = false; }
        // プッシュがオンの端末は、サーバーからの催促が 出してくれる。オフの端末だけ、ここで ブラウザの通知を出す
        if(!pushOn && document.hidden && "Notification" in window && Notification.permission === "granted"){
            const n = new Notification("📨 未読件数があります", {body: msg, tag: "are-nag", renotify: true, requireInteraction: true, vibrate: (typeof alVibOn !== "function" || alVibOn()) ? NAG_VIBE : undefined, icon: "icon-192.png"});
            n.onclick = () => { window.focus(); n.close(); };
        }
    }catch(_e){ /* 通知できない端末 */ }
    return true;
}

/** 1時間ごとの催促の対象（友達・社員の区分。お試し・管理者・家庭は のぞく） */
function nagHourlyOn(){
    try{
        if(!nagOn() || alIsGuest()) return false;
        const f = typeof segSt !== "undefined" && segSt.flags;
        return !!f && (f.quick === "q2" || f.quick === "q3");
    }catch(_e){ return false; }
}

/** 30秒ごとに呼ぶ。条件が はじまってから1時間後に1回、そのあとも1時間ごと。出したら true */
function nagHourTick(){
    if(!nagHourlyOn()) return false;
    const key = "are_nag_hour_" + state.user.id;
    const total = typeof nfTotal === "function" ? nfTotal() : 0;
    const away = typeof autoStatus === "function" && autoStatus() === "away";   // 待機中
    const old = total > 0 && nagOldestDays() >= 1;                             // 1日以上の未読
    if(!away && !old){
        nag.hourAt = 0; try{ localStorage.removeItem(key); }catch(_e){ /* 保存できなくても続ける */ }
        return false;
    }
    const now = Date.now();
    let last = 0; try{ last = Number(localStorage.getItem(key)) || 0; }catch(_e){ last = 0; }
    if(!last) last = nag.hourAt;
    const save = () => { nag.hourAt = now; try{ localStorage.setItem(key, String(now)); }catch(_e){ /* 保存できなくても続ける */ } };
    if(!last || last > now){ save(); return false; }       // 数えはじめ（読み込みなおしても 1時間の数え方は つづく）
    if(now - last < NAG_HOUR) return false;
    save(); nag.lastAt = now;
    const title = total ? "📨 未読があります" : "⏰ 待機中です";
    const msg = total ? "未読件数があります（" + total + "件）。今すぐ確認しましょう！" : "しばらく画面をさわっていません。ARE を確認しましょう！";
    const first = typeof feat !== "undefined" && feat.unread ? Object.keys(feat.unread).filter((id) => feat.unread[id] > 0)[0] : null;
    alPopup(title, msg, () => { if(first && typeof nfOpenRoom === "function") nfOpenRoom(first); }, 60000);
    nagBlast(true);
    try{
        if(document.hidden && "Notification" in window && Notification.permission === "granted"){
            const n = new Notification(title, {body: msg, tag: "are-nag", renotify: true, requireInteraction: true, vibrate: (typeof alVibOn !== "function" || alVibOn()) ? NAG_VIBE : undefined, icon: "icon-192.png"});
            n.onclick = () => { window.focus(); n.close(); };
        }
    }catch(_e){ /* 通知できない端末 */ }
    return true;
}

function initNag(){
    nag.lastAt = Date.now();   // ひらいた直後は、「未読があります」の通常のお知らせが出るので、最初の催促は 5分あとから
    nag.timer = setInterval(() => { nagHourTick(); nagFire(false); }, 30 * 1000);
    feat.timers.push(nag.timer);
    try{
        if("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", (event) => {
            const d = event.data || {};
            if(d.type === "nag-alarm") nagFire(true);   // サーバーの5分ごとの催促が、開いている画面に届いたとき
        });
    }catch(_e){ /* 何もしない */ }
}
