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
with sync_playwright() as p:
    browser, ctx, page, logs = new_page(p, width=420, height=800, extra_fx=STUB)
    ctx.clock.set_fixed_time(__import__("datetime").datetime.now().strftime("%Y-%m-%d") + "T10:00:00+09:00")   # 朝7時より前に流しても 天気の通知が出る時刻で試す

    ctx.route("**/script.google.com/**", gas)
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(1500)
    # --- 1 一覧に出る・シートが開く
    check("1 「その他」の一覧に「アプリの便利機能」が ある", page.evaluate("()=>TOOL_LIST.some(t=>t[0]==='pwa')") and page.evaluate("()=>MO_CATS.find(c=>c[0]==='chat')[2].indexOf('pwa')>=0"))
    page.evaluate("()=>openPwaTools()"); page.wait_for_timeout(300)
    check("2 シートが開く（天気・電車・ミニ画面・新しい版）", page.evaluate("()=>{const s=document.querySelector('#profileSheet')||document.body;return ['天気のお知らせ','電車のお知らせ','ミニ画面','新しい版'].every(w=>s.innerText.indexOf(w)>=0)}"))
    # --- 2 天気オン
    page.evaluate("()=>{const n=document.querySelector('[data-t=\"pw:weather\"]'); n.checked=true; n.dispatchEvent(new Event('change',{bubbles:true}));}"); page.wait_for_timeout(1200)
    cfg = page.evaluate("()=>JSON.parse(localStorage.getItem('are_info_notify'))")
    check("3 天気オン→設定が保存され、通知の許可がおりる", cfg and cfg.get("weather") is True and page.evaluate("()=>Notification.permission")=="granted", cfg)
    saved = page.evaluate("()=>caches.open('are-prefs').then(c=>c.match(new URL('are-info.json', document.baseURI).href)).then(r=>r&&r.json())")
    check("4 閉じているときのために、設定を控え（are-prefs）にも書く", saved and saved.get("weather") is True and saved.get("ads","").startswith("https://script.google.com/"), saved)
    check("5 定期の同期（periodicSync）に登録", page.evaluate("()=>window.__psync||0")>=1)
    notes = page.evaluate("()=>window.__notes")
    check("6 雨の日の通知が 出る（降水確率 85%）", any("雨" in n[0] and "85%" in n[1]["body"] for n in notes), notes)
    n0 = len(notes); page.evaluate("()=>AREPwaChat.infoRun()"); page.wait_for_timeout(500)
    check("7 同じ日に 2回目は 出さない", len(page.evaluate("()=>window.__notes")) == n0)
    # --- 3 電車オン
    page.evaluate("()=>{const n=document.querySelector('[data-t=\"pw:transit\"]'); n.checked=true; n.dispatchEvent(new Event('change',{bubbles:true}));}"); page.wait_for_timeout(1200)
    notes = page.evaluate("()=>window.__notes")
    check("8 電車の遅れの通知（遅れている路線だけ）", any("電車" in n[0] and "浅草線" in n[1]["body"] and "三田線" not in n[1]["body"] for n in notes), notes)
    n0 = len(notes); page.evaluate("()=>AREPwaChat.infoRun()"); page.wait_for_timeout(500)
    check("9 同じ内容は くり返さない", len(page.evaluate("()=>window.__notes")) == n0)
    page.evaluate("()=>{const n=document.querySelector('[data-t=\"pw:transit\"]'); n.checked=false; n.dispatchEvent(new Event('change',{bubbles:true}));}"); page.wait_for_timeout(500)
    check("10 オフにすると 設定も オフ", page.evaluate("()=>JSON.parse(localStorage.getItem('are_info_notify')).transit")==False)
    # --- 4 共有（テキスト＋ファイル）
    now = page.evaluate("()=>Date.now()")
    put_share(page, {"t": now, "title": "おもしろい記事", "text": "読んでみて", "url": "https://example.com/a", "files": [{"key": "file-0", "name": "写真.png", "type": "image/png", "size": 8}]},
              [{"key": "file-0", "name": "写真.png", "type": "image/png", "body": "12345678"}])
    page.goto(BASE + "/chat.html?share=1"); page.wait_for_selector("#roomList"); page.wait_for_timeout(2500)
    sheet = page.evaluate("()=>document.querySelector('#profileSheet')?document.querySelector('#profileSheet').innerText:''")
    check("11 共有の画面が 出る（文章・リンク・ファイル名）", "共有を うけとりました" in sheet and "おもしろい記事" in sheet and "https://example.com/a" in sheet and "写真.png" in sheet, sheet[:120])
    check("12 ?share=1 は アドレスから 消える", "share=" not in page.url, page.url)
    check("13 チャットの相手の一覧が 出る（先に えらばなくても よい）", page.evaluate("()=>document.querySelectorAll('[data-t=\"ps:chat\"]').length")>=1)
    page.click('[data-t="ps:post"]'); page.wait_for_timeout(900)
    check("14 投稿の下書きに 文章が入り、投稿タブが開く", page.evaluate("()=>el.sidebar.dataset.tab")=="posts" and "おもしろい記事" in page.evaluate("()=>el.postBody.value") and "example.com/a" in page.evaluate("()=>el.postBody.value"))
    check("15 写真が 投稿の添付に 入る", page.evaluate("()=>feat.postFiles.length")==1 and page.evaluate("()=>feat.postFiles[0].name||feat.postFiles[0].file&&feat.postFiles[0].file.name")=="写真.png", page.evaluate("()=>JSON.stringify(feat.postFiles.map(f=>f.name||(f.file&&f.file.name)))"))
    check("16 つかったあとは 預かりを 消す", not page.evaluate("()=>caches.has('are-share')"))
    # --- 5 共有（文章だけ→チャット）
    put_share(page, {"t": page.evaluate("()=>Date.now()"), "title": "", "text": "あとで見るね", "url": "", "files": []}, [])
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(2500)
    check("17 ?share が なくても、預かりが あれば 画面が 出る", "共有を うけとりました" in page.evaluate("()=>document.querySelector('#profileSheet').innerText"))
    page.click('[data-t="ps:chat"]'); page.wait_for_timeout(1500)
    check("18 文章は 入力欄に 入るだけ（すぐには 送らない）・その相手の部屋が ひらく", page.evaluate("()=>el.messageInput.value")=="あとで見るね" and page.evaluate("()=>!!state.currentRoom"))
    check("18b つかったあとは 預かりを 消す", not page.evaluate("()=>caches.has('are-share')"))
    # --- 6 古い預かり・すてる
    put_share(page, {"t": 1000, "title": "古い", "text": "x", "url": "", "files": []}, [])
    check("19 15分を すぎた預かりは 使わない", page.evaluate("()=>AREPwaChat.shareMeta()") is None)
    # --- 7 ?tab=posts
    page.goto(BASE + "/chat.html?tab=posts"); page.wait_for_selector("#roomList"); page.wait_for_timeout(2200)
    check("20 ショートカット「投稿する」（?tab=posts）で 投稿タブが 開く", page.evaluate("()=>el.sidebar.dataset.tab")=="posts")
    check("21 ページの エラーが 出ない", not [l for l in logs if l[0] == "pageerror"], [l for l in logs if l[0]=="pageerror"][:2])
    browser.close()
fails = [i for i, r in enumerate(res) if not r]
print("\n%d/%d OK" % (sum(res), len(res)))
sys.exit(1 if fails else 0)
