"use strict";
// 区分「その他」の超きびしい言葉判定（chat-other.js の otherStrictCheck）の試験。node tools/other-strict-test.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const src = fs.readFileSync(path.join(__dirname, "..", "chat-other.js"), "utf8");
const a = src.indexOf("const OTHER_BAD"), b = src.indexOf("function otherStrictFind");
const ctx = {}; vm.createContext(ctx);
vm.runInContext(src.slice(a, b).replace(/^const /gm, "var ").replace(/^function /gm, "var __f_ = null; function ") + "\nthis.check = otherStrictCheck;", ctx);
const check = ctx.check;
let ok = 0, ng = 0;
const must = [
  // 言葉づかい
  ["ばか", "rude"], ["バーカ", "rude"], ["この馬鹿", "rude"], ["アホやな", "rude"], ["死ね", "rude"], ["し ね よ", "rude"], ["うざい", "rude"], ["ウザっ", "rude"], ["きもい", "rude"], ["うるさい", "rude"], ["だまれ", "rude"], ["お前なんか", "rude"], ["おまえ誰", "rude"], ["ムカつく〜", "rude"], ["ふざけんな！", "rude"], ["クソが", "rude"], ["くそっ", "rude"], ["殺すぞ", "rude"], ["消えろ", "rude"], ["無能", "rude"], ["役立たず", "rude"], ["最低！", "rude"], ["fuck you", "rude"], ["F U C K", "rude"], ["you are stupid", "rude"], ["shut up", "rude"], ["what the hell", "rude"], ["傻逼", "rude"], ["씨발", "rude"], ["병신", "rude"],
  // 管理者をあおる
  ["管理者かかってこいよ", "admin"], ["どうせ見てるんでしょ", "admin"], ["管理者のくせに", "admin"], ["やれるもんならやってみろ", "admin"], ["ざまあみろ", "admin"], ["逃げるな", "admin"], ["ビビってるの？", "admin"], ["ビビってる？", "admin"], ["BANできるならしてみろ", "admin"], ["独裁者め", "admin"], ["晒してやる", "admin"], ["運営なんて", "admin"], ["煽ってみた", "admin"],
  // 下ネタ
  ["ちんこ", "sexual"], ["チンチン", "sexual"], ["おっぱい", "sexual"], ["うんこw", "sexual"], ["ウンコ", "sexual"], ["えっち", "sexual"], ["エロい", "sexual"], ["エロ画像", "sexual"], ["エロ", "sexual"], ["スケベ", "sexual"], ["セックス", "sexual"], ["パンチラ", "sexual"], ["変態！", "sexual"], ["下ネタ", "sexual"], ["おしっこ", "sexual"], ["p o r n", "sexual"], ["nude pics", "sexual"], ["sex", "sexual"], ["섹스", "rude"], ["做爱", "rude"],
];
const must_not = [
  "こんにちは", "よろしくお願いします", "ありがとうございます", "管理者さん、いつもありがとうございます", "今日は天気がいいですね", "宿題が終わりました",
  "ください", "お願いください", "ご確認くださいませ", "考えろと言われました", "答えろ", "覚えろ", "服装を選びました", "ふくそうをえらぶ", "バカンスに行きます", "ばかりだね", "食べてばかりです", "いいですしね",
  "最低限のルールを守ります", "最低気温は5度", "フェラーリが好き", "ヌードルを食べた", "インポートします", "置換する", "どうていど", "同程度です", "無農薬の野菜", "むのうやく", "励ます", "はげます", "崩れる", "くずれる", "くずもち",
  "シネマに行く", "ですしね", "assert文を書く", "class", "hello", "Essex", "assignment", "diet", "dietary", "cocktail", "shell", "shellを使う", "scum", "sextant",
  "ハッキングについて学ぶ", "Pythonを学習中です", "今日の学習は終わりました", "質問があります", "ログインできません", "パスワードを忘れました", "管理者に連絡したいです", "返信ありがとう", "たのしかった", "おやすみなさい", "寝ます", "ごはんたべた", "あおりいか", "ちかてつ", "ぼけっとしてた", "処女作を読んだ", "訴えたいことがあります", "つぶしたじゃがいも", "やってみます", "見せてください",
];
for(const [t, cat] of must){ const r = check(t); if(r === cat || (r && cat === "rude" && /^(rude)$/.test(r))) ok++; else { ng++; console.log("NG(ひっかからない/種類ちがい):", JSON.stringify(t), "→", r, "期待", cat); } }
for(const t of must_not){ const r = check(t); if(!r) ok++; else { ng++; console.log("NG(まちがって止めた):", JSON.stringify(t), "→", r); } }
console.log(ng ? "NG " + ng + " / " + (ok + ng) : "OK " + ok + " / " + ok);
process.exit(ng ? 1 : 0);
