# 長い文（最大4000字）が、そのままの長さで送信に出ていくか。（以前は 出力を見るだけで、合否が無かった）
import sys, json
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
exec(open("call_test.py").read().split("with sync_playwright() as p:")[0])
res = []
cases = (("A あ×4000", "あ" * 4000), ("B 4000字(改行・引用符・絵文字つき)", (("行1 \"引用\" 😀\n") * 400)[:4000]), ("C 日本語3000字", "日本語の長い文章です。" * 300), ("D 4001字は4000字で切られる", "あ" * 4001))
for mobile in (False, True):
  for label, txt in cases:
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx, pg, lg = mkpage(b, "u-me", "", mobile=mobile)
        pg.goto(BASE + "/chat.html"); pg.wait_for_selector("#roomList"); pg.wait_for_timeout(1200)
        pg.click('[data-room-id="r1"]'); pg.wait_for_timeout(1200)
        # 送信の通信を横から見る（メッセージ追加の通信の本文の長さ）
        pg.evaluate("""() => { window.__sent = []; const o = window.sendRpcContent; window.sendRpcContent = function(room, content){ window.__sent.push(String(content)); return o.apply(this, arguments); }; }""")
        pg.fill("#messageInput", txt[:4000] if len(txt) <= 4000 else txt); pg.wait_for_timeout(300)
        st = pg.evaluate("()=>[document.getElementById('charCount').textContent, document.getElementById('sendButton').disabled]")
        pg.evaluate("()=>document.getElementById('sendButton').click()"); pg.wait_for_timeout(1500)
        sent = pg.evaluate("()=>window.__sent")
        inp = pg.evaluate("()=>document.getElementById('messageInput').value.length")
        pe = [x for x in lg if x[0] == "pageerror"][:2]
        if len(txt) > 4000:
            ok = all(len(json.loads(x).get('text', '')) <= 4000 for x in sent) and st[0] == '4000' and not pe
        else:
            # 本文のどこかに、入力した文字数ぶんの文章がそのまま入っている（切れていない）
            ok = any(len(s) >= len(json.dumps(txt, ensure_ascii=False)) - 2 and json.loads(s).get('text') == txt for s in sent) and inp == 0 and not pe
        res.append(ok); print("OK " if ok else "NG ", label, "スマホ" if mobile else "PC", "文字数表示/ボタン無効", st, "送信の通信", [len(s) for s in sent][:2], "送信後の入力欄", inp, pe)
        pg.wait_for_timeout(300)
        try: pg.unroute_all(behavior="ignoreErrors")
        except Exception: pass
        b.close()
print("\n%d/%d OK" % (sum(res), len(res))); sys.exit(0 if all(res) else 1)
