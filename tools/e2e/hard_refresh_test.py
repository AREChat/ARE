# 更新ボタン＝Shift+Ctrl+R と同じ になっているかの確認（2026-12-09）
#  ・サーバーが「10分間 使いまわしてよい」という指示（max-age=600）を出していても、更新ボタンのあとは 固定名の JS（i18n.js など）を取り直すこと
#  ・控え（キャッシュ）とサービスワーカーが いったん消えて、読みこみ直しのあとで新しくできること
import sys, os, threading, http.server, functools, time
sys.path.insert(0, os.path.dirname(__file__))
from h import *

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
hits = {}
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def end_headers(s):
        s.send_header("Cache-Control", "public, max-age=600"); super().end_headers()
    def do_GET(s):
        p = s.path.split("?")[0]; hits[p] = hits.get(p, 0) + 1; super().do_GET()
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE2 = "http://127.0.0.1:%d" % port

res = []
def ok(n, c, d=""): res.append(bool(c)); print(("OK " if c else "NG ") + n + ((" … " + str(d)) if d else ""))

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 800}, locale="ja-JP", service_workers="allow")
    ctx.add_init_script(fixtures_js(""))
    ctx.add_init_script("try{localStorage.setItem('are_tips_off_u-me','1');localStorage.setItem('are_autostart_tip_v1_u-me','1');localStorage.setItem('are_install_taps','3')}catch(e){}")
    ctx.add_init_script(FAKE_JS)
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE2 + "/chat.html", wait_until="load")
    time.sleep(6)
    has = pg.evaluate("() => typeof window.areHardReload")
    ok("共通の強制読みこみ（areHardReload）がある", has == "function", has)
    n0 = hits.get("/i18n.js", 0); sw0 = hits.get("/sw.js", 0)
    try: pg.wait_for_selector("#refreshRoomsButton", state="attached", timeout=20000)
    except Exception: pass
    regs0 = pg.evaluate("async () => (await navigator.serviceWorker.getRegistrations()).length")
    ok("押す前：サービスワーカーが入っている", regs0 >= 1, regs0)
    with pg.expect_navigation(timeout=30000):
        pg.evaluate("() => document.getElementById('refreshRoomsButton').click()")
    pg.wait_for_load_state("load")
    n1 = hits.get("/i18n.js", 0)
    ok("更新ボタンのあと、固定名の i18n.js をサーバーから取り直した（10分の保管を使わない）", n1 > n0, (n0, n1))
    ok("ページの本体（chat.html）も取り直した", hits.get("/chat.html", 0) >= 2, hits.get("/chat.html"))
    time.sleep(4)
    keys = pg.evaluate("async () => await caches.keys()")
    ok("読みこみ直しのあと、控えが新しく作り直されている", len(keys) >= 1, keys)
    ok("ページのエラーがない", not errs, errs[:2])
    b.close()
print("%d/%d OK" % (sum(res), len(res)))
sys.exit(0 if all(res) else 1)
