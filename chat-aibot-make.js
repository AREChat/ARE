"use strict";
// ===== カスタマイズAI：AI の答えを「ファイル」にする（2026-12-06）=====
// ・txt / Word(.docx) / Excel(.xlsx) / PowerPoint(.pptx) / PDF / PNG / JPEG / WebP / MP3 / MP4 を、この端末の中だけで つくる（サーバー・GAS には 送らない）。
// ・もとは AI の答えの文章。見出し（# や 【】）・箇条書き・表（| 区切り）を 読みとって、形に あわせる。
// ・MP3：答えの中の 音名（C4 D4 E4:2 R ／ ドレミ）を メロディにする。音名が なければ 文字から メロディを つくる。
// ・MP4：スライド風の 動画。録画できる 形式は ブラウザ しだい（mp4 が 録れない ブラウザは webm になり、その旨を 伝える）。
// ・ここは 部品だけ（画面は chat-aibot-extra.js）。
(function(){
    const enc = new TextEncoder();
    const u8 = (s) => enc.encode(String(s));
    const xe = (s) => String(s == null ? "" : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const FONT = '"Hiragino Sans","Noto Sans JP","Yu Gothic","Meiryo","Noto Sans CJK JP",sans-serif';
    const FORMATS = {
        txt: {label: "テキスト（.txt）", ext: "txt", mime: "text/plain"},
        docx: {label: "Word（.docx）", ext: "docx", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"},
        xlsx: {label: "Excel（.xlsx）", ext: "xlsx", mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"},
        pptx: {label: "PowerPoint（.pptx）", ext: "pptx", mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation"},
        pdf: {label: "PDF（.pdf）", ext: "pdf", mime: "application/pdf"},
        png: {label: "画像（PNG）", ext: "png", mime: "image/png"},
        jpeg: {label: "画像（JPEG）", ext: "jpg", mime: "image/jpeg"},
        webp: {label: "画像（WebP）", ext: "webp", mime: "image/webp"},
        mp3: {label: "音楽（MP3）", ext: "mp3", mime: "audio/mpeg"},
        mp4: {label: "動画（MP4）", ext: "mp4", mime: "video/mp4"}
    };
    // 文章の中の 言い方から、どの形式か 当てる（「エクセルで 表を つくって」など）
    const FMT_WORDS = [
        ["pptx", /(power\s*point|パワーポイント|パワポ|スライド|pptx|プレゼン)/i], ["xlsx", /(excel|エクセル|xlsx|スプレッドシート|表計算)/i],
        ["docx", /(word|ワード|docx|ドキュメント)/i], ["pdf", /(pdf|ＰＤＦ)/i], ["mp3", /(mp3|音楽|メロディ|曲を|着信音|効果音|サウンド)/i],
        ["mp4", /(mp4|動画|ムービー|ビデオ)/i], ["webp", /(webp)/i], ["jpeg", /(jpeg|jpg|ジェイペグ)/i], ["png", /(png|画像|イラスト|カード|写真)/i],
        ["txt", /(txt|テキストファイル|メモ帳|テキスト)/i]
    ];
    function guessFormat(text){
        const t = String(text || ""); if(!/(作っ|つくっ|作成|作る|つくる|書き出|ファイルに|にして|で出して|出力)/.test(t)) return "";
        for(const f of FMT_WORDS) if(f[1].test(t)) return f[0];
        return "";
    }

    // ---------- 文章 → ブロック ----------
    const cleanInline = (s) => String(s).replace(/\*\*(.+?)\*\*/g, "$1").replace(/__(.+?)__/g, "$1").replace(/`([^`]+)`/g, "$1").replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, "$1（$2）").replace(/\s+$/g, "");
    function parse(text){
        const lines = String(text || "").replace(/\r/g, "").split("\n"), out = [];
        let fence = false, tbl = null;
        const flush = () => { if(tbl){ if(tbl.length) out.push({t: "tbl", rows: tbl}); tbl = null; } };
        for(let raw of lines){
            if(/^\s*```/.test(raw)){ flush(); fence = !fence; continue; }
            const ln = raw.replace(/\s+$/, "");
            if(!ln.trim()){ flush(); out.push({t: "br"}); continue; }
            if(!fence){
                if(/^\s*\|.*\|\s*$/.test(ln) || (ln.includes("|") && ln.split("|").length >= 3)){
                    const cells = ln.trim().replace(/^\||\|$/g, "").split("|").map((c) => cleanInline(c.trim()));
                    if(cells.every((c) => /^:?-{2,}:?$/.test(c) || c === "")){ if(!tbl) tbl = []; continue; }
                    if(!tbl) tbl = []; tbl.push(cells); continue;
                }
                if(ln.includes("\t") && ln.split("\t").length >= 2){ if(!tbl) tbl = []; tbl.push(ln.split("\t").map((c) => cleanInline(c.trim()))); continue; }
            }
            flush();
            let m;
            if((m = /^\s*(#{1,4})\s+(.+)$/.exec(ln))){ out.push({t: "h", lv: Math.min(m[1].length, 3), text: cleanInline(m[2])}); continue; }
            if((m = /^\s*【(.{1,40})】\s*$/.exec(ln))){ out.push({t: "h", lv: 2, text: cleanInline(m[1])}); continue; }
            if((m = /^\s*[■◆●▼▶]\s*(.{1,50})$/.exec(ln)) && !fence){ out.push({t: "h", lv: 2, text: cleanInline(m[1])}); continue; }
            if((m = /^\s*(?:[-*・•]|\d{1,2}[.)．、])\s+(.+)$/.exec(ln)) && !fence){ out.push({t: "li", text: cleanInline(m[1])}); continue; }
            out.push({t: "p", text: cleanInline(ln.trim())});
        }
        flush();
        const res = []; for(const b of out){ if(b.t === "br" && (!res.length || res[res.length - 1].t === "br")) continue; res.push(b); }
        while(res.length && res[res.length - 1].t === "br") res.pop();
        return res;
    }
    function titleOf(blocks, fallback){
        for(const b of blocks){ if(b.t === "h") return b.text.slice(0, 40); }
        for(const b of blocks){ if(b.t === "p" || b.t === "li"){ const t = b.text.replace(/[。！？!?].*$/, "").trim(); if(t) return t.slice(0, 30); } }
        return fallback || "AIの回答";
    }
    const plain = (blocks) => blocks.map((b) => b.t === "br" ? "" : b.t === "tbl" ? b.rows.map((r) => r.join("\t")).join("\n") : (b.t === "li" ? "・" : "") + b.text).join("\n");

    // ---------- ZIP（Office 系で つかう）----------
    function zip(files){
        if(typeof makeZip === "function") return makeZip(files.map((f) => ({name: f[0], data: typeof f[1] === "string" ? u8(f[1]) : f[1]})));
        throw new Error("zip_missing");
    }
    const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", PKG = "http://schemas.openxmlformats.org/package/2006/relationships";
    const blobOf = (data, fmt) => new Blob([data], {type: FORMATS[fmt].mime});

    // ---------- Word ----------
    function docx(blocks, title){
        const run = (t, o) => { o = o || {}; return '<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Yu Gothic"/>' + (o.b ? "<w:b/>" : "") + (o.color ? '<w:color w:val="' + o.color + '"/>' : "") + '<w:sz w:val="' + (o.sz || 22) + '"/></w:rPr><w:t xml:space="preserve">' + xe(t) + "</w:t></w:r>"; };
        const para = (t, o) => "<w:p><w:pPr>" + (o && o.ind ? '<w:ind w:left="' + o.ind + '" w:hanging="260"/>' : "") + '<w:spacing w:after="' + ((o && o.sp) != null ? o.sp : 100) + '"/>' + (o && o.keep ? "<w:keepNext/>" : "") + "</w:pPr>" + run(t, o) + "</w:p>";
        const bd = ["top", "left", "bottom", "right", "insideH", "insideV"].map((s) => '<w:' + s + ' w:val="single" w:sz="4" w:space="0" w:color="BBBBBB"/>').join("");
        let body = para(title, {b: 1, sz: 36, sp: 160, color: "1F3A8A"});
        for(const b of blocks){
            if(b.t === "br") continue;
            if(b.t === "h") body += para(b.text, {b: 1, sz: b.lv === 1 ? 32 : b.lv === 2 ? 28 : 24, sp: 80, keep: 1, color: "1F3A8A"});
            else if(b.t === "li") body += para("・" + b.text, {ind: 360});
            else if(b.t === "p") body += para(b.text);
            else if(b.t === "tbl"){
                const cols = Math.max.apply(null, b.rows.map((r) => r.length)), w = Math.floor(9000 / cols);
                body += '<w:tbl><w:tblPr><w:tblW w:w="' + (w * cols) + '" w:type="dxa"/><w:tblBorders>' + bd + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + Array(cols).fill('<w:gridCol w:w="' + w + '"/>').join("") + "</w:tblGrid>" +
                    b.rows.map((r, ri) => "<w:tr>" + Array.from({length: cols}, (_x, ci) => '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (ri === 0 ? '<w:shd w:val="clear" w:color="auto" w:fill="E6ECFF"/>' : "") + "</w:tcPr><w:p>" + run(r[ci] || "", {b: ri === 0, sz: 20}) + "</w:p></w:tc>").join("") + "</w:tr>").join("") + "</w:tbl>" + para("", {sp: 80});
            }
        }
        body += '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr>';
        return blobOf(zip([
            ["[Content_Types].xml", XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
            ["_rels/.rels", XML + '<Relationships xmlns="' + PKG + '"><Relationship Id="rId1" Type="' + REL + '/officeDocument" Target="word/document.xml"/></Relationships>'],
            ["word/document.xml", XML + '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + body + "</w:body></w:document>"]
        ]), "docx");
    }

    // ---------- Excel ----------
    const colName = (i) => { let s = ""; i++; while(i > 0){ const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
    function xlsx(blocks, title){
        const sheets = [];
        const tbls = blocks.filter((b) => b.t === "tbl");
        tbls.forEach((t, i) => sheets.push({name: "表" + (i + 1), rows: t.rows, head: true}));
        const rest = blocks.filter((b) => b.t !== "tbl" && b.t !== "br");
        if(!tbls.length || rest.length > 3 && tbls.length) sheets.push({name: tbls.length ? "本文" : (title || "本文").replace(/[\\\/?*\[\]:']/g, "").slice(0, 28) || "本文", rows: rest.map((b) => [(b.t === "li" ? "・" : "") + b.text]), head: false, wide: true});
        if(!sheets.length) sheets.push({name: "本文", rows: [[""]], head: false, wide: true});
        const used = new Set(); sheets.forEach((s) => { let n = s.name, k = 2; while(used.has(n.toLowerCase())) n = s.name.slice(0, 26) + k++; used.add(n.toLowerCase()); s.name = n; });
        const cell = (c, r, v, head, wide) => {
            const ref = colName(c) + r, s = String(v == null ? "" : v);
            if(!head && /^-?(0|[1-9]\d{0,14})(\.\d+)?$/.test(s)) return '<c r="' + ref + '" s="2"><v>' + s + "</v></c>";
            return '<c r="' + ref + '" t="inlineStr" s="' + (head ? 1 : wide ? 3 : 0) + '"><is><t xml:space="preserve">' + xe(s) + "</t></is></c>";
        };
        const sheetXml = (sh) => {
            const cols = Math.max.apply(null, sh.rows.map((r) => r.length).concat([1]));
            const widths = Array.from({length: cols}, (_x, c) => sh.wide ? 90 : Math.max(8, Math.min(50, Math.max.apply(null, sh.rows.map((r) => String(r[c] || "").length * 1.8 + 2)))));
            return XML + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"' + (sh.head ? "" : "") + '>' + (sh.head ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : "") + "</sheetView></sheetViews><cols>" +
                widths.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w.toFixed(1) + '" customWidth="1"/>').join("") + "</cols><sheetData>" +
                sh.rows.map((r, ri) => '<row r="' + (ri + 1) + '">' + Array.from({length: cols}, (_x, c) => cell(c, ri + 1, r[c], sh.head && ri === 0, sh.wide)).join("") + "</row>").join("") + "</sheetData></worksheet>";
        };
        const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
        const files = [
            ["[Content_Types].xml", XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((_s, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join("") + "</Types>"],
            ["_rels/.rels", XML + '<Relationships xmlns="' + PKG + '"><Relationship Id="rId1" Type="' + REL + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
            ["xl/workbook.xml", XML + "<workbook " + NS + ' xmlns:r="' + REL + '"><sheets>' + sheets.map((s, i) => '<sheet name="' + xe(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join("") + "</sheets></workbook>"],
            ["xl/_rels/workbook.xml.rels", XML + '<Relationships xmlns="' + PKG + '">' + sheets.map((_s, i) => '<Relationship Id="rId' + (i + 1) + '" Type="' + REL + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join("") + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="' + REL + '/styles" Target="styles.xml"/></Relationships>'],
            ["xl/styles.xml", XML + "<styleSheet " + NS + '><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF3B5BDB"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']
        ];
        sheets.forEach((s, i) => files.push(["xl/worksheets/sheet" + (i + 1) + ".xml", sheetXml(s)]));
        return blobOf(zip(files), "xlsx");
    }

    // ---------- PowerPoint ----------
    function slidesOf(blocks, title){
        const slides = []; let cur = null;
        const push = (t) => { cur = {title: t, lines: []}; slides.push(cur); };
        slides.push({title: title, lines: [], cover: true});
        let first = true;
        for(const b of blocks){
            if(b.t === "br") continue;
            if(b.t === "h" && first && b.text === title){ first = false; continue; }      // 表紙と 同じ 見出しは とばす
            first = false;
            if(b.t === "h"){ push(b.text); continue; }
            if(!cur) push(slides.length === 1 ? "ポイント" : "つづき");
            if(b.t === "tbl") b.rows.forEach((r) => cur.lines.push({t: "p", text: r.join("　|　")}));
            else cur.lines.push({t: b.t, text: b.text});
            if(cur.lines.length >= 7){ cur = null; }
        }
        const fixed = []; slides.forEach((s) => { if(s.cover || s.lines.length) fixed.push(s); else if(fixed.length) { /* 見出しだけ */ fixed.push(s); } });
        // 本文があふれたときの「つづき」には 前の見出しを つける
        let last = ""; fixed.forEach((s) => { if(s.title === "つづき" && last) s.title = last + "（つづき）"; else if(!s.cover) last = s.title.replace(/（つづき）$/, ""); });
        return fixed.slice(0, 40);
    }
    function pptx(blocks, title){
        const slides = slidesOf(blocks, title), NSP = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="' + REL + '" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
        const W = 12192000, H = 6858000;
        const sp = (id, name, x, y, w, h, body, fill) => '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="' + name + '"/><p:cNvSpPr' + (body ? ' txBox="1"' : "") + "/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x=\"" + x + '" y="' + y + '"/><a:ext cx="' + w + '" cy="' + h + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>' + (fill ? '<a:solidFill><a:srgbClr val="' + fill + '"/></a:solidFill>' : "<a:noFill/>") + "<a:ln><a:noFill/></a:ln></p:spPr>" + (body ? '<p:txBody><a:bodyPr wrap="square" lIns="91440" tIns="45720" rIns="91440" bIns="45720" anchor="t"><a:normAutofit/></a:bodyPr><a:lstStyle/>' + body + "</p:txBody>" : "") + "</p:sp>";
        const para = (t, sz, color, bold, bullet) => '<a:p><a:pPr' + (bullet ? ' marL="342900" indent="-342900"' : "") + ">" + (bullet ? '<a:buFont typeface="Arial"/><a:buChar char="&#8226;"/>' : "<a:buNone/>") + '</a:pPr><a:r><a:rPr lang="ja-JP" sz="' + sz + '"' + (bold ? ' b="1"' : "") + ' dirty="0"><a:solidFill><a:srgbClr val="' + color + '"/></a:solidFill><a:latin typeface="Calibri"/><a:ea typeface="Yu Gothic"/></a:rPr><a:t>' + xe(t) + "</a:t></a:r></a:p>";
        const slideXml = (s) => {
            let shapes = "";
            if(s.cover){
                shapes += sp(2, "bar", 0, 0, W, 180000, null, "3B5BDB") + sp(3, "Title", 900000, 2200000, W - 1800000, 1500000, para(s.title, 4400, "1F2A5A", true)) + sp(4, "Sub", 900000, 3800000, W - 1800000, 600000, para("AI で 作りました（" + new Date().toISOString().slice(0, 10) + "）", 2000, "667085"));
            }else{
                shapes += sp(2, "bar", 0, 0, 160000, H, null, "3B5BDB") + sp(3, "Title", 600000, 350000, W - 1200000, 900000, para(s.title, 3600, "1F2A5A", true)) +
                    sp(4, "Body", 600000, 1400000, W - 1200000, H - 1900000, s.lines.length ? s.lines.map((l) => para(l.text, s.lines.length > 5 ? 2200 : 2600, "1F2937", false, l.t === "li")).join("") : para("", 2400, "1F2937"));
            }
            return XML + "<p:sld " + NSP + '><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>' + shapes + "</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>";
        };
        const theme = XML + '<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="ARE"><a:themeElements><a:clrScheme name="ARE"><a:dk1><a:srgbClr val="000000"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="1F2A5A"/></a:dk2><a:lt2><a:srgbClr val="EEF2FF"/></a:lt2><a:accent1><a:srgbClr val="3B5BDB"/></a:accent1><a:accent2><a:srgbClr val="F59F00"/></a:accent2><a:accent3><a:srgbClr val="2F9E44"/></a:accent3><a:accent4><a:srgbClr val="E03131"/></a:accent4><a:accent5><a:srgbClr val="7048E8"/></a:accent5><a:accent6><a:srgbClr val="0C8599"/></a:accent6><a:hlink><a:srgbClr val="1C7ED6"/></a:hlink><a:folHlink><a:srgbClr val="862E9C"/></a:folHlink></a:clrScheme><a:fontScheme name="ARE"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface="Yu Gothic"/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface="Yu Gothic"/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="ARE"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst><a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="28575"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst><a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst><a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>';
        const grp = '<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr></p:spTree>';
        const files = [
            ["[Content_Types].xml", XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/><Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>' + slides.map((_s, i) => '<Override PartName="/ppt/slides/slide' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>').join("") + "</Types>"],
            ["_rels/.rels", XML + '<Relationships xmlns="' + PKG + '"><Relationship Id="rId1" Type="' + REL + '/officeDocument" Target="ppt/presentation.xml"/></Relationships>'],
            ["ppt/presentation.xml", XML + "<p:presentation " + NSP + '><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>' + slides.map((_s, i) => '<p:sldId id="' + (256 + i) + '" r:id="rId' + (i + 3) + '"/>').join("") + '</p:sldIdLst><p:sldSz cx="' + W + '" cy="' + H + '"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>'],
            ["ppt/_rels/presentation.xml.rels", XML + '<Relationships xmlns="' + PKG + '"><Relationship Id="rId1" Type="' + REL + '/slideMaster" Target="slideMasters/slideMaster1.xml"/><Relationship Id="rId2" Type="' + REL + '/theme" Target="theme/theme1.xml"/>' + slides.map((_s, i) => '<Relationship Id="rId' + (i + 3) + '" Type="' + REL + '/slide" Target="slides/slide' + (i + 1) + '.xml"/>').join("") + "</Relationships>"],
            ["ppt/slideMasters/slideMaster1.xml", XML + "<p:sldMaster " + NSP + "><p:cSld>" + grp + '</p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>'],
            ["ppt/slideMasters/_rels/slideMaster1.xml.rels", XML + '<Relationships xmlns="' + PKG + '"><Relationship Id="rId1" Type="' + REL + '/slideLayout" Target="../slideLayouts/slideLayout1.xml"/><Relationship Id="rId2" Type="' + REL + '/theme" Target="../theme/theme1.xml"/></Relationships>'],
            ["ppt/slideLayouts/slideLayout1.xml", XML + "<p:sldLayout " + NSP + ' type="blank" preserve="1"><p:cSld name="Blank">' + grp + "</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>"],
            ["ppt/slideLayouts/_rels/slideLayout1.xml.rels", XML + '<Relationships xmlns="' + PKG + '"><Relationship Id="rId1" Type="' + REL + '/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>'],
            ["ppt/theme/theme1.xml", theme]
        ];
        slides.forEach((s, i) => { files.push(["ppt/slides/slide" + (i + 1) + ".xml", slideXml(s)]); files.push(["ppt/slides/_rels/slide" + (i + 1) + ".xml.rels", XML + '<Relationships xmlns="' + PKG + '"><Relationship Id="rId1" Type="' + REL + '/slideLayout" Target="../slideLayouts/slideLayout1.xml"/></Relationships>']); });
        return blobOf(zip(files), "pptx");
    }

    // ---------- 文字を 絵にする（PDF・画像・動画）----------
    function wrapLines(ctx, text, maxW){
        const out = []; let line = "";
        for(const ch of Array.from(String(text))){
            if(ch === "\n"){ out.push(line); line = ""; continue; }
            const w = ctx.measureText(line + ch).width;
            if(w > maxW && line){ out.push(line); line = ch; } else line += ch;
        }
        out.push(line); return out;
    }
    function layout(ctx, blocks, title, W, pad, scale, top){
        // 返すもの：描く命令の一覧 [{y, kind, text, size, color, bold, x, w, h}] と 高さ
        const cmds = []; let y = top == null ? pad : top; const maxW = W - pad * 2;
        const put = (kind, text, size, color, bold, x, gap) => {
            ctx.font = (bold ? "700 " : "400 ") + size + "px " + FONT;
            const ls = wrapLines(ctx, text, maxW - (x || 0)), lh = Math.round(size * 1.55);
            ls.forEach((l, i) => { cmds.push({y: y + lh * i + size, kind: kind, text: l, size: size, color: color, bold: bold, x: pad + (x || 0)}); });
            y += lh * ls.length + (gap || 0);
        };
        put("t", title, Math.round(46 * scale), "#1f2a5a", true, 0, Math.round(10 * scale));
        cmds.push({y: y, kind: "rule", x: pad, w: maxW}); y += Math.round(22 * scale);
        for(const b of blocks){
            if(b.t === "br"){ y += Math.round(8 * scale); continue; }
            if(b.t === "h") put("h", b.text, Math.round((b.lv === 1 ? 38 : b.lv === 2 ? 33 : 29) * scale), "#1f3a8a", true, 0, Math.round(6 * scale));
            else if(b.t === "li") put("li", "・" + b.text, Math.round(27 * scale), "#1f2937", false, Math.round(10 * scale), Math.round(4 * scale));
            else if(b.t === "p") put("p", b.text, Math.round(27 * scale), "#1f2937", false, 0, Math.round(6 * scale));
            else if(b.t === "tbl"){
                const cols = Math.max.apply(null, b.rows.map((r) => r.length)), cw = Math.floor(maxW / cols), size = Math.round(24 * scale), lh = Math.round(size * 1.5);
                b.rows.forEach((r, ri) => {
                    ctx.font = (ri === 0 ? "700 " : "400 ") + size + "px " + FONT;
                    const cells = Array.from({length: cols}, (_x, ci) => wrapLines(ctx, r[ci] || "", cw - 20)), n = Math.max.apply(null, cells.map((c) => c.length)), h = lh * n + 14;
                    cmds.push({y: y, kind: "row", x: pad, w: maxW, h: h, head: ri === 0});
                    cells.forEach((c, ci) => c.forEach((l, li) => cmds.push({y: y + 7 + lh * li + size, kind: "cell", text: l, size: size, color: ri === 0 ? "#1f3a8a" : "#1f2937", bold: ri === 0, x: pad + cw * ci + 10})));
                    cmds.push({y: y, kind: "grid", x: pad, w: maxW, h: h, cols: cols, cw: cw}); y += h;
                });
                y += Math.round(12 * scale);
            }
        }
        return {cmds: cmds, height: y + (top == null ? pad : 0)};
    }
    function paint(ctx, cmds, offY, H, W){
        for(const c of cmds){
            const y = c.y - offY; if(y < -100 || y > H + 100) continue;
            if(c.kind === "rule"){ ctx.fillStyle = "#3b5bdb"; ctx.fillRect(c.x, y, c.w, 4); }
            else if(c.kind === "row"){ ctx.fillStyle = c.head ? "#e6ecff" : "#ffffff"; ctx.fillRect(c.x, y, c.w, c.h); }
            else if(c.kind === "grid"){ ctx.strokeStyle = "#b8c0d4"; ctx.lineWidth = 1.5; ctx.strokeRect(c.x, y, c.w, c.h); for(let i = 1; i < c.cols; i++){ ctx.beginPath(); ctx.moveTo(c.x + c.cw * i, y); ctx.lineTo(c.x + c.cw * i, y + c.h); ctx.stroke(); } }
            else { ctx.font = (c.bold ? "700 " : "400 ") + c.size + "px " + FONT; ctx.fillStyle = c.color; ctx.textBaseline = "alphabetic"; ctx.fillText(c.text, c.x, y); }
        }
    }
    const mkCanvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
    const toBlob = (cv, type, q) => new Promise((res, rej) => cv.toBlob((b) => b ? res(b) : rej(new Error("blob")), type, q));

    function renderPages(blocks, title, W, H){
        const probe = mkCanvas(W, 10).getContext("2d"), pad = Math.round(W * 0.075), scale = W / 1240;
        const L = layout(probe, blocks, title, W, pad, scale, 0), usable = H - pad * 2;
        // 行・表の1行・見出しを まとまりとして、ページのさかいは まとまりの あいだに つくる
        const units = [];
        for(const c of L.cmds){
            if(c.kind === "t" || c.kind === "h" || c.kind === "li" || c.kind === "p") units.push({top: c.y - c.size * 1.2, bottom: c.y + c.size * 0.5});
            else if(c.kind === "row") units.push({top: c.y, bottom: c.y + c.h});
            else if(c.kind === "rule") units.push({top: c.y, bottom: c.y + 4});
        }
        units.sort((x, y) => x.top - y.top);
        const starts = [0]; let cur = 0;
        for(const u of units){ if(u.bottom > cur + usable && u.top > cur + 1){ cur = u.top - 2; starts.push(cur); } }
        const pages = [];
        starts.slice(0, 40).forEach((st, i) => {
            const en = i + 1 < starts.length ? starts[i + 1] : L.height, cv = mkCanvas(W, H), ctx = cv.getContext("2d");
            ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
            ctx.save(); ctx.beginPath(); ctx.rect(0, pad - 2, W, Math.min(H - pad + 2, Math.max(1, en - st + 2))); ctx.clip();
            paint(ctx, L.cmds, st - pad, H, W); ctx.restore();
            ctx.fillStyle = "#98a2b3"; ctx.font = "400 " + Math.round(20 * scale) + "px " + FONT; ctx.fillText(String(i + 1), W - pad, H - Math.round(pad * 0.4));
            pages.push(cv);
        });
        return pages;
    }
    async function pdf(blocks, title){
        const W = 1240, H = 1754, pages = renderPages(blocks, title, W, H), imgs = [];
        for(const p of pages){ const b = await toBlob(p, "image/jpeg", 0.88); imgs.push({w: p.width, h: p.height, bytes: new Uint8Array(await b.arrayBuffer())}); }
        const chunks = [], offs = []; let pos = 0;
        const push = (x) => { const b = typeof x === "string" ? new Uint8Array(Array.from(x, (c) => c.charCodeAt(0) & 255)) : x; chunks.push(b); pos += b.length; };
        const obj = (n, body) => { offs[n] = pos; push(n + " 0 obj\n"); push(body); push("\nendobj\n"); };
        push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
        const kids = []; imgs.forEach((_im, i) => kids.push((3 + i * 3) + " 0 R"));
        obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
        obj(2, "<< /Type /Pages /Kids [" + kids.join(" ") + "] /Count " + imgs.length + " >>");
        imgs.forEach((im, i) => {
            const base = 3 + i * 3, content = "q 595.28 0 0 841.89 0 0 cm /Im0 Do Q";
            obj(base, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 " + (base + 2) + " 0 R >> >> /Contents " + (base + 1) + " 0 R >>");
            obj(base + 1, "<< /Length " + content.length + " >>\nstream\n" + content + "\nendstream");
            offs[base + 2] = pos; push((base + 2) + " 0 obj\n<< /Type /XObject /Subtype /Image /Width " + im.w + " /Height " + im.h + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + im.bytes.length + " >>\nstream\n"); push(im.bytes); push("\nendstream\nendobj\n");
        });
        const n = 3 + imgs.length * 3, xref = pos;
        push("xref\n0 " + n + "\n0000000000 65535 f \n"); for(let i = 1; i < n; i++) push(String(offs[i]).padStart(10, "0") + " 00000 n \n");
        push("trailer\n<< /Size " + n + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n");
        return new Blob(chunks, {type: "application/pdf"});
    }
    async function image(blocks, title, fmt){
        const W = 1080, probe = mkCanvas(W, 10).getContext("2d"), pad = 64, scale = W / 1240 * 1.1, L = layout(probe, blocks, title, W, pad, scale);
        const H = Math.max(720, Math.min(6000, Math.ceil(L.height)));
        const cv = mkCanvas(W, H), ctx = cv.getContext("2d");
        ctx.fillStyle = fmt === "png" ? "#f7f9ff" : "#f7f9ff"; ctx.fillRect(0, 0, W, H);
        paint(ctx, L.cmds, 0, H, W);
        const f = FORMATS[fmt], b = await toBlob(cv, f.mime, 0.92);
        if(b.type && b.type !== f.mime && fmt === "webp") throw new Error("webp_unsupported");
        return b;
    }

    // ---------- 音（メロディ）----------
    const NOTE_BASE = {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11};
    const KANA = {"ド": 0, "レ": 2, "ミ": 4, "ファ": 5, "ソ": 7, "ラ": 9, "シ": 11};
    function parseNoteToken(tok){
        let m = /^([A-Ga-g])([#♯b♭＃]?)(-?\d)?(?:[:*×](\d+(?:\.\d+)?))?$/.exec(tok);
        if(m){ let n = NOTE_BASE[m[1].toUpperCase()]; if(/[#♯＃]/.test(m[2])) n++; else if(/[b♭]/.test(m[2]) && !(m[1] === "b" && !m[2])) n--; const oct = m[3] != null ? parseInt(m[3], 10) : 4; return {midi: 12 * (oct + 1) + n, beats: m[4] ? Math.min(8, parseFloat(m[4])) : 1}; }
        m = /^([ドレミソラシ]|ファ)([#♯＃♭]?)([↑↓]?)(?:[:*×](\d+(?:\.\d+)?))?$/.exec(tok);
        if(m){ let n = KANA[m[1]]; if(/[#♯＃]/.test(m[2])) n++; else if(m[2] === "♭") n--; const oct = 4 + (m[3] === "↑" ? 1 : m[3] === "↓" ? -1 : 0); return {midi: 12 * (oct + 1) + n, beats: m[4] ? Math.min(8, parseFloat(m[4])) : 1}; }
        m = /^([RrPp休]|ー|－|-)(?:[:*×](\d+(?:\.\d+)?))?$/.exec(tok);
        if(m) return {midi: null, beats: m[2] ? Math.min(8, parseFloat(m[2])) : 1};
        return null;
    }
    function melodyFromText(text){
        const lines = String(text || "").replace(/\r/g, "").split("\n"); let notes = [], bpm = 110;
        const bm = /(?:BPM|bpm|テンポ)\s*[:=：]?\s*(\d{2,3})/.exec(text); if(bm) bpm = Math.max(50, Math.min(220, parseInt(bm[1], 10)));
        for(const ln of lines){
            const toks = ln.replace(/[,、，→>|]/g, " ").replace(/[【】\[\]（）()]/g, " ").trim().split(/\s+/).filter(Boolean);
            if(toks.length < 4) continue;
            const parsed = toks.map(parseNoteToken), good = parsed.filter(Boolean);
            if(good.length >= 4 && good.length / toks.length >= 0.7 && good.some((n) => n.midi != null)) notes = notes.concat(good);
        }
        if(notes.length) return {notes: notes, bpm: bpm, from: "notes"};
        // 音名が ないとき：文字から 五音音階の メロディ（同じ文章は いつも 同じ曲）
        const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21], chars = Array.from(String(text || "").replace(/\s+/g, "")).slice(0, 96), out = [];
        chars.forEach((ch, i) => { const c = ch.codePointAt(0); out.push({midi: 60 + scale[(c + i) % scale.length], beats: /[。！？!?.]/.test(ch) ? 2 : (c % 5 === 0 ? 1.5 : 0.5)}); if(/[。！？!?.、,]/.test(ch)) out.push({midi: null, beats: 0.5}); });
        if(!out.length) out.push({midi: 60, beats: 1}, {midi: 64, beats: 1}, {midi: 67, beats: 2});
        return {notes: out, bpm: 120, from: "text"};
    }
    function synth(mel, rate){
        rate = rate || 44100; const spb = 60 / mel.bpm; let total = 0; mel.notes.forEach((n) => { total += n.beats * spb; });
        total = Math.min(total, 90) + 0.4; const len = Math.ceil(total * rate), pcm = new Float32Array(len); let t = 0;
        for(const n of mel.notes){
            const dur = n.beats * spb, s0 = Math.floor(t * rate), s1 = Math.min(len, Math.floor((t + dur) * rate)); t += dur; if(s0 >= len) break;
            if(n.midi == null) continue;
            const f = 440 * Math.pow(2, (n.midi - 69) / 12), N = s1 - s0, a = Math.min(N * 0.1, rate * 0.02), r = Math.min(N * 0.35, rate * 0.12);
            for(let i = 0; i < N; i++){
                const env = i < a ? i / a : i > N - r ? Math.max(0, (N - i) / r) : 1, ph = 2 * Math.PI * f * (i / rate);
                pcm[s0 + i] += 0.32 * env * (Math.sin(ph) * 0.7 + Math.sin(ph * 2) * 0.2 + Math.sin(ph * 3) * 0.1) * Math.exp(-i / rate * 0.8 / Math.max(0.3, spb));
            }
        }
        let peak = 0; for(let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(pcm[i])); if(peak > 0.95) for(let i = 0; i < len; i++) pcm[i] /= peak / 0.95;
        return {pcm: pcm, rate: rate, sec: len / rate};
    }
    function loadLame(){
        if(typeof window !== "undefined" && window.lamejs && window.lamejs.Mp3Encoder) return Promise.resolve(window.lamejs);
        // lame.min.js は 読みこむと、グローバルの lamejs に Mp3Encoder を つける
        return new Promise((res, rej) => { const sc = document.createElement("script"); sc.src = "./vendor/lazy/lame.min.js"; sc.onload = () => { const L = window.lamejs; L && L.Mp3Encoder ? res(L) : rej(new Error("mp3_lib")); }; sc.onerror = () => rej(new Error("mp3_lib")); document.head.appendChild(sc); });
    }
    async function mp3(text){
        const mel = melodyFromText(text), a = synth(mel, 44100), L = await loadLame(), enc2 = new L.Mp3Encoder(1, a.rate, 128), out = [];
        const i16 = new Int16Array(a.pcm.length); for(let i = 0; i < i16.length; i++){ const v = Math.max(-1, Math.min(1, a.pcm[i])); i16[i] = v < 0 ? v * 0x8000 : v * 0x7FFF; }
        for(let i = 0; i < i16.length; i += 1152){ const c = enc2.encodeBuffer(i16.subarray(i, i + 1152)); if(c.length) out.push(new Uint8Array(c)); }
        const e = enc2.flush(); if(e.length) out.push(new Uint8Array(e));
        return {blob: new Blob(out, {type: "audio/mpeg"}), note: mel.from === "notes" ? "答えの 音名から メロディを つくりました。" : "答えに 音名が なかったので、文字から メロディを つくりました。（音名の 例：C4 D4 E4:2 R G4 ／ ドレミ）", sec: a.sec};
    }

    // ---------- 動画（スライド風）----------
    async function mp4(blocks, title, text){
        if(typeof MediaRecorder === "undefined") throw new Error("mp4_unsupported");
        const slides = slidesOf(blocks, title).slice(0, 12), W = 1280, H = 720, cv = mkCanvas(W, H), ctx = cv.getContext("2d");
        const types = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
        const mime = types.find((t) => { try{ return MediaRecorder.isTypeSupported(t); }catch(_e){ return false; } }); if(!mime) throw new Error("mp4_unsupported");
        const isMp4 = /mp4/.test(mime), stream = cv.captureStream(15), mel = melodyFromText(text), a = synth(mel, 44100);
        let ac = null, src = null;
        try{ const AC = window.AudioContext || window.webkitAudioContext; ac = new AC(); const buf = ac.createBuffer(1, a.pcm.length, a.rate); buf.copyToChannel(a.pcm, 0); src = ac.createBufferSource(); src.buffer = buf; const dst = ac.createMediaStreamDestination(); src.connect(dst); dst.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr)); }catch(_e){ ac = null; src = null; }
        const rec = new MediaRecorder(stream, {mimeType: mime, videoBitsPerSecond: 2500000}), parts = [];
        rec.ondataavailable = (e) => { if(e.data && e.data.size) parts.push(e.data); };
        const done = new Promise((res) => { rec.onstop = res; });
        const per = Math.max(2500, Math.min(6000, Math.round(a.sec * 1000 / Math.max(1, slides.length)))), cover = (s) => {
            const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#eef2ff"); g.addColorStop(1, "#ffffff"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = "#3b5bdb"; ctx.fillRect(0, 0, W, 14); ctx.textBaseline = "alphabetic";
            const wrap = (t, size, bold, maxW) => { ctx.font = (bold ? "700 " : "400 ") + size + "px " + FONT; return wrapLines(ctx, t, maxW); };
            if(s.cover){ ctx.fillStyle = "#1f2a5a"; wrap(s.title, 64, true, W - 200).slice(0, 3).forEach((l, i) => ctx.fillText(l, 100, 280 + i * 84)); ctx.font = "400 28px " + FONT; ctx.fillStyle = "#667085"; ctx.fillText("AI で 作りました", 100, 520); return; }
            ctx.fillStyle = "#1f2a5a"; wrap(s.title, 46, true, W - 160).slice(0, 2).forEach((l, i) => ctx.fillText(l, 80, 110 + i * 60));
            let y = 220; ctx.fillStyle = "#1f2937";
            for(const l of s.lines.slice(0, 7)){ const ls = wrap((l.t === "li" ? "・" : "") + l.text, 32, false, W - 200).slice(0, 2); ls.forEach((x) => { ctx.font = "400 32px " + FONT; ctx.fillText(x, 100, y); y += 46; }); y += 8; if(y > H - 50) break; }
        };
        rec.start(500); if(src) try{ src.start(); }catch(_e){}
        for(const s of slides){ const t0 = Date.now(); cover(s); while(Date.now() - t0 < per){ await new Promise((r) => setTimeout(r, 120)); cover(s); } }
        await new Promise((r) => setTimeout(r, 400)); rec.stop(); await done; try{ if(ac) ac.close(); }catch(_e){}
        stream.getTracks().forEach((tr) => { try{ tr.stop(); }catch(_e){} });
        const blob = new Blob(parts, {type: isMp4 ? "video/mp4" : "video/webm"});
        return {blob: blob, ext: isMp4 ? "mp4" : "webm", note: isMp4 ? "" : "このブラウザは mp4 で 直接 録画できないため、webm（動画）で 保存しました。Chrome の 新しい版や Safari では mp4 になります。"};
    }

    const stamp = () => { const d = new Date(), p = (n) => String(n).padStart(2, "0"); return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "_" + p(d.getHours()) + p(d.getMinutes()); };
    const safeName = (s) => String(s || "AI").replace(/[\\/:*?"<>|\s\u0000-\u001f]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 30) || "AI";

    // 入口：fmt の ファイルを つくる → {blob, name, note}
    async function build(fmt, text){
        if(!FORMATS[fmt]) throw new Error("fmt");
        const src = String(text || "").trim(); if(!src) throw new Error("empty");
        const blocks = parse(src), title = titleOf(blocks), f = FORMATS[fmt];
        let blob, note = "", ext = f.ext;
        if(fmt === "txt") blob = new Blob(["﻿", src.replace(/\n/g, "\r\n")], {type: "text/plain;charset=utf-8"});
        else if(fmt === "docx") blob = docx(blocks, title);
        else if(fmt === "xlsx") blob = xlsx(blocks, title);
        else if(fmt === "pptx") blob = pptx(blocks, title);
        else if(fmt === "pdf") blob = await pdf(blocks, title);
        else if(fmt === "png" || fmt === "jpeg" || fmt === "webp") blob = await image(blocks, title, fmt);
        else if(fmt === "mp3"){ const r = await mp3(src); blob = r.blob; note = r.note; }
        else if(fmt === "mp4"){ const r = await mp4(blocks, title, src); blob = r.blob; note = r.note; ext = r.ext; }
        return {blob: blob, name: safeName(title) + "_" + stamp() + "." + ext, note: note, ext: ext, fmt: fmt};
    }
    function download(res){
        const a = document.createElement("a"), url = URL.createObjectURL(res.blob); a.href = url; a.download = res.name; a.rel = "noopener"; document.body.appendChild(a); a.click();
        setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 4000);
    }
    window.AIBM = {FORMATS: FORMATS, parse: parse, titleOf: titleOf, plain: plain, guessFormat: guessFormat, build: build, download: download, melodyFromText: melodyFromText, synth: synth, slidesOf: slidesOf, _docx: docx, _xlsx: xlsx, _pptx: pptx, _mp3: mp3, _pdf: pdf, _image: image, _mp4: mp4};
})();
