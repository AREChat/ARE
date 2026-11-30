"use strict";

// ===== 会話履歴のZIP保存（端末に保存。サーバー側の履歴は削除しません） =====
const crcTable = (() => {
    const table = new Uint32Array(256);
    for(let n = 0; n < 256; n++){
        let v = n;
        for(let k = 0; k < 8; k++) v = v & 1 ? 0xEDB88320 ^ (v >>> 1) : v >>> 1;
        table[n] = v >>> 0;
    }
    return table;
})();

function crc32(bytes){
    let c = 0xFFFFFFFF;
    for(let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
}

function makeZip(files){
    const enc = new TextEncoder(), chunks = [], central = [];
    let offset = 0;
    const now = new Date();
    const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const u16 = (v) => new Uint8Array([v & 255,(v >> 8) & 255]);
    const u32 = (v) => new Uint8Array([v & 255,(v >> 8) & 255,(v >> 16) & 255,(v >>> 24) & 255]);
    const cat = (...arr) => {
        const out = new Uint8Array(arr.reduce((s,a) => s + a.length,0));
        let p = 0;
        arr.forEach((a) => { out.set(a,p); p += a.length; });
        return out;
    };
    for(const f of files){
        const name = enc.encode(f.name), data = f.data, crc = crc32(data);
        const local = cat(u32(0x04034b50),u16(20),u16(0x0800),u16(0),u16(dosTime),u16(dosDate),u32(crc),u32(data.length),u32(data.length),u16(name.length),u16(0),name,data);
        central.push(cat(u32(0x02014b50),u16(20),u16(20),u16(0x0800),u16(0),u16(dosTime),u16(dosDate),u32(crc),u32(data.length),u32(data.length),u16(name.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(offset),name));
        chunks.push(local);
        offset += local.length;
    }
    const cd = cat(...central);
    return new Blob([...chunks,cd,cat(u32(0x06054b50),u16(0),u16(0),u16(files.length),u16(files.length),u32(cd.length),u32(offset),u16(0))],{type:"application/zip"});
}

function downloadBlob(blob,fileName){
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url),60000);
}

const exportKey = () => "are_export_last_" + state.user.id;

function contentLine(content){
    const item = parseMessageContent(content);
    if(item.type === "text") return item.text || "";
    if(item.type === "poll") return "[アンケート] " + (item.question || "");
    if(item.type === "game") return "[対戦] " + (item.kind === "move" ? "手を打ちました" : "対戦を開始");
    if(item.type === "board") return "[日程調整] " + (item.title || "");
    if(item.type === "contact") return "[連絡先] " + (item.name || "");
    if(item.type === "live") return "[ライブ位置共有]";
    if(item.type === "itin") return "[行動予定表] " + (item.title || "");
    if(item.type === "capsule") return "[タイムカプセル] " + (item.text || "").slice(0, 40);
    if(item.type === "yosegaki_open") return "[寄せ書き] " + (item.title || "");
    if(item.type === "yosegaki") return "[寄せ書きカード] " + (item.title || "");
    if(item.type === "bday") return "[誕生日] " + (item.name || "");
    if(item.type === "quiz") return "[ミニ検定] " + (item.title || "");
    return "[" + item.type + "] " + (item.name || "添付ファイル");
}

