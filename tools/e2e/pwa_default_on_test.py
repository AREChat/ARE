import sys, json
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from h import *
srv = ensure_server()
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)) if note else ""))
# 通知の許可・サービスワーカーの showNotification を 擬似にする
STUB = """
(function(){
  var perm = 'default';
  try{ Object.defineProperty(Notification, 'permission', {get:function(){return perm;}, configurable:true}); Notification.requestPermission = function(){ perm='granted'; return Promise.resolve('granted'); }; }catch(e){}
  window.__notes = [];
  try{ Object.defineProperty(navigator.serviceWorker, 'ready', {configurable:true, get:function(){ return Promise.resolve({showNotification:function(t,o){ window.__notes.push([t,o]); return Promise.resolve(); }, periodicSync:{register:function(){ window.__psync=(window.__psync||0)+1; return Promise.resolve(); }}}); }}); }catch(e){}
})();
"""
ADS = "https://script.google.com/macros/s/AKfycbzkKv7KJVTXZKR_sp70KLbu5j1AaSKiRpNwG8xRIMs2CQl5lVgrLuCmPgInHr7OrWdH3A/exec"
def gas(route):
    u = route.request.url
    CORS = {"access-control-allow-origin": "*"}
    today = __import__("datetime").date.today().isoformat()
    if "kind=weather" in u:
        body = {"ok": True, "payload": {"name": "東京都", "current": {"weather_code": 63, "temperature_2m": 10}, "daily": {"time": [today], "precipitation_probability_max": [85], "weather_code": [63], "temperature_2m_max": [12], "temperature_2m_min": [5]}}}
    elif "kind=transit" in u:
        body = {"ok": True, "payload": {"lines": [{"name": "浅草線", "text": "人身事故のため運転を見合わせています。"}, {"name": "三田線", "text": "平常どおり運転しています。"}]}}
    else:
        body = {"ok": False}
    route.fulfill(status=200, headers=CORS, content_type="application/json", body=json.dumps(body))
def put_share(page, meta, files):
    page.evaluate("""async ([meta, files])=>{
      const c = await caches.open('are-share');
      for(const f of files){ await c.put(new URL(f.key, document.baseURI).href, new Response(new Blob([f.body],{type:f.type}), {headers:{'Content-Type':f.type,'X-Name':encodeURIComponent(f.name)}})); }
      await c.put(new URL('meta', document.baseURI).href, new Response(JSON.stringify(meta), {headers:{'Content-Type':'application/json'}}));
    }""", [meta, files])

def mkstub(initial):
    return STUB.replace("var perm = 'default';", "var perm = '%s';" % initial)
