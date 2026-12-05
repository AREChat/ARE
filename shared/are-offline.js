/* ARE オフライン対応: サービスワーカー登録 / 右上の「Wi-Fi必須」表示 / オフライン用ダウンロード */
(function(){
  "use strict";
  var cs = document.currentScript, SRC = cs && cs.src ? cs.src : location.href;
  var ONLY_NET = !!(cs && cs.getAttribute("data-only") === "net");   // 電波の表示だけ（サービスワーカー・ダウンロードボタンは、ほかで やっているページ用）
  if(window.__areOffLoaded) return; window.__areOffLoaded = 1;
  var ROOT = new URL("../", SRC).href;
  var path = location.pathname, base = path.split("/").pop() || "index.html"; try{ base = decodeURIComponent(base); }catch(_e){}
  // ネットが ないと 動かない ページ（アカウント・チャット・管理・ウイルス図鑑など）
  var NEED = /^(chat|login|register|recovery|admin|virus)\.html$/.test(base) && path.indexOf(ROOT.replace(location.origin, "")) === 0 && path.replace(ROOT.replace(location.origin, ""), "").indexOf("/") < 0;
  var rootPath = ROOT.replace(location.origin, ""), rel = path.indexOf(rootPath) === 0 ? path.slice(rootPath.length) : path.replace(/^\//, "");
  var HUB = rel === "" || rel === "index.html" || rel === "login.html" || /^(game|game2|game3|game4|game5|dream-frontier|daifugo)\/(index\.html)?$/.test(rel);   // 入口・ゲームのタイトルだけ（ブロックなど あそぶ画面には 出さない）
  function ls(k, v){ try{ if(v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); }catch(_e){} return null; }

  // ---- サービスワーカー ----
  if(!ONLY_NET && "serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")){
    // updateViaCache:"none" → 更新確認のときは、GitHub Pages側の sw.js キャッシュ（10分）を無視して、必ず最新を取りに行く
    window.addEventListener("load", function(){ try{ navigator.serviceWorker.register(ROOT + "sw.js", {scope: ROOT, updateViaCache: "none"}).catch(function(){}); }catch(_e){} });
  }

  // ---- 右上の表示：電波（3G=弱い / 4G=ふつう / 5G=良い・Wi-Fi）＋ オフライン / Wi-Fi必須 ----
  // ・Network Information API（Chrome・Edge・Android）の type / effectiveType / downlink / rtt から決める
  //   Wi-Fi・有線＝5G ／ 速くて遅延が小さい＝5G ／ 遅い・遅延が大きい＝3G ／ それ以外＝4G
  // ・Safari・Firefox など API がない端末は、いま読み込んだファイルの速さ（Resource Timing）から同じ基準で決める（追加の通信なし）
  // ・iframe の中・ページの中の小さな窓では出さない（二重に出ないように）。localStorage "are-sig-hide"=1 で消せる。
  var badge = null, sigLv = 4, sigPrev = 0, sigEntries = 0;
  var SIGTX = {
    ja: {5: "電波：良好（Wi-Fiなど・高速）", 4: "電波：ふつう", 3: "電波：弱い（読み込みが遅くなります）"},
    en: {5: "Signal: good (Wi-Fi / fast)", 4: "Signal: normal", 3: "Signal: weak (loading may be slow)"},
    zh: {5: "信号：良好（Wi-Fi／高速）", 4: "信号：一般", 3: "信号：较弱（加载可能较慢）"},
    ko: {5: "신호: 좋음 (Wi-Fi·고속)", 4: "신호: 보통", 3: "신호: 약함 (로딩이 느릴 수 있어요)"}
  };
  function sigLang(){ var l = ls("are_lang"); if(!/^(ja|en|zh|ko)$/.test(l || "")){ l = (navigator.language || "ja").slice(0, 2); } return SIGTX[l] ? l : "ja"; }
  function sigCalc(speed, rtt, kind){   // speed: Mbps（0=不明） / rtt: ms（0=不明） / kind: "wifi" など
    if(rtt >= 400 || (speed > 0 && speed < 1.5)) return 3;
    if(kind === "wifi" || kind === "ethernet") return 5;
    if(speed >= 8 && rtt > 0 && rtt <= 120) return 5;
    if(speed >= 8 && rtt === 0) return 5;
    return 4;
  }
  function sigPassive(){
    try{
      var list = performance.getEntriesByType("resource"), mb = [], i;
      for(i = list.length - 1; i >= 0 && mb.length < 8; i--){
        var e = list[i], ms = e.responseEnd - e.responseStart;
        if(e.encodedBodySize > 15000 && e.transferSize > 0 && ms > 5) mb.push(e.encodedBodySize * 8 / ms / 1000);
      }
      var rtt = 0, n = performance.getEntriesByType("navigation")[0];
      if(n && n.requestStart && n.responseStart && n.transferSize > 0) rtt = Math.max(0, n.responseStart - n.requestStart);
      if(!mb.length) return sigLv;   // まだ測れない：そのまま
      mb.sort(function(a, b){ return a - b; });
      return sigCalc(mb[mb.length >> 1], rtt, "");
    }catch(_e){ return sigLv; }
  }
  function sigLevel(){
    var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if(c && (c.effectiveType || c.downlink || c.type)){
      var et = c.effectiveType || "", dl = +c.downlink || 0, rtt = +c.rtt || 0;
      if(et === "slow-2g" || et === "2g" || et === "3g") return 3;
      return sigCalc(dl, rtt, c.type || "");
    }
    return sigPassive();
  }
  function sigHidden(){ try{ if(window.top !== window) return true; }catch(_e){ return true; } return ls("are-sig-hide") === "1"; }
  var sigSlot = 0;
  function sigPlace(row, i){   // row: "top"|"bottom"。右はしから 左へ（バッジ1つぶん＋すきま）ずらしていく
    var w = badge.getBoundingClientRect().width || 48;
    badge.style.top = badge.style.bottom = badge.style.left = "auto";
    badge.style[row] = "max(6px,env(safe-area-inset-" + row + "))";
    badge.style.right = i === 0 ? "max(6px,env(safe-area-inset-right))" : (6 + i * (w + 6)) + "px";
  }
  // ★ チャットの PC 版：左の細い帯の いちばん上（「ARE」の文字があった場所）に 電波の表示を はめこむ。スマホ（帯が 下に ある）では 今までどおり 画面の すみ。
  function sigSlot_(){ var s = document.querySelector(".rail-logo"); if(!s) return null; try{ var cs = getComputedStyle(s); if(cs.display === "none" || cs.visibility === "hidden") return null; return s.offsetParent !== null ? s : null; }catch(_e){ return null; } }
  var docked = false;
  function sigDock(){
    if(!badge) return false;
    var s = sigSlot_();
    if(s){
      if(badge.parentNode !== s){ s.appendChild(badge); }
      if(!docked){
        docked = true; badge.dataset.docked = "1";
        badge.style.position = "static"; badge.style.top = badge.style.right = badge.style.bottom = badge.style.left = "auto"; badge.style.zIndex = "auto";
        badge.style.display = "flex"; badge.style.flexDirection = "column"; badge.style.alignItems = "center"; badge.style.gap = "3px"; badge.style.maxWidth = "100%";
      }
      return true;
    }
    if(docked){   // 帯が 見えなくなった（スマホの 向き・広さが かわった）：もとの 画面の すみに もどす
      docked = false; delete badge.dataset.docked;
      document.body.appendChild(badge);
      badge.style.position = "fixed"; badge.style.zIndex = "2147483000"; badge.style.display = ""; badge.style.flexDirection = ""; badge.style.alignItems = ""; badge.style.gap = ""; badge.style.maxWidth = "";
      badge.style.top = "max(6px,env(safe-area-inset-top))"; badge.style.right = "max(6px,env(safe-area-inset-right))"; badge.style.bottom = badge.style.left = "auto";
    }
    return false;
  }
  function sigAvoid(){   // ゲームの ボタンなど（are-dock.js が ある ときは そちらに まかせる）と かさなったら 空いている ばしょへ うつる
    if(!badge || window.AREFloat) return;
    if(sigDock()) return;   // 左の帯に はめこんだ ときは うごかさない
    try{
      var els = document.querySelectorAll('button,a[href],input,select,textarea,summary,[role="button"],[data-fl-block]'), rects = [];
      for(var i = 0; i < els.length; i++){
        var e = els[i]; if(e === badge || badge.contains(e)) continue;
        var q = e.getBoundingClientRect(); if(q.width < 2 || q.height < 2) continue;
        var cs = getComputedStyle(e); if(cs.visibility === "hidden" || cs.display === "none" || +cs.opacity === 0) continue;
        rects.push(q);
      }
      var w = badge.getBoundingClientRect().width || 48, maxI = Math.max(1, Math.floor((window.innerWidth - 12) / (w + 6)));
      var rows = ["top", "bottom"], found = false;
      for(var r = 0; r < rows.length && !found; r++){
        for(var s = 0; s < maxI && !found; s++){
          sigPlace(rows[r], s);
          var b = badge.getBoundingClientRect(), hit = false;
          for(var k = 0; k < rects.length && !hit; k++){ var c = rects[k]; if(c.left < b.right + 2 && c.right > b.left - 2 && c.top < b.bottom + 2 && c.bottom > b.top - 2) hit = true; }
          if(!hit) found = true;
        }
      }
      if(!found) sigPlace("top", 0);   // どこも あいていない：右上（さわれない ひょうじなので じゃまには ならない）
    }catch(_e){}
  }
  var avoidT = 0;
  function sigAvoidSoon(){ clearTimeout(avoidT); avoidT = setTimeout(sigAvoid, 400); }
  function sigChip(lv){
    var bg = lv >= 5 ? "#1b8a3a" : lv === 4 ? "#1565c0" : "#e65100", lit = lv >= 5 ? 4 : lv === 4 ? 3 : 2, s = "";
    for(var i = 1; i <= 4; i++) s += '<i style="display:inline-block;width:3px;height:' + (2 + i * 2) + 'px;margin-right:1px;border-radius:1px;background:#fff;opacity:' + (i <= lit ? 1 : 0.3) + '"></i>';
    return '<span class="areSig" data-lv="' + lv + '" style="display:inline-flex;align-items:flex-end;gap:3px;background:' + bg + ';color:#fff;border-radius:999px;padding:2px 7px 2px 6px;line-height:1.2"><span style="display:inline-flex;align-items:flex-end;height:10px">' + s + '</span><b style="font:800 11px/1 system-ui,sans-serif;letter-spacing:.2px">' + lv + 'G</b></span>';
  }
  function paint(){
    if(!document.body) return;
    var off = navigator.onLine === false;
    var inFrame = false; try{ inFrame = window.top !== window; }catch(_e){ inFrame = true; }
    if(inFrame || (sigHidden() && !(NEED && (off || sigLv < 5)))){ if(badge){ badge.remove(); badge = null; } return; }
    if(!badge){
      badge = document.createElement("div"); badge.id = "areNetBadge"; badge.setAttribute("role", "status");
      badge.style.cssText = "position:fixed;top:max(6px,env(safe-area-inset-top));right:max(6px,env(safe-area-inset-right));z-index:2147483000;pointer-events:none;font:700 12px/1.3 system-ui,sans-serif;border-radius:999px;box-shadow:0 2px 8px rgba(0,0,0,.35);max-width:70vw;display:flex;align-items:center;gap:6px";
      document.body.appendChild(badge);
    }
    // 表示するのは 3G / 4G / 5G の どれか だけ（オフラインのときは 3G）。「Wi-Fi必須」は、Wi-Fiが いる ページで 3G・4G のときだけ 添える（5G なら 出さない）
    var lv = off ? 3 : sigLv;
    var chip = sigHidden() ? "" : sigChip(lv);
    var msg = "";
    badge.style.padding = ""; badge.style.boxShadow = "0 2px 8px rgba(0,0,0,.35)";
    if(NEED && lv < 5){
      msg = base === "login.html" ? "📶 ログイン・チャットは Wi-Fi必須" : "📶 Wi-Fi必須";
      badge.style.background = lv === 3 ? "#c62828" : "#ffb300"; badge.style.color = lv === 3 ? "#fff" : "#2b1b00"; badge.style.padding = "3px 10px 3px 4px";
    }else{
      badge.style.background = "transparent"; badge.style.boxShadow = "none"; badge.style.padding = "0";
    }
    var html = chip + (msg ? '<span class="areSigMsg"></span>' : "");
    if(badge.getAttribute("data-k") !== html + "|" + msg){
      badge.innerHTML = html; badge.setAttribute("data-k", html + "|" + msg);
      var m = badge.querySelector(".areSigMsg"); if(m) m.textContent = msg;
      badge.setAttribute("aria-live", msg ? "polite" : "off");
      sigAvoidSoon();
    }
    sigDock();
    var t = sigHidden() ? "" : SIGTX[sigLang()][lv]; badge.title = t; badge.setAttribute("aria-label", (t ? t + (msg ? "／" : "") : "") + msg);
  }
  function sigUpdate(){
    var lv = sigLevel();
    if(lv === sigLv){ sigPrev = lv; }
    else if(lv === sigPrev || !sigEntries){ sigLv = lv; sigPrev = lv; }   // 2回つづけて同じ結果のときだけ変える（ちらつき防止）。さいしょの1回は すぐ
    else sigPrev = lv;
    sigEntries++; paint();
  }
  try{ var cn = navigator.connection; if(cn && cn.addEventListener) cn.addEventListener("change", function(){ sigPrev = 0; sigEntries = 0; sigUpdate(); }); }catch(_e){}
  window.addEventListener("resize", sigAvoidSoon); window.addEventListener("orientationchange", sigAvoidSoon);
  window.addEventListener("load", function(){ setTimeout(sigAvoid, 300); setTimeout(sigAvoid, 1500); });
  try{   // あとから 画面に 出てくる ボタン（ポイント・設定など）とも かさならないように
    new MutationObserver(function(ms){
      for(var i = 0; i < ms.length; i++){ var tg = ms[i].target; if(!badge || (tg && (tg === badge || badge.contains(tg)))) continue; sigAvoidSoon(); return; }
    }).observe(document.documentElement, {childList: true, subtree: true});
  }catch(_e){}
  setInterval(function(){ sigUpdate(); sigAvoid(); }, 15000);
  window.addEventListener("online", paint); window.addEventListener("offline", paint);

  // ---- オフライン用ダウンロード ----
  var panel = null, running = false, cancel = false;
  function mb(n){ return Math.round(n / 1048576) + "MB"; }
  async function loadList(){ var r = await fetch(ROOT + "precache.json", {cache: "no-cache"}); if(!r.ok) throw new Error("list"); return r.json(); }
  async function run(kind, out, bar){
    running = true; cancel = false;
    try{
      var data = await loadList();
      var files = data.image.concat(kind === "all" ? data.audio : []);
      var c = await caches.open("are-media"), todo = [];
      for(var i = 0; i < files.length; i++){ var u = new URL(files[i], ROOT).href; if(!(await c.match(u))) todo.push(u); }
      if(!todo.length){ out.textContent = "もう ぜんぶ 保存ずみです。ネットが なくても あそべます。"; ls("are-off-done", data.v + ":" + kind); running = false; return; }
      try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persist(); }catch(_e){}
      var done = 0, fail = 0, k = 0;
      async function worker(){
        while(k < todo.length && !cancel){
          var url = todo[k++];
          try{ var res = await fetch(url); if(res && res.status === 200) await c.put(url, res); else fail++; }
          catch(e){ fail++; if(e && e.name === "QuotaExceededError"){ cancel = true; out.textContent = "端末の あき容量が たりません。"; } }
          done++; bar.value = done; bar.max = todo.length; if(!cancel) out.textContent = "保存中… " + done + " / " + todo.length;
        }
      }
      bar.hidden = false; bar.value = 0; bar.max = todo.length;
      await Promise.all([worker(), worker(), worker()]);
      if(cancel){ if(!/容量/.test(out.textContent)) out.textContent = "とちゅうで やめました（つづきは また 押せば 再開）。"; }
      else if(fail){ out.textContent = "保存できなかったものが " + fail + " 件。もう一度 押すと つづきから やります。"; }
      else { out.textContent = "✅ 保存できました！ ネットが なくても あそべます。"; ls("are-off-done", data.v + ":" + kind); }
    }catch(e){ out.textContent = "いま ダウンロードできません（ネットを 確認してね）。"; }
    running = false;
  }
  async function open(){
    if(panel){ panel.remove(); panel = null; return; }
    var sizes = {image: 0, audio: 0}, ok = false;
    try{ var d = await loadList(); sizes.image = d.bytes.image; sizes.audio = d.bytes.audio; ok = true; }catch(_e){}
    panel = document.createElement("div"); panel.id = "areOffPanel";
    panel.style.cssText = "position:fixed;left:50%;bottom:max(46px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483001;width:min(92vw,380px);background:#10162e;color:#fff;border:1px solid #6b7cff;border-radius:14px;padding:14px;font:14px/1.6 system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.55)";
    var h = document.createElement("div"); h.style.cssText = "font-weight:800;margin-bottom:6px"; h.textContent = "📥 ネットが ない家でも あそぶ準備";
    var p = document.createElement("div"); p.style.cssText = "font-size:12px;opacity:.9"; p.textContent = "Wi-Fi の あるところで 1回だけ 保存すると、あとは オフラインで あそべます。（チャット・ログインなどは Wi-Fi が 必要です）";
    var out = document.createElement("div"); out.style.cssText = "margin:8px 0;min-height:1.4em;font-size:13px";
    var bar = document.createElement("progress"); bar.hidden = true; bar.style.cssText = "width:100%";
    var b1 = btn("画像だけ（約" + mb(sizes.image) + "）", function(){ if(!running) run("img", out, bar); });
    var b2 = btn("音楽も ぜんぶ（約" + mb(sizes.image + sizes.audio) + "）", function(){ if(!running) run("all", out, bar); });
    var b3 = btn("とじる", function(){ cancel = true; panel.remove(); panel = null; ls("are-off-hide", "1"); var f = document.getElementById("areOffFab"); if(f) f.remove(); });
    b3.style.background = "#37405f";
    if(!ok){ out.textContent = "いまは 一覧を 読めません（ネットを 確認してね）。"; }
    else { var done = ls("are-off-done"); if(done) out.textContent = "前回の 保存: " + (/:all$/.test(done) ? "音楽ふくむ ぜんぶ" : "画像まで") + "（更新が あれば もう一度 押してね）"; }
    panel.append(h, p, out, bar, b1, b2, b3); document.body.appendChild(panel);
  }
  function btn(t, fn){ var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.style.cssText = "display:block;width:100%;margin:6px 0 0;padding:10px;border:0;border-radius:10px;background:#3d5afe;color:#fff;font:700 14px system-ui,sans-serif;cursor:pointer"; b.onclick = fn; return b; }
  function fab(){
    if(!HUB || NEED || document.getElementById("areOffFab") || ls("are-off-hide") === "1" || !("caches" in window)) return;
    var b = document.createElement("button"); b.id = "areOffFab"; b.type = "button"; b.textContent = "📥 オフライン準備";
    b.style.cssText = "position:fixed;left:max(6px,env(safe-area-inset-left));bottom:max(6px,env(safe-area-inset-bottom));z-index:2147483000;padding:6px 12px;border:1px solid #6b7cff;border-radius:999px;background:rgba(16,22,46,.9);color:#fff;font:700 12px system-ui,sans-serif;cursor:pointer";
    b.onclick = open; document.body.appendChild(b);
    // ゲームの ボタン（⚙ 共通せってい・出す・パス など）の上に のらないよう、空いている角へ動かす。4つの角がぜんぶ ふさがっていたら かくす
    // （ふつうの ページでは、スクロールで ずらせる 本文には かまわず、画面に はりついた ボタンだけを よける）
    var CORNERS = [["left", "bottom"], ["right", "bottom"], ["right", "top"], ["left", "top"]], cur = 0, timer = 0;
    function put(c){ b.style.left = b.style.right = b.style.top = b.style.bottom = "auto"; b.style[c[0]] = "max(6px,env(safe-area-inset-" + c[0] + "))"; b.style[c[1]] = "max(6px,env(safe-area-inset-" + c[1] + "))"; }
    function pinned(e){ for(var n = e; n && n.nodeType === 1; n = n.parentElement){ var p = getComputedStyle(n).position; if(p === "fixed" || p === "sticky") return true; } return false; }
    function hits(){
      var r = b.getBoundingClientRect(), scrolls = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) > innerHeight + 24;
      var list = document.querySelectorAll('button,a[href],input,select,textarea,summary,[role="button"],#hud,#hudr');
      for(var i = 0; i < list.length; i++){
        var e = list[i]; if(e === b || (panel && panel.contains(e))) continue;
        var q = e.getBoundingClientRect();
        if(q.width < 4 || q.height < 4 || q.left >= r.right - 2 || q.right <= r.left + 2 || q.top >= r.bottom - 2 || q.bottom <= r.top + 2) continue;
        var cs = getComputedStyle(e);
        if(cs.visibility === "hidden" || cs.display === "none" || +cs.opacity === 0) continue;
        if(cs.pointerEvents === "none" && !/^hud/.test(e.id)) continue;
        if(scrolls && !pinned(e)) continue;
        return true;
      }
      return false;
    }
    function settle(){
      if(!b.isConnected){ clearInterval(timer); return; }
      b.style.display = ""; put(CORNERS[cur]);
      if(!hits()) return;
      for(var k = 1; k < CORNERS.length; k++){ var n = (cur + k) % CORNERS.length; put(CORNERS[n]); if(!hits()){ cur = n; return; } }
      put(CORNERS[cur]); b.style.display = "none";
    }
    setTimeout(settle, 400); timer = setInterval(settle, 1500);
    addEventListener("resize", settle); addEventListener("orientationchange", settle);
  }
  window.areOfflinePanel = open;
  function init(){ sigUpdate(); if(ONLY_NET) return; fab(); }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
