/* 月のルーレット — メダルの大広間の台(casino_roulette.js)
* ヨーロッパ式37マス・月の倍率・レーストラック・three.js の立体の盤。
* 古い iPhone のため var と function だけで書く。外の部品なし・画像なし(全部 canvas で描く)。
* 止まる数字は回す前にくじで決め、玉の動きはそれに合わせて見せる。
*/
(function(){
'use strict';
var TAU=Math.PI*2,PI=Math.PI;
var ORDER=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
var REDS=[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36],RED={},IDX=[],i;
for(i=0;i<REDS.length;i++)RED[REDS[i]]=1;
for(i=0;i<37;i++)IDX[ORDER[i]]=i;
var STEP=TAU/37;
function colOf(n){return n===0?0:(RED[n]?1:2);}
var CFILL=['#1c7457','#a61f3c','#161b31'];
var GOLD='#e3c27a';
var MIN="'Hiragino Mincho ProN','Yu Mincho','Noto Serif JP',serif";
var GOTH="'Hiragino Sans','Hiragino Kaku Gothic ProN','Noto Sans JP',sans-serif";

// ---- 月の倍率の出方(特別な回・星座の分も入れて、1点の払い戻し率が約97%になるように合わせた) ----
// 何こ光るか [数, 重み] / 倍率 [倍, 重み]
var MOON_K=[[1,25],[2,45],[3,30]];
var MOON_M=[[40,40],[50,26],[75,20],[100,12],[150,7],[200,3],[300,2.5]];
var PAY={1:30,2:17,3:11,4:8,6:5};
// ときどき起きる特別な回(メダルを置いたあとに決まる) [名前, 重み(100回あたり)]
var EVS=[['full',3],['twin',5],['met',5],['cont',4],['',83]];
var EVN={full:'満月の夜',twin:'ふたご月',met:'流星群',cont:'つづく月'};
var EVD={full:'月の光が5つ・倍率が2倍(最大×500)',twin:'玉が2つ。2つめの玉は 1点 にだけ効く',met:'星の門が 7つに ふえる',cont:'前の回の数字が もう一度 ×40 で光る'};
// 星の門ボーナスの倍率 [倍, 重み](流れ星の盤の区切りの広さも この重みのとおり)
var BONUS=[[3,34],[5,26],[8,16],[10,9],[15,6],[25,4.6],[50,3],[100,1.5],[200,0.6]];
var BCOL=['#22306a','#2b3f88','#35529f','#4a3c90','#673d94','#8a3c7e','#b5456a','#cf9636','#f2d27a'];
var CAP_S=10,CAP_G=25,CAP_WIN=5000,CONT_M=40;
// つづく月(2026-12-06 直し): 前は「次の回も ×40」と 回す前に数字が分かったので、そこだけに置くと もどる割合が 約122% になった(ねらい打ち)。
// いまは 回したときに「前の回の数字が もう一度光る」(回す前には 分からない)。それでも いつも前の数字に置くと 約98%だったので、
// つづく月を 100回に6→4回・×40 の月を出やすく(重み30→40)して、どの置き方でも 97% 以内に(400万回×3: 1点 約95.6%・前の数字ねらい 約96.8%)
// 星座(遊んだ結果でうまる記録。買うものではない) [名前, 星 "x,y …", 線 "a-b …"]
var SEIZA=[
['オリオン座','2,1 8,2 4,5 5,5 6,5 2,9 8,9','0-2 1-4 2-3 3-4 2-5 4-6'],
['カシオペヤ座','1,3 3,7 5,4 7,7 9,2','0-1 1-2 2-3 3-4'],
['北斗七星','1,2 3,3 5,4 6,6 9,6 9,9 6,9','0-1 1-2 2-3 3-4 4-5 5-6 6-3'],
['はくちょう座','5,1 5,4 5,6 5,9 2,3 8,5','0-1 1-2 2-3 4-1 1-5'],
['さそり座','8,1 7,3 6,4 5,6 5,8 6,9 8,9','0-1 1-2 2-3 3-4 4-5 5-6'],
['しし座','3,2 2,4 3,6 6,6 9,7 6,8','0-1 1-2 2-3 3-4 4-5 5-3'],
['ふたご座','3,1 6,1 3,5 6,5 2,9 6,9','0-2 2-4 1-3 3-5 2-3'],
['おうし座','1,1 4,4 5,5 6,4 9,2 5,8','0-1 1-2 2-3 3-4 2-5'],
['こと座','5,1 4,4 6,4 3,8 5,8','0-1 0-2 1-2 1-3 2-4 3-4'],
['ペガスス座','2,3 7,3 7,8 2,8 9,1','0-1 1-2 2-3 3-0 1-4'],
['みなみじゅうじ座','5,1 5,9 2,5 8,4 6,6','0-1 2-3'],
['いて座','2,4 4,3 6,4 8,3 8,7 5,8 3,7','0-1 1-2 2-3 3-4 4-5 5-6 6-0 2-5']
];
// 毎日の小さなお題 [鍵, 文, 回数, もらえる枚数]
var ODAI=[
['spin','10回 回す',10,15],['out','赤・黒・偶数・奇数・前半・後半に置いて 5回 回す',5,10],
['str','1点(数字1つ)で 2回 当てる',2,20],['race','レースから置いて 3回 回す',3,10],
['gate','星の門に置いて 3回 回す',3,10],['moon','月の光の数字に 玉が止まるのを 1回 見る',1,10],
['win','メダルが 5回 もどってくる',5,10],['dz','12こ か たて列 で 2回 当てる',2,15],
['star','星座の星を 2つ 光らせる',2,15]
];

var FAST=0;
function rnd(){
if(!FAST&&window.crypto&&window.crypto.getRandomValues){var a=new Uint32Array(1);window.crypto.getRandomValues(a);return a[0]/4294967296;}
return Math.random();
}
function pickW(list){
var s=0,k;for(k=0;k<list.length;k++)s+=list[k][1];
var r=rnd()*s;for(k=0;k<list.length;k++){r-=list[k][1];if(r<0)return list[k][0];}
return list[list.length-1][0];
}
// 1回ぶんの くじ(月の光・星の門)。carry = 前の回の「つづく月」
function drawRound(ev,carry){
var R={ev:ev,moons:[],mm:{},gates:[],gm:{}},k=ev==='full'?5:pickW(MOON_K),n,m;
while(R.moons.length<k){n=Math.floor(rnd()*37);if(R.mm[n]!=null)continue;m=pickW(MOON_M);if(ev==='full')m=Math.min(500,m*2);R.mm[n]=m;R.moons.push({n:n,m:m});}
if(carry&&!(R.mm[carry.n]>=carry.m)){
if(R.mm[carry.n]==null)R.moons.unshift({n:carry.n,m:carry.m,c:1});
else for(k=0;k<R.moons.length;k++)if(R.moons[k].n===carry.n){R.moons[k].m=carry.m;R.moons[k].c=1;}
R.mm[carry.n]=carry.m;
}
k=ev==='met'?7:3;
while(R.gates.length<k){n=Math.floor(rnd()*37);if(R.mm[n]!=null||R.gm[n])continue;R.gm[n]=1;R.gates.push(n);}
return R;
}
var SZ=[];
(function(){for(var k=0;k<SEIZA.length;k++){var p=SEIZA[k][1].split(' '),l=SEIZA[k][2].split(' '),o={name:SEIZA[k][0],p:[],l:[]},j;for(j=0;j<p.length;j++)o.p.push(p[j].split(',').map(Number));for(j=0;j<l.length;j++)o.l.push(l[j].split('-').map(Number));SZ.push(o);}})();
function newCard(i,lap){var nums=[],u={},k=SZ[i].p.length;while(nums.length<k){var n=Math.floor(rnd()*37);if(u[n])continue;u[n]=1;nums.push(n);}return{i:i,nums:nums,lit:[],b:0,s:0,lap:lap||0};}
var WEDGE=(function(){var seq=[0,5,1,7,2,4,3,8,6,0,6,1,8,2,5,3,7,4],tw=0,out=[],a=0,k;for(k=0;k<BONUS.length;k++)tw+=BONUS[k][1];for(k=0;k<seq.length;k++){var w=BONUS[seq[k]][1]/2/tw*TAU;out.push({v:seq[k],a0:a,a1:a+w});a+=w;}return out;})();
function starReward(cs){return clamp(Math.round(cs.b/Math.max(1,cs.s)*0.6),1,60);}

// ---- メダルを置ける場所(全部) ----
var BETS={};
function sortN(a){return a.slice().sort(function(x,y){return x-y;});}
function nid(nums){return 'n'+sortN(nums).join('_');}
function addBet(id,nums,pay,kind){var h={},k;for(k=0;k<nums.length;k++)h[nums[k]]=1;BETS[id]={id:id,nums:sortN(nums),pay:pay,kind:kind,has:h};}
function ins(nums,kind){var id=nid(nums);if(!BETS[id])addBet(id,nums,PAY[nums.length],kind);}
(function(){
var n,r,a;
for(n=0;n<=36;n++)ins([n],'s');
for(n=1;n<=36;n++){if(n%3&&n<36)ins([n,n+1],'sp');if(n<=33)ins([n,n+3],'sp');}
ins([0,1],'sp');ins([0,2],'sp');ins([0,3],'sp');ins([0,1,2],'tr');ins([0,2,3],'tr');ins([0,1,2,3],'ff');
for(r=0;r<12;r++)ins([3*r+1,3*r+2,3*r+3],'st');
for(n=1;n<=32;n++)if(n%3)ins([n,n+1,n+3,n+4],'co');
for(r=0;r<11;r++)ins([3*r+1,3*r+2,3*r+3,3*r+4,3*r+5,3*r+6],'six');
function rng(f){var o=[];for(var m=1;m<=36;m++)if(f(m))o.push(m);return o;}
for(a=0;a<3;a++){
(function(a){
addBet('dz'+a,rng(function(m){return m>a*12&&m<=a*12+12;}),2,'dz');
addBet('cl'+a,rng(function(m){return(m-1)%3===a;}),2,'cl');
})(a);
}
addBet('lo',rng(function(m){return m<=18;}),1,'lo');
addBet('hi',rng(function(m){return m>=19;}),1,'hi');
addBet('evn',rng(function(m){return m%2===0;}),1,'evn');
addBet('odd',rng(function(m){return m%2===1;}),1,'odd');
addBet('red',rng(function(m){return!!RED[m];}),1,'red');
addBet('blk',rng(function(m){return!RED[m];}),1,'blk');
addBet('gate',[],0,'g');
})();
var KNAME={s:'1点',sp:'2点',tr:'3点',st:'3点',co:'4点',ff:'4点',six:'6点',dz:'12こ',cl:'たて列',lo:'前半',hi:'後半',evn:'偶数',odd:'奇数',red:'赤',blk:'黒',g:'星の門'};
// レーストラックの組み(本物の呼び方: ヴォワザン / ティエール / オルフェリン / ゼロ)
var COMBO={
zero:{name:'0のすぐ近く',list:[[0,3],[12,15],[26],[32,35]]},
voi:{name:'0のまわり',list:[[0,2,3],[0,2,3],[4,7],[12,15],[18,21],[19,22],[32,35],[25,26,28,29],[25,26,28,29]]},
orp:{name:'残り',list:[[1],[6,9],[14,17],[17,20],[31,34]]},
tie:{name:'0の反対側',list:[[5,8],[10,11],[13,16],[23,24],[27,30],[33,36]]}
};

// もどる枚数(星の門のボーナスは別)。n2 = ふたご月の2つめの玉(1点にだけ効く)
function settle(bets,R,n1,n2){
var tot=0,wins={},id,b,a,p,w;
for(id in bets){
a=bets[id];b=BETS[id];if(!(a>0)||!b||b.kind==='g')continue;w=0;
if(b.has[n1]){p=b.kind==='s'&&R.mm[n1]!=null?R.mm[n1]:b.pay;w+=a*(p+1);}
if(n2>=0&&b.kind==='s'&&b.has[n2]){p=R.mm[n2]!=null?R.mm[n2]:b.pay;w+=a*(p+1);}
if(w){tot+=w;wins[id]=w;}
}
return{tot:tot,wins:wins,tr:(R.gm[n1]?1:0)+(n2>=0&&R.gm[n2]?1:0)};
}
// くじだけを回して払い戻し率を確かめる(特別な回・つづく月・星の門・星座の分も入れる)
function sim(rounds){
rounds=rounds||100000;FAST=1;
var o={rounds:rounds,s:0,r:0,sp:0,g:0,cx:0,ev:{},big:0,cards:0},carry=null,prev=-1,r,k,cs=newCard(0),bS={},bX={};
for(r=0;r<rounds;r++){
var ev=pickW(EVS),R=drawRound(ev,ev==='cont'&&prev>=0?{n:prev,m:CONT_M}:null),n1=Math.floor(rnd()*37),n2=ev==='twin'?Math.floor(rnd()*37):-1;
o.ev[ev||'-']=(o.ev[ev||'-']||0)+1;
var x=Math.floor(rnd()*37);bS={};bS['n'+x]=1;
var ps=settle(bS,R,n1,n2);o.s+=ps.tot;if(ps.tot>101)o.big++;
o.r+=settle({red:1},R,n1,n2).tot;
o.sp+=settle({n17_20:1},R,n1,n2).tot;
bX={};bX['n'+(prev>=0?prev:x)]=1;o.cx+=settle(bX,R,n1,n2).tot;// いつも 前の回の数字に置く人
for(k=0;k<ps.tr;k++)o.g+=pickW(BONUS);
// 星座(毎回1まい置く人)
cs.s++;cs.b++;
for(k=0;k<cs.nums.length;k++)if((cs.nums[k]===n1||cs.nums[k]===n2)&&!cs.lit[k])cs.lit[k]=1;
var lc=0;for(k=0;k<cs.nums.length;k++)lc+=cs.lit[k]?1:0;
if(lc===cs.nums.length){o.cards++;cs=newCard((cs.i+1)%SZ.length);}
prev=n1;
}
FAST=0;
var n=rounds;
return{rounds:n,straight:o.s/n,red:o.r/n,split:o.sp/n,gate:o.g/n,carryHunter:o.cx/n,straightBig:o.big,
cardEvery:n/Math.max(1,o.cards),starBonus1:o.cards/n,starBonus10:o.cards*6/10/n,events:o.ev};
}

function mk(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function el(tag,cls,parent,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;if(parent)parent.appendChild(e);return e;}
function fmt(n){n=Math.floor(n);return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');}
function clamp(v,a,b){return v<a?a:(v>b?b:v);}
function lerp(a,b,t){return a+(b-a)*t;}
function angD(a,b){var d=(b-a)%TAU;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;return d;}

var CSS=''+
'.rl{--mn:'+MIN+';position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;font-family:'+GOTH+';color:#f3ecda;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;background:#060918;touch-action:manipulation}'+
'.rl button{font-family:inherit;-webkit-appearance:none;appearance:none;cursor:pointer;touch-action:manipulation}'+
'.rl-st{position:absolute;left:0;top:0;overflow:hidden;background:#070b1e}.rl-st canvas{display:block}'+
'.rl-pn{position:absolute;display:flex;flex-direction:column;background:linear-gradient(#0d1434,#070b1d);border-top:1px solid rgba(227,194,122,.4)}'+
'.rl-land .rl-pn{border-top:0;border-left:1px solid rgba(227,194,122,.4)}'+
'.rl-inf{flex:0 0 auto;display:flex;align-items:center;padding:5px 6px 4px}.rl-inf>*+*,.rl-r1>*+*,.rl-r2>*+*,.rl-res>*+*,.rl-mn .row>*+*{margin-left:5px}'+
'.rl-tab{border:1px solid rgba(227,194,122,.35);background:rgba(255,255,255,.03);color:#cbbd98;border-radius:9px;padding:6px 8px;white-space:nowrap;font-size:13px;min-height:32px}'+
'.rl-tab.on{background:linear-gradient(#e9cd86,#b98f3e);color:#1b1305;border-color:#f1d999;font-weight:700}'+
'.rl-sum{margin-left:auto;font-size:12px;color:#cbbd98;text-align:right;line-height:1.25;white-space:nowrap}.rl-sum b{color:'+GOLD+';font-size:15px}'+
'.rl-ar{flex:1 1 auto;position:relative;overflow:hidden;-webkit-overflow-scrolling:touch}.rl-ar.zm{overflow-y:auto}.rl-ar canvas{display:block}'+
'.rl-sts{position:absolute;left:0;top:0;right:0;bottom:0;overflow-y:auto;padding:8px 12px 14px;font-size:13px;line-height:1.6;display:none;-webkit-overflow-scrolling:touch}'+
'.rl-sts h4{margin:8px 0 4px;color:'+GOLD+';font-family:var(--mn);font-size:15px}'+
'.rl-dots{display:flex;flex-wrap:wrap}.rl-dots>*{margin:0 4px 4px 0}.rl-d{width:26px;height:26px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;border:1px solid rgba(227,194,122,.5);color:#fff}'+
'.rl-bar{display:flex;height:22px;border-radius:6px;overflow:hidden;margin:3px 0 2px;font-size:11px}.rl-bar span{display:flex;align-items:center;justify-content:center;min-width:0;overflow:hidden;white-space:nowrap}'+
'.rl-note{font-size:11px;color:#a9a08a;margin-top:8px}'+
'.rl-ctl{flex:0 0 auto;padding:2px 6px 6px}'+
'.rl-tip{font-size:12px;color:#d9cfb4;height:18px;line-height:18px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
'.rl-r1,.rl-r2{display:flex;align-items:center}.rl-r2{margin-top:6px}'+
'.rl-chip{width:48px;height:48px;border-radius:50%;flex:0 0 auto;font-weight:800;font-size:16px;color:#fff;border:3px dashed rgba(255,255,255,.75);box-shadow:0 2px 6px rgba(0,0,0,.5);opacity:.6;transform:scale(.88);transition:transform .15s,opacity .15s}'+
'.rl-chip.on{opacity:1;transform:scale(1.05);box-shadow:0 0 0 2px #f6dd96,0 0 14px rgba(246,221,150,.8)}'+
'.rl-go{flex:1 1 auto;height:50px;border-radius:25px;border:1px solid #f6dd96;background:linear-gradient(#f2d892,#c39540 55%,#9a7128);color:#1d1404;font-size:20px;font-weight:800;font-family:var(--mn);letter-spacing:.2em;box-shadow:0 0 16px rgba(227,194,122,.35)}'+
'.rl-go:active{transform:scale(.97)}'+
'.rl-b{flex:1 1 0;min-width:0;height:42px;border-radius:10px;border:1px solid rgba(227,194,122,.45);background:rgba(20,30,70,.7);color:#efe3c2;font-size:12px;line-height:1.15;padding:0 2px}'+
'.rl-b:disabled,.rl-go:disabled{opacity:.35}'+
'.rl-res{flex:0 0 auto;display:none;align-items:center;padding:6px 10px 8px;min-height:50px}.rl-res span{flex:1;font-size:14px;color:#efe3c2}'+
'.rl-nx{height:42px;padding:0 18px;border-radius:21px;border:1px solid #f6dd96;background:linear-gradient(#f2d892,#b8893a);color:#1d1404;font-weight:800;font-size:15px}'+
'.rl-hs{position:absolute;left:8px;top:8px;display:flex;pointer-events:none}.rl-hs>*{margin-right:3px}'+
'.rl-hs .rl-d{width:20px;height:20px;font-size:10px}.rl-hs .rl-d:first-child{width:28px;height:28px;font-size:14px;margin-top:-4px;box-shadow:0 0 8px rgba(227,194,122,.7)}'+
'.rl-jp{position:absolute;right:48px;top:8px;padding:3px 10px;border-radius:12px;background:rgba(5,8,22,.7);border:1px solid rgba(227,194,122,.55);font-size:11px;color:#cbbd98;text-align:right;line-height:1.2;pointer-events:none}.rl-jp b{display:block;color:#f6dd96;font-size:15px;font-family:var(--mn)}'+
'.rl-q{position:absolute;right:8px;top:8px;width:34px;height:34px;border-radius:50%;border:1px solid rgba(227,194,122,.7);background:rgba(5,8,22,.75);color:'+GOLD+';font-size:18px;font-weight:800}'+
'.rl-msg{position:absolute;left:0;right:0;bottom:6px;text-align:center;font-size:13px;color:#e8ddc0;text-shadow:0 1px 3px #000;pointer-events:none}'+
'.rl-mn{position:absolute;left:50%;top:44px;transform:translateX(-50%);display:none;flex-direction:column;align-items:center;pointer-events:none;white-space:nowrap}'+
'.rl-mn .t{font-family:var(--mn);color:#dfeaff;font-size:15px;text-shadow:0 0 10px #8fb6ff}'+
'.rl-mn .row{display:flex;flex-wrap:wrap;justify-content:center;max-width:94vw;margin-top:4px}.rl-mn .row>*{margin:0 2px 3px}.rl-mn .m{padding:3px 10px;border-radius:14px;background:rgba(200,220,255,.16);border:1px solid rgba(220,235,255,.8);color:#fff;font-weight:800;font-size:15px;box-shadow:0 0 14px rgba(160,200,255,.6);animation:rlIn .5s both}'+
'.rl-mn .m i{font-style:normal;color:#f6dd96;margin-left:4px}'+
'@keyframes rlIn{from{transform:translateY(-30px) scale(.5);opacity:0}to{transform:none;opacity:1}}'+
'.rl-big{position:absolute;left:50%;top:30%;transform:translate(-50%,-50%) scale(.3);opacity:0;transition:transform .45s cubic-bezier(.2,1.6,.4,1),opacity .3s;text-align:center;pointer-events:none}'+
'.rl-big.on{transform:translate(-50%,-50%) scale(1);opacity:1}'+
'.rl-big .c{width:112px;height:112px;margin:0 auto;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:var(--mn);font-size:58px;font-weight:800;color:#fff;border:4px solid #f1d58c;box-shadow:0 0 0 3px rgba(0,0,0,.4),0 0 40px rgba(241,213,140,.85)}'+
'.rl-big .l{margin-top:6px;font-size:14px;color:#f6e7bf;text-shadow:0 1px 4px #000}'+
'.rl-win{position:absolute;left:0;right:0;bottom:28px;text-align:center;font-family:var(--mn);font-size:34px;font-weight:800;color:#ffe9a6;text-shadow:0 0 14px rgba(255,200,90,.9),0 2px 3px #000;display:none;pointer-events:none}'+
'.rl-win small{display:block;font-size:13px;color:#e8ddc0;font-weight:400}'+
'.rl-jpw{position:absolute;left:0;right:0;top:0;bottom:0;display:none;align-items:center;justify-content:center;flex-direction:column;background:radial-gradient(rgba(255,215,120,.35),rgba(5,8,22,.75));pointer-events:none;text-align:center}'+
'.rl-jpw b{font-family:var(--mn);font-size:30px;color:#fff3c4;text-shadow:0 0 20px #ffcf5a}.rl-jpw span{font-size:40px;font-weight:800;color:#ffe08a;font-family:var(--mn);text-shadow:0 0 18px #ffb52a}'+
'.rl-tst{position:absolute;left:50%;top:68%;transform:translate(-50%,-50%);background:rgba(8,12,32,.92);border:1px solid '+GOLD+';border-radius:12px;padding:10px 16px;font-size:14px;display:none;z-index:5;pointer-events:none;text-align:center;max-width:80%}'+
'.rl-hp{position:absolute;left:0;top:0;right:0;bottom:0;background:rgba(6,9,24,.97);overflow-y:auto;display:none;z-index:9;padding:14px 16px 30px;font-size:14px;line-height:1.7;-webkit-overflow-scrolling:touch}'+
'.rl-hp h3{font-family:var(--mn);color:'+GOLD+';margin:4px 0 6px;font-size:20px}.rl-hp h4{font-family:var(--mn);color:'+GOLD+';margin:14px 0 4px;font-size:16px}'+
'.rl-hp table{border-collapse:collapse;width:100%;font-size:13px}.rl-hp td{border-bottom:1px solid rgba(227,194,122,.25);padding:5px 4px}.rl-hp td:last-child{text-align:right;color:#f6dd96;white-space:nowrap}'+
'.rl-hp .x{position:-webkit-sticky;position:sticky;top:0;float:right;width:40px;height:40px;border-radius:50%;border:1px solid '+GOLD+';background:#0d1434;color:'+GOLD+';font-size:20px}'+
'.rl-hp .w{border:1px solid rgba(227,194,122,.4);border-radius:10px;padding:8px 10px;margin-top:14px;font-size:12px;color:#cbbd98}'+
'.rl-big .row{display:flex;justify-content:center}.rl-big .row>*+*{margin-left:10px}.rl-big .c2{width:76px;height:76px;font-size:38px;margin-top:18px;border-color:#bcd6ff;box-shadow:0 0 30px rgba(170,205,255,.8)}'+
'.rl-ev{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%) scale(.4);opacity:0;transition:all .5s cubic-bezier(.2,1.5,.4,1);text-align:center;pointer-events:none;white-space:nowrap;z-index:3}'+
'.rl-ev.on{transform:translate(-50%,-50%) scale(1);opacity:1}.rl-ev.sm{top:auto;bottom:26px;transform:translate(-50%,0) scale(.62);opacity:.95}'+
'.rl-ev b{display:block;font-family:var(--mn);font-size:38px;color:#fff;letter-spacing:.12em;text-shadow:0 0 18px var(--c,#9fc2ff),0 0 40px var(--c,#9fc2ff),0 2px 2px #000}'+
'.rl-ev span{display:inline-block;margin-top:6px;padding:3px 12px;border-radius:12px;background:rgba(5,8,22,.75);border:1px solid var(--c,#9fc2ff);font-size:13px;color:#eef2ff}'+
'.rl-cs{position:absolute;left:8px;top:40px;padding:2px 8px;border-radius:10px;background:rgba(5,8,22,.6);border:1px solid rgba(227,194,122,.35);font-size:11px;color:#e8dcb8;pointer-events:none}'+
'.rl-bn{position:absolute;left:0;top:0;right:0;bottom:0;display:none;z-index:4;background:#050817}.rl-bn canvas{position:absolute;left:0;top:0}'+
'.rl-bn .h{position:absolute;left:0;right:0;top:6px;text-align:center;font-size:12px;color:#cbbd98;pointer-events:none;text-shadow:0 1px 3px #000}.rl-bn .h b{display:block;font-family:var(--mn);font-size:20px;color:#f6dd96}'+
'.rl-bn .go{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);height:44px;padding:0 22px;border-radius:22px;border:1px solid #f6dd96;background:linear-gradient(#f2d892,#b8893a);color:#1d1404;font-weight:800;font-size:16px;font-family:var(--mn);box-shadow:0 0 18px rgba(246,221,150,.6)}'+
'.rl-od{display:flex;align-items:center;margin:4px 0;font-size:12px}.rl-od i{flex:0 0 auto;width:60px;height:8px;border-radius:4px;background:#1a2450;margin:0 8px;overflow:hidden;font-style:normal}.rl-od i u{display:block;height:100%;background:linear-gradient(90deg,#b8893a,#f6dd96)}.rl-od em{font-style:normal;color:#f6dd96;white-space:nowrap}.rl-od span{flex:1}'+
'.rl-od.ok span{color:#8fd0a8}.rl-sz{display:flex;flex-wrap:wrap}.rl-sz>*{margin:0 6px 6px 0;padding:2px 8px;border-radius:10px;font-size:11px;border:1px solid rgba(227,194,122,.4)}.rl-sz .y{background:rgba(227,194,122,.2);color:#f6dd96}.rl-sz .n{color:#6f6a5c}@media (max-width:359px){.rl-tab{padding:5px 5px;font-size:12px}.rl-inf>*+*{margin-left:3px}.rl-sum{font-size:11px}}';

var F=function(ctx){
var THREE=ctx.THREE,rootEl=ctx.root;
var dead=false,jobs=[],speed=1,now=0;
function later(s,fn){jobs.push({t:now+s,f:fn});}
function sfx(n){try{ctx.sfx(n);}catch(e){}}
function vib(ms){try{ctx.vibrate(ms);}catch(e){}}

// ---- 覚えていること ----
var SV=ctx.load('roulette')||{};
var hist=SV.h||[],lastBets=SV.l||null,chipI=SV.c||0,nb=SV.nb||1;
if(!(hist instanceof Array))hist=[];
var card=SV.cs&&SV.cs.nums&&SZ[SV.cs.i]&&SV.cs.nums.length===SZ[SV.cs.i].p.length?SV.cs:newCard(0);
if(!(card.lit instanceof Array))card.lit=[];
var book=SV.bk instanceof Array?SV.bk:[],carry=SV.cy&&SV.cy.n>=0&&SV.cy.n<=36?{n:SV.cy.n|0,m:CONT_M}:null;
var sk=SV.sk&&typeof SV.sk==='object'?SV.sk:{},od=SV.od&&typeof SV.od==='object'?SV.od:null;
function save(){ctx.save('roulette',{h:hist.slice(0,200),l:lastBets,c:chipI,nb:nb,cs:card,bk:book.slice(-200),cy:carry,sk:sk,od:od});}
function dayS(off){var d=new Date(Date.now()-(off||0)*864e5);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function daily(){
var d=dayS();
if(!od||od.d!==d||!(od.ids instanceof Array)||!(od.p instanceof Array)||!(od.ok instanceof Array)){
var h=7,k,ids=[];
for(k=0;k<d.length;k++)h=(h*31+d.charCodeAt(k))%100003;
while(ids.length<3){var j=h%ODAI.length;h=(h*17+11)%100003;if(ids.indexOf(j)<0)ids.push(j);}
od={d:d,ids:ids,p:[0,0,0],ok:[0,0,0],all:0};
}
return od;
}

// ---- 画面の部品 ----
var styleEl=el('style',null,document.head,CSS);
var wrap=el('div','rl',rootEl);
var stage=el('div','rl-st',wrap);
var hsEl=el('div','rl-hs',stage);
var jpEl=el('div','rl-jp',stage);
var qBtn=el('button','rl-q',stage,'？');
var mnEl=el('div','rl-mn',stage);
var bigEl=el('div','rl-big',stage,'<div class="row"><div class="c"></div><div class="c c2"></div></div><div class="l"></div>'),bigC=bigEl.firstChild.firstChild,bigC2=bigEl.firstChild.lastChild;
var evEl=el('div','rl-ev',stage),csEl=el('div','rl-cs',stage);
var winEl=el('div','rl-win',stage);
var msgEl=el('div','rl-msg',stage);
var jpwEl=el('div','rl-jpw',stage);
var bnEl=el('div','rl-bn',stage,'<canvas></canvas><div class="h"></div><button class="go">流れ星を放つ</button>'),bnCv=bnEl.firstChild,bg2=bnCv.getContext('2d'),bnH=bnEl.childNodes[1],bnGo=bnEl.childNodes[2];
var pn=el('div','rl-pn',wrap);
var inf=el('div','rl-inf',pn);
var tabs={},TABN=[['table','盤'],['race','レース'],['stats','星と記録']];
for(i=0;i<TABN.length;i++){tabs[TABN[i][0]]=el('button','rl-tab',inf,TABN[i][1]);tabs[TABN[i][0]].setAttribute('data-t',TABN[i][0]);}
var zBtn=el('button','rl-tab',inf,'大きく');
var sumEl=el('div','rl-sum',inf);
var ar=el('div','rl-ar',pn);
var cv=el('canvas',null,ar),g2=cv.getContext('2d');
var stsEl=el('div','rl-sts',ar);
var ctl=el('div','rl-ctl',pn);
var tipEl=el('div','rl-tip',ctl,'下のチップをえらんで、盤をタップしてメダルを置こう');
var r1=el('div','rl-r1',ctl),r2=el('div','rl-r2',ctl);
var CHIPS=[1,5,25],CHC=['#d9d2c0','#b3243d','#2a4bb0'],chipEls=[];
for(i=0;i<3;i++){chipEls[i]=el('button','rl-chip',r1,String(CHIPS[i]));chipEls[i].style.background='radial-gradient(circle at 50% 40%,'+CHC[i]+' 55%,rgba(0,0,0,.35))';if(i===0)chipEls[i].style.color='#3b2a10';}
var goBtn=el('button','rl-go',r1,'回す');
var bUndo=el('button','rl-b',r2,'1つ<br>もどす'),bClr=el('button','rl-b',r2,'全部<br>やめる');
var bRe=el('button','rl-b',r2,'前回と<br>同じ'),bDbl=el('button','rl-b',r2,'倍に<br>する');
var res=el('div','rl-res',pn),resTx=el('span',null,res),nxBtn=el('button','rl-nx',res,'つぎへ');
var tstEl=el('div','rl-tst',wrap);
var hp=el('div','rl-hp',wrap);

var tstT=0;
function toast(t){tstEl.innerHTML=t;tstEl.style.display='block';tstT=1.8;}

// ---- 状態 ----
var st='bet',tab='table',zoom=false;
var bets={},undo=[],moons=[],moonMap={},gateMap={},result=-1,forced=null,forcedMoons=null,forceJP=false,jpHit=false;
var RD=null,ev='',n2=-1,bonusM=[],owe=0,raceUsed=0,forcedEv=null,forced2=null,forcedGates=null,forcedBonus=null,BN=null,bnI=0;
var winInfo=null,flash=null,parts=[],tDirty=true,lastWinTot=0;

function sumBets(){var s=0;for(var id in bets)s+=bets[id];return s;}
function canAdd(n){var s=sumBets()+n;if(s>Math.min(ctx.medals(),2000)){toast(ctx.medals()<s?'メダルが足りません':'1回に置けるのは 2000まい までです');sfx('lose');return false;}return true;}
function capOf(id){var k=BETS[id].kind;return k==='s'?CAP_S:k==='g'?CAP_G:2000;}
function apply(list,name,src){
if(st!=='bet')return false;
var add={},out=[],tot=0,cut=0,k,id,a;
for(k=0;k<list.length;k++){
id=list[k][0];a=Math.min(list[k][1],capOf(id)-(bets[id]||0)-(add[id]||0));
if(a<list[k][1])cut=1;
if(a>0){add[id]=(add[id]||0)+a;out.push([id,a]);tot+=a;}
}
var capT='1点は 1か所 '+CAP_S+'まいまで<br>星の門は '+CAP_G+'まいまで';
if(tot<=0){if(cut){toast(capT);sfx('lose');}return false;}
if(!canAdd(tot))return false;
for(k=0;k<out.length;k++)bets[out[k][0]]=(bets[out[k][0]]||0)+out[k][1];
undo.push(out);tDirty=true;sfx('bet');vib(8);
if(src)raceUsed=1;
var h={};for(k=0;k<out.length;k++){var b=BETS[out[k][0]];if(b.kind==='g')h.g=1;for(var j=0;j<b.nums.length;j++)h[b.nums[j]]=1;}
flash={h:h,t:0.45};
if(cut)toast(capT);
if(name)tipEl.innerHTML=name+(cut?'(上限まで)':'');
updUI();return true;
}
function betName(id,amt){
var b=BETS[id],k=b.kind,txt=KNAME[k];
if(k==='g')return '星の門(ボーナスゲーム)に '+amt+'まい';
var d=b.kind==='s'||b.nums.length<=6&&/^n/.test(id)?b.nums.join('・')+' に':'に';
return txt+'('+b.pay+'倍) '+d+' '+amt+'まい';
}
function placeId(id){var a=CHIPS[chipI];apply([[id,a]],betName(id,a));}
function combo(key){
var c=COMBO[key],a=CHIPS[chipI],list=[],k;
for(k=0;k<c.list.length;k++)list.push([nid(c.list[k]),a]);
apply(list,'「'+c.name+'」に '+(a*list.length)+'まい('+list.length+'か所)',1);
}
function neigh(n){
var ix=IDX[n],a=CHIPS[chipI],list=[],ns=[],k;
for(k=-nb;k<=nb;k++){var m=ORDER[(ix+k+37)%37];list.push(['n'+m,a]);ns.push(m);}
apply(list,ns.join('・')+' に 1点で '+Math.min(a,CAP_S)+'まいずつ',1);
}

// ---- three.js の盤 ----
var renderer,scene,cam,rotor,ball,ball2,beams=[],winGlow,winGlow2,envT,skyC,skyT,gateSp=[],dust=[],meteors=[],amb,dl2,fx=null,moonSp;
var OMR=0.85,rotA=0,camA=-PI/2,zoomF=0,zoomT=0;
var RB=0.075,R_TRACK=2.8,R_PK=1.56;
function surfY(r){
if(r>=2.52)return 0.47+(r-2.52)/0.36*0.09;
if(r>=2.1)return 0.08+(r-2.1)/0.42*0.39;
if(r>=1.76)return 0.1;
return 0.035;
}
function tex(c,rep){
var t=new THREE.CanvasTexture(c);
if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;
if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,1);}
t.anisotropy=4;return t;
}
function phong(o){return new THREE.MeshPhongMaterial(o);}
function add(o,par){(par||scene).add(o);return o;}
function addB(o){o.transparent=true;o.depthWrite=false;o.blending=THREE.AdditiveBlending;return o;}
function glowTex(col){var c=mk(64,64),g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(0.22,col);r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return tex(c);}
function star5(g,x,y,R,r){g.beginPath();for(var k=0;k<10;k++){var a=-PI/2+k*PI/5,q=k%2?r:R;g[k?'lineTo':'moveTo'](x+Math.cos(a)*q,y+Math.sin(a)*q);}g.closePath();}
var seed=1;
function srnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
// 夜空(満月の夜は大きな満月になる)
function drawSky(full){
var g=skyC.getContext('2d'),gr=g.createLinearGradient(0,0,0,512),k;
gr.addColorStop(0,full?'#24366f':'#142257');gr.addColorStop(0.55,'#0a1030');gr.addColorStop(0.85,'#0a0a18');gr.addColorStop(1,'#2a1708');
g.fillStyle=gr;g.fillRect(0,0,512,512);
seed=7;for(k=0;k<220;k++){var sx=srnd()*512,sy=srnd()*360,sa=0.25+srnd()*0.75;g.fillStyle='rgba(255,250,230,'+sa+')';g.fillRect(sx,sy,srnd()<0.12?2:1,srnd()<0.12?2:1);}
g.strokeStyle='rgba(190,205,255,.06)';g.lineWidth=40;g.beginPath();g.moveTo(0,300);g.quadraticCurveTo(250,140,512,40);g.stroke();
var mx=400,my=86,mr=full?44:28,hg=g.createRadialGradient(mx,my,mr*0.6,mx,my,mr*(full?4.5:3.6));
hg.addColorStop(0,full?'rgba(230,238,255,.6)':'rgba(200,215,255,.35)');hg.addColorStop(1,'rgba(120,150,255,0)');g.fillStyle=hg;g.fillRect(0,0,512,512);
var mc=mk(128,128),m=mc.getContext('2d'),rg=m.createRadialGradient(56,54,4,64,64,60);
rg.addColorStop(0,'#fbfcff');rg.addColorStop(1,'#c9d3ea');m.fillStyle=rg;m.beginPath();m.arc(64,64,60,0,TAU);m.fill();
m.fillStyle='rgba(140,150,180,.35)';seed=3;for(k=0;k<9;k++){m.beginPath();m.arc(30+srnd()*70,30+srnd()*70,4+srnd()*10,0,TAU);m.fill();}
if(!full){m.globalCompositeOperation='destination-out';m.beginPath();m.arc(92,46,56,0,TAU);m.fill();}
g.drawImage(mc,mx-mr,my-mr,mr*2,mr*2);
for(k=0;k<5;k++){var lx=40+k*108,lg=g.createRadialGradient(lx,470,0,lx,470,60);lg.addColorStop(0,'rgba(255,190,110,.35)');lg.addColorStop(1,'rgba(255,170,90,0)');g.fillStyle=lg;g.fillRect(lx-60,410,120,102);}
if(skyT)skyT.needsUpdate=true;
}
// 映りこみ用の まわりの景色(6面を canvas で描く)
function envCube(){
var fs=[],k,j;
for(k=0;k<6;k++){
var c=mk(64,64),g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,64);
gr.addColorStop(0,k===2?'#5a6aa8':'#26345f');gr.addColorStop(0.55,k===3?'#1a0e06':'#0c1230');gr.addColorStop(1,k===3?'#3a2410':'#4a3018');
g.fillStyle=gr;g.fillRect(0,0,64,64);
if(k!==2&&k!==3)for(j=0;j<3;j++){var x=10+j*22,rg=g.createRadialGradient(x,30,0,x,30,10);rg.addColorStop(0,'rgba(255,225,160,1)');rg.addColorStop(1,'rgba(255,200,120,0)');g.fillStyle=rg;g.fillRect(x-10,20,20,20);}
if(k===2){g.fillStyle='#f4f7ff';g.beginPath();g.arc(40,22,8,0,TAU);g.fill();}
fs.push(c);
}
var t=new THREE.CubeTexture(fs);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;
}
function build3D(){
renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
if(THREE.SRGBColorSpace)renderer.outputColorSpace=THREE.SRGBColorSpace;
stage.insertBefore(renderer.domElement,hsEl);
scene=new THREE.Scene();
skyC=mk(512,512);drawSky(false);skyT=tex(skyC);scene.background=skyT;
envT=envCube();
amb=add(new THREE.AmbientLight(0x5a6aa8,0.32));
add(new THREE.HemisphereLight(0xb8c8ff,0x2a1a10,0.3));
var dl=new THREE.DirectionalLight(0xffe8c4,1.35);dl.position.set(2,8,5);add(dl);
dl2=new THREE.DirectionalLight(0x8fb0ff,0.45);dl2.position.set(-6,5,-4);add(dl2);
cam=new THREE.PerspectiveCamera(36,1,0.1,80);

// 大広間の床(紺の石に金の星の羅針盤)
var tc=mk(512,512),tg=tc.getContext('2d'),rg=tg.createRadialGradient(256,256,40,256,256,256);
rg.addColorStop(0,'#1b2a62');rg.addColorStop(0.55,'#0e1640');rg.addColorStop(1,'#070a1c');
tg.fillStyle=rg;tg.fillRect(0,0,512,512);
tg.strokeStyle='rgba(227,194,122,.16)';tg.lineWidth=1;
for(i=1;i<9;i++){tg.beginPath();tg.arc(256,256,60+i*24,0,TAU);tg.stroke();}
for(i=0;i<32;i++){var a=i*TAU/32;tg.beginPath();tg.moveTo(256+Math.cos(a)*150,256+Math.sin(a)*150);tg.lineTo(256+Math.cos(a)*256,256+Math.sin(a)*256);tg.stroke();}
tg.strokeStyle='rgba(227,194,122,.55)';tg.lineWidth=2;
tg.beginPath();tg.arc(256,256,140,0,TAU);tg.stroke();tg.lineWidth=1;tg.beginPath();tg.arc(256,256,148,0,TAU);tg.stroke();
for(i=0;i<16;i++){var a1=i*TAU/16,L=i%2?165:200;tg.save();tg.translate(256,256);tg.rotate(a1);tg.fillStyle=i%2?'rgba(227,194,122,.35)':'rgba(227,194,122,.6)';tg.beginPath();tg.moveTo(146,-7);tg.lineTo(L,0);tg.lineTo(146,7);tg.fill();tg.restore();}
for(i=0;i<24;i++){var a5=i*TAU/24;tg.fillStyle='rgba(240,215,150,.5)';star5(tg,256+Math.cos(a5)*236,256+Math.sin(a5)*236,4,1.7);tg.fill();}
var floor=add(new THREE.Mesh(new THREE.CircleGeometry(12,48),phong({map:tex(tc),shininess:30,specular:0x222a44})));
floor.rotation.x=-PI/2;floor.position.y=-0.3;
// 柱とアーチと灯り
var stc=mk(64,256),sg=stc.getContext('2d'),sgr=sg.createLinearGradient(0,0,64,0);
sgr.addColorStop(0,'#1a1f3e');sgr.addColorStop(0.5,'#3b4170');sgr.addColorStop(1,'#151a36');sg.fillStyle=sgr;sg.fillRect(0,0,64,256);
sg.fillStyle='rgba(0,0,0,.25)';for(i=0;i<8;i++)sg.fillRect(i*8,0,2,256);
var stone=phong({map:tex(stc,4),shininess:20,specular:0x333a55});
var gold=phong({color:0xc99a3e,specular:0xffe7a8,shininess:70,emissive:0x1e1203,envMap:envT,combine:THREE.MixOperation,reflectivity:0.3});
var NP=10,PR=7.4,pil=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3,0.34,6,10,1,true),stone,NP);
var cap=new THREE.InstancedMesh(new THREE.BoxGeometry(0.9,0.22,0.9),gold,NP*2),arc=new THREE.InstancedMesh(new THREE.TorusGeometry(2.28,0.07,4,16,PI),gold,NP);
var lan=new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.13,0),phong({color:0xffd28a,emissive:0xffa040}),NP),dm=new THREE.Object3D();
var lp=new Float32Array(NP*3);
for(i=0;i<NP;i++){
var ap=i*TAU/NP+0.31,cx=Math.cos(ap)*PR,cz=-Math.sin(ap)*PR;
dm.position.set(cx,2.7,cz);dm.rotation.set(0,0,0);dm.scale.set(1,1,1);dm.updateMatrix();pil.setMatrixAt(i,dm.matrix);
dm.position.y=-0.2;dm.updateMatrix();cap.setMatrixAt(i*2,dm.matrix);dm.position.y=5.75;dm.updateMatrix();cap.setMatrixAt(i*2+1,dm.matrix);
var am=ap+PI/NP,ar2=PR*Math.cos(PI/NP);dm.position.set(Math.cos(am)*ar2,5.75,-Math.sin(am)*ar2);dm.rotation.set(0,am+PI/2,0);dm.updateMatrix();arc.setMatrixAt(i,dm.matrix);
var lx=Math.cos(ap)*(PR-0.45),lz=-Math.sin(ap)*(PR-0.45);dm.position.set(lx,2.9,lz);dm.rotation.set(0,ap,0);dm.scale.set(1,1.6,1);dm.updateMatrix();lan.setMatrixAt(i,dm.matrix);
lp[i*3]=lx;lp[i*3+1]=2.9;lp[i*3+2]=lz;
}
add(pil);add(cap);add(arc);add(lan);
var lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(lp,3));
add(new THREE.Points(lg,addB(new THREE.PointsMaterial({size:1.6,map:glowTex('rgba(255,170,80,.5)'),color:0xffc070}))));
// 洞窟の水晶
var cg=new THREE.OctahedronGeometry(0.4,0),cm=phong({color:0x4f86e0,emissive:0x16337a,specular:0xbfd6ff,shininess:80,flatShading:true,transparent:true,opacity:0.88});
for(i=0;i<7;i++){
var cr=add(new THREE.Mesh(cg,cm)),a2=0.5+i*0.75+rnd()*0.3,rr=4.6+rnd()*1.2;
cr.position.set(Math.cos(a2)*rr,0.2,-Math.sin(a2)*rr-0.5);cr.scale.set(0.7+rnd()*0.5,1.6+rnd()*1.4,0.7);cr.rotation.set(rnd()*0.4,rnd()*3,rnd()*0.4);
}
// ただよう星くず(2組を交互にまたたかせる)
var dtx=glowTex('rgba(255,235,190,.6)');
for(var dk=0;dk<2;dk++){
var dp=new Float32Array(80*3);
for(i=0;i<80;i++){var da=rnd()*TAU,dr=3.4+rnd()*4;dp[i*3]=Math.cos(da)*dr;dp[i*3+1]=0.3+rnd()*4.5;dp[i*3+2]=-Math.sin(da)*dr;}
var dgm=new THREE.BufferGeometry();dgm.setAttribute('position',new THREE.BufferAttribute(dp,3));
dust.push(add(new THREE.Points(dgm,addB(new THREE.PointsMaterial({size:0.14,map:dtx,color:dk?0xcfe0ff:0xffe8c0})))));
}

