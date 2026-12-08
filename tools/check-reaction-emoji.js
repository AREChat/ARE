"use strict";
// 画面の絵文字ピッカーが出す絵文字を、サーバー（データベース）が受けつけるか調べる。
//   node tools/check-reaction-emoji.js
// ・いまの サーバー：投稿 6種（post_reactions の CHECK）／チャット 8種（toggle_reaction）… chat-posts.js の *_OK と同じはず
// ・sql/reaction_emoji_v1.sql を流して REACTION_WIDE=true にしたら、106種 すべてが SQL に入っているか調べる
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const js = fs.readFileSync(path.join(root, "chat-posts.js"), "utf8");
const get = (name) => eval(js.match(new RegExp("const " + name + " = (\\[[^\\]]*\\])"))[1]);
const ALL = get("POST_REACTIONS_ALL"), POST_OK = get("POST_REACTIONS_OK"), MSG_OK = get("MSG_REACTIONS_OK");
const wide = /const REACTION_WIDE = true/.test(js);
const sqlPath = path.join(root, "sql/reaction_emoji_v1.sql"); // 本番に流したあと消してよい（その場合は SQL との照合を省く）
const sql = fs.existsSync(sqlPath) ? fs.readFileSync(sqlPath, "utf8") : null;
const inSql = new Set(((sql || "").match(/'[^'\x00-\x7f]+'/g) || []).map((s) => s.slice(1, -1)));
const rx = fs.readFileSync(path.join(root, "chat-react.js"), "utf8");
const defs = eval(rx.match(/const REACTION_EMOJIS = (\[[^\]]*\])/)[1]);
const pdef = eval(js.match(/const POST_REACTIONS_DEFAULT = (\[[^\]]*\])/)[1]);
let ng = 0;
const bad = (m) => { ng++; console.log("NG:", m); };
if (new Set(ALL).size !== ALL.length) bad("一覧に重複があります");
for (const e of POST_OK) if (!ALL.includes(e)) bad("POST_REACTIONS_OK が 一覧にない: " + e);
for (const e of MSG_OK) if (!ALL.includes(e)) bad("MSG_REACTIONS_OK が 一覧にない: " + e);
for (const e of defs) if (!MSG_OK.includes(e)) bad("チャットの ふだんの絵文字が サーバーの許可に ない: " + e);
for (const e of pdef) if (!POST_OK.includes(e)) bad("投稿の ふだんの絵文字が サーバーの許可に ない: " + e);
if (wide && sql) for (const e of ALL) if (!inSql.has(e)) bad("REACTION_WIDE=true なのに SQL に ない: " + e);
console.log(ng ? "NG " + ng : "OK（" + (wide ? "全" + ALL.length + "種 ＝ SQL と一致" : "投稿" + POST_OK.length + "種・チャット" + MSG_OK.length + "種 ＝ サーバーの許可と一致") + "）");
process.exit(ng ? 1 : 0);
