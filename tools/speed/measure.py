# 節約モード（約300kbps）で ARE の起動時間を測る。使い方：
#   python3 tools/speed/slowserver.py <フォルダ> 8301 300 150 &   （回線を再現するサーバー）
#   ARE_PORT=8301 python3 tools/speed/measure.py [chat.html] [cold|warm|update]
import sys, os, time, json, urllib.request
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "e2e"))
from h import *
PAGE = sys.argv[1] if len(sys.argv) > 1 else "chat.html"
MODE = sys.argv[2] if len(sys.argv) > 2 else "all"
def quietshim(q, cur, last): return q + 1 if cur == last else 0
def stat(): return int(urllib.request.urlopen(BASE + "/__stats", timeout=5).read())
OBS = """
(function(){ window.__t = {}; 
  try{ new PerformanceObserver(function(l){ l.getEntries().forEach(function(e){ window.__t[e.name] = Math.round(e.startTime); }); }).observe({type:'paint', buffered:true}); }catch(e){}
  function chk(){ var r = document.querySelector('#roomList'); if(r && r.querySelector('[data-room-id]') && !window.__t.rooms) window.__t.rooms = Math.round(performance.now()); if(!window.__t.rooms) setTimeout(chk, 50); }
  document.addEventListener('DOMContentLoaded', function(){ window.__t.dcl = Math.round(performance.now()); chk(); });
  window.addEventListener('load', function(){ window.__t.load = Math.round(performance.now()); });
})();
"""
def run(p):
    # ctx.route を使うと サービスワーカーの動きが変わるので、ここでは 通信の差しかえを しない
    browser = p.chromium.launch()
    ctx = browser.new_context(viewport={"width": 390, "height": 800}, has_touch=True, is_mobile=True, locale="ja-JP", service_workers="allow")
    ctx.add_init_script(fixtures_js(""))
    ctx.add_init_script("try{localStorage.setItem('are_tips_off_u-me','1');localStorage.setItem('are_autostart_tip_v1_u-me','1');localStorage.setItem('are_install_taps','3')}catch(e){}")
    ctx.add_init_script(FAKE_JS)
    page = ctx.new_page()
    ctx.add_init_script(OBS)
    out = {}
    def one(label, settle=0):
        pg = ctx.new_page() if label != "cold" else page
        b0 = stat(); t0 = time.time()
        pg.goto(BASE + "/" + PAGE, wait_until="commit", timeout=240000)
        try: pg.wait_for_function("() => window.__t && window.__t.rooms", timeout=240000)
        except Exception as e: print("  (roomList を待ちきれず)", str(e)[:60])
        wall = round(time.time() - t0, 1)
        t = pg.evaluate("() => window.__t") or {}
        out[label] = {"秒(実時間)": wall, "FCP(ms)": t.get("first-contentful-paint"), "DCL(ms)": t.get("dcl"), "部屋が出た(ms)": t.get("rooms"), "load(ms)": t.get("load"), "転送KB": round((stat() - b0) / 1024)}
        print(label, json.dumps(out[label], ensure_ascii=False), flush=True)
        return pg
    pg = one("cold")
    # 裏の準備（サービスワーカーの控え）が終わるまで、通信が止まるのを待つ
    last = stat(); quiet = 0; t0 = time.time()
    while quiet < 12 and time.time() - t0 < 400:
        time.sleep(1); cur = stat(); quiet = quiet + 1 if cur == last else 0; last = cur
    print("  控えの準備に かかった秒:", round(time.time() - t0), flush=True)
    pg.close() if pg is not page else None
    one("warm")
    one("warm2")
    cmd = os.environ.get("UPDATE_CMD")
    if cmd:   # 更新を再現：ファイルを1つ変えて、サイトを入れかえる（ふだんの「少し直して push」と同じ）
        os.system(cmd); print("  （更新を入れました）", flush=True)
        pg = one("update1")
        last = stat(); quiet = 0; t0 = time.time()
        while quiet < 12 and time.time() - t0 < 400:
            time.sleep(1); cur = stat(); quiet = quietshim(quiet, cur, last); last = cur
        print("  更新後の裏の取りこみに かかった秒:", round(time.time() - t0), flush=True)
        one("update2")
        one("update3")
    print(json.dumps(out, ensure_ascii=False))
    browser.close()
with sync_playwright() as p: run(p)