// 木目に金の象眼(星と月)
var wc=mk(256,64),wg=wc.getContext('2d'),wgr=wg.createLinearGradient(0,0,0,64);
wgr.addColorStop(0,'#6b3a1c');wgr.addColorStop(0.5,'#4a2410');wgr.addColorStop(1,'#6e3d1d');
wg.fillStyle=wgr;wg.fillRect(0,0,256,64);
for(i=0;i<70;i++){wg.strokeStyle='rgba('+(rnd()<0.5?'30,12,4':'140,80,40')+','+(0.15+rnd()*0.3)+')';wg.lineWidth=rnd()*1.6+0.4;wg.beginPath();var y0=rnd()*64;wg.moveTo(0,y0);wg.bezierCurveTo(80,y0+rnd()*6-3,170,y0+rnd()*6-3,256,y0);wg.stroke();}
function inlay(y){wg.fillStyle='rgba(0,0,0,.4)';wg.fillRect(0,y+1,256,2);wg.fillStyle='#d9b062';wg.fillRect(0,y,256,1.5);}
inlay(9);inlay(20);
for(i=0;i<4;i++){var ix=32+i*64;wg.fillStyle='rgba(0,0,0,.35)';star5(wg,ix+1,15.5,4.5,2);wg.fill();wg.fillStyle='#efcf85';star5(wg,ix,14.5,4.5,2);wg.fill();wg.fillStyle='#e8c477';wg.beginPath();wg.arc(ix+32,14.5,3,0,TAU);wg.fill();wg.fillStyle='#4a2410';wg.beginPath();wg.arc(ix+33.5,13.5,2.6,0,TAU);wg.fill();}
var wood=phong({map:tex(wc,6),shininess:60,specular:0x5a4030,side:THREE.DoubleSide,envMap:envT,combine:THREE.MixOperation,reflectivity:0.06});
var navy=phong({color:0x0b1438,specular:0x34406e,shininess:40,side:THREE.DoubleSide});
// 中心の円すいの彫刻(金の唐草と星)
var ec=mk(512,64),eg=ec.getContext('2d');eg.fillStyle='#0d1844';eg.fillRect(0,0,512,64);
eg.strokeStyle='#c99a3e';eg.lineWidth=2;
for(i=0;i<8;i++){var ex=i*64;eg.beginPath();eg.moveTo(ex,50);eg.bezierCurveTo(ex+16,20,ex+48,20,ex+64,50);eg.stroke();eg.beginPath();eg.arc(ex+32,40,7,0,TAU);eg.stroke();eg.fillStyle='#e3c27a';star5(eg,ex+32,18,6,2.5);eg.fill();eg.fillRect(ex,58,64,2);}
var navyE=phong({map:tex(ec),specular:0x6a5a3a,shininess:50,side:THREE.DoubleSide});
function lathe(pts,mat,seg){var v=[];for(var k=0;k<pts.length;k++)v.push(new THREE.Vector2(pts[k][0],pts[k][1]));return new THREE.Mesh(new THREE.LatheGeometry(v,seg||72),mat);}
add(lathe([[2.1,0.08],[2.3,0.27],[2.52,0.47]],navy));
add(lathe([[2.52,0.47],[2.88,0.56],[2.9,0.63],[3.0,0.74],[3.15,0.77],[3.3,0.71],[3.38,0.5],[3.38,-0.3]],wood));
function torus(r,tube,y,mat,par){var t=new THREE.Mesh(new THREE.TorusGeometry(r,tube,5,80),mat);t.rotation.x=PI/2;t.position.y=y;return add(t,par);}
torus(2.52,0.022,0.475,gold);torus(3.15,0.03,0.775,gold);torus(3.36,0.025,0.5,gold);torus(2.9,0.012,0.632,gold);
// ひし形の飾り(玉が当たって跳ねる)
var dg=new THREE.OctahedronGeometry(0.1,0);
for(i=0;i<8;i++){
var d=add(new THREE.Mesh(dg,gold)),a3=i*TAU/8+0.2;
d.position.set(Math.cos(a3)*2.31,0.29,-Math.sin(a3)*2.31);d.rotation.y=a3+(i%2?PI/2:0);d.rotation.z=0.75;d.scale.set(1.2,0.5,0.6);
}
// 縁の金のびょう
var stud=new THREE.InstancedMesh(new THREE.SphereGeometry(0.03,6,4),gold,24);
for(i=0;i<24;i++){var as=i*TAU/24;dm.position.set(Math.cos(as)*3.24,0.755,-Math.sin(as)*3.24);dm.rotation.set(0,0,0);dm.scale.set(1,1,1);dm.updateMatrix();stud.setMatrixAt(i,dm.matrix);}
add(stud);
// 回る盤
rotor=add(new THREE.Group());
var S=1024,wc2=mk(S,S),w2=wc2.getContext('2d'),RO=2.1,H=S/2;
function rf(r){return r/RO*H;}
for(i=0;i<37;i++){
var n=ORDER[i],a0=(i-0.5)*STEP,a1b=(i+0.5)*STEP;
w2.fillStyle=CFILL[colOf(n)];
w2.beginPath();w2.arc(H,H,rf(2.1),-a0,-a1b,true);w2.arc(H,H,rf(1.3),-a1b,-a0,false);w2.closePath();w2.fill();
}
w2.fillStyle='rgba(0,0,0,.38)';w2.beginPath();w2.arc(H,H,rf(1.76),0,TAU);w2.arc(H,H,rf(1.3),0,TAU,true);w2.fill();
w2.strokeStyle=GOLD;w2.lineWidth=3;
for(i=0;i<37;i++){var aa=(i+0.5)*STEP;w2.beginPath();w2.moveTo(H+Math.cos(aa)*rf(1.76),H-Math.sin(aa)*rf(1.76));w2.lineTo(H+Math.cos(aa)*rf(2.1),H-Math.sin(aa)*rf(2.1));w2.stroke();}
w2.lineWidth=5;w2.beginPath();w2.arc(H,H,rf(1.76),0,TAU);w2.stroke();w2.beginPath();w2.arc(H,H,rf(2.08),0,TAU);w2.stroke();
w2.lineWidth=1.5;w2.strokeStyle='rgba(227,194,122,.6)';w2.beginPath();w2.arc(H,H,rf(2.03),0,TAU);w2.stroke();w2.beginPath();w2.arc(H,H,rf(1.81),0,TAU);w2.stroke();
w2.fillStyle='#fff6df';w2.textAlign='center';w2.textBaseline='middle';w2.font='bold 38px '+MIN;
for(i=0;i<37;i++){var ab=i*STEP;w2.save();w2.translate(H+Math.cos(ab)*rf(1.93),H-Math.sin(ab)*rf(1.93));w2.rotate(-PI/2-ab);w2.fillText(String(ORDER[i]),0,2);w2.restore();}
var wheelT=tex(wc2);
function ring(r0,r1,y,slope){
var gq=new THREE.RingGeometry(r0,r1,111,1),uv=gq.attributes.uv,ps=gq.attributes.position;
for(var k=0;k<uv.count;k++)uv.setXY(k,ps.getX(k)/(2*RO)+0.5,ps.getY(k)/(2*RO)+0.5);
gq.rotateX(-PI/2);
if(slope)for(k=0;k<ps.count;k++){var rr2=Math.sqrt(ps.getX(k)*ps.getX(k)+ps.getZ(k)*ps.getZ(k));ps.setY(k,(rr2-r0)*slope);}
var m=new THREE.Mesh(gq,phong({map:wheelT,shininess:30,specular:0x222222}));m.position.y=y;return add(m,rotor);
}
ring(1.76,2.1,0.09,0.08);ring(1.3,1.76,0.035);
var wall=add(new THREE.Mesh(new THREE.CylinderGeometry(1.76,1.76,0.06,74,1,true),gold),rotor);wall.position.y=0.065;
torus(2.1,0.022,0.12,gold,rotor);
var fr=new THREE.InstancedMesh(new THREE.BoxGeometry(0.44,0.075,0.024),gold,37);
for(i=0;i<37;i++){var af=(i+0.5)*STEP;dm.position.set(Math.cos(af)*1.54,0.07,-Math.sin(af)*1.54);dm.rotation.set(0,af,0);dm.updateMatrix();fr.setMatrixAt(i,dm.matrix);}
add(fr,rotor);
// 中心の金の飾り(彫刻の円すい・月の形のてっぺん)
add(lathe([[1.36,0.03],[1.25,0.07],[0.95,0.15],[0.6,0.25],[0.42,0.31]],navyE,48),rotor);
torus(1.05,0.02,0.13,gold,rotor);torus(0.6,0.018,0.25,gold,rotor);torus(1.3,0.016,0.045,gold,rotor);
add(lathe([[0.42,0.3],[0.36,0.36],[0.24,0.42],[0.12,0.46],[0.07,0.56],[0.11,0.66],[0.06,0.74],[0.075,0.82],[0.0,0.88]],gold,32),rotor);
var armG=new THREE.CylinderGeometry(0.022,0.03,0.72,8),knG=new THREE.SphereGeometry(0.055,12,8);
for(i=0;i<4;i++){
var arm=add(new THREE.Mesh(armG,gold),rotor),a4=i*PI/2;
arm.rotation.z=PI/2;arm.rotation.y=a4;arm.position.set(Math.cos(a4)*0.36,0.64,-Math.sin(a4)*0.36);
add(new THREE.Mesh(knG,gold),rotor).position.set(Math.cos(a4)*0.72,0.64,-Math.sin(a4)*0.72);
}
var cres=add(new THREE.Mesh(new THREE.TorusGeometry(0.1,0.026,6,20,4.2),gold),rotor);cres.position.y=1.0;cres.rotation.z=2.1;
var cst=add(new THREE.Mesh(new THREE.OctahedronGeometry(0.035,0),gold),rotor);cst.position.set(0.07,1.06,0);
// 月の光(6本まで)
var bmG=new THREE.CylinderGeometry(0.13,0.22,4.2,16,1,true),glG=new THREE.CircleGeometry(0.2,20);
glG.rotateX(-PI/2);
for(i=0;i<6;i++){
var bm=new THREE.Mesh(bmG,addB(new THREE.MeshBasicMaterial({color:0xcfe0ff,opacity:0,side:THREE.DoubleSide})));
var gl=new THREE.Mesh(glG,addB(new THREE.MeshBasicMaterial({color:0xe6efff,opacity:0})));
var lc=mk(256,128),lt=tex(lc),sp=new THREE.Sprite(new THREE.SpriteMaterial({map:lt,transparent:true,depthTest:false,opacity:0}));
sp.scale.set(1.0,0.5,1);sp.renderOrder=5;
var gp=new THREE.Group();gp.add(bm);gp.add(gl);gp.add(sp);gp.visible=false;rotor.add(gp);
beams.push({g:gp,bm:bm,gl:gl,sp:sp,lc:lc,lt:lt,t:0});
}
// 星の門(星のしるし・7つまで)
var stc2=mk(64,64),s2=stc2.getContext('2d'),sgl=s2.createRadialGradient(32,32,0,32,32,32);
sgl.addColorStop(0,'rgba(255,240,190,.9)');sgl.addColorStop(1,'rgba(255,200,90,0)');s2.fillStyle=sgl;s2.fillRect(0,0,64,64);
s2.fillStyle='#fff6d0';star5(s2,32,33,20,8);s2.fill();s2.strokeStyle='#e3a93a';s2.lineWidth=2;s2.stroke();
var gsm=new THREE.SpriteMaterial({map:tex(stc2),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
for(i=0;i<7;i++){var gs=new THREE.Sprite(gsm);gs.visible=false;gs.renderOrder=4;rotor.add(gs);gateSp.push(gs);}
function wg2(c){var m=new THREE.Mesh(new THREE.RingGeometry(0.1,0.24,24),addB(new THREE.MeshBasicMaterial({color:c,opacity:0,side:THREE.DoubleSide})));m.geometry.rotateX(-PI/2);return add(m,rotor);}
winGlow=wg2(0xffd76a);winGlow2=wg2(0xa8c8ff);
var bg=new THREE.SphereGeometry(RB,20,14);
ball=add(new THREE.Mesh(bg,phong({color:0xfbf7ee,specular:0xffffff,shininess:120,emissive:0x222222,envMap:envT,combine:THREE.MixOperation,reflectivity:0.42})));
ball2=add(new THREE.Mesh(bg,phong({color:0xb9d4ff,specular:0xffffff,shininess:120,emissive:0x1a2a50,envMap:envT,combine:THREE.MixOperation,reflectivity:0.5})));
ball.visible=ball2.visible=false;
// 当たりの光の柱と金の粒
var pc=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.2,3,16,1,true),addB(new THREE.MeshBasicMaterial({color:0xffd37a,opacity:0,side:THREE.DoubleSide})));
pc.visible=false;add(pc,rotor);
var NF=64,fp=new Float32Array(NF*3),fgm=new THREE.BufferGeometry();fgm.setAttribute('position',new THREE.BufferAttribute(fp,3));
var fpts=add(new THREE.Points(fgm,addB(new THREE.PointsMaterial({size:0.1,map:glowTex('rgba(255,200,90,.7)'),color:0xffe0a0}))));
fpts.visible=false;fpts.frustumCulled=false;
fx={pc:pc,pts:fpts,p:fp,v:new Float32Array(NF*3),n:NF,t:-1};
// 流れ星
var mc2=mk(128,16),mg2=mc2.getContext('2d'),mgr=mg2.createLinearGradient(0,0,128,0);
mgr.addColorStop(0,'rgba(160,200,255,0)');mgr.addColorStop(0.85,'rgba(220,235,255,.8)');mgr.addColorStop(1,'#fff');mg2.fillStyle=mgr;mg2.fillRect(0,6,128,4);
var mtx=tex(mc2);
var fmc=mk(256,256),fm=fmc.getContext('2d'),fmg=fm.createRadialGradient(128,128,30,128,128,128);
fmg.addColorStop(0,'rgba(230,238,255,.75)');fmg.addColorStop(1,'rgba(140,170,255,0)');fm.fillStyle=fmg;fm.fillRect(0,0,256,256);
var fmd=fm.createRadialGradient(118,114,6,128,128,52);fmd.addColorStop(0,'#ffffff');fmd.addColorStop(1,'#cdd7ef');fm.fillStyle=fmd;fm.beginPath();fm.arc(128,128,52,0,TAU);fm.fill();
fm.fillStyle='rgba(150,160,190,.35)';seed=5;for(i=0;i<9;i++){fm.beginPath();fm.arc(95+srnd()*66,95+srnd()*66,4+srnd()*9,0,TAU);fm.fill();}
moonSp=add(new THREE.Sprite(new THREE.SpriteMaterial({map:tex(fmc),transparent:true,depthWrite:false,opacity:0})));moonSp.visible=false;moonSp.scale.set(4.6,4.6,1);
for(i=0;i<4;i++){var ms=add(new THREE.Sprite(addB(new THREE.SpriteMaterial({map:mtx,rotation:-0.32}))));ms.scale.set(3.6,0.45,1);ms.visible=false;meteors.push({s:ms,t:rnd()*3});}
// かくれている形の色づけ(シェーダー)を 先に作っておく(2026-12-06: はじめて月の光が出た時に 一瞬 止まっていた。CPU 4倍おそいで 182ms → 先に作る)
(function(){var hid=[];scene.traverse(function(o){if(!o.visible){hid.push(o);o.visible=true;}});try{renderer.compile(scene,cam);}catch(e){}for(var k=0;k<hid.length;k++)hid[k].visible=false;})();
}
function setBeam(b,n,m,c){
var a=IDX[n]*STEP,g=b.lc.getContext('2d');
b.g.position.set(Math.cos(a)*R_PK,0,-Math.sin(a)*R_PK);
b.bm.position.y=2.1;b.gl.position.y=0.05;b.sp.position.y=1.0;
g.clearRect(0,0,256,128);g.textAlign='center';g.textBaseline='middle';
g.font='bold 66px '+MIN;g.shadowColor=c?'#ffd27a':'#9fc2ff';g.shadowBlur=18;g.fillStyle='#ffffff';
g.fillText('×'+m,128,66);g.shadowBlur=0;g.lineWidth=2;g.strokeStyle='#f2d58b';g.strokeText('×'+m,128,66);
b.bm.material.color.setHex(c?0xffe2a0:0xcfe0ff);
b.lt.needsUpdate=true;b.g.visible=true;b.t=0;
}
function setGates(list){
for(var k=0;k<7;k++){var s=gateSp[k];if(k<list.length){var a=IDX[list[k]]*STEP;s.position.set(Math.cos(a)*1.93,0.36,-Math.sin(a)*1.93);s.visible=true;s.userData.t=-k*0.12;}else s.visible=false;}
}
function burst(n,big){
var a=IDX[n]*STEP,x=Math.cos(a+rotA)*R_PK,z=-Math.sin(a+rotA)*R_PK,k,N=big?fx.n:40;
for(k=0;k<fx.n;k++){
fx.p[k*3]=x;fx.p[k*3+1]=k<N?0.15:-50;fx.p[k*3+2]=z;
var aa=rnd()*TAU,sp=0.6+rnd()*(big?2.2:1.2);fx.v[k*3]=Math.cos(aa)*sp*0.5;fx.v[k*3+1]=1.8+rnd()*(big?3.4:2);fx.v[k*3+2]=Math.sin(aa)*sp*0.5;
}
fx.pts.visible=true;fx.t=0;fx.pc.position.set(Math.cos(a)*R_PK,1.5,-Math.sin(a)*R_PK);fx.pc.visible=true;
}

