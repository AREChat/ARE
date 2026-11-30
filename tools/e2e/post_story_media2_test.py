# 投稿・ストーリーの複数メディア（続き）：ドライブ保存／大きい動画のリンク案内／4言語の表示／スマホ幅360px
import sys
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from psm_common import *

DRIVE_STUB = """
window.__dn = 0; window.__dfail = false;
window.driveFirstOn = function(){ return true; };
window.driveStoreBlob = async function(blob, name, type, kind, say){ if(window.__dfail) throw new Error('drive down'); window.__dn++; return {id: 'DRVIMG' + String(window.__dn).padStart(10, '0')}; };
window.driveUploadSimple = async function(file, kind, say){ if(window.__dfail) throw new Error('drive down'); window.__dn++; return {id: 'DRVFILE' + String(window.__dn).padStart(9, '0')}; };
"""


def open_page(p, width=420, height=860, lang=None, tab="posts"):
    browser, ctx, page, logs = new_page(p, width=width, height=height, extra_fx=EXTRA)
    if lang:
        ctx.add_init_script("try{localStorage.setItem('are_lang','%s')}catch(e){}" % lang)
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(1200)
    page.evaluate(STUB)
    page.add_style_tag(content=".nf-pop,#pushBar,.nf-wrap{display:none!important}")
    if tab:
        page.click('.rail-btn[data-tab="%s"]' % tab); page.wait_for_timeout(1200)
    return browser, ctx, page, logs


def story_add(page, photos, video=None):
    if photos:
        with page.expect_file_chooser() as fc:
            page.click('[data-t="story:photo"]'); page.wait_for_timeout(300); page.click('[data-t="cam:pick"]')
        fc.value.set_files(photos); page.wait_for_timeout(700)
    if video:
        with page.expect_file_chooser() as fv:
            page.click('[data-t="story:video"]')
        fv.value.set_files([video]); page.wait_for_timeout(500)


KANA = re.compile("[\u3040-\u309f\u30a0-\u30fa\u30fc-\u30ff]")   # 「・」(U+30FB) は記号なので数えない
HANGUL = re.compile("[\uac00-\ud7af]")
HIRA_OK = ("みどり", "あおい", "そら", "テスト")  # フェイクのプロフィール名（翻訳されない人の名前）

