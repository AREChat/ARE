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
def click(page, sel, wait=150):
    ok = page.evaluate("(s)=>{const b=document.querySelector(s); if(!b) return false; b.disabled=false; b.click(); return true;}", sel); page.wait_for_timeout(wait); return ok
def txt(page): return page.evaluate("document.getElementById('profileSheet').innerText")
with sync_playwright() as p:
    browser, ctx, page, logs = new_page(p, width=420, height=900, extra_fx=EXTRA)
    errs = []; page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(4500)
    page.evaluate("runTool(openPassby)"); page.wait_for_timeout(800)
    page.click("[data-t='pbg:menu']"); page.wait_for_timeout(300)
    ids = page.evaluate("PBG.games.map(g=>g.id)")
    check("1 20本・ひな形が残っていない", len(ids) == 20 and not page.evaluate("PBG.games.some(g=>g.ph)"), ids)
    check("2 合戦/伝説/パズル/迷宮/牧場/配合バトルが 入っている", all(x in ids for x in ["legend","piece","sengoku","meikyu","ranch","mbattle"]) and "memory" not in ids and "slide" not in ids)
    # モンスター・とくぎ
    r = page.evaluate("(()=>{const M=PBG.M,n=new Set(),s=new Set();for(let i=0;i<1000;i++){n.add(M.mon(i).name);s.add(M.skillName(i));}return [n.size,s.size,M.breed({id:5,lv:1,plus:0,sk:[]},{id:260,lv:1,plus:0,sk:[]}).id===M.breed({id:260,lv:1,plus:0,sk:[]},{id:5,lv:1,plus:0,sk:[]}).id]})()")
    check("3 モンスター1000・とくぎ1000が全部ちがう名前で、はいごうは順番に関係なく同じ", r == [1000, 1000, True], r)
    # 合戦
    page.evaluate("PBG.sv().met={};PBG.sv().war=null;PBG.save()")
    click(page, ".pbg-card[data-i='%d']" % ids.index("sengoku"), 250)
    t = txt(page); check("4 合戦：さいしょ 1000人", "1000" in t, t[:200])
    click(page, "[data-t='pbg:k_prep']", 250); t = txt(page)
    check("5 合戦：ステージ1 は てき300人", "300" in t and "しゅつじん" in t, t[:300])
    click(page, "[data-t='pbg:k_go']", 400)
    page.wait_for_timeout(3200); t = txt(page)
    check("6 合戦：けっか（しょうり/まけ）が でる", ("しょうり" in t or "まけた" in t) and "のこり" in t, t[-200:])
    w = page.evaluate("PBG.sv().war"); check("7 合戦：へいし・クリアが ほぞんされる", w and w["sol"] and (w["cl"] >= 0), w)
    # あいさつ→へいし
    before = page.evaluate("(()=>{const w=PBG.sv().war;return w.sol[0]+w.sol[1]+w.sol[2]})()")
    page.evaluate("PBG.meet(5)"); after = page.evaluate("(()=>{const w=PBG.sv().war;return w.sol[0]+w.sol[1]+w.sol[2]})()")
    pop = page.evaluate("PBG.npc(5).pop"); check("8 あいさつで 人口ぶん へいしが ふえる", after - before == pop, (before, after, pop))
    click(page, "[data-t='pbg:k_castle']", 200); t = txt(page); check("9 おしろ きょうか画面", "ものみやぐら" in t and "かじば" in t)
    page.evaluate("PBG.sv().war.mat=50;PBG.save()"); click(page, "[data-t='pbg:k_up'][data-i='2']", 200)
    check("10 ものみやぐら Lv1", page.evaluate("PBG.sv().war.cs[2]") == 1)
    click(page, "[data-t='pbg:k_home']", 150); click(page, "[data-t='pbg:k_train']", 150); click(page, "[data-t='pbg:k_mv'][data-a='0'][data-b='1']", 150)
    check("11 へいしゅ いれかえ", "いれかえ" in txt(page))
    # 再あいさつで レベルアップ（翌日扱い）
    page.evaluate("PBG.sv().again[5]=-1;PBG.save()"); k = page.evaluate("PBG.meet(5)")
    check("12 2回目のあいさつ(別の日)は again・レベルが上がる", k == "again" and page.evaluate("PBG.sv().hl[5]") == 2, k)
    # 伝説
    page.evaluate('PBG.openMenu()'); page.wait_for_timeout(200); click(page, ".pbg-card[data-i='%d']" % ids.index("legend"), 250)
    t = txt(page); print("LEGEND>>", t[:300].replace("\n"," / ")); check("13 伝説：ヒーロー表示", "ヒーロー" in t and "チャーム" in t, t[:200])
    click(page, "[data-t='pbg:l_go']", 400); page.wait_for_timeout(9000); t = txt(page)
    check("14 伝説：バトルが 終わって けっか", ("EXP" in t) or ("ぜんめつ" in t), t[-200:])
    page.evaluate("PBG.sv().lg.ch={0:1,13:2,29:1};PBG.save()"); click(page, "[data-t='pbg:l_home']", 150); click(page, "[data-t='pbg:l_charm']", 200)
    check("15 伝説：チャーム画面", "チャーム" in txt(page))
    click(page, "[data-t='pbg:l_eq']", 150); check("16 チャームを そうび", len(page.evaluate("PBG.sv().lg.eq")) == 1)
    # パズル
    page.evaluate('PBG.openMenu()'); page.wait_for_timeout(200); click(page, ".pbg-card[data-i='%d']" % ids.index("piece"), 250)
    check("17 パズル：10まいの パネル", page.locator("canvas[data-pz]").count() == 10)
    page.evaluate("PBG.sv().pieces=40;PBG.save()"); click(page, "[data-t='pbg:z_open'][data-p='0']", 250)
    click(page, "[data-t='pbg:z_use'][data-all='1']", 300)
    check("18 パズル：16こ そろうと かんせい", page.evaluate("PBG.sv().pzDone[0]") == 1 and "かんせい" in txt(page), txt(page)[:120])
    # 迷宮
    page.evaluate('PBG.openMenu()'); page.wait_for_timeout(200); page.evaluate("PBG.sv().pieces=30;PBG.save()")
    click(page, ".pbg-card[data-i='%d']" % ids.index("meikyu"), 250)
    check("19 迷宮：5×5の マス", page.locator("[data-t='pbg:m_put']").count() >= 1)
    # へやを ひろげる：ゆうれいの へやが でるまで
    got = False
    for i in range(14):
        c = page.evaluate("(()=>{const b=document.querySelector(\"[data-t='pbg:m_put']\"); return b? +b.dataset.i : -1})()")
        if c < 0: break
        click(page, "[data-t='pbg:m_put'][data-i='%d']" % c, 80)
        if page.evaluate("Object.values(PBG.sv().mz.cells).some(x=>x.t==='ghost')"): got = True; break
    check("20 迷宮：ピースで へやが ふえる", page.evaluate("Object.keys(PBG.sv().mz.cells).length") >= 2)
    if got:
        gi = page.evaluate("+Object.keys(PBG.sv().mz.cells).find(k=>PBG.sv().mz.cells[k].t==='ghost')")
        # となりに うつる（さいきん おいた へやは となりとは かぎらない → いどう）
        page.evaluate("PBG.sv().mz.pos=%d" % ([i for i in [gi-1,gi+1,gi-5,gi+5] if 0<=i<25][0]))
        page.evaluate("PBG.sv().mz.cells[%d]=PBG.sv().mz.cells[%d]||{t:'empty',d:0}" % ([i for i in [gi-1,gi+1,gi-5,gi+5] if 0<=i<25][0], [i for i in [gi-1,gi+1,gi-5,gi+5] if 0<=i<25][0]))
        page.evaluate("PBG.sv().mz.wp=[9,9,9,9,9];PBG.sv().mz.hp=999;PBG.sv().mz.fl=1;PBG.save()")
        board_ok = click(page, "[data-t='pbg:m_go'][data-i='%d']" % gi, 600)
        check("21 迷宮：ゆうれいと リアルタイムバトル（ゲージ・ぶき）", page.locator("#mzCv").count() == 1 and page.locator("#mzAtk").count() == 1)
        for _ in range(40):
            if page.locator("#mzCv").count() == 0: break
            for w in range(4): page.evaluate("(w)=>{const b=document.querySelector('#mzW [data-w=\"'+w+'\"]'); if(b) b.click(); const a=document.querySelector('#mzAtk'); if(a) a.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));}", w); page.wait_for_timeout(450)
        page.wait_for_timeout(900)
        check("22 迷宮：ゆうれいを たおして ボードに もどる", page.locator("#mzCv").count() == 0 and "たおした" in txt(page), txt(page)[:150])
    else:
        check("21 迷宮：ゆうれいの へや", False, "no ghost"); check("22 skip", False)
    # 牧場・配合
    page.evaluate('PBG.openMenu()'); page.wait_for_timeout(200); click(page, ".pbg-card[data-i='%d']" % ids.index("ranch"), 300)
    t = txt(page); check("23 牧場：ずかん 1000・はいごう", "/ 1000" in t and "はいごう" in t, t[:150])
    check("24 牧場：さいしょの なかま 3体", page.evaluate("PBG.sv().mr.box.length") == 3)
    click(page, "[data-t='pbg:r_scout']", 250); check("25 スカウトで ふえる", page.evaluate("PBG.sv().mr.box.length") == 4)
    n0 = page.evaluate("PBG.sv().mr.eggs.length"); page.evaluate("PBG.meet(77)"); check("26 あいさつで たまご", page.evaluate("PBG.sv().mr.eggs.length") == n0 + 1)
    click(page, "[data-t='pbg:r_hatch']", 250); check("27 たまごを かえす", page.evaluate("PBG.sv().mr.eggs.length") == 0 and page.evaluate("PBG.sv().mr.box.length") >= 5)
    click(page, "[data-t='pbg:r_breed0']", 200); click(page, "[data-t='pbg:r_bp'][data-s='0']", 200); click(page, "[data-t='pbg:r_bp'][data-s='1']", 200)
    check("28 はいごう確認画面", "はいごう する" in txt(page), txt(page)[:100]); nb = page.evaluate("PBG.sv().mr.box.length")
    click(page, "[data-t='pbg:r_bgo']", 300); check("29 はいごう成功（2→1）", page.evaluate("PBG.sv().mr.box.length") == nb - 1 and "成功" in txt(page) or "せいこう" in txt(page), txt(page)[:100])
    click(page, "[data-t='pbg:r_home']", 200); click(page, "[data-t='pbg:r_dex'][data-f='0']", 200); check("30 ずかん", "ずかん" in txt(page))
    # 配合バトル
    page.evaluate('PBG.openMenu()'); page.wait_for_timeout(200); click(page, ".pbg-card[data-i='%d']" % ids.index("mbattle"), 300)
    check("31 配合バトル画面", "とうぎじょう" in txt(page))
    page.evaluate("PBG.sv().mr.box.forEach(x=>{x.lv=40});PBG.save()")
    click(page, "[data-t='pbg:r_fight']", 300)
    fin = False
    for _ in range(30):
        if page.locator("[data-t='pbg:r_cmd'][data-c='a']").count(): click(page, "[data-t='pbg:r_cmd'][data-c='s0']", 50) or click(page, "[data-t='pbg:r_cmd'][data-c='a']", 50)
        for _k in range(3):
            if page.locator("[data-t='pbg:r_cmd'][data-c='a']").count(): click(page, "[data-t='pbg:r_cmd'][data-c='a']", 50)
        if page.locator("[data-t='pbg:r_after']").count():
            w = page.evaluate("document.querySelector(\"[data-t='pbg:r_after']\").dataset.w"); click(page, "[data-t='pbg:r_after']", 200)
            if w != "0": fin = True; break
    check("32 配合バトル：コマンドで たたかって けっか", fin and ("しょうり" in txt(page) or "ぜんめつ" in txt(page)), txt(page)[:100])
    check("33 配合バトル：クリアが ふえる", page.evaluate("PBG.sv().mr.clr") >= 1)
    # 虫なし
    bad = page.evaluate("(()=>{const M=PBG.M;let a='';for(let i=0;i<1000;i++){a+=M.mon(i).name+M.skillName(i)}return a})()")
    check("34 虫・DQ呪文の ことばなし", not any(w in bad for w in ["スライム", "ホイミ", "メラ", "ギラ", "ベギラ", "ザキ", "ルカニ", "イオ", "ラリホ", "ドラキー", "ハチ", "チョウ", "セミ", "カブト"]))
    check("35 ページエラーなし", not errs, errs[:3])
    browser.close()
print("\nNG %d / OK %d" % (res.count(False), res.count(True))); sys.exit(1 if False in res else 0)