// ---- 玉の動き(止まる数字は先に決まっている) ----
var P=null,P2=null,tt=0,lastPh=-1,lastSeg=-1,roundBet=0;
function plan(n){
var p={n:n};
p.s0=12.5+rnd()*2.5;p.sc=4.3;p.pw=1.7;p.T1=5.9+rnd()*0.9;p.T2=1.25;
p.A1=p.sc*p.T1+(p.s0-p.sc)*p.T1/(p.pw+1);
p.A2=p.sc*p.T2*1.125;
var v3=1.25*p.sc+OMR,N=3+Math.floor(rnd()*4),D=0,rs=1.86,t=0,k;
p.seg=[];
for(k=0;k<N;k++){
var sd=0.36*Math.pow(0.84,k),d=v3*sd*0.55*Math.pow(0.6,k),re=k===N-1?1.6:1.52+rnd()*0.18;
p.seg.push({t0:t,t:sd,d0:D,d:d,h:0.2*Math.pow(0.62,k)+0.025,rs:rs,re:re});
rs=re;D+=d;t+=sd;
}
p.seg.push({t0:t,t:0.55,d0:D,d:0.05,h:0,rs:rs,re:R_PK,last:1});D+=0.05;t+=0.55;
p.D=D;p.t3=p.T1+p.T2;p.tEnd=p.t3+t;p.R0=rotA;
p.B0=IDX[n]*STEP+D+p.R0+OMR*p.t3+p.A1+p.A2;
return p;
}
var bp={x:0,y:0,z:0,a:0,ph:0,sg:-1},bp2={x:0,y:0,z:0,a:0,ph:0,sg:-1};
function ballAt(p,tm,o){
var r,y,a,u;
if(tm<p.T1){
u=tm/p.T1;r=R_TRACK;y=surfY(r)+RB;
a=p.B0-(p.sc*tm+(p.s0-p.sc)*p.T1/(p.pw+1)*(1-Math.pow(1-u,p.pw+1)));
o.ph=0;o.sg=-1;
}else if(tm<p.t3){
u=(tm-p.T1)/p.T2;var e=u*u*(3-2*u);
r=lerp(R_TRACK,1.86,e);y=surfY(r)+RB;
if(u>0.33&&u<0.5)y+=0.07*Math.sin(PI*(u-0.33)/0.17);
a=p.B0-p.A1-p.sc*p.T2*(u+0.125*u*u);
o.ph=1;o.sg=-1;
}else{
var lt=Math.min(tm-p.t3,p.tEnd-p.t3-1e-6),s=p.seg[0],k;
for(k=0;k<p.seg.length;k++)if(lt>=p.seg[k].t0)s=p.seg[k];
u=clamp((lt-s.t0)/s.t,0,1);
var f=s.last?u*(2-u):1-Math.pow(1-u,1.3);
var phi=IDX[p.n]*STEP+p.D-s.d0-s.d*f;
r=lerp(s.rs,s.re,s.last?f:u)+(s.last?0:0.05*Math.sin(PI*u));
y=surfY(r)+RB+(s.last?0.012*Math.sin(u*PI*3)*(1-u):0.07*Math.sin(PI*u)+s.h*4*u*(1-u));
a=rotA+phi;o.ph=tm>=p.tEnd?3:2;o.sg=p.seg.indexOf(s);
}
o.a=a;o.x=Math.cos(a)*r;o.y=y;o.z=-Math.sin(a)*r;
}

