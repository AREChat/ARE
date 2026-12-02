import json, sys
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from h import *
# AIともぴー：Grok が エラー（クレジットぎれ など）でも、QA.json から こたえる／エラー文を 見せない
srv = ensure_server()
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)[:200]) if note else ""), flush=True)
FX = "window.__fx.rpc.is_current_user_admin=function(){return false;};"
with sync_playwright() as p:
    browser, ctx, pg, logs = new_page(p, width=420, height=800, extra_fx=FX)
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    mode = {"m": "credit"}
    hits = {"n": 0}
    CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
    def route(r):
        H = CORS
        if r.request.method == 'OPTIONS': return r.fulfill(status=204, headers=H, body='')
        if not r.request.post_data: return r.fulfill(status=200, headers=H, content_type='application/json', body='{}')
        if '"messages"' in r.request.post_data: hits["n"] += 1
        if mode["m"] == "credit": r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': False, 'code': 'upstream', 'error': "Your newly created team doesn't have any credits or licenses yet. You can purcha"}))
        elif mode["m"] == "net": r.abort("failed")
        else: r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': True, 'reply': 'こんにちは！'}))
    ctx.route('https://script.google.com/**', route)
    pg.goto(BASE + '/chat.html'); pg.wait_for_timeout(3500)
    pg.evaluate("document.getElementById('hdrForce') && document.getElementById('hdrForce').remove()")
    pg.evaluate("segSt.flags={other:null,show_users:true}; aibotSyncEntrances(); openAiBot()")
    pg.evaluate("feat.aib.shared={url:'https://script.google.com/macros/s/ABC123/exec', token:'good'}")
    def ask(t):
        pg.fill('#aibIn', t); pg.click('#aibSend'); pg.wait_for_timeout(1500)
        return pg.evaluate("Array.from(document.querySelectorAll('#aibLog .aib-msg')).map(e=>e.className+'|'+e.textContent)")
    L = ask("グループ通話はできる")
    last = L[-1]
    check("1 クレジットぎれでも QA.json の こたえが 出る", "READMEでは、グループ通話" in last, last)
    check("2 エラー文（Grok・credits）は 見せない", not any(("Grok" in x or "credits" in x or "⚠" in x) for x in L), L)
    check("3 こたえは ふつうの 返事（assistant）として 出る", last.startswith("aib-msg assistant"), last)
    L = ask("zxqvwkjyp")
    check("4 あてはまる ものが ないときは、やさしい ことわり（エラー文なし）", "おやすみ中" in L[-1] and "Grok" not in L[-1] and "credits" not in L[-1], L[-1])
    mode["m"] = "net"
    L = ask("グループ通話はできる")
    check("5 通信が 切れても QA.json から こたえる", "READMEでは、グループ通話" in L[-1], L[-1])
    mode["m"] = "ok"
    hits["n"] = 0
    L = ask("ねえ、きょうは なにして あそぼうかな")
    check("6 QA に ない 話は AI の 返事を つかう", L[-1].endswith("こんにちは！") and "assistant" in L[-1] and hits["n"] == 1, (L[-1], hits))
    hits["n"] = 0
    L = ask("グループ通話はできる")
    check("8 QA に ある 質問は AI を よばずに こたえる（API の 節約）", "READMEでは、グループ通話" in L[-1] and hits["n"] == 0, (L[-1], hits))
    pg.evaluate("feat.aib.cfg.qaFirst = false")
    L = ask("グループ通話はできる")
    check("9 「QA を 先に つかう」を 切ると AI を よぶ", L[-1].endswith("こんにちは！") and hits["n"] == 1, (L[-1], hits))
    pg.evaluate("feat.aib.cfg.qaFirst = true")
    check("7 ページの エラーなし", not errs, errs[:2])
    browser.close()
print("PASS" if all(res) else "FAIL", sum(res), "/", len(res)); sys.exit(0 if all(res) else 1)
