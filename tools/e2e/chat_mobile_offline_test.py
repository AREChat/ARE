"""チャット（スマホ・タブレット・400x622 の縦横）：電波なしの帯が入力欄と重ならない／横スクロールなし／画面エラーなし。
端末は Playwright の端末エミュレーション（実機ではありません）。"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from devs import *
srv = ensure_server()
EXTRA = open(HERE + "/chat_test.py", encoding="utf-8").read().split('EXTRA = """')[1].split('"""')[0]
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)[:200]) if not ok or note else ""), flush=True)
JS_OVER = """()=>{ const els=[...document.querySelectorAll('#areNetBadge,#areOfflineGame,#areNetWatch,.composer,#refreshMessagesButton,.chat-header,#messageInput,#sendButton')].filter(e=>{const r=e.getBoundingClientRect();const cs=getComputedStyle(e);return r.width>3&&r.height>3&&cs.display!=='none'&&cs.visibility!=='hidden'});
  const R=e=>{const r=e.getBoundingClientRect();return {id:e.id||e.className.split(' ')[0],l:r.left,t:r.top,r:r.right,b:r.bottom}}; const rs=els.map(R); const out=[];
  const off=rs.find(x=>x.id==='areOfflineGame'), comp=rs.find(x=>x.id==='composer'), inp=rs.find(x=>x.id==='messageInput');
  for(const o of [off]) if(o) for(const t of [comp,inp]) if(t && Math.min(o.r,t.r)-Math.max(o.l,t.l)>2 && Math.min(o.b,t.b)-Math.max(o.t,t.t)>2) out.push(o.id+' x '+t.id);
  return {out, offVisible: !!off, refresh: !!rs.find(x=>x.id==='refreshMessagesButton'), hscroll: document.documentElement.scrollWidth-innerWidth}; }"""
with sync_playwright() as p:
    for name, dev, land in [d for d in dev_list() if d[0] != "PC-1366x768"]:
        browser, ctx, page, logs = new_dev_page(p, name, dev, land, EXTRA)
        try:
            page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(2500)
            page.evaluate("document.getElementById('hdrForce') && document.getElementById('hdrForce').remove()")
            page.locator("#roomList > *:not(.pb-pin-entry)").filter(has_text="みどり").first.tap(); page.wait_for_timeout(1500)
            ctx.set_offline(True); page.evaluate("window.dispatchEvent(new Event('offline'))"); page.wait_for_timeout(800)
            r = page.evaluate(JS_OVER)
            check(f"{name}: 電波なしの帯が出て、入力欄と重ならない", r["offVisible"] and not r["out"], r)
            check(f"{name}: 横スクロールなし", r["hscroll"] <= 2, r["hscroll"])
            ctx.set_offline(False); page.evaluate("window.dispatchEvent(new Event('online'))"); page.wait_for_timeout(500)
            # ※#refreshMessagesButton は chat.html の「hidden」で 非表示のまま（更新は 上の帯の「更新」ボタンと 自動で行う）：ここでは 確かめない
            check(f"{name}: 画面エラーなし", not [l for l in logs if l[0]=="pageerror"], [l for l in logs if l[0]=="pageerror"][:2])
        except Exception as e:
            check(f"{name}: 実行できた", False, repr(e)[:200])
        browser.close()
print("結果:", sum(res), "/", len(res))
sys.exit(0 if all(res) else 1)
