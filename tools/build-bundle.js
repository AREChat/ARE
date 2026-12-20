#!/usr/bin/env node
"use strict";
// チャット画面（chat.html）の JS 97本を、1本の chat.bundle.js にまとめるビルド（読み込みを速くするため）
//
// ・まとめる順番は tools/chat-bundle-sources.txt の上から下（＝これまで chat.html に並んでいた順番）
// ・もとの 97 ファイルは今までどおり編集する。編集したら、このビルドを実行して chat.bundle.js を作り直す：
//       npm i --no-save terser@5.51.2
//       node tools/build-bundle.js
// ・terser は「空白とコメントを消すだけ」で使う（名前の短縮・コードの書きかえはしない）ので、動作は変わらない
// ・出来た chat.bundle.js の中身から ?v=（ハッシュ）を決めて、chat.html の <script> を書きかえる
//   （中身が変わると URL も変わる → 古い控え（キャッシュ）が使われない）
// ・まとめた JS は、元のファイルの区切りで 約8本（chat.bundle.js, chat.bundle-2.js, …）に分けて出す。
//   1か所を直したときに取り直すのが、その1本（約70KB）だけで済む（細い回線で、更新のたびに 640KB を丸ごと取り直さないため）。
//   本数と区切りは、元ファイルの大きさから自動で決まる（CHUNK_TARGET）。ブラウザは順番どおり実行するので、動きは1本のときと同じ
// ・   node tools/build-bundle.js --check   … 作り直した結果が今のファイルと同じかを調べる（CI 用。違えば失敗）

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const root = path.resolve(__dirname, "..");
const listFile = path.join(__dirname, "chat-bundle-sources.txt");
const htmlFile = path.join(root, "chat.html");
const checkOnly = process.argv.includes("--check");

let terser;
try { terser = require("terser"); }
catch (_e) {
    console.error("terser が見つかりません。先に  npm i --no-save terser@5.51.2  を実行してください。");
    process.exit(2);
}

const sources = fs.readFileSync(listFile, "utf8").split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith("#"));
if (!sources.length) { console.error("chat-bundle-sources.txt が空です。"); process.exit(2); }

