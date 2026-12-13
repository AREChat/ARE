# 「その他」の検索：「N 件」が、画面に出ている入口の数と ぴったり合う（この端末では出ない入口を、数えない）
import sys
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
exec(open("call_test.py").read().split("with sync_playwright() as p:")[0])
JS = """(q)=>{
  const pane=document.querySelector('.pane-more'), inp=document.getElementById('moreSearch');
  inp.value=q; inp.dispatchEvent(new Event('input',{bubbles:true}));
  const vis=[...pane.querySelectorAll('.more-item')].filter(i=>getComputedStyle(i).display!=='none').length;
  return {vis, count:document.getElementById('moreCount').textContent};
}"""
with sync_playwright() as p:
    b = p.chromium.launch(args=ARGS)
    ctx, pg, lg = mkpage(b, "u-me", "window.__fx.rpc.x=1;")
    boot(pg); pg.wait_for_timeout(1500)
    for q in ["通知", "ゲーム", "チャット", "アプリ", "ー"]:
        r = pg.evaluate(JS, q)
        check("検索「%s」：件数の表示（%s）が、画面に出ている入口の数（%d）と合う" % (q, r["count"], r["vis"]), r["count"] == "%d 件" % r["vis"], r)
    r = pg.evaluate(JS, "通知")
    check("「通知」は、この端末で見える 2 件（着信音・通知ホーム画面）", r["vis"] == 2 and r["count"] == "2 件", r)
    errs = [x for x in lg if x[0] == "pageerror"]
    check("ページのエラーなし", not errs, errs[:2])
    b.close()
print("\n検索の件数テスト %d / %d" % (sum(res), len(res))); sys.exit(0 if all(res) else 1)
