# ドライブに置く準備が止まらない（時間切れで先へ進む）／NGワード：管理者は対象外・ふつうのユーザーは止まる
import sys
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from psm_common import *

with sync_playwright() as p:
    browser, ctx, page, logs = new_page(p, width=420, height=860, extra_fx=EXTRA)
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(1500)
    page.evaluate(STUB)
    page.add_style_tag(content=".nf-pop,#pushBar,.nf-wrap{display:none!important}")
    page.clock.install()
    # 1 返事が来ない通信：30秒で切って 1回やり直し、それでもだめなら 失敗として返す（ずっと待たない）
    page.evaluate("""() => { window.__f = 0; window.driveUploadUrl = function(){ return 'https://script.google.com/macros/s/x/exec'; };
        window.fetch = function(u, o){ if(String(u).indexOf('/macros/s/x/exec') >= 0) window.__f++; else return Promise.resolve(new Response('{}')); return new Promise((ok, ng) => { if(o && o.signal) o.signal.addEventListener('abort', () => { const e = new Error('aborted'); e.name = 'AbortError'; ng(e); }); }); };
        window.__realFat = freshAccessToken; window.freshAccessToken = async function(){ return 'tok'; };
        window.__r = 'wait'; gasCall({action:'start'}).then(() => window.__r = 'ok', (e) => window.__r = 'ERR:' + e.message); }""")
    page.clock.fast_forward(20000); page.wait_for_timeout(100)
    check("1 20秒では まだ待っている", page.evaluate("() => window.__r") == "wait")
    for _ in range(8):
        page.clock.fast_forward(10000); page.wait_for_timeout(250)
    r = page.evaluate("() => [window.__r, window.__f]")
    check("2 返事が来ないときは 約1分で あきらめて、わかる言葉の失敗にする", str(r[0]).startswith("ERR:") and "返事" in r[0], r)
    check("3 つなぎ直しは 1回だけ（通信は合計2回）", r[1] == 2, r)
    # 4 ログインの更新が止まっても、保存してあるものを使って先へ進む
    page.evaluate("""() => { localStorage.setItem('sb-test-auth-token', JSON.stringify({access_token:'STORED', expires_at: Math.floor(Date.now()/1000) + 3000}));
        window.freshAccessToken = window.__realFat; }""")
    got = page.evaluate("""async () => { const never = new Promise(() => {}); window.__t = 'wait';
        const c = {auth:{getSession:() => never, refreshSession:() => never}};
        const pr = freshAccessToken(c).then((t) => window.__t = t); return 'started'; }""")
    page.clock.fast_forward(7000); page.wait_for_timeout(100); page.clock.fast_forward(11000); page.wait_for_timeout(300)
    check("4 ログイン更新が止まっても 約17秒で 保存済みのものに切りかえる", page.evaluate("() => window.__t") == "STORED", page.evaluate("() => window.__t"))
    # NG
    page.evaluate("() => { window.__ngfix = 1; }")
    page.wait_for_function("() => typeof ng !== 'undefined' && ng.ready", timeout=8000)
    check("5 NG辞書が読めて 「ばか」を見つける", page.evaluate("() => !!ngCheck('おまえばかだな')"))
    page.evaluate("() => { feat.isAdmin = false; window.pt = window.pt || {}; pt.acc = {admin:false}; window.__pen = 0; ngPenalty = function(){ window.__pen++; }; }")
    blocked = page.evaluate("""() => { const i = document.createElement('input'); i.type='text'; i.value='おまえばかだな'; document.body.appendChild(i);
        const ev = new KeyboardEvent('keydown', {key:'Enter', cancelable:true}); return ngGuardEvent(ev, [i]); }""")
    check("6 ふつうのユーザーは NGワードで止まる（ウイルス画面へ進む処理が呼ばれる）", blocked and page.evaluate("() => window.__pen") == 1)
    page.evaluate("() => { feat.isAdmin = true; }")
    passed = page.evaluate("""() => { const i = document.createElement('input'); i.type='text'; i.value='おまえばかだな'; document.body.appendChild(i);
        const ev = new KeyboardEvent('keydown', {key:'Enter', cancelable:true}); return ngGuardEvent(ev, [i]); }""")
    check("7 管理者は NGワードを話しても 止まらない", passed is False and page.evaluate("() => window.__pen") == 1)
    page.evaluate("() => { feat.isAdmin = false; pt.acc = {admin:true}; }")
    passed2 = page.evaluate("""() => { const i = document.createElement('input'); i.type='text'; i.value='ばか'; document.body.appendChild(i);
        return ngGuardEvent(new KeyboardEvent('keydown', {key:'Enter', cancelable:true}), [i]); }""")
    check("8 アカウント情報で管理者でも 止まらない", passed2 is False)
    check("9 ページの エラーが 出ない", not [l for l in logs if l[0] == "pageerror"], logs[:2])
    browser.close()
fails = [i for i, r in enumerate(res) if not r]
print("\n%d/%d OK" % (sum(res), len(res)))
sys.exit(1 if fails else 0)
