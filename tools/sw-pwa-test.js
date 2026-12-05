const vm=require('vm'),fs=require('fs');
const store=new Map();const shown=[];const L={};
class Resp{constructor(b,o){this.b=b;this.o=o||{}}async json(){return JSON.parse(this.b)}static redirect(u,s){const r=new Resp('');r.redirect=u;r.status=s;return r}}
const cache={put:async(k,r)=>{store.set(typeof k==='string'?k:k.url,r)},match:async k=>store.get(typeof k==='string'?k:k.url),keys:async()=>[...store.keys()].map(u=>({url:u})),delete:async k=>store.delete(typeof k==='string'?k:k.url)};
const infoSrc=fs.readFileSync(require('path').join(__dirname,'..','are-info-core.js'),'utf8');
const self={location:{origin:'https://x.test'},registration:{scope:'https://x.test/ARE/',showNotification:async(t,o)=>shown.push([t,o])},addEventListener:(n,f)=>{(L[n]=L[n]||[]).push(f)},Notification:{permission:'granted'}};
const today=new Date();const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const ctx={self,caches:{open:async()=>cache,delete:async()=>{store.clear();return true}},Response:Resp,URL,Date,Math,JSON,Promise,console,Notification:self.Notification,
 importScripts:()=>{vm.runInContext(infoSrc,ctx)},quietNow:()=>false,
 fetch:async(u)=>({json:async()=>u.includes('kind=weather')?{ok:true,payload:{name:'東京都',daily:{time:[ymd(today)],precipitation_probability_max:[90],weather_code:[63]}}}:{ok:true,payload:{lines:[]}}})};
ctx.self=Object.assign(self,{});vm.createContext(ctx);vm.runInContext('var self=this.self;',ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','sw-pwa.js'),'utf8'),ctx);
let ok=0,ng=0;const t=(n,c)=>{c?ok++:(ng++,console.log('NG',n))};
(async()=>{
 // ---- 共有
 class File_{constructor(n,s,ty){this.name=n;this.size=s;this.type=ty}}
 const fd={getAll:k=>k==='files'?[new File_('a.png',8,'image/png'),new File_('',0,''),new File_('b.mp4',5,'video/mp4')]:[],get:k=>({title:'タイトル',text:'本文',url:'https://e.com'}[k]||null)};
 let res=null;const ev={request:{method:'POST',url:'https://x.test/ARE/share-receive',formData:async()=>fd},respondWith:p=>{res=p}};
 L.fetch[0](ev);const r=await res;
 t('303 で chat.html?share=1 へ',r.status===303&&r.redirect==='https://x.test/ARE/chat.html?share=1');
 const meta=JSON.parse(store.get('https://x.test/ARE/meta').b);
 t('meta：文章・リンク',meta.title==='タイトル'&&meta.url==='https://e.com');
 t('空のファイルは除く・2個',meta.files.length===2&&meta.files[0].key==='file-0');
 t('ファイルの本体が預かられる',store.has('https://x.test/ARE/file-1'));
 // GET は 触らない
 let called=false;L.fetch[0]({request:{method:'GET',url:'https://x.test/ARE/share-receive'},respondWith:()=>{called=true}});t('GETは触らない',!called);
 L.fetch[0]({request:{method:'POST',url:'https://x.test/ARE/other'},respondWith:()=>{called=true}});t('ほかのPOSTは触らない',!called);
 L.fetch[0]({request:{method:'POST',url:'https://evil.test/ARE/share-receive'},respondWith:()=>{called=true}});
 // 取り込み失敗でも 画面は開く
 res=null;L.fetch[0]({request:{method:'POST',url:'https://x.test/ARE/share-receive',formData:async()=>{throw new Error('x')}},respondWith:p=>{res=p}});const r2=await res;t('失敗しても 303',r2.status===303);
 // 11個目以降は取らない
 const many={getAll:()=>Array.from({length:14},(_,i)=>new File_('f'+i,1,'image/png')),get:()=>''};res=null;L.fetch[0]({request:{method:'POST',url:'https://x.test/ARE/share-receive',formData:async()=>many},respondWith:p=>{res=p}});await res;
 t('10個まで',JSON.parse(store.get('https://x.test/ARE/meta').b).files.length===10);
 // ---- 定期のお知らせ
 const ads='https://script.google.com/macros/s/AKfyc_x-1/exec';
 const tick=async()=>{let p;L.periodicsync[0]({tag:'are-info',waitUntil:q=>{p=q}});await p};
 await tick();t('設定がなければ何もしない',shown.length===0);
 store.set('https://x.test/ARE/are-info.json',new Resp(JSON.stringify({weather:true,pref:'13',hour:0,ads,last:{}})));
 await tick();t('設定があり、雨なら通知',shown.length===1&&/雨/.test(shown[0][0])&&shown[0][1].tag==='are-info-weather');
 await tick();t('1日1回（印を書きもどした）',shown.length===1);
 self.Notification.permission='denied';store.set('https://x.test/ARE/are-info.json',new Resp(JSON.stringify({weather:true,pref:'13',hour:0,ads,last:{}})));
 await tick();t('許可がなければ出さない',shown.length===1);
 let other=false;L.periodicsync[0]({tag:'other',waitUntil:()=>{other=true}});t('他のタグは無視',!other);
 console.log('OK',ok,'NG',ng);
})();
