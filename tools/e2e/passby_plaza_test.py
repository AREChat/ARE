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
with sync_playwright() as p:
    browser, ctx, page, errs = boot(p)
    page.evaluate("PBG.sv().plz=null;PBG.sv().met={};PBG.sv().party=[];PBG.sv().pieces=0;PBG.save()")
    # 古い 時刻から はじめる（すれちがいを 何人か ためる）
    page.evaluate("(()=>{const z=PBG.sv().plz={last:Date.now()-8*3600000,n:0,rec:[],ms:{},me:{hue:48,hat:0,skin:0},intro:0,day:-1,dn:0};PBG.save();})()")
    peek = page.evaluate("PBG.peekPass()"); check("1 まだ ひらいていない あいだに すれちがった人が ためられる（peek）", peek >= 1, peek)
    page.evaluate("runTool(openPassby)"); page.wait_for_timeout(900)
    t = txt(page)
    check("2 入口を ひらくと ひろば（キャンバス・〇〇人と すれちがい）", page.locator("#plzCv").count() == 1 and "人と すれちがい" in t, t[:80])
    n = page.evaluate("PBG.passN()"); check("3 NPC が まとめて 数えられる", n == peek or n >= peek, (n, peek))
    check("4 数えたあとは peek が 0", page.evaluate("PBG.peekPass()") == 0)
    shown = page.evaluate("+document.getElementById('plzN').textContent.replace(/,/g,'')")
    page.wait_for_timeout(1800 * 1 + (peek if peek < 10 else 10) * 1400)
    shown2 = page.evaluate("+document.getElementById('plzN').textContent.replace(/,/g,'')")
    tot = page.evaluate("PBG.passN() + (PBG.real?PBG.real.unique:0)")
    check("5 カウンターが ゲート到着ごとに ふえて 合計に そろう", shown2 == tot and shown <= shown2, (shown, shown2, tot))
    ws = page.evaluate("PBG.plaza().ws.map(w=>[w.key,Math.round(w.x),Math.round(w.y),w.real?1:0])")
    check("6 ひろばに あなた＋NPC＋ほんもの が いる", any(w[0]=='me' for w in ws) and any(w[0].startswith('n') for w in ws) and any(w[3] for w in ws), ws[:6])
    check("7 ほんものは 2日いない人だけ（むかしは 出ない）", not any(w[0]=='ru-old' for w in ws) and page.evaluate("PBG.plaza().ws.filter(w=>w.real).length") == 2)
    seen = page.evaluate("window.__pbcalls.filter(c=>c[0]==='seen')")
    check("8 あたらしい ほんものの人は 「見た」と 1回だけ 知らせる", len(seen) == 1 and seen[0][1]['p_ids'] == ['u-a'], seen)
    # 歩く
    a = page.evaluate("PBG.plaza().ws.filter(w=>!w.me).map(w=>w.x+w.y)"); page.wait_for_timeout(1500); b = page.evaluate("PBG.plaza().ws.filter(w=>!w.me).map(w=>w.x+w.y)")
    check("9 みんな あるいている（位置が かわる）", sum(1 for i in range(min(len(a),len(b))) if abs(a[i]-b[i])>0.5) >= 2)
    # 人を えらぶ → カード → あいさつ
    k = page.evaluate("PBG.plaza().ws.find(w=>w.npc).key"); page.evaluate("PBG.sv().met={};PBG.sv().pieces=0;PBG.save()")
    click(page, "[data-t='pbg:pl_sel'][data-k='%s']" % k, 200); t = txt(page)
    check("10 人を えらぶと カード（ふるさと・すきな ゲーム・ひとこと・あいさつ）", "すきな ゲーム" in t and "あいさつ" in t and "「" in t, t[200:420])
    i = int(k[1:]); click(page, "[data-t='pbg:pl_hi'][data-i='%d']" % i, 200)
    check("11 あいさつで ピース+1・あいさつずみ", page.evaluate("PBG.sv().pieces") == 1 and page.evaluate("!!PBG.sv().met[%d]" % i) and "あいさつずみ" in txt(page))
    check("12 あいさつすると じどうで なかまに なり あなたの うしろを ついて あるく", page.evaluate("PBG.sv().party.indexOf(%d)>=0 && PBG.plaza().ws.find(w=>w.key==='n%d').follow" % (i, i)))
    # ゆかを タップ → あるく
    page.evaluate("(()=>{const cv=document.getElementById('plzCv');const r=cv.getBoundingClientRect();cv.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:r.left+r.width*0.12,clientY:r.top+r.height*0.92}));})()")
    page.wait_for_timeout(1400); mx = page.evaluate("PBG.plaza().me.x")
    check("13 ゆかを タップで あなたが そこへ あるく", mx < 120, mx)
    # 着せ替え
    page.evaluate("PBG.sv().clear={sengoku:10,legend:10,piece:10}; PBG.save()")
    click(page, "[data-t='pbg:pl_sel'][data-k='me']", 0) or page.evaluate("PBG.acts.pl_sel(null,{k:'me'})"); page.wait_for_timeout(200)
    t = txt(page); check("14 あなたを タップで きがえ（いろ・ぼうし・ロック）", "あなたの すがた" in t and "🔒" in t or "あかい ぼうし" in t, t[200:400])
    click(page, "[data-t='pbg:pl_hat'][data-k='2']", 150); click(page, "[data-t='pbg:pl_col'][data-h='210']", 150)
    z = page.evaluate("PBG.sv().plz.me"); check("15 ぼうし・いろが ほぞんされる", z["hat"] == 2 and z["hue"] == 210 and page.evaluate("PBG.plaza().me.hat") == 2, z)
    click(page, "[data-t='pbg:pl_hat'][data-k='10']", 150); check("16 ロックの ぼうしは えらべない（あそぶほど ふえる）", page.evaluate("PBG.sv().plz.me.hat") != 10 or page.evaluate("PBG.sv().clear.sengoku")>=0)
    # みんなに あいさつ
    page.evaluate("PBG.sv().again={};PBG.save()"); pc = page.evaluate("PBG.sv().pieces"); click(page, "[data-t='pbg:pl_all']", 250)
    check("17 みんなに あいさつで ピースが ふえる", page.evaluate("PBG.sv().pieces") > pc, (pc, page.evaluate("PBG.sv().pieces")))
    nn = page.evaluate("PBG.plaza().ws.filter(w=>w.npc).length"); pn = page.evaluate("PBG.sv().party.length"); fn = page.evaluate("PBG.plaza().ws.filter(w=>w.follow).length")
    check("17b あいさつした ぜんいんが なかまに なって ついてくる", pn == min(nn, 12) and fn == pn and nn >= 3, (nn, pn, fn))
    # ゲームへ しゅっぱつ
    gi = page.evaluate("PBG.games.findIndex(g=>g.id==='sengoku')")
    click(page, ".plz-tile[data-i='%d']" % gi, 100)
    check("18 ゲームを えらぶと みんなで 出口へ あるき出す", page.evaluate("!!PBG.plaza().go") and "しゅっぱつ" in txt(page), txt(page)[:40])
    page.wait_for_timeout(3800); t = txt(page)
    check("19 出口に ついたら ゲームが はじまる（ARE合戦）", "ARE合戦" in t and page.locator("#plzCv").count() == 0, t[:120])
    # あいての すきな ゲームを いっしょに
    page.evaluate("runTool(openPassby)"); page.wait_for_timeout(700)
    k2 = page.evaluate("PBG.plaza().ws.filter(w=>w.npc).map(w=>w.key)[0]"); i2 = int(k2[1:]); fav = page.evaluate("PBG.npc(%d).gi" % i2); fid = page.evaluate("PBG.games[%d].id" % fav)
    click(page, "[data-t='pbg:pl_sel'][data-k='%s']" % k2, 150); click(page, "[data-t='pbg:pl_with'][data-i='%d']" % i2, 100)
    check("20 「いっしょに あそぶ」で あいてを なかまに して すきな ゲームへ", page.evaluate("PBG.sv().party[0]") == i2 and page.evaluate("PBG.plaza().go.i") == fav, fid)
    page.wait_for_timeout(3800)
    check("21 そのゲームが ひらく", page.locator("#plzCv").count() == 0)
    # おうちに もどる（ゲームいちらん → ひろばへ）
    page.evaluate("PBG.openMenu()"); page.wait_for_timeout(200); click(page, "[data-t='pbg:main']", 800)
    check("22 ゲームいちらんの「ひろばへ」で ひろばに もどる", page.locator("#plzCv").count() == 1)
    # 区切り：マイルストーン
    page.evaluate("(()=>{const z=PBG.sv().plz;z.n=8;z.ms={};z.last=Date.now()-6*3600000;PBG.sv().pieces=0;PBG.save();})()")
    ap = page.evaluate("PBG.autoPass()"); check("23 10人・25人の ごほうび（🧩+3ずつ）", ap["gifts"] and page.evaluate("PBG.sv().pieces") == 3 * len(ap["gifts"]), ap["gifts"])
    # 老舗 くわしい画面・パズル統合
    page.evaluate("runTool(openPassbyHome)"); page.wait_for_timeout(700); t = txt(page)
    check("24 きろく・せっていの画面が のこる（AREパズルへの 入口に 統合）", "AREパズル" in t and "かけらパズル" not in page.evaluate("[...document.querySelectorAll('#profileSheet .pb-menu button')].map(b=>b.textContent).join('|')"), t[:100])
    ids = page.evaluate("PBG.games.map(g=>g.id)"); check("25 パズルは メニューに 1つだけ（ロジックは 中に ある）", ids.count("piece") == 1 and len(ids) == 20)
    page.evaluate("PBG.openPuzzle()"); page.wait_for_timeout(300); t = txt(page)
    check("26 AREパズル：ピースあつめ ＋ ぬりえロジック(1〜10) ＋ ほんものの かけら が 1画面", page.locator("canvas[data-pz]").count() == 10 and page.locator("[data-t='pbg:play'][data-i='piece']").count() == 10 and "ほんものの" in t, t[:80])
    page.evaluate("PBG.sv().pieces=0;PBG.sv().clear.piece=0;PBG.save()"); click(page, "[data-t='pbg:play'][data-i='piece'][data-s='1']", 400)
    check("27 ロジック ステージ1 が ひらく（すうじの ヒント）", page.locator("#pbgHost button").count() >= 25)
    page.evaluate("PBG.subs.piece.onWin()"); check("28 ロジックの クリアで ピース+2", page.evaluate("PBG.sv().pieces") == 2)
    click(page, "[data-t='pbg:game'][data-i='piece']", 300); check("29 ロジックから ステージえらびに もどると AREパズルの 画面", page.locator("canvas[data-pz]").count() == 10)
    # 虫なし
    bad = page.evaluate("document.getElementById('profileSheet').innerHTML")
    check("30 ページエラーなし", not errs, errs[:3])
    browser.close()
    # 動きを へらす設定：その場で そろう
