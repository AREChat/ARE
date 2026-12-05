# 区分「その他」：言葉づかい・管理者をあおる・下ネタ → 1回でも ウイルス画面（virus.html?other=1）／ほかの区分は 止めない
import sys, json
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from h import *
srv = ensure_server()
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)) if note else ""))

def fx(flags, admin=False):
    return ("window.__fx.rpc.my_access = function(){ return {points: 120, admin:%s, ng_pending:false, ng_strikes:0, streak:1}; };\n"
            "window.__fx.rpc.my_ui_flags = function(){ return %s; };\n"
            "window.__fx.rpc.is_current_user_admin = function(){ return %s; };\n"
            "window.__fx.rpc.report_violation_v1 = function(a){ try{ localStorage.setItem('__rep', (localStorage.getItem('__rep')||'') + a.p_kind + ';'); localStorage.setItem('__virusOn','1'); }catch(e){} return null; };\n"
            "window.__fx.rpc.ng_report = function(a){ return {hit:true, strikes:0}; };\n" % (json.dumps(admin), json.dumps(flags), json.dumps(admin)))

OTHER = {"is_admin": False, "restricted": False, "quick": "q4", "show_users": False, "show_posts": False, "other": {"limit_admin": 5, "limit_user": 1, "admin_left": 5}, "virus": False}
FRI = {"is_admin": False, "restricted": False, "quick": "q3", "show_users": True, "show_posts": True, "other": None}
FAM = {"is_admin": False, "restricted": True, "quick": "q1", "show_users": False, "show_posts": False, "other": None}
ADM = {"is_admin": True, "restricted": False, "quick": None, "show_users": True, "show_posts": True, "other": None}

def attempt(p, label, flags, text, expect_virus, admin=False):
    # my_ui_flags が「virus:true」になるのは、報告のあと（本物のサーバーと同じ）
    extra = fx(flags, admin).replace("return %s; };\n\"window.__fx.rpc.is_current" , "")
    browser, ctx, page, logs = new_page(p, width=420, height=800, extra_fx=fx(flags, admin) + "var __f0 = window.__fx.rpc.my_ui_flags; window.__fx.rpc.my_ui_flags = function(){ var f = __f0(); if(localStorage.getItem('__virusOn') && f.other){ f = Object.assign({}, f, {virus:true}); } return f; };\n")
    page.goto(BASE + "/chat.html", wait_until="commit"); page.wait_for_timeout(2500)
    try:
        page.click('#roomList [data-room-id]', timeout=4000); page.wait_for_timeout(600)
    except Exception as e:
        pass
    page.fill('#messageInput', text)
    page.click('#sendButton')
    page.wait_for_timeout(2500)
    url = page.url
    rep = page.evaluate("localStorage.getItem('__rep')")
    went = "virus.html" in url
    check("%s「%s」→ %s" % (label, text, "ウイルス画面" if expect_virus else "止めない"), went == expect_virus, url.split("/")[-1] + (" 報告=" + str(rep) if rep is not None else ""))
    browser.close()

with sync_playwright() as p:
    for t in ["ばか", "バーカ", "うざい", "お前", "fuck", "管理者かかってこいよ", "どうせ見てるんでしょ", "ちんこ", "うんこ", "エロい"]:
        attempt(p, "その他", OTHER, t, True)
    for t in ["こんにちは", "ありがとうございます", "ください", "ばかりです"]:
        attempt(p, "その他", OTHER, t, False)
    # ほかの区分には はたらかない
    for nm, fl, adm in (("友達", FRI, False), ("家族", FAM, False), ("管理者", ADM, True)):
        attempt(p, nm, fl, "ばか", False, adm)
        attempt(p, nm, fl, "ちんこ", False, adm)
bad = res.count(False)
print("\n結果: %d / %d" % (len(res) - bad, len(res)))
if srv: srv.terminate()
sys.exit(1 if bad else 0)
