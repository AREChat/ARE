# 「削除しますか？」の確認画面を3秒以上ひらいて閉じても、「開発者ツールが開いています」が出ない
import sys, time
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from psm_common import *

with sync_playwright() as p:
    browser, ctx, page, logs = new_page(p, width=900, height=700, extra_fx=EXTRA)
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(1500)
    def slow_accept(d):
        time.sleep(4.5); d.accept()
    page.on("dialog", slow_accept)
    r = page.evaluate("() => window.confirm('この投稿を削除しますか？')")
    check("1 確認画面で「OK」を押すと true が返る", r is True)
    page.mouse.move(100, 100); page.mouse.move(200, 220); page.wait_for_timeout(1800)
    # 重い処理（画面がしばらく固まる）のあとでも、すぐ操作して 警告が出ない
    page.evaluate("() => { const t = Date.now(); while (Date.now() - t < 3800); }"); page.mouse.move(150, 150); page.mouse.move(250, 260); page.wait_for_timeout(2500)
    check("2 4.5秒あとに閉じても 警告の幕（dtVeil）が出ない", page.locator("#dtVeil").count() == 0)
    check("3 画面の中身が 消えていない", page.locator("#roomList").count() == 1)
    r2 = page.evaluate("() => window.alert('テスト')")
    page.mouse.move(300, 300); page.wait_for_timeout(1500)
    check("4 alert のあとも 警告が出ない", page.locator("#dtVeil").count() == 0)
    browser.close()
fails = [i for i, r in enumerate(res) if not r]
print("\n%d/%d OK" % (sum(res), len(res)))
sys.exit(1 if fails else 0)