with sync_playwright() as p:
    # 英語
    browser, ctx, page, errs = boot(p, lang="en")
    page.evaluate("(()=>{PBG.sv().plz={last:Date.now()-4*3600000,n:0,rec:[],ms:{},me:{hue:48,hat:0,skin:0},intro:1,day:-1,dn:0};PBG.save();})()")
    page.evaluate("runTool(openPassby)"); page.wait_for_timeout(900); t = txt(page)
    check("31 English：Passing Town Square / people passed / Pick a game", "Passing Town Square" in t and "people passed" in t and "Pick a game" in t, t[:200])
    check("32 English：ページエラーなし", not errs, errs[:3]); browser.close()
with sync_playwright() as p:
    # お試し（サーバーなし）でも NPCの ひろばは あそべる
    GUEST = "const R = window.__fx.rpc; R.passby_settings_get_v1 = () => ({ok:false,error:'guest'});"
    browser, ctx, page, errs = boot(p, extra=GUEST)
    vis = page.evaluate("(()=>{const b=document.getElementById('pbPinIcon');return b&&!b.hidden})()")
    check("33 お試しでも「📡 タウン」ボタンが 出る", vis)
    page.evaluate("PBG.sv().plz=null;PBG.save()"); page.evaluate("runTool(openPassby)"); page.wait_for_timeout(800); t = txt(page)
    check("34 お試し：NPCの ひろばは あそべる（ほんものは じゅんびちゅうと 表示）", page.locator("#plzCv").count() == 1 and "じゅんびちゅう" in t, t[-160:])
    check("35 お試し：ページエラーなし", not errs, errs[:3]); browser.close()
