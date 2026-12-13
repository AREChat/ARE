import sys, json
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from h import *
srv = ensure_server()
res=[]
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ")+n+((" : "+str(note)) if note else ""))
CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
UA="Object.defineProperty(navigator,'userAgent',{get:()=> 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'});"
def start(p, cloud, mobile, admin=False, cfg=None):
    fx = "window.__fx.rpc.my_aibot_config=function(){ return %s; };" % ("{url:'https://script.google.com/macros/s/SHARED123/exec',token:'sharedtok'}" if cloud else "null")
    browser, ctx, page, logs = new_page(p, width=420, height=900, extra_fx=fx)
    if mobile: ctx.add_init_script(UA)
    calls={'gasChat':[], 'log':[], 'remote':[], 'sb':[]}
    def gas(r):
        if r.request.method=='OPTIONS': return r.fulfill(status=204,headers=CORS,body='')
        b=json.loads(r.request.post_data or '{}')
        if b.get('action')=='aiblog': calls['log'].append(b); return r.fulfill(status=200,headers=CORS,content_type='application/json',body='{"ok":true,"saved":1}')
        if 'messages' in b: calls['gasChat'].append(b); return r.fulfill(status=200,headers=CORS,content_type='application/json',body='{"ok":true,"reply":"クラウドの答え"}')
        r.fulfill(status=200,headers=CORS,content_type='application/json',body='{}')
    ctx.route("https://script.google.com/**", gas)
    def remote(r):
        h=r.request.headers; calls['remote'].append((r.request.method, r.request.url, h.get('x-le-token')))
        if r.request.method=='OPTIONS': return r.fulfill(status=204,headers=CORS,body='')
        u=r.request.url
        if u.endswith('/api/health'): return r.fulfill(status=200,headers=CORS,content_type='application/json',body='{"ok":true,"name":"ARE_LocalEngine","remote":true}')
        if u.endswith('/api/engine/status'): return r.fulfill(status=200,headers=CORS,content_type='application/json',body=json.dumps({"ok":True,"qa":{"valid":4920},"memory":{"count":0},"llm":{"available":False}}))
        if u.endswith('/api/chat'): return r.fulfill(status=200,headers=CORS,content_type='application/json',body='{"ok":true,"reply":"PCの答え","via":"qa"}')
        r.fulfill(status=404,headers=CORS,content_type='application/json',body='{"ok":false}')
    ctx.route("https://le-test.trycloudflare.com/**", remote)
    page.goto(BASE+"/chat.html"); page.wait_for_timeout(3500)
    page.evaluate("document.getElementById('hdrForce') && document.getElementById('hdrForce').remove()")
    if cfg is not None:
        page.evaluate("(c)=>localStorage.setItem('are_tomopee_local_v1', JSON.stringify(c))", cfg); page.reload(); page.wait_for_timeout(3000)
        page.evaluate("document.getElementById('hdrForce') && document.getElementById('hdrForce').remove()")
    page.evaluate("(a)=>{segSt.flags={other:null,show_users:true}; feat.isAdmin=a; aibotSyncEntrances()}", admin); page.wait_for_timeout(500)
    return browser, page, calls, logs
def say(page, t, wait=1500):
    page.fill('#aibIn', t); page.click('#aibSend'); page.wait_for_timeout(wait)
