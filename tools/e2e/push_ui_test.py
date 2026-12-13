import sys
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
exec(open("call_test.py").read().split("with sync_playwright() as p:")[0])
with sync_playwright() as p:
    b = p.chromium.launch(args=ARGS)
    for mobile in (False, True):
        tag = "スマホ" if mobile else "PC"
        ctx, pg, lg = mkpage(b, "u-me", "window.__fx.rpc.x=1;", mobile=mobile)
        boot(pg)
        pg.evaluate("()=>localStorage.removeItem('are_pushbar_hush')"); pg.wait_for_timeout(7500)
        bar = pg.evaluate("()=>{const b=document.getElementById('pushBar');return b?b.innerText:null}")
        check(tag + " 1 通知がオフのとき、画面に「通知がオフです」の帯が出る", bar and "通知" in bar, bar)
        pg.evaluate("()=>openPushSettings()"); pg.wait_for_timeout(1500)
        d = pg.evaluate("()=>document.getElementById('profileSheet').innerText")
        check(tag + " 2 設定に「診断」「本文を表示する」「起動と同時に、裏で受けとる」の説明は出ない", "通知が来ないとき" not in d and "本文を表示する" not in d and "起動と同時に" not in d and pg.locator('[data-push-diag]').count() == 0 and pg.locator('[data-t="push:body"]').count() == 0, d[:200])
        pg.evaluate("()=>{requireClient().functions.invoke=async()=>({data:{ok:true,devices:[{kind:'Android',ok:true,status:201},{kind:'パソコン',ok:false,status:410,removed:true}]}})}")
        pg.click('[data-t="push:servertest"]'); pg.wait_for_timeout(800)
        o = pg.evaluate("()=>document.querySelector('[data-push-testout]').innerText")
        check(tag + " 3 サーバーからのテスト送信の結果が、端末ごとに出る", "Android" in o and "パソコン" in o and "✅" in o and "❌" in o, o)
        # 通知がオンのとき：許可がなければ「オフにする」ボタンは出ない／管理者が許可していれば出る
        pg.evaluate("()=>{window.pushState=()=>'on'; pushLoadOffPermit=async()=>{feat.push.offPermit=false;}; openPushSettings();}"); pg.wait_for_timeout(600)
        t5 = pg.evaluate("()=>({btn:document.querySelectorAll('[data-t=\"push:off\"]').length, txt:document.getElementById('profileSheet').innerText})")
        check(tag + " 5 許可がないとき、「通知をオフにする」ボタンが出ない（管理者に申告と案内）", t5["btn"] == 0 and "管理者に申告" in t5["txt"], t5["txt"][:120])
        pg.evaluate("()=>{pushLoadOffPermit=async()=>{feat.push.offPermit=true;}; feat.push.offPermit=true; openPushSettings();}"); pg.wait_for_timeout(600)
        t6 = pg.evaluate("()=>document.querySelectorAll('[data-t=\"push:off\"]').length")
        check(tag + " 6 管理者が許可しているとき、「通知をオフにする」ボタンが出る", t6 == 1, t6)
        pg.evaluate("()=>{window.__off=0; pushDisable=async()=>{window.__off++;}; requireClient().rpc=async(n)=>({data:false,error:null});}")
        pg.click('[data-t="push:off"]'); pg.wait_for_timeout(500)
        check(tag + " 7 許可が使えなかったとき（サーバーが false）は、オフにならない", pg.evaluate("()=>window.__off") == 0)
        pg.evaluate("()=>{feat.push.offPermit=true; requireClient().rpc=async(n)=>({data:n==='push_off_use',error:null}); openPushSettings();}"); pg.wait_for_timeout(500)
        pg.click('[data-t="push:off"]'); pg.wait_for_timeout(500)
        check(tag + " 8 許可が使えたとき（サーバーが true）は、オフになる（1回）", pg.evaluate("()=>window.__off") == 1)
        # 「通知を止める」は管理者だけ（管理者以外は、すでに止めているチャットの「再開」だけ残る）
        pg.evaluate("()=>{const r=(state.rooms||[])[0]; window.__rid=r?r.id:'r-x'; state.currentRoom=r||{id:'r-x'};}")
        for adm, muted, want_menu, want_btn in ((False, False, 0, True), (True, False, 1, False), (False, True, 1, False)):
            pg.evaluate("([a,m])=>{feat.isAdmin=a; feat.push.mutes.clear(); if(m) feat.push.mutes.add(window.__rid); muteButtonPaint(); openRoomMenu(window.__rid);}", [adm, muted]); pg.wait_for_timeout(300)
            r = pg.evaluate("()=>({menu:document.querySelectorAll('[data-t=\"fd:mute\"]').length, hid:document.getElementById('muteBtn').hidden})")
            check(tag + " 9 管理者=%s・停止中=%s：メニューの通知ボタン %d個・上部🔔の非表示=%s" % (adm, muted, want_menu, want_btn), r["menu"] == want_menu and r["hid"] == want_btn, r)
        errs = [x for x in lg if x[0] == "pageerror"]
        check(tag + " 4 ページのエラーなし", not errs, errs[:2])
        ctx.close()
    b.close()
print("\n通知の診断テスト %d / %d" % (sum(res), len(res))); sys.exit(0 if all(res) else 1)
