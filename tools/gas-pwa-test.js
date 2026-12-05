const fs=require('fs'),crypto=require('crypto'),vm=require('vm');
// ---- 偽の Google ----
const files={};  // dir -> {name: content}
function mkFolder(name){ files[name]=files[name]||{}; return {
  getFilesByName(n){const f=files[name][n];let used=false;return{hasNext:()=>!!f&&!used,next:()=>{used=true;return mkFile(name,n)}}},
  createFile(n,c){files[name][n]=c;return mkFile(name,n)},
  getFiles(){const ks=Object.keys(files[name]);let i=0;return{hasNext:()=>i<ks.length,next:()=>mkFile(name,ks[i++])}},
  getUrl:()=>'u'}}
function mkFile(d,n){return{getBlob:()=>({getDataAsString:()=>files[d][n]}),setContent:c=>{files[d][n]=c},getUrl:()=>'u'}}
const root={getFoldersByName(n){const ok=Object.keys(files).length||true;let used=false;return{hasNext:()=>!!files['__'+n]&&!used,next:()=>{used=true;return rootF}}},createFolder(n){files['__'+n]=1;return rootF}};
const rootF={getFoldersByName(sub){let used=false;return{hasNext:()=>!!files[sub]&&!used,next:()=>{used=true;return mkFolder(sub)}}},createFolder(sub){return mkFolder(sub)}};
const cacheStore={};
const ctx={console,JSON,Date,Math,parseInt,String,Number,Array,Object,
 DriveApp:{getFoldersByName:(n)=>root.getFoldersByName(n),createFolder:(n)=>root.createFolder(n)},
 CacheService:{getScriptCache:()=>({get:k=>cacheStore[k]||null,put:(k,v)=>{cacheStore[k]=v},remove:k=>{delete cacheStore[k]}})},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
 ContentService:{createTextOutput:t=>({t,setMimeType(){return this}}),MimeType:{JSON:1}},
 Utilities:{DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},computeDigest:(a,s)=>[...crypto.createHash('sha256').update(s).digest()].map(b=>b>127?b-256:b),
   formatDate:(d,tz,f)=>new Date(d).toISOString().slice(0,10)},
 Logger:{log(){}}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','gas','pwa-extra.gs'),'utf8'),ctx);
const run=(c)=>vm.runInContext(c,ctx);
const post=(o)=>JSON.parse(run('pwaxHandle_')( {postData:{contents:JSON.stringify(o)}}).t);
let ok=0,ng=0;const t=(n,c)=>{c?ok++:(ng++,console.log('NG',n))};
// 入口：action が pwa 以外は null
t('他のactionは null', run('pwaxHandle_')({postData:{contents:'{"action":"sync"}'}})===null);
t('JSONでないものは null', run('pwaxHandle_')({postData:{contents:'hello'}})===null);
t('ping', post({action:'pwa',op:'ping'}).ok===true);
// おしらせ
let n=post({action:'pwa',op:'notice'}); t('おしらせ 初回は空', n.ok&&n.items.length===0&&n.ver.game==='1');
run('pwaxNoticeAdd')&&0;
ctx.pwaxNoticeAdd('見出し','本文','https://example.com/x',3,'game'); ctx.pwaxNoticeAdd('悪い','x','javascript:alert(1)',3);
delete cacheStore['pwx:notice'];
n=post({action:'pwa',op:'notice'}); t('おしらせ 2件', n.items.length===2);
t('https以外のURLは消える', n.items.find(i=>i.title==='悪い').url==='');
t('app 指定が入る', n.items.find(i=>i.title==='見出し').app==='game');
// キャッシュ
const before=JSON.stringify(n); t('同じ結果（キャッシュ）', JSON.stringify(post({action:'pwa',op:'notice'}))===before);
ctx.pwaxBumpVersion('game'); n=post({action:'pwa',op:'notice'}); t('版が変わる', n.ver.game!=='1'&&n.ver.chat==='1');
let thrown=false; try{ctx.pwaxBumpVersion('xx')}catch(e){thrown=true} t('版の名前が不正',thrown);
// 期限切れ
const f=files['おしらせ板']['おしらせ.json']; const o=JSON.parse(f); o.items.push({id:'old',title:'古い',from:'2020-01-01',until:'2020-01-05'},{id:'fut',title:'未来',from:'2999-01-01'}); files['おしらせ板']['おしらせ.json']=JSON.stringify(o); delete cacheStore['pwx:notice'];
n=post({action:'pwa',op:'notice'}); t('期限切れ・未来は出ない', !n.items.some(i=>i.title==='古い'||i.title==='未来'));
// セーブ
const P='ABCD-EFGH-JKLM-NPQR';
t('短い合言葉は拒否', post({action:'pwa',op:'save_put',app:'game',pass:'abc',v:'x'}).ok===false);
t('不正なapi名は拒否', post({action:'pwa',op:'save_put',app:'../x',pass:P,v:'x'}).ok===false);
let r=post({action:'pwa',op:'save_put',app:'game',pass:P,v:'{"a":1}'}); t('しまう',r.ok&&r.bytes===7);
r=post({action:'pwa',op:'save_get',app:'game',pass:P}); t('取り出す',r.ok&&r.found&&r.v==='{"a":1}');
r=post({action:'pwa',op:'save_get',app:'game',pass:P,info:true}); t('情報だけ',r.found&&r.v===undefined&&r.bytes===7);
r=post({action:'pwa',op:'save_get',app:'learn',pass:P}); t('アプリがちがうと別物',r.ok&&r.found===false);
r=post({action:'pwa',op:'save_get',app:'game',pass:P+'X'}); t('合言葉がちがうと見つからない',r.ok&&r.found===false);
r=post({action:'pwa',op:'save_put',app:'game',pass:P,v:'{"a":2}'}); r=post({action:'pwa',op:'save_get',app:'game',pass:P}); t('上書き',r.v==='{"a":2}');
t('ドライブに合言葉そのものが無い', !Object.values(files['合言葉セーブ']).some(c=>c.includes(P))&&!Object.keys(files['合言葉セーブ']).some(k=>k.includes(P)));
t('ファイル名はSHA-256', Object.keys(files['合言葉セーブ']).every(k=>/^[0-9a-f]{64}\.json$/.test(k)));
r=post({action:'pwa',op:'save_put',app:'game',pass:P,v:'x'.repeat(901*1024)}); t('大きすぎは拒否',r.ok===false);
// 総当たり対策
let busy=false; for(let i=0;i<30;i++){const x=post({action:'pwa',op:'save_get',app:'game',pass:'wrong-pass-'+i}); if(x.busy) busy=true}
t('まちがいが続くと待たされる',busy);
r=post({action:'pwa',op:'save_get',app:'game',pass:P}); t('待たされている間は 本物でも取り出せない（同じ1分）',r.busy===true);
// GET
const g=JSON.parse(run('pwaxGet_')({action:'pwa',op:'notice'}).t); t('GET おしらせ',g.ok);
t('GET 他のactionは null', run('pwaxGet_')({action:'ci'})===null);
console.log('OK',ok,'NG',ng);
