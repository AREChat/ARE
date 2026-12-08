import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from h import *
# 開発者ツールを開いたら、管理者・家族「以外」は 必ず ウイルス画面（virus-dev.html）へ飛ぶ（2026-12-07 作りなおし）
srv = ensure_server()
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)) if note else ""))
def on_virus(page):
    try: return "virus-dev.html" in page.url
    except Exception: return False
def wait_virus(page, secs):
    t = time.time()
    while time.time() - t < secs:
        if on_virus(page): return True
        page.wait_for_timeout(150)
    return on_virus(page)
def why(page):
    try: return page.url.split("why=")[1].split("&")[0]
    except Exception: return ""
PAGE = "/chat.html"
with sync_playwright() as p:
    # 1) ふだんは飛ばない
    browser, ctx, page, logs = new_page(p, width=1000, height=700, touch=False)
    page.goto(BASE + PAGE); page.wait_for_timeout(4500)
    check("1 ふだんは、ウイルス画面へ飛ばない（誤反応なし）", not on_virus(page) and page.evaluate("!document.getElementById('dtVeil')"), page.url)
    # 2) F12 / Ctrl+Shift+I
    page.keyboard.press("F12")
    check("2 F12 で ウイルス画面へ飛ぶ", wait_virus(page, 3) and why(page) == "key", page.url)
    # 9) ウイルス画面：しばらくして『ごめんなさい』→ もとの画面
    page.wait_for_timeout(8800)
    page.evaluate("document.getElementById('vxSorry').click()"); page.wait_for_timeout(2000)
    check("3 『ごめんなさい』を おすと もとの画面へ もどる", PAGE in page.url and not on_virus(page), page.url)
    page.keyboard.press("Control+Shift+KeyI")
    check("4 Ctrl+Shift+I でも ウイルス画面へ", wait_virus(page, 3))
    browser.close()

    # 5) 管理者・家族（are_dev_exempt=1）は 飛ばない
    browser, ctx, page, logs = new_page(p, width=1000, height=700, touch=False)
    ctx.add_init_script("try{localStorage.setItem('are_dev_exempt','1')}catch(e){}")
    page.goto(BASE + PAGE); page.wait_for_timeout(3000); page.keyboard.press("F12"); page.wait_for_timeout(1500)
    check("5 管理者・家族は F12 でも 飛ばない", not on_virus(page), page.url)
    browser.close()

    # 6) 一時停止（デバッガ）を見つけて 飛ぶ
    browser, ctx, page, logs = new_page(p, width=1000, height=700, touch=False)
    page.goto(BASE + PAGE); page.wait_for_timeout(3500)
    cdp = ctx.new_cdp_session(page)
    def on_paused(_e):
        time.sleep(0.35)
        try: cdp.send("Debugger.resume")
        except Exception: pass
    cdp.on("Debugger.paused", on_paused); cdp.send("Debugger.enable")
    check("6 デバッガの一時停止を見つけて ウイルス画面へ", wait_virus(page, 8), page.url)
    browser.close()

    # 7) 『ブレークポイントを無効』でも、コンソールのおとりを読まれたら 飛ぶ
    browser, ctx, page, logs = new_page(p, width=1000, height=700, touch=False, neutral_console=False)
    cdp = ctx.new_cdp_session(page)
    def resume_now(_e):
        try: cdp.send("Debugger.resume")
        except Exception: pass
    cdp.on("Debugger.paused", resume_now)
    def on_console(e):
        for a in e.get("args", []):
            oid = a.get("objectId")
            if oid:
                try: cdp.send("Runtime.callFunctionOn", {"objectId": oid, "functionDeclaration": "function(){try{return String(this.stack)+String(this.id)}catch(e){return ''}}"})
                except Exception: pass
    cdp.on("Runtime.consoleAPICalled", on_console)
    cdp.send("Runtime.enable"); cdp.send("Debugger.enable")
    page.goto(BASE + PAGE, wait_until="commit")
    check("7 コンソールのおとりを読まれたら ウイルス画面へ", wait_virus(page, 9), page.url)
    browser.close()

    # 8) 画面の大きさ「だけ」（横にひらいた）でも 飛ぶ
    browser, ctx, page, logs = new_page(p, width=1000, height=700, touch=False)
    ctx.add_init_script("Object.defineProperty(window,'outerWidth',{get(){return window.innerWidth+420}});Object.defineProperty(window,'outerHeight',{get(){return window.innerHeight+90}})")
    page.goto(BASE + PAGE)
    check("8 横にひらいた大きさだけでも ウイルス画面へ", wait_virus(page, 8), page.url)
    browser.close()

    # 9) 下にひらいた
    browser, ctx, page, logs = new_page(p, width=1000, height=700, touch=False)
    ctx.add_init_script("Object.defineProperty(window,'outerWidth',{get(){return window.innerWidth+16}});Object.defineProperty(window,'outerHeight',{get(){return window.innerHeight+420}})")
    page.goto(BASE + PAGE)
    check("9 下にひらいた大きさだけでも ウイルス画面へ", wait_virus(page, 8), page.url)
    browser.close()

    # 10) 読みこんだあとに、小さめ（250px）の開発者ツールをひらく → 「ふえた分」で見つける
    browser, ctx, page, logs = new_page(p, width=1000, height=700, touch=False)
    ctx.add_init_script("window.__ex=16;Object.defineProperty(window,'outerWidth',{get(){return 1000}});Object.defineProperty(window,'innerWidth',{get(){return 1000-window.__ex}});Object.defineProperty(window,'outerHeight',{get(){return 790}});Object.defineProperty(window,'innerHeight',{get(){return 700}})")
    page.goto(BASE + PAGE); page.wait_for_timeout(3000)
    check("10a ふだんの大きさでは 飛ばない", not on_virus(page))
    page.evaluate("window.__ex=16+240")
    check("10b あとから 250px ほどの 開発者ツールを ひらいても 飛ぶ（もとの大きさとの差）", wait_virus(page, 6), page.url)
    browser.close()

    # 11) ブラウザの拡大（innerWidth/innerHeight が いっしょに小さくなる）では 飛ばない
    browser, ctx, page, logs = new_page(p, width=1000, height=700, touch=False)
    ctx.add_init_script("window.__z=1;Object.defineProperty(window,'outerWidth',{get(){return 1000}});Object.defineProperty(window,'outerHeight',{get(){return 790}});Object.defineProperty(window,'innerWidth',{get(){return 1000/window.__z}});Object.defineProperty(window,'innerHeight',{get(){return 700/window.__z}})")
    page.goto(BASE + PAGE); page.wait_for_timeout(2500); page.evaluate("window.__z=1.5"); page.wait_for_timeout(3500)
    check("11 ブラウザの拡大では 飛ばない（誤反応なし）", not on_virus(page), page.url)
    browser.close()

    # 12) スマホ（タッチ）では 大きさの差では 飛ばない
    browser, ctx, page, logs = new_page(p, width=390, height=700, touch=True)
    ctx.add_init_script("Object.defineProperty(window,'outerWidth',{get(){return window.innerWidth+420}})")
    page.goto(BASE + PAGE); page.wait_for_timeout(4000)
    check("12 スマホでは 大きさだけでは 飛ばない（誤反応なし）", not on_virus(page), page.url)
    browser.close()

    # 13) スマホ用のひらく道具（eruda）が出たら 飛ぶ
    browser, ctx, page, logs = new_page(p, width=390, height=700, touch=True)
    page.goto(BASE + PAGE); page.wait_for_timeout(3000)
    page.evaluate("document.body.appendChild(Object.assign(document.createElement('div'),{id:'eruda'}))")
    check("13 スマホ用の ひらく道具（eruda）が 出たら ウイルス画面へ", wait_virus(page, 5), page.url)
    browser.close()

    # 14) 見張りの時計を止められても、画面を操作すると 気づいて 飛ぶ
    browser, ctx, page, logs = new_page(p, width=1000, height=700, touch=False)
    page.goto(BASE + PAGE); page.wait_for_timeout(3500)
    page.evaluate("for(let i=1;i<20000;i++){clearInterval(i);clearTimeout(i)}")
    page.wait_for_timeout(4000); page.mouse.move(100, 100); page.mouse.move(200, 220)
    check("14 時計を止められても、画面を操作すると 気づいて 飛ぶ", wait_virus(page, 5), page.url)
    browser.close()

    # 15) 見張りの関数を『ソース』で書きかえられたら 飛ぶ
    browser, ctx, page, logs = new_page(p, width=1000, height=700, touch=False)
    cdp = ctx.new_cdp_session(page); scripts = {}
    cdp.on("Debugger.scriptParsed", lambda e: scripts.update({e["scriptId"]: e.get("url", "")}))
    cdp.on("Debugger.paused", lambda e: cdp.send("Debugger.resume")); cdp.send("Debugger.enable")
    page.goto(BASE + PAGE); page.wait_for_timeout(3500)
    sid = next((k for k, v in scripts.items() if v.endswith("/protect.js")), None); skipped = False; ok_edit = False
    if sid:
        src = cdp.send("Debugger.getScriptSource", {"scriptId": sid})["scriptSource"]; edited = src.replace("150", "999999", 1)
        try: cdp.send("Debugger.setScriptSource", {"scriptId": sid, "scriptSource": edited}); ok_edit = edited != src
        except Exception as e: skipped = "no longer available" in str(e)
    if skipped: print("SKIP 15 見張りの書きかえ : この Chrome には setScriptSource が無く 再現できません（未確認）")
    else: check("15 見張りの関数を書きかえると 飛ぶ", ok_edit and wait_virus(page, 5), page.url)
    browser.close()

    # 16) 飛べなかったとき（location.replace が 失敗する）でも、予備で 飛ぶ
    browser, ctx, page, logs = new_page(p, width=1000, height=700, touch=False)
    page.goto(BASE + PAGE); page.wait_for_timeout(3500)
    page.evaluate("window.__r=0;try{Object.defineProperty(Location.prototype,'replace',{value:function(){window.__r++},configurable:true})}catch(e){}")
    page.keyboard.press("F12")
    check("16 location.replace を 止められても、予備で ウイルス画面へ", wait_virus(page, 5), page.url)
    browser.close()
print(sum(res), "/", len(res))
sys.exit(0 if all(res) else 1)
