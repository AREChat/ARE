# 投稿・ストーリーへの「貼り付け」（Ctrl+V・ドラッグ・📋ボタン）と、投稿・ストーリーの通報（クレーム）
import sys
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from psm_common import *

PASTE_JS = """(sel) => {
  var tgt = sel ? document.querySelector(sel) : document.body;
  var b64 = '%s', bin = atob(b64), u = new Uint8Array(bin.length); for(var i=0;i<bin.length;i++) u[i] = bin.charCodeAt(i);
  var f = new File([u], 'image.png', {type:'image/png'});
  var dt = new DataTransfer(); dt.items.add(f);
  var ev = new ClipboardEvent('paste', {clipboardData: dt, bubbles: true, cancelable: true});
  var r = tgt.dispatchEvent(ev); return {defaultPrevented: ev.defaultPrevented};
}""" % base64.b64encode(PNG).decode()
DROP_JS = """(sel) => {
  var tgt = document.querySelector(sel);
  var b64 = '%s', bin = atob(b64), u = new Uint8Array(bin.length); for(var i=0;i<bin.length;i++) u[i] = bin.charCodeAt(i);
  var dt = new DataTransfer(); dt.items.add(new File([u], 'd.png', {type:'image/png'}));
  var ev = new DragEvent('drop', {dataTransfer: dt, bubbles: true, cancelable: true}); tgt.dispatchEvent(ev); return ev.defaultPrevented;
}""" % base64.b64encode(PNG).decode()

def open_page(p, width=420, height=860, tab="posts"):
    browser, ctx, page, logs = new_page(p, width=width, height=height, extra_fx=EXTRA)
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(1200)
    page.evaluate(STUB)
    page.add_style_tag(content=".nf-pop,#pushBar,.nf-wrap{display:none!important}")
    if tab:
        page.click('.rail-btn[data-tab="%s"]' % tab); page.wait_for_timeout(1200)
    return browser, ctx, page, logs

