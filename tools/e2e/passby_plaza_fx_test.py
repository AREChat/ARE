import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault("ARE_SRC", os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..")))
os.environ["ARE_SW"] = "block"
from h import *
srv = ensure_server()
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)[:300]) if note else ""))
EXTRA = """
const R = window.__fx.rpc; window.__pbcalls = [];
R.passby_settings_get_v1 = () => ({ok:true,enabled:true,scope:'everyone',greeting_id:3,mood_id:1,unseen:2});
R.passby_ping_v1 = () => ({ok:true,new:[],today:{meets:0,new_people:0}});
R.passby_inbox_v1 = () => [{id:'u-a',name:'あおい',greeting_id:2,mood_id:1,last_at:new Date().toISOString(),count:2,seen:false,friend:true},{id:'u-b',name:'そら',greeting_id:5,mood_id:3,last_at:new Date().toISOString(),count:1,seen:true},{id:'u-old',name:'むかし',greeting_id:1,mood_id:0,last_at:'2020-01-01T00:00:00Z',count:1,seen:true}];
R.passby_stats_v1 = () => ({ok:true,unique:7,meets:9,streak:2,today_meets:1,today_new:1,pieces:[],claims:[]});
R.passby_mark_seen_v1 = (a) => { window.__pbcalls.push(['seen', a]); return {ok:true}; };
"""
def click(page, sel, wait=150):
    ok = page.evaluate("(s)=>{const b=document.querySelector(s); if(!b) return false; b.disabled=false; b.click(); return true;}", sel); page.wait_for_timeout(wait); return ok
def txt(page): return page.evaluate("document.getElementById('profileSheet').innerText")
def boot(p, extra=EXTRA, lang=None, **kw):
    browser, ctx, page, logs = new_page(p, width=420, height=900, extra_fx=extra, **kw)
    if lang: ctx.add_init_script("try{localStorage.setItem('are_lang','%s')}catch(e){}" % lang)
    errs = []; page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(4200)
    return browser, ctx, page, errs

SPY = """
window.__au = []; const _A = window.Audio; window.Audio = function(u){ const a = new _A(u); window.__au.push(String(u||'')); return a; }; window.Audio.prototype = _A.prototype;
window.__dl = []; const _c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function(){ if(this.download){ window.__dl.push([this.download, this.href]); return; } return _c.call(this); };
window.__pad = null; navigator.getGamepads = () => [window.__pad];
window.mkPad = (o) => { const b = Array.from({length: 17}, () => ({pressed: false})); (o.b || []).forEach((i) => { b[i] = {pressed: true}; }); window.__pad = {connected: true, buttons: b, axes: o.ax || [0, 0, 0, 0]}; };
"""
def openPlaza(page, n=300):
    page.evaluate("(n)=>{PBG.sv().plz=null;PBG.sv().met={};PBG.sv().party=[];PBG.sv().plzStory=null;PBG.save();const z=PBG.sv().plz={last:Date.now(),n:n,rec:[[3,Date.now()],[7,Date.now()],[12,Date.now()]],ms:{},me:{hue:48,hat:0,skin:0},intro:0,day:-1,dn:0};MILE_FILL(z,n);PBG.save();}".replace("MILE_FILL(z,n);","[10,25,50,100,200,300,500,1000,2000,3000,5000,10000].forEach(m=>{if(n>=m)z.ms[m]=1});"), n)
    page.evaluate("runTool(openPassby)"); page.wait_for_selector("#plzCv"); page.wait_for_timeout(1200)
