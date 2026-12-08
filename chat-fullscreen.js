"use strict";
// ===== 全画面（ブラウザのタブ・⋮メニュー・ツールバーを隠して、ARE だけを大きく映す）=====
// ・自動では 全画面に なりません（2026-12-06 に、自動で入る処理を やめました）。このツールを押したときだけ、全画面に入ります／でます。
// ・全画面の あいだは キーボードロック（Chrome・Edge）で Esc を ブラウザに 取られないようにして、Esc で とつぜん 全画面が とけないように しています（are-fnkey.js）。
// ・ページの側から、ブラウザの ⋮ メニューそのものを「消す」ことはできません（ブラウザの決まり）。全画面にすると、見えなくなります（Chrome・Edge・Android）。
// ・iPhone の Safari には、全画面の仕組みがありません。「ホーム画面に追加」して開くと、Safari のメニューが出なくなります。
//   Android も、「ホーム画面に追加」で開くと、全画面のアプリとして始まります。
function fsEl(){ return document.documentElement; }
function fsSupported(){ const d = fsEl(); return !!(d.requestFullscreen || d.webkitRequestFullscreen); }
function fsActive(){ return !!(document.fullscreenElement || document.webkitFullscreenElement); }

function openFullscreenTool(){
    if(!fsSupported()){
        showToast("このブラウザでは、全画面にできません。iPhone は、Safari の共有ボタンから「ホーム画面に追加」して開くと、Safari のメニューが出なくなります。");
        return;
    }
    try{
        if(fsActive()){
            try{ localStorage.setItem("are_fs_off", "1"); }catch(_e){ /* 何もしない */ }
            (document.exitFullscreen || document.webkitExitFullscreen).call(document);
            showToast("全画面をやめました。もう一度このボタンを押すと、また全画面になります。");
            return;
        }
        try{ localStorage.removeItem("are_fs_off"); sessionStorage.removeItem("are_fs_left"); }catch(_e){ /* 何もしない */ }
        const d = fsEl(), req = d.requestFullscreen || d.webkitRequestFullscreen;
        const p = req.call(d, {navigationUI: "hide"});
        if(p && typeof p.catch === "function") p.catch(() => showToast("全画面にできませんでした。もう一度おためしください。"));
        showToast("全画面にしました。やめるときは、もう一度このボタンを押します（Esc でも やめられます）。");
    }catch(_e){
        showToast("全画面にできませんでした。");
    }
}

function initFullscreen(){ /* 入口は「その他」のツール一覧から出ます。自動では 入りません */ }
