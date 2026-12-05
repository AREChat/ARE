# 投稿の「👍 いいね（N）」：自分の投稿で、いいねが1つ以上あるときだけ出る／押すと、押した人の一覧／他人の投稿には出ない
import sys
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from psm_common import *

with sync_playwright() as p:
    browser, ctx, page, logs = new_page(p, width=420, height=860, extra_fx=EXTRA)
    page.goto(BASE + "/chat.html"); page.wait_for_selector("#roomList"); page.wait_for_timeout(1200)
    page.evaluate(STUB)
    page.add_style_tag(content=".nf-pop,#pushBar,.nf-wrap{display:none!important}")
    page.evaluate("""() => {
      const t = window.__fx.tables; const mine = t.posts.find(x => x.author_id === 'u-me'); const other = t.posts.find(x => x.author_id !== 'u-me');
      window.__ids = {mine: mine && mine.id, other: other && other.id};
      t.profiles = (t.profiles || []).concat([{id:'u-a', display_name:'あおい'}, {id:'u-b', display_name:'べに'}]);
      t.post_reactions = [{post_id: mine.id, user_id:'u-a', reaction:'👍'}, {post_id: mine.id, user_id:'u-b', reaction:'❤️'}];
      if(other) t.post_reactions.push({post_id: other.id, user_id:'u-a', reaction:'👍'});
    }""")
    ids = page.evaluate("() => window.__ids")
    check("0 テスト用の投稿（自分・他人）がある", ids["mine"] and ids["other"], ids)
    page.click('.rail-btn[data-tab="posts"]'); page.wait_for_timeout(1500)
    btn = page.locator('[data-postlikes="%s"]' % ids["mine"])
    check("1 自分の投稿に、いいね（2つ）があるので「いいね」ボタンが出る", btn.count() == 1 and "2" in btn.inner_text(), btn.inner_text() if btn.count() else "")
    check("2 他人の投稿には「いいね」ボタンが出ない（いいねが付いていても）", page.locator('[data-postlikes="%s"]' % ids["other"]).count() == 0)
    btn.scroll_into_view_if_needed(); btn.click(); page.wait_for_timeout(800)
    txt = page.inner_text("#profileSheet")
    check("3 押すと、押した人の名前が見える（あおい・べに）", "あおい" in txt and "べに" in txt, txt[:120])
    check("4 それぞれの絵文字（👍・❤）も見える", "👍" in txt and "❤" in txt)
    page.click('[data-pm="close"]'); page.wait_for_timeout(300)
    page.evaluate("(id) => { window.__fx.tables.post_reactions = window.__fx.tables.post_reactions.filter(r => r.post_id !== id); }", ids["mine"])
    page.evaluate("() => loadPosts(true)"); page.wait_for_timeout(1500)
    check("5 いいねが0になると、ボタンが消える", page.locator('[data-postlikes="%s"]' % ids["mine"]).count() == 0)
    check("6 ページの エラーが 出ない", not [l for l in logs if l[0] == "pageerror"], logs[:2])
    browser.close()
fails = [i for i, r in enumerate(res) if not r]
print("\n%d/%d OK" % (sum(res), len(res)))
sys.exit(1 if fails else 0)
