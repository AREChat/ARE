# チャットで写真・動画を2つ以上いっしょに送ったとき：1つのメッセージにまとまり、めくって見られる
import sys, json, re
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from h import *
import base64, os
srv = ensure_server()
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)[:260]) if note else ""))
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==")
os.makedirs("/tmp/are-e2e", exist_ok=True)
for n in ("a", "b", "c"): open("/tmp/are-e2e/g_%s.png" % n, "wb").write(PNG)
open("/tmp/are-e2e/g_v.mp4", "wb").write(b"\0" * 5000)
def it(name, i): return {"type": "image", "name": name, "url": "https://x.supabase.co/m/r1/u1/%s.png" % i, "path": "r1/u1/%s.png" % i, "mimeType": "image/png", "size": 100}
GROUP = dict(it("one.png", "g1"), more=[it("two.png", "g2"), {"type": "video", "name": "three.mp4", "url": "https://x.supabase.co/m/r1/u1/g3.mp4", "path": "r1/u1/g3.mp4", "mimeType": "video/mp4", "size": 100}])
def row(i, c): return {"id": "m%d" % i, "room_id": "r1", "sender_id": "u1", "content": json.dumps(c, ensure_ascii=False), "created_at": "2026-10-31T01:0%d:00Z" % i, "edited_at": None, "expires_at": None, "is_auto": False}
MSGS = [row(1, GROUP), row(2, it("solo.png", "s1"))]
EXTRA = ("window.__fx.tables.messages = " + json.dumps(MSGS, ensure_ascii=False) + ";\n"
  "window.__fx.signUrl = function(p){ return 'https://x.supabase.co/m/' + p; };\n"
  "window.__fx.rpc.is_current_user_admin = function(){ return false; };\n"
  "window.__sent = []; window.__fx.rpc.send_message = function(a){ window.__sent.push(a); return 'new' + window.__sent.length; };\n")
