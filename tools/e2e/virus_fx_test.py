# ウイルス画面の豪華演出（virus-fx.js）：幕→本体、4言語、タップで飛ばす（演出だけの警告）、動きを減らす設定、はみ出し、エラーなし
import sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from h import *
srv = ensure_server()
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)) if note else ""))
FX = ("window.__fx.rpc.my_access = function(){ return {points:120, admin:false, ng_pending:%s, ng_strikes:1, streak:1}; };\n"
      "window.__fx.rpc.my_ui_flags = function(){ return {is_admin:false, restricted:false, quick:'q3', show_users:true, show_posts:true}; };\n")
shots = os.environ.get("VXSHOT")
with sync_playwright() as p:
    for lang, word in (("ja", "感染開始"), ("en", "INFECTION START"), ("zh", "开始感染"), ("ko", "감염 시작")):
        browser, ctx, page, logs = new_page(p, width=390, height=800, extra_fx=FX % "true")
        ctx.add_init_script("try{localStorage.setItem('are_lang','%s')}catch(e){}" % lang)
        page.goto(BASE + "/virus.html", wait_until="commit")
        page.wait_for_selector("#vxBoot", timeout=8000, state="attached")
        page.wait_for_timeout(1200)
        if shots and lang == "ja": page.screenshot(path=shots + "/vx_boot.png")
        lines = page.evaluate("[...document.querySelectorAll('.vx-boot-line')].map(e=>e.textContent)")
        jp = lang != "ja" and any(__import__('re').search(r'[぀-ヿ]', l) for l in lines)
        check(lang + "：幕の文字が翻訳されている", lines and not jp, lines[:2])
        for _ in range(60):
            if page.evaluate("()=>!document.getElementById('vxBoot')"): break
            page.wait_for_timeout(250)
        page.wait_for_timeout(2600)
        if shots and lang == "ja": page.screenshot(path=shots + "/vx_main.png")
        st = page.evaluate("""()=>({gauge:!!document.getElementById('vxG'), map:!!document.getElementById('vxMap'), info:!!document.querySelector('.vx-info'),
            wins:document.querySelectorAll('.vx-win').length, mute:!!document.getElementById('vxMute'),
            over:document.documentElement.scrollWidth>innerWidth+1, vis:getComputedStyle(document.documentElement).visibility,
            btn:document.getElementById('vxSorry').textContent})""")
        check(lang + "：本体のパーツがそろい、はみ出さない", st["gauge"] and st["map"] and st["info"] and st["mute"] and not st["over"] and st["vis"] != "hidden", st)
        check(lang + "：偽ウィンドウが出ている", st["wins"] >= 1, st["wins"])
        errs = [l for l in logs if "error" in str(l).lower() and "favicon" not in str(l).lower()]
        check(lang + "：コンソールエラーなし", not errs, errs[:2])
        browser.close()
    # 演出だけの警告（?warn=1）：タップで幕を飛ばせる
    browser, ctx, page, logs = new_page(p, width=390, height=800, extra_fx=FX % "false")
    page.goto(BASE + "/virus.html?warn=1&n=2", wait_until="commit")
    page.wait_for_selector("#vxBoot", timeout=8000, state="attached"); page.wait_for_timeout(500)
    page.mouse.click(100, 400)
    page.wait_for_timeout(600)
    check("警告の演出：タップで幕を飛ばせる", page.evaluate("!document.getElementById('vxBoot')"))
    browser.close()
    # 削除待ち（本物）：タップでは飛ばせない
    browser, ctx, page, logs = new_page(p, width=390, height=800, extra_fx=FX % "true")
    page.goto(BASE + "/virus.html", wait_until="commit")
    page.wait_for_selector("#vxBoot", timeout=8000, state="attached"); page.wait_for_timeout(500)
    page.mouse.click(100, 400); page.wait_for_timeout(600)
    check("削除待ち：幕は飛ばせない", page.evaluate("!!document.getElementById('vxBoot')"))
    browser.close()
    # 動きを減らす
    browser, ctx, page, logs = new_page(p, width=390, height=800, extra_fx=FX % "true")
    page.emulate_media(reduced_motion="reduce")
    page.goto(BASE + "/virus.html", wait_until="commit"); page.wait_for_timeout(4000)
    r = page.evaluate("({boot:!!document.getElementById('vxBoot'), wins:document.querySelectorAll('.vx-win').length, panel:!!document.getElementById('vxG')})")
    check("動きを減らす：幕もウィンドウも出ない（メーターは出る）", not r["boot"] and r["wins"] == 0 and r["panel"], r)
    browser.close()
print("%d/%d" % (sum(res), len(res))); sys.exit(0 if all(res) else 1)