with sync_playwright() as p:
    browser, ctx, page, logs = open_page(p)
    # ===== A. 投稿の入力欄に貼り付け =====
    page.click("#postBody")
    r = page.evaluate(PASTE_JS, "#postBody"); page.wait_for_timeout(400)
    n = page.evaluate("feat.postFiles.length")
    check("A1 投稿の入力欄で画像を貼り付け → 一覧に1個入る（protect に止められない）", r["defaultPrevented"] and n == 1, (r, n))
    check("A2 サムネイル（トレイ）が出る", page.evaluate("!document.getElementById('postPreview').hidden && document.getElementById('postPreview').children.length > 0"))
    r = page.evaluate(PASTE_JS, ""); page.wait_for_timeout(300)
    check("A3 入力欄の外（投稿タブを開いているとき）でも貼り付けられて2個になる", page.evaluate("feat.postFiles.length") == 2, page.evaluate("feat.postFiles.length"))
    page.evaluate(DROP_JS, ".post-composer"); page.wait_for_timeout(300)
    check("A4 ドラッグ＆ドロップでも入る（3個）", page.evaluate("feat.postFiles.length") == 3, page.evaluate("feat.postFiles.length"))
    page.fill("#postBody", "PASTE-POST"); page.evaluate("window.__rp.length = 0"); page.click("#postSubmit"); page.wait_for_timeout(1600)
    cp = [x for x in page.evaluate("window.__rp") if x[0] == "create_post_media"]
    check("A5 貼り付けた3個を投稿できる", len(cp) == 1 and len(cp[0][1]["p_paths"]) == 3, cp and cp[0][1]["p_paths"])
    # 文字の貼り付けは邪魔しない
    page.click("#postBody"); page.evaluate("document.execCommand('insertText', false, 'abc')")
    check("A6 文字は今までどおり入力できる", page.input_value("#postBody").endswith("abc"))
    check("A7 📋 貼り付けボタンがある（スマホ用）", page.evaluate("!!document.getElementById('postPasteButton')"))

    # ===== B. ストーリー作成画面 =====
    page.evaluate("storyCompose(false)"); page.wait_for_timeout(500)
    check("B0 ストーリー作成に 📋 貼り付け ボタンがある", page.evaluate("!!document.querySelector('[data-t=\"story:paste\"]')"))
    r = page.evaluate(PASTE_JS, "#stBody"); page.wait_for_timeout(500)
    n = page.evaluate("feat.story.files.length")
    check("B1 ストーリーの入力欄で貼り付け → 1個入る", r["defaultPrevented"] and n == 1, (r, n))
    check("B2 トレイとプレビューが更新される", page.evaluate("!document.getElementById('stTray').hidden"))
    page.evaluate(PASTE_JS, ""); page.wait_for_timeout(300)
    check("B3 入力欄の外でも貼り付けできる（2個）", page.evaluate("feat.story.files.length") == 2, page.evaluate("feat.story.files.length"))
    page.evaluate(DROP_JS, "#stBody"); page.wait_for_timeout(300)
    check("B4 ドロップでも入る（3個）", page.evaluate("feat.story.files.length") == 3)
    page.evaluate("window.__rp.length = 0"); page.fill("#stBody", "PASTE-STORY"); page.click('[data-t="story:post"]'); page.wait_for_timeout(1800)
    cs = [x for x in page.evaluate("window.__rp") if x[0] == "create_story_media"]
    check("B5 貼り付けた3個でストーリーを投稿できる", len(cs) == 1 and len(cs[0][1]["p_paths"]) == 3, cs and cs[0][1]["p_paths"])
    # PDF は ストーリーに入らない
    page.evaluate("storyCompose(false)"); page.wait_for_timeout(300)
    page.evaluate("""() => { var f = new File([new Uint8Array(10)], 'a.pdf', {type:'application/pdf'}); var dt = new DataTransfer(); dt.items.add(f); document.dispatchEvent(new ClipboardEvent('paste', {clipboardData: dt, bubbles: true, cancelable: true})); }""")
    page.wait_for_timeout(300)
    check("B6 PDF はストーリーには入らない（案内が出る）", page.evaluate("feat.story.files.length") == 0)
    page.click('[data-pm="close"]'); page.wait_for_timeout(300)

    # ===== C. 通報 =====
    page.click('.rail-btn[data-tab="posts"]'); page.wait_for_timeout(800)
    check("C1 他人の投稿に 🚩 通報 がある（自分の投稿にはない）", page.evaluate("document.querySelectorAll('[data-postreport]').length") >= 1 and page.evaluate("!document.querySelector('[data-postreport=\"p2\"]')"))
    page.evaluate("window.__fx.rpc.report_content = function(a){ window.__rp.push(['report_content', a]); return 'r1'; }; window.__rp.length = 0")
    page.click('[data-postreport="p1"]'); page.wait_for_timeout(500)
    check("C2 通報シートが開く（投稿の内容つき）", page.evaluate("document.body.innerText.indexOf('POSTBODY-1') >= 0 && document.body.innerText.indexOf('クレーム') >= 0"))
    page.fill("#rpDetail", "ひどい"); page.click('[data-t="rp:send"]'); page.wait_for_timeout(700)
    rr = [x for x in page.evaluate("window.__rp") if x[0] == "report_content"]
    check("C3 投稿者（u1）を通報し、くわしくに【投稿】と内容の控えが入る", len(rr) == 1 and rr[0][1]["p_target"] == "u1" and "【投稿】" in (rr[0][1]["p_detail"] or "") and "POSTBODY-1" in rr[0][1]["p_detail"] and "ひどい" in rr[0][1]["p_detail"], rr and rr[0][1])
    page.evaluate("openStory()"); page.wait_for_timeout(900)
    rb = page.evaluate("Array.from(document.querySelectorAll('[data-t=\"story:report\"]')).map(b => b.dataset.id)")
    check("C4 他人のストーリー（s1）に 🚩 通報 がある・自分のにはない", "s1" in rb and "s2" not in rb, rb)
    page.evaluate("window.__rp.length = 0")
    page.click('[data-t="story:report"][data-id="s1"]'); page.wait_for_timeout(500)
    page.click('[data-t="rp:send"]'); page.wait_for_timeout(700)
    rr = [x for x in page.evaluate("window.__rp") if x[0] == "report_content"]
    check("C5 ストーリーの通報：投稿者（u3）・【ストーリー】と内容の控え", len(rr) == 1 and rr[0][1]["p_target"] == "u3" and "【ストーリー】" in (rr[0][1]["p_detail"] or "") and "STORYBODY-1" in rr[0][1]["p_detail"], rr and rr[0][1])
    errs = [t for ty, t in logs if ty == "error" and "Failed to load resource" not in t and "drive media" not in t]
    check("C6 console エラーなし", not errs, errs[:3])
    browser.close()
print("ALL OK" if all(res) else "FAILED", sum(res), "/", len(res))
sys.exit(0 if all(res) else 1)
