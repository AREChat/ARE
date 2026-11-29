"use strict";
// ===== メニュー／もどる のキーを「Esc」から「Fn キー」に かえる（2026-11-29）=====
// Esc は まちがえて おしやすく、全画面や ポインターロックが とけてしまう など 誤作動の もとなので、アプリぜんたいで Esc は 使いません。
// かわりに「Fn キー」が「メニューを ひらく／もどる／とじる／やめる」キーです。
//   ・Fn キーが ない（ブラウザに とどかない）キーボードでは Insert キー
//   ・Insert キーも ないキーボードでは Tab キー（ただし、なにも 選ばれていない ゲーム画面の ときだけ。入力欄や ボタンの 上では、Tab は いつもどおり 次へ すすむ）
//   ・ほんものの Esc キー：どの 画面でも 何も おこらない（ここで 止めるので、ゲームにも チャットにも とどきません）
//   ・どのキーでも、中では「Esc が おされた」と おなじ しんごうに 直して わたす → いままでの Esc の しょりが そのまま うごく
// 「いま どのキーを つかうか」は じどうで きめる：Fn の しんごうが 1回でも きた → Fn、Insert が 1回でも きた → Insert、どちらも まだ → Tab（上の じょうけんで）。
//   はじめから きめたい人は localStorage の are_menukey に "fn"／"insert"／"tab" を 入れる（AREFnKey.setMode でも できる）。
// パッドの B／＋ は これまでどおり（are-pad.js が Esc 相当を じぶんで 送るので、ここでは 止めません）。
// 使い方：<script src="…/are-fnkey.js"></script> を、ほかの スクリプトより 先に 置く（head の いちばん上）。
//   window.AREFnKey.isMenu(ev) … その キーイベントが「メニューキー」なら true／AREFnKey.label() … いま つかう キーの なまえ
(function(){
    if(window.__areFnKey) return;
    window.__areFnKey = true;
    var LS = "are_menukey", SEEN = "are_menukey_seen";
    var seen = {fn: false, insert: false}, mode = "auto";
    function lsGet(k){ try{ return localStorage.getItem(k) || ""; }catch(_e){ return ""; } }
    function lsSet(k, v){ try{ localStorage.setItem(k, v); }catch(_e){} }
    (function(){ var m = lsGet(LS); if(m === "fn" || m === "insert" || m === "tab") mode = m; var s = lsGet(SEEN); if(s.indexOf("fn") >= 0) seen.fn = true; if(s.indexOf("insert") >= 0) seen.insert = true; })();
    function isEsc(e){ return e.key === "Escape" || e.key === "Esc" || e.code === "Escape" || e.keyCode === 27; }
    function isFn(e){ return e.key === "Fn" || e.key === "FnLock" || e.code === "Fn" || e.code === "FnLock" || e.keyCode === 63; }
    function isIns(e){ return e.key === "Insert" || e.code === "Insert"; }
    function isTab(e){ return e.key === "Tab" || e.code === "Tab" || e.keyCode === 9; }
    function editable(t){ return !!(t && t.nodeType === 1 && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)); }
    // Tab を メニューキーに していい 場面：Fn も Insert も 使えない と わかって いて、入力欄でも ボタンでもない（なにも 選ばれていない）とき
    function tabOk(e){
        var m = mode === "auto" ? (seen.fn ? "fn" : seen.insert ? "insert" : "tab") : mode; if(m !== "tab") return false;
        var t = document.activeElement; if(editable(t) || editable(e.target)) return false;
        if(t && t !== document.body && t !== document.documentElement && !/^(CANVAS|IFRAME)$/.test(t.tagName)) return false;   // ボタン・リンクの 上では、Tab は 次へ すすむ ため
        if(e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return false;
        return true;
    }
    function remember(k){ if(seen[k]) return; seen[k] = true; lsSet(SEEN, (seen.fn ? "fn" : "") + (seen.insert ? " insert" : "")); }
    function relay(type, repeat){
        // メニューキー → 「Esc が おされた」と おなじ しんごうを 1回だけ 送る
        var ev; try{ ev = new KeyboardEvent(type, {key: "Escape", code: "Escape", keyCode: 27, which: 27, repeat: !!repeat, bubbles: true, cancelable: true, composed: true}); }catch(_e){ return; }
        try{ if(ev.keyCode !== 27) Object.defineProperty(ev, "keyCode", {get: function(){ return 27; }}); if(ev.which !== 27) Object.defineProperty(ev, "which", {get: function(){ return 27; }}); }catch(_e){}
        ev.__areFn = true;
        var t = document.activeElement; if(!t || t === document.documentElement) t = document.body || document;
        try{ t.dispatchEvent(ev); }catch(_e){}
        return ev;
    }
    var tabDown = false;
    function onKey(e){
        if(e.__areFn) return;                              // 自分が 送った Esc は そのまま とおす
        var down = e.type === "keydown";
        if(isEsc(e) && e.isTrusted){                       // ほんものの Esc：ここで おしまい（ゲーム・チャットには とどかない）
            e.stopImmediatePropagation();
            if(!e.isComposing && e.keyCode !== 229){ try{ e.preventDefault(); }catch(_e){} }   // 日本語入力中の「へんかん取りけし」は じゃましない
            return;
        }
        var menu = false;
        if(isFn(e)){ if(down && e.isTrusted) remember("fn"); menu = true; }
        else if(isIns(e)){ if(down && e.isTrusted) remember("insert"); menu = true; }
        else if(isTab(e)){
            if(down){ tabDown = tabOk(e); if(tabDown){ menu = true; try{ e.preventDefault(); }catch(_e){} } }
            else{ menu = tabDown; tabDown = false; }
        }
        if(!menu) return;
        if(down){ var r = relay("keydown", e.repeat); if(r && r.defaultPrevented){ try{ e.preventDefault(); }catch(_e){} } }
        else relay("keyup", false);
    }
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("keyup", onKey, true);
    window.addEventListener("keypress", function(e){ if(isEsc(e) && e.isTrusted && !e.__areFn) e.stopImmediatePropagation(); }, true);
    // 全画面の あいだは、キーボードロック（Chrome・Edge）で「Esc を ブラウザに とられない」ようにする → Esc で とつぜん 全画面が とけない（とめたい ときは ボタンで）
    function kbLock(){
        try{
            var k = navigator.keyboard; if(!k || !k.lock) return;
            var fs = document.fullscreenElement || document.webkitFullscreenElement;
            if(fs){ var r = k.lock(["Escape"]); if(r && r.catch) r.catch(function(){}); } else if(k.unlock){ k.unlock(); }
        }catch(_e){}
    }
    document.addEventListener("fullscreenchange", kbLock);
    document.addEventListener("webkitfullscreenchange", kbLock);
    function label(){ var m = mode === "auto" ? (seen.fn ? "fn" : seen.insert ? "insert" : "") : mode; return m === "fn" ? "Fn" : m === "insert" ? "Insert" : m === "tab" ? "Tab" : "Fn"; }
    window.AREFnKey = {
        isMenu: function(e){ return !!(e && (isFn(e) || isIns(e) || (isTab(e) && tabOk(e)) || (isEsc(e) && !e.isTrusted))); },
        isFn: isFn, relay: relay, label: label,
        setMode: function(m){ mode = (m === "fn" || m === "insert" || m === "tab") ? m : "auto"; lsSet(LS, mode === "auto" ? "" : mode); },
        _state: function(){ return {mode: mode, seen: {fn: seen.fn, insert: seen.insert}}; }
    };
})();