with sync_playwright() as p:
    # --- A はじめて（何も えらんでいない）：両方オン／許可を 1回だけ たずねる／オンのまま お知らせが とどく
    browser, ctx, page, logs = new_page(p, width=420, height=800, extra_fx=mkstub("default"))
    ctx.clock.set_fixed_time(__import__("datetime").datetime.now().strftime("%Y-%m-%d") + "T10:00:00+09:00")   # 朝7時より前に流しても 天気の通知が出る時刻で試す

    ctx.route("**/script.google.com/**", gas)
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(1500)
    page.evaluate("()=>openPwaTools()"); page.wait_for_timeout(1500)
    st = page.evaluate("()=>({w:document.querySelector('[data-t=\"pw:weather\"]').checked, t:document.querySelector('[data-t=\"pw:transit\"]').checked})")
    check("A1 はじめから 天気・電車とも オン", st["w"] and st["t"], st)
    check("A2 パネルを ひらいたときに 許可を たずねた（1回）", page.evaluate("()=>Notification.permission")=="granted")
    cfg = page.evaluate("()=>JSON.parse(localStorage.getItem('are_info_notify'))")
    check("A3 たずねた印（asked）が 残る／まだ えらんでいないので wSet・tSet は なし", cfg and cfg.get("asked") is True and not cfg.get("wSet") and not cfg.get("tSet"), cfg)
    page.wait_for_timeout(1500)
    notes = page.evaluate("()=>window.__notes")
    check("A4 なにも 押さなくても 雨・電車の お知らせが とどく", any("雨" in n[0] for n in notes) and any("電車" in n[0] for n in notes), notes)
    saved = page.evaluate("()=>caches.open('are-prefs').then(c=>c.match(new URL('are-info.json', document.baseURI).href)).then(r=>r&&r.json())")
    check("A5 閉じているとき用の控えにも オンで 書かれる", saved and saved.get("weather") is True and saved.get("transit") is True, saved)
    check("A6 許可ずみの表示", "許可されています" in page.evaluate("()=>document.getElementById('pwNote').innerText"))
    # 自分でオフ → 開きなおしても オフのまま
    page.evaluate("()=>{const n=document.querySelector('[data-t=\"pw:transit\"]'); n.checked=false; n.dispatchEvent(new Event('change',{bubbles:true}));}"); page.wait_for_timeout(600)
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(1500)
    page.evaluate("()=>openPwaTools()"); page.wait_for_timeout(600)
    st = page.evaluate("()=>({w:document.querySelector('[data-t=\"pw:weather\"]').checked, t:document.querySelector('[data-t=\"pw:transit\"]').checked})")
    check("A7 自分でオフにした電車は オフのまま（天気はオンのまま）", st["w"] and not st["t"], st)
    browser.close()
    # --- B 許可を おことわり中（denied）：オンの表示のまま／案内を出す／たずね直さない
    browser, ctx, page, logs = new_page(p, width=420, height=800, extra_fx=mkstub("denied"))
    ctx.clock.set_fixed_time(__import__("datetime").datetime.now().strftime("%Y-%m-%d") + "T10:00:00+09:00")   # 朝7時より前に流しても 天気の通知が出る時刻で試す

    ctx.route("**/script.google.com/**", gas)
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(1500)
    page.evaluate("()=>openPwaTools()"); page.wait_for_timeout(800)
    st = page.evaluate("()=>({w:document.querySelector('[data-t=\"pw:weather\"]').checked, t:document.querySelector('[data-t=\"pw:transit\"]').checked, note:document.getElementById('pwNote').innerText})")
    check("B1 禁止中でも 設定は オン／ブラウザの せっていを 案内", st["w"] and st["t"] and "禁止" in st["note"], st)
    check("B2 禁止中は お知らせが 出ない（エラーも なし）", page.evaluate("()=>window.__notes.length")==0)
    browser.close()
    # --- C 許可が まだ（default）で すでに 1回 たずねたあと：ボタンで 許可できる
    browser, ctx, page, logs = new_page(p, width=420, height=800, extra_fx=mkstub("default") + "try{localStorage.setItem('are_info_notify', JSON.stringify({asked:true,hour:7,pref:'13',last:{}}))}catch(e){}")
    ctx.clock.set_fixed_time(__import__("datetime").datetime.now().strftime("%Y-%m-%d") + "T10:00:00+09:00")   # 朝7時より前に流しても 天気の通知が出る時刻で試す

    ctx.route("**/script.google.com/**", gas)
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(1500)
    page.evaluate("()=>openPwaTools()"); page.wait_for_timeout(600)
    check("C1 たずね済みで 未許可 → 「通知を 許可する」ボタンが 出る／勝手には たずねない", page.evaluate("()=>!!document.querySelector('[data-t=\"pw:allow\"]') && Notification.permission==='default'"))
    page.evaluate("()=>document.querySelector('[data-t=\"pw:allow\"]').click()"); page.wait_for_timeout(1500)
    check("C2 ボタンで 許可 → 表示が かわり、お知らせが とどく", page.evaluate("()=>Notification.permission")=="granted" and "許可されています" in page.evaluate("()=>document.getElementById('pwNote').innerText") and len(page.evaluate("()=>window.__notes"))>=1)
    browser.close()
print("結果：%d/%d" % (sum(res), len(res)))
sys.exit(0 if all(res) else 1)
