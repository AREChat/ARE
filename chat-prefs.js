"use strict";
// ===== 表示設定：省データモード（設定はこの端末にだけ保存）=====

// 背景色は、いつでも この色（標準ダーク #0b1020）で 固定。気分・時間帯・好みで 色や 明るさが 変わる機能は ありません（2026-12-16 すべて削除）
const THEMES = {
    standard:{label:"🌙 標準（ダーク）", dark:true, vars:{}}
};

const THEME_VARS = ["--bg", "--panel", "--panel2", "--line", "--text", "--muted", "--accent", "--accent2", "--danger", "--success"];

function prefGet(key, fallback){ try{ return localStorage.getItem(key) || fallback; }catch(_e){ return fallback; } }
function prefSet(key, value){ try{ localStorage.setItem(key, value); }catch(_e){} }

function applyTheme(){
    const theme = THEMES.standard, root = document.documentElement;
    THEME_VARS.forEach((v) => root.style.removeProperty(v));
    Object.keys(theme.vars).forEach((v) => root.style.setProperty(v, theme.vars[v]));
    root.style.colorScheme = theme.dark ? "dark" : "light";
}

function applyEco(on){
    document.documentElement.classList.toggle("eco", !!on);
    if(on){
        document.querySelectorAll("video,audio").forEach((m) => { m.preload = "none"; });
        if(!feat.ecoObserver){
            feat.ecoObserver = new MutationObserver(() => {
                document.querySelectorAll("video:not([data-eco]),audio:not([data-eco])").forEach((m) => { m.dataset.eco = "1"; m.preload = "none"; });
            });
            feat.ecoObserver.observe(document.body, {childList:true, subtree:true});
        }
    }else if(feat.ecoObserver){ feat.ecoObserver.disconnect(); feat.ecoObserver = null; }
}

function initPrefs(){
    applyTheme();
    try{ ["are_theme", "are_autotheme", "are_mood_theme"].forEach((k) => localStorage.removeItem(k)); }catch(_e){ /* 古い設定の掃除 */ }
    applyEco(prefGet("are_eco", "0") === "1");
    registerTool("pf", onPrefsAction);
}

function openPrefs(){
    const theme = prefGet("are_theme", "standard"), eco = prefGet("are_eco", "0") === "1", lang = prefGet("are_lang", "ja"), showInstall = prefGet("are_show_install", "1") === "1";
    openSheet(toolHead("⚙️ 表示設定・言語", "この端末だけに保存されます。") +
        '<label><input type="checkbox" data-t="pf:eco"' + (eco ? " checked" : "") + '> 省データ・省電力モード<small class="meta" style="display:block">アニメーションを止め、動画・音声を再生するまで読み込まないようにします。</small></label>' +
        '<label>言語 / Language / 语言 / 언어<select class="status-select" data-t="pf:lang">' + [["ja","日本語"],["en","English"],["zh","中文（简体）"],["ko","한국어"]].map((p) => '<option value="' + p[0] + '"' + (lang === p[0] ? " selected" : "") + '>' + p[1] + '</option>').join("") + '</select></label>' +
        '<div class="meta">日本語 / English / 中文 / 한국어 に対応しています。チャットで やりとりした 文章そのものは 翻訳されません（🌐 翻訳ボタンで 1 通ずつ翻訳できます）。</div>' +
        '<label><input type="checkbox" data-t="pf:install"' + (showInstall ? " checked" : "") + '> 📲 アプリ化ボタンをチャットの上のバーに表示<small class="meta" style="display:block">オフにしても「その他」からはいつでもアプリ化できます。</small></label>' + toolClose());
}

function onPrefsAction(action, node){
    if(action === "eco"){ prefSet("are_eco", node.checked ? "1" : "0"); applyEco(node.checked); }
    else if(action === "lang"){ prefSet("are_lang", node.value); if(typeof applyLanguage === "function") applyLanguage(node.value); }
    else if(action === "install"){ prefSet("are_show_install", node.checked ? "1" : "0"); if(typeof hdrInstallPaint === "function") hdrInstallPaint(); }
}
