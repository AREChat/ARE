#!/usr/bin/env python3
"""ドリーム・フロンティア：コスモクルーズ（3分／5分・かけらあつめ／たまごとどけ の 4パターン。ほしのたまごを とうごう）の 試験（100シーンの プールから ランダム）。
  GAME_SRC=/…/game python3 tools/e2e/df_cosmo_test.py
  ・100シーン×6せりふ・とくべつな せりふ56こ・声ファイル656こ が ぜんぶ ある／なまえが かぶらない
  ・コスモ＝3シーン180びょう／たまご＝5シーン300びょう＋たまごが われる／ごほうび／ずかんに のる
  ・まいかい ちがう シーン（まえの ライドの シーンを さける／まだの シーンを えらびやすい）
  ・うごく ものの ざひょうが NaN に ならない／字幕が でる／声が かさならない／手うごき／Esc で おりる"""
import os, subprocess, sys, time, datetime
from playwright.sync_api import sync_playwright
GAME = os.environ.get("GAME_SRC", os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","..","..","game"))); PORT = 8779
BASE = f"http://127.0.0.1:{PORT}/dream-frontier/index.html"
ok = ng = 0
def check(c, m):
    global ok, ng
    if c: ok += 1
    else: ng += 1; print("NG:", m)
def ms(y, mo, d, h):
    return int(datetime.datetime(y, mo, d, h, tzinfo=datetime.timezone(datetime.timedelta(hours=9))).timestamp() * 1000)
INIT = """(function(){ const R=Date, base=%d, t0=R.now(); class D extends R{ constructor(...a){ if(a.length===0) super(base+(R.now()-t0)); else super(...a);} static now(){ return base+(R.now()-t0); } } window.Date=D; try{localStorage.setItem('are_gtips_off','1');}catch(e){}})();""" % ms(2026, 12, 3, 7)
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1", "--directory", GAME], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
RUN = """(o)=>{ const d=window.__df, g=d.game; if(g.ride) g.endRide(true,true); g.mode='walk'; g.sv.coins=999; g._noQueue=true; g._noBoard=true; g.setAuto(!!o.auto); g._cs3Pick=o.picks||null; g._cosPat=o.pat||'c3'; g.board(d.att.find(a=>a.id===o.id));
  const inp={mx:0,my:0,lx:0,ly:0,act:false,act2:false,esc:false,run:false}; const R=g.ride; if(!R) return {err:'start'}; const c0=g.sv.coins, ids=R.ids.slice();
  let steps=0, maxD=0, bad=0, caps=0, hatch=null, t0=g.t, kinds=[], si=-1; while(g.mode==='ride' && steps<9000){ g.update(.05, inp); steps++; const r=g.ride; if(!r) break; if(r.cap && g.t<r.cap.until) caps++; if(r.si!==si){ si=r.si; kinds.push(r.S.kind); } if(r.hatched && hatch===null) hatch=+(g.t-t0).toFixed(1);
    if(steps%8===0 && g.mode==='ride'){ const D=g.dyn(g.t); maxD=Math.max(maxD,D.length); for(const q of D){ for(const k of ['x','y','z']) if(q[k]!==undefined && !isFinite(q[k])) bad++; } const c=g.camera ? g.camera() : null; if(c && (c.eye.some(v=>!isFinite(v)) || !isFinite(c.yaw) || !isFinite(c.pitch))) bad++; } }
  return {ids, steps, dur:+(g.t-t0).toFixed(1), maxD, bad, caps, hatch, kinds, mode:g.mode, gain:g.sv.coins-c0, seen:(g.sv.cs3Seen.split('1').length-1), last:g.sv.cs3Last, stamp:!!g.sv.stamps.cosmo, stampEgg:!!g.sv.stamps.egg}; }"""
try:
    with sync_playwright() as p:
        br = p.chromium.launch(); ctx = br.new_context(timezone_id="Asia/Tokyo"); ctx.add_init_script(INIT); pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(BASE); time.sleep(2); pg.evaluate("document.getElementById('startBtn').click()"); time.sleep(1.5)
        D = pg.evaluate("""import('./js/df-x-cosmo-scenes.js').then(m=>{ const S=m.CS3.S, X=m.CS3.X, f=[]; S.forEach((r,i)=>r[3].forEach((L,k)=>f.push('cs3_'+String(i).padStart(3,'0')+'_'+k))); Object.keys(X).forEach(k=>f.push('cs3_x_'+k)); return {n:S.length, names:new Set(S.map(r=>r[0])).size, six:S.every(r=>r[3].length===6), x:Object.keys(X).length, f}; })""")
        check(D["n"] >= 100 and D["names"] >= 100 and D["six"], f"100シーン以上×6せりふ・なまえは100以上（増えてよい） {D['n']}/{D['names']}")
        check(D["x"] == 56 and len(D["f"]) >= 656, f"とくべつな せりふ {D['x']} 声 {len(D['f'])}")
        miss = [k for k in D["f"] if not os.path.exists(f"{GAME}/dream-frontier/voice/{k}.mp3") or os.path.getsize(f"{GAME}/dream-frontier/voice/{k}.mp3") < 3000]
        check(not miss, f"声ファイルが ない: {miss[:5]}")
        t0 = time.time()
        pg.evaluate("(()=>{ const g=window.__df.game; g.sv.cs3Seen=null; g.sv.cs3Last=[]; g.sv.cs3All=0; })()")
        c1 = pg.evaluate(RUN, {"id": "cosmo", "auto": False})
        check(not c1.get("err") and len(c1["ids"]) == 3 and len(set(c1["ids"])) == 3, f"コスモ：3シーン {c1}")
        check(c1["mode"] in ("walk", "dismount") and 180 <= c1["dur"] <= 186, f"コスモは 3分 {c1['dur']}")
        check(c1["bad"] == 0 and c1["maxD"] < 3000 and c1["maxD"] > 20, f"コスモ：うごく もの {c1['maxD']} / NaN {c1['bad']}")
        check(c1["caps"] > 300, f"コスモ：字幕が すくない {c1['caps']}")
        check(c1["seen"] == 3 and c1["last"] == c1["ids"] and c1["stamp"], f"コスモ：きろく {c1}")
        c1b = pg.evaluate(RUN, {"id": "cosmo", "auto": True})
        check(not (set(c1["ids"]) & set(c1b["ids"])), f"まえの ライドの シーンが また でた {c1['ids']} {c1b['ids']}")
        c2 = pg.evaluate(RUN, {"id": "cosmo", "pat": "e5", "auto": True})
        check(len(c2["ids"]) == 5 and len(set(c2["ids"])) == 5 and 300 <= c2["dur"] <= 306, f"たまご：5シーン・5分 {c2}")
        check(c2["hatch"] and 240 < c2["hatch"] < 296, f"たまごが われる じこく {c2['hatch']}")
        check(c2["bad"] == 0 and c2["caps"] > 500 and c2["stamp"], f"たまご：{c2}")
        # 20しゅの かたち ぜんぶ（20シーン＝7ライド）
        kinds = set()
        for g in range(0, 100, 3 if os.environ.get("FULL") else 18):
            r = pg.evaluate(RUN, {"id": "cosmo", "auto": True, "picks": [g, (g + 1) % 100, (g + 2) % 100]}); kinds |= set(r["kinds"]); check(r["bad"] == 0 and r["mode"] in ("walk", "dismount"), f"スモーク {g}: {r['bad']} {r['mode']}")
        # 100シーン コンプリート +150
        pg.evaluate("(()=>{ const g=window.__df.game; g.sv.cs3Seen='1'.repeat(99)+'0'; g.sv.cs3All=0; })()")
        c3 = pg.evaluate(RUN, {"id": "cosmo", "auto": True, "picks": [99, 0, 1]})
        check(c3["gain"] >= 150 - 25, f"コンプリート +150 {c3['gain']}")
        seq = pg.evaluate("""(()=>{ const d=window.__df, g=d.game, out=[]; g.sv.cs3Seen=null; g.sv.cs3Last=[]; for(let i=0;i<40;i++){ g._cs3Pick=null; if(g.ride) g.endRide(true,true); g.mode='walk'; g.sv.coins=999; g._noQueue=true; g._noBoard=true; g.board(d.att.find(a=>a.id==='cosmo')); out.push(g.ride.ids.slice()); g.sv.cs3Last=g.ride.ids.slice(); } g.endRide(true,true); return out; })()""")
        check(all(not (set(seq[i]) & set(seq[i + 1])) for i in range(len(seq) - 1)), "つづけて おなじ シーンが でた")
        check(len({x for s in seq for x in s}) >= 50, f"ばらつきが すくない {len({x for s in seq for x in s})}")
        # 手うごき＋Esc
        r = pg.evaluate("""(()=>{ const d=window.__df, g=d.game; g.mode='walk'; g.setAuto(false); g._cs3Pick=[20,21,22]; g.sv.coins=999; g._noQueue=true; g._noBoard=true; g.board(d.att.find(a=>a.id==='cosmo')); const inp={mx:0,my:0,lx:0,ly:0,act:false,act2:false,esc:false,run:false}; const R=g.ride;
          for(let i=0;i<40;i++) g.update(.05,inp); inp.mx=1; for(let i=0;i<60;i++) g.update(.05,inp); const px=R.px; inp.mx=0; inp.my=1; for(let i=0;i<60;i++) g.update(.05,inp); const py=R.py; inp.my=0; inp.act=true; g.update(.05,inp); const bo=R.boost; inp.act=false;
          const before={cap:!!document.getElementById('dfCap'), body:document.body.classList.contains('x-cosmo'), mode:g.mode}; inp.esc=true; g.update(.05,inp); inp.esc=false; g.update(.05,inp);
          return {px,py,bo,before, after:{body:document.body.classList.contains('x-cosmo'), mode:g.mode, ride:!!g.ride, xh:document.querySelectorAll('.xh').length}}; })()""")
        check(r["px"] > 6.5 and r["py"] > 3.3 and r["bo"] > 0, f"手うごき {r}")
        check(r["before"]["body"] and r["before"]["mode"] == "ride", f"のっている あいだの ようす {r}")
        check(r["after"]["mode"] in ("walk", "dismount") and not r["after"]["body"] and not r["after"]["ride"] and r["after"]["xh"] == 0, f"Esc の あとしまつ {r}")
        check(len(kinds) == 20 or not os.environ.get("FULL"), f"かたち {len(kinds)}")
        print(f"  コスモ {c1['dur']}びょう／たまご {c2['dur']}びょう（われる {c2['hatch']}）／かたち {len(kinds)}しゅ／{time.time()-t0:.0f}びょう")
        check(not errs, f"ページの エラー: {errs[:3]}")
        br.close()
finally:
    srv.terminate()
print(f"cosmo: ○ {ok} / × {ng}")
sys.exit(1 if ng else 0)