with sync_playwright() as p:
    # 1) 明示的に「この端末の中」（PCでも）：外へ 出ない
    browser, page, calls, logs = start(p, cloud=True, mobile=False, cfg={'on':True,'port':1,'token':'','url':'','dev':True})
    page.evaluate("openAiBot()"); page.wait_for_timeout(800)
    check("1 名前：ふつうの人は 「カスタマイズAI」（AIともぴー と 出ない）", 'カスタマイズAI' in page.inner_text('#profileSheet') and 'AIともぴー' not in page.inner_text('#profileSheet'), page.inner_text('#profileSheet')[:80])
    check("2 エンジンの 表示は「ローカルエンジン：オン」だけ・せつめい文は 出ない", page.locator('#aibEngineTag').count() == 0 and 'ローカルエンジン：オン' not in page.inner_text('#profileSheet') and '送られます' not in page.inner_text('#profileSheet') and 'tomopee' not in page.inner_text('#profileSheet').lower(), page.inner_text('#profileSheet')[:60])
    say(page, '12×(3+4)は？'); t=page.inner_text('#aibLog'); check("3 端末内エンジン：けいさん", '84' in t and '＝' in t, t[-60:])
    say(page, 'パスワードを忘れた'); t=page.inner_text('#aibLog'); check("4 端末内エンジン：QA で こたえる", 'クラウドの答え' not in t and len(t) > 80, t[-100:])
    say(page, '青が好きって覚えて'); check("5 覚える：ボタンが 出る", page.locator('#aibLog button:has-text("保存する")').count() == 1)
    page.click('#aibLog button:has-text("保存する")'); page.wait_for_timeout(600)
    mem=page.evaluate("JSON.parse(localStorage.getItem('are_le_dev_mem_v1')||'{}')"); check("6 この端末の localStorage に 保存", any('青' in m['text'] for m in mem.get('items', [])), mem)
    say(page, '何を覚えてる？'); check("7 覚えたことを 答える", '青' in page.inner_text('#aibLog'))
    say(page, 'ぜんぜん関係ない さいきんの ニュースは？'); check("8 こたえられない ときは 案内（QA・計算・記憶）", 'けいさん' in page.inner_text('#aibLog') or 'PC' in page.inner_text('#aibLog'))
    check("9 クラウドの AI（GAS chat）へは 行かない", len(calls['gasChat']) == 0, len(calls['gasChat']))
    page.wait_for_timeout(1500)
    check("10 会話は 保存される（既定 true）：aiblog に 経路 local", any(any(e.get('path') == 'local' for e in c.get('entries', [])) for c in calls['log']), [c.get('entries') and c['entries'][0].get('path') for c in calls['log']])
    # 設定画面
    page.click('[data-t="aibot:settings"]'); page.wait_for_timeout(200); page.evaluate("()=>aibLocalAction('l-open')"); page.wait_for_timeout(500)
    s=page.inner_text('#profileSheet'); check("11 設定：住所・接続コード・端末内の 欄", page.locator('#tplUrl').count()==1 and page.locator('#tplCode').count()==1 and page.is_checked('#tplDev'), s[:200])
    page.uncheck('#tplOn'); page.click('[data-t="aibot:l-save"]'); page.wait_for_timeout(400)
    check("12 OFF の トースト：「ローカルエンジンは オフになっています」", 'ローカルエンジンは オフになっています' in page.inner_text('body'))
    page.check('#tplOn'); page.click('[data-t="aibot:l-save"]'); page.wait_for_timeout(700)
    check("13 ON の トースト：「ローカルエンジンを オンにしました」", 'ローカルエンジンを オンにしました' in page.inner_text('body'))
    # 住所の検査
    page.click('summary'); page.fill('#tplUrl','http://example.com'); page.click('[data-t="aibot:l-save"]'); page.wait_for_timeout(400)
    check("14 http:// は ことわる", 'https://' in page.inner_text('body') and page.evaluate("JSON.parse(localStorage.getItem('are_tomopee_local_v1')).url")=='' )
    page.click('summary') if not page.is_visible('#tplUrl') else None; page.fill('#tplUrl','https://le-test.trycloudflare.com/'); page.fill('#tplCode','abc'); page.click('[data-t="aibot:l-save"]'); page.wait_for_timeout(400)
    check("15 まちがった 接続コードは ことわる", '接続コードの 形' in page.inner_text('body'))
    page.fill('#tplCode','LE1.tpk_0123456789abcdef0123456789abcdef0123456789abcdef'); page.click('[data-t="aibot:l-save"]'); page.wait_for_timeout(900)
    c=page.evaluate("JSON.parse(localStorage.getItem('are_tomopee_local_v1'))"); check("16 住所と かぎが 保存される", c['url']=='https://le-test.trycloudflare.com' and c['token'].startswith('tpk_'), c)
    page.click('[data-t="aibot:back"]'); page.wait_for_timeout(600)
    say(page, 'こんにちは', 1200); t=page.inner_text('#aibLog'); check("17 別端末の PC エンジンが こたえる（かぎ つき）", "PCの答え" in t and any(x[2] and x[2].startswith("tpk_") and x[1].endswith("/api/chat") for x in calls["remote"]), (t[-80:], calls["remote"][-3:]))
    check("18 エンジンの かぎは 画面に 出ない", 'tpk_0123' not in page.inner_text('#profileSheet'))
    browser.close()
    # 2) スマホ（じどう）：クラウドの AI が あれば クラウド
    browser, page, calls, logs = start(p, cloud=True, mobile=True, cfg={'on':True,'port':1,'token':'','url':'','dev':None})
    page.evaluate("openAiBot()"); page.wait_for_timeout(1500)
    say(page, '長めの おしゃべりを しよう。きょうの ごはんは なにが いいかな', 1800)
    check("19 スマホ・クラウドあり：クラウドの AI で こたえる（これまでどおり）", len(calls['gasChat']) >= 1 and 'クラウドの答え' in page.inner_text('#aibLog'), (len(calls['gasChat']), page.inner_text('#aibLog')[-60:]))
    browser.close()
    # 3) スマホ（じどう）：クラウドが 使えない → 端末内エンジン
    browser, page, calls, logs = start(p, cloud=False, mobile=True, cfg={'on':True,'port':1,'token':'','url':'','dev':None})
    page.evaluate("openAiBot()"); page.wait_for_timeout(1500)
    say(page, '3+4×5は？', 1800); t=page.inner_text('#aibLog')
    check("20 スマホ・クラウドなし：端末内エンジンが こたえる", '23' in t and len(calls['gasChat']) == 0, t[-60:])
    browser.close()
    # 4) 管理者は AIともぴー
    browser, page, calls, logs = start(p, cloud=True, mobile=False, admin=True, cfg={'on':True,'port':1,'token':'','url':'','dev':True})
    page.evaluate("openAiBot()"); page.wait_for_timeout(800)
    check("21 管理者だけ 「AIともぴー」", 'AIともぴー' in page.inner_text('#profileSheet'), page.inner_text('#profileSheet')[:60])
    say(page, '1+1は？'); check("22 管理者には 処理の ようすが 出る", 'ローカルエンジン（この端末）' in page.inner_text('#aibLog'), page.inner_text('#aibLog')[-80:])
    browser.close()
if srv: srv.terminate()
print("\n%d / %d" % (sum(res), len(res))); sys.exit(0 if all(res) else 1)