(async () => {
    const parts = [];
    for (const rel of sources) {
        const file = path.join(root, rel);
        if (!fs.existsSync(file)) { console.error("ファイルがありません: " + rel); process.exit(2); }
        const code = fs.readFileSync(file, "utf8");
        // ファイルごとに構文を確かめる（まとめたあとで原因が分からなくなるのを防ぐ）
        try { new (require("vm").Script)(code, { filename: rel }); }
        catch (e) { console.error("構文エラー: " + rel + " : " + e.message); process.exit(1); }
        parts.push("/* ---- " + rel + " ---- */\n" + code.replace(/\s+$/, "") + "\n;");
    }
    // ---- 元ファイルの区切りで、大きさがそろうように分ける（上から順に、約 CHUNK_TARGET ずつ）----
    const CHUNK_TARGET = 230 * 1024;
    const groups = [[]]; let acc = 0;
    // ・chat-main.js（起動の一覧）は、あとのファイルで宣言された関数の名前を、最初の実行のときに 使う。
    //   1本のときは「関数の巻き上げ」で動いていたが、本が分かれると 後ろの本の関数は まだ無い → chat-main.js から後ろは、かならず最後の1本にまとめる
    const mainAt = sources.indexOf("chat-main.js");
    parts.forEach((part, idx) => {
        const inTail = mainAt >= 0 && idx >= mainAt;
        if (idx === mainAt && groups[groups.length - 1].length) { groups.push([]); acc = 0; }
        else if (!inTail && acc >= CHUNK_TARGET && groups[groups.length - 1].length) { groups.push([]); acc = 0; }
        groups[groups.length - 1].push(part); acc += part.length;
    });

    // 空白・コメントを消し、関数の中のローカルな変数名も短くする（読みこみを少しでも速くするため）。
    // ・mangle は toplevel:false のまま → ファイルをまたいで呼び合う関数名・var（グローバル）は、いままでどおり変わらない
    const chunks = [];
    for (let i = 0; i < groups.length; i++) {
        const name = i === 0 ? "chat.bundle.js" : "chat.bundle-" + (i + 1) + ".js";
        const result = await terser.minify(groups[i].join("\n"), {
            compress: { toplevel: false, passes: 1 },
            mangle: { toplevel: false },
            format: { comments: false, ascii_only: false, beautify: false }
        });
        if (result.error) { console.error("terser エラー(" + name + "): " + result.error.message); process.exit(1); }
        const code = result.code + "\n";
        // 本ごとにも構文チェック（同じ名前の let / const の重複は、全部をつなげた形でもあとで調べる）
        try { new (require("vm").Script)(code, { filename: name }); }
        catch (e) { console.error(name + " の構文エラー: " + e.message); process.exit(1); }
        chunks.push({ name, code, hash: crypto.createHash("sha1").update(code).digest("hex").slice(0, 10) });
    }
    // 全部をつなげても構文が通るか（let / const / class の重複宣言を見つける）
    try { new (require("vm").Script)(chunks.map((c) => c.code).join("\n"), { filename: "chat.bundle(all)" }); }
    catch (e) { console.error("chat.bundle の構文エラー(全部をつなげたとき): " + e.message); process.exit(1); }

    // ---- 早く読む 同期 JS（head の 6本）を 1本の chat.early.js に ----
    const earlyList = path.join(__dirname, "chat-early-sources.txt");
    const early = { name: "chat.early.js", code: "", hash: "" };
    if (fs.existsSync(earlyList)) {
        const es = fs.readFileSync(earlyList, "utf8").split(/\r?\n/).map((x) => x.trim()).filter((x) => x && !x.startsWith("#"));
        const eparts = es.map((rel) => {
            const code = fs.readFileSync(path.join(root, rel), "utf8");
            try { new (require("vm").Script)(code, { filename: rel }); } catch (e) { console.error("構文エラー: " + rel + " : " + e.message); process.exit(1); }
            return "/* ---- " + rel + " ---- */\n" + code.replace(/\s+$/, "") + "\n;";
        });
        const er = await terser.minify(eparts.join("\n"), { compress: { toplevel: false, passes: 1 }, mangle: { toplevel: false }, format: { comments: false, ascii_only: false, beautify: false } });
        if (er.error) { console.error("terser エラー(chat.early.js): " + er.error.message); process.exit(1); }
        early.code = er.code + "\n";
        try { new (require("vm").Script)(early.code, { filename: "chat.early.js" }); } catch (e) { console.error("chat.early.js の構文エラー: " + e.message); process.exit(1); }
        early.hash = crypto.createHash("sha1").update(early.code).digest("hex").slice(0, 10);
    }
    const hash = crypto.createHash("sha1").update(chunks.map((c) => c.hash).join("")).digest("hex").slice(0, 10);
    const html = fs.readFileSync(htmlFile, "utf8");
    const tag = chunks.map((c) => '<script defer src="./' + c.name + '?v=' + c.hash + '"></script>').join("");
    const re = /(?:<script defer src="\.\/chat\.bundle(?:-\d+)?\.js\?v=[0-9a-f]+"><\/script>)+/;
    if (!re.test(html)) { console.error("chat.html に chat.bundle.js の <script> がありません。"); process.exit(2); }
    let newHtml = html.replace(re, tag);
    const earlyRe = /<script src="\.\/chat\.early\.js\?v=[0-9a-f]+"><\/script>/;
    if (early.code) {
        if (!earlyRe.test(newHtml)) { console.error("chat.html に chat.early.js の <script> がありません。"); process.exit(2); }
        newHtml = newHtml.replace(earlyRe, '<script src="./chat.early.js?v=' + early.hash + '"></script>');
    }

    // chat.css も同じしくみで ?v= を付ける。これが無いと、sw.js の「控え先・裏で更新」により
    // 直した CSS が 1回の更新（リロード）では反映されず、もう一度 更新しないと効かないことがある
    const cssFile = path.join(root, "chat.css");
    const cssRe = /<link rel="stylesheet" href="\.\/chat\.css(?:\?v=[0-9a-f]+)?">/;
    let cssHash = null;
    if (fs.existsSync(cssFile) && cssRe.test(newHtml)) {
        const css = fs.readFileSync(cssFile, "utf8");
        cssHash = crypto.createHash("sha1").update(css).digest("hex").slice(0, 10);
        newHtml = newHtml.replace(cssRe, '<link rel="stylesheet" href="./chat.css?v=' + cssHash + '">');
    }

    const existing = fs.readdirSync(root).filter((f) => /^chat\.bundle(-\d+)?\.js$/.test(f));
    if (checkOnly) {
        const bad = (early.code && (!fs.existsSync(path.join(root, early.name)) || fs.readFileSync(path.join(root, early.name), "utf8") !== early.code)) || chunks.some((c) => { const f = path.join(root, c.name); return !fs.existsSync(f) || fs.readFileSync(f, "utf8") !== c.code; })
            || existing.some((f) => !chunks.find((c) => c.name === f)) || newHtml !== html;
        if (bad) {
            console.error("chat.bundle*.js／chat.css または chat.html の ?v= が古いです。  node tools/build-bundle.js  を実行して、できたファイルをコミットしてください。");
            process.exit(1);
        }
        console.log("OK: chat.bundle は最新です（" + sources.length + " ファイル → " + chunks.length + " 本, " + hash + "）");
        return;
    }
    chunks.forEach((c) => fs.writeFileSync(path.join(root, c.name), c.code));
    if (early.code) fs.writeFileSync(path.join(root, early.name), early.code);
    existing.filter((f) => !chunks.find((c) => c.name === f)).forEach((f) => fs.unlinkSync(path.join(root, f)));   // 本数が減ったときの古い分を消す
    fs.writeFileSync(htmlFile, newHtml);
    console.log("chat.bundle を作りました: " + sources.length + " ファイル → " + chunks.length + " 本（" + chunks.map((c) => Math.round(c.code.length / 1024) + "KB").join(" / ") + "）, v=" + hash + (cssHash ? " / chat.css v=" + cssHash : ""));
})();
