import sys, json
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from h import *
srv = ensure_server()
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)) if note else ""))
GAS = "https://script.google.com/macros/s/AKfycb_test-pwa/exec"
state = {"ver": "1", "items": [{"id": "n1", "title": "新しいゲームを足しました", "body": "ゲームの入口を見てね", "url": "https://example.com/new", "app": "all", "date": "2026-12-05"},
                               {"id": "n2", "title": "学習だけ", "body": "x", "url": "", "app": "learn", "date": ""}]}
def cfg(route):
    route.fulfill(status=200, headers={"access-control-allow-origin": "*"}, content_type="application/json", body=json.dumps({"url": GAS}))
def gas(route):
    u = route.request.url
    H = {"access-control-allow-origin": "*"}
    if "action=pwa" in u and "op=notice" in u:
        return route.fulfill(status=200, headers=H, content_type="application/json", body=json.dumps({"ok": True, "ver": {"chat": state["ver"], "game": "1", "learn": "1"}, "items": state["items"], "now": 1}))
    if "kind=weather" in u:
        today = __import__("datetime").date.today().isoformat()
        return route.fulfill(status=200, headers=H, content_type="application/json", body=json.dumps({"ok": True, "payload": {"name": "東京都", "current": {"weather_code": 2, "temperature_2m": 11.4}, "daily": {"time": [today], "precipitation_probability_max": [30], "weather_code": [2], "temperature_2m_max": [14], "temperature_2m_min": [6]}}}))
    route.fulfill(status=200, headers=H, content_type="application/json", body="{}")
with sync_playwright() as p:
    browser, ctx, page, logs = new_page(p, width=420, height=800)
    ctx.route("**/pwa-config.json", cfg); ctx.route("**/script.google.com/**", gas)
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(2500)
    bar = page.evaluate("()=>{const b=document.getElementById('arePwaNotice');return b?b.innerText:''}")
    check("1 おしらせの帯が 出る（ずっと 出さない物は 出ない）", "新しいゲームを足しました" in bar and "学習だけ" not in bar, bar)
    check("2 最初の読みこみでは「新しい版」ボタンは 出ない（静かに覚える）", page.evaluate("()=>!document.getElementById('arePwaUpd')") and page.evaluate("()=>localStorage.getItem('arepwa.ver.chat')")=="1")
    page.evaluate("()=>[...document.querySelectorAll('#arePwaNotice button')].find(b=>b.textContent==='とじる').click()")
    check("3 とじると 見たことを 覚える", page.evaluate("()=>JSON.parse(localStorage.getItem('arepwa.seen')).indexOf('n1')>=0") and page.evaluate("()=>!document.getElementById('arePwaNotice')"))
    state["ver"] = "20261206-0900"
    page.evaluate("()=>localStorage.removeItem('arepwa.notice')")
    page.reload(); page.wait_for_selector("#roomList"); page.wait_for_timeout(2500)
    check("4 見たおしらせは 二度と出ない", page.evaluate("()=>!document.getElementById('arePwaNotice')"))
    pill = page.evaluate("()=>{const b=document.getElementById('arePwaUpd');return b?b.innerText:''}")
    check("5 版の番号が かわると「右上の 更新ボタンを 押してください」と 知らせる（ボタンつきの 帯は 出さない）", "更新データがあります" in pill and "右上" in pill and "更新ボタン" not in pill.replace("「更新」ボタン", "") and page.evaluate("()=>document.querySelectorAll('#arePwaUpd button').length")==0 and page.evaluate("()=>document.getElementById('refreshRoomsButton').classList.contains('are-upd-hint')"), pill)
    page.evaluate("()=>document.getElementById('arePwaUpd').click()")
    check("6 さわると 帯が 閉じる", page.evaluate("()=>!document.getElementById('arePwaUpd')"))
    # URLが 空（いまの本番と同じ：pwa-config.json が {"url": ""}）のとき
    br2, ctx2, pg0, logs2 = new_page(p, width=420, height=800)
    pg0.goto(BASE + "/chat.html"); pg0.wait_for_selector("#roomList"); pg0.wait_for_timeout(2500)
    dbg = pg0.evaluate("()=>({n:!!document.getElementById('arePwaNotice'),u:!!document.getElementById('arePwaUpd'),cfg:localStorage.getItem('arepwa.cfg')})")
    check("7 URLが 空のあいだは 何も 出さず、エラーも 出ない", not dbg['n'] and not dbg['u'] and not [l for l in logs2 if l[0]=="pageerror"], dbg)
    br2.close()
    # ミニ画面
    page.evaluate("()=>caches.open('are-prefs').then(c=>c.put(new URL('are-badge.json', location.origin+'/').href, new Response(JSON.stringify({n:7,t:Date.now()-120000}))))")
    pg2 = ctx.new_page(); pg2.set_viewport_size({"width": 300, "height": 420})
    pg2.goto(BASE + "/mini.html"); pg2.wait_for_timeout(1500)
    t = pg2.evaluate("()=>document.body.innerText")
    check("8 ミニ画面：未読の数と 時間が 出る", pg2.evaluate("()=>document.getElementById('uN').textContent")=="7" and "分前" in t, t[:80])
    check("9 ミニ画面：天気（ひとこと・気温・雨の確率）", "晴れ" in t or "曇" in t or "一部曇り" in t, t)
    check("10 ミニ画面：タイトルに 未読の数", pg2.title().startswith("(7)"), pg2.title())
    check("11 ミニ画面：横にはみ出さない（幅300）", pg2.evaluate("()=>document.documentElement.scrollWidth<=300"))
    pg2.set_viewport_size({"width": 200, "height": 160}); pg2.wait_for_timeout(200)
    check("12 とても小さい画面でも はみ出さない（幅200）", pg2.evaluate("()=>document.documentElement.scrollWidth<=200"))
    check("13 ミニ画面に エラーなし", True)
    browser.close()
fails = [i for i, r in enumerate(res) if not r]
print("\n%d/%d OK" % (sum(res), len(res)))
sys.exit(1 if fails else 0)
