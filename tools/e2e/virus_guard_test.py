# 管理者・家族の区分は、ウイルス画面（virus.html）へ ぜったいに 行かない／ふつうの人は これまでどおり 見える
import sys, json
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from h import *
srv = ensure_server()
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)) if note else ""))

def fx(admin, flags, pending=True):
    return ("window.__fx.rpc.my_access = function(){ return {points: 120, admin:%s, ng_pending:%s, ng_strikes:1, streak:1}; };\n"
            "window.__fx.rpc.my_ui_flags = function(){ return %s; };\n" % (json.dumps(admin), json.dumps(pending), json.dumps(flags)))

def run(p, name, extra, url, expect_virus, pre=""):
    browser, ctx, page, logs = new_page(p, width=420, height=800, extra_fx=extra)
    if pre: ctx.add_init_script(pre)
    page.goto(BASE + url, wait_until="commit")
    page.wait_for_timeout(1500)
    here = page.url
    vis = page.evaluate("getComputedStyle(document.documentElement).visibility")
    on_virus = "virus.html" in here
    check(name + "（いまの画面: " + here.split("/")[-1] + "）", on_virus == expect_virus and (vis != "hidden" if expect_virus else True), vis)
    browser.close()

with sync_playwright() as p:
    FAM = {"is_admin": False, "restricted": True, "quick": "q1", "show_users": False, "show_posts": False}
    ADM = {"is_admin": True, "restricted": False, "quick": None, "show_users": True, "show_posts": True}
    FRI = {"is_admin": False, "restricted": False, "quick": "q3", "show_users": True, "show_posts": True}
    WRK = {"is_admin": False, "restricted": False, "quick": "q2", "show_users": True, "show_posts": True}
    # 家族：削除待ちでも、警告でも、ぜったいに ウイルス画面を出さない
    run(p, "家族：削除待ち（virus.html を直接）", fx(False, FAM, True), "/virus.html", False)
    run(p, "家族：警告の演出（?warn=1）", fx(False, FAM, False), "/virus.html?warn=1&n=3", False)
    run(p, "家族：?other=1", fx(False, FAM, False), "/virus.html?other=1", False)
    # 管理者：プレビューも出さない
    run(p, "管理者：プレビュー（?preview=1）", fx(True, ADM, False), "/virus.html?preview=1", False)
    run(p, "管理者：削除待ちの状態でも", fx(True, ADM, True), "/virus.html", False)
    # 通信が取れなくても、この端末に前回の区分が残っていれば すぐもどす
    cache = "try{localStorage.setItem('are_ui_flags_u-me', JSON.stringify({is_admin:false,restricted:true,quick:'q1'}));localStorage.setItem('sb-x-auth-token', JSON.stringify({user:{id:'u-me'}}))}catch(e){}"
    run(p, "家族：my_ui_flags が取れなくても（前回の区分）", "window.__fx.rpc.my_access=function(){return {admin:false,ng_pending:true}};window.__fx.rpc.my_ui_flags=function(){throw new Error('x')};", "/virus.html", False, cache)
    # ふつうの人（友達・社員）は、これまでどおり 見える
    run(p, "友達：削除待ちは 見える", fx(False, FRI, True), "/virus.html", True)
    run(p, "社員：警告の演出は 見える", fx(False, WRK, False), "/virus.html?warn=1&n=2", True)
    # チャット画面側：ngGoVirus が 家族・管理者では 動かない
    for nm, flags, adm in (("家族", FAM, False), ("管理者", ADM, True), ("友達", FRI, False)):
        browser, ctx, page, logs = new_page(p, width=420, height=800, extra_fx=fx(adm, flags, False) + "window.__fx.rpc.is_current_user_admin = function(){ return %s; };" % json.dumps(adm))
        page.goto(BASE + "/chat.html", wait_until="commit"); page.wait_for_timeout(2500)
        r = page.evaluate("(()=>{ try{ var never = virusNeverFor(); var moved = false; var orig = location.replace; return {never: never, flags: JSON.stringify(segSt.flags && {q: segSt.flags.quick, a: segSt.flags.is_admin, r: segSt.flags.restricted})}; }catch(e){ return {err: String(e)} } })()")
        want = nm in ("家族", "管理者")
        check("チャット側 %s：virusNeverFor=%s" % (nm, want), r.get("never") == want, r)
        browser.close()
    # ngGoVirus は 家族では 移動せず false
    browser, ctx, page, logs = new_page(p, width=420, height=800, extra_fx=fx(False, FAM, False))
    page.goto(BASE + "/chat.html", wait_until="commit"); page.wait_for_timeout(2500)
    ok = page.evaluate("ngGoVirus('./virus.html?warn=1&n=1') === false && !/virus/.test(location.href)")
    page.wait_for_timeout(800)
    check("家族：ngGoVirus は 何もしない", ok and "virus" not in page.url, page.url)
    ok = page.evaluate("(otherGoVirus(), !/virus/.test(location.href))")
    page.wait_for_timeout(800)
    check("家族：otherGoVirus も 何もしない", ok and "virus" not in page.url, page.url)
    browser.close()

bad = res.count(False)
print("\n結果: %d / %d" % (len(res) - bad, len(res)))
if srv: srv.terminate()
sys.exit(1 if bad else 0)
