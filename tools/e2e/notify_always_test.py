# 通知：①新着は かならず ポップアップが出る（はじめての相手でも／通信が切れていた間の分も）②「通知がオフです」の帯は、何度おしても1回しか動かない
import sys, json
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
exec(open("call_test.py").read().split("with sync_playwright() as p:")[0])
def msg(i, room, sender="u2", ago=0):
    import datetime
    t = (datetime.datetime.utcnow() - datetime.timedelta(seconds=ago)).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    return "{id:'%s',room_id:'%s',sender_id:'%s',content:JSON.stringify({type:'text',text:'こんにちは-%s'}),created_at:'%s'}" % (i, room, sender, i, t)
with sync_playwright() as p:
    b = p.chromium.launch(); ctx, pg, lg = mkpage(b, "u-me", "")
    pg.goto(BASE + "/chat.html"); pg.wait_for_selector("#roomList"); pg.wait_for_timeout(1500)
    pg.evaluate("() => { document.querySelectorAll('.nf-pop').forEach(n => n.remove()); }")
    # 1 ふつうの新着
    pg.evaluate("() => nfOnInsert(" + msg("m1", "r1") + ")"); pg.wait_for_timeout(300)
    check("1 知っている部屋の新着で ポップアップが出る", pg.locator(".nf-pop").count() == 1 and "こんにちは-m1" in pg.inner_text(".nf-pop"))
    # 2 はじめての部屋（一覧に まだ ない）
    pg.evaluate("() => { document.querySelectorAll('.nf-pop').forEach(n => n.remove()); nf.pop = null; const orig = window.loadRooms; window.loadRooms = async function(){ state.rooms = (state.rooms || []).concat([{id:'r9', is_group:false, partner:{id:'u9', display_name:'はじめて君'}}]); }; }")
    pg.evaluate("() => nfOnInsert(" + msg("m9", "r9", "u9") + ")"); pg.wait_for_timeout(1800)
    check("2 一覧に まだ ない部屋（はじめての相手）の新着でも、一覧を読んだあとに ポップアップが出る", pg.locator(".nf-pop").count() == 1 and "こんにちは-m9" in pg.inner_text(".nf-pop"), pg.evaluate("() => (document.querySelector('.nf-pop')||{}).innerText"))
    # 3 ブロックした相手は 出さない（今までどおり）
    pg.evaluate("() => { document.querySelectorAll('.nf-pop').forEach(n => n.remove()); nf.pop = null; feat.blocks = new Map([['u7','block']]); }")
    pg.evaluate("() => nfOnInsert(" + msg("m7", "r1", "u7") + ")"); pg.wait_for_timeout(300)
    check("3 ブロックした相手の新着では 出ない（今までどおり）", pg.locator(".nf-pop").count() == 0)
    # 4 画面が かくれているとき：プッシュがオンでも ブラウザ通知を出す
    pg.evaluate("() => { feat.blocks = new Map(); window.__notes = []; window.Notification = function(t, o){ window.__notes.push([t, o && o.tag]); this.close = function(){}; }; window.Notification.permission = 'granted'; window.pushState = () => 'on'; Object.defineProperty(document, 'hidden', {configurable:true, get: () => true}); }")
    pg.evaluate("() => nfOnInsert(" + msg("m2", "r1") + ")"); pg.wait_for_timeout(300)
    notes = pg.evaluate("() => window.__notes")
    check("4 プッシュが オンでも、画面が かくれていれば ブラウザの通知を出す（同じ tag で 1つに まとまる）", len(notes) == 1 and notes[0][1] == "room-r1", notes)
    # 5 オフラインだった間に届いた新着：数え直したら ふえていた → ポップアップ
    pg.evaluate("() => { document.querySelectorAll('.nf-pop').forEach(n => n.remove()); nf.pop = null; Object.defineProperty(document, 'hidden', {configurable:true, get: () => false}); window.pushState = () => 'on'; }")
    pg.evaluate("() => { nf.counted = true; window.__fx && 0; }")
    pg.evaluate("() => { const t = window.__fx.tables.messages = window.__fx.tables.messages || []; t.push({id:'off1', room_id:'r1', sender_id:'u2', content:'x', created_at:new Date(Date.now()+1000).toISOString()}); nf.seen['r1'] = new Date(Date.now() - 60000).toISOString(); feat.unread = {}; }")
    pg.evaluate("() => nfRecount(true)"); pg.wait_for_timeout(800)
    check("5 通信が切れていた間の新着（リアルタイムで 受けとれなかった分）も、数え直したときに ポップアップで知らせる", pg.locator(".nf-pop").count() == 1, pg.evaluate("() => (document.querySelector('.nf-pop')||{}).innerText"))
    # 6 「通知がオフです」の帯：何度おしても 1回
    pg.evaluate("() => { document.querySelectorAll('.nf-pop').forEach(n => n.remove()); localStorage.removeItem('are_pushbar_hush'); window.__n = 0; window.__m = 0; window.pushState = () => 'off'; window.pushEnable = async () => { window.__n++; await new Promise(r => setTimeout(r, 400)); throw new Error('通知は許可されませんでした。'); }; window.openPushSettings = () => { window.__m++; }; pushBarPaint(); }")
    check("6a 通知がオフのとき、帯が出る", pg.locator("#pushBar").count() == 1)
    pg.evaluate("() => { const b = document.getElementById('pushBarGo'); for(let i = 0; i < 8; i++) b.click(); }"); pg.wait_for_timeout(1200)
    r = pg.evaluate("() => [window.__n, window.__m, !!document.getElementById('pushBar')]")
    check("6b 「オンにする」を8回おしても、許可の確認は1回・設定の画面も1回だけ。帯は消える", r == [1, 1, False], r)
    pg.evaluate("() => pushBarPaint()")
    check("6c おしたあとは、しばらく 帯が 出ない（くりかえし 出て おされない）", pg.locator("#pushBar").count() == 0)
    check("7 ページの エラーが 出ない", not [l for l in lg if l[0] == "pageerror"], lg[:2])
    b.close()
fails = [i for i, r in enumerate(res) if not r]
print("\n%d/%d OK" % (sum(res), len(res))); sys.exit(1 if fails else 0)
