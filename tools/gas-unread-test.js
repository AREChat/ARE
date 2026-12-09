// 未読の催促メール（gas/unread-mail.gs）の確認。偽の Google で動かす（実際には 送らない）
const fs=require('fs'),crypto=require('crypto'),vm=require('vm'),path=require('path');
function load(withMail){
  const props={APP_TOKEN:'test-token-123456'}, mails=[];
  const ctx={console,JSON,Date,Math,parseInt,String,Number,Array,Object,RegExp,
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]===undefined?null:props[k],setProperty:(k,v)=>{props[k]=v},deleteProperty:k=>{delete props[k]},getKeys:()=>Object.keys(props)})},
    LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
    ContentService:{createTextOutput:t=>({t,setMimeType(){return this}}),MimeType:{JSON:1}},
    MailApp:{sendEmail:(o)=>{mails.push(o)}},
    Session:{getEffectiveUser:()=>({getEmail:()=>'owner@example.com'})},
    Utilities:{DigestAlgorithm:{SHA_256:1},Charset:{UTF_8:1},computeDigest:(a,s)=>[...crypto.createHash('sha256').update(s).digest()].map(b=>b>127?b-256:b),
      formatDate:(d,tz,f)=>f==='H'?String((new Date().getUTCHours()+9)%24):new Date(d).toISOString().slice(0,10).replace(/-/g,'')},
    CacheService:{getScriptCache:()=>({get:()=>null,put(){},remove(){}})}};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','gas','pwa-extra.gs'),'utf8'),ctx);
  if(withMail) vm.runInContext(fs.readFileSync(path.join(__dirname,'..','gas','unread-mail.gs'),'utf8'),ctx);
  const post=(o,raw)=>{const r=ctx.pwaxHandle_({postData:{contents:raw||JSON.stringify(o)}});return r?JSON.parse(r.t):null};
  return {ctx,props,mails,post};
}
let ok=0,ng=0;const t=(n,c)=>{c?ok++:(ng++,console.log('NG',n))};
const T='test-token-123456';
const item=(o)=>Object.assign({email:'a@example.com',name:'ゆうせい',n:1,days:0,adminN:1,adminDays:0},o);
let G=load(true);
// 合言葉
t('合言葉なしは断る', G.post({action:'unreadmail',op:'send',items:[item()]}).code==='auth');
t('まちがった合言葉は断る', G.post({action:'unreadmail',op:'send',token:'x',items:[item()]}).code==='auth');
t('断ったときは 送らない', G.mails.length===0);
// jsonb の順番（items が先・空白あり）でも受け取れる
let raw='{"items": ['+JSON.stringify(item({email:'b@example.com'}))+'], "op": "send", "slot": "morning", "token": "'+T+'", "action": "unreadmail"}';
let r=G.post(null,raw); t('キーの順番がちがっても 受け取る', r&&r.ok&&r.sent===1);
t('メールが1通', G.mails.length===1&&G.mails[0].to==='b@example.com');
// 同じ日に2通 送らない
r=G.post({action:'unreadmail',op:'send',token:T,items:[item({email:'b@example.com'})]}); t('同じ時間帯の2通目は送らない', r.sent===0&&r.skipped===1&&G.mails.length===1);
// 朝・昼・夜は 別々に1通ずつ
r=G.post({action:'unreadmail',op:'send',token:T,slot:'noon',items:[item({email:'b@example.com'})]}); t('昼は、朝とは別に送る', r.sent===1);
r=G.post({action:'unreadmail',op:'send',token:T,slot:'night',items:[item({email:'b@example.com'})]}); t('夜も別に送る', r.sent===1);
r=G.post({action:'unreadmail',op:'send',token:T,slot:'night',items:[item({email:'b@example.com'})]}); t('夜の2通目は送らない', r.sent===0);
t('あいさつ：朝・昼・夜', G.mails[G.mails.length-2].body.includes('こんにちは')&&G.mails[G.mails.length-1].body.includes('こんばんは')&&G.mails[0].body.includes('おはようございます'));
t('slot をまちがえても 今の時刻で決まる', G.post({action:'unreadmail',op:'send',token:T,slot:'xx',dry:true,items:[item()]}).ok===true);
// 別の人は送る／おかしなアドレスは飛ばす
r=G.post({action:'unreadmail',op:'send',token:T,slot:'morning',items:[item({email:'c@example.com'}),item({email:'bad address'}),item({email:'x'.repeat(250)+'@e.com'})]});
t('よい人だけ 送る', r.sent===1&&r.skipped===2);
// 1日の上限
G=load(true);
const many=[];for(let i=0;i<40;i++)many.push(item({email:'u'+i+'@example.com'}));
r=G.post({action:'unreadmail',op:'send',token:T,slot:'morning',items:many}); t('1日30通まで', r.sent===30&&G.mails.length===30);
// dry
G=load(true);
r=G.post({action:'unreadmail',op:'send',token:T,dry:true,items:[item()]}); t('dry は送らない', r.ok&&G.mails.length===0&&r.preview.length===1);
t('dry のアドレスは伏せる', !JSON.stringify(r).includes('a@example.com'));
// 文面の強さ
const L=(o)=>G.ctx.unrmCompose_(item(o));
t('強さ1', L({n:1,days:0}).level===1);
t('日数で強くなる', L({n:1,days:2}).level===2&&L({n:1,days:4}).level===3&&L({n:1,days:7}).level===4&&L({n:1,days:14}).level===5);
t('件数で強くなる', L({n:3,days:0}).level===2&&L({n:6,days:0}).level===3&&L({n:10,days:0}).level===4&&L({n:20,days:0}).level===5);
t('強いほうが選ばれる', L({n:25,days:0}).level===5&&L({n:1,days:30}).level===5);
const c3=L({n:4,days:3,adminN:4,adminDays:3});
t('「ともひこさんから 3日前に メッセージが来て」', c3.text.includes('ともひこさんから 3日前に メッセージが来ています'));
t('件名に ともひこさん・日数・件数', c3.subject.includes('ともひこさんから3日前に')&&c3.subject.includes('未読4件'));
t('「今すぐ確認しましょう」', c3.text.includes('今すぐ確認しましょう'));
t('名前に さん', /^ゆうせいさん、(おはようございます|こんにちは|こんばんは)。/.test(c3.text));
t('あいさつ（slot 指定）', G.ctx.unrmCompose_(item(),'night').text.startsWith('ゆうせいさん、こんばんは。')&&G.ctx.unrmCompose_(item(),'noon').text.includes('こんにちは'));
t('文末の案内が 3回', c3.text.includes('朝7時・昼12時・夜9時'));
t('リンク', c3.text.includes('https://arechat.github.io/ARE/chat.html'));
t('きょうの文', L({n:1,days:0,adminN:1,adminDays:0}).text.includes('ともひこさんから、きょう メッセージが来ています'));
t('ともひこさん以外のとき', L({n:2,days:5,adminN:0,adminDays:null}).text.includes('5日前から 未読のメッセージがあります'));
t('1週間以上の件名', L({n:1,days:9}).subject.includes('1週間以上'));
t('至急の件名', L({n:1,days:20}).subject.includes('至急'));
t('文字がだんだん強くなる（強さ1と5は ちがう）', L({n:1,days:0}).text!==L({n:1,days:20}).text);
t('名前の中の < > は 消える', G.ctx.unrmCompose_(item({name:'<b>x</b>'})).text.indexOf('<')<0);
// ping
t('ping', G.post({action:'unreadmail',op:'ping',token:T}).name==='unread-mail');
// unread-mail.gs が入っていなくても 動く（今までどおり null）
const H=load(false);
t('入れていなければ 何もしない（null）', H.post({action:'unreadmail',op:'send',token:T,items:[item()]})===null);
t('ほかの pwa は今までどおり', H.post({action:'pwa',op:'ping'}).ok===true);
// 古い記録は消える
G=load(true); G.props['UNRM_SENT_20200101']='{}'; G.post({action:'unreadmail',op:'send',token:T,items:[item()]}); t('古い記録は消える', G.props['UNRM_SENT_20200101']===undefined);
// 見本
G=load(true); G.ctx.unrmPreview(); t('見本は5通（自分あて）', G.mails.length===5&&G.mails.every(m=>m.to==='owner@example.com'));
console.log(ok+' OK / '+ng+' NG'); process.exit(ng?1:0);