// ---- 進め方 ----
function rand37(){return Math.floor(rnd()*37);}
function setMap(R){moons=R.moons;moonMap=R.mm;gateMap=R.gm;}
function spin(){
if(st!=='bet')return;
var tot=sumBets(),k,id;
if(tot<=0){toast('まず盤の上に<br>メダルを置いてね');sfx('click');return;}
if(!ctx.spend(tot)){toast('メダルが足りません');sfx('lose');return;}
lastBets={};for(id in bets)lastBets[id]=bets[id];
ev=forcedEv!=null?forcedEv:pickW(EVS);forcedEv=null;
var cy=carry;carry=null;if(ev==='cont'&&hist.length)cy={n:hist[0],m:CONT_M};RD=drawRound(ev,cy);
if(forcedMoons){RD.moons=forcedMoons;RD.mm={};for(k=0;k<forcedMoons.length;k++)RD.mm[forcedMoons[k].n]=forcedMoons[k].m;forcedMoons=null;}
if(forcedGates){RD.gates=forcedGates;RD.gm={};for(k=0;k<forcedGates.length;k++)RD.gm[forcedGates[k]]=1;forcedGates=null;}
setMap(RD);
result=forced!=null?forced:rand37();forced=null;
n2=ev==='twin'?(forced2!=null?forced2:rand37()):-1;forced2=null;
jpHit=(result===0||n2===0)&&(forceJP||rnd()<1/50);forceJP=false;
var tr=(gateMap[result]?1:0)+(n2>=0&&gateMap[n2]?1:0);
bonusM=[];for(k=0;k<tr;k++)bonusM.push(forcedBonus?{k:forcedBonus[0],m:forcedBonus[1]}:{k:rnd()<0.5?'star':'door',m:pickW(BONUS)});
forcedBonus=null;owe=0;roundBet=tot;
save();st='moon';winInfo=null;tDirty=true;sfx('spin');
var d0=ev?1.9:0;
if(ev)showEv();
msgEl.innerHTML=ev?'':'月の光が おりてくる…';
var row='',gr='';for(k=0;k<moons.length;k++)row+='<span class="m" style="animation-delay:'+(d0+0.35+k*0.4)+'s">'+moons[k].n+'<i>×'+moons[k].m+'</i></span>';
for(k=0;k<RD.gates.length;k++)gr+='<span class="m" style="background:rgba(255,215,120,.16);border-color:#f6dd96;animation-delay:'+(d0+0.2)+'s">★'+RD.gates[k]+'</span>';
mnEl.innerHTML='<div class="t">月の倍率</div><div class="row">'+row+'</div><div class="row" style="transform:scale(.8)">'+gr+'</div>';mnEl.style.display='flex';
for(k=0;k<6;k++)beams[k].g.visible=false;
for(k=0;k<moons.length;k++)(function(k){later(d0+0.35+k*0.4,function(){setBeam(beams[k],moons[k].n,moons[k].m,moons[k].c);sfx('tease');vib(12);tDirty=true;});})(k);
later(d0+0.2,function(){setGates(RD.gates);sfx('reel');});
updUI();later(d0+0.75+moons.length*0.4,launch);
}
var EVC={full:'#e6eeff',twin:'#9fc2ff',met:'#ffd27a',cont:'#f6dd96'};
function showEv(){
evEl.style.setProperty('--c',EVC[ev]);
evEl.innerHTML='<b>'+EVN[ev]+'</b><span>'+EVD[ev]+'</span>';evEl.className='rl-ev on';sfx('big');vib(40);
if(ev==='full'){drawSky(true);amb.intensity=0.55;dl2.intensity=1.0;}
later(1.9,function(){if(st!=='bet')evEl.className='rl-ev on sm';});
}
function launch(){
if(dead)return;
P=plan(result);P2=n2>=0?plan(n2):null;tt=0;lastPh=0;lastSeg=-1;st='spin';ball.visible=true;ball2.visible=!!P2;sfx('ball');
msgEl.innerHTML=P2?'玉が2つ 回っています…':'玉が回っています…';
updUI();
}
// 1回ぶんの もどりを決める(上限つき)。landed と destroy で使う
function reckon(){
var pr=settle(bets,RD,result,n2),gA=bets.gate||0,main=Math.min(pr.tot,CAP_WIN),bt=0,k;
if(gA)for(k=0;k<bonusM.length;k++)bt+=gA*bonusM[k].m;else bonusM=[];
pr.main=main;pr.bonus=Math.min(bt,CAP_WIN-main);pr.gA=gA;return pr;
}
function landed(){
st='result';P=P2=null;sfx('stop');vib(30);
var n=result,pr=reckon(),k;
owe=pr.bonus;
winInfo={n:n,n2:n2,wins:pr.wins,tot:pr.main,t:0};lastWinTot=pr.main+pr.bonus;
if(n2>=0)hist.unshift(n2);hist.unshift(n);if(hist.length>200)hist.length=200;
if(pr.main>0)ctx.pay(pr.main,'ルーレット');
progress(pr);
save();
var c=colOf(n),lab=n===0?'0':(c===1?'赤':'黒')+'・'+(n%2?'奇数':'偶数')+'・'+(n<=18?'前半':'後半');
if(n2>=0)lab='ふたご月: '+n+' と '+n2;
if(moonMap[n]||(n2>=0&&moonMap[n2]))lab+='<br>月の倍率の数字！';
if(pr.tr)lab+='<br>★ 星の門の数字！';
if(ev==='cont'&&moonMap[n]===CONT_M&&RD&&RD.moons[0]&&RD.moons[0].c)lab+='<br>つづく月の数字！';
function ball3(e,n){e.textContent=n;var cc=colOf(n);e.style.background='radial-gradient(circle at 50% 35%,'+(cc===0?'#2fa57c':cc===1?'#d8395a':'#2b3358')+','+CFILL[cc]+')';}
ball3(bigC,n);bigC2.style.display=n2>=0?'flex':'none';if(n2>=0)ball3(bigC2,n2);
bigEl.lastChild.innerHTML=lab;bigEl.className='rl-big on';
var a=IDX[n]*STEP;winGlow.position.set(Math.cos(a)*R_PK,0.06,-Math.sin(a)*R_PK);
if(n2>=0){a=IDX[n2]*STEP;winGlow2.position.set(Math.cos(a)*R_PK,0.06,-Math.sin(a)*R_PK);}
mnEl.style.display='none';evEl.className='rl-ev';tDirty=true;renderHist();renderStats();
var bet=sumBets();
if(pr.main>0){
var big=pr.main>=bet*20||(moonMap[n]&&bets['n'+n])||(n2>=0&&moonMap[n2]&&bets['n'+n2]);
later(0.9,function(){sfx(big?'big':'win');if(big)vib(80);countUp(pr.main,big);spawnParts();burst(n,big);});
msgEl.innerHTML='';
resTx.innerHTML='<b style="color:#f6dd96;font-size:18px">+'+fmt(pr.main)+' まい</b> もどってきた！'+(pr.tot>pr.main?'(上限 '+fmt(CAP_WIN)+')':'');
}else{
later(0.9,function(){sfx('lose');});
msgEl.innerHTML=pr.tr&&!pr.gA?'★ 星の門の数字。星の門に置くと ボーナスゲームに進めます':'今回はもどりなし';
resTx.innerHTML='今回は もどりなし。また置いてみよう';
}
var wait=pr.main>0?3.6:2.6;
if(n===0||n2===0){
later(wait-1.2,function(){
if(dead)return;jpwEl.style.display='flex';winEl.style.display='none';cu=null;
jpwEl.innerHTML='<b>0 に止まった！</b><div style="font-size:16px;margin-top:6px">島の大JP の抽選…</div>';sfx('tease');
later(1.6,function(){
if(jpHit){
var v=ctx.jp.win();jpHit=false;ctx.pay(v,'島の大JP');sfx('jp');vib(200);
jpwEl.innerHTML='<b>島の大JP！</b><span>+'+fmt(v)+' まい</span>';
resTx.innerHTML='<b style="color:#ffe08a;font-size:18px">島の大JP +'+fmt(v)+' まい！</b>';
later(3.5,function(){jpwEl.style.display='none';});
}else{jpwEl.innerHTML='<b style="font-size:22px">今回は 島の大JP は出ませんでした</b>';later(1.4,function(){jpwEl.style.display='none';});}
});
});
wait+=jpHit?4.8:2.2;
}
zoomT=1;later(Math.min(wait,3.2),function(){zoomT=0;});
updUI();
if(bonusM.length)later(wait-0.3,function(){startBonus(0);});else autoNext=later2(wait+2.5);
}
// ---- 星座・お題・連続の記録 ----
function progress(pr){
var o=daily(),d=dayS(),k,id,lit=0,ns=[result],msgs=[],lc=0;
if(n2>=0)ns.push(n2);
if(sk.last!==d){sk.days=sk.last===dayS(1)?(sk.days||0)+1:1;sk.last=d;if(sk.days>(sk.best||0))sk.best=sk.days;}
if(pr.tot>0){sk.w=(sk.w||0)+1;if(sk.w>(sk.wb||0))sk.wb=sk.w;}else sk.w=0;
sk.n=(sk.n||0)+1;
card.s++;card.b+=roundBet;
for(k=0;k<card.nums.length;k++){if(!card.lit[k]&&ns.indexOf(card.nums[k])>=0){card.lit[k]=1;lit++;}if(card.lit[k])lc++;}
if(lit)msgs.push('★ '+SZ[card.i].name+' の星が光った('+lc+'/'+card.nums.length+')');
if(lc===card.nums.length){
var rw=starReward(card);ctx.pay(rw,'星座ボーナス');book.push([card.i,card.lap,d]);
msgs.push('<b style="color:#f6dd96">'+SZ[card.i].name+' が そろった！ +'+rw+'まい</b>');
var ni=(card.i+1)%SZ.length;card=newCard(ni,card.lap+(ni===0?1:0));later(1.6,function(){sfx('big');});
}
var kd={},wk={};
for(id in bets)kd[BETS[id].kind]=1;
for(id in pr.wins)wk[BETS[id].kind]=1;
var inc={spin:1,out:kd.lo||kd.hi||kd.evn||kd.odd||kd.red||kd.blk?1:0,str:wk.s?1:0,race:raceUsed,gate:kd.g?1:0,
moon:moonMap[result]!=null||(n2>=0&&moonMap[n2]!=null)?1:0,win:pr.tot>0?1:0,dz:wk.dz||wk.cl?1:0,star:lit};
for(k=0;k<3;k++){
var q=ODAI[o.ids[k]];if(o.ok[k])continue;
o.p[k]=Math.min(q[2],o.p[k]+(inc[q[0]]||0));
if(o.p[k]>=q[2]){o.ok[k]=1;ctx.pay(q[3],'ルーレットのお題');msgs.push('お題たっせい「'+q[1]+'」 +'+q[3]+'まい');}
}
if(!o.all&&o.ok[0]&&o.ok[1]&&o.ok[2]){o.all=1;ctx.pay(15,'ルーレットのお題');msgs.push('きょうのお題 ぜんぶ たっせい！ +15まい');}
if(msgs.length)later(1.7,function(){toast(msgs.join('<br>'));tstT=3.2;});
renderCs();
}
function renderCs(){var lc=0;for(var k=0;k<card.nums.length;k++)lc+=card.lit[k]?1:0;csEl.innerHTML='★ '+SZ[card.i].name+' '+lc+'/'+card.nums.length;}

