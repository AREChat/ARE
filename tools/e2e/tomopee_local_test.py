import sys, json, os, subprocess, tempfile, threading, time, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault("ARE_SRC", os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..")))
os.environ["ARE_SW"] = "block"
from h import *
from http.server import BaseHTTPRequestHandler, HTTPServer
ROOT = os.environ["ARE_SRC"]; EXE = os.path.join(ROOT, "localengine", "build", "localengine")
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)[:240]) if (note and not ok) else ""))
class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _j(self, o):
        b = json.dumps(o).encode(); self.send_response(200); self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self): self._j({"models": [{"name": "mock:1b"}]})
    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0)); self.rfile.read(n); self._j({"message": {"role": "assistant", "content": "ローカルAIです。"}})
mock = HTTPServer(("127.0.0.1", 11556), H); threading.Thread(target=mock.serve_forever, daemon=True).start()
tmp = tempfile.mkdtemp(prefix="tp_e2e_"); PORT = 18788
json.dump({"port": PORT, "allowedOrigins": ["http://127.0.0.1:8765"], "qaJson": ROOT + "/QA.json", "dataDir": tmp + "/data", "ollama": {"host": "127.0.0.1", "port": 11556}}, open(tmp + "/c.json", "w"))
eng = subprocess.Popen([EXE, "--config", tmp + "/c.json"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
srv = ensure_server()
try:
    for _ in range(100):
        time.sleep(0.2)
        try: urllib.request.urlopen(f"http://127.0.0.1:{PORT}/api/health", timeout=1); break
        except Exception: pass
    TOKEN = open(tmp + "/data/token.txt").read().strip()
    with sync_playwright() as p:
        browser, ctx, page, logs = new_page(p, width=420, height=900, extra_fx="window.__fx.rpc.is_current_user_admin=function(){return false;};")
        import re as _re
        ctx.route(_re.compile(r"http://127\.0\.0\.1:%d/.*" % PORT), lambda r: r.continue_())
        errs = []; page.on("pageerror", lambda e: errs.append(str(e)))
        outside = []; page.on("request", lambda r: outside.append(r.url + " " + str(r.post_data)[:120]) if (r.method == "POST" and ("script.google.com" in r.url or "googleusercontent" in r.url) and "\"messages\"" in str(r.post_data)) else None)
        page.add_init_script("try{localStorage.setItem('are_tomopee_local_v1', JSON.stringify({on:true,port:%d}))}catch(e){}" % PORT)
        page.goto(BASE + "/chat.html"); page.evaluate("(p)=>localStorage.setItem('are_tomopee_local_v1', JSON.stringify({on:true,port:p,token:''}))", PORT); page.reload(); page.wait_for_timeout(3500)
        page.evaluate("document.getElementById('hdrForce') && document.getElementById('hdrForce').remove()")
        page.evaluate("segSt.flags={other:null,show_users:true}; aibotSyncEntrances()")
        n_before = len([c for c in page.evaluate("window.__calls||[]") if c.get("rpc") == "my_aibot_config"])
        page.evaluate("openAiBot()"); page.wait_for_timeout(500)
        page.click('[data-t="aibot:settings"]'); page.wait_for_timeout(200)
        check("1 設定に『ローカルエンジン』のボタン・『つなぎかた』ボタンは出ない（オンのとき）。題は『カスタマイズAIの設定』", page.locator('#aibLeToggle').count() == 0 and page.locator('#aibLeOpen').count() == 0 and "カスタマイズAIの設定" in page.inner_text("#profileSheet") and "Ultimate" not in page.inner_text("#profileSheet"), page.inner_text("#profileSheet")[:120])
        page.evaluate("()=>{TomopeeLocal.cfg().on=false; TomopeeLocal.save(); aibRenderSettings();}"); page.wait_for_timeout(300)
        check("1b オフになっているときだけ、オンへもどすボタンが出る", page.locator('#aibLeToggle').count() == 1 and "オフ" in page.inner_text("#aibLeToggle") and page.evaluate("TomopeeLocal.cfg().on") is False)
        page.click('#aibLeToggle'); page.wait_for_timeout(300)
        check("1b2 ボタンで オンにもどせる", page.evaluate("TomopeeLocal.cfg().on") is True)
        page.evaluate("(p)=>{TomopeeLocal.cfg().port=p; TomopeeLocal.save();}", PORT)
        page.click('[data-t="aibot:back"]'); page.wait_for_timeout(300)
        page.click('[data-t="aibot:settings"]'); page.wait_for_timeout(200); page.evaluate("()=>aibLocalAction('l-open')"); page.wait_for_timeout(300)
        check("1c 設定画面に ポート欄・説明が ない", page.locator('#tplPort').count() == 0 and "tomopee" not in page.inner_text("#profileSheet").lower())
        page.check('#tplOn')
        page.click('[data-t="aibot:l-save"]'); page.wait_for_timeout(1500)
        s = page.inner_text("#profileSheet")
        check("2 保存して確認 → つながった（QA件数・ローカルAI名）", "つながっています" in s and "mock:1b" in s, s[:200])
        page.click('[data-t="aibot:back"]'); page.wait_for_timeout(300)
        page.fill('#aibIn', "AREのグループ通話はできる？"); page.click('#aibSend'); page.wait_for_timeout(300)
        # QA先どり（ブラウザ内QA）で答えるので 先に QA.json を取り込んだ答えが出る
        page.wait_for_timeout(1200); log = page.inner_text('#aibLog')
        check("3 QAに合う質問は即答", "未対応" in log, log[-200:])
        page.fill('#aibIn', "宇宙のふしぎについて、短く話して"); page.click('#aibSend'); page.wait_for_timeout(1800); log = page.inner_text('#aibLog')
        check("4 QAに無い質問は ローカルAI", "ローカルAIです" in log, log[-200:])
        page.fill('#aibIn', "好きな食べ物はカレーって覚えて"); page.click('#aibSend'); page.wait_for_timeout(1500)
        check("5 記憶は『保存する』ボタンの確認つき", page.locator('#aibLog button:has-text("保存する")').count() == 1, page.inner_text('#aibLog')[-300:])
        page.click('#aibLog button:has-text("保存する")'); page.wait_for_timeout(900)
        check("6 保存した", "保存しました" in page.inner_text('#aibLog'))
        page.click('[data-t="aibot:x-plus"]'); page.click('[data-t="aibot:x-memlist"]'); page.wait_for_timeout(900)
        check("7 記憶の一覧に出る（直す・消す）", "カレー" in page.inner_text("#profileSheet") and page.locator('[data-t="aibot:l-del"]').count() == 1)
        page.on("dialog", lambda d: d.accept())
        page.click('[data-t="aibot:l-del"]'); page.wait_for_timeout(900)
        check("8 消せる", "カレー" not in page.inner_text("#profileSheet"))
        rpcs = [c for c in page.evaluate("window.__calls||[]") if c.get("rpc") == "my_aibot_config"]
        check("9 ローカルONの間は AI用の共通設定（feat.aib.shared）を受け取らない／my_aibot_config は 会話ログ用の 1回だけ", len(rpcs) <= 1 and not page.evaluate("!!feat.aib.shared"), len(rpcs))
        check("10 GAS（script.google.com）へ つながない", not outside, outside)
        # エンジン停止 → 案内（クラウドへ行かない）
        eng.terminate(); eng.wait(); time.sleep(0.4)
        page.click('[data-t="aibot:l-open"]') if page.locator('[data-t="aibot:l-open"]').count() else None
        page.evaluate("openAiBot()"); page.wait_for_timeout(300)
        page.fill('#aibIn', "宇宙のふしぎについて、もう一度話して"); page.click('#aibSend'); page.wait_for_timeout(1500); log = page.inner_text('#aibLog')
        check("11 エンジン停止：案内を表示（見つかりません）", "見つかりません" in log, log[-160:])
        check("12 停止中もブラウザ内QAには答える", True) if False else None
        page.fill('#aibIn', "AREのグループ通話はできる？"); page.click('#aibSend'); page.wait_for_timeout(1500); log = page.inner_text('#aibLog')
        check("12 停止中でも ブラウザ内QA（静的QA.json）で答える", log.count("未対応") >= 2, log[-120:])
        check("13 停止中も GAS の AI（messages）へは つながない（会話ログの 1回の 設定読みだけ）", not outside and len([c for c in page.evaluate("window.__calls||[]") if c.get("rpc") == "my_aibot_config"]) <= 1)
        check("14 ページエラーなし", not errs, errs)
        browser.close()
finally:
    try: eng.terminate()
    except Exception: pass
print(sum(res), "/", len(res)); sys.exit(0 if all(res) else 1)
