"""チャット（Pixel 7・iPhone 13 エミュレーション）：Androidの「戻る」で シート→部屋→一覧、最後は2回押しで終了／ログアウトで login.html へ。"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from devs import *
srv = ensure_server()
EXTRA = open(HERE + "/chat_test.py", encoding="utf-8").read().split('EXTRA = """')[1].split('"""')[0]
res=[]
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)[:200]) if not ok else ""), flush=True)
with sync_playwright() as p:
    for name, dev in [("Pixel7-縦","Pixel 7"),("iPhone13-縦","iPhone 13")]:
        browser, ctx, page, logs = new_dev_page(p, name, dev, False, EXTRA)
        page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(2500)
        page.evaluate("document.getElementById('hdrForce') && document.getElementById('hdrForce').remove()")
        page.locator("#roomList > *:not(.pb-pin-entry)").filter(has_text="みどり").first.tap(); page.wait_for_timeout(1500)
        inroom = lambda: page.evaluate("(()=>{const a=document.querySelector('#app')||document.querySelector('.app'); return !!(a && a.classList.contains('chat-open'))})()")
        check(f"{name}: 部屋が開く", inroom())
        # シート（⋯メニュー or プロフィールシート）を開く
        page.evaluate("openSheet('<p>テスト</p>')"); page.wait_for_timeout(500)
        shown = page.evaluate("(()=>{const m=document.getElementById('profileModal'); return !!(m && !m.hidden && m.getClientRects().length>0)})()")
        page.go_back(); page.wait_for_timeout(700)
        closed = page.evaluate("(()=>{const m=document.getElementById('profileModal'); return !(m && !m.hidden && m.getClientRects().length>0)})()")
        check(f"{name}: 戻る1回目：シートが閉じて、部屋は開いたまま", shown and closed and inroom(), (shown, closed))
        page.go_back(); page.wait_for_timeout(700)
        check(f"{name}: 戻る：部屋→一覧", not inroom())
        url0 = page.url
        page.go_back(); page.wait_for_timeout(700)
        toast = page.evaluate("(document.getElementById('toast')||{}).textContent||''")
        check(f"{name}: 一覧で戻る1回目：『もう一度押すと終了』の知らせ・まだ閉じない", "もう一度" in toast and page.url == url0, (toast, page.url))
        page.go_back(); page.wait_for_timeout(1000)
        check(f"{name}: 2回以内にもう一度で、ほんとうに戻る（終了）", page.url != url0 or page.url.startswith("about:"), page.url)
        # ⑤ ログアウト（確認ダイアログは「はい」）で login.html へ
        browser.close()
        browser, ctx, page, logs = new_dev_page(p, name, dev, False, EXTRA)
        page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(2500)
        page.on("dialog", lambda d: d.accept())
        page.evaluate("document.getElementById('hdrForce') && document.getElementById('hdrForce').remove()")
        try:
            with page.expect_navigation(timeout=8000):
                page.evaluate("document.getElementById('logoutButton').click()")
        except Exception as e:
            pass
        page.wait_for_timeout(800)
        check(f"{name}: ログアウト→login.html へ移る", "login.html" in page.url or page.url.rstrip("/").endswith("/index.html") , page.url)
        browser.close()
print("結果:", sum(res), "/", len(res))
sys.exit(0 if all(res) else 1)
