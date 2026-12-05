# 管理者画面：NG記録・通報・ウイルス解除記録の「履歴の削除」ボタン（確認ダイアログ・RPCの引数・一覧の更新・SQL未実行のときの案内）
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from h import *
srv = ensure_server()
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)) if note else ""))
FX = """
window.__fx.rpc.is_current_user_admin = function(){ return true; };
window.__fx.rpc.my_access = function(){ return {admin:true, points:100}; };
window.__hist = [];
var S = window.__st = {ng:[{id:11,created_at:'2026-12-01T00:00:00Z',action:'strike',source:'chat',display_name:'たろう',strike:1,matched:'テスト語',snippet:'abc'},{id:12,created_at:'2026-12-02T00:00:00Z',action:'strike',source:'chat',display_name:'はなこ',strike:2,matched:'語2',snippet:'def'}],
  users:[{user_id:'u1',name:'たろう',strikes:1,pending_erase:false,frozen_until:null,last_at:'2026-12-01T00:00:00Z'}],
  reports:[{id:'r1',reporter_id:'a',reporter_name:'A',target_user:'b',target_name:'B',message_id:null,room_id:null,reason:'other',detail:'x',snapshot:null,status:'done',admin_note:null,created_at:'2026-12-01T00:00:00Z'},
           {id:'r2',reporter_id:'a',reporter_name:'A',target_user:'c',target_name:'C',message_id:null,room_id:null,reason:'other',detail:'y',snapshot:null,status:'open',admin_note:null,created_at:'2026-12-02T00:00:00Z'}], missing:false};
window.__fx.rpc.admin_ng_list = function(){ return {users:S.users, log:S.ng}; };
window.__fx.rpc.admin_list_reports = function(a){ return S.reports.filter(function(r){ return !a || !a.p_status || a.p_status==='all' || r.status===a.p_status; }); };
window.__fx.rpc.admin_ng_log_delete_v1 = function(a){ window.__hist.push(['ng', a]); if(S.missing) throw new Error('Could not find the function public.admin_ng_log_delete_v1 in the schema cache');
  var b=S.ng.length; if(a.p_ids) S.ng=S.ng.filter(function(x){return a.p_ids.indexOf(x.id)<0}); else if(a.p_all) S.ng=[]; return b-S.ng.length; };
window.__fx.rpc.admin_reports_delete_v1 = function(a){ window.__hist.push(['rp', a]); var b=S.reports.length;
  if(a.p_ids) S.reports=S.reports.filter(function(x){return a.p_ids.indexOf(x.id)<0}); else if(a.p_scope==='resolved') S.reports=S.reports.filter(function(x){return x.status==='open'}); else S.reports=[]; return b-S.reports.length; };
window.__fx.rpcDefault = function(name){ return /^admin_/.test(name) ? [] : null; };
"""
with sync_playwright() as p:
    browser, ctx, page, logs = new_page(p, width=420, height=800, extra_fx=FX)
    dialogs = []
    def on_dialog(d): dialogs.append(d.message); d.accept()
    page.on("dialog", on_dialog)
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(1500)
    page.evaluate("document.getElementById('adminTabButton').click()"); page.wait_for_timeout(1000)
    page.evaluate("document.querySelector('[data-admin-view=ng]').click()"); page.wait_for_timeout(900)
    body = page.inner_text("#adminBody")
    check("NG画面に削除ボタンが出る", "この記録を消す" in body and "この人の記録を消す" in body and "記録をぜんぶ消す" in body)
    page.evaluate("document.querySelector('[data-ng-log-del=\"11\"]').click()"); page.wait_for_timeout(900)
    calls = page.evaluate("window.__hist")
    check("1件削除：確認が出て、p_ids=[11] で呼ばれる", len(dialogs) == 1 and calls[-1] == ["ng", {"p_ids": [11]}], (dialogs, calls))
    check("1件削除：一覧から消えた", page.evaluate("document.querySelectorAll('[data-ng-log-del]').length") == 1)
    page.evaluate("document.querySelector('[data-ng-log-all-del]').click()"); page.wait_for_timeout(900)
    calls = page.evaluate("window.__hist")
    check("ぜんぶ削除：確認が2回出て p_all=true", len(dialogs) == 3 and calls[-1] == ["ng", {"p_all": True}], (len(dialogs), calls[-1]))
    check("ぜんぶ削除：記録は空、NGの回数（ユーザー一覧）は残る", page.evaluate("document.querySelectorAll('[data-ng-log-del]').length") == 0 and "たろう" in page.inner_text("#adminBody"))
    # SQL 未実行のときの案内
    page.evaluate("window.__st.missing = true; window.__st.ng=[{id:21,created_at:'2026-12-01T00:00:00Z',action:'strike',source:'chat',display_name:'X',strike:1}]")
    page.evaluate("document.querySelector('[data-admin-view=ng]').click()"); page.wait_for_timeout(700)
    page.evaluate("document.querySelector('[data-ng-log-del]').click()"); page.wait_for_timeout(900)
    toast = page.evaluate("(document.getElementById('toast')||{}).innerText||''")
    check("SQL未実行：案内が出る（クラッシュしない）", "admin_history_delete_v1" in toast, toast[:80])
    # 通報
    page.evaluate("document.querySelector('[data-admin-view=reports]').click()"); page.wait_for_timeout(900)
    page.evaluate("document.querySelector('[data-rp-filter=all]').click()"); page.wait_for_timeout(900)
    body = page.inner_text("#adminBody")
    check("通報画面に削除ボタンが出る", "この通報を消す" in body and "処理ずみの通報をぜんぶ消す" in body and "通報をすべて消す" in body)
    n0 = len(dialogs)
    page.evaluate("document.querySelector('[data-rp-del=r1]').click()"); page.wait_for_timeout(900)
    calls = page.evaluate("window.__hist")
    check("通報1件：p_ids=['r1']", calls[-1] == ["rp", {"p_ids": ["r1"]}] and len(dialogs) == n0 + 1, calls[-1])
    page.evaluate("document.querySelector('[data-rp-del-all=resolved]').click()"); page.wait_for_timeout(900)
    check("処理ずみ一括：p_scope=resolved（未対応は残る）", page.evaluate("window.__hist")[-1] == ["rp", {"p_scope": "resolved"}] and "C" in page.inner_text("#adminBody"))
    errs = [l for l in logs if "error" in str(l).lower() and "favicon" not in str(l).lower() and "schema cache" not in str(l)]
    check("コンソールエラーなし", not errs, errs[:2])
    browser.close()
print("%d/%d" % (sum(res), len(res))); sys.exit(0 if all(res) else 1)