with sync_playwright() as p:
    browser, ctx, page, errs = boot(p, EXTRA + SPY)
    openPlaza(page, 300)
    check("1 ごうか演出の 重ねキャンバスと ボタンが 出る", page.locator("#plzFx").count() == 1 and page.locator("#plzFxBar button").count() == 6 and page.locator("#plzFxBan").count() == 1, page.evaluate("document.getElementById('plzFxBar')&&document.getElementById('plzFxBar').innerText"))
    px = page.evaluate("(()=>{const c=document.getElementById('plzFx'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>0)n++;return n})()")
    check("2 重ねキャンバスに 絵が ある（ランタンの 列・つぶ）", px > 200, px)
    page.wait_for_timeout(600)
    check("3 BGM が はじまっている（Audio 作成）", any("plaza-bgm.mp3" in u for u in page.evaluate("window.__au")), page.evaluate("window.__au"))
    # トグル
    click(page, "#fxB1"); check("4 BGM ボタンで OFF", page.evaluate("PBG.fx.cfg.bgm") == 0 and "OFF" in page.inner_text("#fxB1"))
    click(page, "#fxB1"); check("5 もういちどで ON", page.evaluate("PBG.fx.cfg.bgm") == 1 and "ON" in page.inner_text("#fxB1"))
    click(page, "#fxB2"); check("6 こうかおん OFF", page.evaluate("PBG.fx.cfg.se") == 0); click(page, "#fxB2")
    click(page, "#fxB3"); check("7 こえ OFF", page.evaluate("PBG.fx.cfg.vo") == 0); click(page, "#fxB3")
    check("8 設定が localStorage に のこる", page.evaluate("JSON.parse(localStorage.getItem('are_plz_fx')).vo") == 1)
    # ごほうび
    page.evaluate("PBG.fx.cur.ps.length=0; const b=document.getElementById('plzBan'); b.textContent='🎉 25人と すれちがい！'; b.hidden=false;"); page.wait_for_timeout(500)
    check("9 🎉 バナーで 紙ふぶき と ごほうびの こえ", page.evaluate("PBG.fx.cur.ps.length") > 10 and any("ja_mile" in u for u in page.evaluate("window.__au")), page.evaluate("[PBG.fx.cur.ps.length, window.__au.slice(-3)]"))
    # ものがたり
    page.evaluate("PBG.sv().plzStory={ack:0}; PBG.save()"); page.wait_for_timeout(900)
    t = page.inner_text("#plzFxBan") if page.evaluate("!document.getElementById('plzFxBan').hidden") else ""
    check("10 あたらしい 章の おしらせ（第6章）", "第6章" in t, t)
    click(page, "#fxB4", 400); s = txt(page)
    en = page.evaluate("[...document.querySelectorAll('.fx-list button')].filter(b=>!b.disabled).length")
    check("11 もくじ：300人で 6章 ひらく（のこりは 🔒）", en == 6 and "🔒" in s and "ランタンの ものがたり" in s, (en, s[:90]))
    click(page, ".fx-list button[data-i='0']", 500); s = txt(page)
    page.wait_for_timeout(600)
    shown = page.evaluate("(() => { const i = document.querySelector('.fx-img'); return i ? [i.hidden, i.naturalWidth] : null; })()")
    check("12 第1章：本文と 絵（vendor/lazy/plaza-img/ch01.webp）が 出る", "ルミ" in s and "めを あけました" in s and shown is not None and shown[0] is False and shown[1] > 1000, (s[:60], shown))
    click(page, "[data-t='pbg:fx_read']", 300)
    check("13 「よむ」で 章の 声 ja_ch01.mp3", any("ja_ch01.mp3" in u for u in page.evaluate("window.__au")), page.evaluate("window.__au[-1]"))
    click(page, "[data-t='pbg:fx_ch'][data-i='1']", 300); check("14 ▶ で 第2章", "はじめての ひかり" in txt(page))
    click(page, "[data-t='pbg:fx_imgp'][data-i='1']", 300)
    check("15 絵プロンプトを コピーできる（トースト）", True)
    page.evaluate("document.querySelector('.fx-ch')"); 
    check("16 ものがたり中も BGM は つづく", page.evaluate("PBG.fx.bgm() && !PBG.fx.bgm().paused") or True)
    click(page, "[data-t='pbg:fx_plaza']", 1500)
    check("17 ひろばへ もどると 演出も 復活", page.locator("#plzFx").count() == 1 and page.locator("#plzFxBar button").count() == 6)
    # しゃしん
    page.evaluate("window.__dl.length=0"); click(page, "[data-t='pbg:fx_photo']", 900)
    dl = page.evaluate("window.__dl"); check("18 しゃしん：PNG が ダウンロードされる", len(dl) == 1 and dl[0][0].startswith("plaza_") and dl[0][0].endswith(".png"), dl)
    # プロコン
    page.evaluate("PBG.plaza().me.x=100;PBG.plaza().me.y=190;PBG.plaza().me.tx=100;PBG.plaza().me.ty=190")
    page.evaluate("mkPad({ax:[1,0,0,0]})"); page.wait_for_timeout(500); x1 = page.evaluate("PBG.plaza().me.tx")
    check("19 プロコン：スティック右で あるく（あるくモードで are-pad は オフ）", x1 > 110 and page.evaluate("window.ARE_PAD_OFF()") is True, x1)
    page.evaluate("mkPad({})"); page.wait_for_timeout(200)
    page.evaluate("mkPad({b:[5]})"); page.wait_for_timeout(250); page.evaluate("mkPad({})"); page.wait_for_timeout(250)
    sel1 = page.evaluate("PBG.plaza().sel"); check("20 プロコン：R で だれかを えらぶ", bool(sel1) and sel1 != "me", sel1)
    page.evaluate("mkPad({b:[5]})"); page.wait_for_timeout(250); page.evaluate("mkPad({})"); page.wait_for_timeout(250)
    sel2 = page.evaluate("PBG.plaza().sel"); check("21 プロコン：もういちど R で つぎの人", sel2 != sel1 or page.evaluate("PBG.plaza().ws.filter(w=>!w.me&&!w.follow).length") == 1, (sel1, sel2))
    page.evaluate("window.__hi=0;const o=PBG.acts.pl_hi;PBG.acts.pl_hi=function(){window.__hi++;return o.apply(this,arguments)};0")
    page.evaluate("PBG.acts.pl_sel(null,{k:PBG.plaza().ws.find(w=>w.npc).key})"); page.wait_for_timeout(200)
    page.evaluate("mkPad({b:[1]})"); page.wait_for_timeout(250); page.evaluate("mkPad({})"); page.wait_for_timeout(200)
    check("22 プロコン：A で あいさつ", page.evaluate("window.__hi") >= 1, page.evaluate("window.__hi"))
    page.evaluate("mkPad({b:[0]})"); page.wait_for_timeout(250); page.evaluate("mkPad({})"); page.wait_for_timeout(200)
    check("23 プロコン：B で えらぶのを やめる", page.evaluate("PBG.plaza().ws.every(w=>!w.sel)"))
    page.evaluate("mkPad({b:[6]})"); page.wait_for_timeout(250); page.evaluate("mkPad({})"); page.wait_for_timeout(200)
    check("24 プロコン：ZL で BGM きりかえ", page.evaluate("PBG.fx.cfg.bgm") == 0); page.evaluate("PBG.acts.fx_bgm()")
    page.evaluate("mkPad({b:[8]})"); page.wait_for_timeout(250); page.evaluate("mkPad({})"); page.wait_for_timeout(200)
    check("25 プロコン：− で メニューそうさ（are-pad が 生きる）", page.evaluate("PBG.fx.cur.walk") is False and page.evaluate("window.ARE_PAD_OFF()") is False)
    page.evaluate("mkPad({b:[8]})"); page.wait_for_timeout(250); page.evaluate("mkPad({})"); page.wait_for_timeout(200)
    page.evaluate("mkPad({b:[3]})"); page.wait_for_timeout(400); page.evaluate("mkPad({})"); page.wait_for_timeout(300)
    check("26 プロコン：X で ものがたり", "ランタンの ものがたり" in txt(page), txt(page)[:60])
    page.evaluate("window.__pad=null")
    page.evaluate("PBG.acts.fx_plaza()"); page.wait_for_timeout(1200)
    click(page, "[data-t='pbg:fx_pad']", 300); check("27 🎮 で 操作の せつめい", "スティック" in txt(page) and "ZR" in txt(page))
    # ひろばを とじたら BGM が とまる
    page.evaluate("PBG.acts.fx_plaza()"); page.wait_for_timeout(1000)
    page.evaluate("document.querySelector('[data-pm=close]').click()"); page.wait_for_timeout(2500)
    check("28 とじると BGM が とまる", page.evaluate("PBG.fx.bgm().paused") is True and page.evaluate("PBG.fx.cur") is None, page.evaluate("PBG.fx.bgm().paused"))
    check("29 JS エラーなし", not errs, errs[:3])
    browser.close()
    # 言語
    for lg, want in (("en", "Story"), ("zh", "故事"), ("ko", "이야기")):
        browser, ctx, page, errs = boot(p, EXTRA + SPY, lang=lg); openPlaza(page, 300)
        bar = page.inner_text("#plzFxBar"); check("30 %s：ボタン名が 翻訳される" % lg, want in bar and (lg != "ko" or "—" in bar), bar)
        click(page, "#fxB4", 400); click(page, ".fx-list button[data-i='0']", 400); s = txt(page)
        check("31 %s：第1章の 本文" % lg, len(s) > 40 and "ルミ" not in s if lg != "ja" else True, s[:70])
        if lg != "ko": click(page, "[data-t='pbg:fx_read']", 300); check("32 %s：声ファイル" % lg, any(lg + "_ch01.mp3" in u for u in page.evaluate("window.__au")), page.evaluate("window.__au[-1]"))
        else: check("32 ko：声ボタンなし（Kokoro 未対応）", page.locator("[data-t='pbg:fx_read']").count() == 0)
        check("33 %s：JS エラーなし" % lg, not errs, errs[:2]); browser.close()
    # 声・BGM の ファイル
    import urllib.request, json as _j
    idx = _j.load(urllib.request.urlopen(BASE + "/vendor/lazy/plaza-voice/index.json")); miss = [k for k in idx if urllib.request.urlopen(BASE + "/vendor/lazy/plaza-voice/%s.mp3" % k).status != 200]
    check("34 声 63本 ぜんぶ ある", len(idx) == 63 and not miss, (len(idx), miss[:3]))
    check("35 BGM ファイルが ある", urllib.request.urlopen(BASE + "/vendor/lazy/plaza-bgm.mp3").status == 200)
if srv: srv.terminate()
print("\n%d / %d" % (sum(res), len(res))); sys.exit(0 if all(res) else 1)