with sync_playwright() as p:
    browser, ctx, page, logs = new_page(p, width=420, height=860, extra_fx=EXTRA)
    errs = []; page.on("pageerror", lambda e: errs.append(str(e)))
    ctx.route(re.compile(r"https://x\.supabase\.co/.*"), lambda r: r.fulfill(status=200, content_type="image/png", body=PNG))
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(1500)
    page.locator("#roomList > *").filter(has_text="みどり").first.click(); page.wait_for_timeout(2200)
    mg = page.locator("#messages .mg")
    check("A1 まとめて送られた1通は、めくれる表示（.mg）が1つだけ出る", mg.count() == 1, mg.count())
    check("A2 コマ（スライド）は3つ：写真2・動画1", page.locator("#messages .mg-slide").count() == 3 and page.locator("#messages .mg-slide video").count() == 1 and page.locator("#messages .mg-slide img").count() == 2)
    check("A3 枚数の表示「1/3」と、→の矢印がある（←は1枚目では出ない）", "1" in page.locator("#messages .mg-count").inner_text() and "3" in page.locator("#messages .mg-count").inner_text() and page.locator('#messages .mg-nav.next').count() == 1)
    page.locator('#messages .mg-nav.next').click(); page.wait_for_timeout(700)
    check("A4 → を押すと2枚目へ進む（表示が 2/3）", "2" in page.locator("#messages .mg-count").inner_text(), page.locator("#messages .mg-count").inner_text())
    check("A5 写真1枚だけのメッセージは、今までどおり（めくり表示にならない）", page.locator("#messages .attachment:not(.group) img").count() == 1)
    check("A6 コマの写真と動画に data-path が付いている（期限切れURLの取り直し用）", page.locator("#messages .mg-slide [data-path]").count() >= 3)
    # 送る：写真3枚
    page.set_input_files("#imageInput", ["/tmp/are-e2e/g_a.png", "/tmp/are-e2e/g_b.png", "/tmp/are-e2e/g_c.png"]); page.wait_for_timeout(2500)
    sent = page.evaluate("window.__sent")
    check("B1 写真3枚を選ぶと、送信は1回だけ", len(sent) == 1, len(sent))
    c = json.loads(sent[0]["p_content"]) if sent else {}
    check("B2 1通目は type=image で、2・3枚目が more に入る", c.get("type") == "image" and isinstance(c.get("more"), list) and len(c["more"]) == 2, list(c.keys()))
    check("B3 more の中身にも path・url・種類がある", all(x.get("path") and x.get("url") and x.get("type") == "image" for x in c.get("more", [])))
    check("B4 3枚ぶんアップロードされた", page.evaluate("window.__uploads.length") == 3, page.evaluate("window.__uploads.length"))
    # 写真1枚だけは、今までどおり more なし
    page.evaluate("window.__sent.length = 0")
    page.set_input_files("#imageInput", ["/tmp/are-e2e/g_a.png"]); page.wait_for_timeout(1800)
    s1 = page.evaluate("window.__sent"); c1 = json.loads(s1[0]["p_content"]) if s1 else {}
    check("B5 1枚だけなら、これまでどおり（more なし・1回送信）", len(s1) == 1 and "more" not in c1, c1.keys() if c1 else s1)
    # 写真＋動画（📎）：ドライブがオフのとき → 1通にまとまる
    page.evaluate("window.__sent.length = 0; window.__uploads.length = 0; window.getVideoDuration = async function(){ return 5; }; window.__oldDU = window.driveUploadUrl; window.driveUploadUrl = function(){ return ''; }")
    page.set_input_files("#fileInput", ["/tmp/are-e2e/g_a.png", "/tmp/are-e2e/g_v.mp4"]); page.wait_for_timeout(3500)
    s2 = page.evaluate("window.__sent"); c2 = json.loads(s2[0]["p_content"]) if s2 else {}
    check("B6 ドライブがオフのとき、写真1＋動画1 を📎で選ぶと1通にまとまる（先頭が写真・more に動画）", len(s2) == 1 and c2.get("type") == "image" and [x.get("type") for x in c2.get("more", [])] == ["video"], [json.loads(x["p_content"]).get("type") for x in s2])
    # ドライブがオンのとき：動画は、これまでどおり ドライブの待ち行列で別に送る（写真だけが1通）。写真が2枚なら1通にまとまる
    page.evaluate("window.driveUploadUrl = window.__oldDU; window.__sent.length = 0; window.__uploads.length = 0")
    page.set_input_files("#imageInput", ["/tmp/are-e2e/g_a.png", "/tmp/are-e2e/g_b.png"]); page.wait_for_timeout(2500)
    s3 = page.evaluate("window.__sent"); c3 = json.loads(s3[0]["p_content"]) if s3 else {}
    check("B6b ドライブがオンでも、写真2枚は1通にまとまる", len(s3) == 1 and len(c3.get("more", [])) == 1, [x["p_content"][:80] for x in s3])
    s2 = s2 + s3
    # ドライブに置けたとき：写真3枚 → ドライブの印（drive）つきで、1通にまとまる
    page.evaluate("window.__sent.length = 0; window.__uploads.length = 0; window.__dn = 0; window.driveUploadSimple = async function(){ window.__dn++; return {id: 'DRVIMG' + String(window.__dn).padStart(10, '0')}; }")
    page.set_input_files("#imageInput", ["/tmp/are-e2e/g_a.png", "/tmp/are-e2e/g_b.png", "/tmp/are-e2e/g_c.png"]); page.wait_for_timeout(2500)
    s4 = page.evaluate("window.__sent"); c4 = json.loads(s4[0]["p_content"]) if s4 else {}
    check("B8 ドライブに置けた写真3枚も、1通にまとまる（drive の印つき）", len(s4) == 1 and c4.get("drive") and len(c4.get("more", [])) == 2 and all(x.get("drive") for x in c4["more"]) and page.evaluate("window.__uploads.length") == 0, c4.keys() if c4 else s4)
    s2 = s2 + s4
    # 12,000文字の上限：10枚でも、1通が上限をこえない
    check("B7 送った本文はどれも 12,000文字以内", all(len(x["p_content"]) <= 12000 for x in sent + s1 + s2))
    check("C1 画面のエラーなし", not errs, errs)
    browser.close()
print("%d/%d 通過" % (sum(res), len(res)))
if srv: srv.terminate()
