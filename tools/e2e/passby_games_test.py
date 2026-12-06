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
const R = window.__fx.rpc;
R.passby_settings_get_v1 = () => ({ok:true,enabled:true,scope:'everyone',greeting_id:0,mood_id:0,unseen:0});
R.passby_ping_v1 = () => ({ok:true,new:[],today:{meets:0,new_people:0}});
R.passby_inbox_v1 = () => [];
R.passby_stats_v1 = () => ({ok:true,unique:0,meets:0,streak:0,today_meets:0,today_new:0,pieces:[],claims:[]});
"""
with sync_playwright() as p:
    browser, ctx, page, logs = new_page(p, width=420, height=900, extra_fx=EXTRA)
    errs = []; page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(4500)
    page.evaluate("runTool(openPassby)"); page.wait_for_timeout(800)
    check("1 すれ違いタウンにミニゲーム/NPCボタンが出る", page.locator("[data-t='pbg:menu']").count() == 1 and page.locator("[data-t='pbg:npc']").count() == 1)
    page.click("[data-t='pbg:menu']"); page.wait_for_timeout(300)
    check("2 ミニゲームが20本並ぶ", page.locator(".pbg-card").count() == 20, page.locator(".pbg-card").count())
    names = page.eval_on_selector_all(".pbg-card b", "e=>e.map(x=>x.textContent)")
    check("3 ゲーム名が全部 ARE で始まる", all("ARE" in n for n in names), names)
    check("4 虫の文字なし", not any(ch in "".join(names) for ch in "🐛🐜🐝🐞🦋🐌🦗🕷"))
    bad = []
    for gi in range(20):
        page.evaluate("PBG.openMenu()"); page.wait_for_timeout(60)
        if page.evaluate("!!PBG.games[%d].open" % gi): continue
        for st in (1, 5, 10):
            page.evaluate("(gi)=>{const b=document.querySelector('.pbg-card[data-i=\"'+gi+'\"]'); if(b) b.click();}", gi)
            page.wait_for_timeout(80)
            page.evaluate("(a)=>{const b=document.querySelector('[data-t=\"pbg:play\"][data-s=\"'+a+'\"]'); if(b){b.disabled=false;b.click();}}", st)
            page.wait_for_timeout(350)
            t = page.evaluate("(document.getElementById('pbgHost')||{}).textContent||''")
            if t.startswith("error:") or page.locator("#pbgHost").count() == 0: bad.append((gi, st, t[:80]))
            page.evaluate("(()=>{const b=document.querySelector('[data-t=\"pbg:game\"]'); if(b) b.click();})()")
            page.wait_for_timeout(80)
            page.evaluate("(()=>{const b=document.querySelector('[data-t=\"pbg:menu\"]'); if(b) b.click();})()")
            page.wait_for_timeout(80)
    check("5 20本×ステージ1/5/10が エラーなく始まる", not bad and not errs, (bad, errs))
    # 具体的な遊び: 配達ステージ1
    def open_game(gid, st):
        for _ in range(3):
            if page.locator(".pbg-card").count() == 20: break
            page.evaluate("(()=>{const b=document.querySelector('[data-t=\"pbg:menu\"]')||document.querySelector('[data-t=\"pbg:game\"]'); if(b) b.click();})()"); page.wait_for_timeout(150)
        idx = page.evaluate("PBG.games.findIndex(g=>g.id==='%s')" % gid)
        page.evaluate("(gi)=>document.querySelector('.pbg-card[data-i=\"'+gi+'\"]').click()", idx); page.wait_for_timeout(150)
        page.evaluate("(a)=>{const b=document.querySelector('[data-t=\"pbg:play\"][data-s=\"'+a+'\"]'); b.disabled=false;b.click();}", st); page.wait_for_timeout(400)
    open_game("deliver", 1)
    page.keyboard.press("ArrowRight"); page.wait_for_timeout(100)
    check("6 配達1: 右へ1回で クリア画面", "ステージ クリア" in page.inner_text("#profileSheet"), page.inner_text("#profileSheet")[:80])
    check("7 クリアが保存される", page.evaluate("PBG.sv().clear.deliver") == 1)
    check("8 新しい6本（合戦・伝説・パズル・迷宮・牧場・配合バトル）は ステージ制ではなく 専用の画面（open）", page.evaluate("PBG.games.filter(g=>g.open).length") == 6)
    open_game("farm", 1)
    page.locator("#pbgHost button").first.click(); page.wait_for_timeout(300)
    check("9 農園: たねまきで 🌱", "🌱" in page.locator("#pbgHost button").first.inner_text())
    open_game("cooking", 1)
    check("10 クッキング: チケットが出る", len(page.inner_text(".pbg-msg").strip()) >= 3)
    open_game("reversi", 1)
    n0 = page.evaluate("[...document.querySelectorAll('#pbgHost button')].filter(b=>b.textContent==='·').length")
    page.evaluate("[...document.querySelectorAll('#pbgHost button')].find(b=>b.textContent==='·').click()"); page.wait_for_timeout(1500)
    check("11 リバーシ: 置ける場所が4つ出て、置くとCOMが返す", n0 == 4 and "あなたの ばん" in page.inner_text("#pbgH1"), (n0, page.inner_text("#pbgH1")))
    open_game("mole", 1); seen = False
    for _ in range(30):
        page.wait_for_timeout(100)
        if page.evaluate("[...document.querySelectorAll('#pbgHost button')].some(b=>b.textContent==='🐹')"):
            page.evaluate("[...document.querySelectorAll('#pbgHost button')].find(b=>b.textContent==='🐹').click()"); seen = True; page.wait_for_timeout(120); break
    check("12 もぐら: 🐹が出て、たたける", seen and "1/" in page.inner_text("#pbgH2"), page.inner_text("#pbgH2"))
    page.evaluate("runTool(()=>PBG&&0)") if False else None
    check("13 NPC: 1万人・1日100人", page.evaluate("PBG.NPC_N") == 10000 and page.evaluate("PBG.availN()") >= 100, page.evaluate("[PBG.NPC_N,PBG.availN()]"))
    check("14 ページエラーなし", not errs, errs)
    browser.close()
print(sum(res), "/", len(res)); sys.exit(0 if all(res) else 1)
