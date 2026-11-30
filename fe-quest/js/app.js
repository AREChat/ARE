(function(){
'use strict';
var $=function(s,e){return (e||document).querySelector(s)};
var EXAM=new Date('2026-12-24T09:00:00+09:00');
var KEY='feq_v1';
var AREA={tech:'テクノロジ',mgmt:'マネジメント',strat:'ストラテジ'};
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function ls(){try{return window.localStorage}catch(e){return null}}
function loadS(){try{var j=JSON.parse(ls().getItem(KEY));if(j&&j.v===1)return j}catch(e){}return {v:1,xp:0,streak:0,last:'',box:{},wrong:[],reports:[],sound:true,voice:false,kvoice:true,day:{},bestMock:0,bestB:{},mockHist:[]}}
var S=loadS();function save(){try{ls().setItem(KEY,JSON.stringify(S))}catch(e){}}
function today(){var d=new Date(Date.now()+9*3600e3);return d.toISOString().slice(0,10)}
function daysLeft(){return Math.max(0,Math.ceil((EXAM-Date.now())/864e5))}
// ---------- 問題プール ----------
var TOPICS=window.FE_TOPICS.slice();
TOPICS.push({id:'math',ic:'🎲',name:'確率・統計',area:'tech',sub:'確率・期待値・平均・組合せ',intro:'数学が苦手でも大丈夫。ドラクエの「会心の一撃」や「宝箱」の話にすると、確率や平均は一気に身近になります。',
 pts:[['少なくとも1回','1−(1回も起きない確率)。','メダパニが1回でも決まる確率'],['期待値','(確率×値)を全部足す。','宝箱を何度も開けたときの平均ゴールド'],['平均・中央値','平均＝合計÷個数／中央値＝並べた真ん中。','パーティのレベルをならす'],['組合せと順列','選ぶだけ＝nCr、並び順も区別＝nPr。','馬車から3人を選ぶ']]});
var TOPIC={};TOPICS.forEach(function(t){TOPIC[t.id]=t});
var POOL=[],BYID={};
(function(){var a=(window.FE_A||[]).slice(),g=window.FEG.bank(60);a.concat(g).forEach(function(q){if(BYID[q.id])return;BYID[q.id]=q;POOL.push(q);if(!TOPIC[q.topic]&&q.topic){}})})();
function inTopic(q,id){if(id==='math')return q.topic==='math';return q.topic===id}
// ---------- 音 ----------
var AC=null;function ac(){if(!S.sound)return null;try{if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch(e){AC=null}return AC}
function tone(f,t,d,type,g){var c=ac();if(!c)return;var o=c.createOscillator(),v=c.createGain();o.type=type||'square';o.frequency.value=f;var t0=c.currentTime+t;v.gain.setValueAtTime(0.0001,t0);v.gain.exponentialRampToValueAtTime(g||0.12,t0+0.02);v.gain.exponentialRampToValueAtTime(0.0001,t0+d);o.connect(v);v.connect(c.destination);o.start(t0);o.stop(t0+d+0.05)}
var SFX={tap:function(){tone(660,0,.06,'square',.06)},ok:function(){[523,659,784,1047].forEach(function(f,i){tone(f,i*.07,.18,'triangle',.14)})},ng:function(){tone(180,0,.25,'sawtooth',.1);tone(130,.12,.3,'sawtooth',.1)},lvl:function(){[523,659,784,1047,784,1047,1319].forEach(function(f,i){tone(f,i*.11,.25,'square',.1)})},end:function(){[392,523,659,784].forEach(function(f,i){tone(f,i*.12,.3,'triangle',.14)})}};
var VC={};function vplay(k){if(S.kvoice===false)return;try{var a=VC[k]||(VC[k]=new Audio('voice/'+k+'.mp3'));a.currentTime=0;a.volume=.9;var pr=a.play();if(pr&&pr.catch)pr.catch(function(){})}catch(e){}}
function vpick(p){return p+(1+Math.floor(Math.random()*3))}
function vib(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
function speak(t){if(!S.voice||!('speechSynthesis' in window))return;try{speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';u.rate=1.0;speechSynthesis.speak(u)}catch(e){}}
function burst(el){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;var r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,em=['✦','★','✧','◆'];for(var i=0;i<14;i++){var s=document.createElement('span');s.className='spk';s.textContent=em[i%4];s.style.left=x+'px';s.style.top=y+'px';s.style.color=['#ffd54a','#7cc4ff','#7affc0','#fff'][i%4];var a=Math.random()*6.28,d=60+Math.random()*90;s.style.setProperty('--dx',Math.cos(a)*d+'px');s.style.setProperty('--dy',Math.sin(a)*d-30+'px');document.body.appendChild(s);setTimeout(function(n){n.remove()},1000,s)}}
// ---------- 経験値 ----------
function lvOf(xp){return 1+Math.floor(Math.sqrt(xp/25))}
var TITLES=['みならい','たびびと','ぼうけんしゃ','せんし','きし','まどうし','けんじゃ','だいけんじゃ','れきせんの勇者','でんせつの勇者'];
function titleOf(l){return TITLES[Math.min(TITLES.length-1,Math.floor((l-1)/3))]}
function addXP(n){var b=lvOf(S.xp);S.xp+=n;var a=lvOf(S.xp);if(a>b){SFX.lvl();setTimeout(function(){vplay('lv')},500);var d=document.createElement('div');d.className='lv';d.innerHTML='<div>LEVEL UP!<small>Lv.'+a+'「'+titleOf(a)+'」</small></div>';d.onclick=function(){d.remove()};document.body.appendChild(d);setTimeout(function(){d.remove()},2200)}}
function touchDay(ok){var t=today(),D=S.day[t]||(S.day[t]={n:0,ok:0});D.n++;if(ok)D.ok++;if(S.last!==t){var y=new Date(Date.now()+9*3600e3-864e5).toISOString().slice(0,10);S.streak=(S.last===y)?S.streak+1:1;S.last=t}}
// ---------- 復習箱（ライトナー） ----------
var INT=[0,1,2,4,8,16];
function rec(q,ok){var b=S.box[q.id]||(S.box[q.id]={b:0,due:0,ok:0,ng:0});if(ok){b.ok++;b.b=Math.min(5,b.b+1)}else{b.ng++;b.b=0;if(S.wrong.indexOf(q.id)<0)S.wrong.push(q.id)}b.due=Date.now()+INT[b.b]*864e5;if(ok&&b.b>=3){var i=S.wrong.indexOf(q.id);if(i>=0)S.wrong.splice(i,1)}}
function dueList(){var n=Date.now();return POOL.filter(function(q){var b=S.box[q.id];return b&&b.due<=n&&(b.b<5||b.ng>0)})}
function seen(q){return !!S.box[q.id]}
function shuffle(a,r){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor((r?r():Math.random())*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function pickQs(filter,n){var now=Date.now();var arr=POOL.filter(filter).map(function(q){var b=S.box[q.id],p;if(b&&b.due<=now&&b.b<5)p=0;else if(!b)p=1;else p=2+b.b;return {q:q,p:p+Math.random()*0.9}});arr.sort(function(a,b){return a.p-b.p});return arr.slice(0,n).map(function(x){return x.q})}
// ---------- 画面 ----------
var app=$('#app'),cur=null,TIMER=null;
function stopTimer(){if(TIMER){clearInterval(TIMER);TIMER=null}}
function nav(){var r=location.hash.replace('#','').split('/')[0]||'home';var t=[['home','🏠','ホーム'],['quest','⚔️','クエスト'],['b','📜','B道場'],['book','📖','教科書'],['bag','🎒','ふくろ']];$('#tabs').innerHTML=t.map(function(x){return '<a href="#'+x[0]+'" class="'+(r===x[0]?'on':'')+'"><b>'+x[1]+'</b>'+x[2]+'</a>'}).join('')}
function route(){stopTimer();nav();var h=location.hash.replace('#','').split('/'),r=h[0]||'home';window.scrollTo(0,0);
 var f={home:home,quest:quest,b:bdojo,book:book,bag:bag,guide:guide,set:settings,mock:mockStart,play:play}[r]||home;f(h[1],h[2]);}
window.addEventListener('hashchange',route);
function mascot(){return '<svg class="mascot" viewBox="0 0 100 100"><defs><radialGradient id="mg" cx="40%" cy="35%"><stop offset="0" stop-color="#fff6c2"/><stop offset=".6" stop-color="#ffd54a"/><stop offset="1" stop-color="#e59a00"/></radialGradient></defs><circle cx="50" cy="52" r="38" fill="url(#mg)" stroke="#fff" stroke-width="3"/><path d="M50 6l5 11h-10z" fill="#7cc4ff"/><ellipse cx="38" cy="50" rx="5" ry="7" fill="#2a1d00"/><ellipse cx="62" cy="50" rx="5" ry="7" fill="#2a1d00"/><path d="M40 64q10 10 20 0" stroke="#2a1d00" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="30" cy="62" r="5" fill="#ff9aa2" opacity=".7"/><circle cx="70" cy="62" r="5" fill="#ff9aa2" opacity=".7"/></svg>'}
function stat(){var l=lvOf(S.xp),lo=25*(l-1)*(l-1),hi=25*l*l,p=Math.round((S.xp-lo)/(hi-lo)*100);return {l:l,p:p,need:hi-S.xp}}
function home(){var st=stat(),D=S.day[today()]||{n:0,ok:0},goal=Math.max(10,Math.ceil((POOL.length-Object.keys(S.box).length)/Math.max(1,daysLeft())));var seenN=Object.keys(S.box).length,due=dueList().length;
 app.innerHTML='<div class="win gold"><div class="hero">'+mascot()+'<div style="flex:1"><div class="mut">試験日 2026/12/24 まで</div><div class="count">あと '+daysLeft()+'<small> 日</small></div><div class="mut">Lv.'+st.l+'「'+titleOf(st.l)+'」　🔥'+S.streak+'日連続</div></div></div>'
 +'<div class="bar gold" style="margin-top:8px"><i style="width:'+st.p+'%"></i></div><div class="mut">つぎのレベルまで '+st.need+' XP</div></div>'
 +'<button class="btn pri tile" data-go="daily"><span class="ic">🌅</span>今日のクエスト（10問）<small>きょう '+D.n+'問 / 目標 '+goal+'問・復習待ち '+due+'問</small></button>'
 +'<div class="grid2" style="margin-top:10px"><button class="btn tile" data-go="#quest"><span class="ic">⚔️</span>分野クエスト<small>1ステージ10問</small></button><button class="btn tile" data-go="#b"><span class="ic">📜</span>科目B道場<small>擬似言語を実行して学ぶ</small></button><button class="btn tile" data-go="calc"><span class="ic">🧮</span>計算道場<small>数が毎回かわる</small></button><button class="btn tile" data-go="#mock"><span class="ic">🐉</span>模擬試験<small>第1〜10回・60問</small></button><button class="btn tile" data-go="#book"><span class="ic">📖</span>ぼうけんの書<small>ドラクエで教科書</small></button><button class="btn tile" data-go="#guide"><span class="ic">🗺️</span>攻略マップ<small>24日の作戦</small></button></div>'
 +'<div class="win"><div class="row sp"><span>これまでに解いた問題</span><b>'+seenN+' / '+POOL.length+'</b></div><div class="bar" style="margin-top:6px"><i style="width:'+Math.round(seenN/POOL.length*100)+'%"></i></div></div>'
 +'<div class="row" style="justify-content:center"><a class="mut" href="#set" style="color:var(--mut)">⚙ せってい・きろく</a></div>';
 app.onclick=function(e){var b=e.target.closest('[data-go]');if(!b)return;SFX.tap();var g=b.dataset.go;if(g==='daily')startSession({title:'今日のクエスト',qs:pickQs(function(){return true},10)});else if(g==='calc')startSession({title:'計算道場',qs:pickQs(function(q){return q.isMath},10)});else location.hash=g}}
function quest(){var rows=TOPICS.map(function(t){var qs=POOL.filter(function(q){return inTopic(q,t.id)}),s=qs.filter(seen).length,ok=qs.filter(function(q){var b=S.box[q.id];return b&&b.b>=3}).length;
 return '<button class="btn" data-t="'+t.id+'"><div class="row sp"><span>'+t.ic+' '+esc(t.name)+'<span class="mini">'+esc(t.sub)+'・'+AREA[t.area]+'</span></span><span class="mini" style="text-align:right">定着 '+ok+'/'+qs.length+'<br>挑戦 '+s+'</span></div><div class="bar" style="margin-top:6px"><i style="width:'+Math.round(ok/Math.max(1,qs.length)*100)+'%"></i></div></button>'}).join('');
 app.innerHTML='<h2>⚔️ 分野クエスト</h2><p class="mut">分野をえらぶと10問のステージ。まちがえた問題は「ふくろ」に入って、あとで出ます。</p><div class="list">'+rows+'</div>';
 app.onclick=function(e){var b=e.target.closest('[data-t]');if(!b)return;SFX.tap();var t=TOPIC[b.dataset.t];startSession({title:t.name,qs:pickQs(function(q){return inTopic(q,t.id)},10),topic:t.id})}}
// ---------- 出題 ----------
function play(){if(cur&&cur.qs&&cur.i<=cur.qs.length&&!cur.done)question();else location.replace('#home')}
function startSession(s){if(!s.qs.length){app.innerHTML='<div class="win"><p>この分野の問題はぜんぶ見たよ！ふくろで復習しよう。</p><a class="btn" href="#bag">🎒 ふくろへ</a></div>';return}
 cur={title:s.title,qs:s.qs,i:0,ok:0,ng:[],mock:!!s.mock,deadline:s.deadline,ans:[],topic:s.topic,done:false,setNo:s.setNo||0,mockMin:s.mock?(S.mockMin||90):0};if(location.hash==='#play'){stopTimer();question()}else location.hash='#play'}
function question(){var q=cur.qs[cur.i];if(!q)return finish();var ch=shuffle([q.c].concat(q.w)),hintUsed=false,locked=false;var n=cur.qs.length;
 var T=TOPIC[q.topic]||{name:''};
 app.innerHTML='<div class="hdr"><button class="back" id="bk">←</button><div class="bar"><i style="width:'+(cur.i/n*100)+'%"></i></div><span class="mut">'+(cur.i+1)+'/'+n+'</span>'+(cur.mock?'<span class="timer" id="tm"></span>':'')+'</div>'
 +'<div class="win"><span class="tag">'+esc(T.name||'')+'</span><span class="tag">'+AREA[q.area||'tech']+'</span><div class="qt">'+esc(q.q)+'</div></div>'
 +(cur.mock?'':'<button class="btn sm ghost" id="hb">💡 ヒント（ドラクエでいうと？）</button><div class="win hint" id="hint" hidden><b>💡 ヒント</b><p>'+esc(q.hint||'')+'</p></div>')
 +'<div class="choices">'+ch.map(function(c,i){return '<button class="btn ch" data-i="'+i+'"><span class="no">'+(i+1)+'</span>'+esc(c)+'</button>'}).join('')+'</div><div id="fb"></div>';
 if(cur.mock)tick();
 $('#bk').onclick=function(){if(confirm('とちゅうでやめますか？（ここまでの結果は残ります）')){stopTimer();cur=null;location.hash='#home'}};
 var hb=$('#hb');if(hb)hb.onclick=function(){hintUsed=true;$('#hint').hidden=false;hb.hidden=true;SFX.tap();speak(q.hint)};
 function answer(i){if(locked)return;locked=true;var ok=ch[i]===q.c,btns=app.querySelectorAll('.ch');btns.forEach(function(b,k){b.classList.add(ch[k]===q.c?'right':(k===i?'wrong':'dim'));b.disabled=true});
  rec(q,ok);touchDay(ok);cur.ans.push({id:q.id,ok:ok});if(ok){cur.ok++;SFX.ok();setTimeout(function(){vplay(vpick('ok'))},350);burst(btns[i]);addXP(hintUsed?8:12)}else{cur.ng.push(q.id);SFX.ng();setTimeout(function(){vplay(vpick('ng'))},350);vib(120);addXP(2)}save();
  if(cur.mock){setTimeout(next,350);return}
  var fb=$('#fb');fb.innerHTML='<div class="win fb '+(ok?'ok':'ng')+'"><h3>'+(ok?'⭕ せいかい！ +'+(hintUsed?8:12)+'XP':'❌ ざんねん…')+'</h3>'+(ok?'':'<p>正解：<b>'+esc(q.c)+'</b></p>')+(q.dq?'<div class="dq"><b>🐉 ドラクエでいうと</b><p>'+esc(q.dq)+'</p></div>':'')+'<div class="ex"><b>📘 試験での解説</b><p>'+esc(q.exp||'')+'</p></div><div class="row wrap"><button class="btn sm" id="rd">🔊 読む</button><button class="btn sm ghost" id="rp">🚩 まちがい報告</button></div></div><button class="btn pri" id="nx" style="margin-top:8px;text-align:center">次へ ▶</button>';
  $('#nx').onclick=next;$('#rd').onclick=function(){var was=S.voice;S.voice=true;speak((ok?'正解。':'不正解。正解は'+q.c+'。')+(q.dq||'')+(q.exp||''));S.voice=was};
  $('#rp').onclick=function(){S.reports.push({id:q.id,q:String(q.q).slice(0,60),t:new Date().toISOString()});save();this.textContent='✅ 報告しました';this.disabled=true};
  if(S.voice)speak((ok?'正解。':'不正解。正解は'+q.c+'。')+(q.dq||''));
  setTimeout(function(){fb.scrollIntoView({behavior:'smooth',block:'nearest'})},60)}
 app.querySelectorAll('.ch').forEach(function(b){b.onclick=function(){answer(+b.dataset.i)}});
 cur.key=function(e){if(/^[1-4]$/.test(e.key)){var b=app.querySelectorAll('.ch')[+e.key-1];if(b&&!b.disabled)b.click()}else if(e.key==='Enter'){var n=$('#nx');if(n)n.click()}};}
document.addEventListener('keydown',function(e){if(cur&&cur.key&&location.hash==='#play')cur.key(e)});
function next(){cur.i++;question()}
function tick(){var el=$('#tm');if(!el)return;var left=Math.max(0,Math.round((cur.deadline-Date.now())/1000));el.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');if(left<=0){finish();return}stopTimer();TIMER=setInterval(function(){var l=Math.max(0,Math.round((cur.deadline-Date.now())/1000)),e=$('#tm');if(e)e.textContent=Math.floor(l/60)+':'+String(l%60).padStart(2,'0');if(l<=0){stopTimer();finish()}},1000)}
function finish(){stopTimer();cur.done=true;var n=cur.qs.length,done=cur.ans.length,ok=cur.ok,pct=Math.round(ok/n*100),score=Math.round(ok/n*1000);SFX.end();setTimeout(function(){vplay(ok===n&&n>0?'perfect':'end')},600);
 var star=pct>=90?'★★★':pct>=70?'★★☆':pct>=40?'★☆☆':'☆☆☆';var msg=pct>=90?'すばらしい！このちょうしで！':pct>=70?'いいね！あとすこしで合格圏。':pct>=40?'まだ伸びる！まちがいを復習しよう。':'だいじょうぶ。解説を読んで、もう一度！';
 if(cur.mock){S.bestMock=Math.max(S.bestMock||0,score);if(cur.setNo){S.mockBest=S.mockBest||{};S.mockBest[cur.setNo]=Math.max(S.mockBest[cur.setNo]||0,score)}S.mockHist=(S.mockHist||[]).concat([{t:today(),s:score}]).slice(-20);save()}
 var wrong=cur.ng.map(function(id){return BYID[id]}).filter(Boolean);
 app.innerHTML='<div class="win gold"><div class="stars">'+star+'</div><div class="big">'+ok+' / '+n+'</div><p style="text-align:center">'+msg+(cur.mock?'<br><span class="mut">目安スコア '+score+' / 1000（本番の採点方式とは異なります。合格ラインは試験公式で確認）</span>':'')+(done<n?'<br><span class="mut">未回答 '+(n-done)+'問</span>':'')+'</p></div>'
 +(wrong.length?'<h2>まちがえた問題</h2>'+wrong.map(function(q,i){return '<details><summary>'+esc(String(q.q).slice(0,40))+'…</summary><p>正解：<b>'+esc(q.c)+'</b></p><p class="mut">'+esc(q.dq||'')+'</p><p>'+esc(q.exp||'')+'</p></details>'}).join(''):'<p style="text-align:center">ぜんぶ正解！🎉</p>')
 +'<button class="btn pri" id="again" style="margin-top:10px;text-align:center">もう一度（べつの10問）</button><a class="btn" href="#home" style="margin-top:8px;text-align:center">ホームへ</a>';
 var c0=cur;$('#again').onclick=function(){if(c0.mock){location.hash=c0.setNo?'#mock/'+c0.setNo:'#mock/go';if(location.hash==='#play')return;return}startSession({title:c0.title,topic:c0.topic,qs:c0.topic?pickQs(function(q){return inTopic(q,c0.topic)},10):(c0.title==='計算道場'?pickQs(function(q){return q.isMath},10):pickQs(function(){return true},10))})}}
var MOCKQ={tech:[30,8],mgmt:[7,0],strat:[15,0]}; // [手書き, 計算] 本番の配分（テクノロジ:マネジメント:ストラテジ＝約5:1:2）に近づけた目安
function sh(arr,seed){var r=FEG.rng(seed),a=arr.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(r()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function slice(arr,n,need){var out=[];if(!arr.length)return out;for(var i=0;i<need;i++)out.push(arr[((n-1)*need+i)%arr.length]);return out}
function mockSet(n){var qs=[];['tech','mgmt','strat'].forEach(function(a,k){var hand=sh(POOL.filter(function(q){return q.area===a&&!q.isMath}),101+k),gen=sh(POOL.filter(function(q){return q.area===a&&q.isMath}),202+k);qs=qs.concat(slice(hand,n,MOCKQ[a][0]),slice(gen,n,MOCKQ[a][1]))});
 var seen={},u=[];qs.forEach(function(q){if(!seen[q.id]){seen[q.id]=1;u.push(q)}});var all=POOL.filter(function(q){return !seen[q.id]&&!q.isMath});var f=sh(all,303+n),i=0;while(u.length<60&&i<f.length)u.push(f[i++]);return sh(u,404+n).slice(0,60)}
function mockStart(arg){var min=S.mockMin||90;var best=S.mockBest||{};
 if(arg==='go'||/^\d+$/.test(arg||'')){var n=/^\d+$/.test(arg)?+arg:0;var qs=n?mockSet(n):shuffle(POOL.filter(function(q){return !q.isMath})).slice(0,52).concat(shuffle(POOL.filter(function(q){return q.isMath})).slice(0,8));qs=shuffle(qs);
  startSession({title:n?'模擬試験 第'+n+'回':'模擬試験（ランダム）',qs:qs,mock:true,setNo:n,deadline:Date.now()+min*60e3});return}
 var rows='';for(var i=1;i<=10;i++){var b=best[i];rows+='<a class="btn" href="#mock/'+i+'" style="text-decoration:none;margin:8px 0">第'+i+'回　<span class="mini" style="display:inline">'+(b!=null?'最高 '+b+' / 1000':'まだ未挑戦')+'</span></a>'}
 app.innerHTML='<h2>🐉 模擬試験（科目A）</h2><div class="win gold"><p>1回60問。ヒントなし・答えは最後にまとめて表示されます。</p><div class="row sp"><span>制限時間</span><span class="row"><button class="btn sm '+(min===90?'pri':'ghost')+'" id="m90">本番 90分</button><button class="btn sm '+(min===60?'pri':'ghost')+'" id="m60">特訓 60分</button></span></div><p class="mut">※出題の配分はテクノロジ38・マネジメント7・ストラテジ15の目安です。スコアは「正解数÷60×1000」の目安で、本番の採点方式（IRT）とは異なります。</p></div>'+rows+'<a class="btn pri" href="#mock/go" style="text-decoration:none;text-align:center;margin-top:10px">ランダムで1回</a>';
 $('#m90').onclick=function(){S.mockMin=90;save();mockStart()};$('#m60').onclick=function(){S.mockMin=60;save();mockStart()};app.onclick=null}
// ---------- ふくろ ----------
function bag(){var due=dueList(),wr=S.wrong.map(function(id){return BYID[id]}).filter(Boolean);
 app.innerHTML='<h2>🎒 ふくろ（復習）</h2><div class="win"><div class="row sp"><span>復習待ち</span><b>'+due.length+'問</b></div><div class="row sp"><span>まちがいノート</span><b>'+wr.length+'問</b></div></div>'
 +'<button class="btn pri" id="d" style="text-align:center">復習待ちを解く（最大10問）</button><button class="btn" id="w" style="margin-top:8px;text-align:center">まちがいノートを解く</button>'
 +(wr.length?'<h2 style="margin-top:16px">まちがいノート</h2>'+wr.slice(0,40).map(function(q){return '<details><summary>'+esc(String(q.q).slice(0,38))+'…</summary><p>正解：<b>'+esc(q.c)+'</b></p><p class="mut">'+esc(q.dq||'')+'</p><p>'+esc(q.exp||'')+'</p></details>'}).join(''):'<p class="mut">まだありません。クエストに挑戦しよう！</p>');
 $('#d').onclick=function(){startSession({title:'復習',qs:shuffle(due).slice(0,10)})};$('#w').onclick=function(){startSession({title:'まちがいノート',qs:shuffle(wr).slice(0,10)})}}
// ---------- 教科書 ----------
function book(id){if(id){var t=TOPIC[id];if(!t){location.hash='#book';return}var qs=POOL.filter(function(q){return inTopic(q,id)&&!q.isMath});
 app.innerHTML='<div class="hdr"><a class="back" href="#book">←</a><h2>'+t.ic+' '+esc(t.name)+'</h2></div><div class="win gold"><p>'+esc(t.intro)+'</p></div>'
 +t.pts.map(function(p){return '<div class="pt"><b>'+esc(p[0])+'</b><p style="margin:.2em 0">'+esc(p[1])+'</p>'+(p[2]?'<div class="e">🐉 '+esc(p[2])+'</div>':'')+'</div>'}).join('')
 +'<button class="btn pri" id="go" style="text-align:center;margin:10px 0">この分野の問題に挑戦</button>'
 +(qs.length?'<h3>用語カード（'+qs.length+'）</h3>'+qs.map(function(q){return '<details><summary>'+esc(String(q.q).replace(/\n/g,' ').slice(0,44))+'</summary><p>答え：<b>'+esc(q.c)+'</b></p><p class="mut">🐉 '+esc(q.dq||'')+'</p><p>'+esc(q.exp||'')+'</p></details>'}).join(''):'');
 $('#go').onclick=function(){startSession({title:t.name,topic:id,qs:pickQs(function(q){return inTopic(q,id)},10)})};app.onclick=null;return}
 app.innerHTML='<h2>📖 ぼうけんの書</h2><p class="mut">攻略本の書き方で、教科書を作りました。まず「ドラクエでいうと…」から読んでね。</p><div class="list">'+TOPICS.map(function(t){return '<a class="btn" href="#book/'+t.id+'" style="text-decoration:none">'+t.ic+' '+esc(t.name)+'<span class="mini">'+esc(t.sub)+'</span></a>'}).join('')+'</div>';app.onclick=null}
// ---------- 科目B道場 ----------
function fmtV(v){if(Array.isArray(v))return '{'+v.join(', ')+'}';v=String(v);if(v.charAt(0)==='['&&v.slice(-1)===']')return '{'+v.slice(1,-1).split(',').join(', ')+'}';return v}
function bdojo(id,idx){var B=window.FE_B;if(id){var p=B.filter(function(x){return x.id===id})[0];if(!p){location.hash='#b';return}return bprob(p)}
 app.innerHTML='<h2>📜 科目B道場</h2><p class="mut">試験の科目Bは「擬似言語」というプログラムを読む問題。実行の流れを1行ずつ見ながら、慣れていこう。</p><div class="list">'+B.map(function(p){var d=S.bestB[p.id]||0;return '<a class="btn" href="#b/'+p.id+'" style="text-decoration:none">'+esc(p.title)+'<span class="mini">'+(d?'✅ ':'')+'設問 '+p.calls.length+'問'+(d?'・最高 '+d+'/'+p.calls.length:'')+'</span></a>'}).join('')+'</div>';app.onclick=null}
function bprob(p){var lang='pseudo',qi=0,got=0;
 function code(hl){var L=FEP.render(p,lang);return '<div class="code">'+L.map(function(l,i){return '<div class="ln'+(hl&&l.sid===hl?' hl':'')+'"><span class="no">'+(i+1)+'</span><span>'+esc(l.t)+'</span></div>'}).join('')+'</div>'}
 function draw(){var c=p.calls[qi];var r=FEP.run(p,c.args).ret;var ch=shuffle(optsFor(r));var locked=false,tr=null,ti=0;
  app.innerHTML='<div class="hdr"><a class="back" href="#b">←</a><h2>'+esc(p.title)+'</h2></div><div class="win"><p>🐉 '+esc(p.dq)+'</p><p class="mut">※配列の要素番号は 1 から始まります。</p></div>'
  +'<div class="tabsx">'+FEP.LANGS.map(function(l){return '<button data-l="'+l+'" class="'+(l===lang?'on':'')+'">'+FEP.NAMES[l]+'</button>'}).join('')+'</div><div id="cd">'+code()+'</div><div id="fb"></div>'
  +'<div class="win"><span class="tag">設問 '+(qi+1)+'/'+p.calls.length+'</span><div class="qt">'+esc(p.name)+'('+p.params.map(function(x){return x.n+'＝'+fmtV(c.args[x.n])}).join('、')+') を呼び出したとき、返り値はどれか。</div></div>'
  +'<button class="btn sm ghost" id="tp">💡 ヒント</button><div class="win hint" id="hn" hidden><p>'+esc(p.tips)+'</p></div>'
  +'<div class="choices">'+ch.map(function(v,i){return '<button class="btn ch" data-i="'+i+'"><span class="no">'+(i+1)+'</span>'+esc(v)+'</button>'}).join('')+'</div>';
  app.querySelectorAll('.tabsx button').forEach(function(b){b.onclick=function(){lang=b.dataset.l;app.querySelectorAll('.tabsx button').forEach(function(x){x.classList.toggle('on',x===b)});$('#cd').innerHTML=code(tr&&tr[ti]?tr[ti].sid:0)}});
  $('#tp').onclick=function(){$('#hn').hidden=false;this.hidden=true};
  app.querySelectorAll('.ch').forEach(function(b){b.onclick=function(){if(locked)return;locked=true;var ok=ch[+b.dataset.i]===String(r);app.querySelectorAll('.ch').forEach(function(x,k){x.disabled=true;x.classList.add(ch[k]===String(r)?'right':(x===b?'wrong':'dim'))});
   if(ok){got++;SFX.ok();burst(b);addXP(14)}else{SFX.ng();vib(120);addXP(3)}rec({id:'b-'+p.id+'-'+qi},ok);touchDay(ok);save();
   var run=FEP.run(p,c.args);tr=run.trace;ti=0;
   $('#fb').innerHTML='<div class="win fb '+(ok?'ok':'ng')+'"><h3>'+(ok?'⭕ せいかい！':'❌ ざんねん… 答えは '+esc(r))+'</h3><p>1行ずつ動かして確かめよう。</p><div class="row"><button class="btn sm" id="pv">◀ 戻る</button><button class="btn sm" id="nx2">進む ▶</button><span class="mut" id="si"></span></div><div id="note" class="mut"></div><div class="vars" id="vs"></div></div>';var nb=document.createElement('button');nb.className='btn pri';nb.id='nx';nb.style.cssText='margin-top:8px;text-align:center';nb.textContent=(qi<p.calls.length-1?'次の設問 ▶':'おわり');app.appendChild(nb);
   function show(){var t=tr[ti];if(!t)return;$('#si').textContent=(ti+1)+'/'+tr.length;$('#note').textContent=(t.note||'')+(t.text?'　'+t.text:'');var v=t.vars||{};$('#vs').innerHTML=Object.keys(v).map(function(k){return '<span>'+esc(k)+' ＝ '+esc(fmtV(v[k]))+'</span>'}).join('');$('#cd').innerHTML=code(t.sid)}
   $('#pv').onclick=function(){if(ti>0){ti--;show()}};$('#nx2').onclick=function(){if(ti<tr.length-1){ti++;show()}};show();setTimeout(function(){$('#cd').scrollIntoView({behavior:'smooth',block:'start'})},60);
   $('#nx').onclick=function(){if(qi<p.calls.length-1){qi++;draw()}else{S.bestB[p.id]=Math.max(S.bestB[p.id]||0,got);save();location.hash='#b'}}}})}
 function optsFor(r){var c=[r+1,r-1,r+2,r*2,r-2,r+10,Math.max(0,r-3),r+3];var o=[String(r)],seen={};seen[r]=1;c.forEach(function(x){if(o.length<4&&x>=0&&!seen[x]){seen[x]=1;o.push(String(x))}});var k=5;while(o.length<4){if(!seen[r+k]){seen[r+k]=1;o.push(String(r+k))}k++}return o}
 draw()}
// ---------- 攻略 ----------
function guide(){var d=daysLeft();
 app.innerHTML='<h2>🗺️ 攻略マップ</h2><div class="win gold"><b>試験日まであと '+d+' 日</b><p class="mut">合格の目安は、科目A・科目Bともに600点以上（1000点満点）。最新の基準・出題範囲は必ずIPA公式で確認してください。</p></div>'
 +'<div class="win"><h3>🗓 24日のすすめかた</h3><table class="t"><tr><th>期間</th><th>やること</th></tr><tr><td>〜12/7</td><td>基礎理論・アルゴリズム・コンピュータ構成。計算道場を毎日。科目B道場の基本4本。</td></tr><tr><td>12/8〜14</td><td>OS・DB・ネットワーク・セキュリティ。科目B道場を毎日2本。</td></tr><tr><td>12/15〜19</td><td>開発・マネジメント・ストラテジ。模擬試験を2回。</td></tr><tr><td>12/20〜23</td><td>ふくろ（復習）とまちがいノートだけ。新しいことは増やさない。</td></tr><tr><td>12/24</td><td>朝にヒントなしで10問だけ。前日は早く寝る。</td></tr></table></div>'
 +'<div class="win"><h3>⏱ 科目A（60問・90分）</h3><p>1問1.5分が目安。計算が重い問題は★印だけつけて後回し。最後まで解いて、残り時間で戻る。</p></div>'
 +'<div class="win"><h3>📜 科目B（20問・100分）</h3><p>① 配列の「要素番号が1から」を確認 ② 変数の表を紙に書いて1行ずつ動かす ③ 小さい数で試す。<br>道場の「1行ずつ動かす」ボタンが、この練習です。</p></div>'
 +'<div class="win"><h3>🎒 続けるコツ</h3><p>電車の5分で「今日のクエスト」。まちがいはふくろに入って、日をあけてまた出ます（忘れかけた頃に出るので定着します）。</p></div>'
 +'<div class="win"><h3>🧠 暗記の公式</h3><table class="t"><tr><td>稼働率</td><td>MTBF÷(MTBF＋MTTR)／直列 a×b／並列 1−(1−a)(1−b)</td></tr><tr><td>通信時間</td><td>量(バイト)×8÷(速度×効率)</td></tr><tr><td>損益分岐点</td><td>固定費÷(1−変動費率)</td></tr><tr><td>期待値</td><td>Σ(確率×値)</td></tr><tr><td>二分探索</td><td>2^x ≧ n＋1 の最小x</td></tr></table></div>';app.onclick=null}
// ---------- 設定 ----------
function settings(){var tts=('speechSynthesis' in window);
 app.innerHTML='<h2>⚙ せってい・きろく</h2><div class="win"><div class="sw"><span>🔊 効果音</span><button class="btn sm" id="s1">'+(S.sound?'ON':'OFF')+'</button></div><div class="sw"><span>🎙 キャラ音声（Kokoro）</span><button class="btn sm" id="s3">'+(S.kvoice===false?'OFF':'ON')+'</button></div><div class="sw"><span>🗣 解説の読み上げ'+(tts?'':'（この端末では使えません）')+'</span><button class="btn sm" id="s2">'+(S.voice?'ON':'OFF')+'</button></div></div>'
 +'<div class="win"><h3>きろく</h3><p>XP '+S.xp+'・解いた問題 '+Object.keys(S.box).length+'・連続 '+S.streak+'日・模擬の最高 '+(S.bestMock||0)+'/1000</p></div>'
 +'<div class="win"><h3>🚩 まちがい報告（'+S.reports.length+'件）</h3><p class="mut">問題がおかしいと思ったら、解説の「まちがい報告」を押すとここにたまります。コピーして教えてください。</p><textarea id="rp" readonly>'+esc(S.reports.map(function(r){return r.id+'　'+r.q}).join('\n'))+'</textarea></div>'
 +'<div class="win"><h3>データの引っ越し</h3><p class="mut">スマホとPCで進みぐあいを移すとき用。</p><button class="btn sm" id="ex">書き出し</button> <button class="btn sm" id="im">読み込み</button><textarea id="io" placeholder="ここに表示／貼り付け"></textarea></div>'
 +'<button class="btn ghost" id="rs" style="text-align:center">進みぐあいをリセット</button>';
 $('#s1').onclick=function(){S.sound=!S.sound;save();settings();SFX.tap()};$('#s3').onclick=function(){S.kvoice=(S.kvoice===false);save();settings();vplay('ok1')};$('#s2').onclick=function(){S.voice=!S.voice;save();settings();speak('よみあげをオンにしました')};
 $('#ex').onclick=function(){$('#io').value=JSON.stringify(S)};$('#im').onclick=function(){try{var j=JSON.parse($('#io').value);if(j&&j.v===1){S=j;save();alert('読み込みました');location.hash='#home'}else alert('形式がちがいます')}catch(e){alert('読み込めませんでした')}};
 $('#rs').onclick=function(){if(confirm('本当にリセットしますか？'))if(confirm('もう一度確認：ぜんぶ消えます'))try{ls().removeItem(KEY)}catch(e){}S=loadS();location.hash='#home';route()};app.onclick=null}

// 右クリック・F12・開発者ツール系ショートカットの抑止（簡易。ブラウザのメニューからは開けます）
document.addEventListener('contextmenu',function(e){if(!(e.target&&e.target.tagName==='TEXTAREA'))e.preventDefault()});
document.addEventListener('keydown',function(e){var k=(e.key||'').toLowerCase(),c=e.ctrlKey||e.metaKey;if(e.key==='F12'||(c&&e.shiftKey&&(k==='i'||k==='j'||k==='c'))||(c&&k==='u')||(e.metaKey&&e.altKey&&(k==='i'||k==='j'||k==='c'))){e.preventDefault();e.stopPropagation();return false}},true);
document.addEventListener('dragstart',function(e){e.preventDefault()});
// 起動
try{if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0)navigator.serviceWorker.register('sw.js')}catch(e){}
window.FEQ={mockSet:mockSet,POOL:POOL,BYID:BYID,S:function(){return S},route:route};
if(!location.hash)location.hash='#home';else route();
})();
