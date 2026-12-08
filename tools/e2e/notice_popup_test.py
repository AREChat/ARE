# 「編集したよ」「アップしたよ」のポップアップ（notice_events のリアルタイム受信）
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from h import *
srv = ensure_server()
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)) if note else ""))
FX = ("window.__fx.rpc.my_ui_flags = function(){ return {is_admin:false, restricted:false, quick:'q3', show_users:true, show_posts:true}; };\n"
      "window.__plays = 0;\n")
def pop(page): return page.evaluate("()=>{const p=document.querySelector('.nf-pop');return p?p.innerText.replace(/\\s+/g,' '):''}")
def emit(page, kind, actor="u1", room="r1", ref="x1"):
    return page.evaluate("(a)=>window.__emit('are-notices','postgres_changes',{new:{id:Math.floor(Math.random()*1e6),kind:a[0],actor_id:a[1],room_id:a[2],ref_id:a[3]}})", [kind, actor, room, ref])
with sync_playwright() as p:
    for lang, exp in (("ja", "ストーリーズをアップロードしました"), ("en", "uploaded a story"), ("zh", "发布了快拍"), ("ko", "스토리를 업로드했습니다")):
        browser, ctx, page, logs = new_page(p, width=420, height=800, extra_fx=FX)
        ctx.add_init_script("try{localStorage.setItem('are_lang','%s')}catch(e){}" % lang)
        page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(2000)
        n = emit(page, "story_new")
        page.wait_for_timeout(700)
        t = pop(page)
        check(lang + "：ストーリーズ投稿のポップアップ（購読あり・受信%d）" % n, n == 1 and exp in t, t)
        browser.close()
    browser, ctx, page, logs = new_page(p, width=420, height=800, extra_fx=FX)
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(2000)
    for kind, exp in (("msg_edit", "メッセージを編集しました"), ("post_new", "投稿をアップロードしました"), ("post_edit", "投稿を編集しました"), ("story_edit", "ストーリーズを編集しました")):
        emit(page, kind, actor="u1"); page.wait_for_timeout(500)
        t = pop(page); check(kind + "：文が出る", exp in t, t)
        page.evaluate("()=>{document.querySelector('.nf-pop')&&document.querySelector('.nf-pop').remove()}")
    # 同じ人・同じ種類は 45秒に1回
    emit(page, "post_new", actor="u1"); page.wait_for_timeout(300)
    check("同じ人の連続アップは まとめる（ポップアップ出ない）", pop(page) == "")
    # 自分のは出さない
    emit(page, "story_new", actor="u-me"); page.wait_for_timeout(300)
    check("自分のアップでは 出ない", pop(page) == "")
    # 知らない種類は無視（エラーにならない）
    emit(page, "weird", actor="u2"); page.wait_for_timeout(300)
    check("知らない種類は 無視", pop(page) == "")
    # しずかモード
    page.evaluate("()=>{window.quietActive = function(){ return true; };}")
    emit(page, "story_new", actor="u2"); page.wait_for_timeout(300)
    check("しずかモード中は 出ない", pop(page) == "")
    errs = [l for l in logs if "error" in str(l).lower() and "favicon" not in str(l).lower()]
    check("コンソールエラーなし", not errs and not page.evaluate("window.__fakeErrors"), (errs[:2], page.evaluate("window.__fakeErrors")))
    browser.close()
print("%d/%d" % (sum(res), len(res))); sys.exit(0 if all(res) else 1)