// ---- 星の門ボーナス(流れ星の盤 / 宝の扉) ----
function startBonus(i){
if(dead)return;
var b=bonusM[i],gA=bets.gate||0,ws=[],k;
st='bonus';bnI=i;zoomT=0;winEl.style.display='none';cu=null;bigEl.className='rl-big';jpwEl.style.display='none';
BN={k:b.k,m:b.m,gA:gA,ph:'wait',t:0,tr:[],tick:0,pick:-1,D0:rnd()*TAU,val:0};
if(b.k==='star'){
for(k=0;k<WEDGE.length;k++)if(BONUS[WEDGE[k].v][0]===b.m)ws.push(k);
var w=WEDGE[ws[Math.floor(rnd()*ws.length)]];BN.wi=WEDGE.indexOf(w);
BN.tgt=w.a0+(w.a1-w.a0)*(0.3+rnd()*0.4);
}
bnEl.style.display='block';
bnH.innerHTML='<b>'+(b.k==='star'?'流れ星の盤':'宝の扉')+'</b>星の門ボーナス'+(bonusM.length>1?' '+(i+1)+'/'+bonusM.length:'')+' ・ 星の門の '+gA+'まい × 倍率';
bnGo.style.display=b.k==='star'?'block':'none';
msgEl.innerHTML='';sfx('big');vib(60);updUI();
}
function bonusGo(pick){
if(!BN||BN.ph!=='wait')return;
BN.ph=BN.k==='star'?'run':'open';BN.t=0;BN.pick=pick==null?1:pick;bnGo.style.display='none';sfx(BN.k==='star'?'ball':'click');vib(15);
}
function bonusShow(){
BN.ph='show';BN.t=0;BN.val=Math.min(BN.gA*BN.m,owe);owe-=BN.val;
if(BN.val>0)ctx.pay(BN.val,'星の門ボーナス');
sfx(BN.m>=25?'jp':'big');vib(BN.m>=25?160:60);
resTx.innerHTML='<b style="color:#f6dd96;font-size:18px">星の門 ×'+BN.m+' +'+fmt(BN.val)+' まい！</b>';
}
function bonusEnd(){
BN=null;
if(bnI+1<bonusM.length){startBonus(bnI+1);return;}
bnEl.style.display='none';st='result';autoNext=later2(3.5);updUI();
}
function bonusTick(dt){
var B=BN;B.t+=dt;
if(B.ph==='wait'&&B.t>(B.k==='star'?6:15))bonusGo(1);
else if(B.ph==='run'&&B.t>=5.4)bonusShow();
else if(B.ph==='open'&&B.t>=1.0)bonusShow();
else if(B.ph==='show'&&B.t>=3.2){bonusEnd();return;}
drawBonus();
}
var bW=0,bH=0,bnC=null;
function doorP(g,dx,dy,dw,by2){g.beginPath();g.moveTo(dx,by2);g.lineTo(dx,dy+dw/2);g.arc(dx+dw/2,dy+dw/2,dw/2,PI,0);g.lineTo(dx+dw,by2);g.closePath();}
function drawBonus(){
var B=BN,W=stage.clientWidth,H=stage.clientHeight,g=bg2,k,bd=Math.min(dpr,1.5);
if(bW!==W||bH!==H||bnCv.__d!==bd){bW=W;bH=H;bnCv.__d=bd;bnCv.width=W*bd;bnCv.height=H*bd;bnCv.style.width=W+'px';bnCv.style.height=H+'px';bnC=null;}
var show=B.ph==='show',pulse=0.5+0.5*Math.sin(now*8),cx=W/2,cy=H*0.54,R=Math.min(W*0.4,(H-100)*0.42);
if(!bnC||bnC.k!==B.k){
// 動かない所(背景・星・外わく・区切り)は 一度だけ描く
var c1=mk(W*bd,H*bd),q=c1.getContext('2d');q.scale(bd,bd);
var bgG=q.createRadialGradient(W/2,H*0.55,10,W/2,H/2,Math.max(W,H)*0.75);
bgG.addColorStop(0,B.k==='star'?'#1c2a66':'#3a2410');bgG.addColorStop(1,'#04060f');q.fillStyle=bgG;q.fillRect(0,0,W,H);
seed=11;for(k=0;k<90;k++){q.fillStyle='rgba(255,248,225,'+(0.2+srnd()*0.6)+')';q.fillRect(srnd()*W,srnd()*H,1.5,1.5);}
bnC={k:B.k,bg:c1};
if(B.k==='star'){
var wg=q.createRadialGradient(cx,cy,R,cx,cy,R*1.24);wg.addColorStop(0,'#5a2e14');wg.addColorStop(1,'#2a1306');
q.fillStyle=wg;q.beginPath();q.arc(cx,cy,R*1.24,0,TAU);q.fill();
q.strokeStyle=GOLD;q.lineWidth=3;q.beginPath();q.arc(cx,cy,R*1.24,0,TAU);q.stroke();q.lineWidth=2;q.beginPath();q.arc(cx,cy,R*1.03,0,TAU);q.stroke();
q.fillStyle='#120a20';q.beginPath();q.arc(cx,cy,R*1.17,0,TAU);q.arc(cx,cy,R*1.03,0,TAU,true);q.fill();
for(k=0;k<24;k++){var sa=k*TAU/24;q.fillStyle=k%2?'#e3c27a':'#9fc2ff';star5(q,cx+Math.cos(sa)*R*1.205,cy+Math.sin(sa)*R*1.205,R*0.03,R*0.013);q.fill();}
var c2=mk(Math.ceil(R*2*bd),Math.ceil(R*2*bd)),d2=c2.getContext('2d');d2.scale(bd,bd);d2.translate(R,R);
for(k=0;k<WEDGE.length;k++){
var w=WEDGE[k];
d2.fillStyle=BCOL[w.v];d2.beginPath();d2.moveTo(0,0);d2.arc(0,0,R,w.a0,w.a1);d2.closePath();d2.fill();
d2.strokeStyle='rgba(227,194,122,.9)';d2.lineWidth=1.2;d2.beginPath();d2.moveTo(0,0);d2.lineTo(Math.cos(w.a0)*R,Math.sin(w.a0)*R);d2.stroke();
var am=(w.a0+w.a1)/2,arc2=(w.a1-w.a0)*R*0.72,fs=clamp(Math.min(arc2*0.62,R*0.14),8,26);
d2.save();d2.translate(Math.cos(am)*R*0.7,Math.sin(am)*R*0.7);d2.rotate(am+(arc2<22?0:PI/2));
d2.fillStyle=w.v>=7?'#2a1a04':'#fff4d6';d2.font='bold '+Math.round(fs)+'px '+MIN;d2.textAlign='center';d2.textBaseline='middle';
d2.fillText('×'+BONUS[w.v][0],0,0);d2.restore();
}
bnC.dial=c2;
}
}
g.setTransform(bd,0,0,bd,0,0);
g.drawImage(bnC.bg,0,0,W,H);
seed=13;for(k=0;k<14;k++){g.fillStyle='rgba(255,248,225,'+(0.8*Math.abs(Math.sin(now*(0.6+srnd()*1.5)+k)))+')';g.fillRect(srnd()*W,srnd()*H,2,2);}
if(B.k==='star'){
var D=B.D0+now*0.45,ba=0,br=R*1.1,u,cur=-1;
// 玉の位置
if(B.ph==='run'||show){
u=Math.min(1,B.t/5.4);if(show)u=1;
var aEnd=D+B.tgt,rP=R*0.9,rO=R*1.1;
ba=aEnd+7*TAU*Math.pow(1-u,2.4);
if(show)ba=aEnd;
var v=(u-0.55)/0.45;br=u<0.55?rO:rP+(rO-rP)*Math.pow(1-v,1.4)*Math.abs(Math.cos(v*PI*3.5));
}else{ba=-PI/2;br=R*1.1;}
var rel=((ba-D)%TAU+TAU)%TAU;
for(k=0;k<WEDGE.length;k++)if(rel>=WEDGE[k].a0&&rel<WEDGE[k].a1)cur=k;
if((B.ph==='run')&&cur!==B.cw){B.cw=cur;if(now-B.tick>0.07){B.tick=now;sfx('reel');}}
// 区切り(描いておいた盤を まわして置く)
g.save();g.translate(cx,cy);g.rotate(D);g.drawImage(bnC.dial,-R,-R,R*2,R*2);
if(show){var hw=WEDGE[B.wi];g.fillStyle='rgba(255,240,180,'+(0.3+0.5*pulse)+')';g.beginPath();g.moveTo(0,0);g.arc(0,0,R,hw.a0,hw.a1);g.closePath();g.fill();}
g.restore();
// まん中(月と、玉の下の倍率)
g.fillStyle='#0b1438';g.beginPath();g.arc(cx,cy,R*0.3,0,TAU);g.fill();g.strokeStyle=GOLD;g.lineWidth=3;g.stroke();
g.fillStyle='#eef4ff';g.beginPath();g.arc(cx-R*0.12,cy-R*0.13,R*0.07,0,TAU);g.fill();g.fillStyle='#0b1438';g.beginPath();g.arc(cx-R*0.09,cy-R*0.15,R*0.065,0,TAU);g.fill();
if(cur>=0&&B.ph!=='wait'){g.fillStyle=show?'#ffe9a6':'#dfe8ff';g.font='bold '+Math.round(R*0.15)+'px '+MIN;g.textAlign='center';g.textBaseline='middle';g.fillText('×'+BONUS[WEDGE[cur].v][0],cx,cy+R*0.06);}
// 流れ星の玉と尾
var bx=cx+Math.cos(ba)*br,by=cy+Math.sin(ba)*br;
B.tr.unshift([bx,by]);if(B.tr.length>14)B.tr.length=14;
for(k=B.tr.length-1;k>0;k--){g.strokeStyle='rgba(190,215,255,'+(0.5*(1-k/14))+')';g.lineWidth=R*0.05*(1-k/14);g.beginPath();g.moveTo(B.tr[k][0],B.tr[k][1]);g.lineTo(B.tr[k-1][0],B.tr[k-1][1]);g.stroke();}
var bgl=g.createRadialGradient(bx,by,0,bx,by,R*0.1);bgl.addColorStop(0,'#fff');bgl.addColorStop(0.35,'rgba(200,225,255,.9)');bgl.addColorStop(1,'rgba(120,170,255,0)');
g.fillStyle=bgl;g.beginPath();g.arc(bx,by,R*0.1,0,TAU);g.fill();
if(B.ph==='wait'){g.fillStyle='#e8ddc0';g.font='13px '+GOTH;g.textAlign='center';g.fillText('区切りの広さが そのまま 出やすさです',cx,H-66);}
}else{
// 宝の扉
var dw=Math.min(W*0.26,(H-120)*0.5),dh=dw*1.55,by2=H*0.5+dh*0.55;
for(k=0;k<3;k++){
var dx=cx+(k-1)*dw*1.2-dw/2,dy=by2-dh,ch=k===B.pick,op=ch&&B.ph!=='wait'?Math.min(1,B.t/0.9):0;
if(show&&ch)op=1;
g.globalAlpha=B.pick>=0&&!ch?0.45:1;
// 枠(石と金のアーチ)
g.fillStyle='#1a1f3e';g.fillRect(dx-dw*0.1,dy-dw*0.02,dw*1.2,dh+dw*0.04);
doorP(g,dx,dy,dw,by2);var ig=g.createRadialGradient(dx+dw/2,dy+dh*0.55,4,dx+dw/2,dy+dh*0.55,dh*0.7);
ig.addColorStop(0,op?'#fff3c4':'#120a06');ig.addColorStop(1,op?'#a86a18':'#050302');g.fillStyle=ig;g.fill();
if(op>0.4){g.fillStyle='#3a2000';g.font='bold '+Math.round(dw*0.3)+'px '+MIN;g.textAlign='center';g.textBaseline='middle';g.fillText('×'+B.m,dx+dw/2,dy+dh*0.58);}
// 扉の板(開くと ちぢむ)
var pw=dw*(1-op);
if(pw>1){
g.save();doorP(g,dx,dy,dw,by2);g.clip();
var wd=g.createLinearGradient(dx,0,dx+pw,0);wd.addColorStop(0,'#5a2e14');wd.addColorStop(0.5,'#7a4320');wd.addColorStop(1,'#3e1f0c');
g.fillStyle=wd;g.fillRect(dx,dy,pw,dh);
g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=1;for(var j=1;j<4;j++){g.beginPath();g.moveTo(dx+pw*j/4,dy);g.lineTo(dx+pw*j/4,by2);g.stroke();}
g.fillStyle='#c99a3e';g.fillRect(dx,dy+dh*0.3,pw,3);g.fillRect(dx,dy+dh*0.78,pw,3);
g.fillStyle='#eef4ff';g.beginPath();g.arc(dx+pw*0.5,dy+dh*0.52,dw*0.13*(pw/dw),0,TAU);g.fill();
g.fillStyle='#5a2e14';g.beginPath();g.arc(dx+pw*0.56,dy+dh*0.5,dw*0.12*(pw/dw),0,TAU);g.fill();
g.fillStyle='#f6dd96';g.font='bold '+Math.round(dw*0.16*Math.max(0.2,pw/dw))+'px '+MIN;g.textAlign='center';g.textBaseline='middle';g.fillText(['Ⅰ','Ⅱ','Ⅲ'][k],dx+pw/2,dy+dh*0.17);
g.restore();
}
doorP(g,dx,dy,dw,by2);g.strokeStyle=B.ph==='wait'?'rgba(246,221,150,'+(0.5+0.5*pulse)+')':GOLD;g.lineWidth=B.ph==='wait'?4:2.5;g.stroke();
g.globalAlpha=1;
B['d'+k]=[dx,dy,dw,dh];
}
if(B.ph==='wait'){g.fillStyle='#f6e7bf';g.font='bold 17px '+MIN;g.textAlign='center';g.fillText('とびらを 1つ えらんでね',cx,by2+26>H-6?H-8:by2+26);}
}
if(show){
var dr=B.k==='door',ty2=dr?Math.max(84,B.d0[1]-Math.min(W,H)*0.09):H*0.47;
if(!dr){g.fillStyle='rgba(4,6,16,'+Math.min(0.55,B.t*1.2)+')';g.fillRect(0,0,W,H);}
var sc=Math.min(1,B.t*3),cnt=Math.floor(B.val*(1-Math.pow(1-Math.min(1,B.t/1.6),3)));
g.save();g.translate(cx,ty2);g.scale(sc,sc);
g.shadowColor='#ffb52a';g.shadowBlur=24;g.fillStyle='#fff3c4';g.font='bold '+Math.round(Math.min(W,H)*0.13)+'px '+MIN;g.textAlign='center';g.textBaseline='middle';
g.fillText('×'+B.m,0,0);g.restore();g.shadowBlur=0;
g.fillStyle='#ffe08a';g.font='bold '+Math.round(Math.min(W,H)*0.075)+'px '+MIN;g.textAlign='center';g.fillText('+'+fmt(cnt)+' まい',cx,dr?Math.min(H-10,B.d0[1]+B.d0[3]+34):ty2+Math.min(W,H)*0.14);
if(Math.floor(B.t*12)!==B.ck&&B.t<1.6){B.ck=Math.floor(B.t*12);sfx('coin');}
}
}
function onBn(e){
if(!BN)return;
if(BN.ph==='show'&&BN.t>1.2){bonusEnd();return;}
if(BN.k!=='door'||BN.ph!=='wait')return;
var rc=bnCv.getBoundingClientRect(),x=e.clientX-rc.left,y=e.clientY-rc.top;
for(var k=0;k<3;k++){var d=BN['d'+k];if(d&&x>=d[0]-6&&x<=d[0]+d[2]+6&&y>=d[1]-6&&y<=d[1]+d[3]+6)bonusGo(k);}
}

