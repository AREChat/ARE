// 未読の催促（chat-nag.js）の確認：強さ・音の大きさ・5分ごとの催促・対象外（管理者・家庭）・しずかモード・バイブ
const fs=require('fs'),vm=require('vm'),path=require('path');
function mk(opts={}){
  const log={osc:[],vib:[],pops:[],notes:[],timers:[]};
  const now={t:Date.parse('2026-12-09T00:00:00Z')};
  const DateStub=class extends Date{constructor(...a){a.length?super(...a):super(now.t)} static now(){return now.t}};
  const ctx={console,Math,JSON,Object,Array,Number,String,isNaN,Date:DateStub,
    state:{user:{id:'u1'}}, feat:{unread:opts.unread||{r1:1}, timers:log.timers}, nf:{oldest:opts.oldest||''},
    alMuted:()=>!!opts.muted, nfTotal:()=>Object.values(ctx.feat.unread).reduce((a,b)=>a+b,0),
    quietActive:()=>!!opts.quiet, alVibOn:()=>opts.vib!==false,
    alCtx:()=>({state:'running',currentTime:0,destination:{},resume(){return Promise.resolve()},
      createOscillator:()=>{const o={type:'',frequency:{value:0},connect(){},start(){},stop(){}};log.osc.push(o);return o},
      createGain:()=>({gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}})}),
    alPopup:(t,b,c,ms)=>log.pops.push({t,b,ms}), nfOpenRoom(){}, pushState:()=>opts.pushOn?'on':'off',
    navigator:{vibrate:(p)=>{log.vib.push(p);return true},serviceWorker:{addEventListener(){}}},
    document:{hidden:!!opts.hidden}, window:{focus(){}},
    Notification:Object.assign(function(t,o){log.notes.push({t,o});this.close=()=>{}},{permission:'granted'}),
    setInterval:(f,ms)=>1};
  ctx.window.Notification=ctx.Notification;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','chat-nag.js'),'utf8'),ctx);
  return {ctx,log,now,run:(c)=>vm.runInContext(c,ctx)};
}
let ok=0,ng=0;const t=(n,c)=>{c?ok++:(ng++,console.log('NG',n))};
let A=mk();
const L=(n,d)=>A.run(`nagLevel(${n},${d})`);
t('未読0は強さ0',L(0,30)===0);
t('件数で強くなる',L(1,0)===1&&L(2,0)===1&&L(3,0)===2&&L(6,0)===3&&L(10,0)===4&&L(20,0)===5);
t('日数で強くなる',L(1,1)===1&&L(1,2)===2&&L(1,4)===3&&L(1,7)===4&&L(1,14)===5);
t('強いほうが選ばれる',L(25,0)===5&&L(1,20)===5&&L(3,7)===4);
// 音の大きさ
const G=(unread,days)=>{const m=mk({unread,oldest:days==null?'':new Date(Date.parse('2026-12-09T00:00:00Z')-days*86400000).toISOString()});return m.run('nagGain()')};
t('未読1件は いつもの0.16',G({r:1},0)===0.16);
t('だんだん大きくなる',G({r:1},0)<G({r:3},0)&&G({r:3},0)<G({r:6},0)&&G({r:6},0)<G({r:10},0)&&G({r:10},0)<G({r:20},0));
t('20件以上は 最大(1.0)',G({r:20},0)===1.0&&G({r:1},20)===1.0);
t('日数でも 大きくなる',G({r:1},0)<G({r:1},3)&&G({r:1},3)<G({r:1},8));
t('未読なしは 0.16',G({},10)===0.16);
// 対象外
const M=mk({muted:true,unread:{r:30},oldest:'2020-01-01T00:00:00Z'});
t('管理者・家庭は対象外',M.run('nagOn()')===false&&M.run('nagGain()')===0.16&&M.run('nagFire(false)')===false&&M.log.pops.length===0&&M.log.osc.length===0);
// 催促：1週間をこえたら
const day=86400000;
let B=mk({unread:{r:2},oldest:new Date(Date.parse('2026-12-09T00:00:00Z')-6*day).toISOString()});
t('6日なら 催促しない',B.run('nagFire(false)')===false);
B=mk({unread:{r:2},oldest:new Date(Date.parse('2026-12-09T00:00:00Z')-8*day).toISOString()});
B.run('nag.lastAt=0');
t('8日なら 催促する',B.run('nagFire(false)')===true);
t('ポップアップの文',B.log.pops.length===1&&B.log.pops[0].t.includes('未読件数があります')&&B.log.pops[0].b.includes('今すぐ確認しましょう'));
t('バイブ（強）',B.log.vib.length===1&&B.log.vib[0].length===9&&B.log.vib[0][0]>=800);
t('通知音・着信音・アラーム音を ぜんぶ鳴らす',B.log.osc.length>=2+12+1+12);
t('波形：通知音(sine)・着信音(square/triangle)・アラーム(sine)',['sine','square','triangle'].every(w=>B.log.osc.some(o=>o.type===w)));
t('5分たたないうちは 重ねない',B.run('nagFire(false)')===false);
B.now.t+=4*60*1000; t('4分では まだ',B.run('nagFire(false)')===false);
B.now.t+=61*1000; t('5分すぎたら また出す',B.run('nagFire(false)')===true&&B.log.pops.length===2);
// 読んだら とまる
B.ctx.feat.unread={}; B.now.t+=10*60*1000; t('読んだら（未読0）とまる',B.run('nagFire(false)')===false&&B.log.pops.length===2);
// しずかモード
const Q=mk({quiet:true,unread:{r:2},oldest:'2020-01-01T00:00:00Z'}); Q.run('nag.lastAt=0');
t('しずかモード中は 出さない',Q.run('nagFire(false)')===false&&Q.log.pops.length===0);
// バイブを切っている人
const V=mk({vib:false,unread:{r:2},oldest:'2020-01-01T00:00:00Z'}); V.run('nag.lastAt=0'); V.run('nagFire(false)');
t('設定でバイブ オフなら ふるえない（音は鳴る）',V.log.vib.length===0&&V.log.osc.length>0);
// サーバーの催促が画面に届いたとき（古さの確認なし・90秒の重なり防止）
const S=mk({unread:{r:1}}); S.run('nag.lastAt=0');
t('サーバーの催促：古さが わからなくても鳴らす',S.run('nagFire(true)')===true);
t('90秒以内の重なりは 出さない',S.run('nagFire(true)')===false);
// ブラウザの通知：画面が隠れていて、プッシュがオフのときだけ
const H=mk({hidden:true,unread:{r:1},oldest:'2020-01-01T00:00:00Z'}); H.run('nag.lastAt=0'); H.run('nagFire(false)');
t('隠れているときは ブラウザ通知（消えない・バイブ）',H.log.notes.length===1&&H.log.notes[0].o.requireInteraction===true&&H.log.notes[0].o.tag==='are-nag');
const H2=mk({hidden:true,pushOn:true,unread:{r:1},oldest:'2020-01-01T00:00:00Z'}); H2.run('nag.lastAt=0'); H2.run('nagFire(false)');
t('プッシュがオンなら ここでは出さない（サーバーが出す）',H2.log.notes.length===0);
// 初期化：ひらいた直後は すぐ催促しない
const I=mk({unread:{r:1},oldest:'2020-01-01T00:00:00Z'}); I.run('initNag()');
t('ひらいた直後は 5分あとから',I.run('nagFire(false)')===false);
console.log(ok+' OK / '+ng+' NG'); process.exit(ng?1:0);
