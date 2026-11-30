# 投稿・ストーリーの複数メディア系テストで共有する道具（フェイクの Supabase データ・補助関数）
import sys, json, base64, re
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from h import *
srv = ensure_server()
res = []
def check(n, ok, note=""):
    res.append(bool(ok)); print(("OK  " if ok else "NG  ") + n + ((" : " + str(note)[:240]) if note else ""))
try:
    from PIL import Image, ImageDraw
    im = Image.new("RGB", (640, 480)); d = ImageDraw.Draw(im)
    for y in range(480): d.line([(0, y), (640, y)], fill=(40 + y // 3, 90, 200 - y // 4))
    d.ellipse([220, 140, 420, 340], fill=(250, 220, 90)); im.save("/tmp/are-e2e/photo.png")
    BIGPNG = open("/tmp/are-e2e/photo.png", "rb").read()
except Exception:
    BIGPNG = None
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==")
import os
os.makedirs("/tmp/are-e2e", exist_ok=True)
for n in ("a", "b", "c", "d"):
    open("/tmp/are-e2e/m_%s.png" % n, "wb").write(PNG)
open("/tmp/are-e2e/m_v.mp4", "wb").write(b"\0" * 5000)
IMG = "data:image/png;base64," + base64.b64encode(PNG).decode()
FUT = "2099-01-01T00:00:00Z"
EXTRA = """
window.__fx.signUrl = function(p){ return 'https://x.supabase.co/m/' + p; };
window.__fx.tables.posts = [
 {id:'p1', author_id:'u1', body:'POSTBODY-1', image_path:'u1/a.jpg', media_extra:['u1/b.jpg','u1/c.mp4'], edited_at:null, created_at:'2026-10-31T00:30:00Z', deleted_at:null, visibility:'public'},
 {id:'p2', author_id:'u-me', body:'POSTBODY-2', image_path:'u-me/x.jpg', media_extra:['u-me/y.jpg'], edited_at:'2026-10-31T02:00:00Z', created_at:'2026-10-31T01:30:00Z', deleted_at:null, visibility:'followers'},
 {id:'p3', author_id:'u-me', body:'POSTBODY-3', image_path:null, media_extra:[], edited_at:null, created_at:'2026-10-31T01:00:00Z', deleted_at:null, visibility:'public'}
];
window.__fx.tables.stories = [
 {id:'s1', user_id:'u3', body:'STORYBODY-1', image_path:'u3/a.jpg', media_extra:['u3/b.jpg','u3/c.jpg'], bg:'blue', created_at:'2026-11-30T00:00:00Z', expires_at:'FUT',
  meta:{tx:{f:'serif',c:'yellow',s:3,p:'top',b:1}, st:[{e:'🔥',x:20,y:30,z:3},{e:'<b>x</b>',x:50,y:50,z:2}], poll:{q:'POLLQ',a:'POLLA',b:'POLLB'}, q:{t:'ASKQ'}, cd:{t:'CDTITLE',at:'2099-01-01T00:00:00.000Z'}, fl:'sepia'}},
 {id:'s2', user_id:'u-me', body:'STORYBODY-2', image_path:'u-me/z.jpg', media_extra:['u-me/w.jpg'], bg:'pink', created_at:'2026-11-30T00:10:00Z', expires_at:'FUT',
  meta:{poll:{q:'MYPOLL',a:'MA',b:'MB'}, q:{t:'MYASK'}}}
];
window.__fx.tables.scheduled_posts = []; window.__fx.tables.scheduled_stories = [];
window.__act = []; window.__rp = [];
window.__fx.rpc.my_access = function(){ return {points: 120, admin:false, trial_active:true, trial_ends:'2099-01-01T00:00:00Z', streak:1}; };
window.__fx.rpc.claim_daily_bonus = function(){ return {gained: 10, points: 130, streak: 2}; };
window.__fx.rpc.is_current_user_admin = function(){ return false; };
window.__fx.rpc.create_post_media = function(a){ window.__rp.push(['create_post_media', a]); window.__fx.tables.posts.unshift({id:'pn'+window.__rp.length, author_id:'u-me', body:a.p_body, image_path:a.p_paths[0]||null, media_extra:a.p_paths.slice(1), edited_at:null, created_at:new Date().toISOString(), deleted_at:null, visibility:a.p_visibility}); return 'pn'; };
window.__fx.rpc.schedule_post_media = function(a){ window.__rp.push(['schedule_post_media', a]); return 'sp1'; };
window.__fx.rpc.edit_my_post = function(a){ window.__rp.push(['edit_my_post', a]); var p = window.__fx.tables.posts.find(function(x){return x.id===a.p_post_id;}); var old=[p.image_path].concat(p.media_extra||[]).filter(Boolean); var nw = a.p_paths||old; p.body=a.p_body; p.visibility=a.p_visibility; p.edited_at=new Date().toISOString(); p.image_path=nw[0]||null; p.media_extra=nw.slice(1); return old.filter(function(o){return nw.indexOf(o)<0;}); };
window.__fx.rpc.delete_my_post = function(a){ window.__rp.push(['delete_my_post', a]); var p = window.__fx.tables.posts.find(function(x){return x.id===a.p_post_id;}); window.__fx.tables.posts = window.__fx.tables.posts.filter(function(x){return x!==p;}); return p.image_path; };
window.__sn = 0;
window.__fx.rpc.create_story_media = function(a){ window.__rp.push(['create_story_media', a]); var nid = 'sn' + (++window.__sn); window.__fx.tables.stories.push({id:nid, user_id:'u-me', body:a.p_body, image_path:a.p_paths[0]||null, media_extra:a.p_paths.slice(1), bg:a.p_bg, meta:a.p_meta, created_at:new Date().toISOString(), expires_at:'FUT'}); return nid; };
window.__fx.rpc.schedule_story_media = function(a){ window.__rp.push(['schedule_story_media', a]); return 'ss1'; };
window.__fx.rpc.ack_story_local_save = function(){ return null; };
window.__fx.rpc.delete_story = function(a){ window.__rp.push(['delete_story', a]); var s = window.__fx.tables.stories.find(function(x){return x.id===a.p_id;}); window.__fx.tables.stories = window.__fx.tables.stories.filter(function(x){return x!==s;}); return s.image_path; };
window.__fx.rpc.story_act = function(a){ window.__act.push([a.p_story_id, a.p_kind, a.p_value]); return null; };
window.__fx.rpc.story_summary = function(a){ var out=[]; (a.p_ids||[]).forEach(function(id){ if(id==='s2'){ out.push({story_id:id,kind:'view',value:'',n:2,mine:false}); out.push({story_id:id,kind:'react',value:'❤️',n:1,mine:false}); out.push({story_id:id,kind:'vote',value:'a',n:1,mine:false}); }
   if(id==='s1'){ out.push({story_id:id,kind:'react',value:'🔥',n:3,mine:false}); out.push({story_id:id,kind:'vote',value:'b',n:2,mine:false}); } }); return out; };
window.__fx.rpc.story_owner_detail = function(a){ window.__rp.push(['story_owner_detail', a]); return [{kind:'view',user_id:'u1',value:'',created_at:'2026-11-30T01:00:00Z'},{kind:'view',user_id:'u2',value:'',created_at:'2026-11-30T01:05:00Z'},{kind:'react',user_id:'u1',value:'❤️',created_at:'2026-11-30T01:01:00Z'},{kind:'vote',user_id:'u2',value:'a',created_at:'2026-11-30T01:06:00Z'},{kind:'answer',user_id:'u1',value:'ANSWER-TEXT',created_at:'2026-11-30T01:02:00Z'}]; };
window.uploadVideoWithProgress = null;
""".replace("IMGURL", IMG).replace("FUT", FUT)
STUB = """
window.uploadVideoWithProgress = async function(client, path, file){ window.__uploads.push({path:path, type:file.type, size:file.size, video:true}); return {error:null}; };
window.getVideoDuration = async function(){ return 10; };
"""
def calls(page, name):
    return page.evaluate("(n) => window.__rp.filter(function(x){return x[0]===n;}).map(function(x){return x[1];})", name)
def toast(page): return page.evaluate("() => (document.getElementById('toast')||{}).textContent || ''")
def sheet_text(page): return page.evaluate("() => document.getElementById('profileModal').innerText")

