import sys, json, os, tempfile
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from h import *
srv = ensure_server()
res=[]
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ")+n+((" : "+str(note)) if note else ""))
FX="""window.__fx.rpc.my_aibot_config=function(){ return {url:'https://script.google.com/macros/s/SHARED123/exec',token:'sharedtok'}; };"""
REPLY="# 旅行の計画\n## 予算\n| 項目 | 金額 |\n|---|---|\n| 航空券 | 45000 |\n| ホテル | 30000 |\n## 曲\nC4 D4 E4:2 R G4 C5:2"
LOGFILE="20261206_たろう_22222222.txt"
with sync_playwright() as p:
    browser, ctx, page, logs = new_page(p, width=420, height=900, extra_fx=FX)
    chats=[]; logcalls=[]
    CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
    def gas(r):
        if r.request.method=='OPTIONS': return r.fulfill(status=204,headers=CORS,body='')
        if not r.request.post_data: return r.fulfill(status=200,headers=CORS,content_type='application/json',body='{}')
        b=json.loads(r.request.post_data)
        if b.get('action')=='aiblog':
            logcalls.append(b); op=b.get('op')
            out={'ok':True,'saved':1}
            if op=='list': out={'ok':True,'files':[{'name':LOGFILE,'size':2048,'updated':1}],'total':1}
            if op=='read': out={'ok':True,'name':b['name'],'text':'[2026-12-06 22:00:00] 経路:cloud\nユーザー: こんにちは\nAI: やあ\n'}
            return r.fulfill(status=200,headers=CORS,content_type='application/json',body=json.dumps(out))
        if 'messages' in b: chats.append(b)
        else: return r.fulfill(status=200,headers=CORS,content_type='application/json',body='{}')
        r.fulfill(status=200,headers=CORS,content_type='application/json',body=json.dumps({'ok':True,'reply':REPLY}))
    ctx.route("https://script.google.com/**", gas)
    page.goto(BASE+"/chat.html"); page.wait_for_timeout(3500)
    page.evaluate("document.getElementById('hdrForce') && document.getElementById('hdrForce').remove()")
    # エンジンは オフ（ふつうの AI で こたえる）
    page.evaluate("localStorage.setItem('are_tomopee_local_v1', JSON.stringify({on:false,port:8787,token:''}))")
    page.reload(); page.wait_for_timeout(3000)
    page.evaluate("document.getElementById('hdrForce') && document.getElementById('hdrForce').remove()")
    page.evaluate("segSt.flags={other:null,show_users:true}; feat.isAdmin=false; aibotSyncEntrances()"); page.wait_for_timeout(500)
    page.evaluate("openAiBot()"); page.wait_for_timeout(600)
    check("ボタンの列が 出る", page.evaluate("!!document.getElementById('aibxBar')"))
    check("＋ボタンが ある（ショートカットは ＋の中）", page.locator('#aibxPlus').count()==1 and not page.is_visible('#aibxBar'))
    page.click('#aibxPlus'); page.wait_for_timeout(200); check("＋で ひらく", page.is_visible('#aibxBar'))
    t=page.inner_text('#aibxBar'); check("ことばの意味・読み方・相談の ボタン", all(w in t for w in ["ことばの意味","読み方","ちょっと相談","ファイルに","覚えさせる","記憶"]), t[:80])
    check("利用者への 保存の 明記が 出る（管理者以外）", '管理者が 見られるように' in page.inner_text('#aibxNotice'))
    check("はじめての人には 会話の 中にも 明記", '管理者が 見られるように' in page.inner_text('#aibLog'))
    check("管理者用ボタンは 出ない", '会話ログ' not in t)
    page.click('[data-k="mean"]'); v=page.input_value('#aibIn'); check("📖 で 「」 入りの ひな形", v=='「」の 意味を 教えて', v)
    check("カーソルが 「」の あいだ", page.evaluate("document.getElementById('aibIn').selectionStart")==1)
    # 送信 → system に そえ書き
    page.fill('#aibIn','エクセルで予算の表を作って'); page.click('#aibSend'); page.wait_for_timeout(1200)
    sysmsg=chats[-1]['system'] if chats else ''
    check("日常相談の そえ書きが system に 入る", '読みと' in sysmsg or '読み（ひらがな）' in sysmsg, sysmsg[-120:])
    check("system は 800文字 以内", len(sysmsg)<=800, len(sysmsg))
    check("エクセルと 言ったので ボタンが 出る", 'Excel' in page.inner_text('#aibLog'))
    # ダウンロード（Excel）
    with page.expect_download() as dl:
        page.click('#aibLog button[data-f="xlsx"]')
    d=dl.value; path=os.path.join(tempfile.gettempdir(),"aibx_"+d.suggested_filename); d.save_as(path)
    check("xlsx が ダウンロードされる", d.suggested_filename.endswith('.xlsx'), d.suggested_filename)
    try:
        import openpyxl; wb=openpyxl.load_workbook(path); ws=wb[wb.sheetnames[0]]
        check("xlsx に 表が 入っている", ws['A2'].value=='航空券' and ws['B2'].value==45000, [[c.value for c in r] for r in ws.iter_rows()][:3])
    except Exception as e: check("xlsx を 開けた", False, e)
    # 会話ログが GAS に とどく（管理者以外）
    page.wait_for_timeout(800)
    add=[b for b in logcalls if b.get('op')=='add']
    check("会話ログが GAS に 送られる", len(add)>=1 and add[-1]['entries'][-1]['u'].startswith('エクセル') and '航空券' in add[-1]['entries'][-1]['a'], add[-1] if add else None)
    check("ログに JWT・合言葉・名前が 付く", add and add[-1].get('jwt') and add[-1].get('token')=='sharedtok' and 'name' in add[-1])
    check("写真・ファイルの 中身は 含まない（文字の 項目だけ）", add and set(add[-1]['entries'][-1].keys())<={'t','u','a','path'})
    # ほかの 形式（ツールバーから）
    page.click('#aibxPlus'); page.click('[data-t="aibot:x-file"]'); page.wait_for_timeout(200)
    for fmt,ext in [("txt","txt"),("docx","docx"),("pptx","pptx"),("pdf","pdf"),("png","png"),("jpeg","jpg"),("webp","webp"),("mp3","mp3")]:
        page.select_option('#aibxFmt', fmt)
        with page.expect_download(timeout=60000) as dl:
            page.click('#aibxMk button[data-t="aibot:x-mk"]')
        d=dl.value; pth=os.path.join(tempfile.gettempdir(),"aibx_"+d.suggested_filename); d.save_as(pth)
        check(fmt+" が つくれる", d.suggested_filename.endswith("."+ext) and os.path.getsize(pth)>50, (d.suggested_filename, os.path.getsize(pth)))
        if fmt=="mp3":
            head=open(pth,'rb').read(3); check("mp3 の 中身（ID3/フレーム）", head==b'ID3' or head[:2]==b'\xff\xfb' or head[:1]==b'\xff', head)
        if fmt=="pdf": check("pdf の 先頭", open(pth,'rb').read(5)==b'%PDF-')
        if fmt=="png": check("png の 先頭", open(pth,'rb').read(4)==b'\x89PNG')
    page.select_option('#aibxFmt', 'mp4')
    with page.expect_download(timeout=120000) as dl:
        page.click('#aibxMk button[data-t="aibot:x-mk"]')
    d=dl.value; pth=os.path.join(tempfile.gettempdir(),"aibx_"+d.suggested_filename); d.save_as(pth)
    check("動画が つくれる（mp4 か webm）", d.suggested_filename.endswith((".mp4",".webm")) and os.path.getsize(pth)>2000, (d.suggested_filename, os.path.getsize(pth)))
    # 記憶（ふつうの AI）
    page.fill('#aibIn','好きな色は青って覚えて'); page.click('#aibSend'); page.wait_for_timeout(500)
    n_chat=len(chats)
    check("「覚えて」は AI に 送らず 確認が 出る", '保存しますか' in page.inner_text('#aibLog'))
    page.click('#aibLog button:has-text("保存する")'); page.wait_for_timeout(300)
    check("保存できた", '保存しました' in page.inner_text('#aibLog'))
    check("この端末にだけ 保存（localStorage）", page.evaluate("Object.keys(localStorage).some(k=>k.startsWith('are_aibot_mem_') && localStorage.getItem(k).includes('好きな色は青'))"))
    page.fill('#aibIn','qzxjkw 私の好きな色は？'); page.click('#aibSend'); page.wait_for_timeout(1000)
    check("覚えさせたことが system に そえられる", '好きな色は青' in chats[-1]['system'], chats[-1]['system'][-160:])
    check("system は 800文字 以内（記憶つき）", len(chats[-1]['system'])<=800)
    check("覚えるだけの 会話は GAS(AI) を 呼ばない", len([c for c in chats])==n_chat+1)
    page.click('#aibxPlus'); page.click('[data-t="aibot:x-memlist"]'); page.wait_for_timeout(300)
    check("記憶の 画面に 出る", '好きな色は青' in page.inner_text('body'))
    page.click('[data-t="aibot:x-memdel"]'); page.wait_for_timeout(300)
    check("消せる", page.evaluate("JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('are_aibot_mem_'))||'null')||'[]').length")==0)
    # 管理者：ログは 保存しない／閲覧できる
    page.evaluate("feat.isAdmin=true; aibRenderMain()"); page.wait_for_timeout(500)
    before=len([b for b in logcalls if b.get('op')=='add'])
    page.fill('#aibIn','管理者のひとりごと'); page.click('#aibSend'); page.wait_for_timeout(1200)
    check("管理者の会話は ログを 送らない", len([b for b in logcalls if b.get('op')=='add'])==before)
    check("管理者には 保存の 明記が 出ない", page.evaluate("!document.getElementById('aibxNotice')"))
    page.click('#aibxPlus'); check("管理者には 会話ログの ボタンが 出る", '会話ログ' in page.inner_text('#aibxBar'))
    page.click('[data-t="aibot:x-logs"]'); page.wait_for_timeout(800)
    check("会話ログの 一覧", LOGFILE in page.inner_text('body'))
    page.click('[data-t="aibot:x-logread"]'); page.wait_for_timeout(600)
    check("会話ログを 読める", 'ユーザー: こんにちは' in page.inner_text('body'))
    with page.expect_download() as dl:
        page.click('[data-t="aibot:x-logsave"]')
    check("txt で 保存できる", dl.value.suggested_filename==LOGFILE)
    page.once("dialog", lambda d: d.accept())
    page.click('[data-t="aibot:x-logdel"]'); page.wait_for_timeout(800)
    check("ごみ箱へ（trash）の 命令が 送られる", any(b.get('op')=='trash' for b in logcalls))
    errs=[l for l in logs if l[0]=='pageerror']; check("ページの エラーなし", not errs, errs[:2])
    browser.close()
print(sum(res),'/',len(res))
sys.exit(0 if all(res) else 1)
