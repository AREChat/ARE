# ARE_LocalEngine（カスタマイズAI）

完全無料・Supabase 負荷ゼロの、**このPCの中だけで動く** カスタマイズAIのエンジンです。
**作りなおし・起動の 手順は [手順書.md](手順書.md) を 見てください。**
設計書：「カスタマイズAI 開発設計書」（2026-12-06）に沿って作っています。

* 127.0.0.1 だけで待ち受け（LAN・インターネットへは公開しません）
* Supabase・GAS・有料API には **一切つながりません**（`ollama.host` もループバックしか設定できません）
* QA は `../QA.json`（正本・読み取り専用）→ SQLite（FTS5 trigram）の索引
* 記憶・会話履歴は `data/tomopee.db`（SQLite）。Git 管理対象外
* ローカルLLM は Ollama（任意）。止まっていても QA 検索・記憶・計算・ファイル検索は動きます

## つくりかた

必要なもの：C++17 コンパイラ、CMake 3.14 以上（Visual Studio 2019 の場合は「C++ による CMake ツール」）。

```bash
cd localengine
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build -j
ctest --test-dir build --output-on-failure      # 単体テスト（QA・記憶・ツール・セキュリティ）
python3 tests/api_test.py                        # ローカルAPI総合試験（偽Ollamaを使うので、LLM無しでも通る）
```

Windows（Visual Studio 2019）：`build.bat` をダブルクリック（`cmake -G "Visual Studio 16 2019"` を呼びます）。
SQLite がシステムに無いときは、初回だけ公式 amalgamation を取得します（`sqlite.org`）。以後は不要です。

## つかいかた

```bash
cp config/config.example.json config/config.json     # 必要なら編集（ポート・許可フォルダ）
./build/localengine                               # 起動すると「合いかぎ」が表示されます
./build/localengine --analyze                     # QA.json の検査（不正・重複キー）だけして終了
```

1. ARE を開き、カスタマイズAI →「⚙ せってい」→「🖥 ローカルエンジン（Ultimate）」
2. 「つかう」にチェック、ポート（既定 8787）と、エンジンが表示した **合いかぎ** を貼って「保存して 確認」
3. あとは、いつもどおり話しかけるだけ。「〇〇って覚えて」→「保存する」ボタンで記憶（このPCの中だけ）

ARE を別のアドレスで開くときは、`config.json` の `allowedOrigins` に追加してください。
ローカルLLM を使うには [Ollama](https://ollama.com/) を入れて、モデルを1つ取得します（モデルのライセンスは各自で確認）。

## API（すべて `X-Tomopee-Token` が必要。`/api/health` だけ不要）

| メソッド | パス | 用途 |
|---|---|---|
| GET | `/api/health` | 稼働確認 |
| GET | `/api/engine/status` | QA件数・記憶件数・LLM状態・ネットワーク方針 |
| POST | `/api/chat` | 会話（質問分類→QA/記憶/ツール→LLM→回答検証） |
| POST | `/api/qa/search` / GET `/api/qa/report` / POST `/api/qa/reload` | QA検索・検査 |
| POST | `/api/memory/save` | 記憶保存（`confirm:true` が無いと保存しません） |
| PUT / DELETE | `/api/memory/{id}` | 修正・削除 |
| POST | `/api/memory/search`、GET `/api/memory/list` | 検索・一覧 |
| GET `/api/memory/export`、POST `/api/memory/backup`、POST `/api/memory/restore` | バックアップ・復元 |
| POST | `/api/file/analyze`、`/api/file/read`、`/api/files/search` | 許可フォルダ内の txt/md/json/csv の理解・検索（読み取り専用） |
| POST | `/api/text/analyze`、`/api/calc` | 文章の解析・計算 |

## 安全のしくみ

* Origin 許可リスト＋合いかぎ（定数時間比較）。許可外の Origin は 403、CORS ヘッダなし
* Chrome の Private Network Access 用に `Access-Control-Allow-Private-Network` を返します
* ファイルは `allowedFolders` の中だけ（`..`・絶対パス・シンボリックリンク経由の脱出を拒否）。2MBまで
* リクエストサイズ（1MB）・入力文字数・LLM 待ち時間に上限
* 回答の APIキー風の文字列は伏せ字に。`<think>` は取り除き、同じ行のくり返し暴走は打ち切り
* `data/`・DB・合いかぎ・`config/config.json` は Git に入りません（`.gitignore`）

## ディレクトリ

```
src/api        HTTPのコントローラ（Health/Chat/QA/Memory/File）
src/core       AIManager・SearchEngine・ContextManager・PromptBuilder・ResponseValidator・Tools・Config
src/providers  LocalLLMProvider（Ollama・127.0.0.1のみ）
src/database   Database・QARepository・MemoryRepository
src/security   LocalAuth・PathGuard
tests          QATest・MemoryTest・ToolsTest・SecurityTest（C++）、api_test.py（HTTP総合）
third_party    cpp-httplib（MIT）・nlohmann/json（MIT）
```

## 自動ペアリング（2026-12-06）
- ARE（許可ずみの サイト）の ブラウザが `GET /api/pair` を よぶと、 エンジンが ひみつの かぎを じどうで わたします。AREに 貼りつける 入力は いりません。
- `Origin` が `allowedOrigins` に ある ブラウザだけ（curl など Origin なし・ほかの サイトは 403）。
- エンジンを 作りなおして（`cmake --build build -j`）、 もういちど 起動して ください。


## スマホ・タブレットで つかう（2026-12-07）
1. **PC の エンジンを つかう**：PC で `./build/localengine --remote`（Windows は `build\Release\localengine.exe --remote`）。HTTPS の トンネルで 公開します（例 `cloudflared tunnel --url http://127.0.0.1:8787`、`tailscale serve`、`ngrok http 8787`）。画面に 出る **接続コード**（`LE1.…`）と トンネルの 住所（`https://….trycloudflare.com` など）を、スマホの ARE の「ローカルエンジン」の ⚙ に 入れます（PC の 画面から「スマホ用 接続コード」を コピーも できます）。
   - 合いかぎ（接続コード）が ないと 何も できません。自動ペアリング（`/api/pair`）は このPCの ブラウザからだけ（トンネル経由は 拒否）。`--remote` を 付けない ときは、トンネルの 住所（Host）からの 通信は すべて 拒否します。
   - 合いかぎの まちがいが 1分に 30回を こえると 60秒 ことわります。
   - 対応しているトンネルの 住所：`*.trycloudflare.com` `*.ts.net` `*.ngrok-free.app` `*.ngrok.app`（ARE の CSP で 許可）。
2. **この端末の中だけ**：エンジンが なくても、ARE の「ローカルエンジン」を 「この端末の 中だけで 動かす」に すると、QA・けいさん・記憶が 端末の 中だけで 動きます（`chat-aibot-device.js`）。スマホ・タブレットでは、クラウドの AI が 使えない とき じどうで こちらに なります。
