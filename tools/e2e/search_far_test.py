# メッセージ検索：読み込み範囲（新しい500件）より古いメッセージでも、候補を押すと その文面までたどり着く
import sys
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
exec(open("call_test.py").read().split("with sync_playwright() as p:")[0])
# 700件のメッセージ（m0 が いちばん古い）を、gte・order・limit を守る小さな偽テーブルで返す
EXTRA = """
(function(){
  const rows=[]; for(let i=0;i<700;i++) rows.push({id:'m'+i,room_id:'r1',sender_id:i%2?'u-me':'u1',content:'text:本文'+i,created_at:new Date(Date.UTC(2026,9,1)+i*3600000).toISOString(),edited_at:null});
  window.__allMsgs=rows; window.__q=[];
  const orig=window.__fx;
  window.__fx.rpc.search_messages=()=>[{room_id:'r1',message_id:'m3',sender_name:'テスト',created_at:rows[3].created_at,snippet:'本文3'}];
  window.__patchMsgs=function(){
    const c=requireClient(), of=c.from.bind(c);
    c.from=function(t){
      if(t!=='messages') return of(t);
      const st={gte:null,eq:{},limit:1e9,desc:false,single:false};
      const api={select(){return api;},eq(k,v){st.eq[k]=v;return api;},gte(k,v){st.gte=v;return api;},order(k,o){st.desc=o&&o.ascending===false;return api;},limit(n){st.limit=n;return api;},maybeSingle(){st.single=true;return api;},
        then(res,rej){ let r=rows.filter(x=>(!st.eq.room_id||x.room_id===st.eq.room_id)&&(!st.eq.id||x.id===st.eq.id)&&(!st.gte||x.created_at>=st.gte));
          r.sort((a,b)=>st.desc?(a.created_at<b.created_at?1:-1):(a.created_at<b.created_at?-1:1)); r=r.slice(0,st.limit); window.__q.push({gte:st.gte,limit:st.limit});
          return Promise.resolve({data:st.single?(r[0]||null):r,error:null}).then(res,rej); }};
      return api; };
  };
})();
"""
with sync_playwright() as p:
    b = p.chromium.launch(args=ARGS)
    ctx, pg, lg = mkpage(b, "u-me", EXTRA)
    pg.goto(BASE + "/chat.html"); pg.wait_for_selector("#roomList"); pg.wait_for_timeout(1200)
    pg.evaluate("()=>window.__patchMsgs()")
    pg.click('[data-room-id="r1"]'); pg.wait_for_timeout(1000)
    n0 = pg.evaluate("()=>document.querySelectorAll('#messages article[data-mid]').length")
    check("1 はじめは 新しい500件だけ読み込まれ、m3 は画面にない", n0 == 500 and pg.evaluate("()=>!document.querySelector('article[data-mid=\"m3\"]')"), n0)
    pg.evaluate("()=>{document.getElementById('searchBtn').click()}"); pg.wait_for_timeout(300)
    pg.fill("#srQuery", "本文3"); pg.wait_for_timeout(1200)
    pg.click(".sr-item"); pg.wait_for_timeout(1800)
    r = pg.evaluate("()=>({has:!!document.querySelector('article[data-mid=\"m3\"]'), flash:!!document.querySelector('article[data-mid=\"m3\"].flash'), n:document.querySelectorAll('#messages article[data-mid]').length, last:!!document.querySelector('article[data-mid=\"m699\"]'), q:window.__q.slice(-2)})")
    check("2 候補を押すと、古い m3 まで読み込んで画面に出す（光る）", r["has"] and r["flash"], r)
    check("3 いまの分（m699）までつながっている", r["last"], r)
    pg.evaluate("()=>loadMessages(false,true)"); pg.wait_for_timeout(600)
    check("4 そのあとの更新でも、m3 が消えない", pg.evaluate("()=>!!document.querySelector('article[data-mid=\"m3\"]')"))
    pg.evaluate("()=>{selectRoom(state.rooms.find(r=>r.id==='r1'))}"); pg.wait_for_timeout(1200)
    check("5 チャットを開き直すと、また新しい500件に もどる", pg.evaluate("()=>document.querySelectorAll('#messages article[data-mid]').length") == 500)
    errs = [x for x in lg if x[0] == "pageerror"]
    check("6 ページのエラーなし", not errs, errs[:2])
    ctx.close(); b.close()
print("\n検索テスト %d / %d" % (sum(res), len(res))); sys.exit(0 if all(res) else 1)
