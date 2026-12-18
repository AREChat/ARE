"use strict";
// ===== やさしい表示モード／ミニ検定 =====
// ・やさしい表示：文字・ボタンを大きく、行間を広く、動きを少なく。新しいメッセージの自動読み上げ（ブラウザの音声）もできます。
// ・ミニ検定：自分でクイズ（最大10問・4択）をつくって、チャットに出します。答えはメッセージの中に入っているので、友だち同士の遊びむけです。

function initCalm(){
    registerTool("ez", onEasyAction);
    registerTool("qz", onQuizAction);
    ezInit();
    extraBubbles.quiz = (item) => {
        if(item && item.id) qz.cache[item.id] = item;
        const n = Array.isArray(item.q) ? item.q.length : 0, best = (cfRead("qzres", {}) || {})[item.id];
        return '<div class="bubble">🎓 <b>' + escapeHtml(String(item.title || "ミニ検定").slice(0, 40)) + '</b><br><span class="meta">全 ' + n + ' 問（4択）' + (typeof best === "number" ? '　あなたのベスト：' + best + ' / ' + n : "") + '</span><br>' +
            '<button type="button" class="button-secondary" data-openquiz="' + escapeHtml(String(item.id || "")) + '">挑戦する</button></div>';
    };
    el.messages.addEventListener("click", (e) => { const b = e.target.closest("[data-openquiz]"); if(b) runTool(() => quizTake(b.dataset.openquiz)); });
}

// =====================================================================
// 11) 読み上げ・やさしい表示モード
// =====================================================================
const ez = {room:null, at:"", ready:false};
// 新しいメッセージの自動読み上げ：はじめから オン（自分で オフにした人だけ オフのまま）。 「やさしい表示」と「見やすさ・読み上げ」の どちらからでも きりかえられます
function easyCfg(){ const c = (state.user && cfRead("easy", null)) || {}; return {on:!!c.on, auto:c.auto === undefined ? true : !!c.auto}; }
function easyApply(){ document.body.classList.toggle("cf-easy", easyCfg().on); }
function ezInit(){
    easyApply();
    addRoomHook((room) => { ez.room = room ? room.id : null; ez.ready = false; ez.at = ""; try{ speechSynthesis.cancel(); }catch(_e){} });
    addRenderHook(ezAfterRender);
    window.addEventListener("are-prefs-synced", easyApply);
}
function ezIncoming(){
    return (state.messages || []).filter((m) => m && m.sender_id !== state.user.id).map((m) => ({m, item:parseMessageContent(m.content)}));
}
function ezAfterRender(){
    if(!state.currentRoom) return;
    const msgs = state.messages || [], lastAt = msgs.length ? msgs[msgs.length - 1].created_at : "";
    if(!ez.ready){ ez.ready = true; ez.at = lastAt || new Date().toISOString(); return; }      // 開いた直後に出ている分は 読み上げない
    const cfg = easyCfg();
    if(!cfg.auto || document.hidden || !speakSupported()){ if(lastAt > ez.at) ez.at = lastAt; return; }
    const fresh = ezIncoming().filter((x) => x.m.created_at > ez.at && x.item && x.item.type === "text" && String(x.item.text || "").trim());
    if(lastAt > ez.at) ez.at = lastAt;
    if(!fresh.length) return;
    const text = fresh.slice(-3).map((x) => senderName(x.m) + "さん、" + x.item.text).join("。 ");
    speakText(text, "easy-" + Date.now());
}
function openEasy(){
    const cfg = easyCfg();
    openSheet(toolHead("🧓 やさしい表示モード", "文字とボタンを大きく、見やすく、さわりやすくします（この端末に保存・ログインした端末で同期）") +
        '<label class="row" style="gap:8px;justify-content:flex-start;font-size:1.1em"><input type="checkbox" data-t="ez:on"' + (cfg.on ? " checked" : "") + '> <b>やさしい表示モードを使う</b></label>' +
        '<div class="meta">大きな文字・広い行間・大きなボタン・動きの少ない画面になります。もっと大きくしたいときは「🔠 見やすさ・読み上げ」の「文字の大きさ」も使えます。</div>' +
        '<label class="row" style="gap:8px;justify-content:flex-start"><input type="checkbox" data-t="ez:auto"' + (cfg.auto ? " checked" : "") + (speakSupported() ? "" : " disabled") + '> 新しいメッセージを、自動で読み上げる（開いているチャットの ことばだけ）</label>' +
        (speakSupported() ? "" : '<div class="meta">このブラウザは、読み上げに対応していません。</div>') +
        '<div class="row" style="flex-wrap:wrap"><button type="button" class="button-secondary" data-t="ez:readlast"' + (speakSupported() ? "" : " disabled") + '>▶ このチャットの最新を読み上げる</button><button type="button" class="button-secondary" data-t="ez:stop">■ 止める</button></div>' +
        '<div class="meta" style="margin-top:6px">見本：<span class="bubble" style="display:inline-block;padding:6px 12px">こんにちは！ ARE です。</span></div>' +
        '<div class="meta">※ 漢字にふりがなを自動でつけることは、できません。読み上げでおぎなってください。メッセージを長押し（右クリック）して「🔊 読み上げ」でも読めます。</div>' + toolClose());
}
function onEasyAction(action, node){
    const cfg = easyCfg();
    if(action === "on"){ cfg.on = !!node.checked; cfWrite("easy", cfg); easyApply(); return; }
    if(action === "auto"){ cfg.auto = !!node.checked; cfWrite("easy", cfg); ez.ready = false; ez.at = ""; if(cfg.auto) showToast("新しく届いたメッセージを、読み上げます。"); return; }
    if(action === "stop"){ speakStop(); return; }
    if(action === "readlast"){
        const list = ezIncoming().filter((x) => x.item && x.item.type === "text" && String(x.item.text || "").trim()).slice(-3);
        if(!list.length){ showToast("読み上げるメッセージが、まだありません。"); return; }
        speakText(list.map((x) => senderName(x.m) + "さん、" + x.item.text).join("。 "), "easy-last-" + Date.now());
    }
}