async function exportHistory(mode){
    const client = requireClient();
    const cutoff = new Date(Date.now() - 30 * 86400000).toISOString();
    let since = null;
    try{ since = mode === "old" ? localStorage.getItem(exportKey()) : null; }catch(_e){ /* 保存できなくても続ける */ }
    const files = [], used = new Set();
    el.exportAllButton.disabled = true;
    try{
        for(const room of state.rooms){
            await ensureMemberProfiles(room);
            const lines = [];
            let from = 0;
            for(;;){
                let q = client.from(TABLES.messages).select("sender_id,content,created_at").eq("room_id",room.id).order("created_at",{ascending:true}).range(from,from + 999);
                if(mode === "old") q = q.lt("created_at",cutoff);
                if(since) q = q.gt("created_at",since);
                const r = await q;
                if(r.error) throw r.error;
                (r.data || []).forEach((m) => {
                    const who = m.sender_id === state.user.id ? "あなた" : profileDisplayName(feat.known.get(m.sender_id));
                    lines.push("[" + new Date(m.created_at).toLocaleString("ja-JP") + "] " + who + "：" + contentLine(m.content).replace(/\r?\n/g,"\n    "));
                });
                if(!r.data || r.data.length < 1000) break;
                from += 1000;
            }
            if(!lines.length) continue;
            const title = room.is_group ? room.name : profileDisplayName(room.partner);
            const base = String(title).replace(/[\\/:*?"<>|]/g,"_").slice(0,40) || "chat";
            let name = base + ".txt", i = 2;
            while(used.has(name)) name = base + "_" + (i++) + ".txt";
            used.add(name);
            files.push({name:name,data:new TextEncoder().encode("\uFEFF" + (room.is_group ? "グループ：" : "相手：") + title + "\n保存日時：" + new Date().toLocaleString("ja-JP") + "\n\n" + lines.join("\n") + "\n")});
        }
        await addOwnExtras(files, mode, cutoff, since);
        if(!files.length){ showToast("保存する履歴はありません。"); return false; }
        const d = new Date();
        const stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2,"0") + String(d.getDate()).padStart(2,"0");
        downloadBlob(makeZip(files),"ARE会話履歴_" + stamp + ".zip");
        try{ localStorage.setItem(exportKey(),mode === "old" ? cutoff : new Date().toISOString()); }catch(_e){ /* 保存できなくても続ける */ }
        showToast("会話履歴をZIPで保存しました。");
        return true;
    }catch(error){
        showToast(featError(error));
        return false;
    }finally{
        el.exportAllButton.disabled = false;
    }
}

/** 自分のストーリー（アーカイブ含む）・メモ・CO2記録をZIPに足す。失敗しても会話履歴の保存は続ける */
async function addOwnExtras(files, mode, cutoff, since){
    const client = requireClient(), enc = (t) => new TextEncoder().encode("\uFEFF" + t);
    try{
        let q = client.from("stories").select("id,body,image_path,media_extra,meta,bg,created_at,expires_at").eq("user_id", state.user.id).order("created_at", {ascending:true}).limit(1000);
        if(mode === "old") q = q.lt("created_at", cutoff);
        if(since) q = q.gt("created_at", since);
        const r = await q;
        if(!r.error && r.data && r.data.length){
            const lines = [], now = Date.now();
            let imgCount = 0;
            for(const st of r.data){
                const archived = new Date(st.expires_at).getTime() <= now;
                const paths = mediaPathsOf(st), names = [];
                let missing = 0;
                for(let k = 0; k < paths.length; k++){
                    if(imgCount >= 300 || drivePathId(paths[k])){ missing++; continue; }
                    try{
                        const dl = await client.storage.from("post-images").download(paths[k]);
                        if(!dl.error && dl.data){
                            imgCount++;
                            const ext = (/\.([A-Za-z0-9]{2,5})$/.exec(paths[k]) || [0, "jpg"])[1].toLowerCase();
                            const nm = "ストーリー/" + String(imgCount).padStart(3, "0") + "_" + st.created_at.slice(0, 10) + (paths.length > 1 ? "_" + (k + 1) : "") + "." + ext;
                            names.push(nm);
                            files.push({name:nm, data:new Uint8Array(await dl.data.arrayBuffer())});
                        }else missing++;
                    }catch(_e){ missing++; /* 1枚の失敗は無視 */ }
                }
                const mt = st.meta && typeof st.meta === "object" ? st.meta : null, extra = [];
                if(mt && mt.poll) extra.push("投票：" + String(mt.poll.q || "") + "（" + String(mt.poll.a || "") + " / " + String(mt.poll.b || "") + "）");
                if(mt && mt.q) extra.push("質問：" + String(mt.q.t || ""));
                if(mt && mt.cd) extra.push("カウントダウン：" + String(mt.cd.t || ""));
                lines.push("[" + new Date(st.created_at).toLocaleString("ja-JP") + "] " + (archived ? "（アーカイブ）" : "（公開中）") + (st.body ? " " + st.body.replace(/\r?\n/g, "\n    ") : "") + (names.length ? "  画像：" + names.join("、") : "") + (missing ? "  （" + missing + "個は、ドライブの保管・保存の上限などで含まれていません）" : "") + (extra.length ? "  " + extra.join(" ／ ") : ""));
            }
            files.push({name:"ストーリー.txt", data:enc("自分のストーリー（公開中とアーカイブ）\n\n" + lines.join("\n") + "\n")});
        }
    }catch(_e){ /* ストーリーが取得できなくても続ける */ }
    if(mode !== "all") return;
    try{
        const m = await client.from("user_memos").select("kind,title,body,items,labels,pinned,archived,deleted_at,created_at").eq("user_id", state.user.id).is("deleted_at", null).order("created_at", {ascending:true}).limit(500);
        if(!m.error && m.data && m.data.length){
            files.push({name:"Keepメモ.txt", data:enc(m.data.map((x) => "■ " + (x.title || "(無題)") + (x.pinned ? " 📌" : "") + (x.archived ? "（アーカイブ）" : "") + "\n" + (x.kind === "list" ? (x.items || []).map((i) => (i.d ? "[x] " : "[ ] ") + (i.t || "")).join("\n") : x.body || "") + ((x.labels || []).length ? "\nラベル：" + x.labels.join(", ") : "")).join("\n\n") + "\n")});
        }
    }catch(_e){ /* メモが取得できなくても続ける */ }
    try{
        const c = await client.from("user_co2_logs").select("day,category,amount,kg,note").eq("user_id", state.user.id).order("day", {ascending:true}).limit(2000);
        if(!c.error && c.data && c.data.length) files.push({name:"CO2記録.txt", data:enc(c.data.map((x) => x.day + "  " + x.category + "  " + x.amount + "  " + x.kg + "kg" + (x.note ? "  " + x.note : "")).join("\n") + "\n")});
    }catch(_e){ /* CO2記録が取得できなくても続ける */ }
}
