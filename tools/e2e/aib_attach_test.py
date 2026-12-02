import json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from h import *
# AIともぴー：4000文字／写真・動画・ファイル（10こまで）／新しいタブ（大きな画面）
srv = ensure_server()
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)[:220]) if note else ""), flush=True)
FX = "window.__fx.rpc.is_current_user_admin=function(){return false;};"
PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360f8cfc0f01f0005000201a5f645400000000049454e44ae426082")
with sync_playwright() as p:
    browser, ctx, pg, logs = new_page(p, width=900, height=900, extra_fx=FX)
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    posts = []
    mode = {'m': 'ok'}
    CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
    def route(r):
        if r.request.method == 'OPTIONS': return r.fulfill(status=204, headers=CORS, body='')
        if not r.request.post_data: return r.fulfill(status=200, headers=CORS, content_type='application/json', body='{}')
        try:
            o = json.loads(r.request.post_data)
            if 'messages' in o: posts.append(o)
        except Exception: pass
        if mode['m'] == 'down': return r.fulfill(status=200, content_type='application/json', headers=CORS, body=json.dumps({'ok': False, 'code': 'upstream', 'error': 'x'}))
        r.fulfill(status=200, content_type='application/json', headers=CORS, body=json.dumps({'ok': True, 'reply': 'みたよ！', 'via': 'gemini'}))
    ctx.route('https://script.google.com/**', route)
    pg.goto(BASE + '/chat.html'); pg.wait_for_timeout(3500)
    pg.evaluate("document.getElementById('hdrForce') && document.getElementById('hdrForce').remove()")
    pg.evaluate("segSt.flags={other:null,show_users:true}; aibotSyncEntrances(); openAiBot()")
    pg.evaluate("feat.aib.shared={url:'https://script.google.com/macros/s/ABC123/exec', token:'good'}")
    # 1 4000文字
    ml = pg.evaluate("document.getElementById('aibIn').maxLength")
    check("1 入力は 4000 文字まで", ml == 4000, ml)
    pg.fill('#aibIn', 'あ' * 4000); pg.wait_for_timeout(100)
    check("2 文字数が 出る", pg.inner_text('#aibCnt') == '4000', pg.inner_text('#aibCnt'))
    pg.fill('#aibIn', '')
    # 2 ファイル 10こまで（11こめは ことわる）
    files = [{"name": "p%d.png" % i, "mimeType": "image/png", "buffer": PNG} for i in range(4)] + \
            [{"name": "v1.mp4", "mimeType": "video/mp4", "buffer": b"\x00\x00\x00\x18ftypmp42" + b"0" * 40}, {"name": "d.pdf", "mimeType": "application/pdf", "buffer": b"%PDF-1.4 x"},
             {"name": "a.mp3", "mimeType": "audio/mpeg", "buffer": b"ID3" + b"0" * 20}, {"name": "x.docx", "mimeType": "application/octet-stream", "buffer": b"PK" + b"0" * 20},
             {"name": "z.zip", "mimeType": "application/zip", "buffer": b"PK" + b"1" * 20}, {"name": "m.bin", "mimeType": "application/octet-stream", "buffer": b"1234"}]
    pg.set_input_files('#aibFiles', files)
    pg.wait_for_timeout(300)
    n = pg.evaluate("feat.aib.files.length")
    check("3 10こ まで つけられる", n == 10, n)
    pg.set_input_files('#aibFiles', [{"name": "over.png", "mimeType": "image/png", "buffer": PNG}])
    pg.wait_for_timeout(300)
    check("4 11こめは ことわる（10このまま）", pg.evaluate("feat.aib.files.length") == 10)
    kinds = pg.evaluate("feat.aib.files.map(f=>f.kind).join(',')")
    check("5 種類の 見わけ", kinds == "image,image,image,image,video,pdf,audio,word,zip,file", kinds)
    pg.click('.aib-chip button >> nth=9'); pg.wait_for_timeout(100)
    check("6 ✕ で はずせる", pg.evaluate("feat.aib.files.length") == 9)
    # 3 送る：写真は 小さくして 4まいまで、動画・ファイルは 名前だけ
    pg.fill('#aibIn', 'これ見て'); pg.click('#aibSend'); pg.wait_for_timeout(2500)
    b = posts[-1] if posts else {}
    last = (b.get('messages') or [{}])[-1].get('content', '')
    check("7 写真が 4まい 送られる（JPEG）", len(b.get('images') or []) == 4 and all(u.startswith('data:image/jpeg;base64,') for u in b.get('images', [])), len(b.get('images') or []))
    check("8 文章に 『つけたもの』の メモ（動画・PDFの名前）", '【つけたもの】' in last and 'v1.mp4' in last and 'd.pdf' in last and '写真 4まい' in last, last)
    check("9 動画の 中身は 送らない（本文に 動画の データなし）", 'ftypmp42' not in json.dumps(b), '')
    check("10 送ったあと 添付は からっぽ", pg.evaluate("feat.aib.files.length") == 0)
    ut = pg.evaluate("Array.from(document.querySelectorAll('#aibLog .aib-msg.user')).pop().querySelectorAll('.aib-att img').length")
    check("11 送った 吹き出しに 写真の サムネイル", ut == 4, ut)
    # 4 ファイルだけ（文字なし）でも 送れる
    posts.clear()
    pg.set_input_files('#aibFiles', [{"name": "only.pdf", "mimeType": "application/pdf", "buffer": b"%PDF-1.4 y"}, {"name": "memo.txt", "mimeType": "text/plain", "buffer": "きょうの メモ：牛乳を かう".encode("utf-8")}]); pg.wait_for_timeout(300)
    pg.click('#aibSend'); pg.wait_for_timeout(1500)
    check("12 文字なしでも ファイルだけで 送れる", len(posts) == 1 and 'only.pdf' in json.dumps(posts[-1], ensure_ascii=False), [json.dumps(x, ensure_ascii=False)[:150] for x in posts])
    check("12b 文字ファイル（txt）は 中身の はじめも 送る／PDFは 名前だけ", '牛乳を かう' in json.dumps(posts[0], ensure_ascii=False) and '%PDF' not in json.dumps(posts[0]), '')
    # QA.json（AIが おやすみ中のとき）
    mode['m'] = 'down'
    def last_msg(): return pg.evaluate("Array.from(document.querySelectorAll('#aibLog .aib-msg')).pop().textContent")
    pg.set_input_files('#aibFiles', [{"name": "a.png", "mimeType": "image/png", "buffer": PNG}]); pg.fill('#aibIn', ''); pg.click('#aibSend'); pg.wait_for_timeout(2500)
    check("12c おやすみ中でも 写真を つけると、QA の こたえ（写真）", '写真を うけとりました' in last_msg(), last_msg())
    pg.set_input_files('#aibFiles', [{"name": "a.mp4", "mimeType": "video/mp4", "buffer": b"1234"}, {"name": "b.pdf", "mimeType": "application/pdf", "buffer": b"%PDF"}]); pg.click('#aibSend'); pg.wait_for_timeout(2500)
    check("12d 種類が いろいろ → QA の こたえ", 'うけとりました' in last_msg() and 'おやすみ' not in last_msg().split('！')[0], last_msg())
    pg.fill('#aibIn', '動画を送れる？'); pg.click('#aibSend'); pg.wait_for_timeout(2000)
    check("12e 「動画を送れる？」に QA が こたえる", '動画も つけられます' in last_msg(), last_msg())
    pg.fill('#aibIn', 'ファイルは何個まで送れる？'); pg.click('#aibSend'); pg.wait_for_timeout(2000)
    check("12f 「何個まで」に QA が こたえる", '10こまで' in last_msg(), last_msg())
    pg.fill('#aibIn', '新しいタブで開きたい'); pg.click('#aibSend'); pg.wait_for_timeout(2000)
    check("12g 「新しいタブで開きたい」に QA が こたえる", '新しいタブで ひらく' in last_msg(), last_msg())
    mode['m'] = 'ok'
    # 5 ひらきかた（新しいタブ）
    pg.evaluate("openAiBot()"); pg.wait_for_timeout(200)
    check("13 『新しいタブで ひらく』ボタンが ある", pg.locator('[data-t="aibot:tab"]').count() == 1)
    pg.evaluate("feat.aib.cfg.open='tab'")
    with ctx.expect_page() as newp:
        pg.evaluate("openAiBot()")
    np_ = newp.value; np_.wait_for_load_state(); 
    check("14 『新しいタブ』を えらぶと 新しいタブが ひらく（?aibot=1）", 'aibot=1' in np_.url, np_.url)
    np_.close()
    check("15 ページの エラーなし", not errs, errs[:2])
    # 6 新しいタブの 大きな画面
    pg2 = ctx.new_page(); e2 = []
    pg2.on('pageerror', lambda e: e2.append(str(e)))
    pg2.set_viewport_size({"width": 1400, "height": 900})
    pg2.goto(BASE + '/chat.html?aibot=1'); pg2.wait_for_timeout(3500)
    pg2.evaluate("segSt.flags={other:null,show_users:true}; feat.aib.shared={url:'https://script.google.com/macros/s/ABC123/exec', token:'good'}")
    pg2.wait_for_timeout(2500)
    check("16 大きな画面：body に aib-tab", pg2.evaluate("document.body.classList.contains('aib-tab')"))
    ok_open = pg2.evaluate("!!document.getElementById('aibLog') && !el.profileModal.hidden")
    check("17 自動で AIともぴーが ひらく", ok_open)
    box = pg2.evaluate("(()=>{const r=document.getElementById('profileSheet').getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})()")
    check("18 画面いっぱい（高さ ≒ 画面、幅 1000以上）", box[1] >= 880 and box[0] >= 1000, box)
    check("19 『このタブを 閉じる』が ある", pg2.locator('[data-t="aibot:exit"]').count() == 1)
    pg2.evaluate("el.profileModal.hidden = true"); pg2.wait_for_timeout(1800)
    check("20 まちがって 閉じても もどる", pg2.evaluate("!el.profileModal.hidden"))
    check("21 大きな画面の エラーなし", not e2, e2[:2])
    browser.close()
print("PASS" if all(res) else "FAIL", sum(res), "/", len(res)); sys.exit(0 if all(res) else 1)
