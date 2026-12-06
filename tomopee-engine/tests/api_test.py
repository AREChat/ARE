#!/usr/bin/env python3
"""ローカルAPIの総合試験（実際にエンジンを起動して、HTTPで叩く）。ローカルLLMは偽物のOllamaで代用。"""
import json, os, subprocess, sys, tempfile, threading, time, urllib.request, urllib.error
from http.server import BaseHTTPRequestHandler, HTTPServer
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
EXE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "build", "tomopee_engine")
QA = os.path.abspath(os.path.join(ROOT, "..", "QA.json"))
PORT, OPORT = 18787, 11555
tmp = tempfile.mkdtemp(prefix="tp_api_"); os.makedirs(tmp + "/docs/sub"); os.makedirs(tmp + "/outside")
open(tmp + "/docs/メモ.md", "w").write("# 計画\n夏の企画書を書く\n"); open(tmp + "/docs/sub/表.csv", "w").write("a,b\n1,2\n3,4\n"); open(tmp + "/outside/secret.txt", "w").write("ひみつ")
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)[:200]) if (note and not ok) else ""))

# ---- 偽Ollama ----
calls = {"chat": 0, "last": None}
class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path == "/api/tags": self._j({"models": [{"name": "mock:1b"}]})
        else: self.send_response(404); self.end_headers()
    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0)); body = json.loads(self.rfile.read(n) or b"{}")
        calls["chat"] += 1; calls["last"] = body
        self._j({"message": {"role": "assistant", "content": "<think>x</think>ローカルAIの返事です。参考=" + str(len(body["messages"][0]["content"]))}})
    def _j(self, o):
        b = json.dumps(o).encode(); self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
mock = HTTPServer(("127.0.0.1", OPORT), H); threading.Thread(target=mock.serve_forever, daemon=True).start()

