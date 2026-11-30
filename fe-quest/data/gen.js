/* 数字が毎回変わる計算問題ジェネレータ（答えは計算で出す）。
   FEG.make(kind, seed) → 問題 / FEG.bank(per) → 全種類 */
(function(root){
function rng(seed){var a=(seed*2654435761+12345)>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function ri(r,a,b){return a+Math.floor(r()*(b-a+1));}
function pick(r,arr){return arr[Math.floor(r()*arr.length)];}
function fmt(x){return String(+(+x).toFixed(6));}
function shuffle(a,r){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(r()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function pad(s,n){while(s.length<n)s='0'+s;return s;}
function uniq(c,cands,extra){var out=[],seen={};seen[c]=1;cands.concat(extra||[]).forEach(function(x){x=String(x);if(!seen[x]){seen[x]=1;out.push(x);}});return out;}
function fin(o,c,cands,extra){var w=uniq(c,cands,extra);var k=1;while(w.length<3){var z=String(isNaN(+c)?c+k:fmt(+c+k*(Math.abs(+c)>20?7:1)));if(z!==String(c)&&w.indexOf(z)<0)w.push(z);k++;}
 o.c=String(c);o.w=w.slice(0,3);return o;}
var K={};
var LAB={};
function def(id,label,topic,area,f){K[id]=f;LAB[id]={label:label,topic:topic,area:area};}
// ---- 基数変換 ----
def('b10to2','10進→2進','base','math',function(r){var n=ri(r,12,200),c=n.toString(2);
 var o={q:'10進数の '+n+' を2進数で表したものはどれか。',hint:'大きい位から順に、128・64・32・16・8・4・2・1 のうち引ける数を探す。',
 dq:'HPのゲージを8個のスイッチ（128,64,32,16,8,4,2,1）で表すと思って。'+n+'から引ける大きいスイッチから順にONにしていく。',
 exp:'128・64・32・16・8・4・2・1 の重みを使って '+n+' を作る。ONの位置を1、OFFを0にすると '+c+'。',p:{n:n}};
 return fin(o,c,[(n+1).toString(2),(n-1).toString(2),c.split('').reverse().join(''),(n^(1<<(c.length-2))).toString(2)]);});
def('b2to10','2進→10進','base','math',function(r){var len=ri(r,5,8),s='1';for(var i=1;i<len;i++)s+=r()<.5?'0':'1';var c=parseInt(s,2);
 var o={q:'2進数 '+s+' を10進数で表したものはどれか。',hint:'右から 1,2,4,8,16… と重みを付けて、1の所だけ足す。',
 dq:'右のスイッチから 1,2,4,8,16,32,64,128 のゴールド。ONのスイッチのゴールドだけ合計する。',exp:'1の桁の重みを足す。'+s+' → '+c+'。',p:{s:s}};
 return fin(o,c,[c+1,c-1,parseInt(s.split('').reverse().join(''),2),c+2]);});
def('h2d','16進→10進','base','math',function(r){var H='0123456789ABCDEF',a=ri(r,1,15),b=ri(r,0,15),s=H[a]+H[b],c=a*16+b;
 var o={q:'16進数 '+s+' を10進数で表したものはどれか。',hint:'上の桁は16倍。A=10,B=11,C=12,D=13,E=14,F=15。',
 dq:'「16」ずつのまとまりが上の桁。'+H[a]+'が'+a+'セットなら'+a+'×16、下の桁'+H[b]+'は'+b+'。',exp:a+'×16＋'+b+'＝'+c+'。',p:{s:s}};
 return fin(o,c,[b*16+a,a*10+b,c+16,c-16]);});
def('d2h','10進→16進','base','math',function(r){var n=ri(r,17,255),c=n.toString(16).toUpperCase();
 var o={q:'10進数の '+n+' を16進数で表したものはどれか。',hint:'16で割った商と余りを、それぞれ1桁の16進にする。',
 dq:n+'を16個ずつの袋に分ける。袋の数が上の桁、余りが下の桁。10以上はA〜F。',exp:n+'÷16＝'+Math.floor(n/16)+' あまり '+(n%16)+'。→ '+c+'。',p:{n:n}};
 var sw=((n%16).toString(16)+Math.floor(n/16).toString(16)).toUpperCase();
 return fin(o,c,[sw,(n+1).toString(16).toUpperCase(),(n-1).toString(16).toUpperCase(),Math.floor(n/10).toString()+(n%10)]);});
def('twos','2の補数','base','math',function(r){var k=ri(r,5,120),c=pad((256-k).toString(2),8);
 var o={q:'8ビットの2の補数表現で、10進数の －'+k+' を表したものはどれか。',hint:'まず '+k+' を8ビットの2進で書き、0と1を反転して、1を足す。',
 dq:'「ビットを全部ひっくり返して、1だけ足す」という呪文を唱える。',exp:k+' ＝ '+pad(k.toString(2),8)+'。反転して '+pad(((~k)&255).toString(2),8)+'、1を足して '+c+'。',p:{k:k}};
 return fin(o,c,[pad(k.toString(2),8),pad(((~k)&255).toString(2),8),'1'+pad(k.toString(2),7),pad((255-k+2).toString(2),8)]);});
def('bitop','ビット演算','base','math',function(r){var a=ri(r,16,255),b=ri(r,16,255),op=pick(r,['AND','OR','XOR']);
 var v=op==='AND'?a&b:op==='OR'?a|b:a^b,c=pad(v.toString(2),8),A=pad(a.toString(2),8),B=pad(b.toString(2),8);
 var o={q:'8ビットの A＝'+A+'、B＝'+B+' について、A '+op+' B の結果はどれか。',hint:op==='AND'?'両方が1の桁だけ1。':op==='OR'?'どちらかが1なら1。':'違う桁だけ1。',
 dq:op==='AND'?'2人とも覚えている呪文（1）だけが合体呪文に使える。':op==='OR'?'どちらかが覚えていれば使える呪文が1。':'片方だけが覚えている呪文が1。',exp:'桁ごとに計算すると '+c+'。',p:{a:a,b:b,op:op}};
 var o2={AND:a&b,OR:a|b,XOR:a^b};var cand=[];['AND','OR','XOR'].forEach(function(x){if(x!==op)cand.push(pad(o2[x].toString(2),8));});cand.push(pad((~v&255).toString(2),8));
 return fin(o,c,cand);});
def('shift','シフト演算','base','math',function(r){var n=ri(r,3,40),k=ri(r,1,3),left=r()<.6,c=left?n*Math.pow(2,k):Math.floor(n/Math.pow(2,k));
 var o={q:'符号なし整数 '+n+' を'+(left?'左':'右')+'に '+k+' ビット論理シフトした値（10進）はどれか。（桁あふれはないものとする）',hint:left?'左1ビットで2倍。':'右1ビットで半分（切捨て）。',
 dq:left?'スイッチを1つ左にずらすと、1個あたりの価値が2倍になる。':'スイッチを右にずらすと半分。小数点以下は消える。',exp:left?n+'×2^'+k+'＝'+c+'。':n+'÷2^'+k+'の商（切捨て）＝'+c+'。',p:{n:n,k:k,left:left}};
 return fin(o,c,[left?Math.floor(n/Math.pow(2,k)):n*Math.pow(2,k),n+k,n*k,left?n*(2*k):n-k]);});
// ---- 信頼性 ----
var AV=[0.9,0.8,0.95,0.7,0.6,0.5];
def('avs','稼働率（直列）','sys','math',function(r){var a=pick(r,AV),b=pick(r,AV),c=fmt(a*b);
 var o={q:'稼働率が '+a+' の装置Aと '+b+' の装置Bを直列に接続したシステムの稼働率はどれか。',hint:'両方が動いていないと全体が動かない → 掛け算。',
 dq:'「勇者」と「僧侶」が両方いないと使えない合体技。2人とも動ける確率を掛け算。',exp:a+'×'+b+'＝'+c+'。',p:{a:a,b:b}};
 return fin(o,c,[fmt(1-(1-a)*(1-b)),fmt((a+b)/2),fmt(a+b),fmt(Math.min(a,b))]);});
def('avp','稼働率（並列）','sys','math',function(r){var a=pick(r,AV),b=pick(r,AV),c=fmt(1-(1-a)*(1-b));
 var o={q:'稼働率が '+a+' の装置Aと '+b+' の装置Bを並列に接続し、どちらか一方が動けば稼働するシステムの稼働率はどれか。',hint:'「両方止まる確率」を1から引く。',
 dq:'2人の僧侶のどちらかがベホイミを唱えられればOK。「2人とも失敗」の確率を1から引く。',exp:'1－(1－'+a+')×(1－'+b+')＝'+c+'。',p:{a:a,b:b}};
 return fin(o,c,[fmt(a*b),fmt((a+b)/2),fmt(Math.max(a,b)),fmt(1-a*b)]);});
def('mtbf','稼働率（MTBF/MTTR）','sys','math',function(r){var f=pick(r,[90,180,270,360,450]),t=pick(r,[10,20,30,40,50]),c=fmt(f/(f+t));
 var o={q:'MTBFが '+f+'時間、MTTRが '+t+'時間のとき、稼働率に最も近い値はどれか。',hint:'稼働率＝MTBF÷(MTBF＋MTTR)。',
 dq:'元気に戦える時間が'+f+'時間、倒れて復活するまで'+t+'時間。全体のうち元気でいる割合。',exp:f+'÷('+f+'＋'+t+')＝'+c+'。',p:{f:f,t:t}};
 return fin(o,c,[fmt(f/t),fmt(t/(f+t)),fmt(1-f/(f+t)+0.01),fmt((f-t)/f)]);});
// ---- 通信 ----
def('comm','通信時間','nw','math',function(r){var s,sp,e,c;for(var i=0;i<50;i++){s=pick(r,[10,20,25,40,50,80,100]);sp=pick(r,[10,20,40,50,100]);e=pick(r,[0.5,0.8]);c=s*8/(sp*e);if(Math.abs(c*10-Math.round(c*10))<1e-9)break;}
 c=fmt(c);var o={q:s+'Mバイトのファイルを、回線速度 '+sp+'Mビット/秒、伝送効率 '+Math.round(e*100)+'% で転送するのにかかる時間（秒）はどれか。（1バイト＝8ビット）',hint:'まずバイトをビットにする（×8）。実効速度＝回線速度×効率。時間＝量÷速度。',
 dq:'荷物'+s+'個を、1秒に'+sp+'個×'+Math.round(e*100)+'%しか運べない馬車で運ぶ。ただしバイト→ビットで8倍に増える。',exp:s+'×8÷('+sp+'×'+e+')＝'+c+'秒。',p:{s:s,sp:sp,e:e}};
 return fin(o,c,[fmt(s/(sp*e)),fmt(s*8/sp),fmt(s*8*e/sp),fmt(s*8/(sp*e)*2)]);});
def('subnet','ホスト数','nw','math',function(r){var p=pick(r,[24,25,26,27,28,29,30]),c=Math.pow(2,32-p)-2;
 var o={q:'サブネットマスク長が /'+p+' のネットワークで、ホストに割り当てられるIPアドレスの最大数はどれか。',hint:'ホスト部は 32－'+p+' ビット。全部0（ネットワークアドレス）と全部1（ブロードキャスト）は使えない。',
 dq:'宿屋の部屋が 2^'+(32-p)+' 部屋。ただし「入口の札」と「全員への放送室」の2部屋は客に貸せない。',exp:'2^'+(32-p)+'－2＝'+c+'。',p:{p:p}};
 return fin(o,c,[c+2,c+1,c*2+2,Math.pow(2,32-p)/2-2]);});
// ---- 確率・統計 ----
def('probat','少なくとも1回','math','math',function(r){var p=pick(r,[0.5,0.2,0.1,0.25]),n=ri(r,2,3),c=fmt(1-Math.pow(1-p,n));
 var o={q:'成功確率が '+p+' の呪文を '+n+' 回続けて唱えるとき、少なくとも1回成功する確率はどれか。',hint:'「少なくとも1回」＝1－「1回も成功しない」。',
 dq:'メダパニが決まる確率が'+p+'。'+n+'回のうち1回でも決まる確率は「全部はずれる確率」を引く。',exp:'1－(1－'+p+')^'+n+'＝'+c+'。',p:{p:p,n:n}};
 return fin(o,c,[fmt(Math.pow(p,n)),fmt(p*n),fmt(Math.pow(1-p,n)),fmt(1-p)]);});
def('expect','期待値','math','math',function(r){var p=pick(r,[0.1,0.2,0.25,0.5]),g=pick(r,[100,200,400,1000]),h=pick(r,[0,10,20,50]),c=fmt(p*g+(1-p)*h);
 var o={q:'確率 '+p+' で '+g+' ゴールド、それ以外のときは '+h+' ゴールドが得られるとき、得られるゴールドの期待値はどれか。',hint:'（確率×値）を全部足す。',
 dq:'宝箱を開けて、当たりなら'+g+'G、はずれなら'+h+'G。何度も開けたときの平均。',exp:p+'×'+g+'＋'+fmt(1-p)+'×'+h+'＝'+c+'。',p:{p:p,g:g,h:h}};
 return fin(o,c,[fmt(p*g),fmt((g+h)/2),fmt(g*(1-p)+h*p),fmt(g+h)]);});
def('mean','平均・中央値','math','math',function(r){var a=[];for(var i=0;i<5;i++)a.push(ri(r,2,20));var s=a.slice().sort(function(x,y){return x-y;}),med=s[2],sum=a.reduce(function(x,y){return x+y;},0),kind=pick(r,['mean','med']);
 var c=kind==='mean'?fmt(sum/5):String(med);
 var o={q:'5体のモンスターのレベルが '+a.join('、')+' のとき、'+(kind==='mean'?'平均値':'中央値')+'はどれか。',hint:kind==='mean'?'全部足して個数で割る。':'小さい順に並べて、まんなかの値。',
 dq:kind==='mean'?'パーティ5人のレベルをならすと？':'レベルが低い順に並んだ5人の、ちょうど真ん中の仲間のレベル。',exp:kind==='mean'?'合計'+sum+'÷5＝'+c+'。':'並べ替えると '+s.join('、')+'。真ん中は '+c+'。',p:{a:a,kind:kind}};
 return fin(o,c,kind==='mean'?[med,s[1],s[3],fmt(sum/4)]:[fmt(sum/5),s[1],s[3],s[0]]);});
def('comb','組合せ・順列','math','math',function(r){var n=ri(r,4,7),k=ri(r,2,3),kind=pick(r,['C','P']);
 function f(x){return x<=1?1:x*f(x-1);}var c=kind==='C'?f(n)/(f(k)*f(n-k)):f(n)/f(n-k);
 var o={q:n+'人の仲間から '+k+' 人を'+(kind==='C'?'選ぶ（順番は関係ない）':'選んで1列に並べる（順番も区別する）')+'方法は何通りか。',hint:kind==='C'?'組合せ nCr。選ぶだけ。':'順列 nPr。並び順も区別する。',
 dq:kind==='C'?'馬車から'+k+'人をパーティに入れる。誰を入れるかだけが問題。':'馬車から'+k+'人を選び、さらに先頭から順に並べる。',exp:kind==='C'?n+'C'+k+'＝'+c+'通り。':n+'P'+k+'＝'+c+'通り。',p:{n:n,k:k,kind:kind}};
 var other=kind==='C'?f(n)/f(n-k):f(n)/(f(k)*f(n-k));
 return fin(o,String(c),[other,Math.pow(n,k),n*k,f(n)]);});
def('bsearch','二分探索の回数','algo','math',function(r){var n=pick(r,[15,31,60,100,255,500,1000,1023]),c=Math.ceil(Math.log2(n+1));
 var o={q:'昇順に整列された '+n+' 個のデータから、二分探索で目的のデータを探すとき、最大の比較回数はどれか。',hint:'1回ごとに半分になる。2^x ≧ n＋1 となる最小のx。',
 dq:'ダンジョンの階層が'+n+'階。「半分の階にワープ」を繰り返して探す。何回でたどり着ける？',exp:'2^'+c+'＝'+Math.pow(2,c)+' ≧ '+(n+1)+'。よって '+c+' 回。',p:{n:n}};
 return fin(o,String(c),[c-1,c+1,Math.floor(n/2),n]);});
def('bep','損益分岐点','st','math',function(r){var F=pick(r,[120,240,300,360,600]),rr=pick(r,[0.4,0.5,0.6,0.25]);var c=F/(1-rr);
 var o={q:'固定費が '+F+' 万円、変動費率が '+Math.round(rr*100)+'% のとき、損益分岐点売上高（万円）はどれか。',hint:'損益分岐点＝固定費÷(1－変動費率)。',
 dq:'宿屋の家賃が'+F+'万G。売上の'+Math.round(rr*100)+'%は仕入れで消える。残りで家賃を払い切れる売上は？',exp:F+'÷(1－'+rr+')＝'+fmt(c)+'万円。',p:{F:F,r:rr}};
 return fin(o,fmt(c),[fmt(F/rr),fmt(F*(1-rr)),fmt(F*(1+rr)),fmt(F+F*rr)]);});
def('raid','RAIDの容量','hw','math',function(r){var lv=pick(r,[0,1,5]),n=lv===1?pick(r,[2,4]):pick(r,[3,4,5]),cap=pick(r,[1,2,4]),c=lv===0?n*cap:lv===1?n*cap/2:(n-1)*cap;
 var o={q:'容量 '+cap+'TBのディスクを '+n+' 台使ってRAID'+lv+'を構成したとき、利用できる容量（TB）はどれか。',hint:lv===0?'RAID0は分散のみ（冗長なし）。':lv===1?'RAID1はミラーリング。半分が複製。':'RAID5は1台分をパリティに使う。',
 dq:lv===0?'荷物を全員に分けて持たせる。全部使える。':lv===1?'同じ荷物を2つの馬車に積む。半分は控え。':'パーティの1人分が「保険」。残りが実際の荷物。',exp:lv===0?n+'×'+cap+'＝'+c+'TB。':lv===1?n+'×'+cap+'÷2＝'+c+'TB。':'('+n+'－1)×'+cap+'＝'+c+'TB。',p:{lv:lv,n:n,cap:cap}};
 return fin(o,String(c),[n*cap,(n-1)*cap,n*cap/2,(n-2)*cap<=0?n*cap+cap:(n-2)*cap]);});
def('cache','実効アクセス時間','hw','math',function(r){var h=pick(r,[0.8,0.9,0.95,0.7]),t1=pick(r,[10,20,5]),t2=pick(r,[100,200,50]),c=fmt(h*t1+(1-h)*t2);
 var o={q:'キャッシュのアクセス時間が '+t1+'ナノ秒、主記憶が '+t2+'ナノ秒、キャッシュのヒット率が '+h+' のとき、実効アクセス時間（ナノ秒）はどれか。',hint:'ヒット率×キャッシュ時間＋(1－ヒット率)×主記憶時間。',
 dq:'ふくろ（近い）の中にある確率が'+h+'。無ければ馬車（遠い）まで取りに行く。平均の取り出し時間。',exp:h+'×'+t1+'＋'+fmt(1-h)+'×'+t2+'＝'+c+'ナノ秒。',p:{h:h,t1:t1,t2:t2}};
 return fin(o,c,[fmt(h*t2+(1-h)*t1),fmt((t1+t2)/2),fmt(t1+t2),fmt(h*t1)]);});
def('cpu','CPU実行時間','hw','math',function(r){var f=pick(r,[1,2,4]),cpi=pick(r,[1,2,4]),n=pick(r,[10,20,40]),c=fmt(n*cpi/f/10);
 var o={q:'クロック周波数 '+f+'GHz のCPUが、平均CPI＝'+cpi+' で '+n+'億命令を実行するのにかかる時間（秒）はどれか。',hint:'時間＝命令数×CPI÷クロック周波数。億とGHzは単位がそろう（億＝10^8、G＝10^9）。',
 dq:'1秒に'+f+'0億回の足ふみ。1回の行動に'+cpi+'回かかる行動を'+n+'億回行う。',exp:n+'×10^8×'+cpi+'÷('+f+'×10^9)＝'+c+'秒。',p:{f:f,cpi:cpi,n:n}};
 return fin(o,c,[fmt(n*f/cpi/10),fmt(n*cpi*f/10),fmt(n*cpi/f),fmt(n/f/10)]);});
def('img','画像のデータ量','base','math',function(r){var w=pick(r,[800,1000,1200,1600]),h=pick(r,[600,500,1000,1200]),b=pick(r,[8,16,24]),c=fmt(w*h*b/8/1e6);
 var o={q:'横 '+w+'、縦 '+h+' ピクセルで、1ピクセルあたり '+b+' ビットの非圧縮画像のデータ量（Mバイト）はどれか。（1Mバイト＝10^6バイト）',hint:'ピクセル数×ビット数÷8＝バイト数。',
 dq:'マス目'+w+'×'+h+'に、1マスあたり'+b+'ビットの色の情報を入れる。',exp:w+'×'+h+'×'+b+'÷8÷10^6＝'+c+'Mバイト。',p:{w:w,h:h,b:b}};
 return fin(o,c,[fmt(w*h*b/1e6),fmt(w*h/1e6),fmt(w*h*b/8/1024/1024*8),fmt(w*h*b/16/1e6)]);});
// ---- アルゴリズム（シミュレーション） ----
function lruFaults(seq,m){var mem=[],t={},f=0;seq.forEach(function(p,i){if(mem.indexOf(p)<0){f++;if(mem.length>=m){var old=mem[0];mem.forEach(function(x){if(t[x]<t[old])old=x;});mem.splice(mem.indexOf(old),1);}mem.push(p);}t[p]=i;});return f;}
function fifoFaults(seq,m){var q=[],f=0;seq.forEach(function(p){if(q.indexOf(p)<0){f++;if(q.length>=m)q.shift();q.push(p);}});return f;}
def('page','ページ置換','os','math',function(r){var seq=[];for(var i=0;i<10;i++)seq.push(ri(r,1,4));var m=3,kind=pick(r,['FIFO','LRU']),c=kind==='FIFO'?fifoFaults(seq,m):lruFaults(seq,m);
 var o={q:'主記憶に3ページ分の領域がある。ページの参照順が '+seq.join(' → ')+' のとき、'+kind+' 方式でページ置換したときのページフォールトの回数はどれか。（最初は空とする）',
 hint:kind==='FIFO'?'一番古く入れたものを追い出す。':'一番長く使われていないものを追い出す。',dq:'馬車（主記憶）の席は3つ。'+(kind==='FIFO'?'一番先に乗った仲間':'一番長く出番がなかった仲間')+'を降ろして、新しい仲間を乗せる。乗せ替えが起きた回数を数える。',
 exp:'一つずつシミュレーションして、主記憶にないページが参照された回数を数える → '+c+'回。',p:{seq:seq,m:m,kind:kind}};
 var oth=kind==='FIFO'?lruFaults(seq,m):fifoFaults(seq,m);return fin(o,String(c),[oth,c+1,c-1,c+2,Math.max(1,c-2)]);});
def('stack','スタックの操作','algo','math',function(r){var ops=[],st=[],n=ri(r,5,7),next=1,txt=[];for(var i=0;i<n;i++){if(st.length===0||r()<.6){ops.push(['push',next]);st.push(next);txt.push('PUSH '+next);next++;}else{var v=st.pop();ops.push(['pop']);txt.push('POP');}}
 var c=st.length?String(st[st.length-1]):'空';if(!st.length){return K.stack(rng(Math.floor(r()*1e9)));}
 var o={q:'空のスタックに対して、次の操作を順に行った。最後の状態で、スタックの一番上（次にPOPで取り出される値）はどれか。\n'+txt.join('、'),hint:'スタックは後に入れたものから出る（LIFO）。',
 dq:'ふくろに道具を入れる。取り出すときは、いちばん最後に入れたものが一番上にある。',exp:'順にシミュレーションすると、スタックの中身は（下→上）'+st.join('、')+'。一番上は '+c+'。',p:{ops:ops}};
 return fin(o,c,[st[0],next-1,next,'空']);});
def('bubble','バブルソート','algo','math',function(r){var a=[];for(var i=0;i<5;i++)a.push(ri(r,1,9));var b=a.slice();for(var j=0;j<b.length-1;j++){if(b[j]>b[j+1]){var t=b[j];b[j]=b[j+1];b[j+1]=t;}}var c=b.join(' ');
 var o={q:'配列 '+a.join(' ')+' に対して、隣り合う要素を先頭から順に比較し、左が大きければ入れ替える操作を1回（1パス）行った結果はどれか。',hint:'左から順に、となり同士を見て大きい方を右へ。',
 dq:'横一列に並んだ仲間を、左から順に「となりと比べて強いほうを右へ」と入れ替えていく。1回通しで見ていく。',exp:'先頭から順に比較・交換すると '+c+'。（最大値が右端へ）',p:{a:a}};
 var s=a.slice().sort(function(x,y){return x-y;}).join(' ');var rv=a.slice().reverse().join(' ');var sw=a.slice();var tt=sw[0];sw[0]=sw[1];sw[1]=tt;
 return fin(o,c,[s,rv,sw.join(' '),a.join(' ')]);});
def('hash','ハッシュ','algo','math',function(r){var m=pick(r,[5,7,10]),k=ri(r,20,99),c=k%m;
 var o={q:'ハッシュ関数 h(x)＝x mod '+m+' で、キー '+k+' が格納される位置（0〜'+(m-1)+'）はどれか。',hint:k+'を'+m+'で割った余り。',dq:k+'番のカードを'+m+'つの引き出しに振り分ける。余りの番号の引き出しへ。',exp:k+'÷'+m+'＝'+Math.floor(k/m)+' あまり '+c+'。',p:{m:m,k:k}};
 return fin(o,String(c),[Math.floor(k/m)%m,(c+1)%m,(m-1-c+m)%m,(c+2)%m]);});
// ---- 追加：図形・グラフ・工程・論理など ----
function bstIns(t,v){if(!t)return {v:v,l:null,r:null};if(v<t.v)t.l=bstIns(t.l,v);else t.r=bstIns(t.r,v);return t;}
function trav(t,k,out){if(!t)return;if(k==='pre')out.push(t.v);trav(t.l,k,out);if(k==='in')out.push(t.v);trav(t.r,k,out);if(k==='post')out.push(t.v);}
def('tree','二分木の巡回','algo','math',function(r){var vals=shuffle9(r,6),t=null;vals.forEach(function(v){t=bstIns(t,v)});var k=pick(r,['pre','post','pre','post','in']),out=[];trav(t,k,out);var nm={pre:'行きがけ順（前順：根→左→右）',in:'通りがけ順（中順：左→根→右）',post:'帰りがけ順（後順：左→右→根）'}[k];
 var c=out.join(' ');var o={q:'空の二分探索木に、値 '+vals.join('、')+' をこの順に挿入した。（各節点は、左の子孫より大きく、右の子孫より小さい値を持つ）この木を'+nm+'でたどったときの出力はどれか。',hint:'まず1つずつ挿入して木を描く。小さければ左、大きければ右へ進む。',
 dq:'ダンジョンの分かれ道。小さい数は左の道、大きい数は右の道へ進む。木を描いてから、決まった順に歩く。',exp:'木を描き、'+nm+'で巡回すると '+c+'。',p:{vals:vals,k:k}};
 var oo=[];['pre','in','post'].forEach(function(x){if(x!==k){var a=[];trav(t,x,a);oo.push(a.join(' '))}});oo.push(out.slice().reverse().join(' '));return fin(o,c,oo);});
function shuffle9(r,n){var a=[1,2,3,4,5,6,7,8,9];for(var i=a.length-1;i>0;i--){var j=Math.floor(r()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a.slice(0,n);}
def('path','最短経路','algo','math',function(r){var N=['A','B','C','D','E'],E=[],i;for(i=0;i<4;i++)E.push([i,i+1,ri(r,1,9)]);var ex=[[0,2],[1,3],[2,4],[0,3],[1,4]];shuffle(ex,r).slice(0,3).forEach(function(e){E.push([e[0],e[1],ri(r,1,9)])});
 var INF=1e9,d=[0,INF,INF,INF,INF],done=[0,0,0,0,0];for(var it=0;it<5;it++){var u=-1;for(i=0;i<5;i++)if(!done[i]&&(u<0||d[i]<d[u]))u=i;done[u]=1;E.forEach(function(e){if(e[0]===u&&d[u]+e[2]<d[e[1]])d[e[1]]=d[u]+e[2];if(e[1]===u&&d[u]+e[2]<d[e[0]])d[e[0]]=d[u]+e[2];});}
 var c=d[4];var o={q:'町A〜Eを結ぶ道がある（日数）：'+E.map(function(e){return N[e[0]]+'－'+N[e[1]]+'：'+e[2]+'日'}).join('、')+'。どの道も両方向に通れる。町Aから町Eまでの最短日数はどれか。',hint:'Aから近い町から順に、最短日数を確定させていく。',
 dq:'ルーラが使えない序盤。町から町へ歩いて移動する日数が決まっている。いちばん早く着く道を探す。',exp:'Aからの最短日数を順に確定させると、Eまで '+c+' 日。',p:{E:E}};
 return fin(o,String(c),[c+1,c+2,c-1,c+3,Math.max(1,c-2)]);});
var EXPR=[['(A AND B) OR C',function(a,b,c){return (a&&b)||c}],['NOT (A OR B) AND C',function(a,b,c){return !(a||b)&&c}],['(A XOR B) AND C',function(a,b,c){return (a!==b)&&c}],['A AND (B OR NOT C)',function(a,b,c){return a&&(b||!c)}],['NOT A OR (B AND C)',function(a,b,c){return !a||(b&&c)}]];
def('logic','論理式','base','math',function(r){var ei=ri(r,0,EXPR.length-1),e=EXPR[ei],T=[],F=[];for(var m=0;m<8;m++){var a=(m>>2)&1,b=(m>>1)&1,c=m&1;(e[1](!!a,!!b,!!c)?T:F).push([a,b,c]);}
 if(T.length<1||F.length<3)return K.logic(rng(Math.floor(r()*1e9)));var tv=pick(r,T),fs=shuffle(F,r).slice(0,3);function s(x){return 'A='+x[0]+'、B='+x[1]+'、C='+x[2]}
 var o={q:'論理式「'+e[0]+'」の値が 1（真）になる A、B、C の組合せはどれか。',hint:'1つずつ代入して、AND・OR・NOT・XOR を順に計算する。',
 dq:'3人の仲間（A・B・C）が「呪文を使えるなら1」。条件の式が成り立つ組合せを探す。',exp:'各組合せを代入すると、「'+s(tv)+'」だけが真になる。',p:{ei:ei,combos:[tv].concat(fs)}};return fin(o,s(tv),fs.map(s));});
def('disc','定価と利益','st','math',function(r){var cost,m,d,sell;for(var i=0;i<60;i++){cost=pick(r,[1000,2000,4000,5000]);m=pick(r,[20,30,50,40]);d=pick(r,[10,20,25]);var lst=cost*(100+m)/100;sell=lst*(100-d)/100;if(Math.abs(sell-Math.round(sell))<1e-9&&sell>cost)break;}
 var lst=cost*(100+m)/100,c=sell-cost;var o={q:'原価 '+cost+' ゴールドの商品に '+m+'% の利益を見込んで定価を付けた。この定価の '+d+'% 引きで売ったときの、1個あたりの利益（ゴールド）はどれか。',hint:'定価＝原価×(1＋利益率)。売値＝定価×(1－値引率)。利益＝売値－原価。',
 dq:'道具屋が仕入れ値に上乗せして売り値をつける。さらに「セール」で値引きしたときの、もうけ。',exp:'定価＝'+cost+'×'+(100+m)/100+'＝'+lst+'。売値＝'+lst+'×'+(100-d)/100+'＝'+sell+'。利益＝'+sell+'－'+cost+'＝'+c+'。',p:{cost:cost,m:m,d:d}};
 return fin(o,fmt(c),[fmt(lst-cost),fmt(lst*d/100),fmt(cost*m/100-cost*d/100),fmt(sell)]);});
function rrEnd(b,q,idx){var rem=b.slice(),t=0,end=[],left=b.length,i=0;while(left>0){if(rem[i]>0){var u=Math.min(q,rem[i]);t+=u;rem[i]-=u;if(rem[i]===0){end[i]=t;left--;}}i=(i+1)%b.length;}return end[idx];}
def('rr','ラウンドロビン','os','math',function(r){var b=[ri(r,2,9),ri(r,2,9),ri(r,2,9)],q=pick(r,[2,3,4]),idx=ri(r,0,2),N=['A','B','C'],c=rrEnd(b,q,idx);
 var o={q:'プロセスA、B、Cの処理時間がそれぞれ '+b.join('、')+' ミリ秒で、すべて時刻0に到着済み。タイムクォンタム '+q+' ミリ秒のラウンドロビン方式（A→B→C→A…の順）で処理するとき、プロセス'+N[idx]+'が終了する時刻（ミリ秒）はどれか。（切替え時間は無視する）',hint:'順番に最大'+q+'ミリ秒ずつ処理し、終わっていなければ列の最後へ。',
 dq:'3人が順番に'+q+'ターンずつ行動する。自分の行動が全部終わるのは何ターン目？',exp:'順に実行して時刻を追うと、'+N[idx]+'の終了は '+c+' ミリ秒。',p:{b:b,q:q,idx:idx}};
 return fin(o,String(c),[c+q,c-1,c+1,b[0]+b[1]+b[2],Math.max(1,c-q)]);});
var CPMT=[['A→B→D→E','A→C→D→E'],['A→B→E','A→C→D→E']];
def('cpm','クリティカルパス','pm','math',function(r){var t=ri(r,0,1),d={A:ri(r,1,6),B:ri(r,1,9),C:ri(r,1,9),D:ri(r,1,6),E:ri(r,1,5)},p1,p2;
 if(t===0){p1=d.A+d.B+d.D+d.E;p2=d.A+d.C+d.D+d.E}else{p1=d.A+d.B+d.E;p2=d.A+d.C+d.D+d.E}
 var c=Math.max(p1,p2);var o={q:'作業A〜Eの日数は、'+['A','B','C','D','E'].map(function(k){return k+'：'+d[k]+'日'}).join('、')+'。先行関係は '+CPMT[t].join(' と ')+'（Aが最初、Eが最後）。プロジェクトの最短所要日数はどれか。',hint:'どちらの経路も計算して、長いほうが全体の日数（クリティカルパス）。',
 dq:'2つの道を同時に進むパーティ。どちらの道も着くまで、次へは進めない。遅いほうの道が全体の日数を決める。',exp:'経路1＝'+p1+'日、経路2＝'+p2+'日。長いほう＝'+c+'日がクリティカルパス。',p:{t:t,d:d}};
 return fin(o,String(c),[Math.min(p1,p2),p1+p2,c+1,c-1,c+d.B]);});
def('pert','PERT三点見積り','pm','math',function(r){var a,m,b;for(var i=0;i<80;i++){a=ri(r,2,10);m=ri(r,a,a+8);b=ri(r,m,m+14);if((a+4*m+b)%6===0)break;}
 var c=(a+4*m+b)/6;var o={q:'ある作業の見積りは、楽観値 '+a+'日、最可能値 '+m+'日、悲観値 '+b+'日である。PERT法による期待所要日数はどれか。',hint:'(楽観＋4×最可能＋悲観)÷6。',dq:'「最短・ふつう・最悪」の3つの見込みから、ふつうを重く見て平均を出す。',exp:'('+a+'＋4×'+m+'＋'+b+')÷6＝'+c+'日。',p:{a:a,m:m,b:b}};
 return fin(o,fmt(c),[fmt((a+m+b)/3),fmt((a+b)/2),m,fmt((a+2*m+b)/4)]);});
def('evm','EVMの指標','pm','math',function(r){var EV=pick(r,[180,360,720]),x=pick(r,[0.75,0.8,0.9,1.25,1.5]),kind=pick(r,['SPI','CPI']),y=pick(r,[0.8,0.9,1.5,1.25]),PV=EV/(kind==='SPI'?x:y),AC=EV/(kind==='CPI'?x:y),c=fmt(x);
 var o={q:'プロジェクトの現時点で、計画値(PV)＝'+fmt(PV)+'、出来高(EV)＝'+EV+'、実コスト(AC)＝'+fmt(AC)+'（単位は万円）のとき、'+(kind==='SPI'?'スケジュール効率指標 SPI':'コスト効率指標 CPI')+'はどれか。',hint:'SPI＝EV÷PV、CPI＝EV÷AC。',dq:'予定していた進み具合（PV）と、実際の進み（EV）、使ったゴールド（AC）の比べ方。',exp:(kind==='SPI'?'SPI＝EV÷PV＝'+EV+'÷'+fmt(PV):'CPI＝EV÷AC＝'+EV+'÷'+fmt(AC))+'＝'+c+'。',p:{EV:EV,PV:PV,AC:AC,kind:kind}};
 var f2=function(v){return fmt(+(+v).toFixed(2))};var oth=kind==='SPI'?EV/AC:EV/PV;return fin(o,c,[f2(oth),f2(PV/EV),f2(AC/EV),f2(EV/(PV+AC))]);});
def('bitsn','ビット数と表現できる数','base','math',function(r){var n=pick(r,[6,8,10,12,16]),kind=pick(r,['types','umax','smax']),c=kind==='types'?Math.pow(2,n):kind==='umax'?Math.pow(2,n)-1:Math.pow(2,n-1)-1;
 var o={q:n+'ビットで'+(kind==='types'?'表現できる値の種類は何通りか。':kind==='umax'?'表現できる符号なし整数の最大値（10進）はどれか。':'表現できる2の補数表現の整数の最大値（10進）はどれか。'),hint:kind==='types'?'1ビットで2通り。nビットで2のn乗。':kind==='umax'?'全部1のとき。2のn乗から1を引く。':'先頭は符号ビット。残りが全部1のとき。',
 dq:'スイッチがnこ。それぞれON/OFFの2通りなので、2を n 回かける。',exp:kind==='types'?'2^'+n+'＝'+c+'。':kind==='umax'?'2^'+n+'－1＝'+c+'。':'2^('+n+'－1)－1＝'+c+'。',p:{n:n,kind:kind}};
 return fin(o,String(c),[Math.pow(2,n),Math.pow(2,n)-1,Math.pow(2,n-1),Math.pow(2,n-1)-1,Math.pow(2,n)+1]);});
def('sound','音声データ量','base','math',function(r){var f=pick(r,[8,16,32,48]),b=pick(r,[8,16]),ch=pick(r,[1,2]),s=pick(r,[10,30,60]),c=f*b*ch*s/8;
 var o={q:'標本化周波数 '+f+'kHz、量子化ビット数 '+b+'ビット、'+(ch===1?'モノラル':'ステレオ（2チャネル）')+'で '+s+' 秒間録音した非圧縮の音声データ量（キロバイト）はどれか。（1kHz＝1000回/秒、1キロバイト＝1000バイト）',hint:'1秒あたりのビット数＝周波数×ビット数×チャネル数。×秒数、÷8でバイトへ。',
 dq:'1秒に'+f+'000回、音の高さを'+b+'ビットで記録する。それを'+s+'秒間、全部つなげたときの大きさ。',exp:f+'×'+b+'×'+ch+'×'+s+'÷8＝'+c+'キロバイト。',p:{f:f,b:b,ch:ch,s:s}};
 return fin(o,String(c),[c*8,c/8,f*b*s/8*(ch===1?2:1),c*2]);});
def('addr','配列のアドレス','algo','math',function(r){var base=pick(r,[1000,2000,5000,8000]),sz=pick(r,[2,4,8]),i=ri(r,3,12),c=base+(i-1)*sz;
 var o={q:'配列 a の先頭要素 a[1] が '+base+' 番地にあり、1要素が '+sz+' バイトである。a['+i+'] が格納されている先頭の番地はどれか。（要素番号は 1 から始まる）',hint:'a[1]から数えて、何要素ぶん離れているかを考える。',dq:'道具の並んだ棚。1番目の棚の位置と1マスの幅から、'+i+'番目の棚の位置を求める。',exp:base+'＋('+i+'－1)×'+sz+'＝'+c+'。',p:{base:base,sz:sz,i:i}};
 return fin(o,String(c),[base+i*sz,base+(i-2)*sz,base+(i-1),base+sz*i*2]);});
def('badd','2進数の加算','base','math',function(r){var a=ri(r,20,120),b=ri(r,20,120),c=pad((a+b).toString(2),8);
 var o={q:'8ビットの2進数 '+pad(a.toString(2),8)+' と '+pad(b.toString(2),8)+' を加算した結果（8ビット）はどれか。',hint:'右の桁から足す。1＋1＝10（桁上がり）。',dq:'スイッチを右から足していく。2つ目のスイッチが入ったら、左隣へ繰り上げ。',exp:'10進で '+a+'＋'+b+'＝'+(a+b)+'。2進にすると '+c+'。',p:{a:a,b:b}};
 return fin(o,c,[pad((a+b+1).toString(2),8),pad((a+b-1).toString(2),8),pad((a^b).toString(2),8),pad((a|b).toString(2),8)]);});
def('selsort','選択ソート','algo','math',function(r){var a=shuffle9(r,5);var k=ri(r,1,2),b=a.slice();for(var p=0;p<k;p++){var m=p;for(var j=p+1;j<5;j++)if(b[j]<b[m])m=j;var t=b[p];b[p]=b[m];b[m]=t;}if(b.join(' ')===a.join(' ')&&k===1&&a[0]===Math.min.apply(null,a))return K.selsort(rng(Math.floor(r()*1e9)));var c=b.join(' ');
 var o={q:'配列 '+a.join(' ')+' に選択ソート（昇順）を行う。各パスで、未整列部分の最小値を探して、その部分の先頭要素と交換する。'+k+'パス終了時点の配列はどれか。',hint:'1パス目：全体で最小を探して先頭と交換。2パス目：残りで最小を探して2番目と交換。',dq:'強い順に並べたい。まず一番弱い仲間を先頭の席の仲間と入れ替える。次は残りの中でまた一番弱い仲間を2番目の席へ。',exp:'パスごとに最小値を先頭へ交換していくと '+c+'。',p:{a:a,k:k}};
 return fin(o,c,[a.slice().sort(function(x,y){return x-y}).join(' '),a.join(' '),b.slice().reverse().join(' '),(function(){var z=b.slice();var t=z[0];z[0]=z[4];z[4]=t;return z.join(' ')})()]);});

// ---- 図形（ドラクエのマップや画面で考える） ----
def('rect','長方形の面積・まわり','math','math',function(r){var w=ri(r,3,20),h=ri(r,2,15),kind=pick(r,['area','peri']),c=kind==='area'?w*h:2*(w+h);
 var o={q:'横 '+w+'マス、縦 '+h+'マスの長方形の部屋がある。この部屋の'+(kind==='area'?'マスの総数（面積）':'まわりの長さ（マス）')+'はどれか。',hint:kind==='area'?'面積＝横×縦。':'まわり＝(横＋縦)×2。',dq:'ダンジョンの部屋を上から見たマップ。'+(kind==='area'?'床のマスをぜんぶ数える。':'壁にそって1周するときの歩数。'),exp:kind==='area'?w+'×'+h+'＝'+c+'。':'('+w+'＋'+h+')×2＝'+c+'。',p:{w:w,h:h,kind:kind}};
 return fin(o,String(c),[kind==='area'?2*(w+h):w*h,w+h,w*h+w,2*w*h]);});
def('tri','三角形の面積','math','math',function(r){var b=pick(r,[4,6,8,10,12,14]),h=pick(r,[3,5,6,7,9,10]),c=b*h/2;
 var o={q:'底辺 '+b+'、高さ '+h+' の三角形の面積はどれか。',hint:'三角形の面積＝底辺×高さ÷2。',dq:'同じ底辺と高さの長方形の、ちょうど半分。',exp:b+'×'+h+'÷2＝'+fmt(c)+'。',p:{b:b,h:h}};
 return fin(o,fmt(c),[b*h,b+h,fmt(b*h/3),fmt((b+h)/2)]);});
def('cube','直方体の体積','math','math',function(r){var a=ri(r,2,9),b=ri(r,2,9),c0=ri(r,2,9),c=a*b*c0;
 var o={q:'縦 '+a+'、横 '+b+'、高さ '+c0+' の直方体の宝箱の体積はどれか。',hint:'体積＝縦×横×高さ。',dq:'ふくろの中に1マスずつ道具を積み上げたときの数。',exp:a+'×'+b+'×'+c0+'＝'+c+'。',p:{a:a,b:b,c:c0}};
 return fin(o,String(c),[a*b+c0,a+b+c0,2*(a*b+b*c0+a*c0),a*b*c0+a]);});
var TRI=[[3,4,5],[5,12,13],[6,8,10],[8,15,17],[9,12,15]];
def('dist','2点間の直線距離','math','math',function(r){var t=pick(r,TRI),k=pick(r,[1,2]),dx=t[0]*k,dy=t[1]*k,c=t[2]*k;
 var o={q:'マップ上で、勇者が(0, 0)、宝箱が('+dx+', '+dy+')にある。2点を結ぶ直線距離はどれか。（1マス＝1）',hint:'直角三角形の斜辺。三平方の定理 a²＋b²＝c²。',dq:'たて・よこに進む代わりに、ルーラのようにまっすぐ飛んだときの距離。',exp:'√('+dx+'²＋'+dy+'²)＝√'+(dx*dx+dy*dy)+'＝'+c+'。',p:{dx:dx,dy:dy}};
 return fin(o,String(c),[dx+dy,Math.abs(dx-dy),c+1,c-1]);});
def('mdist','マンハッタン距離','algo','math',function(r){var x1=ri(r,0,9),y1=ri(r,0,9),x2=ri(r,0,9),y2=ri(r,0,9);while(x1===x2&&y1===y2)x2=ri(r,0,9);var c=Math.abs(x1-x2)+Math.abs(y1-y2);
 var o={q:'格子状のマップで、('+x1+', '+y1+')から('+x2+', '+y2+')まで、たて・よこにだけ進むときの最短の歩数はどれか。',hint:'横の差と縦の差を足す。',dq:'ななめには進めないフィールドで、目的地までのマス数。',exp:'|'+x1+'－'+x2+'|＋|'+y1+'－'+y2+'|＝'+c+'。',p:{x1:x1,y1:y1,x2:x2,y2:y2}};
 return fin(o,String(c),[Math.max(Math.abs(x1-x2),Math.abs(y1-y2)),Math.abs(x1-x2)*Math.abs(y1-y2),c+1,Math.max(0,c-1)]);});
def('screen','画面の画素数','base','math',function(r){var R=[[640,480],[800,600],[1024,768],[1280,720],[1920,1080]],d=pick(r,R),c=d[0]*d[1];
 var o={q:'横 '+d[0]+'、縦 '+d[1]+' ドットの画面の画素（ドット）の総数はどれか。',hint:'横×縦。',dq:'マス目の数を数える。',exp:d[0]+'×'+d[1]+'＝'+c+'。',p:{w:d[0],h:d[1]}};
 return fin(o,String(c),[d[0]+d[1],c/2,c*2,d[0]*d[1]+d[0]]);});

// ---- 公開API ----
var KINDS=Object.keys(K);
function make(kind,seed){var r=rng(seed*131+kind.length*17+kind.charCodeAt(0)*7+kind.charCodeAt(kind.length-1));var o=K[kind](r);var m=LAB[kind];o.id='g-'+kind+'-'+seed;o.topic=m.topic;o.area=m.area==='math'?'tech':m.area;o.gen=kind;o.seed=seed;o.label=m.label;o.isMath=true;
 // 正解・誤答の重複チェック
 var all=[o.c].concat(o.w);var set={};all.forEach(function(x){set[x]=1;});if(Object.keys(set).length!==4)return null;return o;}
function bank(per){var out=[],seen={};KINDS.forEach(function(k){var n=0,s=1;while(n<per&&s<per*40){var q=make(k,s++);if(q&&!seen[q.q]){seen[q.q]=1;out.push(q);n++;}}});return out;}
root.FEG={make:make,bank:bank,KINDS:KINDS,LAB:LAB,rng:rng,_lru:lruFaults,_fifo:fifoFaults};
})(typeof window!=='undefined'?window:globalThis);