var autoNext=0,autoT=-1;
function later2(s){autoT=now+s;return autoT;}
function carryView(){
moonMap={};for(var k=0;k<6;k++)beams[k].g.visible=false;
if(carry){moonMap[carry.n]=carry.m;setBeam(beams[0],carry.n,carry.m,1);}
}
function nextRound(){
if(st!=='result'||jpwEl.style.display==='flex')return;
st='bet';autoT=-1;bets={};undo=[];moons=[];gateMap={};winInfo=null;parts=[];raceUsed=0;bonusM=[];n2=-1;
bigEl.className='rl-big';winEl.style.display='none';ball.visible=ball2.visible=false;zoomT=0;evEl.className='rl-ev';
if(ev==='full'){drawSky(false);amb.intensity=0.32;dl2.intensity=0.45;}
ev='';setGates([]);carryView();
winGlow.material.opacity=winGlow2.material.opacity=0;
tipEl.innerHTML=carry?'つづく月: '+carry.n+' は この回 ×'+carry.m+'(1点)':'「前回と同じ」で、さっきと同じように置けます';
msgEl.innerHTML='メダルを置いて「回す」';
tDirty=true;updUI();
}
var cu=null;
function countUp(v,big){cu={v:v,t:0,d:big?2.4:1.3,c:0};winEl.style.display='block';}