// =====================================================================
// 12) ミニ検定・クイズを友だちに出す
// =====================================================================
const qz = {draft:null, take:null, cache:{}};
const QZ_MAX_Q = 10;
function qzBlank(){ return {q:"", o:["", "", "", ""], a:0, e:""}; }
const QZ_SAMPLE = {title:"ためしの検定", qs:[
    {q:"1年は 何か月？", o:["10か月", "11か月", "12か月", "13か月"], a:2, e:"1年は 12か月です。"},
    {q:"1日は 何時間？", o:["12時間", "24時間", "36時間", "48時間"], a:1, e:"1日は 24時間です。"},
    {q:"にじの色は いくつ（ふつうの数え方）？", o:["3つ", "5つ", "7つ", "9つ"], a:2, e:"赤・だいだい・黄・緑・青・あい・むらさきの 7色です。"}]};
function openQuizMaker(){
    if(!state.currentRoom){ showToast("クイズを出したいチャットを、先に開いてください。"); return; }
    qz.draft = {title:"", qs:[qzBlank()]};
    qzPaintMaker();
}
function qzCollect(){
    const d = qz.draft; if(!d) return;
    const t = $("qzTitle"); if(t) d.title = t.value;
    d.qs.forEach((q, i) => {
        const g = (s) => { const n = $(s + i); return n ? n.value : ""; };
        q.q = g("qzQ"); q.e = g("qzE"); q.o = [0, 1, 2, 3].map((k) => { const n = $("qzO" + i + "_" + k); return n ? n.value : ""; });
        const r = document.querySelector('input[name="qzA' + i + '"]:checked'); if(r) q.a = Number(r.value) || 0;
    });
}
function qzPaintMaker(){
    const d = qz.draft;
    openSheet(toolHead("🎓 ミニ検定をつくる", "最大 " + QZ_MAX_Q + " 問・4択。チャットに出すと、みんなが挑戦できます（答えはメッセージの中に入っています。友だち同士の遊び向けです）") +
        '<label for="qzTitle">検定の名前（40文字まで）</label><input id="qzTitle" type="text" maxlength="40" placeholder="例：わたしのことクイズ" value="' + escapeHtml(d.title) + '">' +
        d.qs.map((q, i) => '<div class="admin-card"><b>第' + (i + 1) + '問</b>' + (d.qs.length > 1 ? ' <button type="button" class="button-secondary" data-t="qz:del" data-i="' + i + '" aria-label="この問題を消す">🗑</button>' : "") +
            '<input id="qzQ' + i + '" type="text" maxlength="100" placeholder="問題（100文字まで）" value="' + escapeHtml(q.q) + '">' +
            [0, 1, 2, 3].map((k) => '<div class="row" style="flex-wrap:nowrap"><label style="white-space:nowrap"><input type="radio" name="qzA' + i + '" value="' + k + '"' + (q.a === k ? " checked" : "") + ' aria-label="これが正解"> 正解</label><input id="qzO' + i + '_' + k + '" type="text" maxlength="40" placeholder="' + "ABCD"[k] + '（40文字まで' + (k >= 2 ? "・空でもOK" : "") + '）" value="' + escapeHtml(q.o[k]) + '" style="flex:1"></div>').join("") +
            '<input id="qzE' + i + '" type="text" maxlength="100" placeholder="解説（なくてもOK・100文字まで）" value="' + escapeHtml(q.e) + '"></div>').join("") +
        '<div class="row" style="flex-wrap:wrap"><button type="button" class="button-secondary" data-t="qz:add"' + (d.qs.length >= QZ_MAX_Q ? " disabled" : "") + '>＋ 問題をふやす</button><button type="button" class="button-secondary" data-t="qz:sample">れいを入れる</button></div>' +
        '<div class="row"><button type="button" class="button" data-t="qz:post">チャットに出す</button></div>' + toolClose());
}
function qzBuild(){
    qzCollect();
    const d = qz.draft, title = d.title.trim();
    if(!title) return {err:"検定の名前を入れてください。"};
    const qs = [];
    for(let i = 0; i < d.qs.length; i++){
        const q = d.qs[i], text = q.q.trim();
        if(!text) return {err:"第" + (i + 1) + "問の問題文を入れてください。"};
        const opts = [], map = {};
        q.o.forEach((o, k) => { const t = o.trim(); if(t){ map[k] = opts.length; opts.push(t); } });
        if(opts.length < 2) return {err:"第" + (i + 1) + "問は、選択肢を2つ以上 入れてください。"};
        if(!(q.a in map)) return {err:"第" + (i + 1) + "問の「正解」に、空の選択肢が えらばれています。"};
        if(new Set(opts).size !== opts.length) return {err:"第" + (i + 1) + "問に、同じ選択肢が あります。"};
        qs.push({q:text, o:opts, a:map[q.a], e:q.e.trim()});
    }
    const payload = {type:"quiz", id:"q" + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), title, q:qs};
    if(JSON.stringify(payload).length > 11000) return {err:"内容が長すぎます。問題や解説を すこし短くしてください。"};
    return {payload};
}
async function onQuizAction(action, node){
    if(action === "add"){ qzCollect(); if(qz.draft.qs.length < QZ_MAX_Q) qz.draft.qs.push(qzBlank()); qzPaintMaker(); return; }
    if(action === "del"){ qzCollect(); qz.draft.qs.splice(Number(node.dataset.i), 1); if(!qz.draft.qs.length) qz.draft.qs.push(qzBlank()); qzPaintMaker(); return; }
    if(action === "sample"){ qz.draft = {title:QZ_SAMPLE.title, qs:QZ_SAMPLE.qs.map((q) => ({q:q.q, o:q.o.slice(), a:q.a, e:q.e}))}; qzPaintMaker(); return; }
    if(action === "post"){
        const r = qzBuild();
        if(r.err){ showToast(r.err); return; }
        node.disabled = true;
        try{ await sendMessagePayload(r.payload, {keepInput:true}); closeSheet(); showToast("チャットに出しました。"); }
        finally{ node.disabled = false; }
        return;
    }
    const t = qz.take; if(!t) return;
    if(action === "pick"){
        if(t.picked !== null) return;
        t.picked = Number(node.dataset.i);
        if(t.picked === t.item.q[t.i].a) t.score++;
        quizPaintTake(); return;
    }
    if(action === "next"){ t.i++; t.picked = null; quizPaintTake(); return; }
    if(action === "again"){ quizTake(t.item.id); return; }
    if(action === "send"){
        const n = t.item.q.length;
        if(!state.currentRoom){ showToast("結果を送るチャットを、先に開いてください。"); return; }
        await sendMessagePayload({type:"text", text:"🎓 「" + t.item.title + "」の結果：" + t.score + " / " + n + " 点（" + quizRank(t.score, n) + "）"}, {keepInput:true});
        showToast("結果を送りました。");
    }
}
function quizRank(score, n){
    const r = n ? score / n : 0;
    return r >= 1 ? "満点！マスター" : r >= 0.8 ? "ゆうしゅう" : r >= 0.5 ? "がんばりました" : "もうすこし";
}
function quizTake(id){
    const item = qz.cache[id];
    if(!item || !Array.isArray(item.q) || !item.q.length){ showToast("この検定は、いま開けません。"); return; }
    qz.take = {item, i:0, score:0, picked:null};
    quizPaintTake();
}
function quizPaintTake(){
    const t = qz.take, n = t.item.q.length;
    if(t.i >= n){
        const res = cfRead("qzres", {}) || {};
        if(typeof res[t.item.id] !== "number" || t.score > res[t.item.id]){
            res[t.item.id] = t.score; const ks = Object.keys(res); if(ks.length > 200) delete res[ks[0]];
            cfWrite("qzres", res);
        }
        openSheet(toolHead("🎓 " + escapeHtml(t.item.title), "けっか") + '<div class="omi-box"><div class="omi-level omi-ok">' + t.score + ' / ' + n + '</div><div class="omi-word">' + escapeHtml(quizRank(t.score, n)) + '</div></div>' +
            '<div class="row" style="flex-wrap:wrap"><button type="button" class="button-secondary" data-t="qz:again">もういちど</button><button type="button" class="button" data-t="qz:send">結果をチャットに送る</button></div>' + toolClose());
        return;
    }
    const q = t.item.q[t.i], done = t.picked !== null;
    openSheet(toolHead("🎓 " + escapeHtml(t.item.title), "第 " + (t.i + 1) + " 問 / " + n + "　　いまの正解数：" + t.score) +
        '<div class="admin-card" style="font-size:1.1em"><b>' + escapeHtml(q.q) + '</b></div>' +
        q.o.map((o, k) => '<button type="button" class="' + (done && k === q.a ? "" : "button-secondary") + '" style="display:block;width:100%;text-align:left;margin:4px 0;' + (done && k === q.a ? "outline:2px solid var(--success)" : done && k === t.picked ? "outline:2px solid var(--danger)" : "") + '" data-t="qz:pick" data-i="' + k + '"' + (done ? " disabled" : "") + '>' + "ABCD"[k] + '．' + escapeHtml(o) + (done && k === q.a ? "　✅" : done && k === t.picked ? "　❌" : "") + '</button>').join("") +
        (done ? '<div class="admin-card"><b>' + (t.picked === q.a ? "⭕ 正解！" : "❌ ざんねん。正解は " + "ABCD"[q.a] + " です") + '</b>' + (q.e ? '<div>' + escapeHtml(q.e) + '</div>' : "") + '</div><div class="row"><button type="button" class="button" data-t="qz:next">' + (t.i + 1 >= n ? "結果を見る" : "次の問題へ") + '</button></div>' : "") + toolClose());
}