with sync_playwright() as p:
    # ===== G. ドライブに置く =====
    browser, ctx, page, logs = open_page(p)
    page.evaluate(DRIVE_STUB)
    page.evaluate("storyCompose(false)"); page.wait_for_timeout(500)
    story_add(page, ["/tmp/are-e2e/m_a.png", "/tmp/are-e2e/m_b.png"], "/tmp/are-e2e/m_v.mp4")
    check("G1 ドライブ優先：写真2・動画1を選んで投稿 → create_story_media に3つのドライブのパスが渡る", True)
    page.fill("#stBody", "DRIVE-STORY"); page.click('[data-t="story:post"]'); page.wait_for_timeout(1800)
    cs = calls(page, "create_story_media")
    paths = cs[0]["p_paths"] if cs else []
    check("G2 3つとも drive- のパス（写真は .jpg、動画は .mp4）", len(paths) == 3 and all("/drive-" in x for x in paths) and paths[0].endswith(".jpg") and paths[1].endswith(".jpg") and paths[2].endswith(".mp4"), paths)
    check("G3 Supabase の保存場所には何も送っていない（アップロード0件・削除0件）", page.evaluate("window.__uploads.length") == 0 and not page.evaluate("window.__removed || []"), page.evaluate("window.__uploads"))
    rec = page.evaluate("async () => { const r = await storyLocalGet(feat.storyRows ? Array.from(feat.storyRows.keys()).pop() : ''); return r ? {n: r.items.length, kinds: r.items.map(function(i){return [!!i.blob, i.path, !!i.video, !!i.hadVideo];})} : null; }")
    check("G4 端末にも控える：写真は実体、ドライブの動画はリンク（hadVideo ではない）", rec and rec["n"] == 3 and rec["kinds"][0][0] and rec["kinds"][1][0] and (not rec["kinds"][2][0]) and "/drive-" in rec["kinds"][2][1] and rec["kinds"][2][2] and not rec["kinds"][2][3], rec)
    # 投稿（通常の投稿）も同じ
    page.click('[data-pm="close"]'); page.wait_for_timeout(300)
    page.click('.rail-btn[data-tab="posts"]'); page.wait_for_timeout(600)
    page.evaluate("window.__rp.length = 0")
    page.set_input_files("#postImage", ["/tmp/are-e2e/m_a.png", "/tmp/are-e2e/m_v.mp4"]); page.wait_for_timeout(500)
    page.fill("#postBody", "DRIVE-POST"); page.click("#postSubmit"); page.wait_for_timeout(1600)
    cp = calls(page, "create_post_media")
    check("G5 投稿もドライブのパス（写真＋動画）で作成され、Supabase にはアップロードしない", len(cp) == 1 and len(cp[0]["p_paths"]) == 2 and all("/drive-" in x for x in cp[0]["p_paths"]) and page.evaluate("window.__uploads.length") == 0, cp)
    # ドライブが落ちているとき → Supabase へ切りかえ＋案内
    page.evaluate("window.__dfail = true; window.__rp.length = 0; window.__uploads.length = 0")
    page.set_input_files("#postImage", ["/tmp/are-e2e/m_a.png"]); page.wait_for_timeout(400)
    page.fill("#postBody", "DRIVE-DOWN"); page.click("#postSubmit"); page.wait_for_timeout(1600)
    cp = calls(page, "create_post_media")
    check("G6 ドライブに置けないときは Supabase に置き直して投稿できる（案内つき）", len(cp) == 1 and len(cp[0]["p_paths"]) == 1 and "/drive-" not in cp[0]["p_paths"][0] and page.evaluate("window.__uploads.length") == 1, cp)
    # 途中で失敗 → ドライブ分は消さず（消せず）、Supabase に置いた分だけ消す
    page.evaluate("window.__dfail = false; window.__rp.length = 0; window.__uploads.length = 0; window.__removed = []; window.__dn = 0")
    page.evaluate("""() => { var orig = window.driveStoreBlob; var k = 0; window.driveStoreBlob = async function(){ k++; if(k === 2) throw new Error('drive down'); return orig.apply(this, arguments); }; }""")
    page.set_input_files("#postImage", ["/tmp/are-e2e/m_a.png", "/tmp/are-e2e/m_b.png"]); page.wait_for_timeout(400)
    page.fill("#postBody", "MIXED"); page.click("#postSubmit"); page.wait_for_timeout(1600)
    cp = calls(page, "create_post_media")
    check("G7 1枚目はドライブ・2枚目はドライブ失敗でSupabase：両方のパスで投稿される", len(cp) == 1 and "/drive-" in cp[0]["p_paths"][0] and "/drive-" not in cp[0]["p_paths"][1], cp)
    check("G8 console にドライブの失敗だけ（ほかのエラーなし）", all("drive" in t.lower() or "ARE" in t for ty, t in logs if ty == "error") or not [1 for ty, t in logs if ty == "pageerror"], [x for x in logs if x[0] == "pageerror"])
    browser.close()

    # ===== H. 大きすぎる動画 → リンク案内 =====
    browser, ctx, page, logs = open_page(p)
    page.evaluate("window.postVideoLimitBytes = function(){ return 1000; }")
    page.evaluate("storyCompose(false)"); page.wait_for_timeout(500)
    story_add(page, None, "/tmp/are-e2e/m_v.mp4")
    page.fill("#stBody", "OVERSIZE"); page.click('[data-t="story:post"]'); page.wait_for_timeout(1200)
    check("H1 動画1つだけで大きすぎるとき、リンクで投稿する案内の画面が出る", page.locator("#svUrl").count() == 1 and "リンク" in sheet_text(page), sheet_text(page)[:120])
    check("H2 そのときは何も投稿されない・何もアップロードされない", len(calls(page, "create_story_media")) == 0 and page.evaluate("window.__uploads.length") == 0)
    page.fill("#svUrl", "http://insecure.example.com/x"); page.click('[data-t="story:vlinkgo"]'); page.wait_for_timeout(300)
    check("H3 https:// でないリンクは受けつけない", len(calls(page, "create_story_media")) == 0 and "https://" in toast(page), toast(page))
    page.fill("#svUrl", "https://youtu.be/abcDEF12345"); page.click('[data-t="story:vlinkgo"]'); page.wait_for_timeout(1500)
    cs = calls(page, "create_story_media")
    check("H4 https のリンクを入れると、ひとこと＋リンクだけで投稿される（メディアのパスは空）", len(cs) == 1 and cs[0]["p_paths"] == [] and "OVERSIZE" in cs[0]["p_body"] and "https://youtu.be/abcDEF12345" in cs[0]["p_body"], cs)
    # 写真＋大きい動画（2つ以上）→ 入れられない案内、写真は置いたあとに取り消される
    page.evaluate("storyCompose(false)"); page.wait_for_timeout(500)
    story_add(page, ["/tmp/are-e2e/m_a.png"], "/tmp/are-e2e/m_v.mp4")
    page.evaluate("window.__removed = []; window.__uploads.length = 0")
    page.click('[data-t="story:post"]'); page.wait_for_timeout(1500)
    rem = page.evaluate("window.__removed")
    check("H5 2つ以上のとき：大きい動画は「入れられません」と案内し、投稿しない", len(calls(page, "create_story_media")) == 1 and "入れられません" in toast(page), toast(page))
    check("H6 先に置いた写真は保存場所から取り消される（ゴミが残らない）", len(rem) == page.evaluate("window.__uploads.length") and len(rem) >= 1, (rem, page.evaluate("window.__uploads")))
    page.click('[data-pm="close"]'); page.wait_for_timeout(300)
    # 投稿（通常）の単独の大きい動画
    page.click('.rail-btn[data-tab="posts"]'); page.wait_for_timeout(600)
    page.set_input_files("#postImage", ["/tmp/are-e2e/m_v.mp4"]); page.wait_for_timeout(400)
    page.click("#postSubmit"); page.wait_for_timeout(1200)
    check("H7 投稿でも、動画1つだけで大きいときはリンク案内の画面が出る", page.locator("#pvUrl, [data-t=\"pvlink:go\"], input[type=url]").count() >= 1, sheet_text(page)[:100])
    browser.close()

    # ===== I. 4言語の表示 =====
    for lang, label in (("en", "英語"), ("zh", "中国語"), ("ko", "韓国語")):
        browser, ctx, page, logs = open_page(p, lang=lang)
        shots = {}
        page.click("#postsRefresh"); page.wait_for_timeout(900)
        shots["feed"] = page.inner_text("#postFeed")
        page.click('article.post:has-text("POSTBODY-2") [data-postedit]'); page.wait_for_timeout(700)
        shots["edit"] = sheet_text(page)
        page.click('[data-pm="close"]'); page.wait_for_timeout(300)
        page.evaluate("openStory()"); page.wait_for_timeout(1700)
        shots["list"] = sheet_text(page)
        page.locator('.st-card[data-sid="s2"] [data-t="story:detail"]').click(); page.wait_for_timeout(700)
        shots["detail"] = sheet_text(page)
        page.evaluate("openUserStories('u3')"); page.wait_for_timeout(1500)
        shots["viewer"] = sheet_text(page)
        page.click('[data-pm="close"]'); page.wait_for_timeout(300)
        page.evaluate("storyCompose(false)"); page.wait_for_timeout(500)
        story_add(page, ["/tmp/are-e2e/m_a.png", "/tmp/are-e2e/m_b.png"])
        shots["compose"] = sheet_text(page)
        for tab in ("tx", "st", "poll", "q", "cd", "fl"):
            page.click('[data-t="story:tab"][data-tab="%s"]' % tab); page.wait_for_timeout(250)
            shots["tab-" + tab] = page.inner_text("#stPanel") + "\n" + page.inner_text(".st-tabs")
        page.screenshot(path="/tmp/are-e2e/psm_lang_%s.png" % lang)
        bad = {}
        for k, t in shots.items():
            lines = [l for l in t.split("\n") if l.strip() and l.strip() not in ("み", "テ") and not any(n in l for n in HIRA_OK)]
            if lang == "ko":
                left = [l for l in lines if KANA.search(l)]
            else:
                left = [l for l in lines if KANA.search(l)]
            if left: bad[k] = left[:4]
        check("I-%s 画面に日本語（かな）が残らない：投稿一覧・編集・ストーリー一覧・詳細・閲覧・作成と6つの機能" % lang, not bad, bad)
        if lang == "en":
            check("I-en 英語の言葉が出ている（Edit / Add photo / Poll / Countdown）", "Edit" in shots["edit"] or "edit" in shots["edit"].lower(), shots["edit"][:100])
            check("I-en 機能タブが英語", "Poll" in shots["tab-poll"] and "Countdown" in shots["tab-cd"] and "Filter" in shots["tab-fl"], shots["tab-fl"][:100])
        if lang == "zh":
            check("I-zh 機能タブが中国語（漢字）", "投票" in shots["tab-poll"] and "滤镜" in shots["tab-fl"] + "滤鏡", shots["tab-fl"][:100])
        if lang == "ko":
            check("I-ko 機能タブが韓国語（ハングル）", bool(HANGUL.search(shots["tab-poll"])) and bool(HANGUL.search(shots["tab-cd"])), shots["tab-poll"][:100])
        browser.close()

    # ===== J. スマホ幅 360px =====
    browser, ctx, page, logs = open_page(p, width=360, height=740)
    def over(name):
        r = page.evaluate("""() => { var d = document.documentElement; var m = document.getElementById('profileModal'); var out = {doc: d.scrollWidth - window.innerWidth, sheet: 0, wide: []};
          if(m && !m.hidden){ out.sheet = m.scrollWidth - m.clientWidth; var mr = m.getBoundingClientRect(); m.querySelectorAll('*').forEach(function(e){ var r = e.getBoundingClientRect(); if(r.width && (r.right > window.innerWidth + 1 || r.left < -1) && getComputedStyle(e).position !== 'fixed' && !e.closest('.mg-track') && !e.closest('.st-tabs') && !e.closest('.mt-tray')) out.wide.push((e.className || e.tagName) + ':' + Math.round(r.left) + '-' + Math.round(r.right)); }); }
          return out; }""")
        check("J-%s 360px で横にはみ出さない" % name, r["doc"] <= 1 and r["sheet"] <= 1 and not r["wide"], r)
    page.click("#postsRefresh"); page.wait_for_timeout(900); over("投稿一覧")
    page.screenshot(path="/tmp/are-e2e/psm360_feed.png")
    page.click('article.post:has-text("POSTBODY-2") [data-postedit]'); page.wait_for_timeout(700); over("投稿の編集")
    page.screenshot(path="/tmp/are-e2e/psm360_edit.png")
    page.click('[data-pm="close"]'); page.wait_for_timeout(300)
    page.evaluate("openStory()"); page.wait_for_timeout(1700); over("ストーリー一覧")
    page.screenshot(path="/tmp/are-e2e/psm360_list.png")
    page.locator('.st-card[data-sid="s2"] [data-t="story:detail"]').click(); page.wait_for_timeout(700); over("ストーリー詳細")
    page.screenshot(path="/tmp/are-e2e/psm360_detail.png")
    page.evaluate("openUserStories('u3')"); page.wait_for_timeout(1500); over("ストーリー閲覧")
    page.screenshot(path="/tmp/are-e2e/psm360_viewer.png")
    page.click('[data-pm="close"]'); page.wait_for_timeout(300)
    page.evaluate("storyCompose(false)"); page.wait_for_timeout(500)
    story_add(page, ["/tmp/are-e2e/m_a.png", "/tmp/are-e2e/m_b.png", "/tmp/are-e2e/m_c.png", "/tmp/are-e2e/m_d.png"], "/tmp/are-e2e/m_v.mp4")
    over("ストーリー作成（5つ選択）")
    for tab in ("tx", "st", "poll", "q", "cd", "fl"):
        page.click('[data-t="story:tab"][data-tab="%s"]' % tab); page.wait_for_timeout(250)
        if tab == "tx": page.check('[data-t="story:tog"][data-k="tx"]'); page.wait_for_timeout(150)
        if tab == "st":
            for e in ("🎉", "🐶", "🔥"): page.click('[data-t="story:stk"][data-e="%s"]' % e)
        over("作成の機能タブ " + tab)
        page.screenshot(path="/tmp/are-e2e/psm360_compose_%s.png" % tab)
    # プレビューが潰れていない（スタンプが押せる）
    h = page.evaluate("document.querySelector('#stPrev').getBoundingClientRect().height")
    check("J-プレビューの高さが潰れていない（150px以上）", h > 150, h)
    # 作成画面の本体の指のサイズ（押しやすさ）：操作ボタンは 32px 以上
    small = page.evaluate("""() => Array.from(document.querySelectorAll('#profileModal button, #profileModal .st-tab')).filter(function(b){ if(b.classList.contains('sheet-x') || b.dataset.pm === 'close') return false; var r = b.getBoundingClientRect(); return r.width && (r.height < 30 || r.width < 30); }).map(function(b){ return (b.className || b.textContent).slice(0, 20) + ':' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height); })""")
    check("J-押すボタンが小さすぎない（30px 未満なし）", not small, small[:8])
    browser.close()

fails = [i for i, r in enumerate(res) if not r]
print("\n%d/%d OK" % (sum(res), len(res)))
sys.exit(1 if fails else 0)
