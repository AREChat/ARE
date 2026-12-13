"""交通情報：都道府県を変えると、JR各社の公式リンクが切り替わる（東京は都営の運行状況＋JR東日本）。
  ※ extras.js の renderTransit。端末は Playwright（実機ではありません）。"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from h import *
srv = ensure_server()
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)[:200]) if not ok else ""), flush=True)
with sync_playwright() as p:
    browser, ctx, page, logs = new_page(p, width=900, height=800)
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(2500)
    page.evaluate("document.getElementById('hdrForce') && document.getElementById('hdrForce').remove()")
    page.evaluate("()=>{const b=document.createElement('button'); b.dataset.extra='transit'; b.id='__tr'; document.body.appendChild(b); b.click();}")
    page.wait_for_selector("#tPref", timeout=5000)
    def links(code):
        page.select_option("#tPref", code); page.wait_for_timeout(700)
        return page.evaluate("()=>[...document.querySelectorAll('#tResult a, #extraBody a')].map(a=>[a.textContent.trim(), a.getAttribute('href'), a.getAttribute('rel')||''])")
    exp = {"01": "JR北海道", "13": "JR東日本", "27": "JR西日本", "23": "JR東海", "38": "JR四国", "40": "JR九州", "20": "JR東日本"}
    for code, name in exp.items():
        ls = links(code); txt = " ".join(l[0] for l in ls)
        check(f"都道府県 {code}：{name}の運行情報リンクが出る", name in txt, txt)
        check(f"都道府県 {code}：外部リンクは noopener", all("noopener" in l[2] for l in ls if l[1] and l[1].startswith("http")), ls[:3])
    a, b = links("01"), links("40")
    check("北海道→九州で、リンクの中身が切り替わる", [l[1] for l in a] != [l[1] for l in b])
    check("画面エラーなし", not [l for l in logs if l[0] == "pageerror"], [l for l in logs if l[0] == "pageerror"][:2])
print("結果:", sum(res), "/", len(res))
sys.exit(0 if all(res) else 1)
