/* 擬似言語エンジン：表示・実行(トレース)・6言語コード生成（evalは使わない） */
(function(root){
'use strict';
// ---------- 式の構文解析 ----------
function tokenize(s){var r=[],re=/\s*(\d+|[A-Za-z_][A-Za-z_0-9]*|<=|>=|==|!=|&&|\|\||[-+*\/%()<>\[\]!,])/y,m;re.lastIndex=0;
  while(re.lastIndex<s.length){m=re.exec(s);if(!m){if(/^\s*$/.test(s.slice(re.lastIndex)))break;throw new Error('式の解析失敗: '+s);}r.push(m[1]);}return r;}
function parse(s){var t=tokenize(s),p=0;
  function peek(){return t[p]}function next(){return t[p++]}
  function bin(ops,sub){return function(){var l=sub();while(ops.indexOf(peek())>=0){var o=next();l={k:'b',o:o,l:l,r:sub()};}return l;}}
  function prim(){var x=next();
    if(x==='('){var e=or();if(next()!==')')throw new Error('括弧');return e;}
    if(x==='-'){return {k:'u',o:'-',e:prim()};}
    if(x==='!'){return {k:'u',o:'!',e:prim()};}
    if(/^\d+$/.test(x))return {k:'n',v:+x};
    if(peek()==='['){next();var i=or();next();return {k:'idx',n:x,i:i};}
    if(peek()==='('){next();var a=[];if(peek()!==')'){a.push(or());while(peek()===','){next();a.push(or());}}next();return {k:'call',n:x,a:a};}
    return {k:'v',n:x};}
  var mul=bin(['*','/','%'],prim),add=bin(['+','-'],mul),rel=bin(['<','<=','>','>='],add),eq=bin(['==','!='],rel),and=bin(['&&'],eq),or=bin(['||'],and);
  var e=or();if(p<t.length)throw new Error('式の余り: '+s);return e;}
var PREC={'||':1,'&&':2,'==':3,'!=':3,'<':4,'<=':4,'>':4,'>=':4,'+':5,'-':5,'*':6,'/':6,'%':6};
// ---------- 言語ごとの式出力 ----------
function pr(n,L,pp){pp=pp||0;var s,i;
  if(n.k==='n')return String(n.v);
  if(n.k==='v')return n.n;
  if(n.k==='idx'){var ix=n.i;
    if(L==='pseudo')return n.n+'['+pr(ix,L)+']';
    if(L==='vba')return n.n+'('+pr(ix,L)+')';
    if(ix.k==='n')return n.n+'['+(ix.v-1)+']';
    return n.n+'['+pr(ix,L,5)+' - 1]';}
  if(n.k==='call')return n.n+'('+n.a.map(function(a){return pr(a,L)}).join(', ')+')';
  if(n.k==='u'){if(n.o==='-')return '-'+pr(n.e,L,7);
    var w={pseudo:'not ',python:'not ',vba:'Not ',java:'!',cpp:'!',cs:'!',js:'!'}[L];return w+pr(n.e,L,7);}
  var P=PREC[n.o],o=n.o,l=pr(n.l,L,P),r=pr(n.r,L,P+1);
  if(o==='/'){
    if(L==='pseudo')s=l+' ÷ '+r+' の商';
    else if(L==='python')s=l+' // '+r;
    else if(L==='vba')s=l+' \\ '+r;
    else if(L==='js')return 'Math.floor('+pr(n.l,L)+' / '+pr(n.r,L)+')';
    else s=l+' / '+r;
  } else {
    var M={pseudo:{'*':'×','<=':'≦','>=':'≧','!=':'≠','&&':'and','||':'or','==':'＝','<':'＜','>':'＞','%':'mod'},
           python:{'&&':'and','||':'or'},vba:{'%':'Mod','&&':'And','||':'Or','==':'=','!=':'<>'},
           java:{},cpp:{},cs:{},js:{'==':'===','!=':'!=='}}[L];
    o=(M&&M[o])||o;s=l+' '+o+' '+r;}
  return P<pp?'('+s+')':s;}
// ---------- 文の出力 ----------
var TY={pseudo:{i:'整数型',a:'整数型の配列'},java:{i:'int',a:'int[]'},cpp:{i:'int',a:'int'},cs:{i:'int',a:'int[]'},js:{i:'let',a:''},python:{i:'',a:''},vba:{i:'Long',a:'Long'}};
function ind(n){return new Array(n+1).join('    ')}
function stmts(body,L,d,out,ctx){body.forEach(function(s){stmt(s,L,d,out,ctx)})}
function stmt(s,L,d,out,ctx){var I=ind(d),t=s[0],E=function(x){return pr(parse(x),L)};
  var semi=(L==='java'||L==='cpp'||L==='cs'||L==='js')?';':'';
  var brace=(L==='java'||L==='cpp'||L==='cs'||L==='js');
  function line(txt,sid){out.push({t:I+txt,sid:sid===undefined?s.__id:sid})}
  if(t==='decl'){var nm=s[1],init=s[2];
    if(L==='pseudo')line('整数型: '+nm+(init!==undefined?' ← '+E(init):''));
    else if(L==='python')line(nm+' = '+(init!==undefined?E(init):'0'));
    else if(L==='vba'){line('Dim '+nm+' As Long');if(init!==undefined)line(nm+' = '+E(init));}
    else if(L==='js')line('let '+nm+(init!==undefined?' = '+E(init):'')+semi);
    else line('int '+nm+(init!==undefined?' = '+E(init):'')+semi);}
  else if(t==='set'){var tg=pr(parse(s[1]),L);
    if(L==='pseudo')line(tg+' ← '+E(s[2]));else line(tg+' '+(L==='vba'?'':'')+'= '+E(s[2])+semi);}
  else if(t==='for'){var v=s[1],fr=E(s[2]),to=E(s[3]),st=s[4],neg=st<0,a=Math.abs(st);
    if(L==='pseudo'){line('for ('+v+' を '+fr+' から '+to+' まで '+a+' ずつ'+(neg?'減らす':'増やす')+')');stmts(s[5],L,d+1,out,ctx);out.push({t:I+'endfor',sid:-1});}
    else if(L==='python'){line('for '+v+' in range('+fr+', '+(neg?to+' - 1':to+' + 1')+', '+st+'):');stmts(s[5],L,d+1,out,ctx);}
    else if(L==='vba'){line('For '+v+' = '+fr+' To '+to+' Step '+st);stmts(s[5],L,d+1,out,ctx);out.push({t:I+'Next '+v,sid:-1});}
    else{var dc=(L==='js'?'let ':'int ');line('for ('+dc+v+' = '+fr+'; '+v+(neg?' >= ':' <= ')+to+'; '+v+(neg?' -= ':' += ')+a+') {');stmts(s[5],L,d+1,out,ctx);out.push({t:I+'}',sid:-1});}}
  else if(t==='while'){var c=E(s[1]);
    if(L==='pseudo'){line('while ('+c+')');stmts(s[2],L,d+1,out,ctx);out.push({t:I+'endwhile',sid:-1});}
    else if(L==='python'){line('while '+c+':');stmts(s[2],L,d+1,out,ctx);}
    else if(L==='vba'){line('Do While '+c);stmts(s[2],L,d+1,out,ctx);out.push({t:I+'Loop',sid:-1});}
    else{line('while ('+c+') {');stmts(s[2],L,d+1,out,ctx);out.push({t:I+'}',sid:-1});}}
  else if(t==='if'){ifc(s,L,d,out,ctx,false);}
  else if(t==='ret'){var e=E(s[1]);
    if(L==='pseudo')line('return '+e);else if(L==='python')line('return '+e);
    else if(L==='vba'){line(ctx.name+' = '+e);line('Exit Function');}
    else line('return '+e+semi);}
  else throw new Error('未知の文: '+t);}
function ifc(s,L,d,out,ctx,isElif){var I=ind(d),c=pr(parse(s[1]),L),th=s[2],el=s[3];
  function line(t,sid){out.push({t:I+t,sid:sid===undefined?s.__id:sid})}
  var brace=(L==='java'||L==='cpp'||L==='cs'||L==='js');
  if(L==='pseudo'){line((isElif?'elseif':'if')+' ('+c+')');}
  else if(L==='python')line((isElif?'elif ':'if ')+c+':');
  else if(L==='vba')line((isElif?'ElseIf ':'If ')+c+' Then');
  else line((isElif?'} else if (':'if (')+c+') {');
  stmts(th,L,d+1,out,ctx);
  if(el&&el.length){
    if(el.length===1&&el[0][0]==='if'){ifc(el[0],L,d,out,ctx,true);return;}
    if(L==='pseudo')out.push({t:I+'else',sid:-1});else if(L==='python')out.push({t:I+'else:',sid:-1});
    else if(L==='vba')out.push({t:I+'Else',sid:-1});else out.push({t:I+'} else {',sid:-1});
    stmts(el,L,d+1,out,ctx);}
  if(!isElif||true){ // 終端は最上位ifだけが出す
    if(!isElif){ if(L==='pseudo')out.push({t:I+'endif',sid:-1});else if(L==='vba')out.push({t:I+'End If',sid:-1});else if(brace)out.push({t:I+'}',sid:-1}); }
    else if(!(el&&el.length===1&&el[0][0]==='if')){ /* 末尾のelif連鎖は呼び出し元が閉じる */ }
  }
}
// elif連鎖の閉じは最上位ifで一度だけ出す必要があるため、上の実装を補正
function ifc2(s,L,d,out,ctx){ // 最上位if：連鎖を辿って最後に1回だけ閉じる
  var tmp=[];ifcChain(s,L,d,tmp,ctx,false);
  tmp.forEach(function(x){out.push(x)});
  var I=ind(d),brace=(L==='java'||L==='cpp'||L==='cs'||L==='js');
  if(L==='pseudo')out.push({t:I+'endif',sid:-1});else if(L==='vba')out.push({t:I+'End If',sid:-1});else if(brace)out.push({t:I+'}',sid:-1});
}
function ifcChain(s,L,d,out,ctx,isElif){var I=ind(d),c=pr(parse(s[1]),L),th=s[2],el=s[3];
  function line(t){out.push({t:I+t,sid:isElif?-2:s.__id})}
  if(L==='pseudo')line((isElif?'elseif':'if')+' ('+c+')');
  else if(L==='python')line((isElif?'elif ':'if ')+c+':');
  else if(L==='vba')line((isElif?'ElseIf ':'If ')+c+' Then');
  else line((isElif?'} else if (':'if (')+c+') {');
  stmts(th,L,d+1,out,ctx);
  if(el&&el.length){
    if(el.length===1&&el[0][0]==='if'){ifcChain(el[0],L,d,out,ctx,true);return;}
    if(L==='pseudo')out.push({t:I+'else',sid:-1});else if(L==='python')out.push({t:I+'else:',sid:-1});
    else if(L==='vba')out.push({t:I+'Else',sid:-1});else out.push({t:I+'} else {',sid:-1});
    stmts(el,L,d+1,out,ctx);}
}
// stmt内のifは最上位として ifc2 を使う
var _stmt=stmt;
stmt=function(s,L,d,out,ctx){ if(s[0]==='if'){ifc2(s,L,d,out,ctx);return;} _stmt(s,L,d,out,ctx); };
function assignIds(body,c){body.forEach(function(s){s.__id=c.n++;
  if(s[0]==='for')assignIds(s[5],c);else if(s[0]==='while')assignIds(s[2],c);
  else if(s[0]==='if'){assignIds(s[2],c);if(s[3])assignIds(s[3],c);}});}
// ---------- 関数全体の出力 ----------
function render(prob,L){
  var out=[],ctx={name:prob.name},ps=prob.params,hd;
  if(!prob.__ids){assignIds(prob.body,{n:1});prob.__ids=1;}
  function ptxt(p){if(L==='pseudo')return (p.arr?'整数型の配列':'整数型')+': '+p.n;
    if(L==='python'||L==='js')return p.n;
    if(L==='vba')return p.arr?p.n+'() As Long':p.n+' As Long';
    if(L==='cpp')return p.arr?'int '+p.n+'[]':'int '+p.n;
    return p.arr?'int[] '+p.n:'int '+p.n;}
  var pl=ps.map(ptxt).join(', ');
  if(L==='pseudo'){out.push({t:'○整数型: '+prob.name+'('+pl+')',sid:0});}
  else if(L==='python')out.push({t:'def '+prob.name+'('+pl+'):',sid:0});
  else if(L==='vba')out.push({t:'Function '+prob.name+'('+pl+') As Long',sid:0});
  else if(L==='js')out.push({t:'function '+prob.name+'('+pl+') {',sid:0});
  else if(L==='cpp')out.push({t:'int '+prob.name+'('+pl+') {',sid:0});
  else out.push({t:'static int '+prob.name+'('+pl+') {',sid:0});
  if(L==='vba'){var fv=[];(function walk(b){b.forEach(function(x){if(x[0]==='for'){if(fv.indexOf(x[1])<0)fv.push(x[1]);walk(x[5]);}else if(x[0]==='while')walk(x[2]);else if(x[0]==='if'){walk(x[2]);if(x[3])walk(x[3]);}})})(prob.body);
    fv.forEach(function(v){out.push({t:'    Dim '+v+' As Long',sid:-1})});}
  stmts(prob.body,L,1,out,ctx);
  if(L==='vba')out.push({t:'End Function',sid:-1});
  else if(L==='java'||L==='cpp'||L==='cs'||L==='js')out.push({t:'}',sid:-1});
  return out;}
// ---------- 実行（トレース付き） ----------
function ev(n,env,fns,cnt){var a,b;
  switch(n.k){
  case 'n':return n.v;
  case 'v':if(!(n.n in env))throw new Error('未定義変数 '+n.n);return env[n.n];
  case 'idx':a=env[n.n];b=ev(n.i,env,fns,cnt);if(!Array.isArray(a)||b<1||b>=a.length)throw new Error('配列範囲外 '+n.n+'['+b+']');return a[b];
  case 'call':return fns[n.n](n.a.map(function(x){return ev(x,env,fns,cnt)}));
  case 'u':a=ev(n.e,env,fns,cnt);return n.o==='-'?-a:(a?0:1);
  case 'b':
    if(n.o==='&&'){return ev(n.l,env,fns,cnt)&&ev(n.r,env,fns,cnt)?1:0}
    if(n.o==='||'){return ev(n.l,env,fns,cnt)||ev(n.r,env,fns,cnt)?1:0}
    a=ev(n.l,env,fns,cnt);b=ev(n.r,env,fns,cnt);
    switch(n.o){case '+':return a+b;case '-':return a-b;case '*':return a*b;
      case '/':if(b===0)throw new Error('0除算');return Math.trunc(a/b);
      case '%':if(b===0)throw new Error('0除算');return a%b;
      case '<':return a<b?1:0;case '<=':return a<=b?1:0;case '>':return a>b?1:0;case '>=':return a>=b?1:0;
      case '==':return a===b?1:0;case '!=':return a!==b?1:0;}}
  throw new Error('式の評価失敗');}
function runProb(prob,args,opt){
  opt=opt||{};var trace=[],steps={n:0},texts=sidText(prob);
  function call(vals,depth){
    if(depth>200)throw new Error('再帰が深すぎる');
    var env={};prob.params.forEach(function(p,i){env[p.n]=p.arr?[0].concat(vals[i]):vals[i]});
    var fns={};fns[prob.name]=function(v){return call(v,depth+1)};
    var r=exec(prob.body,env,fns,depth);
    return r&&r.ret!==undefined?r.ret:0;}
  function snap(env,sid,note){if(depth0)return;var o={};Object.keys(env).forEach(function(k){o[k]=Array.isArray(env[k])?'['+env[k].slice(1).join(',')+']':env[k]});trace.push({sid:sid,text:texts[sid]||'',vars:o,note:note||''});}
  var depth0=0;
  function exec(body,env,fns,depth){
    for(var i=0;i<body.length;i++){var s=body[i];if(++steps.n>50000)throw new Error('実行が終わらない');
      var t=s[0];
      if(t==='decl'){env[s[1]]=s[2]!==undefined?ev(parse(s[2]),env,fns):0;if(depth===0)snapD(env,s.__id);}
      else if(t==='set'){var tg=parse(s[1]),v=ev(parse(s[2]),env,fns);
        if(tg.k==='v')env[tg.n]=v;else{var ix=ev(tg.i,env,fns);if(ix<1||ix>=env[tg.n].length)throw new Error('配列範囲外');env[tg.n][ix]=v;}
        if(depth===0)snapD(env,s.__id);}
      else if(t==='for'){var fr=ev(parse(s[2]),env,fns),to=ev(parse(s[3]),env,fns),st=s[4];
        for(var v=fr;st>0?v<=to:v>=to;v+=st){env[s[1]]=v;var r=exec(s[5],env,fns,depth);if(r)return r;if(++steps.n>50000)throw new Error('実行が終わらない');}}
      else if(t==='while'){while(ev(parse(s[1]),env,fns)){var r2=exec(s[2],env,fns,depth);if(r2)return r2;if(++steps.n>50000)throw new Error('実行が終わらない');}}
      else if(t==='if'){var r3;if(ev(parse(s[1]),env,fns))r3=exec(s[2],env,fns,depth);else if(s[3])r3=exec(s[3],env,fns,depth);if(r3)return r3;}
      else if(t==='ret'){var rv=ev(parse(s[1]),env,fns);if(depth===0)snapD(env,s.__id,'return '+rv);return {ret:rv};}
    }return null;}
  function snapD(env,sid,note){var o={};Object.keys(env).forEach(function(k){o[k]=Array.isArray(env[k])?'['+env[k].slice(1).join(',')+']':env[k]});trace.push({sid:sid,text:texts[sid]||'',vars:o,note:note||''});}
  if(!prob.__ids){assignIds(prob.body,{n:1});prob.__ids=1;}
  var vals=prob.params.map(function(p){return args[p.n]});
  var ret=call(vals,0);
  return {ret:ret,trace:trace,steps:steps.n};}
function sidText(prob){var m={};render(prob,'pseudo').forEach(function(l){if(l.sid>0&&!(l.sid in m))m[l.sid]=l.t.replace(/^\s+/,'')});return m;}
root.FEP={parse:parse,render:render,run:runProb,LANGS:['pseudo','python','vba'],ALL_LANGS:['pseudo','python','vba','java','cpp','cs','js'],
  NAMES:{pseudo:'擬似言語',python:'Python',vba:'Excel VBA',java:'Java',cpp:'C++',cs:'C#',js:'JavaScript'}};
if(typeof module!=='undefined')module.exports=root.FEP;
})(typeof window!=='undefined'?window:globalThis);