// ---- 表示の更新 ----
function updUI(){
var b=st==='bet',s=sumBets();
sumEl.innerHTML=(b?'置いた ':'この回 ')+'<b>'+fmt(s)+'</b><br>持っている '+fmt(ctx.medals());
ctl.style.display=b?'block':'none';res.style.display=b?'none':'flex';
nxBtn.style.display=st==='result'?'block':'none';
if(st==='bonus'&&BN&&BN.ph==='wait')resTx.innerHTML='星の門ボーナス！ 上の盤で 遊ぼう';
if(!b&&st!=='result'&&st!=='bonus')resTx.innerHTML=st==='moon'?(ev?EVN[ev]+'！ 月の倍率が きまります…':'月の倍率が きまります…'):'玉の行き先を 見守ろう';
goBtn.disabled=!b;bUndo.disabled=!undo.length;bClr.disabled=!s;
bRe.disabled=!lastBets||!!s;bDbl.disabled=!s;
for(var k=0;k<3;k++)chipEls[k].className='rl-chip'+(k===chipI?' on':'');
for(var t in tabs)tabs[t].className='rl-tab'+(t===tab?' on':'');
zBtn.className='rl-tab'+(zoom?' on':'');zBtn.style.display=tab==='table'?'':'none';
if(tab==='race'){zBtn.style.display='';zBtn.innerHTML='となり '+nb+'つ';zBtn.className='rl-tab';}else zBtn.innerHTML='大きく';
stsEl.style.display=tab==='stats'?'block':'none';cv.style.display=tab==='stats'?'none':'block';
if(relayout)relayout();
}
function dot(n){return '<span class="rl-d" style="background:'+CFILL[colOf(n)]+'">'+n+'</span>';}
function renderHist(){var h='';for(var k=0;k<Math.min(10,hist.length);k++)h+=dot(hist[k]);hsEl.innerHTML=h;}
function seizaSVG(){
var z=SZ[card.i],s='<svg viewBox="-1 -1 12 12" style="width:100%;max-width:170px;display:block;margin:2px auto">',k,p;
for(k=0;k<z.l.length;k++){var a=z.p[z.l[k][0]],b=z.p[z.l[k][1]],on=card.lit[z.l[k][0]]&&card.lit[z.l[k][1]];s+='<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+(on?'#f6dd96':'#3a4a80')+'" stroke-width="'+(on?0.12:0.07)+'"/>';}
for(k=0;k<z.p.length;k++){p=z.p[k];var lt=card.lit[k];if(lt)s+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="0.95" fill="#ffd36a" opacity=".25"/>';s+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="0.62" fill="'+(lt?'#ffe9a6':'#18224d')+'" stroke="'+(lt?'#fff':'#6f7fb8')+'" stroke-width=".08"/><text x="'+p[0]+'" y="'+(p[1]+0.25)+'" font-size=".66" text-anchor="middle" font-weight="700" fill="'+(lt?'#3b2a10':'#cfd8ff')+'">'+card.nums[k]+'</text>';}
return s+'</svg>';
}
function renderStats(){
var h=hist,s='',k,o=daily();
s+='<h4>きょうのお題</h4>';
for(k=0;k<3;k++){var q=ODAI[o.ids[k]];s+='<div class="rl-od'+(o.ok[k]?' ok':'')+'"><span>'+(o.ok[k]?'✓ ':'')+q[1]+'</span><i><u style="width:'+Math.round(o.p[k]*100/q[2])+'%"></u></i><em>'+o.p[k]+'/'+q[2]+' ・ '+q[3]+'まい</em></div>';}
s+='<div class="rl-note" style="margin-top:2px">3つ ぜんぶで +15まい。お題は 毎日かわります。'+(o.all?' きょうは ぜんぶ たっせい！':'')+'</div>';
var lc=0;for(k=0;k<card.nums.length;k++)lc+=card.lit[k]?1:0;
s+='<h4>星座カード '+SZ[card.i].name+' '+lc+'/'+card.nums.length+(card.lap?'('+(card.lap+1)+'しゅう目)':'')+'</h4>'+seizaSVG();
s+='<div class="rl-note" style="margin-top:0">メダルを置いて回し、玉が止まった数字の星が光ります。ぜんぶ光ると 星座ボーナス(この星座のあいだに置いた平均の 0.6倍、1〜60まい)。</div>';
var got={};for(k=0;k<book.length;k++)got[book[k][0]]=(got[book[k][0]]||0)+1;
s+='<h4>星座帳(そろえた星座)</h4><div class="rl-sz">';for(k=0;k<SZ.length;k++)s+='<span class="'+(got[k]?'y':'n')+'">'+SZ[k].name+(got[k]>1?' ×'+got[k]:'')+'</span>';s+='</div>';
s+='<h4>連続の記録</h4><div style="font-size:12px">来た日の連続 <b style="color:#f6dd96">'+(sk.days||0)+'日</b>(最高 '+(sk.best||0)+'日) ・ もどりの連続 最高 <b style="color:#f6dd96">'+(sk.wb||0)+'回</b> ・ 回した回数 '+fmt(sk.n||0)+'回</div>';
if(!h.length){stsEl.innerHTML=s+'<h4>記録</h4><p>まだ記録がありません。回すと、ここに出た数字がたまっていきます。</p>';return;}
s+='<h4>最近の20回(左が新しい)</h4><div class="rl-dots">';for(k=0;k<Math.min(20,h.length);k++)s+=dot(h[k]);s+='</div>';
var L=h.slice(0,100),cnt=[],c3=[0,0,0],ev=0,lo=0,nz=0;
for(k=0;k<37;k++)cnt[k]=0;
for(k=0;k<L.length;k++){var n=L[k];cnt[n]++;c3[colOf(n)]++;if(n){nz++;if(n%2===0)ev++;if(n<=18)lo++;}}
var ord=[];for(k=0;k<37;k++)ord.push(k);
var hot=ord.slice().sort(function(a,b){return cnt[b]-cnt[a]||a-b;}).slice(0,5).filter(function(n){return cnt[n]>0;});
var cold=ord.slice().sort(function(a,b){return cnt[a]-cnt[b]||a-b;}).slice(0,5);
function pc(x,t){return t?Math.round(x*100/t):0;}
s+='<h4>よく出た数字(最近'+L.length+'回)</h4><div class="rl-dots">';for(k=0;k<hot.length;k++)s+=dot(hot[k])+'<small style="margin:0 6px 0 2px">'+cnt[hot[k]]+'回</small>';s+='</div>';
s+='<h4>あまり出ていない数字</h4><div class="rl-dots">';for(k=0;k<5;k++)s+=dot(cold[k])+'<small style="margin:0 6px 0 2px">'+cnt[cold[k]]+'回</small>';s+='</div>';
function bar(a,b,la,lb,ca,cb,z){
var t=L.length,pa=pc(a,t),pb=pc(b,t),pz=100-pa-pb;
return '<div class="rl-bar"><span style="width:'+pa+'%;background:'+ca+'">'+la+' '+pa+'%</span>'+(z?'<span style="width:'+pz+'%;background:#1c7457">'+(pz>=6?'0':'')+'</span>':'<span style="width:'+pz+'%;background:#1c7457"></span>')+'<span style="width:'+pb+'%;background:'+cb+'">'+lb+' '+pb+'%</span></div>';
}
s+='<h4>わりあい</h4>'+bar(c3[1],c3[2],'赤','黒','#a61f3c','#2b3358',1)+bar(ev,nz-ev,'偶数','奇数','#3b4f8f','#6b4f2a',1)+bar(lo,nz-lo,'前半','後半','#2c5a6e','#5b3a6e',1);
s+='<div class="rl-note">これまでの記録です。つぎに何が出るかとは関係ありません(毎回べつべつに決まります)。星座の数字も、出やすさは ほかの数字と同じです。</div>';
stsEl.innerHTML=s;
}
hp.innerHTML='<button class="x">✕</button><h3>月のルーレットの遊び方</h3>'+
'<p>① 下の <b>チップ</b>(1・5・25まい)をえらぶ<br>② 盤の数字や線の上をタップして <b>メダルを置く</b><br>③ <b>「回す」</b>をおす<br>④ 玉が止まった数字にメダルがあれば、メダルがもどってきます</p>'+
'<p>数字と数字の <b>あいだの線</b> に置くと2つに、<b>角</b> に置くと4つに、<b>左はし</b> に置くと横1列(3つ)に、まとめて置けます。「大きく」で盤を大きくできます。</p>'+
'<h4>🌙 月の倍率</h4><p>回すたびに、月の光が 1〜3こ の数字に落ちて、×40〜×300 がつきます。その数字に <b>1点</b> で置いていて止まると、30倍のかわりに その倍率でもらえます。どこに落ちるかは、メダルを置いたあとに決まります。</p>'+
'<h4>★ 星の門(ボーナスゲーム)</h4><p>盤のいちばん上の「星の門」に置けます(1回 '+CAP_G+'まいまで)。回すたびに 3つの数字に星がつき、玉がそこに止まると <b>流れ星の盤</b> か <b>宝の扉</b> のボーナスへ。星の門に置いた枚数 × ×3〜×200 がもどります。流れ星の盤は、区切りの広さが そのまま出やすさです。</p>'+
'<h4>ときどき起きる特別な回(100回に だいたい17回)</h4><table><tr><td>満月の夜(3回)</td><td>月の光5つ・倍率2倍</td></tr><tr><td>ふたご月(5回)</td><td>玉2つ(2つめは1点だけ)</td></tr><tr><td>流星群(5回)</td><td>星の門が7つ</td></tr><tr><td>つづく月(4回)</td><td>前の回の数字が もう一度 ×40</td></tr></table>'+
'<h4>星座カード・お題・連続</h4><p>玉が止まった数字で 星座の星が光り、ぜんぶ光ると 星座ボーナス。「星と記録」に、毎日の小さなお題(3つ)と 連続の記録があります。くじで買うものは ありません。遊んだ結果が たまっていくだけです。</p>'+
'<h4>上限</h4><p>1点は 1か所 '+CAP_S+'まいまで、星の門は '+CAP_G+'まいまで、1回に置けるのは 2000まいまで。1回で もどるのは 最大 '+fmt(CAP_WIN)+'まい(島の大JPは べつ)。</p>'+
'<h4>もらえるメダル(1まい置いたとき)</h4><table>'+
'<tr><td>1点(数字1つ)</td><td>30倍(月の光なら ×40〜×300)</td></tr><tr><td>2点(線の上)</td><td>17倍</td></tr><tr><td>3点(横1列・0と2つ)</td><td>11倍</td></tr>'+
'<tr><td>4点(角)</td><td>8倍</td></tr><tr><td>6点(横2列)</td><td>5倍</td></tr><tr><td>12こ(1〜12 など)・たて列</td><td>2倍</td></tr>'+
'<tr><td>赤・黒/偶数・奇数/前半・後半</td><td>1倍</td></tr></table>'+
'<p style="font-size:12px;color:#cbbd98">「30倍」は、置いた1まいが もどって、さらに30まい ふえる(合わせて31まい)ということ。0 に止まると、赤黒などの外がわは もどりません。</p>'+
'<h4>レース(レーストラック)</h4><p>盤と同じ ならび順の わっか。数字をタップすると、その数字と <b>となり</b>(1つ か 2つ)に1点で置けます。内がわの「0のまわり」「0の反対側」「残り」「0のすぐ近く」は、ルーレットの まとまりに いっぺんに置けます。</p>'+
'<h4>島の大JP</h4><p>0 に止まると、島の大JP の抽選があります(だいたい50回に1回)。当たると、ためてある大JP が ぜんぶ もらえます。</p>'+
'<div class="w">メダルは本物のお金と関係ありません。お金や品物に かえることは できません。毎回の結果は、前の結果とは関係なく、くじで決まります。</div>';

// ---- 盤(かける場所)の形 ----
var TB=null,RC=null,cvW=0,cvH=0,dpr=1;
function layTable(aw,ah){
var pad=6,tw=6.65,th=15.1,wu=(aw-pad*2)/tw,hu=(ah-pad*2)/th;
if(zoom)hu=Math.max(hu*1.7,46);
hu=Math.max(Math.min(hu,wu*1.3),Math.min(26,wu));
var T={},x0=pad+(aw-pad*2-wu*tw)/2,y0=pad+(zoom?0:Math.max(0,(ah-pad*2-hu*th)/2));
T.ex=x0;T.ew=wu;T.dx=x0+wu;T.dw=wu*0.85;T.gx=T.dx+T.dw;T.cw=wu*1.6;
T.sy=y0;T.zy=y0+hu;T.gy=T.zy+hu*1.15;T.ch=hu;T.cy=T.gy+hu*12;T.chh=hu*0.95;T.h=T.cy+T.chh+pad;
return T;
}
function layRace(aw,ah){
var m=8,rc=17,k,R={};
for(k=0;k<3;k++){
var a=aw/2-m-rc,L=Math.max(0,ah-2*m-2*rc-2*a);
if(L<a*0.6){a=Math.max(30,(ah-2*m-2*rc)/2.6);L=Math.max(0,ah-2*m-2*rc-2*a);}
var P2=2*L+TAU*a;rc=clamp(P2/37/2.08,9,21);
}
R.a=a;R.L=L;R.rc=rc;R.cx=aw/2;R.cy=ah/2;R.pts=[];
var Ptot=2*L+TAU*a;
for(k=0;k<37;k++){
var s=(k/37)*Ptot,x,y,q1=PI*a/2;
if(s<q1){var t=s/a-PI/2;x=R.cx+Math.cos(t)*a;y=R.cy-L/2+Math.sin(t)*a;}
else if(s<q1+L){x=R.cx+a;y=R.cy-L/2+(s-q1);}
else if(s<q1+L+PI*a){var t2=(s-q1-L)/a;x=R.cx+Math.cos(t2)*a;y=R.cy+L/2+Math.sin(t2)*a;}
else if(s<q1*3+2*L){x=R.cx-a;y=R.cy+L/2-(s-q1*3-L);}
else{var t3=(s-3*q1-2*L)/a+PI;x=R.cx+Math.cos(t3)*a;y=R.cy-L/2+Math.sin(t3)*a;}
R.pts.push({x:x,y:y});
}
var P_=R.pts;
R.ia=a-rc-5;R.top=R.cy-L/2-R.ia;R.bot=R.cy+L/2+R.ia;
var mh=Math.min(44,(R.bot-R.top)/5);
R.b1=Math.max((P_[2].y+P_[3].y)/2,R.top+mh);R.b2=Math.max((P_[7].y+P_[8].y)/2,R.b1+mh);R.b3=Math.max((P_[10].y+P_[11].y)/2,R.b2+mh);
return R;
}
function cellC(n){var T=TB;if(n===0)return{x:T.gx+T.cw*1.5,y:(T.zy+T.gy)/2};var r=Math.floor((n-1)/3),c=(n-1)%3;return{x:T.gx+(c+0.5)*T.cw,y:T.gy+(r+0.5)*T.ch};}
function spotXY(id){
var T=TB,b=BETS[id],k=b.kind,ns=b.nums;
if(k==='g')return{x:T.gx+T.cw*2.55,y:(T.sy+T.zy)/2};
if(k==='dz'){var d=+id.charAt(2);return{x:T.dx+T.dw/2,y:T.gy+(d*4+2)*T.ch};}
if(k==='cl'){var c=+id.charAt(2);return{x:T.gx+(c+0.5)*T.cw,y:T.cy+T.chh/2};}
var EV=['lo','evn','red','blk','odd','hi'],e=EV.indexOf(id);
if(e>=0)return{x:T.ex+T.ew/2,y:T.gy+(e*2+1)*T.ch};
if(k==='st')return{x:T.gx,y:T.gy+(Math.floor((ns[0]-1)/3)+0.5)*T.ch};
if(k==='six')return{x:T.gx,y:T.gy+(Math.floor((ns[0]-1)/3)+1)*T.ch};
if(k==='ff')return{x:T.gx,y:T.gy};
if(ns[0]===0&&ns.length>1){
if(ns.length===3)return{x:T.gx+(ns[1]===1?1:2)*T.cw,y:T.gy};
return{x:cellC(ns[1]).x,y:T.gy};
}
var sx=0,sy=0;for(var j=0;j<ns.length;j++){var p=cellC(ns[j]);sx+=p.x;sy+=p.y;}
return{x:sx/ns.length,y:sy/ns.length};
}
function hitTable(x,y){
var T=TB,cw=T.cw,ch=T.ch,gx=T.gx,gy=T.gy;
var eH=Math.min(Math.max(cw*0.2,10),cw*0.3),eV=Math.min(Math.max(ch*0.24,8),ch*0.32);
if(y>=T.sy&&y<T.zy-2&&x>=T.ex&&x<=gx+3*cw)return 'gate';
if(x>=gx-eH*0.7&&x<=gx+3*cw+eH*0.5&&y>=gy-eV&&y<=gy+12*ch){
var c=clamp(Math.floor((x-gx)/cw),0,2),r=clamp(Math.floor((y-gy)/ch),0,11);
var u=x-gx-c*cw,v=y-gy-r*ch;
var vk=u<eH?c:(u>cw-eH?c+1:-1),hk=v<eV?r:(v>ch-eV?r+1:-1),ns;
if(hk===12)hk=-1;
if(vk>=0&&hk>=0){
if(hk===0)ns=vk===0?[0,1,2,3]:vk===3?[0,3]:vk===1?[0,1,2]:[0,2,3];
else if(vk===0||vk===3){var b0=3*(hk-1);ns=[b0+1,b0+2,b0+3,b0+4,b0+5,b0+6];}
else{var tl=3*(hk-1)+vk;ns=[tl,tl+1,tl+3,tl+4];}
}else if(vk>=0)ns=vk===0||vk===3?[3*r+1,3*r+2,3*r+3]:[3*r+vk,3*r+vk+1];
else if(hk>=0)ns=hk===0?[0,c+1]:[3*(hk-1)+c+1,3*hk+c+1];
else ns=[3*r+c+1];
return nid(ns);
}
if(x>=gx&&x<=gx+3*cw&&y>=T.zy&&y<gy)return 'n0';
if(y>=gy&&y<T.cy){
if(x>=T.dx&&x<T.gx)return 'dz'+Math.floor((y-gy)/(ch*4));
if(x>=T.ex&&x<T.dx)return['lo','evn','red','blk','odd','hi'][Math.floor((y-gy)/(ch*2))];
}
if(y>=T.cy&&y<=T.cy+T.chh&&x>=gx&&x<=gx+3*cw)return 'cl'+clamp(Math.floor((x-gx)/cw),0,2);
return null;
}
function hitRace(x,y){
var R=RC,best=-1,bd=1e9,k;
for(k=0;k<37;k++){var dx=R.pts[k].x-x,dy=R.pts[k].y-y,d=dx*dx+dy*dy;if(d<bd){bd=d;best=k;}}
if(bd<R.rc*R.rc*1.6)return{n:ORDER[best]};
if(Math.abs(x-R.cx)<R.ia&&y>R.top&&y<R.bot)return{c:y<R.b1?'zero':y<R.b2?'voi':y<R.b3?'orp':'tie'};
return null;
}

// ---- 盤を描く ----
function rrect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);g.lineTo(x+w,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);g.lineTo(x+r,y+h);g.quadraticCurveTo(x,y+h,x,y+h-r);g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath();}
function chip(g,x,y,r,amt,glow){
var c=amt>=25?2:amt>=5?1:0;
if(glow){g.shadowColor='rgba(255,220,120,.95)';g.shadowBlur=16;}
g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.arc(x+1,y+2,r,0,TAU);g.fill();g.shadowBlur=0;
g.fillStyle=CHC[c];g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=Math.max(2,r*0.22);g.setLineDash([r*0.45,r*0.38]);
g.beginPath();g.arc(x,y,r*0.82,0,TAU);g.stroke();g.setLineDash([]);
g.strokeStyle=GOLD;g.lineWidth=1;g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();
g.fillStyle=c===0?'#3b2a10':'#fff';g.font='bold '+Math.round(r*(amt>=100?0.78:0.95))+'px '+GOTH;
g.textAlign='center';g.textBaseline='middle';g.fillText(amt>=1000?Math.floor(amt/1000)+'k':String(amt),x,y+1);
}
function moonMark(g,x,y,s){
g.save();g.fillStyle='#eef4ff';g.shadowColor='#9fc2ff';g.shadowBlur=10;
g.beginPath();g.arc(x,y,s,0,TAU);g.fill();g.globalCompositeOperation='destination-out';g.shadowBlur=0;
g.beginPath();g.arc(x+s*0.55,y-s*0.3,s*0.9,0,TAU);g.fill();g.restore();
}
function drawTable(g){
var T=TB,k,n,c,r,x,y,w,h,fl=flash&&flash.t>0?flash.h:null,W=winInfo;
var wn=W?W.n:-1,wn2=W?W.n2:-1,pulse=W?0.55+0.45*Math.sin(now*6):0;
g.lineJoin='round';
function cell(x,y,w,h,fill,hl,n){
g.fillStyle=fill;g.fillRect(x,y,w,h);
if(n!=null&&moonMap[n]!=null){g.fillStyle='rgba(190,215,255,.28)';g.fillRect(x,y,w,h);}
if(hl){g.fillStyle='rgba(255,230,150,'+hl+')';g.fillRect(x,y,w,h);}
g.strokeStyle='rgba(227,194,122,.85)';g.lineWidth=1.2;g.strokeRect(x+0.5,y+0.5,w-1,h-1);
}
function label(t,x,y,sz,col,f){g.fillStyle=col||'#f6ecd2';g.font=(f||'bold ')+Math.round(sz)+'px '+(f===''?GOTH:MIN);g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y);}
var fs=Math.min(T.ch*0.56,T.cw*0.34,24);
// 星の門
x=T.ex;y=T.sy;w=T.gx+T.cw*3-T.ex;h=T.zy-T.sy-3;
var gg=g.createLinearGradient(x,0,x+w,0);gg.addColorStop(0,'#2a1850');gg.addColorStop(0.5,'#3d2a6a');gg.addColorStop(1,'#2a1850');
var gOn=st!=='bet'&&W&&(gateMap[wn]||gateMap[wn2]);
cell(x,y,w,h,gg,gOn?pulse*0.5:(fl&&fl.g?0.35:0));
for(k=0;k<7;k++){g.fillStyle='rgba(255,240,200,'+(0.25+0.2*Math.sin(now*2+k*1.7))+')';star5(g,x+w*(0.06+k*0.145),y+h*(k%2?0.3:0.72),2.6,1.1);g.fill();}
g.fillStyle='#ffe08a';star5(g,x+h*0.55,y+h/2,h*0.3,h*0.13);g.fill();
label('星の門',x+h*1.2+T.ew*0.5,y+h/2+1,Math.min(h*0.55,18),'#f6e7bf');
label('ボーナスゲーム ×3〜×200',x+w*0.6,y+h/2+1,Math.min(h*0.42,13),'#e3d3a8','');
// 0
x=T.gx;y=T.zy;w=T.cw*3;h=T.gy-T.zy;
cell(x,y,w,h,CFILL[0],fl&&fl[0]?0.4:(wn===0||wn2===0?pulse*0.6:0),0);
label('0',x+w/2,y+h/2+1,fs*1.1);
for(n=1;n<=36;n++){
r=Math.floor((n-1)/3);c=(n-1)%3;x=T.gx+c*T.cw;y=T.gy+r*T.ch;
cell(x,y,T.cw,T.ch,CFILL[colOf(n)],fl&&fl[n]?0.4:(wn===n||wn2===n?pulse*0.6:0),n);
label(String(n),x+T.cw/2,y+T.ch/2+1,fs);
}
var mk2=moonMap;
for(n in gateMap){var gp=cellC(+n),gs2=Math.min(T.ch,T.cw)*0.15;g.fillStyle='#ffe08a';star5(g,gp.x-T.cw*0.32,gp.y+T.ch*0.22,gs2,gs2*0.45);g.fill();}
for(n in mk2){
var p=cellC(+n),ms=Math.min(T.ch,T.cw)*0.16;
var mx=+n===0?T.gx+T.cw*2.2:p.x+T.cw*0.3,my=+n===0?p.y:p.y-T.ch*0.22;
moonMark(g,mx-ms*1.2,my,ms);
label('×'+mk2[n],mx+ms*0.9,my+1,Math.max(9,T.ch*0.3),'#dfeaff','bold ');
}
var DZ=['1〜12','13〜24','25〜36'];
for(k=0;k<3;k++){
x=T.dx;y=T.gy+k*4*T.ch;var wd=W&&BETS['dz'+k].has[wn];
cell(x,y,T.dw,T.ch*4,'#101a44',wd?pulse*0.35:(fl&&fl.dz===k?0.3:0));
g.save();g.translate(x+T.dw/2,y+T.ch*2);g.rotate(-PI/2);label(DZ[k],0,0,Math.min(T.dw*0.42,16,T.ch*0.9),null,'bold ');g.restore();
}
var EV=[['前半','1〜18'],['偶数','ぐうすう'],['赤',''],['黒',''],['奇数','きすう'],['後半','19〜36']],EI=['lo','evn','red','blk','odd','hi'];
for(k=0;k<6;k++){
x=T.ex;y=T.gy+k*2*T.ch;h=T.ch*2;var we=W&&BETS[EI[k]].has[wn];
cell(x,y,T.ew,h,'#101a44',we?pulse*0.35:0);
var cx=x+T.ew/2,cy=y+h/2,sz=Math.min(T.ew*0.3,15,h*0.3),two=h>=46;
if(k===2||k===3){
var dw=T.ew*0.32,dh=Math.min(h*0.32,dw*1.4);
g.fillStyle=k===2?'#c02646':'#0d1020';g.strokeStyle=GOLD;g.lineWidth=1;
g.beginPath();g.moveTo(cx,cy-dh);g.lineTo(cx+dw,cy);g.lineTo(cx,cy+dh);g.lineTo(cx-dw,cy);g.closePath();g.fill();g.stroke();
label(EV[k][0],cx,cy+1,sz*0.95);
}else if(two){label(EV[k][0],cx,cy-sz*0.45,sz);label(EV[k][1],cx,cy+sz*0.75,Math.max(8,sz*0.62),'#cbbd98','');}else label(EV[k][0],cx,cy+1,sz*1.1);
}
for(k=0;k<3;k++){
x=T.gx+k*T.cw;y=T.cy;var wc=W&&BETS['cl'+k].has[wn];
cell(x,y,T.cw,T.chh,'#101a44',wc?pulse*0.35:0);
label('たて列 2倍',x+T.cw/2,y+T.chh/2,Math.min(T.chh*0.38,13),'#e8dcb8','');
}
g.strokeStyle=GOLD;g.lineWidth=2;g.strokeRect(T.ex+0.5,T.gy+0.5,T.gx+3*T.cw-T.ex-1,T.cy-T.gy-1);
// チップ
var cr=clamp(Math.min(T.cw,T.ch)*0.34,9,17);
for(var id in bets){
if(!bets[id])continue;
var sp=spotXY(id),won=W&&W.wins[id],lost=W&&!won;
g.globalAlpha=lost?Math.max(0.15,1-W.t*0.8):1;
chip(g,sp.x,sp.y,cr,bets[id],won);
g.globalAlpha=1;
if(won&&W.t>0.9){var up=Math.min(1,(W.t-0.9)*1.5);label('+'+fmt(W.wins[id]),sp.x,sp.y-cr-6-up*10,Math.max(12,cr*0.95),'rgba(255,233,160,'+up+')','bold ');}
}
for(k=0;k<parts.length;k++){
var q=parts[k];g.fillStyle='rgba(255,224,140,'+Math.max(0,q.l)+')';g.shadowColor='#ffd36a';g.shadowBlur=8;
g.beginPath();g.arc(q.x,q.y,q.s,0,TAU);g.fill();g.shadowBlur=0;
}
}
function drawRace(g){
var R=RC,k,p;
g.fillStyle='rgba(16,26,68,.9)';g.strokeStyle=GOLD;g.lineWidth=1.5;
rrect(g,R.cx-R.a-R.rc-3,R.cy-R.L/2-R.a-R.rc-3,(R.a+R.rc+3)*2,R.L+(R.a+R.rc+3)*2,R.a+R.rc+3);g.fill();g.stroke();
var BAND=[[R.top,R.b1,'zero'],[R.b1,R.b2,'voi'],[R.b2,R.b3,'orp'],[R.b3,R.bot,'tie']];
g.save();rrect(g,R.cx-R.ia,R.top,R.ia*2,R.bot-R.top,R.ia);g.clip();
for(k=0;k<4;k++){
var b=BAND[k];g.fillStyle=k%2?'#13225a':'#0c1640';g.fillRect(R.cx-R.ia,b[0],R.ia*2,b[1]-b[0]);
if(k){g.strokeStyle='rgba(227,194,122,.7)';g.lineWidth=1;g.beginPath();g.moveTo(R.cx-R.ia,b[0]);g.lineTo(R.cx+R.ia,b[0]);g.stroke();}
g.fillStyle='#f2e3b8';g.font='bold '+Math.round(clamp(R.ia*0.2,11,16))+'px '+MIN;g.textAlign='center';g.textBaseline='middle';
var cyb=(b[0]+b[1])/2;g.fillText(COMBO[b[2]].name,R.cx,cyb-7);
g.fillStyle='#b9ad8c';g.font=Math.round(clamp(R.ia*0.14,9,12))+'px '+GOTH;g.fillText(COMBO[b[2]].list.length+'か所に置く',R.cx,cyb+10);
}
g.restore();g.strokeStyle=GOLD;rrect(g,R.cx-R.ia,R.top,R.ia*2,R.bot-R.top,R.ia);g.stroke();
var wn=winInfo?winInfo.n:-1,pulse=0.55+0.45*Math.sin(now*6);
for(k=0;k<37;k++){
var n=ORDER[k];p=R.pts[k];
g.fillStyle=CFILL[colOf(n)];g.beginPath();g.arc(p.x,p.y,R.rc-1,0,TAU);g.fill();
if(n===wn||(winInfo&&n===winInfo.n2)){g.fillStyle='rgba(255,230,150,'+pulse*0.7+')';g.fill();}
if(flash&&flash.t>0&&flash.h[n]){g.fillStyle='rgba(255,230,150,.5)';g.fill();}
g.strokeStyle=moonMap[n]!=null?'#dfeaff':gateMap[n]?'#ffd36a':GOLD;g.lineWidth=moonMap[n]!=null||gateMap[n]?3:1;g.stroke();
g.fillStyle='#fff';g.font='bold '+Math.round(R.rc*0.92)+'px '+MIN;g.textAlign='center';g.textBaseline='middle';g.fillText(String(n),p.x,p.y+1);
if(bets['n'+n]){g.fillStyle='#f6dd96';g.beginPath();g.arc(p.x+R.rc*0.7,p.y-R.rc*0.7,4,0,TAU);g.fill();}
}
}
function drawCv(){
var g=g2;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,cvW,cvH);
var bgG=g.createRadialGradient(cvW/2,cvH/3,10,cvW/2,cvH/2,Math.max(cvW,cvH)*0.8);
bgG.addColorStop(0,'#16245a');bgG.addColorStop(1,'#080d26');g.fillStyle=bgG;g.fillRect(0,0,cvW,cvH);
if(tab==='table'&&TB)drawTable(g);else if(tab==='race'&&RC)drawRace(g);
tDirty=false;
}
function spawnParts(){
if(!winInfo||!TB)return;
for(var id in winInfo.wins){var sp=spotXY(id);for(var k=0;k<14;k++)parts.push({x:sp.x+(rnd()-0.5)*16,y:sp.y,vy:-40-rnd()*90,vx:(rnd()-0.5)*20,s:1.5+rnd()*2.5,l:1+rnd()*0.6,d:k*0.06});}
}

