# 意見箱（are-feedback.js）：チャットの「その他」から開く／4言語／検証／送信の中身／回数の制限メッセージ／ひみつの欄
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from h import *
srv = ensure_server()
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)) if note else ""))
STUB = """
window.__sent = []; window.__reply = {ok:true};
Object.defineProperty(window, 'AREPWA', {configurable:true, get:function(){ return {gas:function(b){ window.__sent.push(b); return Promise.resolve(window.__reply); }}; }, set:function(){} });
"""
with sync_playwright() as p:
    for lang, word in (("ja", "意見箱"), ("en", "Feedback"), ("zh", "意见箱"), ("ko", "의견함")):
        browser, ctx, page, logs = new_page(p, width=400, height=800)
        ctx.add_init_script("try{localStorage.setItem('are_lang','%s')}catch(e){}" % lang)
        ctx.add_init_script(STUB)
        page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(1500)
        in_menu = page.evaluate("()=>{const b=document.getElementById('fbItem');return !!b}")
        page.evaluate("()=>{document.getElementById('fbItem').click()}"); page.wait_for_timeout(500)
        title = page.evaluate("()=>{const b=document.getElementById('areFbBox');return b?b.innerText:''}")
        check(lang + "：入口があり、押すとダイアログが開く", in_menu and word in title, title[:30].replace("\n", " "))
        browser.close()
    browser, ctx, page, logs = new_page(p, width=400, height=800)
    ctx.add_init_script(STUB)
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(1500)
    page.evaluate("()=>AREFeedback.open()"); page.wait_for_timeout(300)
    page.fill("#areFbBox textarea", "あ"); page.click("#areFbBox button:has-text('送る')"); page.wait_for_timeout(300)
    check("短すぎると 送らずに 案内", page.evaluate("window.__sent.length") == 0 and "5" in page.inner_text("#areFbBox"))
    page.click("#areFbBox input[value=bug]")
    page.fill("#areFbBox textarea", "ゲームの音が ときどき 出なくなります。")
    page.click("#areFbBox button:has-text('送る')"); page.wait_for_timeout(500)
    s = page.evaluate("window.__sent")
    check("送信の中身：action・種類・アプリ・言語・本文・端末ID・ひみつの欄は空", len(s) == 1 and s[0]["action"] == "feedback" and s[0]["op"] == "put" and s[0]["cat"] == "bug" and s[0]["app"] == "chat" and s[0]["lang"] == "ja" and "音" in s[0]["text"] and len(s[0]["dev"]) >= 8 and s[0]["hp"] == "", s)
    check("送れたら お礼が出て 数分後でなく すぐ閉じる準備（本文は空になる）", page.evaluate("document.querySelector('#areFbBox textarea').value") == "")
    page.wait_for_timeout(2200)
    check("お礼のあと ダイアログが閉じる", page.evaluate("!document.getElementById('areFbBox')"))
    # すぐもう一度：端末の中で 止める
    page.evaluate("()=>AREFeedback.open()"); page.wait_for_timeout(300)
    page.fill("#areFbBox textarea", "もう一件 送りたいです。よろしく。"); page.click("#areFbBox button:has-text('送る')"); page.wait_for_timeout(400)
    check("1分以内の 2回目は 送らずに 案内", page.evaluate("window.__sent.length") == 1 and "1" in page.inner_text("#areFbBox"))
    # サーバーの制限メッセージ
    page.evaluate("()=>{localStorage.removeItem('are_fb_last'); window.__reply={ok:false,message:'rate_day'}}")
    page.click("#areFbBox button:has-text('送る')"); page.wait_for_timeout(500)
    check("1日の上限の案内", "あした" in page.inner_text("#areFbBox"))
    # ひみつの欄に値があれば そのまま送る（サーバーが捨てる）…ふつうの人は 入れられない
    check("ひみつの欄は 画面の外にあり、タブでも行かない", page.evaluate("()=>{const h=document.querySelector('#areFbBox input[name=website]');return !!h && h.tabIndex===-1 && h.getBoundingClientRect().left<-1000}"))
    # Esc で閉じる／背景で閉じる
    page.mouse.click(5, 5); page.wait_for_timeout(200)   # ※ ほんもののEscキーは are-fnkey.js が メニュー用に使うので、閉じるのは 背景タップ／閉じるボタン
    check("背景をタップすると閉じる", page.evaluate("!document.getElementById('areFbBox')"))
    # AREPWA が無い（準備中）
    browser2, ctx2, page2, logs2 = new_page(p, width=400, height=800)
    page2.goto(BASE + "/chat.html"); page2.wait_for_selector("#roomList"); page2.wait_for_timeout(1500)
    page2.evaluate("()=>{window.AREPWA && (window.AREPWA.gas = null); AREFeedback.open()}"); page2.wait_for_timeout(300)
    page2.fill("#areFbBox textarea", "準備中のときの 動きの 確認です。"); page2.click("#areFbBox button:has-text('送る')"); page2.wait_for_timeout(500)
    check("GAS の URL が空のとき：準備中の案内（クラッシュしない）", "準備中" in page2.inner_text("#areFbBox") or "つながり" in page2.inner_text("#areFbBox"), page2.inner_text("#areFbBox")[-60:].replace("\n", " "))
    browser2.close()
    errs = [l for l in logs if "error" in str(l).lower() and "favicon" not in str(l).lower()]
    check("コンソールエラーなし", not errs, errs[:2])
    browser.close()
print("%d/%d" % (sum(res), len(res))); sys.exit(0 if all(res) else 1)
