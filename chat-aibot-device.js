"use strict";
// ===== 端末内エンジン（スマホ・タブレット用のローカルエンジン）2026-12-07 =====
// PC の localengine が なくても、この端末（ブラウザ）の 中だけで 動く「ちいさな ローカルエンジン」。
// ・できること：よくある質問（QA.json）・けいさん・覚えさせたこと（この端末の localStorage だけ）・バックアップ／ふっかつ
// ・外へは 何も 送らない（Supabase・GAS・有料API・インターネットへ つながない）
// ・chat-aibot-local.js の api() が、本物の エンジン（PC／別端末）に つながらない とき だけ ここへ 回す。 本物と 同じ /api/… の 形で こたえる
(function(){
    const KEY = "are_le_dev_mem_v1", MAX = 400, LEN = 200;
    const now = () => (window.performance && performance.now) ? performance.now() : Date.now();
    const kinds = {short: 1, long: 1, knowledge: 1, work: 1};
    function load(){ try{ const j = JSON.parse(localStorage.getItem(KEY) || "{}"); return {next: Math.max(1, +j.next || 1), items: Array.isArray(j.items) ? j.items.filter((m) => m && typeof m.text === "string") : []}; }catch(_e){ return {next: 1, items: []}; } }
    function save(d){ try{ d.items = d.items.slice(-MAX); localStorage.setItem(KEY, JSON.stringify(d)); return true; }catch(_e){ return false; } }
    const err = (status, msg) => ({ok: false, status: status, error: msg, device: true});
    const grams = (s) => { const t = String(s).replace(/[\s、。，．,.!?！？「」『』（）()]/g, ""), out = new Set(); for(let i = 0; i < t.length - 1; i++) out.add(t.slice(i, i + 2)); return out; };

    // ---- けいさん（安全な 四則演算。 eval は つかわない）----
    function calc(text){
        let t = String(text || "").replace(/[０-９．＋－＊／（）％＾]/g, (c) => ({"０": "0", "１": "1", "２": "2", "３": "3", "４": "4", "５": "5", "６": "6", "７": "7", "８": "8", "９": "9", "．": ".", "＋": "+", "－": "-", "＊": "*", "／": "/", "（": "(", "）": ")", "％": "%", "＾": "^"}[c]));
        t = t.replace(/×/g, "*").replace(/÷/g, "/").replace(/ー/g, "-").replace(/,/g, "");
        const m = t.match(/[0-9(][0-9\s.+\-*/()^%]*[0-9)]/g); if(!m) return null;
        const ex = m.sort((a, b) => b.length - a.length)[0].replace(/\s+/g, ""); if(!/[+\-*/^%]/.test(ex) || ex.length < 3) return null;
        let i = 0;
        const peek = () => ex[i], num = () => { const st = i; while(i < ex.length && /[0-9.]/.test(ex[i])) i++; if(st === i) throw new Error("num"); const v = parseFloat(ex.slice(st, i)); if(!isFinite(v)) throw new Error("num"); return v; };
        function prim(){ if(peek() === "("){ i++; const v = add(); if(peek() !== ")") throw new Error("paren"); i++; return v; } if(peek() === "-"){ i++; return -prim(); } if(peek() === "+"){ i++; return prim(); } return num(); }
        function pow(){ let b = prim(); while(peek() === "^"){ i++; const e = prim(); b = Math.pow(b, e); } while(peek() === "%"){ i++; b = b / 100; } return b; }
        function mul(){ let v = pow(); while(peek() === "*" || peek() === "/"){ const o = ex[i++]; const r = pow(); v = o === "*" ? v * r : v / r; } return v; }
        function add(){ let v = mul(); while(peek() === "+" || peek() === "-"){ const o = ex[i++]; const r = mul(); v = o === "+" ? v + r : v - r; } return v; }
        try{ const v = add(); if(i !== ex.length || !isFinite(v)) return null; const r = Math.round(v * 1e10) / 1e10; return {expr: ex, value: r}; }catch(_e){ return null; }
    }

    async function chat(body){
        const t0 = now(), text = String((body && body.message) || "").trim().slice(0, 2000);
        if(!text) return err(400, "文章が ありません");
        const fin = (reply, via, extra) => Object.assign({ok: true, reply: reply, via: via, ms: Math.round(now() - t0), device: true}, extra || {});
        const d = load();
        // 覚えて
        if(/(何を覚え|なにを覚え|覚えてること|覚えていること|記憶を見せ|記憶一覧|覚えてる[？?])/.test(text)){
            return fin(d.items.length ? "覚えていることは、これだよ。\n" + d.items.slice(-8).map((m) => "・" + m.text).join("\n") : "まだ、覚えていることは ありません。「〇〇って覚えて」と 話しかけてね。", "memory");
        }
        if(/(覚えて|おぼえて|記憶して|メモして)/.test(text) && text.length <= 260){
            let x = text.replace(/(を|って|こと)?(覚えておいて|おぼえておいて|覚えて|おぼえて|記憶して|メモしておいて|メモして)(ね|ください|下さい|ほしい|欲しい)?[。.!！]*$/, "").trim(); if(!x) x = text.replace(/^.*[：:]/, "").trim();
            if(x) return fin("「" + x.slice(0, LEN) + "」を 覚えて おきますか？（下の ボタンで 保存します）", "memory-proposal", {memoryProposal: {kind: "long", text: x.slice(0, LEN)}});
            return fin("何を 覚えれば いいか、いっしょに 書いてね。（例：「好きな色は青、覚えて」）", "fallback");
        }
        // けいさん
        const c = calc(text); if(c) return fin(c.expr + " ＝ " + c.value, "calc");
        // よくある質問（ブラウザ内の QA.json）
        let qa = ""; try{ if(typeof aibQaAnswer === "function") qa = await aibQaAnswer(text); }catch(_e){ qa = ""; }
        if(qa) return fin(qa, "qa");
        // 覚えさせたことから
        if(d.items.length){
            const g = grams(text), sc = d.items.map((m) => { let n = 0; grams(m.text).forEach((x) => { if(g.has(x)) n++; }); return {m: m, n: n}; }).filter((x) => x.n >= 2).sort((a, b) => b.n - a.n).slice(0, 3);
            if(sc.length) return fin("覚えていることの 中に、近い ものが ありました。\n" + sc.map((x) => "・" + x.m.text).join("\n"), "memory");
        }
        return fin("この端末の 中では、よくある質問・けいさん・覚えさせたことだけ こたえられます。くわしい 会話は、PC の ローカルエンジンに つなぐと できます（⚙せってい →「ローカルエンジン」）。", "fallback");
    }

    async function handle(method, path, body){
        method = String(method || "GET").toUpperCase(); const u = String(path || ""), p = u.split("?")[0];
        if(method === "GET" && p === "/api/health") return {ok: true, name: "device", device: true, version: "1"};
        if(method === "GET" && p === "/api/pair") return {ok: true, device: true, token: "device"};
        if(method === "GET" && p === "/api/engine/status"){
            let n = 0; try{ if(typeof aibQaLoad === "function") n = (await aibQaLoad()).length; }catch(_e){}
            return {ok: true, device: true, qa: {total: n, valid: n, invalid: 0}, memory: {count: load().items.length}, llm: {available: false, model: ""}};
        }
        if(method === "POST" && p === "/api/chat") return chat(body || {});
        const d = load();
        if(method === "GET" && p === "/api/memory/list"){ const lim = Math.max(1, Math.min(200, parseInt((u.split("limit=")[1] || "100"), 10) || 100)); return {ok: true, device: true, items: d.items.slice(-lim).reverse().map((m) => ({id: m.id, kind: m.kind || "long", text: m.text, tags: m.tags || "", ts: m.ts || 0}))}; }
        if(method === "POST" && p === "/api/memory/save"){
            const text = String((body && body.text) || "").trim().slice(0, LEN); if(!text) return err(400, "空です"); if(!(body && body.confirm === true)) return err(400, "確認が ひつようです");
            if(d.items.some((m) => m.text === text)) return {ok: true, device: true, duplicate: true};
            d.items.push({id: d.next++, kind: kinds[body.kind] ? body.kind : "long", text: text, tags: "", ts: Date.now()}); return save(d) ? {ok: true, device: true} : err(507, "保存できませんでした（ブラウザの 保存容量）");
        }
        const mm = /^\/api\/memory\/(\d+)$/.exec(p);
        if(mm && method === "DELETE"){ const id = +mm[1], n = d.items.length; d.items = d.items.filter((m) => m.id !== id); save(d); return n === d.items.length ? err(404, "見つかりません") : {ok: true, device: true}; }
        if(mm && method === "PUT"){ const id = +mm[1], m = d.items.find((x) => x.id === id); if(!m) return err(404, "見つかりません"); const t = String((body && body.text) || "").trim().slice(0, LEN); if(!t) return err(400, "空です"); m.text = t; m.tags = String((body && body.tags) || "").slice(0, 100); save(d); return {ok: true, device: true}; }
        if(method === "GET" && p === "/api/memory/export") return {ok: true, device: true, backup: {app: "localengine-device", version: 1, exportedAt: Date.now(), items: d.items}};
        if(method === "POST" && p === "/api/memory/restore"){
            const b = body && body.backup; if(!b || !Array.isArray(b.items)) return err(400, "バックアップの 形が ちがいます");
            const src = b.items.filter((m) => m && typeof m.text === "string" && m.text.trim()).slice(0, MAX); if(body.replace){ d.items = []; }
            let k = 0; src.forEach((m) => { const t = m.text.trim().slice(0, LEN); if(d.items.some((x) => x.text === t)) return; d.items.push({id: d.next++, kind: kinds[m.kind] ? m.kind : "long", text: t, tags: String(m.tags || "").slice(0, 100), ts: +m.ts || Date.now()}); k++; });
            save(d); return {ok: true, device: true, restored: k};
        }
        return err(404, "この端末の エンジンでは できません");
    }
    window.TomopeeDevice = {handle: handle, calc: calc, key: KEY};
})();
