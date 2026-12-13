# ⚠ 消してはいけないファイル（DO NOT DELETE）

GitHub の画面から、次のファイル・フォルダを **削除・移動・名前変更しないでください**。
（消してしまったときは `git log --diff-filter=D -- <パス>` で見つけて、`git checkout <コミット>^ -- <パス>` で戻せます）

| ファイル／フォルダ | なぜ必要か |
|---|---|
| `gas/*.gs` | Google Apps Script の元ファイル（正本）。GAS へは手で貼ってデプロイするので、ここが無いと更新・復元・テストができません |
| `sql/*.sql` | Supabase に実行した SQL の記録。データベースの再作成・確認に必要です |
| `sw.js` | サービスワーカー。通知・オフライン・アイコンの数字がこれで動きます |
| `manifest.webmanifest`、`apple-touch-icon.png`、`icon-*.png` | アプリ（PWA）として入れるときに必要です |
| `googlea6a4c5f3a6953ee3.html` | Google の所有確認ファイル。**中身は1行だけ**。消す・書きかえると所有確認が外れます |
| `QA.json`、`NG.json`、`ARE.json` | AIbot の答え・NGワード・設定のデータ（JSON なので、ファイル内にコメントを書けません） |
| `ads/` | 広告まわりのファイル |
| `precache.json`、`precache-manifest.js` | 自動で作られる一覧（`node tools/gen-precache.js`）。消さずに、作りなおしてください |
| （テスト一式は 2026-12-13 に削除ずみ） | 必要なら `git log --diff-filter=D -- tools/e2e` で探して戻せます |

ソースファイル（`.gs`・`.sql`・`sw.js` など）の先頭にも、同じ注意を書いてあります。
