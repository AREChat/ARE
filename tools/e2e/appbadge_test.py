import sys, json
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from h import *
srv = ensure_server()
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)) if note else ""))
MSGS = """
window.__fx.tables.messages = [
 {id:'m1', room_id:'r1', sender_id:'u1', content:'a', created_at:'2026-11-20T01:00:00Z', edited_at:null, expires_at:null, is_auto_reply:false},
 {id:'m2', room_id:'r1', sender_id:'u1', content:'b', created_at:'2026-11-20T02:00:00Z', edited_at:null, expires_at:null, is_auto_reply:false},
 {id:'m3', room_id:'r2', sender_id:'u2', content:'c', created_at:'2026-11-20T03:00:00Z', edited_at:null, expires_at:null, is_auto_reply:false}
];
window.__reads = [];
window.__fx.rpc.get_my_reads = function(){ return window.__reads; };
"""
SEEN_OLD = "try{ localStorage.setItem('are_seen_u-me', JSON.stringify({r1:'2026-10-01T00:00:00.000Z', r2:'2026-10-01T00:00:00.000Z'})); }catch(e){}"
def badge(page, rid):
    return page.evaluate("(id)=>{const b=document.querySelector('#roomList [data-room-id=\"'+id+'\"] .nf-badge');return b?b.textContent:''}", rid)
BADGE = """
window.__badge = [];
navigator.setAppBadge = function(n){ window.__badge.push(n); return Promise.resolve(); };
navigator.clearAppBadge = function(){ window.__badge.push(0); return Promise.resolve(); };
"""
with sync_playwright() as p:
    browser, ctx, page, logs = new_page(p, width=420, height=800, extra_fx=BADGE + MSGS + SEEN_OLD)
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(2500)
    b = page.evaluate("()=>window.__badge")
    check("1 未読が3件のとき、アプリのアイコンの右上に「3」を出す", b and b[-1] == 3, b)
    page.evaluate("()=>{window.__reads=[{room_id:'r1', last_read_at:'2026-11-21T00:00:00Z'}];}")
    page.evaluate("()=>nfSyncReads()"); page.wait_for_timeout(1500)
    b = page.evaluate("()=>window.__badge")
    check("2 r1 を読むと「1」に減る", b[-1] == 1, b)
    page.evaluate("()=>window.__emit('are-reads','postgres_changes',{new:{room_id:'r2',user_id:'u-me',last_read_at:'2026-11-21T01:00:00Z'}})"); page.wait_for_timeout(1500)
    b = page.evaluate("()=>window.__badge")
    check("3 全部読むと、数字を消す（0）", b[-1] == 0, b)
    n0 = len(b); page.evaluate("()=>nfPaint()"); page.evaluate("()=>nfPaint()")
    check("4 同じ数のあいだは、むだに何度も更新しない", len(page.evaluate("()=>window.__badge")) == n0)
    saved = page.evaluate("()=>caches.open('are-prefs').then(c=>c.match(new URL('are-badge.json', location.href).href)).then(r=>r&&r.json())")
    check("5 閉じている間の通知用に、件数を保存している", saved is not None and saved.get("n") == 0, saved)
    check("6 ページの エラーが 出ない", not [l for l in logs if l[0] == "pageerror"], logs[:2])
    browser.close()
fails = [i for i, r in enumerate(res) if not r]
print("\n%d/%d OK" % (sum(res), len(res)))
sys.exit(1 if fails else 0)
