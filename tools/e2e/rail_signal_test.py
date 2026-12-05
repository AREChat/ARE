# チャット PC 版：左の帯の いちばん上（「ARE」の文字があった場所）に 電波の表示（5G/4G/3G）が はまる／スマホでは 画面の すみ／広さを変えると 行き来する
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from h import *
srv = ensure_server()
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)) if note else ""))
Q = """()=>{const bd=document.getElementById('areNetBadge'),lg=document.querySelector('.rail-logo');
  const q=bd&&bd.getBoundingClientRect(),l=lg&&lg.getBoundingClientRect();
  return {logoText:lg?lg.textContent.trim():null, docked:!!(bd&&lg&&bd.parentNode===lg), pos:bd?getComputedStyle(bd).position:null,
    chip:bd?(bd.querySelector('.areSig')?bd.querySelector('.areSig').textContent.trim():''):null,
    inRail: !!(q&&l&&q.left>=l.left-1&&q.right<=l.right+1&&q.top>=l.top-1&&q.bottom<=l.bottom+1)}}"""
with sync_playwright() as p:
    browser, ctx, page, logs = new_page(p, width=1400, height=800)
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(2500)
    r = page.evaluate(Q)
    check("PC：「ARE」の文字は なくなった", r["logoText"] is not None and "ARE" not in r["logoText"].replace(r["chip"] or "", ""), r)
    check("PC：電波の表示が 帯の いちばん上に はまっている", r["docked"] and r["inRail"] and r["pos"] == "static" and (r["chip"] or "").endswith("G"), r)
    # 上のほう（右上）には もう 浮かんでいない
    check("PC：画面の右上に 浮かんでいない", page.evaluate("()=>{const b=document.getElementById('areNetBadge');return b.getBoundingClientRect().left<200}"))
    page.set_viewport_size({"width": 390, "height": 800}); page.wait_for_timeout(1500)
    r2 = page.evaluate(Q)
    check("せまくすると（スマホの幅）画面の すみに もどる", (not r2["docked"]) and r2["pos"] == "fixed", r2)
    page.set_viewport_size({"width": 1400, "height": 800}); page.wait_for_timeout(1500)
    r3 = page.evaluate(Q)
    check("もう一度 ひろげると 帯に はまる", r3["docked"] and r3["inRail"], r3)
    browser.close()
    browser, ctx, page, logs = new_page(p, width=390, height=800)
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(2500)
    r4 = page.evaluate(Q)
    check("スマホ：今までどおり 画面の すみに 出る（帯には 入らない）", (not r4["docked"]) and r4["pos"] == "fixed" and (r4["chip"] or "").endswith("G"), r4)
    browser.close()
print("結果：%d/%d" % (sum(res), len(res)))
sys.exit(0 if all(res) else 1)