// ---- 大きさ合わせ ----
var land=false,stH=-1,stHT=0,relayout=null;
function sizes(){
var W=rootEl.clientWidth||390,H=rootEl.clientHeight||700;
land=W>H*1.05;
var wc='rl'+(land?' rl-land':'');if(wrap.className!==wc)wrap.className=wc;
if(land)stHT=H;else stHT=st==='bet'?clamp(Math.round(H*0.24),110,240):Math.round(H*0.6);
return{W:W,H:H};
}
function applyLayout(force){
var s=sizes(),W=s.W,H=s.H,sw,sh;
if(stH<0||force===2)stH=stHT;
if(land){sw=Math.round(W*0.56);sh=H;stage.style.cssText='left:0;top:0;width:'+sw+'px;height:'+sh+'px';pn.style.cssText='left:'+sw+'px;top:0;width:'+(W-sw)+'px;height:'+H+'px';}
else{sw=W;sh=Math.round(stH);stage.style.cssText='left:0;top:0;width:'+W+'px;height:'+sh+'px';pn.style.cssText='left:0;top:'+sh+'px;width:'+W+'px;height:'+(H-sh)+'px';}
if(renderer&&(renderer.__w!==sw||renderer.__h!==sh)){renderer.setSize(sw,sh);renderer.__w=sw;renderer.__h=sh;cam.aspect=sw/sh;cam.updateProjectionMatrix();}
hsEl.style.display=sh<120?'none':'flex';
sizeCv();
}
function sizeCv(){
var aw=ar.clientWidth,ah=ar.clientHeight;
if(!aw||!ah)return;
dpr=Math.min(window.devicePixelRatio||1,2);
var h=ah;
if(tab==='table'){TB=layTable(aw,ah);h=Math.max(ah,Math.ceil(TB.h));}
else if(tab==='race')RC=layRace(aw,ah);
ar.className='rl-ar'+(h>ah+1?' zm':'');
if(cvW!==aw||cvH!==h||cv.__d!==dpr){cvW=aw;cvH=h;cv.__d=dpr;cv.width=Math.round(aw*dpr);cv.height=Math.round(h*dpr);cv.style.width=aw+'px';cv.style.height=h+'px';}
tDirty=true;
}
relayout=function(){applyLayout();};
function camFit(){
var asp=cam.aspect,vf=cam.fov*PI/360,el2=st==='bet'&&!land?1.02:0.92;
var dW=3.75/(Math.tan(vf)*asp),dH=(3.2*Math.sin(el2)+1.0*Math.cos(el2))/Math.tan(vf);
return{d:Math.max(dW,dH)*1.02,el:el2};
}

// ---- 入力 ----
function onCv(e){
if(st!=='bet')return;
var rc=cv.getBoundingClientRect(),x=e.clientX-rc.left,y=e.clientY-rc.top;
if(tab==='table'&&TB){var id=hitTable(x,y);if(id&&BETS[id])placeId(id);}
else if(tab==='race'&&RC){var h=hitRace(x,y);if(h){if(h.c)combo(h.c);else neigh(h.n);}}
}
function onUndo(){if(st!=='bet'||!undo.length)return;var l=undo.pop();for(var k=0;k<l.length;k++){bets[l[k][0]]-=l[k][1];if(bets[l[k][0]]<=0)delete bets[l[k][0]];}sfx('click');tipEl.innerHTML='1つ もどしました';tDirty=true;updUI();}
function onClr(){if(st!=='bet')return;bets={};undo=[];sfx('click');tipEl.innerHTML='メダルを全部 下げました';tDirty=true;updUI();}
function onRe(){if(!lastBets)return;var l=[],s=0;for(var id in lastBets)if(BETS[id]){l.push([id,lastBets[id]]);s+=lastBets[id];}apply(l,'前回と同じように '+s+'まい 置きました');}
function onDbl(){var l=[],s=0;for(var id in bets){l.push([id,bets[id]]);s+=bets[id];}apply(l,'倍にしました(合わせて '+(s*2)+'まい)');}
function onTab(e){var t=e.currentTarget.getAttribute('data-t');if(!t)return;tab=t;sfx('click');if(t==='stats')renderStats();updUI();}
function onZ(){sfx('click');if(tab==='race'){nb=nb===1?2:1;save();tipEl.innerHTML='数字をタップすると、その数字と となり'+nb+'つずつに置きます';}else zoom=!zoom;updUI();}
function onChip(e){for(var k=0;k<3;k++)if(chipEls[k]===e.currentTarget)chipI=k;sfx('click');save();updUI();}
function onHelp(){hp.style.display=hp.style.display==='block'?'none':'block';sfx('click');}
var LS=[[cv,'click',onCv],[goBtn,'click',spin],[bUndo,'click',onUndo],[bClr,'click',onClr],[bRe,'click',onRe],[bDbl,'click',onDbl],
[zBtn,'click',onZ],[qBtn,'click',onHelp],[hp.firstChild,'click',onHelp],[nxBtn,'click',function(){sfx('click');nextRound();}],
[stage,'click',function(e){if(e.target===qBtn)return;if(st==='result'&&winInfo&&winInfo.t>1.5)nextRound();}],
[bnGo,'click',function(e){e.stopPropagation();bonusGo(1);}],[bnCv,'click',function(e){e.stopPropagation();onBn(e);}]];
for(var t in tabs)LS.push([tabs[t],'click',onTab]);
for(i=0;i<3;i++)LS.push([chipEls[i],'click',onChip]);
for(i=0;i<LS.length;i++)LS[i][0].addEventListener(LS[i][1],LS[i][2]);

// ---- 毎フレーム ----
var jpT=0,cvT=0;
function tick(dt){
if(dead)return;
dt=Math.min(dt||0.016,0.05)*speed;now+=dt;
if(jobs.length){var due=[];for(var k=jobs.length-1;k>=0;k--)if(jobs[k].t<=now){due.push(jobs[k]);jobs.splice(k,1);}for(k=due.length-1;k>=0;k--)due[k].f();}
if(autoT>0&&now>=autoT)nextRound();
if(tstT>0){tstT-=dt;if(tstT<=0)tstEl.style.display='none';}
if((jpT-=dt)<=0){jpT=0.5;jpEl.innerHTML='島の大JP<b>'+fmt(ctx.jp.get())+'</b>';}
// 上の盤の高さを なめらかに
sizes();
if(Math.abs(stH-stHT)>0.5){stH+=(stHT-stH)*Math.min(1,dt*7);if(Math.abs(stH-stHT)<0.6)stH=stHT;applyLayout();}
// 盤と玉
var fo=bp;
if(st==='spin'&&P){
tt+=dt;rotA=P.R0+OMR*tt;
var tE=Math.max(P.tEnd,P2?P2.tEnd:0);
if(tt>=tE){rotA=P.R0+OMR*tE;landed();}
else{
ballAt(P,tt,bp);ball.position.set(bp.x,bp.y,bp.z);
if(P2){ballAt(P2,tt,bp2);ball2.position.set(bp2.x,bp2.y,bp2.z);}
var fp=P2&&P2.tEnd>P.tEnd?P2:P;fo=fp===P?bp:bp2;
if(bp.ph!==lastPh){lastPh=bp.ph;if(bp.ph===1)sfx('drop');}
if(fo.sg!==lastSeg){lastSeg=fo.sg;if(fo.sg>=0&&!fp.seg[fo.sg].last){sfx('ball');vib(6);}}
if(fo.ph>=2&&tt>fp.t3+0.25)zoomT=1;
}
}else rotA+=OMR*dt;
rotor.rotation.y=rotA;
if(st==='result'||st==='bonus'){
var a=rotA+IDX[result]*STEP;bp.a=a;
ball.position.set(Math.cos(a)*R_PK,surfY(R_PK)+RB,-Math.sin(a)*R_PK);
winGlow.material.opacity=0.5+0.4*Math.sin(now*6);
if(n2>=0){a=rotA+IDX[n2]*STEP;ball2.position.set(Math.cos(a)*R_PK,surfY(R_PK)+RB,-Math.sin(a)*R_PK);winGlow2.material.opacity=0.5+0.4*Math.sin(now*6+1);}
}
for(k=0;k<6;k++){
var b=beams[k];if(!b.g.visible)continue;b.t+=dt;
var f=Math.min(1,b.t/0.6),fl=0.75+0.25*Math.sin(now*5+k);
b.bm.scale.y=f;b.bm.position.y=4.2-2.1*f;b.bm.material.opacity=0.42*f*fl;
b.gl.material.opacity=0.9*f*fl;b.gl.scale.setScalar(1+0.25*Math.sin(now*4+k));
b.sp.material.opacity=Math.min(1,b.t*2);b.sp.position.y=0.95+0.06*Math.sin(now*2+k);
}
// 星の門・星くず・流れ星・当たりの光
for(k=0;k<7;k++){var gs=gateSp[k];if(!gs.visible)continue;gs.userData.t+=dt;var gu=clamp(gs.userData.t*3,0,1);gs.scale.setScalar((0.34+0.05*Math.sin(now*5+k))*gu*(1+0.6*(1-gu)));}
var dz=1-zoomF;dust[0].visible=dust[1].visible=dz>0.1;dust[0].material.opacity=(0.55+0.45*Math.sin(now*1.3))*dz;dust[1].material.opacity=(0.55-0.45*Math.sin(now*1.3+0.7))*dz;
dust[0].rotation.y+=dt*0.02;dust[1].rotation.y-=dt*0.015;
for(k=0;k<4;k++){
var mt=meteors[k],on=ev==='met'&&st!=='bet';
if(!on&&!mt.s.visible)continue;
mt.t+=dt;if(mt.t>1.6){if(!on){mt.s.visible=false;continue;}mt.t=-rnd()*1.2;mt.x=-5+rnd()*3;mt.y=1.0+rnd()*0.5;mt.z=-2.3+rnd()*1.1;}
var mu=mt.t/1.6;mt.s.visible=mt.t>0&&mt.x!=null;
if(mt.s.visible){mt.s.position.set(mt.x+mu*6,mt.y-mu*0.7,mt.z);mt.s.material.opacity=Math.sin(PI*mu);}
}
if(ev==='full'&&st!=='bet'){moonSp.visible=true;moonSp.userData.t=(moonSp.userData.t||0)+dt;var mu2=Math.min(1,moonSp.userData.t/1.5);moonSp.position.set(0,0.4+1.3*mu2*(2-mu2),-3.4);moonSp.material.opacity=mu2*(0.75+0.1*Math.sin(now*2))*(1-zoomF);moonSp.visible=moonSp.material.opacity>0.02;}
else if(moonSp.userData.t){moonSp.visible=false;moonSp.userData.t=0;}
if(fx.t>=0){
fx.t+=dt;var fp2=fx.p,fv=fx.v;
for(k=0;k<fx.n;k++){fv[k*3+1]-=4.2*dt;fp2[k*3]+=fv[k*3]*dt;fp2[k*3+1]+=fv[k*3+1]*dt;fp2[k*3+2]+=fv[k*3+2]*dt;}
fx.pts.geometry.attributes.position.needsUpdate=true;fx.pts.material.opacity=Math.max(0,1-fx.t/2.2);
fx.pc.material.opacity=Math.max(0,0.55*Math.sin(Math.min(PI,fx.t*2.2)));fx.pc.scale.set(1+fx.t*0.3,0.3+Math.min(1,fx.t*2),1+fx.t*0.3);
if(fx.t>2.3){fx.t=-1;fx.pts.visible=fx.pc.visible=false;}
}
// カメラ
zoomF+=(zoomT-zoomF)*Math.min(1,dt*1.6);
var fit=camFit(),tx=0,ty=0.1,tz=0.15,A=-PI/2;
if(zoomF>0.002&&(st==='spin'||st==='result')){
camA+=angD(camA,fo.a)*Math.min(1,dt*2.2);
var fb=fo===bp2?ball2:ball;
A=-PI/2+angD(-PI/2,camA)*zoomF;
tx=lerp(0,fb.position.x,zoomF);ty=lerp(0.1,fb.position.y,zoomF);tz=lerp(0.15,fb.position.z,zoomF);
}else camA=-PI/2;
var d=lerp(fit.d,Math.min(fit.d,7)*0.68,zoomF),e=lerp(fit.el,1.0,zoomF);
cam.position.set(tx+Math.cos(A)*Math.cos(e)*d,ty+Math.sin(e)*d,tz-Math.sin(A)*Math.cos(e)*d);
cam.lookAt(tx-Math.cos(A)*0.9*zoomF,ty+0.25*zoomF,tz+Math.sin(A)*0.9*zoomF);
// 数のカウントアップ
if(cu){
cu.t+=dt;var p=Math.min(1,cu.t/cu.d),v=Math.floor(cu.v*(1-Math.pow(1-p,3)));
if(v!==cu.c){cu.c=v;winEl.innerHTML='+'+fmt(v)+' まい<small>メダルがもどってきた！</small>';if(Math.floor(cu.t*14)!==cu.k){cu.k=Math.floor(cu.t*14);sfx('coin');}}
if(p>=1)cu=null;
}
// 下の盤
if(flash&&flash.t>0){flash.t-=dt;tDirty=true;}
if(winInfo){winInfo.t+=dt;tDirty=true;}
if(parts.length){
for(k=parts.length-1;k>=0;k--){var q=parts[k];if(q.d>0){q.d-=dt;continue;}q.y+=q.vy*dt;q.x+=q.vx*dt;q.l-=dt*0.8;if(q.l<=0)parts.splice(k,1);}
tDirty=true;
}
// 結果の間は 下の盤の光を 1秒30回(ボーナス中は10回)にして軽くする
if(tDirty&&tab!=='stats'&&(st==='bet'||now-cvT>(st==='bonus'?0.1:0.033))){cvT=now;drawCv();}
if(st==='bonus'&&BN)bonusTick(dt);else renderer.render(scene,cam);
}

function destroy(){
if(dead)return;
if(st==='moon'||st==='spin'){var pr=reckon();if(n2>=0)hist.unshift(n2);hist.unshift(result);save();if(pr.main>0)ctx.pay(pr.main,'ルーレット');owe=pr.bonus;}
if(owe>0)ctx.pay(owe,'星の門ボーナス');owe=0;
if(jpHit){jpHit=false;ctx.pay(ctx.jp.win(),'島の大JP');}
dead=true;jobs=[];
for(var k=0;k<LS.length;k++)LS[k][0].removeEventListener(LS[k][1],LS[k][2]);
if(scene)scene.traverse(function(o){
if(o.geometry)o.geometry.dispose();
if(o.material){var ms=o.material.length?o.material:[o.material];for(var j=0;j<ms.length;j++){if(ms[j].map)ms[j].map.dispose();ms[j].dispose();}}
});
if(scene&&scene.background&&scene.background.dispose)scene.background.dispose();
if(envT)envT.dispose();
if(renderer){renderer.dispose();try{renderer.forceContextLoss();}catch(e){}}
if(wrap.parentNode)wrap.parentNode.removeChild(wrap);
if(styleEl.parentNode)styleEl.parentNode.removeChild(styleEl);
scene=renderer=null;BN=null;
}

build3D();applyLayout(2);carryView();renderHist();renderStats();renderCs();
msgEl.innerHTML='メダルを置いて「回す」';
updUI();
if(!hist.length)later(0.6,function(){toast('チップをえらんで<br>盤をタップしてね');});

return{
tick:tick,resize:function(){applyLayout();},destroy:destroy,
// 試し用の入口
force:function(n){forced=clamp(n|0,0,36);},
forceMoons:function(list){forcedMoons=[];for(var k=0;k<list.length;k++)forcedMoons.push({n:list[k][0],m:list[k][1]});},
forceJP:function(){forceJP=true;},
place:function(id,amt){if(!BETS[id])return false;var a=amt||CHIPS[chipI];return apply([[id,a]],betName(id,a));},
combo:combo,neigh:neigh,spin:spin,next:nextRound,undo:onUndo,rebet:onRe,dbl:onDbl,
speed:function(k){speed=k||1;},
tab:function(t){tab=t;if(t==='stats')renderStats();updUI();},
zoom:function(z){zoom=!!z;updUI();},
help:function(o){hp.style.display=o?'block':'none';},
state:function(){return{st:st,result:result,n2:n2,ev:ev,moons:moons,gates:RD?RD.gates:[],bets:bets,sum:sumBets(),tt:tt,tEnd:P?Math.max(P.tEnd,P2?P2.tEnd:0):0,hist:hist.slice(0,20),carry:carry,card:card,od:od,sk:sk,owe:owe,bonus:BN?{k:BN.k,ph:BN.ph,m:BN.m,t:BN.t}:null,nb:bonusM.length};},
forceEv:function(e){forcedEv=e;},force2:function(n){forced2=n;},forceGates:function(l){forcedGates=l;},forceBonus:function(k,m){forcedBonus=[k,m];},
bonusGo:bonusGo,starTest:function(){for(var k=0;k<card.nums.length-1;k++)card.lit[k]=1;renderCs();return card.nums[card.nums.length-1];},
hit:function(x,y){return tab==='table'?hitTable(x,y):hitRace(x,y);},
spot:function(id){return spotXY(id);},
sim:sim,bets:BETS,info:function(){var r=renderer.info;return{calls:r.render.calls,tris:r.render.triangles,geo:r.memory.geometries,tex:r.memory.textures};}
};
};
F.title='月のルーレット';
F.sim=sim;
window.OBRA_casino_games=window.OBRA_casino_games||{};
window.OBRA_casino_games.roulette=F;
})();
