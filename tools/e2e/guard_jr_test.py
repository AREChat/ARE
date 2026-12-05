import sys, os
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from h import *
srv = ensure_server()
res = []
def check(name, ok, info=""):
    res.append(bool(ok)); print(("○ " if ok else "× ") + name + (" … " + str(info) if info != "" else ""), flush=True)
with sync_playwright() as p:
    browser, ctx, page, logs = new_page(p, width=420, height=800, extra_fx="")
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(1500)
    # 1 ゲーム中に別のゲームを始めようとすると止まる（同時起動ガード）
    page.evaluate("() => { window.__realVsActive = vsActiveGame; window.vsActiveGame = () => ({name:'テストゲーム'}); }")
    r = page.evaluate("() => gameBusyBlocked()")
    check("ゲーム中は ほかのゲームを始められない（gameBusyBlocked が true）", r is True, r)
    msg = page.evaluate("() => document.getElementById('toast') ? document.getElementById('toast').innerText : ''") or ""
    st = page.evaluate("() => (document.getElementById('status') || {}).innerText || ''") or ""
    check("「いまのゲームを終了してから」の案内が出る", "終了" in (msg + st) and "テストゲーム" in (msg + st), (msg + st)[:80])
    page.evaluate("() => { window.vsActiveGame = window.__realVsActive; }")
    r2 = page.evaluate("() => gameBusyBlocked()")
    check("ゲーム中でなければ ふつうに始められる", r2 is False, r2)
    # 2 「投了」ではなく「終了」の表記
    src = open(SRC + "/chat-vs.js", encoding="utf-8").read() + open(SRC + "/chat-cards.js", encoding="utf-8").read()
    check("画面の文に「投了」が残っていない（「終了」にそろえた）", "投了" not in src)
    # 3 交通情報：都道府県を変えると JR 各社の公式リンクが切り替わる
    page.evaluate("() => document.querySelector('[data-extra=transit]').click()"); page.wait_for_timeout(2500)
    def links():
        return page.evaluate("() => [...document.querySelectorAll('#tResult a, .eb-row a')].map(a => a.href)")
    exp = {"01": "jrhokkaido", "13": "jreast", "23": "jr-central", "27": "westjr", "38": "jr-shikoku", "40": "jrkyushu"}
    for code, key in exp.items():
        page.evaluate("(c) => { const s = document.getElementById('tPref'); s.value = c; s.dispatchEvent(new Event('change', {bubbles:true})); }", code); page.wait_for_timeout(500)
        ls = links()
        check(f"都道府県{code}：JR公式リンク({key})が出る・新しいタブで安全に開く", any(key in h for h in ls), ls[:3])
    rel = page.evaluate("() => [...document.querySelectorAll('#tResult a')].every(a => /noopener/.test(a.rel) && a.target === '_blank')")
    check("リンクは target=_blank + rel=noopener", rel, rel)
    check("画面のエラーなし", not [l for l in logs if l[0] == "pageerror"], [l for l in logs if l[0] == "pageerror"][:2])
    browser.close()
print(f"結果: {sum(res)}/{len(res)} ○"); sys.exit(0 if all(res) else 1)