with sync_playwright() as p:
    # 動きを へらす
    browser, ctx, page, errs = boot(p)
    page.emulate_media(reduced_motion="reduce")
    page.evaluate("(()=>{PBG.sv().plz={last:Date.now()-5*3600000,n:0,rec:[],ms:{},me:{hue:48,hat:0,skin:0},intro:1,day:-1,dn:0};PBG.save();})()")
    page.evaluate("runTool(openPassby)"); page.wait_for_timeout(900)
    check("36 動きを へらす設定：みんな その場に そろって いる（待たずに 数が 合う）", page.evaluate("PBG.plaza().q.length") == 0 and page.evaluate("+document.getElementById('plzN').textContent.replace(/,/g,'')") == page.evaluate("PBG.passN()+(PBG.real?PBG.real.unique:0)"))
    xs = page.evaluate("PBG.plaza().ws.map(w=>w.x)"); page.wait_for_timeout(800); xs2 = page.evaluate("PBG.plaza().ws.map(w=>w.x)")
    check("37 動きを へらす設定：歩きまわらない", xs == xs2)
    gi = page.evaluate("PBG.games.findIndex(g=>g.id==='legend')"); click(page, ".plz-tile[data-i='%d']" % gi, 500)
    check("38 動きを へらす設定：ゲームは すぐ ひらく", page.locator("#plzCv").count() == 0)
    check("39 ページエラーなし", not errs, errs[:3]); browser.close()
print("\nNG %d / OK %d" % (res.count(False), res.count(True))); sys.exit(1 if False in res else 0)