cfg = {"port": PORT, "allowedOrigins": ["http://127.0.0.1:8765"], "qaJson": QA, "dataDir": tmp + "/data", "allowedFolders": [tmp + "/docs"], "ollama": {"host": "127.0.0.1", "port": OPORT, "model": ""}, "llmTimeoutSec": 20}
json.dump(cfg, open(tmp + "/c.json", "w"))
proc = subprocess.Popen([EXE, "--config", tmp + "/c.json"], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
def call(method, path, body=None, token=True, origin=None, raw=False):
    h = {"Content-Type": "application/json"}
    if token is True: h["X-Tomopee-Token"] = TOKEN
    elif token: h["X-Tomopee-Token"] = token
    if origin: h["Origin"] = origin
    req = urllib.request.Request(f"http://127.0.0.1:{PORT}{path}", data=json.dumps(body).encode() if body is not None else None, method=method, headers=h)
    try:
        r = urllib.request.urlopen(req, timeout=60); d = r.read(); return r.status, (d if raw else json.loads(d or b"{}")), r.headers
    except urllib.error.HTTPError as e:
        d = e.read(); 
        try: return e.code, json.loads(d or b"{}"), e.headers
        except Exception: return e.code, {}, e.headers
try:
    TOKEN = ""
    for _ in range(100):
        time.sleep(0.2)
        try: urllib.request.urlopen(f"http://127.0.0.1:{PORT}/api/health", timeout=1); break
        except Exception: pass
    TOKEN = open(tmp + "/data/token.txt").read().strip()
    s, j, _ = call("GET", "/api/health", token=False); check("1 health は合いかぎ無しで答える（中身は最小）", s == 200 and j["ok"] and "token" not in json.dumps(j))
    s, j, _ = call("GET", "/api/engine/status", token=False); check("2 status は合いかぎが無いと 401", s == 401)
    s, j, _ = call("GET", "/api/engine/status", token="tpk_bad"); check("3 まちがった合いかぎは 401", s == 401)
    s, j, _ = call("GET", "/api/engine/status"); check("4 status：QA・記憶・LLM・Supabase unused", s == 200 and j["qa"]["valid"] > 1000 and j["llm"]["available"] and j["network"]["supabase"] == "unused" and j["network"]["bind"] == "127.0.0.1", j)
    s, j, h = call("GET", "/api/health", token=False, origin="https://evil.example"); check("5 許可されていない Origin は 403（CORSヘッダ無し）", s == 403 and not h.get("Access-Control-Allow-Origin"))
    s, j, h = call("GET", "/api/health", token=False, origin="http://127.0.0.1:8765"); check("6 許可 Origin は CORS ヘッダ付き（Private Network 対応）", s == 200 and h.get("Access-Control-Allow-Origin") == "http://127.0.0.1:8765" and h.get("Access-Control-Allow-Private-Network") == "true")
    s, _, h = call("OPTIONS", "/api/chat", token=False, origin="http://127.0.0.1:8765"); check("7 プリフライト(OPTIONS) は 204", s == 204 and "X-Tomopee-Token" in (h.get("Access-Control-Allow-Headers") or ""))
    s, j, _ = call("POST", "/api/qa/search", {"query": "AREのグループ通話はできる？"}); check("8 QA検索：グループ通話", s == 200 and j["hits"] and "グループ通話" in j["hits"][0]["answer"] and j["hits"][0]["strict"], j)
    s, j, _ = call("POST", "/api/qa/search", {"query": ""}); check("9 空の検索は 400", s == 400)
    s, j, _ = call("POST", "/api/chat", {"message": "AREのグループ通話はできる？", "session": "t1"}); n0 = calls["chat"]
    check("10 チャット：確かなQAは LLM を使わず即答（via=qa）", j["via"] == "qa" and "未対応" in j["reply"] and calls["chat"] == 0, j)
    s, j, _ = call("POST", "/api/chat", {"message": "１２＋３＊４は？"}); check("11 チャット：計算（via=calc）", j["via"] == "calc" and j["reply"].endswith("= 24"), j)
    s, j, _ = call("POST", "/api/chat", {"message": "好きな色は青って覚えて"}); check("12 チャット：記憶は『提案』だけ。まだ保存しない", j["via"] == "memory-proposal" and j["memoryProposal"]["text"] == "好きな色は青" and call("GET", "/api/memory/list")[1]["total"] == 0, j)
    s, j, _ = call("POST", "/api/memory/save", {"kind": "long", "text": "好きな色は青"}); check("13 保存は confirm:true が無いと 保存されない", j.get("needConfirm") is True and call("GET", "/api/memory/list")[1]["total"] == 0)
    s, j, _ = call("POST", "/api/memory/save", {"kind": "long", "text": "好きな色は青", "tags": "好み", "confirm": True}); mid = j["item"]["id"]; check("14 confirm:true で保存", s == 200 and mid > 0)
    s, j, _ = call("POST", "/api/memory/search", {"query": "好きな色"}); check("15 記憶検索", j["items"] and j["items"][0]["id"] == mid)
    s, j, _ = call("PUT", f"/api/memory/{mid}", {"text": "好きな色は緑", "tags": "好み"}); check("16 記憶の修正", s == 200 and j["item"]["text"] == "好きな色は緑")
    s, j, _ = call("POST", "/api/chat", {"message": "私のこと覚えてる？"}); check("17 チャット：覚えていることの一覧", j["via"] == "memory" and "緑" in j["reply"], j)
    s, j, _ = call("POST", "/api/memory/backup"); bfile = j["file"]; check("18 バックアップをファイルに保存", s == 200 and os.path.exists(tmp + "/data/backups/" + bfile))
    s, ex, _ = call("GET", "/api/memory/export")
    s, j, _ = call("DELETE", f"/api/memory/{mid}"); s2, _, _ = call("DELETE", f"/api/memory/{mid}"); check("19 記憶の削除（2回目は 404）", s == 200 and s2 == 404)
    s, j, _ = call("POST", "/api/memory/restore", {"backup": ex, "replace": True}); check("20 復元", j["restored"] == 1 and call("GET", "/api/memory/list")[1]["total"] == 1)
    s, j, _ = call("POST", "/api/chat", {"message": "ユーザーの好きなものをいっしょに考えよう。私の好きな色は？", "session": "t2", "persona": "ともぴーです"}); last = calls["last"]
    check("21 チャット：QAに無い質問は ローカルLLM（via=llm、<think>は除去）", j["via"] == "llm" and "ローカルAIの返事です" in j["reply"] and "think" not in j["reply"] and j["model"] == "mock:1b", j)
    check("22 LLMへ渡す文脈に『保存を許した記憶』が入る", "緑" in last["messages"][0]["content"], last["messages"][0]["content"][:300])
    s, j, _ = call("POST", "/api/chat", {"message": "さっきの続きを教えて", "session": "t2"}); check("23 会話履歴(短期記憶)がLLMへ渡る", any("好きな色は？" in m["content"] for m in calls["last"]["messages"]))
    s, j, _ = call("POST", "/api/files/search", {"query": "企画書"}); check("24 ファイル検索（許可フォルダ内）", j["hits"] and j["hits"][0]["file"] == "メモ.md", j)
    s, j, _ = call("POST", "/api/file/analyze", {"path": "sub/表.csv"}); check("25 CSV理解：行数・列", j["csv"]["rows"] == 2 and len(j["csv"]["columns"]) == 2, j)
    s, j, _ = call("POST", "/api/file/read", {"path": "../outside/secret.txt"}); check("26 許可フォルダの外は読めない（..）", s == 400 and "ひみつ" not in json.dumps(j), j)
    s, j, _ = call("POST", "/api/file/read", {"path": tmp + "/outside/secret.txt"}); check("27 絶対パスで外へ出ても読めない", s == 400)
    s, j, _ = call("POST", "/api/chat", {"message": "ファイル検索：企画書"}); check("28 チャット：ファイル検索", j["via"] == "file" and "メモ.md" in j["reply"], j)
    s, j, _ = call("POST", "/api/chat", {"message": ""}); check("29 空メッセージは 400", s == 400)
    s, j, _ = call("POST", "/api/chat", {"message": "あ" * 2500}); check("30 長すぎる入力は 400", s == 400)
    s, j, _ = call("POST", "/api/chat", None); check("31 本文なしでも落ちない（400）", s == 400)
    r = urllib.request.Request(f"http://127.0.0.1:{PORT}/api/chat", data=b"{bad json", method="POST", headers={"X-Tomopee-Token": TOKEN})
    try: urllib.request.urlopen(r, timeout=5); code = 200
    except urllib.error.HTTPError as e: code = e.code
    check("32 壊れた JSON は 400", code == 400)
    big = json.dumps({"message": "x" * (1100 * 1024)}).encode(); r = urllib.request.Request(f"http://127.0.0.1:{PORT}/api/chat", data=big, method="POST", headers={"X-Tomopee-Token": TOKEN})
    try: urllib.request.urlopen(r, timeout=5); code = 200
    except urllib.error.HTTPError as e: code = e.code
    except Exception: code = -1
    check("33 大きすぎるリクエストは拒否", code in (413, -1) or code >= 400, code)
    # LLM 停止 → 安全に失敗（クラウドへ行かない）
    mock.shutdown(); mock.server_close(); time.sleep(0.3)
    s, j, _ = call("POST", "/api/chat", {"message": "今日の宇宙の話をして、長めに。", "session": "t3"}); check("34 LLM停止：案内を返す（via=fallback、ok=true）", s == 200 and j["via"] == "fallback" and "Ollama" in j["reply"] and j["llmAvailable"] is False, j)
    s, j, _ = call("POST", "/api/chat", {"message": "AREが真っ白で困っているんだけど、どうしたらいい？", "session": "t3"}); check("35 LLM停止でも 近いQAで答える", j["via"] in ("qa", "qa-weak") and "コンソール" in j["reply"], j)
    s, j, _ = call("POST", "/api/chat", {"message": "好きな色を覚えてる？"}); check("36 LLM停止でも記憶検索が動く", j["via"] == "memory", j)
    s, j, _ = call("GET", "/api/qa/report"); check("37 QA検査レポート（重複・不正）", s == 200 and j["total"] > 1000 and "duplicateKeys" in j)
    s, j, _ = call("GET", "/api/nothing"); check("38 存在しないAPIは 404（合いかぎ有り）", s == 404)
finally:
    proc.terminate()
    try: out = proc.communicate(timeout=5)[0]
    except Exception: proc.kill(); out = ""
    print("--- engine log ---\n" + (out or "")[:600])
print(sum(res), "/", len(res)); sys.exit(0 if all(res) else 1)
