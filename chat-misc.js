"use strict";
// ===== GIFを送る / 「要約して」ボタン =====

function initMisc(){
    registerTool("mi", onMiscAction);
    // GIF
    const gifBtn = $("gifButton"), gifIn = $("gifInput");
    if(gifBtn && gifIn){
        gifBtn.addEventListener("click", () => gifIn.click());
        gifIn.addEventListener("change", () => {
            const files = [...gifIn.files].filter((f) => f.type === "image/gif" || /\.gif$/i.test(f.name));
            if(!files.length){ showToast("GIFファイルを選んでください。"); gifIn.value = ""; return; }
            gifIn.value = "";
            runTool(() => handleFiles(files, "image"));
        });
    }
    // 要約
    const sumBtn = $("summaryButton");
    if(sumBtn) sumBtn.addEventListener("click", () => runTool(() => openSummary(100)));
}

// ---------- 要約して ----------
function openSummary(limit){
    if(!state.currentRoom){ showToast("先にチャットを開いてください。"); return; }
    const all = textMessages(), msgs = limit ? all.slice(-limit) : all;
    let body;
    if(msgs.length < 3) body = '<div class="empty-list">要約するには、文字のメッセージが3件以上必要です。</div>';
    else{
        const kw = aiKeywords(msgs, 30), sum = aiSummary(msgs, kw), top = kw.slice(0, 8);
        body = '<div class="admin-card"><b>📝 要約（重要そうな文）</b>' + (sum.length ? '<ul>' + sum.map((s) => '<li>' + escapeHtml(s) + '</li>').join("") + '</ul>' : '<div class="meta">要約できる文が見つかりませんでした。</div>') + '</div>' +
            '<div class="admin-card"><b>🔑 よく出た言葉</b><div class="memo-chips">' + top.map(([w, n]) => '<span class="chip">' + escapeHtml(w) + ' ×' + n + '</span>').join("") + '</div></div>';
    }
    openSheet(toolHead("📝 要約して", escapeHtml(roomTitle(state.currentRoom)) + " の文字メッセージ " + msgs.length + " 件を、この端末の中だけで要約しました。あなただけに表示されます（相手には送られません）。ルールで抜き出すだけなので、精度は限定的です。") +
        '<div class="row" style="justify-content:flex-start"><button type="button" class="' + (limit === 30 ? "button" : "button-secondary") + '" data-t="mi:sum30">直近30件</button><button type="button" class="' + (limit === 100 ? "button" : "button-secondary") + '" data-t="mi:sum100">直近100件</button><button type="button" class="' + (!limit ? "button" : "button-secondary") + '" data-t="mi:sumall">読み込み済みすべて</button></div>' +
        body + '<div class="row"><button type="button" class="button-secondary" data-t="mi:ai">詳しい分析へ</button></div>' + toolClose());
}

function onMiscAction(action, node){
    if(action === "sum30") return openSummary(30);
    if(action === "sum100") return openSummary(100);
    if(action === "sumall") return openSummary(0);
    if(action === "ai") return openAi();
}
