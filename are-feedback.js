/* ARE 意見箱 ― チャット・ゲーム・学習アプリで 同じファイルを つかいます（匿名・Supabase は つかわない）
 *  ・「✉ 意見箱」→ 種類（ほしい機能 / 不具合 / そのほか）と 本文（5〜600文字）を 書いて 送る。名前・連絡先は 送りません。
 *  ・送り先は are-pwa.js が 読んでいる GAS（pwa-config.json の URL）。action:"feedback"（gas/feedback-extra.gs）
 *  ・いたずら対策：端末ごとに 1分に1回（この端末の中でも 確認）／ひみつの欄（人には 見えない）／サーバー側でも 回数の制限
 *  ・つかい方：<script src="…/are-feedback.js" data-app="chat|game|learn" data-pill="1" defer></script>
 *      data-pill="1" … 画面の すみに 小さな「✉」ボタンを 出す（ホームのページだけ）。
 *    どのページからでも window.AREFeedback.open() で ひらける（チャットは「その他」の一覧に 入口があります）。
 */
(function(){
  "use strict";
  if(window.AREFeedback) return;
  var cs = document.currentScript, DS = (cs && cs.dataset) || {};
  var APP = /^(chat|game|learn)$/.test(DS.app || "") ? DS.app : "chat";
  var MIN = 5, MAX = 600;
  function lang(){ try{ var l = localStorage.getItem("are_lang"); if(/^(ja|en|zh|ko)$/.test(l)) return l; }catch(_e){} return "ja"; }
  var TX = {
    pill: {ja: "✉ 意見箱", en: "✉ Feedback", zh: "✉ 意见箱", ko: "✉ 의견함"},
    title: {ja: "✉ 意見箱", en: "✉ Feedback box", zh: "✉ 意见箱", ko: "✉ 의견함"},
    intro: {ja: "「こんな機能がほしい」「ここが おかしい」など、なんでも どうぞ。名前や連絡先は 送られません（返信は できません）。個人情報は 書かないでください。",
      en: "Ideas, bugs, anything is welcome. Your name and contact info are not sent (we cannot reply). Please do not write personal information.",
      zh: "想要的功能、发现的问题，什么都可以写。不会发送姓名和联系方式（无法回复）。请不要填写个人信息。",
      ko: "원하는 기능, 이상한 점 등 무엇이든 보내 주세요. 이름과 연락처는 전송되지 않습니다(답장은 할 수 없어요). 개인정보는 적지 마세요."},
    idea: {ja: "💡 ほしい機能", en: "💡 Idea", zh: "💡 想要的功能", ko: "💡 원하는 기능"},
    bug: {ja: "🔧 不具合", en: "🔧 Problem", zh: "🔧 问题", ko: "🔧 문제"},
    other: {ja: "💬 そのほか", en: "💬 Other", zh: "💬 其他", ko: "💬 기타"},
    ph: {ja: "ここに 書いてください（5〜600文字）", en: "Write here (5-600 characters)", zh: "请在这里填写（5–600 个字）", ko: "여기에 적어 주세요 (5~600자)"},
    send: {ja: "送る", en: "Send", zh: "发送", ko: "보내기"},
    close: {ja: "閉じる", en: "Close", zh: "关闭", ko: "닫기"},
    short: {ja: "もう少し 書いてください（5文字以上）。", en: "Please write a little more (at least 5 characters).", zh: "请再多写一点（至少 5 个字）。", ko: "조금 더 적어 주세요 (5자 이상)."},
    thanks: {ja: "ありがとうございます！ 送りました。", en: "Thank you! Sent.", zh: "谢谢！已发送。", ko: "감사합니다! 보냈습니다."},
    wait: {ja: "つづけて 送れません。1分ほど あけてください。", en: "You cannot send again so soon. Please wait about a minute.", zh: "无法连续发送，请隔一分钟再试。", ko: "연속으로 보낼 수 없어요. 1분쯤 기다려 주세요."},
    day: {ja: "きょうは たくさん 送ってもらいました。また あした おねがいします。", en: "You have sent a lot today. Please try again tomorrow.", zh: "今天已经发送了很多，请明天再来。", ko: "오늘은 많이 보내 주셨어요. 내일 다시 부탁드려요."},
    busy: {ja: "いま こみあっています。あとで もういちど。", en: "Busy right now. Please try again later.", zh: "现在比较拥挤，请稍后再试。", ko: "지금 혼잡합니다. 나중에 다시 시도해 주세요."},
    off: {ja: "いまは まだ つかえません（準備中です）。", en: "Not available yet (being prepared).", zh: "暂时还不能使用（准备中）。", ko: "아직 사용할 수 없어요 (준비 중)."},
    net: {ja: "つながりませんでした。ネットを 確認してください。", en: "Could not connect. Please check your network.", zh: "连接失败。请检查网络。", ko: "연결하지 못했어요. 네트워크를 확인해 주세요."},
    sending: {ja: "送っています…", en: "Sending…", zh: "发送中…", ko: "보내는 중…"}
  };
  function tx(k){ var o = TX[k], l = lang(); return o ? (o[l] || o.en || o.ja) : k; }
  function ls(k, v){ try{ if(v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); }catch(_e){} return null; }
  function dev(){
    var d = ls("are_fb_dev");
    if(!d || !/^[A-Za-z0-9_-]{8,48}$/.test(d)){
      var a = ""; try{ var u = new Uint8Array(12); (window.crypto || window.msCrypto).getRandomValues(u); for(var i = 0; i < u.length; i++) a += (u[i] % 36).toString(36); }catch(_e){ a = String(Math.random()).slice(2, 14); }
      d = "d" + a + Date.now().toString(36); ls("are_fb_dev", d);
    }
    return d;
  }
  function el(tag, css, text){ var e = document.createElement(tag); if(css) e.style.cssText = css; if(text != null) e.textContent = text; return e; }

  var box = null;
  function close(){ if(box){ box.remove(); box = null; } window.removeEventListener("keydown", onKey, true); }
  function onKey(e){ if(e.key === "Escape") close(); }
  function open(){
    if(box) return;
    box = el("div", "position:fixed;inset:0;z-index:2147483300;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box");
    box.id = "areFbBox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("data-i18n-skip", "");
    var card = el("div", "background:#fff;color:#1b1b1f;border-radius:14px;max-width:460px;width:100%;max-height:92vh;overflow:auto;padding:16px;box-sizing:border-box;font:500 14px/1.6 system-ui,-apple-system,'Hiragino Kaku Gothic ProN','Yu Gothic',sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.4)");
    box.appendChild(card);
    card.appendChild(el("div", "font:800 18px/1.4 inherit;margin-bottom:6px", tx("title")));
    card.appendChild(el("div", "font-size:12.5px;color:#444;margin-bottom:10px", tx("intro")));
    var cats = el("div", "display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"), cat = "idea";
    ["idea", "bug", "other"].forEach(function(k, i){
      var l = el("label", "display:inline-flex;align-items:center;gap:4px;padding:6px 10px;border:1px solid #bbb;border-radius:999px;cursor:pointer;font-size:13px");
      var r = el("input"); r.type = "radio"; r.name = "areFbCat"; r.value = k; r.checked = i === 0;
      r.addEventListener("change", function(){ cat = k; });
      l.appendChild(r); l.appendChild(document.createTextNode(tx(k))); cats.appendChild(l);
    });
    card.appendChild(cats);
    var ta = el("textarea", "width:100%;min-height:120px;box-sizing:border-box;border:1px solid #999;border-radius:8px;padding:8px;font:inherit;font-size:16px;resize:vertical;color:#111;background:#fff");
    ta.maxLength = MAX; ta.placeholder = tx("ph"); ta.setAttribute("aria-label", tx("title"));
    card.appendChild(ta);
    // ひみつの欄（人には 見えない）。入っていたら サーバーが 捨てる
    var hp = el("input", "position:absolute;left:-9999px;width:1px;height:1px;opacity:0"); hp.type = "text"; hp.name = "website"; hp.tabIndex = -1; hp.autocomplete = "off"; hp.setAttribute("aria-hidden", "true");
    card.appendChild(hp);
    var cnt = el("div", "text-align:right;font-size:12px;color:#666", "0 / " + MAX); card.appendChild(cnt);
    ta.addEventListener("input", function(){ cnt.textContent = ta.value.length + " / " + MAX; });
    var msg = el("div", "min-height:1.4em;margin:6px 0;font-size:13px;font-weight:700;color:#b3261e"); msg.setAttribute("role", "status"); card.appendChild(msg);
    var row = el("div", "display:flex;gap:8px;justify-content:flex-end");
    var bc = el("button", "border:1px solid #888;background:#fff;color:#222;border-radius:10px;padding:10px 16px;font:700 14px inherit;cursor:pointer", tx("close")); bc.type = "button"; bc.addEventListener("click", close);
    var bs = el("button", "border:0;background:#3d5afe;color:#fff;border-radius:10px;padding:10px 20px;font:800 14px inherit;cursor:pointer", tx("send")); bs.type = "button";
    row.appendChild(bc); row.appendChild(bs); card.appendChild(row);
    function say(t, good){ msg.style.color = good ? "#1b7f3b" : "#b3261e"; msg.textContent = t || ""; }
    bs.addEventListener("click", function(){
      var text = ta.value.replace(/\s+$/g, "").replace(/^\s+/g, "");
      if(text.length < MIN){ say(tx("short")); return; }
      var last = parseInt(ls("are_fb_last") || "0", 10) || 0;
      if(Date.now() - last < 60000){ say(tx("wait")); return; }
      bs.disabled = true; say(tx("sending"), true);
      var api = window.AREPWA;
      if(!api || typeof api.gas !== "function"){ say(tx("off")); bs.disabled = false; return; }
      Promise.resolve(api.gas({action: "feedback", op: "put", cat: cat, app: APP, lang: lang(), text: text.slice(0, MAX), dev: dev(), hp: hp.value}))
        .then(function(r){
          if(r && r.ok){ ls("are_fb_last", String(Date.now())); say(tx("thanks"), true); ta.value = ""; cnt.textContent = "0 / " + MAX; setTimeout(close, 1800); return; }
          var m = r && r.message;
          say(m === "rate_device" ? tx("wait") : m === "rate_day" ? tx("day") : (m === "busy" || m === "full") ? tx("busy") : m === "too_short" ? tx("short") : tx("net")); bs.disabled = false;
        })
        .catch(function(e){ say(e && e.message === "nourl" ? tx("off") : tx("net")); bs.disabled = false; });
    });
    box.addEventListener("click", function(e){ if(e.target === box) close(); });
    window.addEventListener("keydown", onKey, true);
    document.body.appendChild(box);
    try{ ta.focus(); }catch(_e){}
  }

  function pill(){
    if(DS.pill !== "1" || document.getElementById("areFbPill") || !document.body) return;
    var b = el("button", "position:fixed;left:10px;bottom:max(10px,env(safe-area-inset-bottom));z-index:2147483100;width:34px;height:34px;padding:0;border-radius:17px;border:1px solid rgba(255,255,255,.55);background:rgba(10,10,20,.72);color:#fff;font:700 15px/1 system-ui,sans-serif;cursor:pointer;opacity:.9", "\u2709");
    b.setAttribute("aria-label", tx("title").replace(/^\S+\s*/, "")); b.title = b.getAttribute("aria-label");
    b.id = "areFbPill"; b.type = "button"; b.setAttribute("data-i18n-skip", ""); b.addEventListener("click", open);
    document.body.appendChild(b);
  }
  window.AREFeedback = {open: open, close: close};
  function ready(fn){ if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn, {once: true}); else fn(); }
  ready(pill);
  // チャット：「その他」の一覧の「✉ 意見箱」ボタン（data-extra="feedback"）
  document.addEventListener("click", function(e){
    var b = e.target && e.target.closest && e.target.closest('[data-extra="feedback"]');
    if(!b) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); open();
  }, true);
})();
