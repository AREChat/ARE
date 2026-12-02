import json, sys
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from h import *
# AIともぴー：Grok が エラー（クレジットぎれ など）でも、QA.json から こたえる／エラー文を 見せない
srv = ensure_server()
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)[:200]) if note else ""), flush=True)
FX = "window.__fx.rpc.is_current_user_admin=function(){return true;};"
with sync_playwright() as p:
    browser, ctx, pg, logs = new_page(p, width=420, height=800, extra_fx=FX)
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e) + " @ " + str(getattr(e, "stack", ""))[:400]))
    mode = {"m": "credit"}
    CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
    def route(r):
        H = CORS
        if r.request.method == 'OPTIONS': return r.fulfill(status=204, headers=H, body='')
        if not r.request.post_data: return r.fulfill(status=200, headers=H, content_type='application/json', body='{}')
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
    mode["m"] = "credit"
    L = ask("zxqvwkjyp")
    check("W1 管理者には、おやすみ中のあとに 本当の原因（管理者だけに見える）が 出る", "おやすみ中" in L[-1] and "管理者だけに 見える 原因" in L[-1] and "[upstream]" in L[-1], L[-1])
    check("W2 クレジットぎれの ヒントが 出る", "クレジット" in L[-1] and "残高" in L[-1], L[-1])
    mode["m"] = "net"
    L = ask("zxqvwkjyp")
    check("W3 通信が 切れたときは GAS の ヒントが 出る", "GAS に つながりません" in L[-1] and "デプロイ" in L[-1], L[-1])
    pg.evaluate("feat.isAdmin = false")
    L = ask("zxqvwkjyp")
    check("W4 管理者でない人には、原因は 出ない（今までどおり）", "おやすみ中" in L[-1] and "原因" not in L[-1] and "GAS" not in L[-1], L[-1])
    errs2 = [e for e in errs if "refreshAdminBadge" not in e]
    check("W5 画面のエラーなし（偽サーバーに管理用データが無いための refreshAdminBadge は除く）", not errs2, errs2)
    browser.close()
print("%d/%d 通過" % (sum(res), len(res)))
if srv: srv.terminate()
