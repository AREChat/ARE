// sw.js の「催促（type: nag）」プッシュの確認：強いバイブ・消えない通知・数に入れない・開いている画面には音を鳴らしてもらう
const vm=require('vm'),fs=require('fs'),path=require('path');
function run(prefs,clientsList,payload){
  const L={},shown=[],posted=[],badge=[];
  const store=new Map();
  if(prefs) store.set('https://x.test/ARE/are-prefs.json',{json:async()=>prefs});
  const cache={put:async(k,r)=>{badge.push(['put',typeof k==='string'?k:k.url])},match:async k=>store.get(typeof k==='string'?k:k.url),keys:async()=>[],delete:async()=>true,add:async()=>{},addAll:async()=>{}};
  const self={location:{origin:'https://x.test',href:'https://x.test/ARE/sw.js'},navigator:{userAgent:'Android Chrome'},
    registration:{scope:'https://x.test/ARE/',showNotification:async(t,o)=>shown.push([t,o]),getNotifications:async()=>[],update:async()=>{}},
    addEventListener:(n,f)=>{(L[n]=L[n]||[]).push(f)},clients:{matchAll:async()=>clientsList.map(c=>({...c,postMessage:m=>posted.push(m)})),claim:async()=>{},openWindow:async()=>{}},skipWaiting(){}};
  const ctx={self,caches:{open:async()=>cache,keys:async()=>[],delete:async()=>true,match:async()=>undefined},console,URL,Date,Math,JSON,Promise,Response:class{},Request:class{},
    importScripts:(...f)=>{ for(const n of f){ vm.runInContext(fs.readFileSync(path.join(__dirname,'..',n),'utf8'),ctx); } },fetch:async()=>({ok:false}),setTimeout,clearTimeout,Notification:{permission:'granted'},indexedDB:undefined};
  vm.createContext(ctx); vm.runInContext('var self=this.self;',ctx);
  try{ vm.runInContext(fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8'),ctx); }catch(e){ console.log('sw.js 読みこみエラー',e.message); }
  const ev={data:{json:()=>payload,text:()=>''},waitUntil:p=>{ev.p=p}};
  L.push[0](ev);
  return ev.p.then(()=>({shown,posted,badge,self}));
}
let ok=0,ng=0;const t=(n,c)=>{c?ok++:(ng++,console.log('NG',n))};
(async()=>{
  const nagMsg={type:'nag',title:'📨 未読件数があります',body:'未読件数があります（3件）。今すぐ確認しましょう！',tag:'are-nag'};
  let r=await run({muted:false,vib:true},[],nagMsg);
  t('通知が出る',r.shown.length===1&&r.shown[0][0].includes('未読件数があります'));
  const o=r.shown[0]&&r.shown[0][1]||{};
  t('強いバイブ（9つ・800ms）',Array.isArray(o.vibrate)&&o.vibrate.length===9&&o.vibrate[0]>=800);
  t('消えない通知（requireInteraction）',o.requireInteraction===true);
  t('同じタグで置きかわる',o.tag==='are-nag'&&o.renotify===true);
  t('催促は アイコンの数に入れない',!r.badge.some(b=>b[1]&&b[1].includes('are-badge')));
  // 管理者・家庭（ミュート）
  r=await run({muted:true},[],nagMsg); t('ミュートの人は 音もバイブもなし',r.shown.length===1&&r.shown[0][1].silent===true&&!r.shown[0][1].vibrate&&!r.shown[0][1].requireInteraction);
  // 画面を見ているとき：画面に鳴らしてもらう
  r=await run({muted:false},[{visibilityState:'visible',focused:true}],nagMsg); t('見ている画面には nag-alarm を送る',r.posted.some(m=>m.type==='nag-alarm')&&r.shown.length===0);
  // バイブを切っている人
  r=await run({muted:false,vib:false},[],nagMsg); t('バイブオフなら ふるえない',r.shown.length===1&&!r.shown[0][1].vibrate);
  // 今までの通知は そのまま
  r=await run({muted:false},[],{title:'A',body:'B',tag:'room-1',room:'r'}); t('ふつうの通知は 今までどおり（requireInteraction なし）',r.shown.length===1&&!r.shown[0][1].requireInteraction&&r.shown[0][1].vibrate.length===5);
  console.log(ok+' OK / '+ng+' NG'); process.exit(ng?1:0);
})();
