"use strict";
// 新しいバージョンが入ったときに「更新があります」を出す（T017）
(function(){
  if(!("serviceWorker" in navigator)) return;
  function banner(reg){
    window.__swWaitingReg = reg;
    if(window.arePwaUpdate){ window.arePwaUpdate(); return; }   // are-pwa.js の 上の帯に まとめる（2つ出さない）
    if(document.getElementById("swUpdBar") || document.getElementById("arePwaUpd")) return;
    const d = document.createElement("div"); d.id = "swUpdBar";
    d.style.cssText = "position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:99999;background:#1a2fa8;color:#fff;padding:10px 16px;border-radius:12px;font:14px sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.4)";
    d.innerHTML = "新しい版があります　<button type='button' style='margin-left:8px;padding:4px 12px;border-radius:8px;border:0'>更新する</button>";
    d.querySelector("button").onclick = () => { try{ if(window.areSoundGrant) window.areSoundGrant(); }catch(_e){} try{ reg.waiting && reg.waiting.postMessage({type:"SKIP_WAITING"}); }catch(_e){} if(window.areHardReload) window.areHardReload(); else location.reload(); };
    document.body.appendChild(d);
  }
  navigator.serviceWorker.getRegistration().then((reg) => {
    if(!reg) return;
    if(reg.waiting) banner(reg);
    reg.addEventListener("updatefound", () => { const w = reg.installing; if(w) w.addEventListener("statechange", () => { if(w.state === "installed" && navigator.serviceWorker.controller) banner(reg); }); });
    // GitHub Pages は sw.js を数分キャッシュする（CDN）ので、ブラウザまかせの確認を待たず、
    // 画面を開くたび・フォアグラウンドに戻るたびに「新しい版があるか」を自分から聞きにいく
    // （これをしないと、デプロイ直後に強制リロードしても、キャッシュされた古い sw.js のままのことがある）
    const check = () => { reg.update().catch(() => {}); };
    check();
    document.addEventListener("visibilitychange", () => { if(!document.hidden) check(); });
    setInterval(check, 5 * 60 * 1000);
  }).catch(() => {});
})();
