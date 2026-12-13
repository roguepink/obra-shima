/* オブラ・エテルナ メダルの大広間 ── アクションスロット「地底無双」(2026-12-05)
   ノブさん「パチンコのような アクション。ゾンビ無双のイメージで リーチアクションを ふんだんに。ドキドキ・ハラハラ。
            1台でも ずっと遊べる仕組み。細かく描いて 気持ちよく。重さのチェックは 欠かさず」
   舞台: 地下の鍾乳洞に あふれた ゾンビを、光の剣の勇者が なぎ倒す(血は出さない。ゾンビは コミカル)。
   型: 液晶の 3つの数字(1〜9)が そろうと 大当たり → 無双ラッシュ(倒した数 = メダル)→ 継続バトル → …
   当たり外れは 回した瞬間に くじで決まる。演出(予告・リーチ・ボタン)は それに合わせて 見せるだけ。腕前で 変わらない。
   もどる割合は 約96%(下の sim で確認)。決まり: docs/medal_dai.md・docs/medal_kimari.md
   (メダルは お金と関係ない・「次は当たりそう」と言わない。演出は「いま回した 1回」の結果だけを 見せる。先読みは しない) */
(function(){
'use strict';
var GAMES=window.OBRA_casino_games=window.OBRA_casino_games||{};
var TAU=Math.PI*2,PI=Math.PI;
// ================= くじ(数字だけ。見た目とは 別) =================
// 1回 3枚(×2 なら 6枚・×5 なら 15枚。もらえる枚数も 同じ倍)。下の数は 3枚のとき。
// 大当たり 1/112・リプレイ(つぎの1回が 無料)1/7.3・ポーション 6枚 1/9・宝箱 15枚 1/40・島の大JP 1/40000
// 大当たり → 無双ラッシュ。1セット = 30〜150体(= 枚)。セットのあとの 継続バトルで 勝つと 次のセット。
// 継続率: 7で そろうと 80%(無双モード)・ほかの数字は 50%。7の割合 30%。天井 300回。
var P_HIT=1/112,P_REP=1/7.3,P_POT=1/9,P_BOX=1/40,P_JP=1/40000,P7=0.3,C_N=0.5,C_7=0.8,CEIL=300,POT=6,BOX=15;
var SETV=[30,40,50,60,80,150],SETW=[22,28,24,14,9,3];
var NUMS=[1,2,3,4,5,6,8,9];
function mkRng(s){return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function wpick(R,w){var t=0,i,x;for(i=0;i<w.length;i++)t+=w[i];x=R()*t;for(i=0;i<w.length;i++){x-=w[i];if(x<0)return i;}return 0;}
function rollRush(R,seven){var s=[],c=seven?C_7:C_N;do{s.push(SETV[wpick(R,SETW)]);}while(R()<c&&s.length<40);return s;}
var F7={seven:1,jp:1,up:1,rush:1,zen:1},FHIT={hit:1,normalhit:1,gunhit:1,'super':1,'final':1,revive:1,yokoku:1},FMISS={miss:1,normal:1,gun:1,supermiss:1,finalmiss:1};
function decide(R,since,force){
var o={k:'miss',seven:false,jp:false,ceil:false,n:0,sets:null},x=R();
if(R()<P_JP){o.k='hit';o.jp=true;o.seven=true;}
else if(x<P_HIT){o.k='hit';o.seven=R()<P7;}
else{x-=P_HIT;if(x<P_REP)o.k='rep';else if(x<P_REP+P_POT)o.k='pot';else if(x<P_REP+P_POT+P_BOX)o.k='box';}
if(force){
o.jp=force==='jp';
if(F7[force]){o.k='hit';o.seven=true;}
else if(FHIT[force]){o.k='hit';o.seven=force==='hit'?R()<P7:false;}
else if(FMISS[force])o.k='miss';
else if(force==='pot'||force==='rep'||force==='box')o.k=force;
}
if(o.k!=='hit'&&since>=CEIL-1){o.k='hit';o.seven=R()<P7;o.ceil=true;}
if(o.k==='hit'){o.n=o.seven?7:NUMS[Math.floor(R()*8)];o.sets=force==='rush'?[40,30,40]:rollRush(R,o.seven);}
return o;
}
function sum(a){var s=0,i;for(i=0;i<a.length;i++)s+=a[i];return s;}
// 数字だけで n 回まわして、もどる割合を確かめる(3枚。島の大JP は jpA 枚として 別に数える)
function sim(n,jpA){
var R=Math.random,i,o,since=0,inn=0,out=0,pj=0,h=0,nh=0,n7=0,nc=0,nj=0,sets=0,bon=0,mx=0,pS=0,pB=0;
jpA=jpA||1500;
for(i=0;i<n;i++){
inn+=3;o=decide(R,since,'');
if(o.k==='hit'){nh++;since=0;if(o.seven)n7++;if(o.ceil)nc++;if(o.jp){nj++;pj+=jpA;}var v=sum(o.sets);out+=v;pB+=v;bon+=v;sets+=o.sets.length;if(o.sets.length>mx)mx=o.sets.length;}
else{since++;if(o.k==='rep'){out+=3;pS+=3;}else if(o.k==='pot'){out+=POT;pS+=POT;}else if(o.k==='box'){out+=BOX;pS+=BOX;}}
if(o.k!=='miss')h++;
}
function r4(x){return Math.round(x*10000)/10000;}
return{spins:n,rtp:r4(out/inn),rtpWithJp:r4((out+pj)/inn),small:r4(pS/inn),bonus:r4(pB/inn),jp:r4(pj/inn),hitRate:r4(h/n),
bonusEvery:Math.round(n/Math.max(1,nh)),sevenShare:r4(n7/Math.max(1,nh)),avgSets:r4(sets/Math.max(1,nh)),avgBonus:Math.round(bon/Math.max(1,nh)),ceil:nc,jpHits:nj,maxChain:mx};
}
// ================= 見せ方(くじの あとで 決める。もどる割合には 関係ない) =================
// 期待度の色: 0青 1緑 2赤 3金 4虹(虹は 当たりのときだけ)。リーチの段階: n ノーマル → gun 群れ突破 → boss 大ボス戦 → sp おもしろリーチ → fin 最終決戦。zen 全回転
// 逆転(rv)は 当たりのときだけ。外れたように 見せてから ひっくり返す(結果は 回したときに 決まっている)
// おもしろリーチ(発展先)・逆転(当たりのときだけ)・予告の 名前
var SPS=['cook','bon','truck','tower','janken','bowl'];
var SPN={cook:'料理対決',bon:'ゾンビ盆踊り',truck:'トロッコ大追跡',tower:'組体操タワー',janken:'ジャンケン大将戦',bowl:'ゾンビボウリング'};
var RVS=['rev','mama','tori','chabu','iihito'];
var BPOOL=[0,1,2,4,5,6];
var RH=[8,18,22,18,4,3,27],RM=[57,23,10,2,8];
function plan(R,o,force){
var hit=o.k==='hit',p={reach:'',sp:'',path:[],col:0,yk:[],end:Math.floor(R()*3),rev:false,rv:'',up:false,d:[1,2,3],rn:0,boss:0},i,l,r,x;
if(hit){i=wpick(R,RH);p.reach=['n','gun','boss','fin','zen','fin','sp'][i];if(i===5||(i===2&&R()<0.12)||(i===6&&R()<0.16))p.rev=true;}
else if(R()<0.09)p.reach=['n','gun','boss','fin','sp'][wpick(R,RM)];
if(o.jp){p.reach='fin';}
if(p.reach==='sp')p.sp=SPS[Math.floor(R()*SPS.length)];
var FR={normal:'n',normalhit:'n',gun:'gun',gunhit:'gun','super':'boss',supermiss:'boss','final':'fin',finalmiss:'fin',revive:'fin',zen:'zen',yokoku:'boss',seven:'boss',up:'boss',rush:'n',jp:'fin'};
var fs=force?force.replace(/miss$/,''):'';
if(force&&FR[force]){p.reach=FR[force];p.rev=force==='revive';p.rv=p.rev?'rev':'';}
if(force&&SPN[fs]){p.reach='sp';p.sp=fs;p.rev=false;}
if(force&&force.indexOf('rv_')===0){p.rv=force.slice(3);p.rev=true;p.reach=p.rv==='iihito'||R()<0.5?'boss':'sp';p.sp=SPS[Math.floor(R()*SPS.length)];}
if(force&&(force==='miss'||force==='pot'||force==='rep'||force==='box'||force.indexOf('yk_')===0))p.reach='';
if(p.reach==='gun')p.path=['gun'];
else if(p.reach==='boss')p.path=R()<0.3?['gun','boss']:['boss'];
else if(p.reach==='fin')p.path=R()<0.5?['boss','fin']:['fin'];
else if(p.reach==='sp')p.path=R()<0.2?['gun',p.sp]:[p.sp];
if(force==='super'||force==='supermiss'||force==='yokoku'||force==='rv_iihito')p.path=['boss'];
if(force&&SPN[fs])p.path=[fs];
if(p.rev&&!p.rv)p.rv=p.reach==='fin'?RVS[wpick(R,[3,2,2,2,0])]:p.reach==='boss'?RVS[wpick(R,[3,2,2,2,2])]:RVS[wpick(R,[2,2,2,3,0])];
p.col=hit?wpick(R,[5,15,30,35,15]):wpick(R,[50,32,15,3,0]);
if(p.reach==='n'&&!hit)p.col=Math.min(p.col,1);
p.boss=BPOOL[hit?wpick(R,[2,3,5,3,3,4]):wpick(R,[5,3,2,4,3,2])];
var rm=!hit&&!!p.reach;
function q(a,b,c){return R()<(hit?a:rm?b:c);}
function yc(){return hit?wpick(R,[10,20,30,28,12]):wpick(R,[55,30,13,2,0]);}
if(q(0.6,0.4,0.05))p.yk.push(['serif',yc()]);
if(q(0.3,0.15,0.02))p.yk.push(['kanban',yc()]);
if(q(0.3,0.15,0.02))p.yk.push(['bat',yc()]);
if(q(0.55,0.3,0.035))p.yk.push(['horde',yc()]);
if(q(0.22,0.1,0.012))p.yk.push(['sneeze',yc()]);
if(q(0.25,0.12,0.012))p.yk.push(['fall',yc()]);
if(q(0.2,0.1,0.01))p.yk.push(['chorus',yc()]);
if(q(0.25,0.1,0.01))p.yk.push(['talk',yc()]);
if(q(0.35,0.12,0.012))p.yk.push(['quake',yc()]);
if(q(0.2,0.06,0.004))p.yk.push(['crack',Math.max(1,yc())]);
if(q(0.18,0.05,0.003))p.yk.push(['torch',Math.max(1,yc())]);
if(q(0.25,0.06,0.004))p.yk.push(['slash',0]);
if(q(0.2,0.1,0.01))p.yk.push(['cutz',yc()]);
if(q(0.5,0.25,0.025))p.yk.push(['cut',yc()]);
while(p.yk.length>4)p.yk.splice(Math.floor(R()*(p.yk.length-1)),1);
if(force==='yokoku')p.yk=[['serif',3],['horde',2],['quake',2],['slash',0],['cut',4]];
if(force&&force.indexOf('yk_')===0)p.yk=[[force.slice(3),3]];
if(p.reach==='zen')p.yk=[];
if(hit&&o.seven&&!o.jp&&p.reach!=='zen'&&R()<0.4)p.up=true;
if(force==='up')p.up=true;
if(force==='seven'||force==='jp'||force==='zen')p.up=false;
if(hit){x=p.up?NUMS[Math.floor(R()*8)]:o.n;p.d=[x,x,x];p.rn=x;}
else if(p.reach){r=1+Math.floor(R()*9);p.rn=r;x=R()<0.75?(R()<0.5?r%9+1:(r+7)%9+1):1+Math.floor(R()*9);if(x===r)x=r%9+1;p.d=[r,x,r];}
else{l=1+Math.floor(R()*9);r=1+Math.floor(R()*9);if(r===l)r=l%9+1;p.d=[l,1+Math.floor(R()*9),r];}
return p;
}
// ================= 絵の道具 =================
var MIN='"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif',SANS='"Hiragino Sans","Noto Sans JP",system-ui,sans-serif';
function mk(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;}
function LG(g,x0,y0,x1,y1,a){var r=g.createLinearGradient(x0,y0,x1,y1),i;for(i=0;i<a.length;i+=2)r.addColorStop(a[i],a[i+1]);return r;}
function RG(g,x0,y0,r0,x1,y1,r1,a){var r=g.createRadialGradient(x0,y0,r0,x1,y1,r1),i;for(i=0;i<a.length;i+=2)r.addColorStop(a[i],a[i+1]);return r;}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function circ(g,x,y,r){g.beginPath();g.arc(x,y,r,0,TAU);}
function ell(g,x,y,rx,ry,a){g.beginPath();if(g.ellipse)g.ellipse(x,y,rx,ry,a||0,0,TAU);else{g.save();g.translate(x,y);g.rotate(a||0);g.scale(rx,ry);g.arc(0,0,1,0,TAU);g.restore();}}
function poly(g,p){g.beginPath();g.moveTo(p[0],p[1]);for(var i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();}
function fp(g,p,c){poly(g,p);g.fillStyle=c;g.fill();}
function star5(g,x,y,r,ri){g.beginPath();for(var i=0;i<10;i++){var a=-PI/2+i*PI/5,q=i%2?ri:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}g.closePath();}
function spark4(g,x,y,r){g.beginPath();g.moveTo(x,y-r);g.quadraticCurveTo(x,y,x+r,y);g.quadraticCurveTo(x,y,x,y+r);g.quadraticCurveTo(x,y,x-r,y);g.quadraticCurveTo(x,y,x,y-r);}
function line(g,a,c,w){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(a[0],a[1]);for(var i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.stroke();}
function fmt(n){n=Math.floor(n);return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');}
// ================= 勇者(撃破の数で 剣と よろいが かわる) =================
var RANKS=[
{n:'見習い勇者',sw:'小さな光の剣',need:0,arm:'#9aa3b4',arm2:'#4b5264',cape:'#3a6ad8',cape2:'#1a307a',blade:'#bfe2ff',core:'#ffffff',glow:'#6fc4ff',hair:'#5a3416'},
{n:'洞窟の剣士',sw:'はがねの光の剣',need:300,arm:'#a9c6dc',arm2:'#3f5a78',cape:'#2a9a6a',cape2:'#0f5034',blade:'#b8ffe6',core:'#ffffff',glow:'#4fffc0',hair:'#5a3416'},
{n:'光の剣士',sw:'金の光の剣',need:1200,arm:'#f0d98a',arm2:'#94702a',cape:'#d83a3a',cape2:'#701420',blade:'#fff0a0',core:'#ffffff',glow:'#ffd84a',hair:'#4a2a10'},
{n:'ほのおの勇者',sw:'ほのおの光の剣',need:3500,arm:'#e07a46',arm2:'#7a2a10',cape:'#2c2c40',cape2:'#0e0e18',blade:'#ffc090',core:'#fff6e8',glow:'#ff6a2a',hair:'#3a1a0a'},
{n:'星の勇者',sw:'星の光の剣',need:8000,arm:'#9a8ae0',arm2:'#3a2a7a',cape:'#f2f2ff',cape2:'#9a9ad8',blade:'#e0c8ff',core:'#ffffff',glow:'#b47aff',hair:'#ece4ff'},
{n:'無双の勇者',sw:'虹の光の剣',need:20000,arm:'#f6f6fa',arm2:'#b09a5a',cape:'#ffd24a',cape2:'#b8700e',blade:'#ffffff',core:'#ffffff',glow:'#ff7ae0',hair:'#fff0b0',rb:1}];
function rankOf(k){for(var i=RANKS.length-1;i>0;i--)if(k>=RANKS[i].need)return i;return 0;}
function leg(g,x,y,a,c1,c2){g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c1;rr(g,-5,-2,10,22,4);g.fill();g.fillStyle=c2;rr(g,-6,17,12,16,4);g.fill();rr(g,-6,28,17,8,4);g.fill();g.fillStyle='rgba(255,255,255,.22)';g.fillRect(-4,19,3,9);g.restore();}
// 100x140。足もと (50,136)。右むき。f: 0 立ち 1 走り 2 走り 3 やられ(ぐるぐる目)4 勝ち(にっこり)
function hArt(g,f,R){
g.lineJoin='round';g.lineCap='round';
var run=f===1||f===2,b=run?-2:0,cy=run?112:124,i;
g.fillStyle=LG(g,0,52,0,cy,[0,R.cape,1,R.cape2]);
g.beginPath();g.moveTo(46,56+b);g.bezierCurveTo(30,72,run?10:20,92,run?4:14,cy);g.lineTo(22,cy-7);g.lineTo(30,cy+2);g.lineTo(40,cy-5);g.lineTo(50,cy);g.lineTo(58,60+b);g.closePath();g.fill();
line(g,[48,64+b,38,84,26,cy-9],'rgba(255,255,255,.2)',1.6);
var LA=[[0.14,-0.16],[0.62,-0.55],[-0.55,0.62],[0.2,-0.3],[0.2,-0.2]][f];
leg(g,47,96+b,LA[0],'#262c44','#4a2c16');leg(g,57,96+b,LA[1],'#323a58','#5a3618');
g.save();g.translate(0,b);
g.fillStyle=LG(g,38,0,66,0,[0,R.arm2,0.45,R.arm,1,R.arm2]);rr(g,38,56,28,40,9);g.fill();
g.fillStyle='rgba(255,255,255,.38)';rr(g,43,60,7,22,3.5);g.fill();
g.strokeStyle='#f2cf75';g.lineWidth=2;rr(g,38,56,28,40,9);g.stroke();
g.save();g.shadowColor=R.glow;g.shadowBlur=6;fp(g,[53,63,57,71,53,81,49,71],R.glow);g.restore();
fp(g,[53,67,54.5,71,53,76,51.5,71],'#ffffff');
g.fillStyle='#5a3418';g.fillRect(38,86,28,6);g.fillStyle='#f2cf75';rr(g,49,84.5,8,9,2);g.fill();g.fillStyle='#7a4a1a';g.fillRect(51,87,4,4);
g.fillStyle=LG(g,0,50,0,66,[0,R.arm,1,R.arm2]);ell(g,42,58,9.5,7,-0.3);g.fill();g.strokeStyle='#f2cf75';g.lineWidth=1.5;g.stroke();
line(g,[42,62,run?33:38,run?80:84],R.arm2,8);
g.fillStyle='#6a3a1a';circ(g,run?33:38,run?82:86,5);g.fill();
var hx=55,hy=36;
fp(g,[hx-20,hy-4,hx-31,hy-13,hx-21,hy-16,hx-27,hy-29,hx-12,hy-22,hx-10,hy-35,hx,hy-25,hx+9,hy-33,hx+12,hy-21,hx+23,hy-22,hx+18,hy-8,hx-4,hy+6],R.hair);
fp(g,[hx-18,hy-10,hx-36,hy-7,hx-46,hy+3,hx-32,hy-1,hx-39,hy+10,hx-18,hy-3],'#e8343c');
g.fillStyle=RG(g,hx+5,hy-7,2,hx,hy,22,[0,'#ffe8d0',1,'#f2b48a']);circ(g,hx,hy,20);g.fill();
g.fillStyle='#f0ae84';ell(g,hx-15,hy+2,4,6,0);g.fill();
fp(g,[hx-20,hy-6,hx-16,hy-21,hx-2,hy-25,hx+14,hy-21,hx+22,hy-8,hx+16,hy-12,hx+12,hy-5,hx+6,hy-13,hx,hy-6,hx-6,hy-14,hx-12,hy-5],R.hair);
g.fillStyle='rgba(255,255,255,.18)';poly(g,[hx-8,hy-20,hx+6,hy-22,hx-2,hy-17]);g.fill();
g.fillStyle='#e8343c';g.beginPath();g.moveTo(hx-20,hy-9);g.quadraticCurveTo(hx,hy-17,hx+21,hy-11);g.lineTo(hx+21,hy-6);g.quadraticCurveTo(hx,hy-12,hx-20,hy-4);g.closePath();g.fill();
g.fillStyle='#f2cf75';circ(g,hx+4,hy-12,2.6);g.fill();g.fillStyle=R.glow;circ(g,hx+4,hy-12,1.3);g.fill();
g.fillStyle='rgba(255,120,120,.35)';ell(g,hx+2,hy+8,4,2.4,0);g.fill();ell(g,hx+17,hy+8,3,2.2,0);g.fill();
if(f===3){
g.strokeStyle='#3a2414';g.lineWidth=1.5;
for(i=0;i<2;i++){var ex=hx+4+i*11,ey=hy+1,a;g.beginPath();for(a=0;a<12;a+=0.4)g.lineTo(ex+Math.cos(a)*a*0.38,ey+Math.sin(a)*a*0.38);g.stroke();}
g.fillStyle='#7a2a1a';ell(g,hx+11,hy+11,3,3.6,0);g.fill();
}else{
for(i=0;i<2;i++){var x=hx+4+i*11,y=hy+1;
g.fillStyle='#fff';ell(g,x,y,3.8,5.2,0);g.fill();
g.fillStyle='#2a2a6a';ell(g,x+1,y+0.5,2.7,3.9,0);g.fill();g.fillStyle='#0a0a1a';circ(g,x+1.2,y+0.8,1.4);g.fill();
g.fillStyle='#fff';circ(g,x+2,y-1.4,1.2);g.fill();}
line(g,[hx-1,hy-6,hx+8,hy-3.5],'#3a2414',1.8);line(g,[hx+11,hy-3.5,hx+19,hy-6],'#3a2414',1.8);
g.strokeStyle='#7a2a1a';g.lineWidth=1.6;g.beginPath();
if(f===4){g.arc(hx+12,hy+9,4,0.1,PI-0.1);g.stroke();}else{g.moveTo(hx+8,hy+11);g.quadraticCurveTo(hx+12,hy+13,hx+16,hy+10);g.stroke();}
}
g.restore();
}
// 剣 120x30、にぎり (14,15)
function swPath(g){poly(g,[24,10,104,9,119,15,104,21,24,20]);}
function swArt(g,R){
g.lineJoin='round';
g.fillStyle=LG(g,0,8,0,22,[0,R.blade,0.5,R.core,1,R.blade]);swPath(g);g.fill();
g.fillStyle='rgba(255,255,255,.9)';poly(g,[26,13.6,104,13.4,114,15,104,16.6,26,16.4]);g.fill();
g.fillStyle=LG(g,0,3,0,27,[0,'#fff1b0',0.5,'#d8a838',1,'#8a5a14']);rr(g,19,3,6,24,3);g.fill();
g.fillStyle='#6a3a1a';rr(g,6,11,14,8,3);g.fill();g.strokeStyle='#a8743a';g.lineWidth=1;for(var i=8;i<20;i+=3){g.beginPath();g.moveTo(i,11);g.lineTo(i+2,19);g.stroke();}
g.fillStyle='#f2cf75';circ(g,5,15,4.5);g.fill();g.fillStyle=R.glow;circ(g,5,15,2);g.fill();
}
function swGlowArt(g,R,S){g.save();g.translate(10*S,10*S);g.scale(S,S);g.shadowColor=R.glow;g.shadowBlur=12*S;g.fillStyle=R.glow;g.globalAlpha=0.9;swPath(g);g.fill();g.fill();g.restore();}
// ================= ゾンビ(コミカル) 80x100、足もと (40,97)、左むき =================
var ZC=[
{sk:'#94d66c',sk2:'#4f8f36',sh:'#4a6ad0',sh2:'#26388a',pa:'#4a3a2a'},
{sk:'#7ad6c4',sk2:'#358478',sh:'#ee8a36',sh2:'#9a4a10',pa:'#3a3a5a',fat:1},
{sk:'#b892dc',sk2:'#634596',sh:'#ded6c4',sh2:'#9a9078',pa:'#5a4a3a',wrap:1},
{sk:'#a2d476',sk2:'#55883a',sh:'#8a5a2a',sh2:'#4a2c10',pa:'#6a4a2a',hat:1},
{sk:'#ffe066',sk2:'#c08a10',sh:'#fff2b8',sh2:'#c8a040',pa:'#b8901a',gold:1},
{sk:'#9ad070',sk2:'#4f8a36',sh:'#3a7ad0',sh2:'#1a3a8a',pa:'#3a3a4a',helm:1},
{sk:'#a8dc8a',sk2:'#55883a',sh:'#f4f4f8',sh2:'#b8b8c8',pa:'#3a3a3a',chef:1},
{sk:'#8fd0a0',sk2:'#3f8050',sh:'#f0e8d8',sh2:'#b8a888',pa:'#2a2a4a',pir:1},
{sk:'#e8e0c8',sk2:'#a89c78',sh:'#e8e0c8',sh2:'#a89c78',pa:'#c8bc98',mum:1},
{sk:'#b0e890',sk2:'#5a9a3a',sh:'#ff9ac0',sh2:'#c04a7a',pa:'#4a4a6a',kid:1},
{sk:'#a0d8b0',sk2:'#4a8a5a',sh:'#ffc0e0',sh2:'#e070a8',pa:'#ffd0e8',tutu:1},
{sk:'#f4faff',sk2:'#a0b8e0',sh:'#c0a0ff',sh2:'#6040c0',pa:'#4a3a8a',rare:1}];
var ZN=['ふつうゾンビ','ぽっちゃりゾンビ','ほうたいゾンビ','たんけんゾンビ','金のゾンビ','工事ゾンビ','コックゾンビ','かいぞくゾンビ','ミイラゾンビ','ちびゾンビ','バレリーナゾンビ','光るゾンビ'];
var ZT=[0,0,1,2,3,5,6,7,8,9,10];// ふだん 出てくる ゾンビ(金と 光るは べつ)
function zArm(g,x0,y0,x1,y1,sk,sl){var mx=(x0+x1)/2,my=(y0+y1)/2;line(g,[x0,y0,mx,my],sl,9);line(g,[mx,my,x1,y1],sk,7);g.fillStyle=sk;circ(g,x1-1,y1,4.6);g.fill();line(g,[x1-3,y1-3,x1-8,y1-5],sk,2.4);line(g,[x1-4,y1,x1-9,y1],sk,2.4);line(g,[x1-3,y1+3,x1-8,y1+4],sk,2.4);}
function zArt(g,t,f){
var C=ZC[t],fat=C.fat,s=f?2.5:-2.5,hx=36,hy=32,hr=fat?20.5:19,bx=fat?20:25,bw=fat?40:30,i;
g.lineJoin='round';g.lineCap='round';
g.fillStyle=C.pa;rr(g,30+s,70,9,22,4);g.fill();rr(g,42-s,70,9,22,4);g.fill();
g.fillStyle='#4a3424';ell(g,32+s,93,7,3.5,0);g.fill();ell(g,44-s,93,7,3.5,0);g.fill();
zArm(g,46,52,14,45-s,C.sk2,C.sh2);
g.fillStyle=LG(g,0,46,0,76,[0,C.sh,1,C.sh2]);
g.beginPath();g.moveTo(bx+4,45);g.lineTo(bx+bw-4,45);g.quadraticCurveTo(bx+bw+2,58,bx+bw,74);g.lineTo(bx+bw-5,70);g.lineTo(bx+bw-10,75);g.lineTo(bx+bw-16,70);g.lineTo(bx+bw-22,75);g.lineTo(bx+6,70);g.lineTo(bx,74);g.quadraticCurveTo(bx-2,58,bx+4,45);g.closePath();g.fill();
g.fillStyle='rgba(255,255,255,.2)';g.fillRect(bx+bw-15,51,8,7);g.strokeStyle='rgba(0,0,0,.4)';g.lineWidth=1;
for(i=0;i<3;i++){g.beginPath();g.moveTo(bx+bw-15+i*3,50);g.lineTo(bx+bw-14+i*3,53);g.stroke();}
if(C.gold){g.save();g.shadowColor='#fff3a0';g.shadowBlur=10;}
g.fillStyle=RG(g,hx-5,hy-8,2,hx,hy,hr+3,[0,C.sk,1,C.sk2]);circ(g,hx,hy,hr);g.fill();circ(g,hx+9,hy-hr+4,6);g.fill();circ(g,hx-12,hy-hr+7,5);g.fill();
if(C.gold)g.restore();
line(g,[hx-2,hy-hr,hx-5,hy-hr-7],'#3a4a2a',1.6);line(g,[hx+2,hy-hr,hx+3,hy-hr-8],'#3a4a2a',1.6);line(g,[hx+5,hy-hr+1,hx+10,hy-hr-5],'#3a4a2a',1.6);
g.fillStyle='#fff';circ(g,hx-9,hy-1,6.6);g.fill();circ(g,hx+4,hy-2,4.6);g.fill();
g.fillStyle='#141414';circ(g,hx-11,hy,2);g.fill();circ(g,hx+3,hy-1.5,1.5);g.fill();
g.fillStyle=C.sk2;g.beginPath();g.arc(hx-9,hy-1,6.8,PI+0.3,TAU-0.3);g.closePath();g.fill();
g.fillStyle='#4a1a2a';ell(g,hx-6,hy+10,6.5,4,0.1);g.fill();
g.fillStyle='#fff';g.fillRect(hx-10,hy+7,3,2.6);g.fillRect(hx-4,hy+7,3,2.6);
g.fillStyle='#ff7a9a';ell(g,hx-7,hy+13,3.4,2.4,0);g.fill();
g.strokeStyle='rgba(30,40,20,.6)';g.lineWidth=1;g.beginPath();g.moveTo(hx+6,hy+6);g.lineTo(hx+14,hy+3);g.stroke();
for(i=0;i<3;i++){g.beginPath();g.moveTo(hx+7+i*3,hy+3);g.lineTo(hx+8+i*3,hy+7);g.stroke();}
zArm(g,40,54,8,51+s,C.sk,C.sh);
if(C.wrap){g.strokeStyle='rgba(250,245,230,.95)';g.lineWidth=4;g.beginPath();g.moveTo(hx-19,hy-8);g.lineTo(hx+19,hy-14);g.stroke();g.beginPath();g.moveTo(hx-16,hy+4);g.lineTo(hx+19,hy-2);g.stroke();g.lineWidth=3;g.beginPath();g.moveTo(hx+14,hy-14);g.lineTo(hx+20,hy-22);g.stroke();}
if(C.hat){g.fillStyle=LG(g,0,hy-24,0,hy-8,[0,'#ffe46a',1,'#d8a010']);g.beginPath();g.arc(hx,hy-9,18,PI,TAU);g.fill();rr(g,hx-23,hy-11,46,5,2);g.fill();g.fillStyle='#fff8d0';circ(g,hx-8,hy-17,4);g.fill();g.fillStyle='#8a6a10';g.fillRect(hx-1,hy-26,2,15);}
if(C.gold){g.fillStyle=LG(g,0,hy-30,0,hy-18,[0,'#fff6c0',1,'#d89a10']);poly(g,[hx-10,hy-18,hx-12,hy-30,hx-5,hy-24,hx,hy-32,hx+5,hy-24,hx+12,hy-30,hx+10,hy-18]);g.fill();g.fillStyle='#ff3a5a';circ(g,hx,hy-23,2);g.fill();}
if(C.helm){g.fillStyle=LG(g,0,hy-30,0,hy-8,[0,'#fff070',1,'#e0a010']);g.beginPath();g.arc(hx,hy-8,20,PI,TAU);g.closePath();g.fill();rr(g,hx-24,hy-11,48,5,2);g.fill();g.fillStyle='rgba(255,255,255,.85)';g.fillRect(hx-2,hy-27,4,17);g.fillStyle='#3a8a3a';circ(g,hx-10,hy-16,3);g.fill();}
if(C.chef){g.fillStyle='rgba(255,255,255,.95)';rr(g,bx+5,49,bw-10,24,4);g.fill();g.fillStyle='#e8343c';fp(g,[bx+8,46,bx+bw-8,46,bx+bw/2,53],'#e8343c');
g.fillStyle='#fff';circ(g,hx-9,hy-26,9);g.fill();circ(g,hx+2,hy-32,10.5);g.fill();circ(g,hx+12,hy-25,8);g.fill();rr(g,hx-16,hy-23,33,9,3);g.fill();g.strokeStyle='#c0c4d0';g.lineWidth=1;g.stroke();}
if(C.pir){g.fillStyle='rgba(40,60,150,.85)';for(i=0;i<4;i++)g.fillRect(bx+3,49+i*6.5,bw-6,3);
g.fillStyle='#d82a3a';g.beginPath();g.arc(hx,hy-6,19.6,PI,TAU);g.closePath();g.fill();fp(g,[hx+15,hy-10,hx+31,hy-5,hx+25,hy+3],'#d82a3a');g.fillStyle='#fff';circ(g,hx-6,hy-17,1.8);g.fill();circ(g,hx+6,hy-15,1.8);g.fill();
line(g,[hx-17,hy-10,hx+18,hy+3],'#111',1.6);g.fillStyle='#111';circ(g,hx+4,hy-2,5.4);g.fill();g.fillStyle='#e8c040';ell(g,hx+18,hy+4,2.2,3,0);g.fill();}
if(C.mum){g.strokeStyle='rgba(255,252,240,.96)';g.lineWidth=3.4;for(i=0;i<5;i++){g.beginPath();g.moveTo(hx-19,hy-15+i*7);g.lineTo(hx+19,hy-19+i*7);g.stroke();}
for(i=0;i<4;i++){g.beginPath();g.moveTo(bx,50+i*7);g.lineTo(bx+bw,47+i*7);g.stroke();}line(g,[hx+18,hy-12,hx+29,hy-1,hx+24,hy+11],'rgba(255,252,240,.9)',2.6);
g.fillStyle='#fff';circ(g,hx-9,hy-1,5);g.fill();g.fillStyle='#141414';circ(g,hx-11,hy,1.8);g.fill();g.save();g.globalCompositeOperation='lighter';g.fillStyle='rgba(120,255,200,.5)';circ(g,hx+4,hy-2,3);g.fill();g.restore();}
if(C.kid){g.fillStyle='#3ab0ff';g.beginPath();g.arc(hx,hy-12,16.5,PI,TAU);g.closePath();g.fill();g.fillStyle='#ffd23a';g.beginPath();g.moveTo(hx,hy-12);g.arc(hx,hy-12,16.5,PI,PI*1.33);g.closePath();g.fill();g.beginPath();g.moveTo(hx,hy-12);g.arc(hx,hy-12,16.5,PI*1.66,TAU);g.closePath();g.fill();
g.fillStyle='#666';g.fillRect(hx-1,hy-35,2,8);g.fillStyle='#ff4a5a';ell(g,hx-9,hy-35,9,2.6,0);g.fill();g.fillStyle='#4aff8a';ell(g,hx+9,hy-35,9,2.6,0);g.fill();g.fillStyle='#ffe066';circ(g,hx-6,hy+12,3.2);g.fill();}
if(C.tutu){g.fillStyle='rgba(255,170,215,.95)';for(i=0;i<7;i++){ell(g,bx+i*bw/6,72,8,5.5,0);g.fill();}g.fillStyle='rgba(255,225,242,.95)';ell(g,bx+bw/2,70,bw*0.62,5,0);g.fill();
fp(g,[hx-9,hy-hr+3,hx-7,hy-hr-6,hx-2,hy-hr,hx+2,hy-hr-9,hx+6,hy-hr,hx+11,hy-hr-6,hx+13,hy-hr+3],'#ffe066');g.fillStyle='#ff6ab0';circ(g,hx+2,hy-hr-4,2);g.fill();g.fillStyle='#ff7aa8';ell(g,hx-13,hy+5,3,2,0);g.fill();}
if(C.rare){g.strokeStyle='#fff6a0';g.lineWidth=2.6;ell(g,hx,hy-hr-6,12,3.5,0);g.stroke();g.fillStyle='#fff';spark4(g,hx+18,hy-14,5);g.fill();spark4(g,bx+4,58,4);g.fill();spark4(g,hx-20,hy-18,3.5);g.fill();}
}
// ================= ボス 240x240、足もと (120,236)、左むき =================
var BOSS=[
{n:'ノロノロ将軍',d:'洞窟の門を守る、のんびり屋の 大きなゾンビ。こん棒は 重すぎて あまり 上がらない。',e:[[96,72],[120,70]],ec:'#ff5a3a',h:[90,60]},
{n:'ゾンビ竜 ガブリン',d:'つぎはぎの つばさで ちょっとだけ 飛べる。息は くさい むらさきの けむり。',e:[[74,82],[98,78]],ec:'#7aff5a',h:[80,74]},
{n:'岩ゴーレム ドッシン',d:'鍾乳洞の 岩と 水晶で できた 番人。胸の 水晶が 光ると 本気。',e:[[96,66],[122,66]],ec:'#5af0ff',h:[110,60]},
{n:'ゾンビ王 ドロドロ大王',d:'地底の ゾンビたちの 王さま。闇の玉を あやつる。王冠は ちょっと ななめ。',e:[[92,62],[116,60]],ec:'#ff3a8a',h:[104,56]},
{n:'シェフ・グツグツ',d:'洞窟レストランの 料理長。自まんは むらさき色の ドロドロスープ。味見は しない。',e:[[96,78],[120,76]],ec:'#ff9a3a',h:[108,70]},
{n:'タコゾンビ ヌルリン',d:'地底湖から 来た ねむそうな タコ。足が 8本… と言いはるが 6本しか ない。',e:[[96,112],[134,110]],ec:'#ff7ae0',h:[116,108]},
{n:'ミイラ姫 クルクル',d:'ほうたいを ほどくと 目が まわる お姫さま。リボンは 毎日 えらんでいる。',e:[[104,70],[128,68]],ec:'#5af0ff',h:[118,66]},
{n:'ゾンビ大将 ガンコ',d:'ジャンケンが だいすきな 大将。いつも グーから 出す(と 言われている)。',e:[[100,66],[128,66]],ec:'#ffd23a',h:[116,62]}];
function bArt(g,id){
g.lineJoin='round';g.lineCap='round';var i,a;
if(id===0){
g.fillStyle='#3e4a32';rr(g,86,172,30,52,10);g.fill();rr(g,128,172,30,52,10);g.fill();
g.fillStyle='#2a1e14';ell(g,98,228,22,9,0);g.fill();ell(g,146,228,22,9,0);g.fill();
g.save();g.translate(176,118);g.rotate(-0.75);g.fillStyle=LG(g,-14,0,14,0,[0,'#6a3a14',0.5,'#b8783a',1,'#5a2e0e']);
g.beginPath();g.moveTo(-8,20);g.lineTo(-17,-118);g.quadraticCurveTo(0,-132,17,-118);g.lineTo(8,20);g.closePath();g.fill();
g.strokeStyle='rgba(60,30,10,.7)';g.lineWidth=2;for(i=0;i<5;i++){g.beginPath();g.ellipse?g.ellipse(0,-30-i*20,10+i,3,0,0,PI):0;g.stroke();}
g.fillStyle='#4a2a0e';circ(g,-6,-70,4);g.fill();circ(g,7,-100,3);g.fill();g.restore();
g.fillStyle=RG(g,110,130,10,120,150,70,[0,'#9ad66a',1,'#4a7a2e']);ell(g,122,146,62,58,0);g.fill();
g.fillStyle=LG(g,0,96,0,170,[0,'#b8c0cc',0.5,'#7a8494',1,'#4a5262']);
g.beginPath();g.moveTo(74,108);g.quadraticCurveTo(122,92,170,108);g.lineTo(166,150);g.quadraticCurveTo(122,166,78,150);g.closePath();g.fill();
g.strokeStyle='#e8c46a';g.lineWidth=3;g.stroke();g.fillStyle='#e8c46a';for(i=0;i<5;i++){circ(g,86+i*18,112-(i===2?4:0),2.6);g.fill();}
g.fillStyle='#7a2a1a';g.fillRect(80,152,86,10);g.fillStyle='#e8c46a';rr(g,112,149,20,16,3);g.fill();
g.fillStyle=LG(g,0,98,0,126,[0,'#c8d0dc',1,'#5a6272']);ell(g,74,110,22,15,-0.3);g.fill();ell(g,168,108,22,15,0.3);g.fill();
zArm(g,82,118,42,132,'#8ac65a','#4a6a8a');g.fillStyle='#8ac65a';circ(g,38,132,12);g.fill();
g.fillStyle=RG(g,100,60,6,108,74,44,[0,'#a8e078',1,'#4f8a34']);circ(g,108,74,40);g.fill();
g.fillStyle=LG(g,0,30,0,62,[0,'#d8e0ea',1,'#6a7484']);g.beginPath();g.arc(108,66,42,PI,TAU);g.closePath();g.fill();
g.strokeStyle='#e8c46a';g.lineWidth=4;g.beginPath();g.moveTo(66,64);g.lineTo(150,64);g.stroke();
fp(g,[74,40,52,6,86,30],'#f2ead8');fp(g,[142,40,164,6,130,30],'#f2ead8');
g.fillStyle='#fff';circ(g,94,78,11);g.fill();circ(g,122,76,8);g.fill();g.fillStyle='#1a1a1a';circ(g,91,80,3.5);g.fill();circ(g,120,78,2.6);g.fill();
line(g,[80,66,104,72],'#2a3a1a',4);line(g,[114,70,134,64],'#2a3a1a',4);
g.fillStyle='#3a1424';ell(g,104,100,18,9,0.05);g.fill();g.fillStyle='#fff';for(i=0;i<4;i++)g.fillRect(90+i*8,93,6,6);g.fillStyle='#ff7a9a';ell(g,108,105,7,4,0);g.fill();
}else if(id===1){
g.fillStyle='#5a3a8a';g.beginPath();g.moveTo(170,190);g.quadraticCurveTo(236,200,228,150);g.quadraticCurveTo(222,176,180,170);g.closePath();g.fill();fp(g,[226,150,238,132,232,160],'#c8a0ff');
for(i=0;i<2;i++){g.save();g.translate(i?150:118,104);g.scale(i?1:-0.8,1);g.fillStyle='rgba(120,80,170,.92)';
g.beginPath();g.moveTo(0,0);g.lineTo(70,-60);g.lineTo(64,-18);g.lineTo(84,-30);g.lineTo(70,6);g.lineTo(86,0);g.lineTo(58,24);g.closePath();g.fill();
g.strokeStyle='#3a2060';g.lineWidth=3;line(g,[0,0,70,-60],'#3a2060',3);g.fillStyle='rgba(20,10,30,.6)';circ(g,40,-10,5);g.fill();g.restore();}
g.fillStyle='#4a2e7a';rr(g,92,180,32,46,12);g.fill();rr(g,138,180,32,46,12);g.fill();g.fillStyle='#f2ead8';for(i=0;i<3;i++){fp(g,[94+i*9,226,98+i*9,234,102+i*9,226],'#f2ead8');fp(g,[140+i*9,226,144+i*9,234,148+i*9,226],'#f2ead8');}
g.fillStyle=RG(g,120,130,10,130,150,72,[0,'#a07ae0',1,'#4a2a7a']);ell(g,132,150,58,60,0);g.fill();
g.fillStyle=LG(g,0,110,0,200,[0,'#f0dcae',1,'#c09a5a']);ell(g,122,160,32,40,0);g.fill();
g.strokeStyle='rgba(120,90,40,.6)';g.lineWidth=2;for(i=0;i<5;i++){g.beginPath();g.moveTo(96,132+i*12);g.quadraticCurveTo(122,138+i*12,148,132+i*12);g.stroke();}
g.strokeStyle='#2a1440';g.lineWidth=2;line(g,[150,120,170,140],'#2a1440',2);for(i=0;i<4;i++)line(g,[153+i*5,127+i*4,159+i*5,121+i*4],'#2a1440',2);
zArm(g,96,130,62,140,'#9a76d8','#5a3a8a');
g.fillStyle=RG(g,80,72,6,90,86,48,[0,'#b48af0',1,'#4e2e86']);ell(g,92,88,46,38,-0.15);g.fill();
g.fillStyle='#8a6ac8';ell(g,56,104,26,18,-0.1);g.fill();g.fillStyle='#2a1440';circ(g,42,100,3);g.fill();circ(g,52,98,3);g.fill();
fp(g,[96,52,88,24,108,48],'#f2ead8');fp(g,[118,54,124,26,128,56],'#f2ead8');
g.fillStyle='#fff';circ(g,76,82,10);g.fill();circ(g,100,78,8);g.fill();g.fillStyle='#2a8a1a';circ(g,73,84,4);g.fill();circ(g,98,80,3);g.fill();
line(g,[64,70,84,74],'#2a1440',3.5);line(g,[94,70,108,66],'#2a1440',3.5);
g.fillStyle='#2a0e30';g.beginPath();g.moveTo(40,112);g.quadraticCurveTo(74,128,96,112);g.quadraticCurveTo(70,118,40,112);g.fill();
g.fillStyle='#fff';for(i=0;i<5;i++)fp(g,[44+i*10,112,49+i*10,121,54+i*10,113],'#fff');
}else if(id===2){
var RK=[[120,150,64,60,'#8a8070'],[86,110,34,30,'#9a907e'],[156,108,34,30,'#9a907e'],[120,70,40,34,'#a89e8a']];
g.fillStyle='#6a6254';poly(g,[90,176,82,232,116,232,118,178]);g.fill();poly(g,[126,178,128,232,162,232,154,176]);g.fill();
for(i=0;i<RK.length;i++){a=RK[i];g.fillStyle=LG(g,0,a[1]-a[3],0,a[1]+a[3],[0,'#c8bea8',0.4,a[4],1,'#4a4438']);
poly(g,[a[0]-a[2],a[1]-a[3]*0.3,a[0]-a[2]*0.6,a[1]-a[3],a[0]+a[2]*0.5,a[1]-a[3]*0.95,a[0]+a[2],a[1]-a[3]*0.2,a[0]+a[2]*0.8,a[1]+a[3]*0.8,a[0]-a[2]*0.7,a[1]+a[3]*0.9]);g.fill();
g.strokeStyle='rgba(30,26,20,.55)';g.lineWidth=2;g.stroke();}
g.fillStyle='#8a8070';poly(g,[62,116,30,150,26,178,52,184,60,150,80,128]);g.fill();g.fillStyle='#a89e8a';poly(g,[18,170,48,166,54,196,22,200]);g.fill();
g.fillStyle='#4a8a3a';poly(g,[84,48,102,40,130,40,152,52,142,58,118,52,96,56]);g.fill();poly(g,[100,140,120,132,150,140,136,146]);g.fill();
var CR=[[160,92,10,-0.4],[176,126,8,0.3],[80,90,9,0.5],[140,40,7,-0.2],[96,186,7,0.2]];
for(i=0;i<CR.length;i++){a=CR[i];g.save();g.translate(a[0],a[1]);g.rotate(a[3]);g.shadowColor='#5af0ff';g.shadowBlur=10;fp(g,[0,-a[2]*2.4,a[2],-a[2],a[2]*0.7,a[2],-a[2]*0.7,a[2],-a[2],-a[2]],'#9af6ff');g.restore();fp(g,[a[0],a[1]-a[2]*1.8,a[0]+a[2]*0.4,a[1],a[0],a[1]+a[2]*0.4],'rgba(255,255,255,.7)');}
g.save();g.shadowColor='#5af0ff';g.shadowBlur=16;g.fillStyle=RG(g,120,146,2,120,146,16,[0,'#ffffff',0.4,'#7af4ff',1,'#1a7a9a']);poly(g,[120,128,134,146,120,164,106,146]);g.fill();g.restore();
g.fillStyle='#1a1410';ell(g,96,66,9,6,0);g.fill();ell(g,122,66,9,6,0);g.fill();
g.fillStyle='#2a2218';g.fillRect(98,84,26,5);
}else if(id===3){
g.fillStyle='#a01a2a';g.beginPath();g.moveTo(78,84);g.quadraticCurveTo(40,170,58,232);g.lineTo(196,232);g.quadraticCurveTo(206,160,166,84);g.closePath();g.fill();
g.fillStyle='rgba(255,255,255,.12)';g.beginPath();g.moveTo(80,92);g.quadraticCurveTo(54,170,70,228);g.lineTo(84,228);g.quadraticCurveTo(70,160,92,96);g.fill();
g.fillStyle=LG(g,0,110,0,232,[0,'#6a3aa0',1,'#2e1450']);g.beginPath();g.moveTo(84,104);g.quadraticCurveTo(70,180,80,232);g.lineTo(170,232);g.quadraticCurveTo(178,180,162,104);g.closePath();g.fill();
g.fillStyle=RG(g,116,150,10,120,160,60,[0,'#a8c88a',1,'#5a7a44']);ell(g,122,160,44,44,0);g.fill();
g.fillStyle='#f6f0e2';rr(g,74,94,96,20,10);g.fill();g.fillStyle='#1a1a1a';for(i=0;i<7;i++){circ(g,82+i*13,104+(i%2)*3,2);g.fill();}
g.fillStyle=LG(g,0,180,0,226,[0,'#6a8a4a',1,'#3a5a2a']);g.beginPath();g.moveTo(92,96);g.quadraticCurveTo(100,150,116,176);g.quadraticCurveTo(132,150,140,96);g.closePath();g.fill();
g.save();g.translate(48,120);g.rotate(-0.15);g.fillStyle=LG(g,-4,0,4,0,[0,'#8a5a1a',0.5,'#f2cf75',1,'#8a5a1a']);rr(g,-4,-30,8,140,4);g.fill();g.restore();
g.save();g.shadowColor='#c04aff';g.shadowBlur=18;g.fillStyle=RG(g,40,82,2,44,88,18,[0,'#f0c0ff',0.35,'#8a2ad0',1,'#2a0a40']);circ(g,44,88,16);g.fill();g.restore();
g.fillStyle='#f2cf75';fp(g,[30,98,58,98,52,108,36,108],'#f2cf75');
zArm(g,92,124,52,118,'#9cc07a','#4a2a7a');
g.fillStyle=RG(g,98,58,6,106,66,40,[0,'#b8d898',1,'#5a7a44']);circ(g,106,68,36);g.fill();
g.fillStyle='#fff';circ(g,92,64,9.5);g.fill();circ(g,118,62,7.5);g.fill();g.fillStyle='#8a1a3a';circ(g,89,66,3.4);g.fill();circ(g,116,64,2.6);g.fill();
line(g,[80,52,100,58],'#2a3a1a',3.6);line(g,[110,56,128,50],'#2a3a1a',3.6);
g.fillStyle='#2a1424';ell(g,100,86,13,6,0);g.fill();g.fillStyle='#fff';g.fillRect(92,81,5,5);g.fillRect(103,81,5,5);
g.save();g.translate(108,30);g.rotate(0.18);g.shadowColor='#ffd86a';g.shadowBlur=8;g.fillStyle=LG(g,0,-22,0,8,[0,'#fff6c0',0.5,'#ffcf3a',1,'#a86a10']);
poly(g,[-30,8,-34,-20,-18,-6,-10,-28,0,-8,10,-28,18,-6,34,-20,30,8]);g.fill();g.restore();
g.fillStyle='#ff2a5a';circ(g,108,24,4);g.fill();g.fillStyle='#3ae0ff';circ(g,90,28,3);g.fill();circ(g,126,30,3);g.fill();
}else if(id===4){// シェフ
g.fillStyle='#3a3a3a';rr(g,90,182,30,46,10);g.fill();rr(g,130,182,30,46,10);g.fill();g.fillStyle='#1a1410';ell(g,102,228,20,8,0);g.fill();ell(g,148,228,20,8,0);g.fill();
g.fillStyle=LG(g,0,100,0,206,[0,'#ffffff',1,'#cdd2e0']);ell(g,124,152,66,62,0);g.fill();g.strokeStyle='#a0a8b8';g.lineWidth=3;g.stroke();
g.fillStyle='#2a2a3a';for(i=0;i<4;i++){circ(g,110,124+i*18,3.4);g.fill();circ(g,138,124+i*18,3.4);g.fill();}
fp(g,[96,102,150,102,123,126],'#e8343c');
g.save();g.translate(44,118);g.rotate(-0.5);g.fillStyle='#8a5a2a';rr(g,-3,-70,6,80,3);g.fill();g.fillStyle=LG(g,-14,-84,14,-60,[0,'#e8ecf4',1,'#8a94a8']);ell(g,0,-78,14,10,0);g.fill();g.restore();
zArm(g,84,128,46,120,'#8ac65a','#e8e8f0');
g.fillStyle=RG(g,100,62,6,108,76,42,[0,'#a8e078',1,'#4f8a34']);circ(g,108,78,38);g.fill();
g.fillStyle='#f6f7fb';circ(g,90,30,17);g.fill();circ(g,110,20,19);g.fill();circ(g,130,30,17);g.fill();rr(g,80,34,58,18,5);g.fill();g.strokeStyle='#b8bcc8';g.lineWidth=2;rr(g,80,34,58,18,5);g.stroke();
g.fillStyle='#fff';circ(g,96,80,10);g.fill();circ(g,120,78,8);g.fill();g.fillStyle='#1a1a1a';circ(g,93,82,3.5);g.fill();circ(g,118,80,2.8);g.fill();
g.fillStyle='#4a2a14';g.beginPath();g.moveTo(108,96);g.bezierCurveTo(98,88,82,94,80,104);g.bezierCurveTo(90,98,100,100,108,100);g.bezierCurveTo(116,100,126,98,134,102);g.bezierCurveTo(132,92,118,88,108,96);g.fill();
g.strokeStyle='#3a1424';g.lineWidth=3;g.beginPath();g.arc(108,104,10,0.2,PI-0.2);g.stroke();g.fillStyle='rgba(255,120,140,.45)';ell(g,86,96,6,4,0);g.fill();ell(g,130,94,5,3.5,0);g.fill();
}else if(id===5){// タコ
for(i=0;i<6;i++){a=PI*0.15+i*PI*0.14;var tx=120+Math.cos(a)*30,ty=160,ex=120+Math.cos(a)*96,ey=226-Math.sin(i*1.3)*8;
g.strokeStyle=i%2?'#b45ab4':'#c86ac8';g.lineWidth=18-i%2*3;g.beginPath();g.moveTo(tx,ty);g.quadraticCurveTo((tx+ex)/2+(i<3?-20:20),ey+10,ex,ey);g.quadraticCurveTo(ex+(i<3?-14:14),ey-14,ex+(i<3?-4:4),ey-22);g.stroke();
g.fillStyle='#f6c8ec';circ(g,(tx+ex)/2,(ty+ey)/2+12,3.4);g.fill();circ(g,ex,ey+4,2.8);g.fill();}
g.fillStyle=RG(g,104,84,10,118,112,76,[0,'#f0a0f0',0.6,'#b45ab4',1,'#6a2a7a']);ell(g,120,112,72,66,0);g.fill();
g.fillStyle='rgba(255,220,250,.35)';circ(g,150,84,9);g.fill();circ(g,86,92,6);g.fill();circ(g,160,118,5);g.fill();
g.fillStyle='#fff';ell(g,96,114,13,11,0);g.fill();ell(g,134,112,12,10,0);g.fill();g.fillStyle='#2a0a2a';circ(g,94,117,4.5);g.fill();circ(g,132,115,4);g.fill();
g.fillStyle='#9a4a9a';g.fillRect(82,102,28,6);g.fillRect(121,101,26,6);
g.fillStyle='#4a1a4a';ell(g,114,144,7,6,0);g.fill();
g.fillStyle='#fff6e0';g.save();g.translate(150,70);g.rotate(0.5);g.fillRect(-16,-4,32,8);g.fillRect(-4,-16,8,32);g.restore();
}else if(id===6){// ミイラ姫
g.fillStyle=LG(g,0,96,0,232,[0,'#f2ead2',1,'#cfc2a0']);poly(g,[86,100,156,100,180,232,64,232]);g.fill();
g.strokeStyle='#b8ac88';g.lineWidth=2.4;for(i=0;i<9;i++){g.beginPath();g.moveTo(74,116+i*13);g.lineTo(170,106+i*13);g.stroke();}
line(g,[170,150,196,176,186,206],'#e8dfc4',6);line(g,[72,180,52,206,60,226],'#e8dfc4',6);
g.fillStyle='#ece4cc';rr(g,40,112,52,16,8);g.fill();g.strokeStyle='#b8ac88';g.lineWidth=2;for(i=0;i<4;i++){g.beginPath();g.moveTo(46+i*12,112);g.lineTo(52+i*12,128);g.stroke();}
g.fillStyle=RG(g,110,58,6,118,70,40,[0,'#fbf6e6',1,'#cfc2a0']);circ(g,118,70,37);g.fill();
g.strokeStyle='#b8ac88';g.lineWidth=2.6;for(i=0;i<6;i++){g.beginPath();g.moveTo(82,48+i*9);g.lineTo(154,42+i*9);g.stroke();}
g.fillStyle='#2a1a2a';ell(g,104,72,9,10,0);g.fill();g.save();g.globalCompositeOperation='lighter';g.fillStyle='rgba(90,240,255,.9)';circ(g,104,72,5);g.fill();g.restore();g.fillStyle='#fff';circ(g,106,69,2);g.fill();
fp(g,[96,38,100,22,108,34,118,16,128,34,136,22,140,38],'#ffd23a');g.fillStyle='#ff3a8a';circ(g,118,30,3.5);g.fill();
g.fillStyle='#ff6ab0';ell(g,150,52,15,9,0.6);g.fill();ell(g,164,40,15,9,-0.4);g.fill();g.fillStyle='#ff9ad0';circ(g,156,47,6);g.fill();
g.strokeStyle='#7a2a4a';g.lineWidth=2.4;g.beginPath();g.arc(112,92,7,0.2,PI-0.2);g.stroke();
}else if(id===7){// 大将
g.fillStyle='#3a4a2a';rr(g,82,186,36,42,10);g.fill();rr(g,128,186,36,42,10);g.fill();g.fillStyle='#1a1410';ell(g,98,228,24,8,0);g.fill();ell(g,148,228,24,8,0);g.fill();
g.fillStyle=RG(g,110,130,10,122,150,76,[0,'#9ad66a',1,'#3e6a28']);ell(g,122,150,72,62,0);g.fill();
g.fillStyle='#24346a';rr(g,90,150,64,64,8);g.fill();g.strokeStyle='#f2cf75';g.lineWidth=3;rr(g,90,150,64,64,8);g.stroke();g.fillStyle='#f2cf75';circ(g,122,182,13);g.fill();g.fillStyle='#24346a';star5(g,122,182,9,4);g.fill();
g.fillStyle='#7ab64a';rr(g,58,118,128,30,15);g.fill();g.fillStyle='#8ac65a';circ(g,62,133,16);g.fill();circ(g,182,133,16);g.fill();g.strokeStyle='#4a7a2e';g.lineWidth=2;g.beginPath();g.moveTo(120,120);g.lineTo(120,146);g.stroke();
g.fillStyle=RG(g,104,50,6,116,64,50,[0,'#b0e080',1,'#4f8a34']);rr(g,76,26,82,82,28);g.fill();
g.fillStyle='#fff';g.beginPath();g.moveTo(74,46);g.quadraticCurveTo(117,34,160,46);g.lineTo(160,58);g.quadraticCurveTo(117,46,74,58);g.closePath();g.fill();fp(g,[160,50,186,40,180,58],'#fff');fp(g,[160,54,184,66,170,70],'#fff');g.fillStyle='#e8343c';circ(g,117,49,6);g.fill();
line(g,[90,62,110,70],'#1a2a10',6);line(g,[122,70,142,62],'#1a2a10',6);
g.fillStyle='#fff';circ(g,100,76,8);g.fill();circ(g,130,76,8);g.fill();g.fillStyle='#1a1a1a';circ(g,98,78,3.5);g.fill();circ(g,128,78,3.5);g.fill();
g.fillStyle='#3a1424';rr(g,98,90,36,12,5);g.fill();g.fillStyle='#fff';for(i=0;i<4;i++)g.fillRect(101+i*8,90,6,5);
}
}
// ================= 勇者の 着がえ(100x140、勇者と 同じ わく) =================
function cosArt(g,k){
var hx=55,hy=36,i;g.lineJoin='round';g.lineCap='round';
function band(c){g.fillStyle=c;g.beginPath();g.moveTo(hx-20,hy-12);g.quadraticCurveTo(hx,hy-19,hx+21,hy-13);g.lineTo(hx+21,hy-6);g.quadraticCurveTo(hx,hy-12,hx-20,hy-5);g.closePath();g.fill();fp(g,[hx-20,hy-10,hx-36,hy-20,hx-32,hy-7],c);fp(g,[hx-20,hy-8,hx-35,hy,hx-28,hy-10],c);}
if(k==='chef'){g.fillStyle='#fff';rr(g,40,62,24,34,6);g.fill();g.strokeStyle='#c8ccd8';g.lineWidth=1.2;g.stroke();fp(g,[43,57,61,57,52,66],'#e8343c');
g.fillStyle='#f4f6fb';circ(g,hx-10,hy-30,10);g.fill();circ(g,hx+2,hy-37,12);g.fill();circ(g,hx+13,hy-29,10);g.fill();rr(g,hx-17,hy-27,36,11,3);g.fill();g.strokeStyle='#b8bcc8';g.lineWidth=1.2;rr(g,hx-17,hy-27,36,11,3);g.stroke();}
else if(k==='happi'){g.fillStyle='#2a5ad8';rr(g,37,58,30,36,8);g.fill();fp(g,[45,57,51,57,55,94,49,94],'#fff');for(i=0;i<3;i++)line(g,[40,74+i*7,46,74+i*7],'#fff',1.6);band('#fff');g.fillStyle='#e8343c';circ(g,hx+2,hy-13,3.2);g.fill();}
else if(k==='miner'){g.fillStyle=LG(g,0,hy-36,0,hy-10,[0,'#fff070',1,'#d8a010']);g.beginPath();g.arc(hx+1,hy-10,23,PI,TAU);g.closePath();g.fill();rr(g,hx-26,hy-13,54,6,3);g.fill();g.strokeStyle='#8a6a10';g.lineWidth=1.2;g.stroke();g.fillStyle='#444';rr(g,hx+14,hy-27,11,11,3);g.fill();g.fillStyle='#fffbe0';circ(g,hx+21,hy-21.5,3.8);g.fill();}
else if(k==='band')band('#e8243c');
else if(k==='bowl'){g.fillStyle='#2a6ad8';g.beginPath();g.arc(hx,hy-12,21,PI,TAU);g.closePath();g.fill();fp(g,[hx+8,hy-15,hx+36,hy-11,hx+10,hy-8],'#1a4ab0');g.fillStyle='#fff';circ(g,hx-2,hy-24,4.5);g.fill();g.fillStyle='#e8343c';circ(g,hx-2,hy-24,2);g.fill();}
else if(k==='super'){var sp=[hx-21,hy-6,hx-40,hy-28,hx-19,hy-22,hx-22,hy-50,hx-4,hy-29,hx+4,hy-55,hx+11,hy-29,hx+26,hy-46,hx+18,hy-20,hx+32,hy-22,hx+22,hy-5];
g.fillStyle=LG(g,0,hy-55,0,hy,[0,'#fffbd0',0.5,'#ffe14a',1,'#e0a010']);poly(g,sp);g.fill();g.strokeStyle='#b07a10';g.lineWidth=1.4;g.stroke();g.fillStyle='rgba(255,255,255,.7)';poly(g,[hx-2,hy-30,hx+4,hy-50,hx+6,hy-30]);g.fill();}
else if(k==='afro'){g.fillStyle='#2a2016';for(i=0;i<11;i++){var a=PI*0.85+i*PI*0.13;circ(g,hx+Math.cos(a)*24,hy-6+Math.sin(a)*24,11);g.fill();}g.fillStyle='rgba(40,30,30,.55)';ell(g,hx+8,hy+6,7,4,0);g.fill();ell(g,hx-6,hy-2,5,3,0);g.fill();}
}
// お母さん(100x140、足もと (50,136)、右むき。フライパンを ふりあげる)
function momArt(g){
g.lineJoin='round';g.lineCap='round';
line(g,[46,104,44,132],'#f2c8a8',6);line(g,[58,104,60,132],'#f2c8a8',6);g.fillStyle='#d8343c';ell(g,44,134,7,3.5,0);g.fill();ell(g,61,134,7,3.5,0);g.fill();
fp(g,[34,90,72,90,80,112,26,112],'#3a6ad8');
g.fillStyle='#ee7a9a';rr(g,37,56,30,38,9);g.fill();
g.fillStyle='#fff6f0';rr(g,40,62,24,44,6);g.fill();g.strokeStyle='#f0a0b8';g.lineWidth=1.5;g.stroke();
g.fillStyle='#ff4a6a';g.beginPath();g.moveTo(52,86);g.bezierCurveTo(44,78,46,72,52,77);g.bezierCurveTo(58,72,60,78,52,86);g.fill();
line(g,[40,62,30,82],'#f2c8a8',6);line(g,[64,62,74,40],'#f2c8a8',6);
line(g,[74,40,78,22],'#3a2a1a',4);g.fillStyle='#2a2a2e';circ(g,82,12,13);g.fill();g.strokeStyle='#6a6a72';g.lineWidth=2.5;circ(g,82,12,13);g.stroke();g.fillStyle='rgba(255,255,255,.25)';ell(g,78,8,5,3,-0.5);g.fill();
g.fillStyle=RG(g,56,30,2,52,36,20,[0,'#ffe8d0',1,'#f2b48a']);circ(g,52,36,18);g.fill();
g.fillStyle='#6a3a1a';for(var i=0;i<7;i++){circ(g,36+i*5,24-Math.sin(i*0.5)*4,7);g.fill();}circ(g,46,12,9);g.fill();circ(g,36,34,6);g.fill();
line(g,[50,30,58,33],'#3a2414',2.2);line(g,[61,33,67,30],'#3a2414',2.2);g.fillStyle='#1a1a1a';circ(g,56,37,1.8);g.fill();circ(g,64,37,1.8);g.fill();
g.fillStyle='#b01a2a';ell(g,60,46,4,3.2,0);g.fill();g.fillStyle='rgba(255,110,120,.4)';ell(g,48,42,4,2.4,0);g.fill();
}
// なぞの 巨大ニワトリ(240x240、足もと (120,236)、左むき)
function toriArt(g){
g.lineJoin='round';g.lineCap='round';var i;
line(g,[112,186,100,230],'#f0a020',9);line(g,[146,186,150,230],'#f0a020',9);for(i=-1;i<2;i++){line(g,[100,230,100+i*14-8,236],'#f0a020',5);line(g,[150,230,150+i*14-6,236],'#f0a020',5);}
fp(g,[186,110,232,74,214,118,238,112,212,140,230,150,200,160],'#f4f0e8');
g.fillStyle=RG(g,118,120,10,130,140,90,[0,'#ffffff',1,'#d8d2c4']);ell(g,130,142,80,62,-0.1);g.fill();
g.fillStyle='#e4ded0';ell(g,140,140,42,28,-0.2);g.fill();g.strokeStyle='#c4bca8';g.lineWidth=2;for(i=0;i<4;i++){g.beginPath();g.moveTo(112+i*12,130);g.quadraticCurveTo(130+i*10,150,150+i*10,160);g.stroke();}
g.fillStyle='#fbf8f2';ell(g,82,104,30,46,0.3);g.fill();
g.fillStyle=RG(g,64,68,4,72,80,40,[0,'#ffffff',1,'#e0dace']);circ(g,72,78,36);g.fill();
g.fillStyle='#e8243c';circ(g,62,40,11);g.fill();circ(g,78,36,12);g.fill();circ(g,92,44,10);g.fill();
fp(g,[44,78,14,90,44,96],'#ffc020');line(g,[16,90,42,88],'#c08010',1.5);
g.fillStyle='#e8243c';ell(g,46,108,8,12,0);g.fill();
g.fillStyle='#fff';circ(g,60,72,10);g.fill();g.fillStyle='#1a1a1a';circ(g,57,74,4.5);g.fill();g.fillStyle='#fff';circ(g,58,72,1.6);g.fill();
line(g,[46,58,70,66],'#3a2a1a',5);
}
// ================= 数字の札(1〜9) 100x110 =================
var DC=[0,['#5ab0ff','#1a4ab0'],['#6af08a','#1a7a3a'],['#ff6a6a','#a01a2a'],['#c08aff','#5a2aa0'],['#ffb04a','#a05a10'],['#5ae8e8','#107a8a'],['#ffd23a','#c0201a'],['#ff8ad0','#a02a7a'],['#9ae85a','#3a8a1a']];
function dArt(g,n){
var C=DC[n],i;
g.save();g.shadowColor=C[0];g.shadowBlur=12;rr(g,6,6,88,98,18);g.fillStyle='rgba(8,8,26,.9)';g.fill();g.restore();
g.fillStyle=LG(g,0,6,0,104,[0,'rgba(255,255,255,.12)',0.5,'rgba(255,255,255,0)',1,'rgba(0,0,0,.3)']);rr(g,6,6,88,98,18);g.fill();
g.lineWidth=4;g.strokeStyle=LG(g,0,6,0,104,[0,'#fff3c4',0.5,C[0],1,C[1]]);rr(g,6,6,88,98,18);g.stroke();
if(n===7){for(i=0;i<7;i++){var x=18+i*11,h=16+((i*37)%13);g.fillStyle=i%2?'rgba(255,120,30,.75)':'rgba(255,210,60,.7)';g.beginPath();g.moveTo(x-7,98);g.quadraticCurveTo(x-6,98-h*0.6,x,98-h);g.quadraticCurveTo(x+6,98-h*0.6,x+7,98);g.fill();}}
g.font='italic 900 84px '+SANS;g.textAlign='center';g.textBaseline='middle';
g.lineJoin='round';g.lineWidth=12;g.strokeStyle='#120a20';g.strokeText(n,52,60);
g.lineWidth=5;g.strokeStyle=C[1];g.strokeText(n,52,60);
g.fillStyle=LG(g,0,22,0,98,n===7?[0,'#fffbe0',0.35,'#ffd23a',0.62,'#ff5a2a',1,'#b01010']:[0,'#ffffff',0.45,C[0],1,C[1]]);g.fillText(n,52,60);
g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.ellipse?g.ellipse(50,22,34,8,0,PI,TAU):g.rect(20,16,60,6);g.fill();
spark4(g,82,18,6);g.fillStyle='#fff';g.fill();
}
// ================= 洞窟(液晶の うしろ) =================
var GF=0.86;// 地面の高さ(液晶の 上から 何割)
function caveArt(g,w,h,M,R){
var i,x,y,s,L,gy=M+(h-2*M)*GF;
g.fillStyle=LG(g,0,0,0,h,[0,'#060920',0.45,'#131540',0.8,'#1c1636',1,'#0b0816']);g.fillRect(0,0,w,h);
function ridge(base,amp,col,step){g.fillStyle=col;g.beginPath();g.moveTo(0,h);g.lineTo(0,base);for(x=0;x<=w+step;x+=step)g.lineTo(x,base-R()*amp-(x%(step*3)===0?amp*0.6:0));g.lineTo(w,h);g.closePath();g.fill();}
ridge(gy-h*0.42,h*0.12,'#12153a',w/18);ridge(gy-h*0.24,h*0.1,'#191b46',w/22);
var lx=w*0.64;g.save();g.globalCompositeOperation='lighter';
g.fillStyle=LG(g,0,0,0,gy,[0,'rgba(160,210,255,.24)',1,'rgba(160,210,255,0)']);poly(g,[lx-w*0.06,0,lx+w*0.06,0,lx+w*0.2,gy,lx-w*0.14,gy]);g.fill();
g.fillStyle=LG(g,0,0,0,gy*0.8,[0,'rgba(230,245,255,.2)',1,'rgba(230,245,255,0)']);poly(g,[lx-w*0.02,0,lx+w*0.025,0,lx+w*0.08,gy*0.8,lx-w*0.05,gy*0.8]);g.fill();
for(i=0;i<40;i++){g.fillStyle='rgba(220,240,255,'+(0.2+R()*0.5)+')';circ(g,lx-w*0.08+R()*w*0.22,R()*gy*0.8,0.6+R()*1.3);g.fill();}
g.restore();
// 鍾乳石(2026-12-06 描き直し: 左が光・右が影・しま模様・先の しずく・ときどき 小さな ふたご)
function stal(x,s,L,k2){
g.fillStyle=LG(g,x-s,0,x+s,0,[0,'#0a0c22',0.3,'#4a4f82',0.5,'#353a68',1,'#08091c']);g.beginPath();g.moveTo(x-s,0);g.quadraticCurveTo(x-s*0.25,L*0.6,x,L);g.quadraticCurveTo(x+s*0.25,L*0.6,x+s,0);g.closePath();g.fill();
g.save();g.clip();var n=3+Math.floor(L/(h*0.04)),j;g.lineWidth=1;
for(j=1;j<=n;j++){var yy=L*j/(n+1)+R()*2,hw=s*Math.pow(1-yy/L,0.75);g.strokeStyle='rgba(150,165,230,'+(0.07+R()*0.09)+')';g.beginPath();g.moveTo(x-hw,yy);g.quadraticCurveTo(x,yy+hw*0.35,x+hw,yy);g.stroke();}
g.strokeStyle='rgba(190,210,255,.22)';g.lineWidth=Math.max(1,s*0.16);g.beginPath();g.moveTo(x-s*0.62,0);g.quadraticCurveTo(x-s*0.2,L*0.55,x-s*0.04,L*0.94);g.stroke();
g.restore();
g.fillStyle='rgba(170,215,255,'+(k2?0.35:0.55)+')';g.beginPath();g.moveTo(x,L);g.quadraticCurveTo(x+2.2,L+3.5,x,L+5.2);g.quadraticCurveTo(x-2.2,L+3.5,x,L);g.fill();
g.fillStyle='rgba(255,255,255,.7)';circ(g,x-0.6,L+3,0.6);g.fill();
}
for(i=0;i<w/11;i++){x=R()*w;s=6+R()*15;L=h*(0.05+R()*0.2)*(Math.abs(x-lx)<w*0.1?0.3:1);
stal(x,s,L,0);if(R()<0.35)stal(x+s*(R()<0.5?-0.95:0.95),s*0.45,L*(0.4+R()*0.25),1);}
function crys(cx,cy,sz,col,n){for(var k=0;k<n;k++){var a=-PI/2+(k-(n-1)/2)*0.38+(R()-0.5)*0.2,l=sz*(0.6+R()*0.7),wd=sz*0.22;
g.save();g.translate(cx+(k-(n-1)/2)*wd*1.1,cy);g.rotate(a+PI/2);g.shadowColor=col;g.shadowBlur=14;
g.fillStyle=LG(g,-wd,0,wd,0,[0,col,0.5,'#ffffff',1,col]);poly(g,[-wd,0,-wd,-l*0.8,0,-l,wd,-l*0.8,wd,0]);g.fill();g.restore();}}
crys(w*0.06,gy+4,h*0.09,'#7af0ff',4);crys(w*0.95,gy+2,h*0.11,'#c08aff',5);crys(w*0.3,gy-h*0.27,h*0.04,'#7af0ff',3);crys(w*0.8,gy-h*0.31,h*0.045,'#ff8ae0',3);
g.fillStyle=LG(g,0,gy-6,0,h,[0,'#30284e',0.25,'#221a3a',1,'#0c0816']);g.beginPath();g.moveTo(0,gy);
for(x=0;x<=w;x+=w/28)g.lineTo(x,gy-3+R()*6);g.lineTo(w,h);g.lineTo(0,h);g.closePath();g.fill();
g.strokeStyle='rgba(150,160,255,.18)';g.lineWidth=1.5;g.beginPath();g.moveTo(0,gy);for(x=0;x<=w;x+=w/28)g.lineTo(x,gy-2+R()*4);g.stroke();
for(i=0;i<60;i++){x=R()*w;y=gy+6+R()*(h-gy);g.fillStyle='rgba('+(30+R()*30|0)+','+(26+R()*24|0)+','+(60+R()*40|0)+',.9)';ell(g,x,y,2+R()*5,1+R()*2.4,0);g.fill();}
g.save();g.globalCompositeOperation='lighter';g.fillStyle=RG(g,lx+w*0.03,gy+h*0.06,2,lx+w*0.03,gy+h*0.06,w*0.16,[0,'rgba(150,200,255,.25)',1,'rgba(150,200,255,0)']);ell(g,lx+w*0.03,gy+h*0.06,w*0.16,h*0.025,0);g.fill();g.restore();
for(i=0;i<9;i++){x=R()*w;s=8+R()*16;g.fillStyle='#0e0a1e';g.beginPath();g.moveTo(x-s,h);g.quadraticCurveTo(x-s*0.2,h-s*2.2,x,h-s*3);g.quadraticCurveTo(x+s*0.2,h-s*2.2,x+s,h);g.fill();}
for(i=0;i<8;i++){x=R()<0.5?R()*w*0.25:w*0.75+R()*w*0.25;y=gy+R()*6;s=3+R()*4;g.fillStyle='#d8d0c0';g.fillRect(x-0.8,y-s*1.4,1.6,s*1.4);
g.save();g.shadowColor='#7affd0';g.shadowBlur=8;g.fillStyle='#7affd0';g.beginPath();g.arc(x,y-s*1.4,s,PI,TAU);g.fill();g.restore();}
for(i=0;i<2;i++){x=i?w*0.93:w*0.07;y=gy-(h-2*M)*0.42;g.fillStyle='#3a2a1a';g.fillRect(x-2,y,4,16);g.fillStyle='#6a4a2a';rr(g,x-6,y-4,12,7,2);g.fill();}
g.fillStyle=RG(g,w/2,h*0.45,Math.min(w,h)*0.3,w/2,h*0.45,Math.max(w,h)*0.75,[0,'rgba(0,0,0,0)',1,'rgba(0,0,0,.6)']);g.fillRect(0,0,w,h);
}
// 決まった絵(光・星・岩・影・光の筋・集中線)
var GC=['255,255,255','255,214,90','90,220,255','110,255,140','255,80,80','200,110,255','255,150,60','255,120,220'];
function glowArt(c,col){var x=c.getContext('2d'),s=c.width/2;x.fillStyle=RG(x,s,s,0,s,s,s,[0,'rgba(255,255,255,1)',0.18,'rgba('+col+',.95)',0.5,'rgba('+col+',.35)',1,'rgba('+col+',0)']);x.fillRect(0,0,s*2,s*2);}
function raysArt(g,s,n){g.translate(s/2,s/2);for(var i=0;i<n;i++){g.rotate(TAU/n);g.fillStyle=LG(g,0,0,s/2,0,[0,'rgba(255,255,255,.9)',1,'rgba(255,255,255,0)']);poly(g,[0,0,s/2,-s*0.06,s/2,s*0.06]);g.fill();}}
function speedArt(g,s,R){g.translate(s/2,s/2);for(var i=0;i<90;i++){var a=R()*TAU,r0=s*(0.18+R()*0.14),w=0.004+R()*0.01;g.fillStyle='rgba(255,255,255,'+(0.35+R()*0.5)+')';
g.beginPath();g.moveTo(Math.cos(a-w)*s*0.72,Math.sin(a-w)*s*0.72);g.lineTo(Math.cos(a)*r0,Math.sin(a)*r0);g.lineTo(Math.cos(a+w)*s*0.72,Math.sin(a+w)*s*0.72);g.fill();}}
var LVS=['blue','green','red','gold','rainbow'],LVC=['#4aa8ff','#4af08a','#ff4a5a','#ffd23a','#ff7ae0'],LVN=['青','緑','赤','金','虹'];
var TSTY={gold:['#fffbe0','#ffd23a','#c07a10','#3a1a04'],red:['#fff2f2','#ff5a5a','#a00a1a','#2a0408'],blue:['#f2f8ff','#6ab8ff','#1a4ab0','#04102a'],green:['#f2fff6','#6af09a','#1a7a3a','#041a0a'],
white:['#ffffff','#eef2ff','#a8b4d8','#10142a'],purple:['#fbf0ff','#c88aff','#5a1a9a','#14042a'],rainbow:['#fff','#fff','#fff','#2a0a2a']};

// ================= 台 =================
function musou(ctx){
var root=ctx.root,dead=false,now=0,SPD=1,R=Math.random,BETS=[1,2,5];
var SV=ctx.load('musou')||{};
var st={since:SV.since|0,bet:Math.min(2,SV.bet|0),spins:SV.spins|0,kills:SV.kills|0,hits:SV.hits|0,best:SV.best|0,chain:SV.chain|0,seen:SV.seen||{},bw:SV.bw||[0,0,0,0],bs:SV.bs||[0,0,0,0],jp:SV.jp|0};
function pad8(a){a=a||[];while(a.length<8)a.push(0);return a;}
st.bw=pad8(st.bw);st.bs=pad8(st.bs);st.zs=SV.zs||[];
var rk=rankOf(st.kills);
function save(){ctx.save('musou',st);}
function sfx(n){try{ctx.sfx(n);}catch(e){}}
// ---------- 音(台が 自分で 作る。ctx.ac が ないときは ctx.sfx に もどる。音量は ひかえめ・同じ音の 連打は 間引く) ----------
var AU={c:null,o:null,nb:null,last:{},w:0,n:0};
var SFB={swish:'',hit:'ball',groan:'',roll:'tease',heart:'',thunder:'drop',fanfare:'big',boing:'lose',cheer:'win',jaan:'win',glass:'stop',bat:'',pop:'click',taiko:'reel',koke:'tease',sneeze:'drop',sing:'tease',zuko:'lose',kira:'coin',whoosh:'spin',rumble:'drop',sizzle:'',pan:'stop',rail:'reel',pin:'ball',boom:'drop',chime:'win'};
function auc(){
if(AU.c)return AU.c.state==='closed'?null:AU.c;
var c=null;try{c=ctx.ac?ctx.ac():null;}catch(e){c=null;}if(!c||!c.createOscillator)return null;
try{AU.o=c.createGain();AU.o.gain.value=1;AU.o.connect(c.destination);var n=c.sampleRate|0,b=c.createBuffer(1,n,c.sampleRate),dd=b.getChannelData(0);for(var i=0;i<n;i++)dd[i]=Math.random()*2-1;AU.nb=b;AU.c=c;}catch(e){return null;}
return c;}
function os(c,f,len,vol,type,f2,dl,lfo,lfd){var t=c.currentTime+(dl||0),o=c.createOscillator(),gn=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+len);
gn.gain.setValueAtTime(0.0001,t);gn.gain.linearRampToValueAtTime(vol,t+0.01);gn.gain.exponentialRampToValueAtTime(0.0004,t+len);o.connect(gn);gn.connect(AU.o);
if(lfo){var l=c.createOscillator(),lg=c.createGain();l.frequency.value=lfo;lg.gain.value=lfd||10;l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+len+0.05);}
o.start(t);o.stop(t+len+0.05);}
function nz(c,len,vol,ft,f1,f2,q,dl,am,at){var t=c.currentTime+(dl||0),s=c.createBufferSource(),fl=c.createBiquadFilter(),gn=c.createGain();s.buffer=AU.nb;s.loop=true;fl.type=ft||'bandpass';fl.frequency.setValueAtTime(f1,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+len);fl.Q.value=q||1;
gn.gain.setValueAtTime(0.0001,t);gn.gain.linearRampToValueAtTime(vol,t+(at||Math.min(0.015,len*0.3)));gn.gain.exponentialRampToValueAtTime(0.0004,t+len);s.connect(fl);fl.connect(gn);
if(am){var a=c.createGain(),l=c.createOscillator(),lg=c.createGain();a.gain.value=0.5;l.type='square';l.frequency.value=am;lg.gain.value=0.5;l.connect(lg);lg.connect(a.gain);gn.connect(a);a.connect(AU.o);l.start(t);l.stop(t+len+0.05);}else gn.connect(AU.o);
s.start(t,Math.random()*0.5);s.stop(t+len+0.05);}
function snd(n,v){
var k=performance.now();if(AU.last[n]&&k-AU.last[n]<(n==='hit'||n==='swish'||n==='pop'?70:120))return;AU.last[n]=k;
if(k-AU.w>150){AU.w=k;AU.n=0;}if(++AU.n>6)return;
var c=auc();if(!c){if(SFB[n])sfx(SFB[n]);return;}
v=v||1;var i;
try{
if(n==='swish')nz(c,0.13,0.05*v,'bandpass',1800,6500,1.2);
else if(n==='hit'){nz(c,0.07,0.07*v,'lowpass',3200,800,0.8);os(c,170+R()*40,0.1,0.06*v,'square',55);}
else if(n==='groan'){os(c,118+R()*20,0.75,0.035,'sawtooth',88,0,6,7);os(c,176,0.6,0.012,'triangle',130,0.05,5,5);}
else if(n==='roll')nz(c,v>1?v:1.4,0.05,'bandpass',900,1400,0.9,0,28,0.4);
else if(n==='heart'){os(c,62,0.13,0.08,'sine',38);os(c,56,0.13,0.06,'sine',36,0.19);}
else if(n==='thunder'){nz(c,0.12,0.07*v,'highpass',2500,0,0.7);nz(c,1.3,0.07*v,'lowpass',900,120,0.7,0.04);}
else if(n==='boom'){nz(c,0.7,0.07*v,'lowpass',600,90,0.8);nz(c,0.4,0.025*v,'highpass',3000,0,0.7,0.15,40);}
else if(n==='fanfare'){var F=[523,659,784,1047,784,1047,1319],T=[0,0.12,0.24,0.38,0.56,0.66,0.8];for(i=0;i<F.length;i++){os(c,F[i],i===F.length-1?0.8:0.18,0.045,'square',0,T[i]);os(c,F[i]/2,i===F.length-1?0.8:0.18,0.03,'triangle',0,T[i]);}}
else if(n==='boing')os(c,140,0.42,0.06*v,'sine',520,0,13,60);
else if(n==='cheer'){nz(c,1.6,0.05*v,'bandpass',1300,1700,0.6,0,0,0.35);nz(c,1.2,0.025*v,'bandpass',2600,0,1.2,0.2,0,0.3);}
else if(n==='jaan'){var J=[262,330,392,523];for(i=0;i<4;i++)os(c,J[i]*(1+0.004*i),1.0,0.025,'sawtooth',0,0,5,2);nz(c,0.9,0.05,'highpass',4000,0,0.6);}
else if(n==='glass'){nz(c,0.25,0.06,'highpass',5000,0,0.6);os(c,2400,0.3,0.025,'sine',0,0.02);os(c,3300,0.25,0.02,'sine',0,0.07);os(c,2800,0.2,0.018,'sine',0,0.12);}
else if(n==='bat')nz(c,0.5,0.04,'bandpass',1600,0,1.5,0,18);
else if(n==='pop')os(c,380,0.12,0.05*v,'sine',980);
else if(n==='taiko'){os(c,96,0.32,0.08*v,'sine',48);nz(c,0.08,0.04*v,'lowpass',700,0,0.7);}
else if(n==='koke'){os(c,620,0.12,0.04,'square',900);os(c,900,0.12,0.04,'square',700,0.13);os(c,760,0.35,0.04,'square',1100,0.27);}
else if(n==='sneeze'){os(c,500,0.18,0.03,'triangle',700);os(c,560,0.18,0.03,'triangle',780,0.28);nz(c,0.35,0.07,'bandpass',2600,1200,0.8,0.62);}
else if(n==='sing'){var S2=[[262,330,392],[294,370,440],[330,415,494],[392,494,587],[523,659,784]][Math.min(4,v|0)];for(i=0;i<3;i++)os(c,S2[i],1.3,0.02,'triangle',0,i*0.04,5.5,4);}
else if(n==='zuko'){os(c,900,0.55,0.05,'sine',180);os(c,90,0.2,0.07,'sine',50,0.5);}
else if(n==='kira'){os(c,1900,0.35,0.03,'sine');os(c,2850,0.45,0.025,'sine',0,0.08);os(c,3800,0.5,0.018,'sine',0,0.16);}
else if(n==='whoosh')nz(c,0.38,0.06,'bandpass',400,3200,1.1);
else if(n==='rumble')nz(c,1.1,0.08*v,'lowpass',220,90,0.8,0,0,0.15);
else if(n==='sizzle')nz(c,0.9,0.03,'highpass',3500,0,0.6,0,0,0.1);
else if(n==='pan'){os(c,520,0.7,0.04,'triangle');os(c,1240,0.5,0.025,'sine');os(c,1780,0.35,0.015,'sine');nz(c,0.05,0.05,'highpass',2000,0,0.7);}
else if(n==='rail'){nz(c,0.07,0.05,'lowpass',500,0,0.8);nz(c,0.07,0.05,'lowpass',420,0,0.8,0.14);}
else if(n==='pin'){for(i=0;i<6;i++)os(c,700+R()*600,0.12,0.03,'triangle',300,i*0.04);nz(c,0.3,0.05,'bandpass',1500,0,0.8);}
else if(n==='chime'){var C2=[784,988,1175,1568];for(i=0;i<4;i++)os(c,C2[i],0.4,0.035,'triangle',0,i*0.08);}
}catch(e){}
}
function vib(ms){try{ctx.vibrate(ms);}catch(e){}}
function see(k){st.seen[k]=(st.seen[k]|0)+1;}
// ---------- 画面の部品 ----------
var wrap=document.createElement('div');wrap.className='omu';root.appendChild(wrap);
var css=document.createElement('style');
css.textContent='.omu{position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;background:#07050f;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;font-family:'+SANS+'}'+
'.omu-cv{position:absolute;left:0;top:0;display:block}'+
'.omu-bar{position:absolute;display:flex;align-items:center;justify-content:space-around;box-sizing:border-box;padding:6px 6px;padding-bottom:max(6px,env(safe-area-inset-bottom));background:linear-gradient(180deg,#24123a,#0a0614);border-top:1px solid rgba(227,194,122,.55)}'+
'.omu-bar.v{flex-direction:column;border-top:0;border-left:1px solid rgba(227,194,122,.55);padding:10px 8px}'+
'.omu-b{-webkit-appearance:none;appearance:none;border:2px solid rgba(227,194,122,.8);background:linear-gradient(180deg,#3a2066,#160c30);color:#f6dc92;border-radius:16px;font-family:inherit;font-weight:700;font-size:12px;line-height:1.15;min-width:58px;min-height:58px;padding:4px 6px;margin:2px;box-shadow:0 3px 0 #04020a,inset 0 1px 0 rgba(255,255,255,.15)}'+
'.omu-b:active{transform:translateY(2px);box-shadow:0 1px 0 #04020a}.omu-b b{display:block;font-size:20px;color:#fff3c4}'+
'.omu-b.on{background:linear-gradient(180deg,#a0183a,#4a0818);border-color:#ffd77a}.omu-b[disabled]{opacity:.4}'+
'.omu-sp{width:92px;height:92px;min-height:92px;border-radius:50%;border:4px solid #f0d08a;background:radial-gradient(circle at 50% 32%,#fff0b8 0,#e7ae3c 40%,#8d5c12 78%,#4a2f06 100%);color:#2a1604;font-family:'+MIN+';font-weight:900;font-size:21px;box-shadow:0 0 0 3px #2a1450,0 0 24px rgba(255,205,110,.6),0 5px 0 #04020a}'+
'.omu-sp.stop{background:radial-gradient(circle at 50% 32%,#c8e8ff 0,#3a7ae2 42%,#0a2a7a 82%);color:#fff}'+
'.omu-sp.push{background:radial-gradient(circle at 50% 32%,#ffe0e0 0,#ff2a3a 40%,#7a0010 82%);color:#fff;font-family:'+SANS+';font-size:22px;animation:omuP .32s ease-in-out infinite alternate}'+
'.omu-sp.rush{background:radial-gradient(circle at 50% 32%,#fff6c0 0,#ff8a1a 42%,#8a2a00 82%);color:#fff;font-family:'+SANS+';animation:omuP .22s ease-in-out infinite alternate}'+
'@keyframes omuP{from{transform:scale(1)}to{transform:scale(1.08)}}'+
'.omu-md{position:absolute;left:0;top:0;right:0;bottom:0;background:rgba(3,2,10,.86);display:flex;align-items:center;justify-content:center;z-index:5}'+
'.omu-sh{width:94%;max-width:560px;max-height:92%;overflow:auto;-webkit-overflow-scrolling:touch;background:linear-gradient(#22123e,#0c0820);border:2px solid #e3c27a;border-radius:18px;padding:12px 16px 18px;color:#f3ecda;font-size:15px;line-height:1.65;box-sizing:border-box}'+
'.omu-sh h2{font-family:'+MIN+';color:#f2cf75;margin:4px 0 6px;font-size:21px}.omu-sh h3{color:#9fd3ff;margin:16px 0 6px;font-size:16px;border-bottom:1px solid rgba(227,194,122,.35)}'+
'.omu-sh p{margin:6px 0}.omu-sh b{color:#ffe08a}.omu-x{float:right;-webkit-appearance:none;border:2px solid #e3c27a;background:#3a2066;color:#f6dc92;border-radius:999px;font-size:15px;font-weight:700;padding:8px 16px}'+
'.omu-row{display:flex;align-items:center;margin:6px 0;padding:6px;border-radius:10px;background:rgba(255,255,255,.04)}.omu-row canvas{flex:0 0 auto;margin-right:10px}.omu-row span{font-size:14px}'+
'.omu-lv{display:inline-block;min-width:22px;padding:0 6px;border-radius:6px;color:#111;font-weight:700;margin-right:3px;font-size:13px}'+
'.omu-g{display:grid;grid-template-columns:1fr 1fr;grid-gap:6px}.omu-g div{background:rgba(255,255,255,.05);border-radius:10px;padding:6px 8px;font-size:13px}.omu-g .no{color:#6a6080}'+
'.omu-note{font-size:12px;color:#b9ad8c;border-top:1px solid rgba(227,194,122,.3);margin-top:14px;padding-top:8px}'+
'@media (max-width:359px){.omu-b{min-width:50px;padding:4px 3px;font-size:11px}.omu-sp{width:80px;height:80px;min-height:80px;font-size:18px}}';
wrap.appendChild(css);
var cv=document.createElement('canvas');cv.className='omu-cv';wrap.appendChild(cv);
var g=cv.getContext('2d');
var bar=document.createElement('div');bar.className='omu-bar';wrap.appendChild(bar);
function btn(cls,html,fn){var b=document.createElement('button');b.className='omu-b '+cls;b.innerHTML=html;b.onclick=function(e){e.preventDefault();if(!dead)fn();};bar.appendChild(b);return b;}
var bHelp=btn('','<b>？</b>遊び方',function(){sfx('click');openHelp();});
var bBook=btn('','<b>📖</b>図鑑',function(){sfx('click');openBook();});
var bBet=btn('','',function(){if(phase!=='idle'||freeM)return;st.bet=(st.bet+1)%3;sfx('bet');updBtns();save();});
var bSpin=btn('omu-sp','スピン',function(){mainBtn();});
var bAuto=btn('','',function(){sfx('click');auto=!auto;updBtns();if(auto&&phase==='idle')startSpin();});
var modal=null;
// ---------- 状態 ----------
var phase='idle',scene='field',O=null,PL=null,force='',curM=1,due=0,jpDue=false,freeM=0,auto=false,stopOK=false;
var timers=[],TW=[],Z=[],PT=[],FX=[],won=0;
var H={x:0,y:0,s:1,fr:0,sw:-1.1,flip:false,rot:0,a:1,aura:0,run:0,swT:-9,sw0:0,sw1:0,jy:0,cos:'',gh:0,hist:[]};
var B=null,G2=null,rush=null,res=null,beam=null;
var RE=[],RL={lay:0,re:0,win:0,al:1,zen:0};
var SPX=null,MOM=null,TORI=null,CAM={lb:0,k:1,x:0,y:0,fr:0,vg:0},vigC=0,torchC=-1,torchT=0,hb=0,hbT=0,hbP=0,ffw=false;
var msg='スピンを おしてね',msg2='',shk=0,dim=0,tintC=null,tintA=0,rays=0,speedL=0,lampM=0,slowF=1,slowT=0,push=null,ambT=1,lastBall=0;
for(var i0=0;i0<3;i0++)RE.push({p:1+i0*3,v:0,st:'stop',p0:0,K:0,t0:0,d:1,ez:3,vmax:16});
// ---------- 時間の道具 ----------
function later(s,fn){timers.push({at:now+s,fn:fn});}
var EZ=[function(k){return k;},function(k){return 1-Math.pow(1-k,3);},function(k){return k*k*k;},function(k){var c=1.7;k-=1;return 1+k*k*((c+1)*k+c);},function(k){return 0.5-0.5*Math.cos(PI*k);},function(k){return 1-Math.pow(1-k,4);}];
function tw(o,to,d,ez,dl){TW.push({o:o,to:to,f:null,t0:now+(dl||0),d:Math.max(0.001,d),ez:ez||0});}
function tickTw(){for(var i=0;i<TW.length;i++){var w=TW[i],k=(now-w.t0)/w.d,p,e;if(k<0)continue;if(!w.f){w.f={};for(p in w.to)w.f[p]=w.o[p];}if(k>1)k=1;e=EZ[w.ez](k);for(p in w.to)w.o[p]=w.f[p]+(w.to[p]-w.f[p])*e;if(k>=1){TW.splice(i,1);i--;}}}
function slow(f,d){slowF=f;slowT=d;}
// ---------- 大きさ ----------
var lowQ=false,W=390,H2=650,DPR=1,u=1,L={sx:0,sy:0,sw:1,sh:1},CAVE=null,FRAME=null,CM=14,HB=[],SWI=null,SWG=null,ZI=[],DG=[],DB=[],GL=[],STAR=null,ROCK=null,SHAD=null,RAYS=null,SPDI=null,BI={},TXT={},TXN=0,LAMPS=[],HS=0.9,ZS=0.8,COS={},HSC=1,VIG=[],NOTE=null,MOMI=null,TORII=null;
function resize(){
if(dead)return;
var rw=root.clientWidth||390,rh=root.clientHeight||700,land=rw>rh*1.1,bh,bw,o=L;
DPR=Math.min(lowQ?1.25:2,window.devicePixelRatio||1);
if(land){bw=Math.max(150,Math.min(200,rw*0.19));W=rw-bw;H2=rh;bar.className='omu-bar v';bar.style.cssText='top:0;bottom:0;right:0;width:'+bw+'px';}
else{bh=Math.max(84,Math.min(106,rh*0.14));W=rw;H2=rh-bh;bar.className='omu-bar';bar.style.cssText='left:0;right:0;bottom:0;height:'+bh+'px';}
cv.width=Math.round(W*DPR);cv.height=Math.round(H2*DPR);cv.style.width=W+'px';cv.style.height=H2+'px';
var lh=land?Math.max(34,Math.min(48,H2*0.08)):Math.max(40,Math.min(56,H2*0.075)),ih=land?Math.max(54,Math.min(70,H2*0.12)):Math.max(70,Math.min(96,H2*0.14));
L={land:land,lh:lh,ih:ih,sx:7,sy:lh,sw:W-14,sh:H2-lh-ih-6,iy:H2-ih-3};
L.gy=L.sy+L.sh*GF;L.cx=L.sx+L.sw/2;L.cy=L.sy+L.sh/2;
u=Math.min(L.sw/360,L.sh/420);
L.ts=Math.min(L.sw*0.27,L.sh*0.24,170);L.ry=L.sy+L.sh*(land?0.4:0.36);
if(o.sw>1){var f=function(a){a.x=L.sx+(a.x-o.sx)*L.sw/o.sw;a.y=L.sy+(a.y-o.sy)*L.sh/o.sh;};f(H);if(B)f(B);for(var i=0;i<Z.length;i++)f(Z[i]);PT.length=0;}
else{H.x=L.sx+L.sw*0.2;H.y=L.gy;}
build();su=Math.max(0.85,Math.min(1.5,u));buildItems();updBtns();
}
function sprite(w,h,S,fn){var c=mk(w*S,h*S),x=c.getContext('2d');x.scale(S,S);fn(x);return c;}
function cosImg(k){if(!k)return null;if(!COS[k])COS[k]=sprite(100,140,HSC,function(x){cosArt(x,k);});return COS[k];}
function buildHero(){var S=HS*u*DPR*1.25,i,R2=RANKS[rk];HB=[];HSC=S;COS={};MOMI=null;for(i=0;i<5;i++)HB.push(sprite(100,140,S,function(x){hArt(x,HB.length,R2);}));
SWI=sprite(120,30,S,function(x){swArt(x,R2);});SWG=mk(140*S,50*S);swGlowArt(SWG.getContext('2d'),R2,S);}
function build(){
var i,t,S,R2=mkRng(5);
CM=Math.round(14*u);
var cw=L.sw+2*CM,ch=L.sh+2*CM,cd=Math.min(DPR,1.5);
CAVE=mk(cw*cd,ch*cd);var x=CAVE.getContext('2d');x.scale(cd,cd);caveArt(x,cw,ch,CM,R2);
FRAME=mk(W*DPR,H2*DPR);x=FRAME.getContext('2d');x.scale(DPR,DPR);frameArt(x);
buildHero();
S=ZS*u*DPR*1.2;ZI=[];for(t=0;t<ZC.length;t++)for(i=0;i<2;i++)ZI.push(sprite(80,100,S,(function(tt,ff){return function(y){zArt(y,tt,ff);};})(t,i)));
S=L.ts*1.25*DPR/100;DG=[0];DB=[0];
for(i=1;i<=9;i++){var c=sprite(100,110,S,(function(n){return function(y){dArt(y,n);};})(i));DG.push(c);
var b=mk(c.width,c.height),y=b.getContext('2d');for(t=-3;t<=3;t++){y.globalAlpha=0.22;y.drawImage(c,0,t*c.height*0.08);}DB.push(b);}
GL=[];for(i=0;i<GC.length;i++){var gc=mk(64,64);glowArt(gc,GC[i]);GL.push(gc);}
STAR=sprite(32,32,1,function(y){star5(y,16,16,15,6.5);y.fillStyle='#ffe23a';y.fill();y.lineWidth=2;y.strokeStyle='#a86a00';y.stroke();y.fillStyle='rgba(255,255,255,.6)';circ(y,13,12,3);y.fill();});
ROCK=sprite(24,24,1,function(y){fp(y,[3,12,8,4,17,3,22,10,19,20,7,21],'#4a4060');fp(y,[8,5,16,4,14,10,8,11],'#7a70a0');});
SHAD=sprite(64,24,1,function(y){y.fillStyle=RG(y,32,12,1,32,12,32,[0,'rgba(0,0,0,.6)',1,'rgba(0,0,0,0)']);y.save();y.scale(1,24/64);circ(y,32,32,32);y.restore();y.fill();});
RAYS=sprite(512,512,1,function(y){raysArt(y,512,18);});
SPDI=sprite(512,512,1,function(y){speedArt(y,512,mkRng(9));});
VIG=[];for(i=0;i<5;i++)VIG.push(sprite(128,128,1,(function(cc){return function(y){y.fillStyle=RG(y,64,64,52,64,64,92,[0,'rgba('+cc+',0)',0.55,'rgba('+cc+',.18)',1,'rgba('+cc+',.8)']);y.fillRect(0,0,128,128);};})(GC[[2,3,4,1,7][i]])));
NOTE=sprite(32,32,1,function(y){y.fillStyle='#fff3a0';ell(y,11,24,6,4.5,-0.4);y.fill();y.fillRect(15,5,2.6,19);y.beginPath();y.moveTo(17.6,5);y.quadraticCurveTo(26,8,25,16);y.quadraticCurveTo(23,11,17.6,11);y.fill();});TORII=null;
BI={};TXT={};TXN=0;pw=0;
LAMPS=[];var n=L.land?30:24,per=2*(L.sw+L.sh),k;
for(i=0;i<n;i++){k=(i+0.5)/n*per;var lx,ly;
if(k<L.sw){lx=L.sx+k;ly=L.sy-3;}else if(k<L.sw+L.sh){lx=L.sx+L.sw+3;ly=L.sy+k-L.sw;}else if(k<2*L.sw+L.sh){lx=L.sx+L.sw-(k-L.sw-L.sh);ly=L.sy+L.sh+3;}else{lx=L.sx-3;ly=L.sy+L.sh-(k-2*L.sw-L.sh);}
LAMPS.push([lx,ly]);}
}
function bossImg(id){
if(BI[id])return BI[id];var S=u*DPR*1.3,c=sprite(240,240,S,function(y){bArt(y,id);}),w=mk(c.width,c.height),y=w.getContext('2d');
y.drawImage(c,0,0);y.globalCompositeOperation='source-in';y.fillStyle='#fff';y.fillRect(0,0,w.width,w.height);
BI[id]={img:c,wh:w};return BI[id];
}
function frameArt(x){
var i,w=W,h=H2;
x.fillStyle=LG(x,0,0,0,h,[0,'#1e1036',0.5,'#120a24',1,'#0a0616']);x.fillRect(0,0,w,h);
x.fillStyle='rgba(255,255,255,.03)';for(i=0;i<w;i+=6)x.fillRect(i,0,2,h);
var lh=L.lh;x.fillStyle=LG(x,0,0,0,lh,[0,'#3a1a5a',1,'#160a28']);x.fillRect(0,0,w,lh-2);
x.fillStyle=LG(x,0,lh-4,0,lh,[0,'#f2cf75',1,'#8a5a14']);x.fillRect(0,lh-4,w,2);
var fs=Math.min(lh*0.64,w/7.2);
x.save();x.translate(w/2,lh*0.5);
x.save();x.shadowColor='#7fd8ff';x.shadowBlur=12;x.fillStyle=LG(x,-fs*2.6,0,fs*2.6,0,[0,'rgba(127,216,255,0)',0.2,'#bfe8ff',0.5,'#ffffff',0.8,'#bfe8ff',1,'rgba(127,216,255,0)']);
poly(x,[-fs*2.7,-fs*0.06,fs*2.5,-fs*0.1,fs*2.8,0,fs*2.5,fs*0.1,-fs*2.7,fs*0.06]);x.fill();x.restore();
x.font='900 '+fs+'px '+MIN;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
x.lineWidth=fs*0.28;x.strokeStyle='#2a0610';x.strokeText('地底無双',0,2);x.lineWidth=fs*0.1;x.strokeStyle='#d8343c';x.strokeText('地底無双',0,2);
x.fillStyle=LG(x,0,-fs*0.45,0,fs*0.45,[0,'#fffbe0',0.4,'#ffd23a',0.7,'#e08a10',1,'#a05a08']);x.fillText('地底無双',0,2);
x.restore();
x.font='700 '+Math.max(9,lh*0.2)+'px '+SANS;x.fillStyle='#c8b0e8';x.textAlign='left';x.fillText('ゾンビの洞窟',10,lh*0.5);x.textAlign='right';x.fillText('1回 3枚から',w-10,lh*0.5);
x.save();x.shadowColor='rgba(255,200,100,.5)';x.shadowBlur=14;rr(x,L.sx-5,L.sy-5,L.sw+10,L.sh+10,14);x.fillStyle='#05030c';x.fill();x.restore();
x.lineWidth=4;x.strokeStyle=LG(x,0,L.sy,0,L.sy+L.sh,[0,'#fff1b0',0.3,'#d8a838',0.7,'#8a5a14',1,'#f0cc6a']);rr(x,L.sx-4,L.sy-4,L.sw+8,L.sh+8,13);x.stroke();
var iy=L.iy,ih=L.ih,bw2=[0.27,0.44,0.27],bx=6,gap=4,tw2=w-12-2*gap;
for(i=0;i<3;i++){var ww=tw2*bw2[i];rr(x,bx,iy+2,ww,ih-4,10);x.fillStyle=LG(x,0,iy,0,iy+ih,[0,'#1a0e30',1,'#0a0618']);x.fill();x.lineWidth=1.5;x.strokeStyle='rgba(227,194,122,.6)';x.stroke();bx+=ww+gap;}
}
// ---------- 文字の絵(作って使い回す) ----------
function txtImg(t,sty,size,font){
var key=t+'|'+sty+'|'+size;if(TXT[key])return TXT[key];
if(TXN>70){TXT={};TXN=0;}
var f='900 '+size+'px '+(font==='b'?SANS:MIN);
var m=mk(4,4).getContext('2d');m.font=f;var tw2=m.measureText(t).width,pad=size*0.35,c=mk((tw2+pad*2)*DPR,size*1.55*DPR),x=c.getContext('2d'),C=TSTY[sty]||TSTY.gold;
x.scale(DPR,DPR);x.font=f;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';var cx=tw2/2+pad,cy=size*0.8;
x.lineWidth=size*0.3;x.strokeStyle=C[3];x.strokeText(t,cx,cy);
x.lineWidth=size*0.12;x.strokeStyle=sty==='rainbow'?LG(x,pad,0,pad+tw2,0,[0,'#ff3a5a',0.25,'#ffd23a',0.5,'#3aff8a',0.75,'#3ab0ff',1,'#c05aff']):C[2];x.strokeText(t,cx,cy);
x.save();x.shadowColor=sty==='rainbow'?'#ff9af0':C[1];x.shadowBlur=size*0.3;
x.fillStyle=sty==='rainbow'?LG(x,pad,0,pad+tw2,0,[0,'#ffb0c0',0.25,'#fff0a0',0.5,'#b0ffd0',0.75,'#b0e0ff',1,'#e8c0ff']):LG(x,0,cy-size*0.5,0,cy+size*0.5,[0,C[0],0.5,C[1],1,C[2]]);
x.fillText(t,cx,cy);x.restore();
TXT[key]={c:c,w:tw2+pad*2,h:size*1.55};TXN++;return TXT[key];
}
function bubbleImg(t,col){
var key='b|'+t+'|'+col;if(TXT[key])return TXT[key];
var size=Math.round(15*Math.max(0.9,Math.min(1.4,u))),m=mk(4,4).getContext('2d');m.font='800 '+size+'px '+SANS;
var tw2=m.measureText(t).width,w=tw2+size*1.4,h=size*2.6,c=mk(w*DPR,h*DPR),x=c.getContext('2d');x.scale(DPR,DPR);
rr(x,3,3,w-6,h-size*0.9,size*0.7);x.fillStyle='#fffdf4';x.fill();x.lineWidth=3;x.strokeStyle=LVC[col];x.stroke();
fp(x,[size*0.9,h-size*0.95,size*0.7,h-2,size*1.9,h-size*0.95],'#fffdf4');x.beginPath();x.moveTo(size*0.9,h-size*0.9);x.lineTo(size*0.7,h-2);x.lineTo(size*1.9,h-size*0.9);x.stroke();
x.font='800 '+size+'px '+SANS;x.textAlign='center';x.textBaseline='middle';x.fillStyle=col>=2?'#c0102a':'#1a1a3a';x.fillText(t,w/2,(h-size*0.9)/2+2);
TXT[key]={c:c,w:w,h:h};TXN++;return TXT[key];
}
// ---------- 小さな絵(ポーション・宝箱・リプレイ) ----------
var ITEM=[];
function buildItems(){var S=Math.max(1,u)*DPR;ITEM=[
sprite(48,48,S,function(x){x.fillStyle='#cfe8ff';rr(x,19,4,10,8,2);x.fill();x.fillStyle='#8a5a2a';x.fillRect(18,2,12,5);x.save();x.shadowColor='#ff4a7a';x.shadowBlur=8;x.fillStyle=LG(x,0,14,0,44,[0,'#ff9ab8',1,'#c0103a']);circ(x,24,30,14);x.fill();x.restore();x.fillStyle='rgba(255,255,255,.6)';ell(x,19,25,4,6,-0.4);x.fill();x.strokeStyle='#fff';x.lineWidth=2;circ(x,24,30,14);x.stroke();}),
sprite(48,48,S,function(x){x.fillStyle=LG(x,0,10,0,44,[0,'#b8682a',1,'#5a2a0a']);rr(x,5,18,38,24,4);x.fill();x.beginPath();x.moveTo(5,20);x.quadraticCurveTo(24,2,43,20);x.closePath();x.fill();x.fillStyle='#f2cf75';x.fillRect(5,18,38,4);x.fillRect(12,8,4,34);x.fillRect(32,8,4,34);rr(x,20,22,8,10,2);x.fill();x.save();x.globalCompositeOperation='lighter';x.fillStyle='rgba(255,230,120,.8)';spark4(x,38,8,7);x.fill();x.restore();}),
sprite(48,48,S,function(x){x.lineWidth=6;x.strokeStyle='#5ab0ff';x.lineCap='round';x.beginPath();x.arc(24,24,14,-2.4,1.6);x.stroke();fp(x,[30,40,40,32,26,30],'#5ab0ff');x.fillStyle='#fff';x.font='900 13px '+SANS;x.textAlign='center';x.textBaseline='middle';x.fillText('1',24,25);})];}
var su=1;
// ---------- 演出の部品 ----------
function big(t,sty,size,an,d,fy,font,tag){var f={k:'txt',im:txtImg(t,sty,Math.round(size*su),font),an:an||'pop',t0:now,d:d||1.3,fy:fy===undefined?0.42:fy,tag:tag||''};FX.push(f);return f;}
function flash(c,d,a){FX.push({k:'flash',c:c,t0:now,d:d||0.3,a:a||0.8});}
function ring(x,y,c,r,d){FX.push({k:'ring',x:x,y:y,c:c,r:r,t0:now,d:d||0.5});}
function bub(t,c,d,x,y){FX.push({k:'bub',im:bubbleImg(t,c),x:x,y:y,t0:now,d:d||1.2});}
function item(i,t){FX.push({k:'item',i:i,im:txtImg(t,i===2?'blue':'green',Math.round(22*su),'b'),t0:now,d:1.5});}
function killTag(tag){for(var i=0;i<FX.length;i++)if(FX[i].tag===tag){FX.splice(i,1);i--;}}
function part(x,y,vx,vy,l,s,c,gr,k){if(PT.length>(lowQ?110:170))return;PT.push({x:x,y:y,vx:vx,vy:vy,l:l,ml:l,s:s,c:c,g:gr||0,k:k||0,r:R()*TAU,vr:(R()-0.5)*12});}
function burst(x,y,n,c,sp,s,up,gr,k){for(var i=0;i<n;i++){var a=R()*TAU,v=sp*(0.25+R()*0.75)*u;part(x,y,Math.cos(a)*v,Math.sin(a)*v-(up||0)*u,0.35+R()*0.5,s*(0.6+R()*0.7),c,(gr||0)*u,k);}}
function rocks(x,y,n){for(var i=0;i<n;i++)part(x+(R()-0.5)*80*u,y-R()*10*u,(R()-0.5)*260*u,-(150+R()*260)*u,0.8+R()*0.5,0.6+R()*0.8,0,900*u,2);}
function stars(x,y,n){for(var i=0;i<n;i++){var a=-PI/2+(R()-0.5)*2.4;part(x,y,Math.cos(a)*120*u,Math.sin(a)*120*u,0.7+R()*0.4,0.7+R()*0.4,0,300*u,1);}}
// ---------- ゾンビ ----------
function rz(){return ZT[Math.floor(R()*ZT.length)];}
function addZ(x,y,t,s,vx){if(ZC[t].kid)s*=0.72;if(!st.zs[t])st.zs[t]=1;var z={x:x,y:y,t:t,s:s,vx:vx,vy:0,st:0,ph:R()*2,rot:0,vr:0,a:1,dir:vx>0?1:-1,fl:0,tg:0,au:-1};Z.push(z);return z;}
function killZ(z,dir,pow){
z.st=1;pow=pow||1;z.vx=dir*(170+R()*230)*pow;z.vy=-(240+R()*260)*pow;z.vr=(R()<0.5?-1:1)*(6+R()*8);z.fl=0.12;z.dir=-dir;
var cy=z.y-50*ZS*u*z.s,many=PT.length>120;burst(z.x,cy,many?3:6,z.t===4?1:(R()<0.5?3:0),230,many?0.8:1.0);burst(z.x,cy,many?1:2,0,120,0.6);
if(R()<0.5)part(z.x,cy-20*u,(R()-0.5)*80*u,-120*u,0.6,0.6,0,300*u,1);
if(now-lastBall>0.06){snd('hit');lastBall=now;}
}
function fling(z){z.st=1;z.vx=(R()-0.5)*500;z.vy=-(200+R()*200);z.vr=(R()-0.5)*16;}
function nearZ(x,gold,vis){var b=null,bd=1e9,i,z,d;for(i=0;i<Z.length;i++){z=Z[i];if(z.st!==0||z.tg===1||(z.gold&&!gold))continue;if(vis&&(z.x<L.sx+16*u||z.x>L.sx+L.sw-16*u))continue;d=Math.abs(z.x-x)+Math.abs(z.y-H.y)*0.5;if(d<bd){bd=d;b=z;}}return b;}
function walkN(){var n=0;for(var i=0;i<Z.length;i++)if(Z[i].st===0&&Z[i].tg!==1)n++;return n;}
function tickZ(d){
for(var i=0;i<Z.length;i++){var z=Z[i];
if(z.st===0){z.x+=z.vx*u*d;z.ph+=d*(2+Math.abs(z.vx)/60);
if(z.tg===2&&z.vx<0&&z.x<H.x+120*u)z.vx=0;
if(z.tg===3&&Math.abs(z.x-H.x)<36*u)z.vx=0;
if(z.x<L.sx-90*u||z.x>L.sx+L.sw+90*u&&z.vx>0){Z.splice(i,1);i--;}}
else if(z.st===1){z.x+=z.vx*u*d;z.y+=z.vy*u*d;z.vy+=950*d;z.rot+=z.vr*d;z.fl-=d;if(z.y>L.sy+L.sh+120*u||z.x<L.sx-200*u||z.x>L.sx+L.sw+200*u){Z.splice(i,1);i--;}}
if(z.a<=0.01){Z.splice(i,1);i--;}
}
}
function zsort(a,b){return a.y-b.y;}
function drawZ(z){
var s=ZS*u*z.s,img=ZI[z.t*2+(z.st===0&&((z.ph|0)%2)?1:0)],w=80*s,h=100*s,by=z.st===0?-Math.abs(Math.sin(z.ph*PI))*2.5*s:0;
if(z.st!==1){g.globalAlpha=0.5*z.a;g.drawImage(SHAD,z.x-w*0.36,z.y-h*0.05,w*0.72,h*0.1);
if(z.au>=0){g.globalCompositeOperation='lighter';g.globalAlpha=0.55;g.drawImage(GL[lvg(z.au)],z.x-w*0.6,z.y-h*0.75,w*1.2,h*0.9);g.globalCompositeOperation='source-over';}
if(ZC[z.t].rare){g.globalCompositeOperation='lighter';g.globalAlpha=0.6*z.a;g.drawImage(GL[[4,6,1,3,2,5][(now*8|0)%6]],z.x-w*0.7,z.y-h*0.95,w*1.4,h*1.1);g.globalCompositeOperation='source-over';}}
g.globalAlpha=z.a;g.save();g.translate(z.x,z.y-h*0.5+by);if(z.rot)g.rotate(z.rot);if(z.dir>0)g.scale(-1,1);g.drawImage(img,-w/2,-h*0.47,w,h);g.restore();
if(z.fl>0){g.globalCompositeOperation='lighter';g.globalAlpha=Math.min(1,z.fl*8);g.drawImage(GL[0],z.x-w*0.7,z.y-h*1.1,w*1.4,w*1.4);g.globalCompositeOperation='source-over';}
if(z.sign&&z.st===0){var si=z.sign,sw2=Math.min(si.w,L.sw*0.5),sh2=si.h*sw2/si.w,sx=z.x-sw2/2,sy=z.y-h*1.12-sh2;g.globalAlpha=z.a;line(g,[z.x,z.y-h*0.5,z.x,sy+sh2],'#6a4a2a',3*u);rr(g,sx-4*u,sy-2*u,sw2+8*u,sh2+4*u,5*u);g.fillStyle='#fff6e0';g.fill();g.strokeStyle='#8a5a2a';g.lineWidth=2*u;g.stroke();g.drawImage(si.c,sx,sy,sw2,sh2);}
g.globalAlpha=1;
}
function lvg(c){return c===4?[4,6,1,3,2,5][(now*8|0)%6]:[2,3,4,1,7][c];}
// ---------- 勇者 ----------
var GLR=[2,3,1,6,5,7];// 位ごとの光の色
function swing(){
for(var i=0;i<TW.length;i++)if(TW[i].o===H&&TW[i].to.sw!==undefined){TW.splice(i,1);i--;}
snd('swish');H.sc=!H.sc;var a0=H.sc?-2.4:0.95,a1=H.sc?0.95:-2.4;H.sw=a0;tw(H,{sw:a1},0.08,1);tw(H,{sw:-1.05},0.3,4,0.14);
var s=HS*u*H.s,f=H.flip?-1:1;FX.push({k:'arc',x:H.x+f*6*s,y:H.y-H.jy-78*s,r:74*s,a0:a0,a1:a1,f:f,t0:now,d:0.2,c:GLR[rk]});
}
function drawHero(){
var s=HS*u*H.s,w=100*s,h=140*s,img=HB[H.fr]||HB[0],R2=RANKS[rk],bob=H.fr===0?Math.sin(now*2.4)*1.2*s:0,c=GLR[rk],au=H.cos==='super'?Math.max(H.aura,1.5):H.aura,j;
g.globalAlpha=0.55*H.a;g.drawImage(SHAD,H.x-w*0.36,H.y-h*0.04,w*0.72,h*0.08);
if(au>0){g.globalCompositeOperation='lighter';g.globalAlpha=Math.min(1,au*0.6)*(0.75+0.25*Math.sin(now*9));
g.drawImage(GL[au>1?[4,6,1,3,2,5][(now*8|0)%6]:c],H.x-w*1.0,H.y-H.jy-h*1.15,w*2,h*1.3);g.globalCompositeOperation='source-over';}
if(H.hist.length>=12){g.globalCompositeOperation='lighter';for(j=lowQ?6:4;j<H.hist.length;j+=lowQ?6:4){g.globalAlpha=0.3*(1-j/18)*H.a;g.save();g.translate(H.hist[j],H.hist[j+1]);if(H.hist[j+3])g.scale(-1,1);g.drawImage(HB[H.hist[j+2]]||HB[0],-50*s,-136*s,w,h);g.restore();}g.globalCompositeOperation='source-over';}
g.globalAlpha=H.a;g.save();g.translate(H.x,H.y-H.jy+bob);if(H.flip)g.scale(-1,1);if(H.rot){g.translate(0,-60*s);g.rotate(H.rot);g.translate(0,60*s);}
g.drawImage(img,-50*s,-136*s,w,h);
var ci=cosImg(H.cos);if(ci)g.drawImage(ci,-50*s,-136*s+(H.fr===1||H.fr===2?-2*s:0),w,h);
if(H.cos==='miner'){g.globalCompositeOperation='lighter';g.globalAlpha=0.6*H.a;g.drawImage(GL[1],24*s,-136*s,130*s,30*s);g.globalCompositeOperation='source-over';g.globalAlpha=H.a;}
var run=H.fr===1||H.fr===2,a=H.sw,sx=6*s,sy=(run?-80:-78)*s,hx=sx+Math.cos(a)*22*s,hy=sy+Math.sin(a)*22*s;
g.strokeStyle=R2.arm2;g.lineWidth=8*s;g.lineCap='round';g.beginPath();g.moveTo(sx,sy);g.lineTo(hx,hy);g.stroke();
g.translate(hx,hy);g.rotate(a);
g.globalCompositeOperation='lighter';g.globalAlpha=H.a*(0.7+0.3*Math.sin(now*7));g.drawImage(SWG,-24*s,-25*s,140*s,50*s);g.globalCompositeOperation='source-over';g.globalAlpha=H.a;
g.drawImage(SWI,-14*s,-15*s,120*s,30*s);
g.fillStyle='#6a3a1a';g.beginPath();g.arc(0,0,5*s,0,TAU);g.fill();
g.restore();g.globalAlpha=1;
}
function heroTip(){var s=HS*u*H.s,a=H.sw,f=H.flip?-1:1,hx=6*s+Math.cos(a)*22*s+Math.cos(a)*104*s,hy=-78*s+Math.sin(a)*22*s+Math.sin(a)*104*s;return[H.x+f*hx,H.y-H.jy+hy];}
// ---------- ボス ----------
var BEC=[4,3,2,7,6,7,2,1];
function drawBoss(){
if(!B||B.a<=0)return;var bi=bossImg(B.id),s=u*B.s,w=240*s,i,e;
g.globalAlpha=0.6*B.a;g.drawImage(SHAD,B.x-w*0.38,B.y-w*0.04,w*0.76,w*0.08);g.globalAlpha=B.a;
g.save();g.translate(B.x,B.y);if(B.rot)g.rotate(B.rot);g.scale(1+B.sq*0.12,1-B.sq*0.12);
g.drawImage(bi.img,-120*s,-236*s,w,w);
if(B.hit>0){g.globalAlpha=B.a*Math.min(1,B.hit*7);g.drawImage(bi.wh,-120*s,-236*s,w,w);}
if(B.eye>0){g.globalCompositeOperation='lighter';g.globalAlpha=B.eye*(0.6+0.4*Math.sin(now*10));e=BOSS[B.id].e;for(i=0;i<2;i++)g.drawImage(GL[BEC[B.id]],(-120+e[i][0])*s-18*s,(-236+e[i][1])*s-18*s,36*s,36*s);g.globalCompositeOperation='source-over';}
g.restore();g.globalAlpha=1;
}
function bossDie(){if(!B)return;var b=B;B.hit=0.8;shk=1.8;vib(120);sfx('big');
for(var i=0;i<5;i++)later(i*0.11,function(){burst(b.x+(R()-0.5)*140*u*b.s,b.y-(40+R()*170)*u*b.s,16,R()<0.5?1:0,320,1.6,60);ring(b.x,b.y-110*u,1,120*u,0.4);});
later(0.55,function(){tw(b,{a:0,sq:-0.5},0.5,1);burst(b.x,b.y-110*u*b.s,40,1,420,2,80);flash('#fff',0.3,0.8);});}
// ---------- リール ----------
function digitAt(k){k=Math.round(k);return((k%9)+9)%9+1;}
function spinR(i,v){var r=RE[i];r.st='spin';r.vmax=v||16+i*0.6;}
function stopR(i,dig,d,ez){var r=RE[i],k=Math.ceil(r.p+Math.max(0.8,r.v*d/3.2));while(digitAt(k)!==dig)k++;r.p0=r.p;r.K=k;r.t0=now;r.d=d;r.ez=ez===undefined?6:ez;r.st='stopping';r.q=0;}
function nudge(i,dir,d){var r=RE[i];r.p0=r.p;r.K=Math.round(r.p)+dir;r.t0=now;r.d=d;r.ez=4;r.st='stopping';r.q=0;}
EZ.push(function(k){var c=0.9;k-=1;return 1+k*k*((c+1)*k+c);});
function tickReels(d){for(var i=0;i<3;i++){var r=RE[i],p=r.p,k;
if(r.st==='spin'){r.v+=(r.v<r.vmax?60:-40)*d;if(Math.abs(r.v-r.vmax)<1)r.v=r.vmax;r.p+=r.v*d;}
else if(r.st==='stopping'){k=(now-r.t0)/r.d;if(k>=1){r.p=r.K;r.st='stop';r.v=0;if(!r.q)sfx('reel');}else r.p=r.p0+(r.K-r.p0)*EZ[r.ez](k);}
r.sp=d>0?Math.abs(r.p-p)/d:0;if(r.st==='stopping')r.v=r.sp;}
if(RL.zen){RE[1].p=RE[2].p=RE[0].p;RE[1].sp=RE[2].sp=RE[0].sp;}}
function tileAt(i){
var ts=L.ts,x=L.cx+(i-1)*ts*1.06,y=L.ry,s=ts,re=RL.re,lay=RL.lay;
if(re>0){var rx=i===1?L.cx:L.cx+(i-1)*ts*1.2,rs=i===1?ts*1.15:ts*0.92;x+=(rx-x)*re;s+=(rs-s)*re;}
if(lay>0){var tx=L.sx+L.sw-ts*0.27-(2-i)*ts*0.46,ty=L.sy+ts*0.3,tsz=ts*0.42;x+=(tx-x)*lay;y+=(ty-y)*lay;s+=(tsz-s)*lay;}
return[x,y,s];
}
function drawReels(){
var i,t,a=RL.al,ts=L.ts;if(a<=0)return;
var p0=tileAt(0),p2=tileAt(2),pw=(p2[0]-p0[0])+p2[2]+16*u,ph=p0[2]*1.2;
g.globalAlpha=a*(0.5-0.25*RL.lay);rr(g,(p0[0]+p2[0])/2-pw/2,p0[1]-ph/2,pw,ph,12*u*(1-RL.lay*0.6));g.fillStyle='#04020c';g.fill();g.globalAlpha=1;
if(RL.win>0){g.globalCompositeOperation='lighter';for(i=0;i<3;i++){t=tileAt(i);g.globalAlpha=RL.win*(0.6+0.4*Math.sin(now*8+i));g.drawImage(GL[O&&O.seven&&!PL.up?[4,1,3,2,5][(now*6+i|0)%5]:1],t[0]-t[2]*1.1,t[1]-t[2]*1.1,t[2]*2.2,t[2]*2.2);}g.globalCompositeOperation='source-over';g.globalAlpha=1;}
else if(RL.re>0.5&&PL){g.globalCompositeOperation='lighter';g.globalAlpha=0.35+0.3*Math.sin(now*10);for(i=0;i<3;i+=2){t=tileAt(i);g.drawImage(GL[[2,3,4,1,7][scol]],t[0]-t[2],t[1]-t[2],t[2]*2,t[2]*2);}g.globalCompositeOperation='source-over';g.globalAlpha=1;}
for(i=0;i<3;i++){t=tileAt(i);var r=RE[i],p=r.p,k=Math.floor(p),f=p-k,w=t[2],h=t[2]*1.1,fast=r.sp>6,pul=RL.win>0?1+0.06*Math.sin(now*10):1;
w*=pul;h*=pul;
g.save();g.beginPath();g.rect(t[0]-w/2-6,t[1]-h/2,w+12,h);g.clip();
g.drawImage(fast?DB[digitAt(k)]:DG[digitAt(k)],t[0]-w/2,t[1]-h/2+f*h,w,h);
if(f>0.001)g.drawImage(fast?DB[digitAt(k+1)]:DG[digitAt(k+1)],t[0]-w/2,t[1]-h/2+(f-1)*h,w,h);
g.restore();}
}
// ---------- 粒 ----------
function tickPT(d){for(var i=0;i<PT.length;i++){var p=PT[i];p.l-=d;if(p.l<=0){PT[i]=PT[PT.length-1];PT.pop();i--;continue;}p.x+=p.vx*d;p.y+=p.vy*d;p.vy+=p.g*d;p.vx*=1-d*1.5;p.r+=p.vr*d;}}
function drawPT(){
var i,p,a,s;g.globalCompositeOperation='lighter';
for(i=0;i<PT.length;i++){p=PT[i];if(p.k)continue;a=p.l/p.ml;s=15*u*p.s;g.globalAlpha=a;g.drawImage(GL[p.c],p.x-s,p.y-s,2*s,2*s);}
g.globalCompositeOperation='source-over';
for(i=0;i<PT.length;i++){p=PT[i];if(!p.k)continue;a=Math.min(1,p.l/p.ml*2);s=10*u*p.s;g.globalAlpha=a;g.save();g.translate(p.x,p.y);g.rotate(p.r);g.drawImage(p.k===1?STAR:p.k===3?NOTE:ROCK,-s,-s,2*s,2*s);g.restore();}
g.globalAlpha=1;
}
// ---------- 光の筋・集中線・ランプ・たいまつ ----------
var scol=0;
function drawTorch(x,y){var f=0.8+0.2*Math.sin(now*13+x)+0.1*Math.sin(now*29),s=u,tc=6,fc='#ff8a2a';
if(torchC>=0){if(now>torchT)torchC=-1;else{tc=lvg(torchC);fc='rgb('+GC[tc]+')';s=u*1.6;}}
g.globalCompositeOperation='lighter';g.globalAlpha=0.55*f*(torchC>=0?1.6:1);g.drawImage(GL[tc],x-40*s,y-46*s,80*s,80*s);g.globalAlpha=1;g.globalCompositeOperation='source-over';
g.fillStyle=fc;g.beginPath();g.moveTo(x-5*s,y);g.quadraticCurveTo(x-6*s,y-9*s*f,x,y-16*s*f);g.quadraticCurveTo(x+6*s,y-9*s*f,x+5*s,y);g.fill();
g.fillStyle='#fff2a0';g.beginPath();g.moveTo(x-2.5*s,y);g.quadraticCurveTo(x-3*s,y-5*s,x,y-9*s*f);g.quadraticCurveTo(x+3*s,y-5*s,x+2.5*s,y);g.fill();}
function drawLamps(){
var n=LAMPS.length,i,c,a,sz=9*Math.max(0.9,u)*(phase==='act'||phase==='win'?1.35:1),t=now;g.globalCompositeOperation='lighter';
for(i=0;i<n;i++){
if(lampM===0){c=1;a=0.18+0.55*Math.max(0,Math.cos(i/n*TAU*2-t*2));}
else if(lampM===1){c=4;a=((t*8|0)%2===i%2)?0.95:0.15;}
else if(lampM===2){c=scol===4?[4,6,1,3,2,5][(i+(t*12|0))%6]:[2,3,4,1,7][scol];a=0.3+0.65*Math.max(0,Math.sin(i*0.9-t*14));}
else if(lampM===3){c=[4,6,1,3,2,5,7][(i+(t*10|0))%7];a=0.95;}
else{c=((i+(t*14|0))%2)?4:6;a=0.9;}
g.globalAlpha=a;g.drawImage(GL[c],LAMPS[i][0]-sz,LAMPS[i][1]-sz,2*sz,2*sz);}
g.globalAlpha=1;g.globalCompositeOperation='source-over';
}
// ---------- 光の剣 vs 闇の玉 ----------
function drawBeam(){
if(!beam||!B)return;var t=Math.min(1,(now-beam.t0)/beam.d),tip=heroTip(),s=u*B.s,kx=B.x-76*s,ky=B.y-148*s,p;
p=0.5+0.12*Math.sin(t*20)+0.06*Math.sin(t*47);if(t>0.72)p+=(beam.win?0.6:-0.6)*Math.pow((t-0.72)/0.28,2);p=Math.max(-0.05,Math.min(1.05,p));
var cx=tip[0]+(kx-tip[0])*p,cy=tip[1]+(ky-tip[1])*p,j=(R()-0.5)*4*u;
g.lineCap='round';
g.strokeStyle='rgba(120,30,180,.85)';g.lineWidth=30*u+j;g.beginPath();g.moveTo(kx,ky);g.lineTo(cx,cy);g.stroke();
g.strokeStyle='#1a0428';g.lineWidth=12*u;g.beginPath();g.moveTo(kx,ky);g.lineTo(cx,cy);g.stroke();
g.globalCompositeOperation='lighter';
g.strokeStyle=LVC[scol===4?3:scol];g.globalAlpha=0.7;g.lineWidth=28*u-j;g.beginPath();g.moveTo(tip[0],tip[1]);g.lineTo(cx,cy);g.stroke();
g.strokeStyle='#ffffff';g.globalAlpha=1;g.lineWidth=9*u;g.beginPath();g.moveTo(tip[0],tip[1]);g.lineTo(cx,cy);g.stroke();
var gs=(60+20*Math.sin(now*30))*u;g.drawImage(GL[0],cx-gs,cy-gs,2*gs,2*gs);g.drawImage(GL[5],kx-30*u,ky-30*u,60*u,60*u);
g.globalCompositeOperation='source-over';g.globalAlpha=1;
if(R()<0.8)burst(cx,cy,2,R()<0.5?0:5,380,0.9);shk=Math.max(shk,0.35);
}
// ---------- 1コマ描く ----------
function render(){
g.setTransform(DPR,0,0,DPR,0,0);
var D=DPR,e2=12;function fr(x,y,w,h){if(w>0&&h>0)g.drawImage(FRAME,x*D,y*D,w*D,h*D,x,y,w,h);}
fr(0,0,W,L.sy+e2);fr(0,L.sy+L.sh-e2,W,H2-L.sy-L.sh+e2);fr(0,L.sy+e2,L.sx+e2,L.sh-2*e2);fr(L.sx+L.sw-e2,L.sy+e2,W-L.sx-L.sw+e2,L.sh-2*e2);
g.save();rr(g,L.sx,L.sy,L.sw,L.sh,10);g.clip();
var ox=0,oy=0,i,f,k;if(shk>0.01){ox=(R()-0.5)*shk*12*u;oy=(R()-0.5)*shk*12*u;}
g.translate(ox,oy);
if(CAM.fr){g.translate(L.cx,L.cy);g.rotate(CAM.fr);g.translate(-L.cx,-L.cy);}
g.save();if(CAM.k!==1){g.translate(CAM.x,CAM.y);g.scale(CAM.k,CAM.k);g.translate(-CAM.x,-CAM.y);}
g.drawImage(CAVE,L.sx-CM,L.sy-CM,L.sw+2*CM,L.sh+2*CM);
drawTorch(L.sx-CM+(L.sw+2*CM)*0.07,L.sy+L.sh*(GF-0.42)-6);drawTorch(L.sx-CM+(L.sw+2*CM)*0.93,L.sy+L.sh*(GF-0.42)-6);
if(tintA>0.01){g.globalAlpha=tintA;g.fillStyle=tintC;g.fillRect(L.sx-CM,L.sy-CM,L.sw+2*CM,L.sh+2*CM);g.globalAlpha=1;}
if(rays>0.01){var rs=Math.max(L.sw,L.sh)*1.15;g.globalCompositeOperation='lighter';g.globalAlpha=rays*0.28;g.save();g.translate(L.cx,scene==='win'?L.ry:L.cy);g.rotate(now*0.4);g.drawImage(RAYS,-rs/2,-rs/2,rs,rs);g.restore();g.globalCompositeOperation='source-over';g.globalAlpha=1;}
if(dim>0.01){g.globalAlpha=dim;g.fillStyle='#000';g.fillRect(L.sx-CM,L.sy-CM,L.sw+2*CM,L.sh+2*CM);g.globalAlpha=1;}
spDrawBack();
Z.sort(zsort);
for(i=0;i<Z.length;i++)if(Z[i].y<H.y-2&&Z[i].st!==1)drawZ(Z[i]);
drawBoss();drawHero();drawMom();drawTori();
for(i=0;i<Z.length;i++)if(Z[i].y>=H.y-2||Z[i].st===1)drawZ(Z[i]);
spDrawFront();
drawBeam();drawPT();
for(i=0;i<FX.length;i++){f=FX[i];if(FXW[f.k])drawFx(f);}
g.restore();
if(speedL>0.01){var ss=Math.max(L.sw,L.sh)*1.6;g.globalAlpha=speedL*0.55;g.save();g.translate(L.cx,L.cy);g.rotate(R()*TAU);g.drawImage(SPDI,-ss/2,-ss/2,ss,ss);g.restore();g.globalAlpha=1;}
if(CAM.vg>0.01&&VIG[vigC]){g.globalCompositeOperation='lighter';g.globalAlpha=Math.min(0.9,CAM.vg*(0.65+0.45*hbP));g.drawImage(VIG[vigC],L.sx,L.sy,L.sw,L.sh);g.globalCompositeOperation='source-over';g.globalAlpha=1;}
if(CAM.lb>0.01){var lh2=L.sh*0.09*CAM.lb;g.fillStyle='#000';g.fillRect(L.sx-CM,L.sy-CM,L.sw+2*CM,lh2+CM);g.fillRect(L.sx-CM,L.sy+L.sh-lh2,L.sw+2*CM,lh2+CM);g.fillStyle='rgba(242,207,117,.75)';g.fillRect(L.sx,L.sy+lh2-1,L.sw,1.5);g.fillRect(L.sx,L.sy+L.sh-lh2,L.sw,1.5);}
drawReels();
for(i=0;i<FX.length;i++){f=FX[i];if(!FXW[f.k])drawFx(f);}
drawStageHud();
g.restore();
drawLamps();drawHud();
}
var FXW={arc:1,ring:1,line:1,pil:1,bolt:1,fall:1,chest:1,bats:1};// 液晶の 世界の中に 描くもの(ズームする)
function pl(p){g.beginPath();g.moveTo(p[0],p[1]);for(var i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke();}
function drawFx(f){
var k=(now-f.t0)/f.d,x,y,w,h,sc=1,a=1,e,j;if(k<0||k>=1)return;
if(f.k==='txt'){
x=L.cx;y=L.sy+L.sh*f.fy;
if(f.an==='pop'){e=k*f.d/0.16;sc=e<1?2.1-1.1*EZ[3](e):1;}
else if(f.an==='slam'){e=k*f.d/0.09;sc=e<1?3.2-2.2*e:1;if(e>=1&&k*f.d<0.3)x+=(R()-0.5)*8*u;}
else if(f.an==='slide'){e=k*f.d;x=e<0.14?L.sx+L.sw+f.im.w*0.6-(L.sx+L.sw+f.im.w*0.6-L.cx)*EZ[1](e/0.14):L.cx;if(k>0.86)x=L.cx-(L.cx+f.im.w)*EZ[2]((k-0.86)/0.14);}
else if(f.an==='rise'){y-=k*26*u;}
else if(f.an==='shake'){x+=Math.sin(now*70)*5*u*(1-k);y+=Math.cos(now*55)*3*u*(1-k);}
a=f.an==='rise'?Math.min(1,(1-k)*2):k>0.85&&f.an!=='slide'?(1-k)/0.15:1;
w=f.im.w*sc;h=f.im.h*sc;var mx=L.sw*0.96;if(w>mx){h*=mx/w;w=mx;}
if(f.ban!==undefined){var bw3=L.sw*Math.min(1,k*f.d/0.12),bh3=h*0.86;g.globalAlpha=a*0.88;
g.fillStyle=f.ban===4?LG(g,L.sx,0,L.sx+L.sw,0,[0,'rgba(255,58,106,.9)',0.25,'rgba(255,176,42,.9)',0.5,'rgba(58,216,122,.9)',0.75,'rgba(58,138,255,.9)',1,'rgba(176,74,255,.9)']):LG(g,0,y-bh3/2,0,y+bh3/2,[0,LVC[f.ban],0.5,'#12061c',1,LVC[f.ban]]);
g.fillRect(L.cx-bw3/2,y-bh3/2,bw3,bh3);g.fillStyle='#fff';g.fillRect(L.cx-bw3/2,y-bh3/2,bw3,2);g.fillRect(L.cx-bw3/2,y+bh3/2-2,bw3,2);
g.globalCompositeOperation='lighter';g.globalAlpha=a*(0.6+0.3*Math.sin(now*20));g.drawImage(GL[lvg(f.ban)],x-w*0.7,y-h*1.3,w*1.4,h*2.6);g.globalCompositeOperation='source-over';}
g.globalAlpha=a;g.drawImage(f.im.c,x-w/2,y-h/2,w,h);g.globalAlpha=1;
}else if(f.k==='bub'){
e=Math.min(1,k*f.d/0.12);sc=0.6+0.4*EZ[3](e);a=k>0.85?(1-k)/0.15:1;
x=f.x!==undefined?f.x:H.x+(H.flip?-1:1)*20*u;y=f.y!==undefined?f.y:H.y-H.jy-150*u;w=f.im.w*sc;h=f.im.h*sc;
x=Math.max(L.sx+w*0.1,Math.min(L.sx+L.sw-w,x));
g.globalAlpha=a;g.drawImage(f.im.c,x,y-h,w,h);g.globalAlpha=1;
}else if(f.k==='arc'){
g.globalCompositeOperation='lighter';var an=f.a0+(f.a1-f.a0)*Math.min(1,k*2.5),a0=f.a0,s0,s1;
if(f.f<0){s0=PI-a0;s1=PI-an;}else{s0=a0;s1=an;}
g.lineCap='round';g.globalAlpha=(1-k)*0.8;g.strokeStyle=LVC[0];g.strokeStyle='rgba('+GC[f.c]+',1)';g.lineWidth=f.r*0.28*(1-k*0.6);
g.beginPath();g.arc(f.x,f.y,f.r,Math.min(s0,s1),Math.max(s0,s1));g.stroke();
g.strokeStyle='#fff';g.lineWidth=f.r*0.09*(1-k);g.beginPath();g.arc(f.x,f.y,f.r*1.02,Math.min(s0,s1),Math.max(s0,s1));g.stroke();
g.globalCompositeOperation='source-over';g.globalAlpha=1;
}else if(f.k==='ring'){
g.globalCompositeOperation='lighter';g.globalAlpha=(1-k);g.strokeStyle='rgba('+GC[f.c]+',1)';g.lineWidth=10*u*(1-k)+1;g.beginPath();g.arc(f.x,f.y,f.r*(0.15+k),0,TAU);g.stroke();g.globalCompositeOperation='source-over';g.globalAlpha=1;
}else if(f.k==='line'){
g.save();g.translate(L.cx,L.cy+(f.dy||0));g.rotate(f.a);g.globalCompositeOperation='lighter';w=Math.sin(PI*Math.min(1,k*1.4))*26*u;var ln=L.sw*1.6*Math.min(1,k*4);
g.globalAlpha=0.9;g.fillStyle='rgba('+GC[f.c]+',.8)';ell(g,0,0,ln/2,w,0);g.fill();g.fillStyle='#fff';ell(g,0,0,ln/2,w*0.3,0);g.fill();g.restore();g.globalAlpha=1;
}else if(f.k==='flash'){
g.globalAlpha=f.a*(1-k);g.fillStyle=f.c;g.fillRect(L.sx-CM,L.sy-CM,L.sw+2*CM,L.sh+2*CM);g.globalAlpha=1;
}else if(f.k==='cut'){
var bh=L.sh*0.24,cy=L.sy+L.sh*0.5;e=k*f.d;var off=e<0.13?(1-EZ[1](e/0.13))*L.sw*1.3:k>0.88?-EZ[2]((k-0.88)/0.12)*L.sw*1.3:0;
g.save();g.translate(off,0);
poly(g,[L.sx-30,cy-bh/2+14*u,L.sx+L.sw+30,cy-bh/2-14*u,L.sx+L.sw+30,cy+bh/2-14*u,L.sx-30,cy+bh/2+14*u]);
g.fillStyle=f.c===4?LG(g,L.sx,0,L.sx+L.sw,0,[0,'#ff3a6a',0.25,'#ffb02a',0.5,'#3ad87a',0.75,'#3a8aff',1,'#b04aff']):LG(g,0,cy-bh/2,0,cy+bh/2,[0,LVC[f.c],0.5,'#14081e',1,LVC[f.c]]);g.fill();
g.save();g.clip();g.globalCompositeOperation='lighter';g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=3*u;
for(var q=0;q<12;q++){x=L.sx+((q*73+now*1400)%(L.sw+200))-100;g.beginPath();g.moveTo(x,cy-bh);g.lineTo(x-60*u,cy+bh);g.stroke();}
g.globalCompositeOperation='source-over';
var S=HB[0].width/100,hh=bh*1.35;if(f.who==='z'){var zi=ZI[f.zt*2],S3=zi.width/80;g.drawImage(zi,12*S3,4*S3,52*S3,54*S3,L.sx+L.sw*0.04,cy-hh*0.48,hh*52/54,hh);}else{g.drawImage(HB[0],26*S,2*S,60*S,58*S,L.sx+L.sw*0.04,cy-hh*0.48,hh*60/58,hh);var cI=cosImg(H.cos);if(cI)g.drawImage(cI,26*S,2*S,60*S,58*S,L.sx+L.sw*0.04,cy-hh*0.48,hh*60/58,hh);}
g.restore();
g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.moveTo(L.sx-30,cy-bh/2+14*u);g.lineTo(L.sx+L.sw+30,cy-bh/2-14*u);g.moveTo(L.sx-30,cy+bh/2+14*u);g.lineTo(L.sx+L.sw+30,cy+bh/2-14*u);g.stroke();
var im=txtImg(f.tx,LVS[f.c],Math.round(28*su));w=Math.min(im.w,L.sw*0.55);h=im.h*w/im.w;g.drawImage(im.c,L.sx+L.sw*0.7-w/2,cy-h/2,w,h);
g.restore();
}else if(f.k==='cutB'){
e=k*f.d;var off=e<0.12?(1-EZ[1](e/0.12)):k>0.9?-EZ[2]((k-0.9)/0.1):0;
g.save();g.translate(off*L.sw*1.2,0);
g.fillStyle=f.c===4?LG(g,L.sx,L.sy,L.sx+L.sw,L.sy+L.sh,[0,'#ff3a6a',0.25,'#ffb02a',0.5,'#3ad87a',0.75,'#3a8aff',1,'#b04aff']):LG(g,L.sx,L.sy,L.sx+L.sw,L.sy+L.sh,[0,LVC[f.c],0.42,'#12061c',0.58,'#12061c',1,LVC[f.c]]);
g.fillRect(L.sx-CM,L.sy-CM,L.sw+2*CM,L.sh+2*CM);
g.globalCompositeOperation='lighter';var ss2=Math.max(L.sw,L.sh)*1.5;g.globalAlpha=0.55;g.save();g.translate(L.sx+L.sw*0.28,L.cy);g.rotate(R()*TAU);g.drawImage(SPDI,-ss2/2,-ss2/2,ss2,ss2);g.restore();
g.globalAlpha=0.75;g.drawImage(GL[lvg(f.c)],L.sx-L.sw*0.25,L.cy-L.sw*0.75,L.sw*1.1,L.sw*1.5);g.globalCompositeOperation='source-over';g.globalAlpha=1;
var ph=Math.min(L.sh*0.6,L.sw*0.8),ix=L.sx+L.sw*0.0+(R()-0.5)*4*u,iy=L.cy-ph*0.56;
if(f.who==='boss'){var bi2=bossImg(f.bid),hb2=BOSS[f.bid].h,S4=bi2.img.width/240;g.drawImage(bi2.img,(hb2[0]-64)*S4,(hb2[1]-60)*S4,128*S4,128*S4,ix,iy,ph,ph);}
else{var S5=HB[0].width/100;g.drawImage(HB[4],26*S5,2*S5,60*S5,58*S5,ix,iy,ph*60/58,ph);var cI2=cosImg(H.cos);if(cI2)g.drawImage(cI2,26*S5,2*S5,60*S5,58*S5,ix,iy,ph*60/58,ph);}
g.strokeStyle='#fff';g.lineWidth=4*u;g.beginPath();g.moveTo(L.sx-CM,L.sy+L.sh*0.14);g.lineTo(L.sx+L.sw+CM,L.sy+L.sh*0.06);g.moveTo(L.sx-CM,L.sy+L.sh*0.94);g.lineTo(L.sx+L.sw+CM,L.sy+L.sh*0.86);g.stroke();
var im2=txtImg(f.tx,'white',Math.round(26*su)),w4=Math.min(im2.w,L.sw*0.62),h4=im2.h*w4/im2.w;g.drawImage(im2.c,L.sx+L.sw*0.64-w4/2,L.cy-ph*0.2-h4/2,w4,h4);
var e2=Math.min(1,(e-0.12)/0.12);if(e2>0){var im3=txtImg(f.sub,f.c===4?'rainbow':LVS[f.c],Math.round(40*su)),sc3=e2<1?2.4-1.4*e2:1,w5=Math.min(im3.w,L.sw*0.66)*sc3,h5=im3.h*w5/im3.w;g.drawImage(im3.c,L.sx+L.sw*0.64-w5/2+(R()-0.5)*3*u,L.cy+ph*0.14-h5/2,w5,h5);}
g.restore();
}else if(f.k==='bolt'){
a=(k<0.4?1:(1-k)/0.6)*(R()<0.25?0.35:1);g.globalCompositeOperation='lighter';g.lineJoin='round';g.lineCap='round';
g.globalAlpha=a*0.6;g.strokeStyle='rgb('+GC[lvg(f.c)]+')';g.lineWidth=11*u;pl(f.p);g.globalAlpha=a;g.strokeStyle='#fff';g.lineWidth=3*u;pl(f.p);
g.globalAlpha=a*0.8;g.drawImage(GL[lvg(f.c)],f.p[f.p.length-2]-50*u,f.p[f.p.length-1]-50*u,100*u,100*u);g.globalCompositeOperation='source-over';g.globalAlpha=1;
}else if(f.k==='pil'){
e=Math.min(1,k*f.d/0.15);a=k>0.7?(1-k)/0.3:1;w=34*u*e*(0.85+0.15*Math.sin(now*30+f.x));g.globalCompositeOperation='lighter';g.globalAlpha=a*0.85;
g.drawImage(GL[lvg(f.c)],f.x-w,L.sy-CM,w*2,L.sh+2*CM);g.globalAlpha=a;g.drawImage(GL[0],f.x-w*0.35,L.sy-CM,w*0.7,L.sh+2*CM);g.globalCompositeOperation='source-over';g.globalAlpha=1;
}else if(f.k==='crack'){
a=k<0.8?1:(1-k)/0.2;g.lineCap='round';g.lineJoin='round';g.globalCompositeOperation='lighter';g.globalAlpha=a*0.85;g.strokeStyle='rgb('+GC[lvg(f.c)]+')';g.lineWidth=6*u;for(j=0;j<f.ln.length;j++)pl(f.ln[j]);
g.drawImage(GL[lvg(f.c)],f.x-60*u,f.y-60*u,120*u,120*u);g.globalCompositeOperation='source-over';g.globalAlpha=a;g.strokeStyle='#fff';g.lineWidth=1.8*u;for(j=0;j<f.ln.length;j++)pl(f.ln[j]);g.globalAlpha=1;
}else if(f.k==='chest'){
e=Math.min(1,k*f.d/0.25);var cs=72*u*(0.4+0.6*EZ[3](e)),cx2=f.x,cy2=L.gy-cs*0.45-(k<0.7?Math.abs(Math.sin(now*9))*6*u:0),op=k>0.25&&k<0.85?Math.max(0,Math.sin(now*14)):0;
a=k>0.88?(1-k)/0.12:1;
if(f.c>=2){g.globalCompositeOperation='lighter';g.globalAlpha=a*0.7;g.drawImage(GL[lvg(f.c)],cx2-cs,cy2-cs,cs*2,cs*2);g.globalCompositeOperation='source-over';}
g.globalAlpha=a;g.drawImage(ITEM[1],cx2-cs/2,cy2-cs/2-op*5*u,cs,cs);
g.fillStyle='#fff';circ(g,cx2-cs*0.15,cy2+cs*0.1,cs*0.075);g.fill();circ(g,cx2+cs*0.15,cy2+cs*0.1,cs*0.075);g.fill();g.fillStyle='#1a1a1a';circ(g,cx2-cs*0.17,cy2+cs*0.11,cs*0.035);g.fill();circ(g,cx2+cs*0.13,cy2+cs*0.11,cs*0.035);g.fill();
g.fillStyle='#3a0a0a';ell(g,cx2,cy2+cs*0.3,cs*0.13,cs*0.02+op*cs*0.07,0);g.fill();g.globalAlpha=1;
}else if(f.k==='fall'){
var tt=k*f.d,y0=L.sy-30*u,yl=L.gy-78*u,G=2600*u,yy=y0+0.5*G*tt*tt,tb=Math.sqrt(2*(yl-y0)/G);if(tt>tb){var t2=tt-tb;yy=yl-Math.max(0,300*u*t2-0.5*G*t2*t2);x=f.x+t2*90*u;}else x=f.x;
a=k>0.85?(1-k)/0.15:1;g.globalAlpha=a;fallObj(f.c,x,yy,26*u,tt);g.globalAlpha=1;
}else if(f.k==='bats'){
var tt2=k*f.d,P2=[];a=k>0.85?(1-k)/0.15:1;g.globalAlpha=a;g.fillStyle='#1a0e26';
for(j=0;j<f.b.length;j++){var bt=f.b[j],bx2=bt.x+bt.vx*u*tt2,by2=bt.y+Math.sin(tt2*6+bt.ph)*14*u,fl2=Math.sin(tt2*28+bt.ph),q=bt.s*u;P2.push(bx2,by2,q);
g.beginPath();g.moveTo(bx2-15*q,by2-fl2*9*q);g.quadraticCurveTo(bx2-6*q,by2-2*q,bx2,by2);g.quadraticCurveTo(bx2+6*q,by2-2*q,bx2+15*q,by2-fl2*9*q);g.quadraticCurveTo(bx2+7*q,by2+5*q,bx2,by2+4*q);g.quadraticCurveTo(bx2-7*q,by2+5*q,bx2-15*q,by2-fl2*9*q);g.fill();circ(g,bx2,by2-1*q,3.6*q);g.fill();}
g.globalCompositeOperation='lighter';var ec=GL[lvg(f.c)];for(j=0;j<P2.length;j+=3)g.drawImage(ec,P2[j]-6*P2[j+2],P2[j+1]-7*P2[j+2],12*P2[j+2],12*P2[j+2]);g.globalCompositeOperation='source-over';g.globalAlpha=1;
}else if(f.k==='item'){
a=k>0.8?(1-k)/0.2:1;e=Math.min(1,k*f.d/0.15);y=L.sy+L.sh*0.66-k*22*u;var is=44*u*(0.6+0.4*EZ[3](e));
g.globalAlpha=a;w=f.im.w;h=f.im.h;var tot=is+w;x=L.cx-tot/2;g.drawImage(ITEM[f.i],x,y-is/2,is,is);g.drawImage(f.im.c,x+is,y-h/2,w,h);g.globalAlpha=1;
}
}
// ---------- 液晶の中の 文字(のこり体数・ボスの体力・結果) ----------
function hudText(t,x,y,size,col,al){g.font='900 '+size+'px '+SANS;g.textAlign=al||'center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=size*0.28;g.strokeStyle='#120818';g.strokeText(t,x,y);g.fillStyle=col;g.fillText(t,x,y);}
function drawStageHud(){
var fs=Math.round(15*su),x,y,w;
if(G2&&scene==='gun'){var left=G2.N-G2.k,k=Math.min(1,Math.max(0,(now-G2.t0)/G2.dur));
hudText('のこり',L.sx+12*u,L.sy+20*u,Math.round(14*su),'#d8ffd8','left');hudText(left+'体',L.sx+12*u,L.sy+48*u,Math.round(32*su),left<=3?'#ff6a6a':'#ffffff','left');
w=L.sw*0.5;x=L.sx+12*u;y=L.sy+72*u;rr(g,x,y,w,9*u,4*u);g.fillStyle='rgba(0,0,0,.6)';g.fill();rr(g,x,y,Math.max(2,w*(1-k)),9*u,4*u);g.fillStyle=k>0.75?'#ff4a5a':'#5af08a';g.fill();}
if(B&&(scene==='boss'||scene==='fin')&&B.a>0.3&&B.hp!==undefined){w=L.sw*0.52;x=L.sx+12*u;y=L.sy+14*u;
hudText(BOSS[B.id].n,x,y+8*u,Math.round(13*su),'#ffd8f0','left');rr(g,x,y+20*u,w,10*u,5*u);g.fillStyle='rgba(0,0,0,.6)';g.fill();rr(g,x,y+20*u,Math.max(2,w*B.hp),10*u,5*u);g.fillStyle=LG(g,x,0,x+w,0,[0,'#ff3a5a',1,'#ffb03a']);g.fill();g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=1;rr(g,x,y+20*u,w,10*u,5*u);g.stroke();}
if(rush&&(scene==='rush')){
hudText('無双ラッシュ '+(rush.i+1)+'セット目',L.sx+12*u,L.sy+18*u,Math.round(13*su),'#ffd0a0','left');
hudText('撃破 '+rush.k+'体',L.sx+12*u,L.sy+48*u,Math.round(30*su),'#ffffff','left');
hudText('+'+fmt(rush.k*curM)+'枚',L.sx+14*u,L.sy+78*u,Math.round(18*su),'#ffe066','left');
if(rush.boost>1)hudText('連打!',L.cx,L.sy+L.sh*0.62,Math.round((22+rush.boost)*su),'#ff8a3a');}
if(push){var pk=(now-push.t0),pr=(40+4*Math.sin(now*18))*u*Math.max(0.9,Math.min(1.3,su)),px=L.cx,py=L.sy+L.sh*0.62,rem=Math.max(0,(push.end-now)/(push.end-push.t0));
g.globalCompositeOperation='lighter';g.globalAlpha=0.7;g.drawImage(GL[[2,3,4,1,7][push.col]],px-pr*2.2,py-pr*2.2,pr*4.4,pr*4.4);g.globalCompositeOperation='source-over';g.globalAlpha=1;
g.fillStyle=push.col===4?LG(g,px-pr,0,px+pr,0,[0,'#ff3a6a',0.33,'#ffd23a',0.66,'#3ad87a',1,'#3a8aff']):RG(g,px-pr*0.3,py-pr*0.4,2,px,py,pr,[0,'#ffffff',0.3,LVC[push.col],1,'#1a0a1a']);circ(g,px,py,pr);g.fill();
g.lineWidth=5*u;g.strokeStyle='#fff';circ(g,px,py,pr);g.stroke();
g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=4*u;g.beginPath();g.arc(px,py,pr+9*u,-PI/2,-PI/2+TAU*rem);g.stroke();
hudText('PUSH',px,py+1,Math.round(pr*0.55),'#ffffff');}
if(res&&phase==='result'&&res.sets){var cw=Math.min(L.sw*0.86,330*su),ch=Math.min(L.sh*0.72,250*su),cx=L.cx-cw/2,cy=L.cy-ch/2,e=Math.min(1,(now-res.t0)/0.25);
g.globalAlpha=e;rr(g,cx,cy,cw,ch,16*u);g.fillStyle='rgba(16,6,26,.92)';g.fill();g.lineWidth=3;g.strokeStyle='#f2cf75';g.stroke();
var lh=ch/7;hudText('ラッシュ 終了',L.cx,cy+lh*0.8,Math.round(20*su),'#ffd23a');
hudText(res.sets+' 連チャン',L.cx,cy+lh*1.9,Math.round(26*su),'#ffffff');
hudText('撃破 '+fmt(res.kills)+'体',L.cx,cy+lh*2.9,Math.round(17*su),'#d8ffd8');
hudText('獲得 +'+fmt(res.tot)+'枚',L.cx,cy+lh*3.9,Math.round(24*su),'#ffe066');
var R2=RANKS[rk],nx=RANKS[rk+1];hudText(R2.n+'('+R2.sw+')',L.cx,cy+lh*5,Math.round(13*su),'#c8b0ff');
if(nx){w=cw*0.7;x=L.cx-w/2;y=cy+lh*5.6;rr(g,x,y,w,8*u,4*u);g.fillStyle='rgba(255,255,255,.15)';g.fill();rr(g,x,y,Math.max(2,w*Math.min(1,(st.kills-R2.need)/(nx.need-R2.need))),8*u,4*u);g.fillStyle='#b47aff';g.fill();}
hudText('タッチで つぎへ',L.cx,cy+lh*6.45,Math.round(12*su),'#a898c0');g.globalAlpha=1;}
}
function drawHud(){
var iy=L.iy,ih=L.ih,tw2=W-12-8,b1=tw2*0.27,b2=tw2*0.44,x0=6,fs=Math.max(11,Math.min(14,ih*0.16)),y1=iy+ih*0.36,y2=iy+ih*0.7,cx;
cx=x0+b1/2;
if(rush){hudText('無双ラッシュ',cx,y1,fs,'#ffb06a');hudText('継続率 '+(rush.seven?80:50)+'%',cx,y2,Math.round(fs*1.1),'#ffffff');}
else{hudText('大当たり',cx,y1,fs,'#c8b890');hudText(fmt(st.hits)+'回',cx,y2,Math.round(fs*1.15),'#ffffff');}
cx=x0+b1+4+b2/2;
if(won>0&&(phase==='win'||phase==='rush'||phase==='battle'||phase==='result')){hudText('獲得',cx,y1,fs,'#ffd23a');hudText('+'+fmt(won)+'枚',cx,y2,Math.round(fs*1.5),'#ffe066');}
else{hudText(msg,cx,msg2?y1:iy+ih*0.5,Math.round(fs*(msg2?1.1:1.25)),'#ffe9a8');if(msg2)hudText(msg2,cx,y2,Math.round(fs*0.9),'#c8c0e0');}
cx=x0+b1+b2+8+b1/2;var R2=RANKS[rk],nx=RANKS[rk+1],bw=b1*0.78;
hudText(R2.n,cx,iy+ih*0.27,Math.round(fs*0.95),'#d8c0ff');
rr(g,cx-bw/2,iy+ih*0.46,bw,7,3.5);g.fillStyle='rgba(255,255,255,.14)';g.fill();
rr(g,cx-bw/2,iy+ih*0.46,Math.max(2,bw*(nx?Math.min(1,(st.kills-R2.need)/(nx.need-R2.need)):1)),7,3.5);g.fillStyle=LVC[[0,1,3,2,4,4][rk]];g.fill();
hudText('撃破 '+fmt(st.kills),cx,iy+ih*0.76,Math.round(fs*0.9),'#ffffff');
}
// ---------- まわす ----------
function startSpin(){
if(dead||phase!=='idle')return;
var m;
if(freeM){m=freeM;freeM=0;}
else{m=BETS[st.bet];if(!ctx.spend(3*m)){msg='メダルが たりません';msg2='';ctx.toast('メダルが たりません。少し休むと すこし もどります');auto=false;updBtns();sfx('lose');return;}}
curM=m;st.spins++;
var df=force,fs2=force.replace(/miss$/,'');if(SPN[fs2])df=force!==fs2?'normal':'normalhit';else if(force.indexOf('rv_')===0)df='normalhit';else if(force.indexOf('yk_')===0)df='miss';
O=decide(R,st.since,df);PL=plan(R,O,force);force='';
if(O.k==='hit'){st.since=0;due=sum(O.sets)*m;jpDue=O.jp;}
else{st.since++;due=O.k==='pot'?POT*m:O.k==='box'?BOX*m:0;if(O.k==='rep')freeM=m;}
scol=PL.col;phase='spin';msg='';msg2='';won=0;sfx('spin');
for(var i=0;i<3;i++)spinR(i);
lampM=0;stopOK=!PL.yk.length&&!PL.reach;
save();updBtns();
if(PL.reach==='zen'){zenGo();return;}
var t=yokoku();
later(t,function(){stopR(0,PL.d[0],0.3);});
later(t+0.3,function(){stopR(2,PL.d[2],0.3);});
later(t+0.66,afterLR);
}
function stopReq(){
if(!stopOK||phase!=='spin')return;stopOK=false;timers=[];sfx('stop');
stopR(0,PL.d[0],0.16);later(0.1,function(){stopR(2,PL.d[2],0.16);});later(0.2,function(){stopR(1,PL.d[1],0.16);});later(0.42,finishSpin);
}
var YD={serif:0.9,horde:1.4,quake:1.0,slash:0.8,cut:1.3,kanban:1.5,fall:1.2,sneeze:1.5,talk:1.4,crack:1.2,chorus:1.6,bat:1.2,torch:1.1,cutz:1.3};
var KANB=['よろしく〜','がんばって〜','チャンス!','激アツ!','虹色 確定!'],TALK=['…ぐう','あけて〜','なにか 入ってるよ','アツいよ!','虹色の おたから!'],CUTZ=['ウガー','ウガガー!','ウゴゴゴ!!','ウガァァァ!!!','ウ…ウガ〜♪'];
var SERIF=[['ん…?','なにか いる…'],['気配が する…','くるぞ…!'],['ここは 通さない!','いくぞ!'],['光よ、力を!','ぜったい 勝つ!'],['無双の 時間だ!!']];
var CUTT=['いくぞ!','みんなを 守る!','光の剣よ!','うおおお!','無双の 時間だ!!'];
function yokoku(){var at=0.2,i;for(i=0;i<PL.yk.length;i++){(function(y,t){later(t,function(){doYk(y[0],y[1]);});})(PL.yk[i],at);at+=YD[PL.yk[i][0]];}return Math.max(0.8,at+0.1);}
function doYk(k,c){
var i;see('y_'+k+(k==='cut'?c:''));
if(k==='serif'){var a=SERIF[c];bub(a[Math.floor(R()*a.length)],c,1.2);sfx('click');}
else if(k==='horde'){var n=[9,13,18,24,32][c];for(i=0;i<n;i++){var z=addZ(L.sx+L.sw+20*u+R()*L.sw*0.6,L.gy-R()*L.sh*0.1,c===4&&i%3===0?4:rz(),0.75+R()*0.3,-(170+R()*90));z.tg=1;z.au=c;}
big('ゾンビの 群れだ!',LVS[c],26,'slide',1.35,0.2);shk=0.6;snd('groan');snd('rumble',0.6);vib(20);}
else if(k==='quake'){shk=1.4+c*0.25;for(var j=0;j<16;j++)part(L.sx+R()*L.sw,L.sy-10*u,(R()-0.5)*40*u,R()*100*u,1.2,0.6+R()*0.9,0,700*u,2);big('ゴゴゴゴ…',LVS[c],30,'shake',1.0,0.22);snd('rumble');vib(80);}
else if(k==='slash'){swing();FX.push({k:'line',a:-0.32,t0:now,d:0.5,c:GLR[rk]});flash('#fff',0.25,0.55);snd('kira');pillars(1,3,0.7);big('キラーン!','gold',28,'slam',0.7,0.62,'b');}
else if(k==='cut'){FX.push({k:'cut',c:c,t0:now,d:1.25,tx:CUTT[c]});snd('whoosh');sfx(c>=3?'win':'tease');vib(c>=3?60:20);}
else if(k==='kanban'){var zk=addZ(L.sx+L.sw+30*u,L.gy-R()*L.sh*0.03,rz(),0.95,-(L.sw/u)/1.35);zk.tg=1;zk.sign=txtImg(KANB[c],LVS[c],Math.round(17*su),'b');zk.au=c>=2?c:-1;snd('groan');}
else if(k==='fall'){var fx=L.sx+L.sw*(0.45+R()*0.2),zf=addZ(fx,L.gy,rz(),0.9,0),y0=L.sy-30*u,tb=Math.sqrt(2*(L.gy-78*u-y0)/(2600*u));zf.tg=1;FX.push({k:'fall',c:c,x:fx,t0:now,d:1.15});snd('whoosh');
later(tb,function(){snd(c>=3?'kira':'pan');shk=0.8+c*0.2;stars(fx,L.gy-90*u,4+c);tw(zf,{rot:1.5,a:0.02},0.45,1,0.25);big(c===1?'ポコッ!':'ゴーン!',LVS[c],32,'slam',0.8,0.3);if(c>=2)flash(LVC[c],0.2,0.4);});}
else if(k==='sneeze'){for(i=0;i<4;i++){var zs=addZ(L.sx+L.sw*(0.5+i*0.12),L.gy-R()*L.sh*0.04,rz(),0.85,-20);zs.tg=1;}
bub('ハ… ハ…',c,0.8);tw(H,{rot:-0.25},0.5,4);snd('sneeze');
later(0.75,function(){tw(H,{rot:0.15},0.08,1);tw(H,{rot:0},0.2,2,0.1);big('ハックション!!',LVS[c],34,'shake',0.9,0.4);shk=0.8+c*0.2;var j,z;for(j=0;j<Z.length;j++){z=Z[j];if(z.st===0){z.st=1;z.vx=380+R()*200;z.vy=-(200+R()*200);z.vr=6;z.dir=-1;}}for(j=0;j<(lowQ?8:14);j++)part(H.x+30*u,H.y-110*u,(300+R()*300)*u,(R()-0.5)*120*u,0.6,1.2,0,0);});}
else if(k==='talk'){var cx3=L.sx+L.sw*0.62;FX.push({k:'chest',c:c,x:cx3,t0:now,d:1.4});snd('pop');later(0.35,function(){bub(TALK[c],c,1.0,cx3-20*u,L.gy-80*u);snd('pop');if(c>=2)snd('kira');});}
else if(k==='crack'){var cx4=L.sx+L.sw*(0.35+R()*0.3),cy4=L.sy+L.sh*(0.3+R()*0.25),ln=[],j2,m2;for(j2=0;j2<9;j2++){var an=j2/9*TAU+R()*0.4,pp=[cx4,cy4],r2=0;for(m2=0;m2<4;m2++){r2+=(20+R()*40)*u;pp.push(cx4+Math.cos(an+(R()-0.5)*0.5)*r2,cy4+Math.sin(an+(R()-0.5)*0.5)*r2);}ln.push(pp);}
FX.push({k:'crack',c:c,ln:ln,x:cx4,y:cy4,t0:now,d:1.2});snd('glass');shk=1+c*0.2;vib(40);big('ピキッ…!',LVS[c],30,'pop',0.9,0.7);}
else if(k==='chorus'){for(i=0;i<5;i++){var zc=addZ(L.sx+L.sw*(0.42+i*0.12),L.gy-(i%2)*L.sh*0.02,rz(),0.82,0);zc.tg=5;zc.a=0.02;tw(zc,{a:1},0.2,1,i*0.06);(function(z){later(1.35,function(){tw(z,{a:0.005},0.25,1);});})(zc);}
snd('sing',c);big('♪ ア〜〜〜 ♪',LVS[c],24,'rise',1.5,0.3);for(i=0;i<(lowQ?6:10);i++)later(i*0.12,function(){part(L.sx+L.sw*(0.42+R()*0.5),L.gy-80*u,(R()-0.5)*40*u,-(50+R()*40)*u,1.1,1,0,0,3);});}
else if(k==='bat'){var nb=(lowQ?9:16)+c*2,bb=[];for(i=0;i<nb;i++)bb.push({x:L.sx+L.sw+20*u+R()*L.sw*0.5,y:L.sy+L.sh*(0.1+R()*0.55),vx:-(380+R()*260),ph:R()*TAU,s:0.7+R()*0.6});FX.push({k:'bats',b:bb,c:c,t0:now,d:1.6});snd('bat');big('バサバサッ!',LVS[c],26,'slide',1.2,0.22);}
else if(k==='torch'){torchC=c;torchT=now+1.4;snd('kira');flash(LVC[c],0.25,0.35);big('たいまつが…!',LVS[c],26,'pop',1.0,0.3);if(c>=3){lampM=3;later(1.1,function(){if(phase==='spin')lampM=0;});}}
else if(k==='cutz'){FX.push({k:'cut',c:c,t0:now,d:1.25,tx:CUTZ[c],who:'z',zt:rz()});snd('groan');snd('whoosh');vib(c>=3?60:20);}
}
function afterLR(){if(PL.reach)reachGo();else{stopR(1,PL.d[1],0.3);later(0.4,finishSpin);}}
function finishSpin(){
var k=O.k,m=curM;
if(k==='pot'){pay(POT*m);item(0,'ポーション +'+POT*m+'枚');msg='ポーション!';msg2='+'+POT*m+'枚';sfx('win');}
else if(k==='box'){pay(BOX*m);item(1,'宝箱 +'+BOX*m+'枚');msg='宝箱!';msg2='+'+BOX*m+'枚';sfx('win');vib(20);}
else if(k==='rep'){item(2,'リプレイ');msg='リプレイ!';msg2='つぎの1回は 無料';sfx('coin');}
else{msg=PL.reach?'おしい!':auto?'オート中':'スピンを おしてね';msg2='';}
phase='idle';lampM=0;save();updBtns();
if(auto)later(k==='miss'&&!PL.reach?0.35:0.8,function(){if(auto&&phase==='idle')startSpin();});
}
function pay(n){n=Math.floor(Math.min(n,due));if(n<=0)return;due-=n;won+=n;ctx.pay(n,'地底無双');}
// ---------- 全回転 ----------
function zenGo(){
see('zen');phase='act';updBtns();RL.zen=1;var n=PL.rn;RE[0].vmax=5;
flash('#fff',0.4,0.9);big('全回転!!','rainbow',46,'slam',2.2,0.72).ban=4;sfx('big');snd('jaan');snd('thunder');bolts(4,4);pillars(lowQ?3:6,4,2.2);vib(150);lampM=3;rays=1;speedL=0.5;H.aura=2;H.cos='super';
later(2.4,function(){RL.zen=0;for(var i=0;i<3;i++){RE[i].p=RE[0].p;stopR(i,n,0.5);RE[i].q=i>0?1:0;}});
later(3.0,function(){speedL=0;winGo();});
}
// ---------- リーチ ----------
function reachGo(){
phase='act';sfx('tease');vib(30);msg='リーチ!';lampM=1;updBtns();
tw(RL,{re:1},0.3,1);var c0=PL.reach==='n'?PL.col:Math.min(1,PL.col);
big('リーチ!',LVS[c0],46,'slam',1.1,0.7).ban=c0;flash(LVC[c0],0.22,0.4);slow(0.5,0.25);snd('whoosh');if(c0>=1)bolt(L.sx+L.sw*0.2,L.sy,L.sx+L.sw*0.3,L.gy,c0);
hb=1;hbT=0.35;vigC=c0;tw(CAM,{lb:1,vg:0.3+c0*0.12,k:1.08,x:L.cx,y:L.gy-60*u},0.45,1);
spinR(1,PL.path.length?7:5);
var z=addZ(L.sx+L.sw+40*u,L.gy,rz(),1,-40);z.tg=2;G2=null;
H.fr=0;
see('r_n');
if(PL.path.length)later(1.6,develop);else later(0.6,normalEnd);
}
function normalEnd(){
var hit=O.k==='hit',v=PL.end,rn=PL.rn,z=null,i;
for(i=0;i<Z.length;i++)if(Z[i].tg===2)z=Z[i];
function fin(win){later(0.1,function(){if(win){if(z){swing();killZ(z,1,1.2);}later(0.4,winGo);}else{if(z){z.vx=50;z.dir=1;bub('へへーん',0,1,z.x-20*u,z.y-90*u);snd('boing');}missEnd();}});}
snd('roll',3.0);
if(hit){if(v===0){stopR(1,rn,3.2,5);later(3.25,function(){fin(true);});}
else{stopR(1,(rn+7)%9+1,3.0,5);later(3.5,function(){sfx('tease');nudge(1,1,0.4);});later(4.0,function(){fin(true);});}}
else{if(v===2){PL.d[1]=rn%9+1;stopR(1,rn,3.0,5);RE[1].q=1;later(3.45,function(){sfx('lose');nudge(1,1,0.35);bub('ああっ…!',1,1);});later(3.9,function(){fin(false);});}
else{stopR(1,PL.d[1],3.2,5);later(3.3,function(){fin(false);});}}
}
function develop(){
var nx=PL.path.shift(),lastS=!PL.path.length,c=lastS?PL.col:Math.max(0,Math.min(2,PL.col-1));
scol=c;lampM=2;flash('#fff',0.35,0.95);shk=1.6;snd('jaan');vib(40);speedL=1;bolts(2,c);vigC=c;tw(CAM,{vg:0.3+c*0.12,k:1},0.3,1);
var ttl=nx==='gun'?'群れ突破リーチ':nx==='boss'?'大ボス戦リーチ':nx==='fin'?'最終決戦':SPN[nx]+'リーチ',bid=nx==='boss'?PL.boss:nx==='fin'?3:nx==='cook'?4:nx==='janken'?7:-1;
FX.push({k:'cutB',c:c,tx:ttl,sub:lastS?HEAT[c]:'さらに 発展!!',who:bid>=0?'boss':'hero',bid:bid,t0:now,d:1.25});
tw(RL,{lay:1,re:0},0.4,1);later(0.5,function(){speedL=0;});
later(1.25,function(){if(nx==='gun')gunScene(lastS,c);else if(nx==='boss')bossScene({id:PL.boss,win:O.k==='hit'&&!PL.rev,battle:false,last:lastS,col:c});else if(nx==='fin')finScene(c);else spGo(nx,c);});
}
function clearZ(){Z.length=0;}
function homeH(){H.x=L.sx+L.sw*0.2;H.y=L.gy;H.jy=0;H.rot=0;H.fr=0;H.flip=false;H.s=1;H.a=1;}
// 群れ突破リーチ
function gunScene(last,c){
scene='gun';clearZ();tintC='#04301a';tintA=0.3;homeH();H.fr=1;H.cos='band';
var hit=O.k==='hit',N=last?30:20,rem=last&&!hit?1+Math.floor(R()*3):0,dur=last?5:3;
G2={N:N,k:0,tgt:N-rem,rem:rem,t0:now+0.7,dur:dur,last:last,sp:0};see('r_gun');H.gh=dur+0.8;
big('群れ突破リーチ',LVS[c],32,'pop',1.5,0.32);big('ゾンビ '+N+'体を たおせ!','white',18,'rise',1.6,0.46,'b');
for(var i=0;i<8;i++)addZ(L.sx+L.sw*(0.55+i*0.08),L.gy-R()*L.sh*0.1,rz(),0.85+R()*0.2,-(60+R()*40)).tg=3;
later(0.7+dur,gunEnd);
}
function gunTick(d){
if(!G2||scene!=='gun')return;
if(walkN()<9){addZ(L.sx+L.sw+30*u+R()*40*u,L.gy-R()*L.sh*0.1,rz(),0.85+R()*0.2,-(70+R()*50)).tg=3;}
var k=Math.min(1,Math.max(0,(now-G2.t0)/G2.dur)),want=Math.floor(G2.tgt*(1-Math.pow(1-k,1.7)));
while(G2.k<want){G2.k++;st.kills++;var z=nearZ(H.x);if(z){if(z.x-H.x>100*u)tw(H,{x:Math.min(z.x-70*u,L.sx+L.sw*0.5)},0.1,1);swing();killZ(z,1,1);}}
if(now-G2.t0>0&&H.fr!==3)H.fr=((now*8)|0)%2+1;
}
function gunEnd(){
if(!G2)return;var hit=O.k==='hit',i,z;
if(!G2.last){G2=null;H.fr=0;develop();return;}
if(hit){for(i=0;i<Z.length;i++)if(Z[i].st===0)killZ(Z[i],1,1.3);G2.k=G2.N;H.fr=0;big('突破!!','gold',46,'slam',1.2,0.42).ban=G2.last?scol:3;flash('#fff',0.3,0.8);shk=1.4;sfx('win');snd('cheer');bolts(2,3);pillars(lowQ?3:5,3,1.0);vib(80);later(1.0,resultHit);return;}
H.fr=0;var v=PL.end;
if(v===1){big(G2.rem===1?'あと 1体…!':'時間切れ…','blue',30,'pop',1.4,0.36);z=nearZ(H.x);
if(z){z.vx=260;z.dir=1;z.tg=0;later(0.2,function(){swing();bub('まてー!',1,1);});}later(1.6,missEnd);}
else if(v===2){big('時間切れ…','blue',30,'pop',1.4,0.36);tw(H,{rot:-1.5},0.25,1);H.fr=3;stars(H.x,H.y-120*u,5);snd('zuko');
for(i=0;i<Z.length;i++)if(Z[i].st===0){Z[i].vx=-120;Z[i].tg=0;}later(0.5,function(){bub('いたた…',0,1.1);});later(1.8,missEnd);}
else{big(G2.rem===1?'あと 1体…!':'時間切れ…','blue',30,'pop',1.4,0.36);var n=0;sfx('lose');
for(i=0;i<Z.length&&n<9;i++){z=Z[i];if(z.st!==0)continue;z.st=2;tw(z,{x:H.x+(R()-0.5)*30*u,y:H.y-n*14*u},0.32,1,n*0.04);n++;}
later(1.0,function(){for(var j=0;j<Z.length;j++)if(Z[j].st===2)fling(Z[j]);H.fr=3;stars(H.x,H.y-120*u,6);shk=0.8;});later(1.9,missEnd);}
}
// 大ボス戦リーチ・継続バトル
function bossScene(o2){
scene='boss';clearZ();tintC='#1a0030';tintA=0.38;homeH();res=o2;scol=o2.col;lampM=2;
B={id:o2.id,x:L.sx+L.sw*(L.land?0.7:0.72),y:L.sy-80*u,s:L.land?1.05:0.95,a:1,sq:0,hit:0,rot:0,eye:0,hp:1};B.hx=B.x;
if(!o2.battle){see('r_boss');}st.bs[o2.id]++;
tw(B,{y:L.gy},0.35,2);
later(0.36,function(){shk=1.8;snd('rumble');snd('groan');vib(50);rocks(B.x,L.gy,12);B.sq=1;tw(B,{sq:0},0.45,3);B.eye=1;if(o2.col>=2)bolts(2,o2.col);});
later(0.6,function(){big(BOSS[o2.id].n,'purple',26,'slide',1.6,0.3);big(o2.battle?'継続バトル!':'大ボス戦リーチ',LVS[o2.col],22,'pop',1.6,0.42,'b');});
later(1.8,function(){dashHit();});
later(2.75,function(){bossAtk();});
later(3.65,function(){clash();});
if(o2.last)later(4.45,function(){pushStart(o2.col,2.4,bossFinish);});
else later(4.45,function(){swing();B.hit=0.2;B.hp=0.55;burst(B.x-40*u,B.y-120*u,14,1,260,1.3);bub('まだまだ…!',2,1,B.x-60*u,B.y-200*u*B.s);later(0.8,function(){B.eye=0;develop();});});
}
function dashHit(){if(!B)return;var bx=B.x-100*u*B.s;H.fr=1;tw(H,{x:bx},0.14,1);
later(0.14,function(){if(!B)return;H.fr=0;swing();B.hit=0.2;B.hp=Math.max(0.3,B.hp-0.18);burst(B.x-50*u,B.y-110*u*B.s,16,1,280,1.3);ring(B.x-50*u,B.y-110*u*B.s,0,60*u,0.3);shk=0.9;sfx('ball');vib(15);
B.sq=-0.6;tw(B,{sq:0},0.3,3);tw(H,{x:L.sx+L.sw*0.2},0.3,1,0.15);});}
function bossAtk(){if(!B)return;var id=B.id;tw(B,{x:B.hx-46*u},0.14,2);tw(B,{x:B.hx},0.3,1,0.25);
later(0.14,function(){if(!B)return;shk=1.1;sfx('drop');ring(H.x+40*u,L.gy,id===1?3:id===3?5:4,140*u,0.45);
if(id===1)for(var i=0;i<8;i++)part(B.x-90*u,B.y-120*u*B.s,-(200+R()*200)*u,(R()-0.5)*80*u,0.8,1.6,5,0);
else if(id===2)rocks(H.x+60*u,L.gy,10);else burst(B.x-70*u,B.y-130*u,10,[4,5,2,5,6,7,2,1][id],200,1.2);
big(['ドスン!','ガオー!','ゴゴン!','ドロドロ〜!','グツグツ!','ヌルル〜ン!','クルクル〜!','フンッ!'][id],'red',24,'shake',0.7,0.56,'b');snd('boom',0.6);});
tw(H,{jy:70*u},0.2,1,0.05);tw(H,{jy:0},0.25,2,0.3);}
function clash(){if(!B)return;tw(H,{x:L.sx+L.sw*0.4},0.12,1);tw(B,{x:B.hx-34*u},0.12,1);
later(0.12,function(){if(!B)return;var mx=(H.x+B.x)/2;swing();burst(mx,L.gy-100*u,22,1,360,1.2);burst(mx,L.gy-100*u,8,0,200,1.8);flash('#fff',0.15,0.6);big('キィン!','white',26,'pop',0.6,0.4,'b');sfx('stop');shk=1;B.hp=Math.max(0.25,B.hp-0.08);
tw(H,{x:L.sx+L.sw*0.2},0.3,1,0.08);tw(B,{x:B.hx},0.3,1,0.08);});}
function pushStart(col,to,cb,tx){push={col:col,end:now+to,cb:cb,t0:now};big(tx||'ボタンを おせ!',LVS[col],30,'pop',to+0.1,0.3,'b','push');updBtns();sfx('tease');snd('roll',to);vib(30);see('btn'+col);if(col>=3)pillars(2,col,to);}
function pressPush(){if(!push)return;var cb=push.cb,c=push.col;push=null;killTag('push');updBtns();sfx('stop');snd('jaan');vib(60);flash(c>=2?LVC[c]:'#fff',0.25,0.8);ring(L.cx,L.sy+L.sh*0.62,lvg(c),160*u,0.4);if(c>=2)bolts(c-1,c);cb();}
function bossFinish(){
if(!B)return;var win=res.win;H.aura=1;speedL=1;flash('#fff',0.25,0.8);H.gh=0.8;if(res.col>=3){H.cos='super';big('変身!!','gold',30,'pop',0.6,0.24,'b');}
tw(H,{x:B.x+70*u},0.12,1);H.fr=1;swing();FX.push({k:'line',a:-0.28,t0:now,d:0.55,c:GLR[rk],dy:-L.sh*0.08});slow(0.2,0.45);
later(0.55,function(){speedL=0;H.fr=0;if(!B)return;
if(win){B.hp=0;bossDie();big(res.battle?'勝利!!':'撃破!!','gold',44,'slam',1.4,0.4).ban=res.col;sfx('win');snd('cheer');pillars(lowQ?3:5,Math.max(2,res.col),1.2);st.bw[B.id]++;
later(1.4,function(){H.aura=0;tw(H,{x:L.sx+L.sw*0.2},0.3,1);if(res.battle)battleWin();else resultHit();});}
else{bossMiss();later(1.9,function(){H.aura=0;if(res.battle)rushEnd();else if(PL.rev)reviveGo();else missEnd();});}});
}
function bossMiss(){
var v=Math.floor(R()*3);H.fr=3;snd('boing');
if(v===1){tw(B,{x:B.hx+40*u},0.12,1);bub('よけられた!',1,1.2);}else{B.sq=0.8;tw(B,{sq:0},0.4,3);burst(B.x-40*u,B.y-120*u,10,0,200,1);}
tw(H,{x:L.sx+L.sw*0.08,jy:60*u,rot:-TAU},0.45,1);tw(H,{jy:0},0.2,2,0.45);later(0.66,function(){H.rot=0;stars(H.x,H.y-120*u,6);});
if(v===0)big('かたい〜!','blue',30,'pop',1.4,0.36);else if(v===2){bub('きかぬわ!',2,1.3,B.x-70*u,B.y-200*u*B.s);big('ぐぬぬ…!','blue',28,'pop',1.3,0.36);}
}
function revive(){
see('rev');dim=0.85;hb=0;later(0.9,function(){big('まだだ…!','white',32,'pop',1.2,0.45);H.cos='';homeH();snd('heart');});
later(1.9,function(){flash('#fff',0.45,1);dim=0;beam=null;H.aura=2;H.cos='super';scol=4;lampM=3;big('復活!!','rainbow',46,'slam',1.4,0.32).ban=4;sfx('big');snd('jaan');bolts(3,4);pillars(lowQ?3:5,4,1.3);vib(100);
later(0.55,function(){var tx=B?B.x+60*u:L.sx+L.sw*0.7;tw(H,{x:tx,jy:30*u},0.15,1);swing();H.gh=0.7;FX.push({k:'line',a:-0.3,t0:now,d:0.5,c:1});slow(0.25,0.4);
later(0.45,function(){H.jy=0;if(B){B.hp=0;bossDie();}var j;for(j=0;j<Z.length;j++)if(Z[j].st!==1){Z[j].tg=0;killZ(Z[j],1,1.4);}later(1.3,function(){H.aura=0;resultHit();});});});});
}
// 逆転(当たりのときだけ。外れたように 見せてから ひっくり返す)
function reviveGo(){var v=PL.rv||'rev';if(v==='iihito'&&!B)v='rev';H.rot=0;H.a=1;H.fr=0;
if(v==='rev'){revive();return;}see('rv_'+v);if(v==='mama')rvMama();else if(v==='tori')rvTori();else if(v==='chabu')rvChabu();else rvIihito();}
function rvWin(t,dl){later(dl,function(){scol=4;lampM=3;flash('#fff',0.4,1);big(t,'rainbow',46,'slam',1.4,0.32).ban=4;sfx('big');snd('cheer');pillars(lowQ?3:5,4,1.3);bolts(2,4);H.fr=4;H.aura=2;vib(100);});later(dl+1.3,function(){H.aura=0;resultHit();});}
function rvMama(){dim=0.4;hb=0;snd('pan');shk=1.2;big('こらーーっ!!','red',46,'shake',1.3,0.28);
MOM={x:L.sx-60*u,y:L.gy,rot:0};tw(MOM,{x:L.sx+L.sw*0.38},0.55,1,0.2);
later(0.5,function(){H.fr=3;bub('か、かあさん!?',1,1.1);});
later(1.1,function(){dim=0;bub('いつまで あそんでるの! お片付け しなさい!',2,1.6,L.sx+L.sw*0.1,L.gy-160*u);});
later(2.0,function(){if(MOM)tw(MOM,{x:B?B.x-110*u*B.s:L.sx+L.sw*0.55},0.25,1);});
later(2.35,function(){if(MOM){tw(MOM,{rot:0.5},0.08,1);tw(MOM,{rot:0},0.25,2,0.1);}snd('pan');flash('#fff',0.3,0.9);shk=1.8;big('ゴーン!!','gold',44,'slam',0.9,0.34);if(B){B.hit=0.6;B.hp=0;bossDie();}var j;for(j=0;j<Z.length;j++)if(Z[j].st!==1){Z[j].tg=0;killZ(Z[j],1,1.5);}});
later(3.0,function(){if(MOM)tw(MOM,{x:L.sx-90*u},0.7,2,0.5);});
rvWin('母は 最強!!',3.1);}
function rvTori(){hb=0;shk=1.6;snd('rumble');big('ドドドドド…','white',30,'shake',1.2,0.3);
TORI={x:L.sx+L.sw+170*u,y:L.gy,s:L.land?1.0:0.85};
later(0.8,function(){snd('koke');big('コケーーッ!!','gold',44,'slam',1.0,0.26);if(TORI)tw(TORI,{x:L.sx-230*u},1.3,0);});
later(1.3,function(){tw(H,{jy:100*u},0.2,1);tw(H,{jy:0},0.3,2,0.45);H.fr=3;});
later(1.45,function(){shk=2;snd('boom');if(B){tw(B,{x:L.sx-220*u,y:L.sy-120*u,rot:-4},0.7,1);B.hp=0;}var j;for(j=0;j<Z.length;j++)if(Z[j].st!==1){Z[j].tg=0;killZ(Z[j],-1,1.6);}});
later(2.4,function(){B=null;TORI=null;H.fr=0;bub('……え?',0,1.0);});
rvWin('ラッキー!!',3.1);}
function rvChabu(){hb=0;H.cos='';homeH();
later(0.3,function(){big('まだ おわらせない…!','white',26,'pop',1.0,0.3);snd('heart');});
later(1.1,function(){big('ちゃぶ台 返し!!','red',42,'slam',1.0,0.3).ban=2;snd('whoosh');shk=1;tw(CAM,{fr:TAU},0.8,4);});
later(1.55,function(){B=null;clearZ();flash('#fff',0.4,1);snd('boom');});
later(1.95,function(){CAM.fr=0;snd('jaan');});
rvWin('逆転!!',2.0);}
function rvIihito(){hb=0;homeH();var b=B;b.eye=0;
later(0.4,function(){bub('…まって',2,1.0,b.x-90*u,b.y-190*u*b.s);});
later(1.3,function(){bub('じつは ずっと 友だちが ほしかったんだ…',2,1.7,L.sx+L.sw*0.2,b.y-190*u*b.s);snd('chime');});
later(2.3,function(){bub('そうだったのか!',1,1.0);tw(H,{x:b.x-110*u*b.s},0.5,4);});
later(2.9,function(){var i;for(i=0;i<(lowQ?8:14);i++)part(L.cx+(R()-0.5)*L.sw*0.5,L.gy-R()*L.sh*0.3,(R()-0.5)*60*u,-(60+R()*90)*u,1.4,1.0,7,-20*u);snd('kira');});
later(3.6,function(){if(B)tw(B,{a:0,y:B.y-30*u},0.6,1);});
rvWin('なかなおり!!',2.9);}
// 最終決戦
function finScene(c){
scene='fin';clearZ();tintC='#3a2200';tintA=0.32;homeH();H.x=L.sx+L.sw*0.17;H.aura=1;scol=c;lampM=2;
res={id:3,win:O.k==='hit'&&!PL.rev,battle:false,last:true,col:c};see('r_fin');st.bs[3]++;
B={id:3,x:L.sx+L.sw*0.72,y:L.gy+140*u,s:L.land?1.15:1.0,a:0,sq:0,hit:0,rot:0,eye:0,hp:1};B.hx=B.x;
for(var i=0;i<3;i++)later(i*0.22,function(){flash('#d8b0ff',0.15,0.7);shk=0.7;});
big('最終決戦','gold',50,'slam',1.7,0.36);sfx('tease');vib(40);
tw(B,{y:L.gy,a:1},0.8,1,0.4);later(1.25,function(){B.eye=1;big(BOSS[3].n,'purple',24,'slide',1.5,0.24);sfx('drop');shk=1.2;});
later(2.0,function(){bub('ゆけ、しもべたち!',2,1.1,B.x-110*u,B.y-210*u*B.s);for(var j=0;j<14;j++){var z=addZ(B.x-20*u+R()*60*u,L.gy-R()*L.sh*0.1,rz(),0.85+R()*0.2,-(180+R()*80));z.tg=3;}});
later(2.9,function(){var n=0;for(var j=0;j<Z.length;j++)if(Z[j].st===0){killZ(Z[j],1,1.4);n++;}st.kills+=n;H.sw=-2.6;tw(H,{sw:-2.6+TAU},0.35,1);tw(H,{sw:-1.05},0.2,4,0.36);
ring(H.x,H.y-70*u,GLR[rk],220*u,0.5);ring(H.x,H.y-70*u,0,160*u,0.4);big('なぎ払い!','gold',32,'pop',0.9,0.3);sfx('win');shk=1.2;vib(50);});
later(3.8,function(){beam=null;big('変身!!','gold',34,'slam',0.8,0.3).ban=c;H.cos='super';H.aura=1.6;snd('jaan');bolts(2,c);pillars(lowQ?2:3,c,0.9);flash(LVC[c],0.25,0.7);});
later(4.4,function(){pushStart(c,2.6,finBeam);});
}
function finBeam(){
beam={t0:now,d:2.8,win:res.win};sfx('tease');vib(40);speedL=0.6;H.sw=-0.35;
later(2.8,function(){speedL=0;if(!B)return;
if(res.win){beam=null;flash('#fff',0.6,1);B.hp=0;bossDie();big('勝利!!','gold',48,'slam',1.4,0.4).ban=res.col;sfx('win');snd('cheer');bolts(3,res.col);st.bw[3]++;later(1.5,function(){H.aura=0;resultHit();});}
else{beam=null;flash('#6a1a9a',0.5,0.9);B.hp=0.4;H.fr=3;tw(H,{x:L.sx+L.sw*0.06,rot:-1.4},0.4,1);stars(H.x,H.y-120*u,6);shk=1.5;sfx('lose');
big(['くっ…!','まだ 力が たりない…','ここまで か…'][PL.end],'blue',28,'pop',1.4,0.36);later(1.9,function(){H.aura=0;H.rot=0;if(PL.rev)reviveGo();else missEnd();});}});
}
function resultHit(){G2=null;beam=null;speedL=0;tw(CAM,{lb:0,k:1,vg:0},0.3,1);tw(RL,{lay:0,re:0},0.35,1);if(RE[1].st!=='stop'||digitAt(RE[1].p)!==PL.rn){RE[1].st='spin';stopR(1,PL.rn,0.35);}later(0.5,winGo);}
function missEnd(){G2=null;beam=null;speedL=0;hb=0;tw(CAM,{lb:0,k:1,vg:0},0.3,1);tw(RL,{lay:0,re:0},0.35,1);if(RE[1].st!=='stop'){stopR(1,PL.d[1],0.35);}
later(0.5,function(){restoreField();finishSpin();});}
function restoreField(){scene='field';tintA=0;dim=0;rays=0;B=null;res=null;clearZ();homeH();H.aura=0;lampM=0;RL.win=0;SPX=null;MOM=null;TORI=null;H.cos='';H.gh=0;torchC=-1;hb=0;camReset();}
function camReset(){for(var i=0;i<TW.length;i++)if(TW[i].o===CAM){TW.splice(i,1);i--;}CAM.lb=0;CAM.k=1;CAM.fr=0;CAM.vg=0;}
// ---------- 大当たり ----------
function winGo(){
phase='win';scene='win';st.hits++;auto=false;won=0;G2=null;beam=null;B=null;tintA=0;dim=0;clearZ();homeH();updBtns();
H.fr=4;H.sw=-1.95;RL.win=1;rays=1;lampM=3;sfx('big');vib(200);shk=1.6;flash('#fff',0.35,0.9);hb=0;camReset();SPX=null;MOM=null;TORI=null;
var sev=O.seven&&!PL.up;big(sev?'無双大当り!!':'大当たり!',sev?'rainbow':'gold',sev?42:48,'slam',2.2,0.72).ban=sev?4:3;
snd('fanfare');snd('cheer');snd('thunder');bolts(sev?4:2,sev?4:3);pillars(lowQ?3:6,sev?4:3,1.8);CAM.k=1.16;CAM.x=L.cx;CAM.y=L.ry;tw(CAM,{k:1},0.5,1);
for(var q=0;q<(lowQ?3:5);q++)rocket(L.sx+L.sw*(0.12+0.76*q/4),[1,4,3,2,7][q],0.4+q*0.2);
for(var i=0;i<28;i++)part(L.sx+R()*L.sw,L.sy-10*u,(R()-0.5)*60*u,(60+R()*200)*u,1.6+R(),0.8+R()*0.8,[1,3,4,2,5,7][i%6],150*u);
for(i=0;i<3;i++){var t=tileAt(i);burst(t[0],t[1],14,1,300,1.4);}
msg=sev?'無双モード!':'大当たり!';msg2='';
var tt=2.4;if(PL.up){see('up');later(tt,upgrade);tt+=3.3;}if(O.jp){later(tt,jpShow);tt+=3.3;}
later(tt,rushStart);save();
}
function upgrade(){
big('覚醒…!?','white',36,'pop',1.2,0.72);RL.win=0;rays=0.4;for(var i=0;i<3;i++)spinR(i,14);sfx('spin');vib(30);
later(1.0,function(){stopR(0,7,0.35);});later(1.3,function(){stopR(2,7,0.35);});later(1.7,function(){sfx('tease');stopR(1,7,0.5);});
later(2.3,function(){RL.win=1;rays=1;flash('#fff',0.4,1);big('無双モード 突入!!','rainbow',36,'slam',1.6,0.72).ban=4;sfx('big');snd('chime');bolts(3,4);pillars(lowQ?3:5,4,1.4);vib(150);H.aura=2;H.cos='super';PL.up=false;});
}
function jpShow(){
see('jp');var v=ctx.jp.win();jpDue=false;ctx.pay(v,'地底無双 島の大JP');won+=v;st.jp++;save();
big('島の大JP!!','rainbow',46,'slam',2.8,0.32).ban=4;big(fmt(v)+'枚','gold',40,'pop',2.8,0.58);sfx('jp');snd('fanfare');vib(400);flash('#fff',0.5,1);bolts(5,4);pillars(lowQ?4:7,4,2.6);for(var q=0;q<(lowQ?3:6);q++)rocket(L.sx+L.sw*(0.1+0.8*q/5),[4,1,3,2,7,5][q],0.3+q*0.25);
for(var i=0;i<60;i++)part(L.sx+R()*L.sw,L.sy-10*u,(R()-0.5)*80*u,(80+R()*220)*u,1.8+R(),1+R(),[1,4,3,2,5,7][i%6],150*u);
}
// ---------- 無双ラッシュ ----------
function rushStart(){
phase='rush';scene='rush';RL.win=0;rays=0;lampM=4;tintC='#5a1000';tintA=0.28;H.aura=1;H.cos='';ffw=false;
rush={sets:O.sets,i:0,tot:0,k:0,tgt:0,acc:0,boost:0,unp:0,payT:0,gold:null,goldDone:true,seven:O.seven,ring:0,kills:0,on:false};
tw(RL,{lay:1},0.4,1);
big('無双ラッシュ','red',44,'slam',1.6,0.36);big('継続率 '+(O.seven?80:50)+'%','gold',22,'pop',1.6,0.52,'b');sfx('big');vib(80);updBtns();
later(1.6,rushSet);
}
function rushSet(){
rush.k=0;rush.tgt=rush.sets[rush.i];rush.on=true;rush.gold=null;rush.goldDone=rush.tgt<80;rush.acc=0;rush.boost=0;
clearZ();homeH();H.x=L.sx+L.sw*0.45;H.aura=1;phase='rush';scene='rush';for(var q=0;q<14;q++)rushSpawn(true);
big((rush.i+1)+'セット目','gold',30,'pop',1.1,0.34);msg='連打で はやく たおせる';msg2='(数は かわりません)';updBtns();
}
function rushSpawn(inside){var side=R()<0.62?1:-1,y=L.gy-R()*L.sh*0.12,s=0.82+(y-(L.gy-L.sh*0.12))/(L.sh*0.12)*0.25,x=inside?(side>0?L.sx+L.sw*(0.62+R()*0.36):L.sx+L.sw*(0.02+R()*0.26)):(side>0?L.sx+L.sw+20*u+R()*20*u:L.sx-20*u-R()*20*u);
addZ(x,y,R()<0.03?11:rz(),s,-side*(80+R()*50)).tg=3;}
function rushTick(d){
if(!rush||!rush.on||scene!=='rush')return;
if(walkN()<18)rushSpawn(false);if(rush.acc>3)rush.acc=3;
rush.boost=Math.max(0,rush.boost-d*5);rush.acc+=(7+rush.boost)*d;
if(!rush.goldDone&&rush.k>=rush.tgt*0.45){rush.goldDone=true;var gz=addZ(L.sx+L.sw+30*u,L.gy-L.sh*0.03,4,1.1,-70);gz.tg=3;gz.gold=true;rush.gold=gz;rush.goldT=now;big('金のゾンビ!','gold',26,'slide',1.2,0.22);sfx('tease');}
var guard=0;
while(rush.acc>=1&&rush.k<rush.tgt&&guard++<8){
rush.acc-=1;
if(rush.gold&&now-rush.goldT>1.1&&rush.tgt-rush.k>=10){var gz2=rush.gold;rush.gold=null;H.flip=gz2.x<H.x;swing();killZ(gz2,H.flip?-1:1,1.4);burst(gz2.x,gz2.y-50*u,24,1,380,1.6);count(10);big('+10体!','gold',30,'pop',0.9,0.56,'b');sfx('win');vib(40);continue;}
var n=1;rush.ring++;
if(rush.ring>=14){rush.ring=0;n=Math.min(5,rush.tgt-rush.k);ring(H.x,H.y-60*u,GLR[rk],200*u,0.45);H.sw=-2.6;tw(H,{sw:-2.6+TAU},0.3,1);tw(H,{sw:-1.05},0.2,4,0.31);shk=0.9;vib(25);}
var c=0;for(var j=0;j<n;j++){var z=nearZ(H.x,false,true);if(!z)break;H.flip=z.x<H.x;if(Math.abs(z.x-H.x)>110*u)tw(H,{x:Math.max(L.sx+L.sw*0.15,Math.min(L.sx+L.sw*0.85,z.x+(H.flip?60:-60)*u))},0.09,1);killZ(z,H.flip?-1:1,1.1);c++;}
if(!c){rush.acc+=1;break;}if(n===1)swing();count(c);
}
rush.payT-=d;if(rush.payT<=0&&rush.unp>0){pay(rush.unp);rush.unp=0;rush.payT=0.35;sfx('coin');}
if(rush.k>=rush.tgt){rush.on=false;pay(rush.unp);rush.unp=0;setEnd();}
}
function count(n){n=Math.min(n,rush.tgt-rush.k);rush.k+=n;rush.tot+=n;rush.kills+=n;st.kills+=n;rush.unp+=n*curM;}
function rushTap(){if(rush&&rush.on){rush.boost=Math.min(14,rush.boost+2.4);vib(8);}}
function setEnd(){for(var i=0;i<Z.length;i++)if(Z[i].st===0)tw(Z[i],{a:0},0.4,0);H.flip=false;
big('セット完了! +'+fmt(rush.tgt*curM)+'枚','gold',26,'pop',1.3,0.4);msg='継続バトルへ';msg2='';save();updBtns();later(1.3,battle);}
function battle(){
var win=rush.i<rush.sets.length-1,id=win?wpick(R,[4,3,2,1,3,3,2,2]):wpick(R,[1,2,3,4,2,2,3,3]),col=win?wpick(R,[10,25,35,30]):wpick(R,[40,35,20,5]);
phase='battle';H.aura=0;bossScene({id:id,win:win,battle:true,last:true,col:col});
}
function battleWin(){B=null;rush.i++;phase='rush';scene='rush';tintC='#5a1000';tintA=0.28;lampM=4;clearZ();homeH();H.x=L.sx+L.sw*0.45;
big('継続!!','rainbow',46,'slam',1.4,0.4);sfx('big');vib(100);later(1.4,rushSet);}
function rushEnd(){
phase='result';var sets=rush.i+1;st.chain=Math.max(st.chain,sets);st.best=Math.max(st.best,won);
if(due>0)pay(due);res={sets:sets,tot:won,kills:rush.kills,t0:now};save();updBtns();sfx('coin');later(4.5,closeResult);
}
function closeResult(){
if(phase!=='result')return;var nr=rankOf(st.kills);rush=null;restoreField();tw(RL,{lay:0},0.35,1);phase='idle';msg='スピンを おしてね';msg2='';won=0;
if(nr>rk){rk=nr;buildHero();FX.push({k:'cut',c:3,t0:now,d:1.6,tx:'つよくなった!'});big(RANKS[rk].n+' に なった!','gold',26,'pop',2.4,0.24);big(RANKS[rk].sw+' を 手に入れた','white',17,'pop',2.4,0.76,'b');sfx('win');vib(60);}
updBtns();save();
}
// ---------- 光の 演出の 道具(稲妻・光の柱・花火) ----------
var HEAT=['チャンス','好機!','激アツ!','超激アツ!!','虹色 確定!!'];
function bolt(x0,y0,x1,y1,c){var p=[x0,y0],n=7,i;for(i=1;i<n;i++){var k=i/n;p.push(x0+(x1-x0)*k+(R()-0.5)*46*u,y0+(y1-y0)*k+(R()-0.5)*12*u);}p.push(x1,y1);FX.push({k:'bolt',p:p,c:c,t0:now,d:0.34});}
function bolts(n,c){for(var i=0;i<n;i++)later(i*0.07,function(){var x=L.sx+L.sw*(0.15+R()*0.7);bolt(x+(R()-0.5)*60*u,L.sy-10,x+(R()-0.5)*90*u,L.gy-R()*30*u,c);});snd('thunder');}
function pillars(n,c,d){for(var i=0;i<n;i++)FX.push({k:'pil',x:L.sx+L.sw*(n===1?0.5:0.1+0.8*i/(n-1)),c:c,t0:now+i*0.05,d:d||1.2});}
function fw(x,y,c){burst(x,y,lowQ?16:28,c,430,1.5,0,140);burst(x,y,lowQ?4:8,0,200,1.0);ring(x,y,c,90*u,0.5);snd('boom',0.7);}
function rocket(x,c,dl){later(dl||0,function(){var y0=L.gy,y1=L.sy+L.sh*(0.15+R()*0.25);part(x,y0,0,-(y0-y1)/0.55,0.55,0.9,c,0);later(0.55,function(){fw(x,y1,c);});});}
// ---------- お母さん・ニワトリ・落ちてくる物 ----------
function drawMom(){if(!MOM)return;if(!MOMI)MOMI=sprite(100,140,HSC,momArt);var s=HS*u,w=100*s,h=140*s;
g.globalAlpha=0.5;g.drawImage(SHAD,MOM.x-w*0.36,MOM.y-h*0.04,w*0.72,h*0.08);g.globalAlpha=1;
g.save();g.translate(MOM.x,MOM.y-Math.abs(Math.sin(now*12))*3*u);if(MOM.rot){g.translate(0,-60*s);g.rotate(MOM.rot);g.translate(0,60*s);}g.drawImage(MOMI,-50*s,-136*s,w,h);g.restore();}
function drawTori(){if(!TORI)return;if(!TORII)TORII=sprite(240,240,u*DPR*1.1,toriArt);var s=u*TORI.s,w=240*s;
g.globalAlpha=0.6;g.drawImage(SHAD,TORI.x-w*0.36,TORI.y-w*0.04,w*0.72,w*0.08);g.globalAlpha=1;
g.save();g.translate(TORI.x,TORI.y-Math.abs(Math.sin(now*16))*12*u);g.rotate(Math.sin(now*16)*0.05);g.drawImage(TORII,-120*s,-236*s,w,w);g.restore();
if(R()<0.5)part(TORI.x+60*s,TORI.y-10*u,(80+R()*100)*u,-(60+R()*80)*u,0.5,1.0,0,400*u,2);}
function fallObj(c,x,y,s,t){
if(c>=3){g.globalCompositeOperation='lighter';g.globalAlpha*=0.8;g.drawImage(GL[lvg(c)],x-s*2.4,y-s*2.4,s*4.8,s*4.8);g.globalCompositeOperation='source-over';}
g.save();g.translate(x,y);g.rotate(Math.sin(t*9)*0.25);
if(c===1){g.fillStyle='#ffe04a';g.beginPath();g.arc(0,-s*0.4,s,0.3,PI-0.3);g.arc(0,-s*0.9,s*1.15,PI-0.5,0.5,true);g.closePath();g.fill();g.fillStyle='#6a4a1a';circ(g,-s*0.9,0,s*0.12);g.fill();}
else if(c===4){g.fillStyle=LG(g,0,-s,0,s,[0,'#ff7a9a',0.25,'#ffe07a',0.5,'#7affb0',0.75,'#7ac8ff',1,'#d09aff']);ell(g,0,0,s*0.8,s,0);g.fill();g.fillStyle='rgba(255,255,255,.7)';ell(g,-s*0.25,-s*0.4,s*0.18,s*0.3,-0.4);g.fill();}
else{var col=c===3?['#fff2a0','#e0a020','#8a5a10']:c===2?['#ffb0a0','#e0443a','#7a1a1a']:['#e8ecf4','#9aa2b4','#4a5262'];
g.fillStyle=LG(g,-s,0,s,0,[0,col[2],0.5,col[0],1,col[2]]);g.beginPath();g.moveTo(-s*1.2,-s*0.4);g.lineTo(s*1.2,-s*0.4);g.lineTo(s*0.8,s*0.4);g.lineTo(-s*0.8,s*0.4);g.closePath();g.fill();
g.fillStyle=col[1];ell(g,0,-s*0.4,s*1.2,s*0.25,0);g.fill();g.fillStyle=col[2];ell(g,0,-s*0.4,s*0.95,s*0.16,0);g.fill();}
g.restore();}
// ---------- おもしろリーチ(当たり外れは 回したときに 決まっている。演出は それを 見せるだけ) ----------
function spGo(k,c){({cook:spCook,bon:spBon,truck:spTruck,tower:spTower,janken:spJanken,bowl:spBowl})[k](c);}
function spBegin(k,c,tc){scene='sp';clearZ();homeH();tintC=tc||'#2a0a1a';tintA=0.32;scol=c;lampM=2;B=null;res=null;G2=null;
SPX={k:k,c:c,t0:now,win:O.k==='hit'&&!PL.rev,bt:0,tempo:0.5,beat:0};see('sp_'+k);tw(CAM,{k:1},0.3,1);}
function spWin(t1,t2){var c=SPX?SPX.c:scol;flash('#fff',0.4,1);shk=1.6;vib(100);snd('cheer');sfx('win');pillars(lowQ?3:5,c,1.3);bolts(2,c);big(t1,'gold',44,'slam',1.5,0.36).ban=c;H.aura=Math.max(H.aura,1.2);H.fr=4;later(t2||1.6,function(){H.aura=0;resultHit();});}
function spLose(t){later(t||1.9,function(){if(PL.rev)reviveGo();else missEnd();});}
function zuko(){H.fr=3;tw(H,{rot:-1.5},0.25,1);stars(H.x,H.y-120*u,5);snd('zuko');}
function bossIn(id,sc){B={id:id,x:L.sx+L.sw*0.77,y:L.sy-80*u,s:L.land?sc*1.15:sc,a:1,sq:0,hit:0,rot:0,eye:0};B.hx=B.x;st.bs[id]++;
tw(B,{y:L.gy},0.35,2);later(0.36,function(){if(!B)return;shk=1.3;snd('rumble');B.sq=1;tw(B,{sq:0},0.45,3);B.eye=1;});}
function judges(){var J=[],i;for(i=0;i<Z.length;i++)if(Z[i].tg===6&&Z[i].st===0)J.push(Z[i]);return J;}
// 料理対決
function spCook(c){spBegin('cook',c,'#3a1a00');H.cos='chef';H.x=L.sx+L.sw*0.18;bossIn(4,0.72);
later(0.5,function(){big('料理対決リーチ',LVS[c],28,'pop',1.2,0.2);big('おだいは「洞窟カレー」!','white',18,'rise',1.3,0.32,'b');snd('pop');});
later(1.7,function(){SPX.cook=1;big('調理 開始!','gold',30,'slam',0.8,0.3);snd('jaan');bub('とん とん とーん!',1,1.2);});
later(3.5,function(){SPX.cook=0;var i;for(i=0;i<3;i++){var z=addZ(L.sx+L.sw*(0.36+i*0.15),L.sy+L.sh*1.25,i===1?6:rz(),1.15,0);z.tg=6;tw(z,{y:L.sy+L.sh*1.02},0.3,1,i*0.08);}snd('pop');bub('しんさいん 登場',0,1.0,L.sx+L.sw*0.32,L.sy+L.sh*0.66);});
later(4.2,function(){bub('もぐもぐ…',0,1.0,L.sx+L.sw*0.5,L.sy+L.sh*0.7);});
later(4.6,function(){pushStart(c,2.0,cookRes,'味見ボタンを おせ!');});}
function cookRes(){var c=SPX.c,v=PL.end,J=judges();snd('jaan');
SPX.cards=SPX.win?['10','10','10']:v===0?['2','1','3']:v===1?['…','…','…']:['×','×','×'];
if(SPX.win){later(0.3,function(){big('うまーい!!','gold',46,'slam',1.2,0.3).ban=c;snd('cheer');for(var j=0;j<J.length;j++){burst(J[j].x,J[j].y-80*u,10,7,200,1.1,60);tw(J[j],{y:J[j].y-L.sh*0.45,a:0.02},1.2,1,0.4);}if(B){B.hit=0.5;bub('ま、まけた…',2,1.1,B.x-90*u,B.y-170*u*B.s);}});
later(1.4,function(){SPX.cards=null;if(B)bossDie();spWin('料理対決 勝利!!',1.7);});}
else if(v===0){later(0.3,function(){big('ドロドロスープの 勝ち〜','purple',24,'pop',1.5,0.3);SPX.dance=1;if(B)bub('グツグツ〜♪',2,1.3,B.x-90*u,B.y-180*u*B.s);zuko();});later(1.0,function(){bub('そんな〜',0,1.0);});spLose(2.3);}
else if(v===1){later(0.2,function(){var px=H.x+62*u,j;flash('#ffa040',0.3,0.8);burst(px,L.gy-30*u,18,6,320,1.6,60);for(j=0;j<10;j++)part(px,L.gy-30*u,(R()-0.5)*200*u,-(100+R()*200)*u,0.9,0.8,0,600*u,2);shk=1.4;snd('boom');big('ボンッ!!','red',44,'slam',1.0,0.36);H.cos='afro';H.fr=3;});later(1.0,function(){bub('こげちゃった…',0,1.2);});spLose(2.3);}
else{later(0.3,function(){big('からーーい!!','red',42,'shake',1.3,0.32);for(var j=0;j<J.length;j++){burst(J[j].x-20*u,J[j].y-70*u*J[j].s,12,6,300,1.4,80);tw(J[j],{rot:0.6},0.3,1,0.2);}snd('thunder');});later(1.1,function(){bub('入れすぎた…?',0,1.1);});spLose(2.3);}}
// ゾンビ盆踊り
function spBon(c){spBegin('bon',c,'#2a0c00');tintA=0.36;H.cos='happi';H.x=L.sx+L.sw*0.15;SPX.tempo=0.5;SPX.bt=0.3;SPX.dc=1;
var n=lowQ?8:10,i;for(i=0;i<n;i++){var z=addZ(L.cx,L.gy-L.sh*0.06,rz(),0.8,0);z.tg=7;z.ang=i/n*TAU;}
later(0.4,function(){big('ゾンビ盆踊りリーチ',LVS[c],28,'pop',1.2,0.2);});
later(1.0,function(){bub('えっ ぼくも おどるの!?',1,1.4);});
later(2.8,function(){SPX.tempo=0.33;big('もりあがって きた!','white',22,'pop',1.0,0.3,'b');lampM=3;});
later(4.4,function(){pushStart(c,2.0,bonRes,'太鼓を たたけ!');});}
function bonRes(){var c=SPX.c,v=PL.end;snd('taiko');later(0.15,function(){snd('taiko');});big('ドドン!!','white',40,'slam',0.8,0.3);shk=1.2;
if(SPX.win){SPX.tempo=0.25;later(0.4,function(){for(var i=0;i<(lowQ?4:6);i++)rocket(L.sx+L.sw*(0.15+R()*0.7),[1,4,3,2,7,5][i%6],i*0.22);});
later(1.0,function(){var j,z;for(j=0;j<Z.length;j++){z=Z[j];if(z.tg===7){z.tg=6;tw(z,{y:L.sy+L.sh*0.1,a:0.02},1.0,2,j*0.05);}}bub('ゾンビたちが 夜空へ…!',1,1.2);});
later(2.0,function(){SPX.dc=0;spWin('盆踊り 大成功!!',1.6);});}
else if(v===0){later(0.4,function(){SPX.tempo=0.4;zuko();big('ずっこけ…','blue',30,'pop',1.3,0.34);for(var j=0;j<Z.length;j++)if(Z[j].tg===7){bub('アソーレ♪',0,1.2,Z[j].x-30*u,Z[j].y-80*u);break;}});spLose(2.0);}
else if(v===1){later(0.35,function(){part(H.x,L.sy,0,700*u,0.35,1,0,0,2);snd('whoosh');});later(0.7,function(){stars(H.x,H.y-130*u,6);snd('boing');big('ポコッ!','blue',36,'slam',0.9,0.3);H.fr=3;SPX.dc=0;});later(1.1,function(){bub('いたい…',0,1.1);});spLose(2.1);}
else{later(0.3,function(){var j,z;for(j=0;j<Z.length;j++){z=Z[j];if(z.tg===7){z.tg=0;z.vx=(z.x>L.cx?1:-1)*240;z.dir=z.vx>0?1:-1;}}});later(1.1,function(){bub('…あれ? みんなは?',0,1.3);big('ひとりで おどってた…','blue',24,'pop',1.3,0.36);});spLose(2.4);}}
function drawYagura(){var x=L.cx,by=L.gy-L.sh*0.07,h=L.sh*0.32,w=L.sw*0.2,ty=by-h,i,s,k2,q=[];
g.fillStyle='#4a2a14';g.fillRect(x-w*0.5,ty+h*0.25,5*u,h*0.75);g.fillRect(x+w*0.5-5*u,ty+h*0.25,5*u,h*0.75);g.fillRect(x-w*0.25,ty+h*0.25,4*u,h*0.75);g.fillRect(x+w*0.25-4*u,ty+h*0.25,4*u,h*0.75);
g.fillStyle='#6a3a1a';g.fillRect(x-w*0.62,ty+h*0.2,w*1.24,6*u);
for(i=0;i<8;i++){g.fillStyle=i%2?'#ffffff':'#e8243c';g.fillRect(x-w*0.62+i*w*1.24/8,ty+h*0.2+6*u,w*1.24/8+0.5,h*0.17);}
g.fillStyle='#5a3418';ell(g,x,ty+h*0.13,w*0.2,h*0.09,0);g.fill();g.fillStyle='#f2e0b0';ell(g,x,ty+h*0.07,w*0.18,h*0.03,0);g.fill();
for(s=0;s<2;s++){var ex=s?L.sx+L.sw+CM:L.sx-CM,ey=L.sy+L.sh*0.1,mx=(x+ex)/2,my=ty+h*0.32;g.strokeStyle='#2a1a10';g.lineWidth=1.5*u;g.beginPath();g.moveTo(x,ty+h*0.04);g.quadraticCurveTo(mx,my,ex,ey);g.stroke();
for(i=1;i<7;i++){k2=i/7;q.push((1-k2)*(1-k2)*x+2*(1-k2)*k2*mx+k2*k2*ex,(1-k2)*(1-k2)*(ty+h*0.04)+2*(1-k2)*k2*my+k2*k2*ey,i);}}
g.globalCompositeOperation='lighter';g.globalAlpha=0.75;for(i=0;i<q.length;i+=3){var ci=(q[i+2]+SPX.beat)%3===0&&SPX.c>=2?lvg(SPX.c):q[i+2]%2?4:1;g.drawImage(GL[ci],q[i]-18*u,q[i+1]-12*u,36*u,36*u);}
g.globalCompositeOperation='source-over';g.globalAlpha=1;for(i=0;i<q.length;i+=3){g.fillStyle=q[i+2]%2?'#ff5a3a':'#ffd060';ell(g,q[i],q[i+1]+8*u,6*u,8*u,0);g.fill();g.fillStyle='#2a1a10';g.fillRect(q[i]-3*u,q[i+1]-0.5*u,6*u,2*u);}}
// トロッコ大追跡
function spTruck(c){spBegin('truck',c,'#1a1000');H.cos='miner';H.x=L.sx+L.sw*0.2;H.y=L.gy-12*u;SPX.sc=0;SPX.v=1;SPX.cx=H.x;
var z=addZ(L.sx+L.sw*0.8,L.gy-10*u,4,1,0);z.tg=8;z.gold=true;SPX.gz=z;speedL=0.35;
later(0.4,function(){big('トロッコ大追跡リーチ',LVS[c],26,'pop',1.2,0.2);});
later(1.0,function(){bub('まてー!',1,1.0);});
later(1.6,function(){if(SPX.gz)bub('つかまえて ごらん〜',0,1.3,SPX.gz.x-80*u,SPX.gz.y-110*u);});
tw(H,{x:L.sx+L.sw*0.42},2.6,4,0.6);
later(2.8,function(){SPX.fork=1;big('分かれ道だ!','white',26,'pop',1.0,0.3);snd('kira');});
later(3.4,function(){pushStart(c,2.0,truckRes,'レバーを たおせ!');});}
function truckRes(){var c=SPX.c,v=PL.end,z=SPX.gz;snd('rail');SPX.fork=2;
if(SPX.win){later(0.2,function(){SPX.v=1.8;speedL=0.8;H.gh=1;tw(H,{x:z?z.x-70*u:H.x},0.5,1);});
later(0.75,function(){tw(H,{jy:80*u},0.18,1);later(0.18,function(){swing();if(z){killZ(z,1,1.5);burst(z.x,z.y-50*u,30,1,420,1.6,60);st.kills++;}snd('kira');tw(H,{jy:0},0.3,2);});});
later(1.3,function(){speedL=0;SPX.v=0.3;spWin('つかまえた!!',1.6);});}
else if(v===0){later(0.3,function(){big('ちがう 道〜!?','blue',30,'pop',1.3,0.3);bub('あ〜れ〜',0,1.0);SPX.hang=1;tw(H,{y:L.sy+L.sh+80*u,rot:-0.6},0.7,2,0.3);});later(1.2,function(){shk=1.4;snd('boom',0.6);stars(H.x,L.sy+L.sh-10*u,6);});spLose(2.0);}
else if(v===1){later(0.2,function(){if(z){z.tg=0;z.vx=420;z.dir=1;bub('またね〜',0,1.0,z.x-80*u,z.y-110*u);}SPX.v=0.4;speedL=0;big('にげられた…','blue',30,'pop',1.3,0.34);snd('zuko');});spLose(2.0);}
else{later(0.2,function(){SPX.hang=1;tw(H,{jy:L.gy-L.sy-150*u},0.35,1);snd('boing');});later(0.6,function(){SPX.v=0.6;H.fr=3;big('ぶらーん…','blue',30,'pop',1.3,0.34);bub('おーい… だれか〜',1,1.2);});spLose(2.2);}}
function drawCart(x,y,s){var i,a=SPX.sc*0.05;g.fillStyle=LG(g,0,y-30*s,0,y,[0,'#7a6a5a',1,'#2a2018']);poly(g,[x-30*s,y-30*s,x+30*s,y-30*s,x+24*s,y-5*s,x-24*s,y-5*s]);g.fill();g.strokeStyle='#b8a080';g.lineWidth=2*s;g.stroke();
g.fillStyle='#e0c890';for(i=0;i<4;i++){circ(g,x-21*s+i*14*s,y-25*s,1.8*s);g.fill();}
for(i=0;i<2;i++){var wx=x+(i?16:-16)*s,wy=y-3*s;g.fillStyle='#222';circ(g,wx,wy,7*s);g.fill();g.strokeStyle='#888';g.lineWidth=1.5*s;g.beginPath();g.moveTo(wx+Math.cos(a)*6*s,wy+Math.sin(a)*6*s);g.lineTo(wx-Math.cos(a)*6*s,wy-Math.sin(a)*6*s);g.stroke();}}
// 組体操タワー
function spTower(c){spBegin('tower',c,'#002030');H.x=L.sx+L.sw*0.18;H.cos='band';SPX.sa=0;SPX.tw=[];SPX.bx=L.sx+L.sw*0.68;
var rows=[4,3,2,1],k=0,r,j;
for(r=0;r<4;r++)for(j=0;j<rows[r];j++){(function(r,j,k){later(0.15+k*0.17,function(){var z=addZ(L.sx+L.sw+40*u,L.gy,rz(),0.72,0);z.tg=9;z.tr=r;z.tj=j-(rows[r]-1)/2;z.lift=0;SPX.tw.push(z);tw(z,{lift:1},0.24,1);snd('pop');});})(r,j,k);k++;}
later(0.3,function(){big('組体操タワーリーチ',LVS[c],28,'pop',1.2,0.2);});
later(2.0,function(){var top=SPX.tw[SPX.tw.length-1];if(top)bub('ドヤァ',0,1.2,top.x-30*u,top.y-90*u);});
later(2.6,function(){big('ゆさぶれ!','white',26,'pop',0.9,0.3,'b');SPX.sa=0.06;});
later(3.0,dashBump);later(3.6,dashBump);
later(4.2,function(){pushStart(c,2.0,towerRes,'体当たりだ!');});}
function dashBump(){if(!SPX)return;H.fr=1;tw(H,{x:SPX.bx-90*u},0.14,1);later(0.14,function(){if(!SPX)return;H.fr=0;SPX.sa+=0.05;shk=0.7;snd('boing');tw(H,{x:L.sx+L.sw*0.2},0.3,1,0.05);});}
function towerRes(){var c=SPX.c,v=PL.end;
if(SPX.win){big('巨大化!!','gold',40,'slam',1.0,0.3).ban=c;snd('jaan');tw(H,{s:1.8},0.4,3);H.aura=1.5;flash(LVC[c],0.3,0.6);
later(0.9,function(){H.fr=1;H.gh=0.6;tw(H,{x:SPX.bx-110*u},0.16,1);});
later(1.08,function(){H.fr=0;swing();shk=2;vib(120);snd('boom');for(var j=0;j<SPX.tw.length;j++){SPX.tw[j].tg=0;killZ(SPX.tw[j],1,1.3);}st.kills+=SPX.tw.length;SPX.tw=[];stars(SPX.bx,L.gy-120*u,8);});
later(1.5,function(){spWin('大くずし!!',1.6);});}
else if(v===0){H.fr=1;tw(H,{x:SPX.bx-90*u},0.14,1);later(0.14,function(){SPX.sa=0.22;shk=1;snd('boing');tw(H,{x:L.sx+L.sw*0.05,rot:-1},0.35,1);H.fr=3;big('びくとも しない!','blue',28,'pop',1.3,0.34);});later(1.0,function(){var top=SPX.tw[SPX.tw.length-1];if(top)bub('ドヤァァ',0,1.0,top.x-30*u,top.y-90*u);});spLose(2.1);}
else if(v===1){tw(H,{s:0.55},0.4,3);snd('boing');big('ちいさく なった!?','blue',28,'pop',1.3,0.34);later(0.6,function(){bub('なんで〜!?',0,1.2);});spLose(2.1);}
else{H.fr=1;tw(H,{x:SPX.bx-80*u},0.14,1);later(0.2,function(){var j,z;SPX.sa=0;for(j=0;j<SPX.tw.length;j++){z=SPX.tw[j];z.tg=6;tw(z,{x:H.x+(R()-0.5)*50*u,y:L.gy-(j%3)*8*u,rot:(R()-0.5)*2},0.4,2,j*0.03);}SPX.tw=[];shk=1.2;snd('boom',0.6);});later(0.8,function(){big('むぎゅ…','blue',32,'pop',1.3,0.34);H.a=0.35;});spLose(2.1);}}
// ジャンケン大将戦
function spJanken(c){spBegin('janken',c,'#2a0a1a');H.cos='band';H.x=L.sx+L.sw*0.2;SPX.hh=-1;SPX.bh=-1;SPX.sh=0;bossIn(7,0.78);
later(0.5,function(){big('ジャンケン大将戦',LVS[c],28,'pop',1.2,0.2);});
later(1.3,function(){SPX.sh=1;big('ジャンケン…','white',28,'pop',0.7,0.3,'b');snd('roll',0.8);});
later(2.1,function(){SPX.sh=0;SPX.hh=0;SPX.bh=0;snd('jaan');flash('#fff',0.15,0.5);big('ポン! あいこで…','white',24,'pop',0.8,0.3,'b');});
later(2.9,function(){SPX.sh=1;SPX.hh=-1;SPX.bh=-1;});
later(3.4,function(){SPX.sh=0;SPX.hh=2;SPX.bh=2;snd('jaan');flash('#fff',0.15,0.5);big('しょ! あいこで…','white',24,'pop',0.8,0.3,'b');});
later(4.2,function(){SPX.sh=1;SPX.hh=-1;SPX.bh=-1;pushStart(c,2.0,jankenRes,'出せ!');});}
function jankenRes(){var c=SPX.c,v=PL.end;SPX.sh=0;snd('jaan');flash('#fff',0.25,0.8);shk=1;
if(SPX.win){SPX.hh=2;SPX.bh=0;big('しょ!!','white',34,'slam',0.6,0.3);
later(0.5,function(){big('勝ち!!','gold',46,'slam',1.0,0.32).ban=c;snd('cheer');if(B)bub('ぐぬぬ…!',2,1.0,B.x-90*u,B.y-180*u*B.s);});
later(1.2,function(){SPX.hh=-1;SPX.bh=-1;H.fr=1;H.gh=0.5;if(B)tw(H,{x:B.x-90*u*B.s},0.14,1);later(0.14,function(){H.fr=0;swing();if(B)bossDie();});});
later(2.0,function(){spWin('大将 撃破!!',1.5);});}
else if(v===0){SPX.hh=0;SPX.bh=2;later(0.4,function(){big('負け…','blue',34,'pop',1.3,0.34);if(B){SPX.dance=1;bub('ガハハハ!',2,1.3,B.x-90*u,B.y-180*u*B.s);}zuko();});spLose(2.1);}
else if(v===1){SPX.hh=2;SPX.bh=0;later(0.4,function(){if(B){B.eye=0;SPX.zz=1;bub('グー… グー…',0,1.4,B.x-90*u,B.y-180*u*B.s);}big('…ねてる','blue',30,'pop',1.3,0.34);});later(1.2,function(){bub('ずるい!',1,1.0);});spLose(2.2);}
else{SPX.hh=1;SPX.bh=0;SPX.big=1;later(0.4,function(){big('負け…','blue',34,'pop',1.3,0.34);bub('グー 大きすぎない!?',0,1.3);snd('boing');});spLose(2.1);}}
function drawHand(x,y,r,t,col){var s=r/30,i;g.fillStyle='#fffdf4';circ(g,x,y,r);g.fill();g.lineWidth=4*u;g.strokeStyle=col;g.stroke();
if(t<0){hudText('?',x,y+2*s,Math.round(r*1.1),'#5a4a7a');return;}
g.fillStyle='#ffd8b0';g.strokeStyle='#a06a3a';g.lineWidth=2*s;
function fing(fx,fy,a,l){g.save();g.translate(fx,fy);g.rotate(a);rr(g,-3.6*s,-l,7.2*s,l+2*s,3.6*s);g.fill();g.stroke();g.restore();}
if(t===0){rr(g,x-14*s,y-10*s,28*s,24*s,9*s);g.fill();g.stroke();for(i=0;i<3;i++){g.beginPath();g.moveTo(x-7*s+i*7*s,y-10*s);g.lineTo(x-7*s+i*7*s,y-3*s);g.stroke();}rr(g,x-18*s,y-2*s,9*s,12*s,4*s);g.fill();g.stroke();}
else if(t===1){fing(x-4*s,y-2*s,-0.3,22*s);fing(x+4*s,y-2*s,0.3,22*s);rr(g,x-12*s,y-4*s,24*s,18*s,7*s);g.fill();g.stroke();}
else{for(i=0;i<5;i++)fing(x+(i-2)*5*s,y-2*s,(i-2)*0.32,16*s+(i===2?3*s:0));circ(g,x,y+5*s,11*s);g.fill();g.stroke();}}
// ゾンビボウリング
function spBowl(c){spBegin('bowl',c,'#10102a');H.cos='bowl';H.x=L.sx+L.sw*0.16;var rows=[1,2,3,4],r,j,P=[];
for(r=0;r<4;r++)for(j=0;j<rows[r];j++){var dy=(j-(rows[r]-1)/2)*L.sh*0.028,z=addZ(L.sx+L.sw*(0.66+r*0.075),L.gy+dy,r===0?1:rz(),0.6+dy/L.sh*1.2,0);z.tg=6;P.push(z);}
SPX.pins=P;SPX.ball={on:0,x:0,y:0,vx:0,r:15*u,rot:0};
later(0.3,function(){big('ゾンビボウリング',LVS[c],28,'pop',1.2,0.2);});
later(0.9,function(){SPX.ball.on=1;bub('ストライクを ねらうぞ!',1,1.2);snd('pop');});
later(1.8,function(){bub('こいや〜',0,0.9,P[0].x-30*u,P[0].y-80*u);bub('ウガ',0,0.9,P[6].x-20*u,P[6].y-80*u);});
later(2.4,function(){pushStart(c,2.0,bowlRoll,'投げろ!');});}
function bowlRoll(){var b=SPX.ball;swing();snd('whoosh');H.fr=1;later(0.2,function(){H.fr=0;});
b.on=2;b.x=H.x+40*u;b.y=L.gy-b.r;b.vx=(L.sx+L.sw*0.6-b.x)/1.5;snd('rumble',0.8);slow(0.45,1.2);tw(CAM,{k:1.3,x:L.sx+L.sw*0.68,y:L.gy-50*u,lb:1},0.9,4,0.3);}
function bowlHit(){var c=SPX.c,v=PL.end,b=SPX.ball,i,P=SPX.pins;tw(CAM,{k:1},0.5,1);
if(SPX.win){b.on=0;snd('pin');shk=1.8;vib(80);for(i=0;i<P.length;i++)killZ(P[i],1,1.3);st.kills+=P.length;SPX.pins=[];stars(L.sx+L.sw*0.72,L.gy-80*u,8);rocket(L.sx+L.sw*0.3,1,0.3);rocket(L.sx+L.sw*0.7,4,0.5);spWin('ストライク!!',1.8);}
else if(v===0){b.on=0;snd('pin');var keep=P[P.length-1];for(i=0;i<P.length-1;i++)killZ(P[i],1,1.1);keep.wob=1.4;st.kills+=P.length-1;SPX.pins=[keep];later(1.2,function(){bub('セーフ!',0,1.1,keep.x-40*u,keep.y-90*u);big('1本 のこった…','blue',28,'pop',1.3,0.34);zuko();});spLose(2.6);}
else if(v===1){b.on=0;big('ガター…','blue',34,'pop',1.3,0.34);snd('zuko');later(0.6,function(){bub('へへーん',0,1.1,P[0].x-40*u,P[0].y-90*u);});spLose(2.1);}
else{b.vx=-Math.abs(b.vx)*1.15;b.on=2;snd('boing');shk=0.8;bub('ボヨーン',0,0.8,P[0].x-30*u,P[0].y-90*u);spLose(2.4);}}
// ---------- おもしろリーチの 毎コマ・描く ----------
function spTick(d){if(!SPX||scene!=='sp')return;var k=SPX.k,i,z;
if(k==='cook'){if(SPX.cook){SPX.ct=(SPX.ct||0)-d;if(SPX.ct<=0){SPX.ct=0.17;swing();part(H.x+46*u,H.y-80*u,(40+R()*80)*u,-(150+R()*120)*u,0.6,0.8,[3,4,1][Math.floor(R()*3)],700*u);if(R()<0.3)snd('sizzle');}}
if(B){B.rot=SPX.dance?Math.sin(now*9)*0.12:Math.sin(now*5)*0.04;if(SPX.dance)B.y=L.gy-Math.abs(Math.sin(now*9))*18*u;if(R()<d*6)part(B.x-86*u*B.s,L.gy-36*u,(R()-0.5)*20*u,-(50+R()*40)*u,1.3,1.4,5,-10*u);}
if(R()<d*5)part(H.x+62*u,L.gy-36*u,(R()-0.5)*20*u,-(50+R()*40)*u,1.2,1.1,6,-10*u);}
else if(k==='bon'){if(SPX.dc){SPX.bt-=d;if(SPX.bt<=0){SPX.bt=SPX.tempo;SPX.beat++;snd('taiko',0.8);if(H.fr!==3){H.flip=!H.flip;tw(H,{jy:10*u},0.07,1);tw(H,{jy:0},0.12,2,0.08);}shk=Math.max(shk,0.2);}}
for(i=0;i<Z.length;i++){z=Z[i];if(z.tg!==7)continue;z.ang+=d*0.5*(0.5/SPX.tempo);var sn=Math.sin(z.ang);z.x=L.cx+Math.cos(z.ang)*L.sw*0.34;z.y=L.gy-L.sh*0.06+sn*L.sh*0.045;z.s=0.7+0.14*(sn+1)/2;z.dir=SPX.beat%2?1:-1;z.ph+=d*4;}}
else if(k==='truck'){SPX.sc+=d*620*u*SPX.v;SPX.rt=(SPX.rt||0)-d*SPX.v;if(SPX.rt<=0){SPX.rt=0.42;snd('rail');}if(!SPX.hang){H.jy=Math.abs(Math.sin(now*15))*2*u;SPX.cx=H.x;}else SPX.cx+=d*260*u;
if(R()<d*8)part(SPX.cx-20*u,L.gy+2*u,-(80+R()*120)*u,-(40+R()*80)*u,0.4,0.6,1,500*u);
z=SPX.gz;if(z&&z.st===0&&z.tg===8)z.y=L.gy-10*u-Math.abs(Math.sin(now*13+1))*3*u;}
else if(k==='tower'){var sw=SPX.sa*Math.sin(now*7),cs=Math.cos(sw),sn2=Math.sin(sw),rh=34*u,sp=30*u;
for(i=0;i<SPX.tw.length;i++){z=SPX.tw[i];if(z.tg!==9)continue;var dx=z.tj*sp,dy=-z.tr*rh,tx=SPX.bx+dx*cs-dy*sn2,ty=L.gy+dx*sn2+dy*cs;if(z.x0===undefined){z.x0=z.x;z.y0=z.y;}z.x=z.x0+(tx-z.x0)*z.lift;z.y=z.y0+(ty-z.y0)*z.lift-Math.sin(z.lift*PI)*40*u;z.rot=sw*z.lift;}}
else if(k==='janken'){if(B&&SPX.dance){B.y=L.gy-Math.abs(Math.sin(now*9))*18*u;B.rot=Math.sin(now*9)*0.12;}}
else if(k==='bowl'){var b=SPX.ball;if(b.on===2){b.x+=b.vx*d;b.rot+=d*12*(b.vx>0?1:-1);if(PL.end===1&&!SPX.win&&b.vx>0)b.y+=d*55*u;if(R()<0.7)part(b.x,b.y,(R()-0.5)*40*u,-(R()*40)*u,0.5,0.9,lvg(SPX.c),0);
if(b.vx>0&&b.x>=L.sx+L.sw*0.6){b.on=3;bowlHit();}
else if(b.vx<0&&b.x<=H.x+20*u){b.on=0;H.fr=3;tw(H,{rot:-1.5,x:H.x-30*u},0.3,1);stars(H.x,H.y-120*u,6);snd('boing');shk=1;big('はねかえった!?','blue',30,'pop',1.3,0.34);}}
for(i=0;i<Z.length;i++){z=Z[i];if(z.wob>0){z.wob-=d;z.rot=Math.sin(now*12)*0.35*Math.min(1,z.wob);}}}
}
function drawPot(x,y,s,col,gi){g.fillStyle='#1a1418';ell(g,x,y-22*s,30*s,8*s,0);g.fill();
g.fillStyle=LG(g,x-30*s,0,x+30*s,0,[0,'#2a2430',0.5,'#5a5262',1,'#1a1418']);g.beginPath();g.moveTo(x-30*s,y-22*s);g.quadraticCurveTo(x-32*s,y+2*s,x-18*s,y+4*s);g.lineTo(x+18*s,y+4*s);g.quadraticCurveTo(x+32*s,y+2*s,x+30*s,y-22*s);g.closePath();g.fill();
g.fillStyle=col;ell(g,x,y-22*s,26*s,6*s,0);g.fill();
g.globalCompositeOperation='lighter';g.globalAlpha=0.5;g.drawImage(GL[gi],x-40*s,y-62*s,80*s,70*s);g.globalAlpha=0.8;
g.fillStyle='#ff7a2a';for(var i=0;i<3;i++){var fx=x-14*s+i*14*s,fh=(8+4*Math.sin(now*20+i))*s;g.beginPath();g.moveTo(fx-5*s,y+10*s);g.quadraticCurveTo(fx,y+10*s-fh*2,fx+5*s,y+10*s);g.fill();}g.globalCompositeOperation='source-over';g.globalAlpha=1;}
function spDrawBack(){if(!SPX)return;var k=SPX.k,i,x,per,o;
if(k==='bon')drawYagura();
else if(k==='truck'){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(L.sx-CM,L.sy-CM,L.sw+2*CM,L.sh+2*CM);
per=L.sw*0.45;o=SPX.sc*0.5%per;g.fillStyle='#0c0a1a';for(i=-1;i<4;i++){x=L.sx+i*per-o;poly(g,[x,L.sy-CM,x+per*0.4,L.sy-CM,x+per*0.22,L.sy+L.sh*0.35]);g.fill();poly(g,[x+per*0.5,L.gy+4,x+per*0.62,L.gy-L.sh*0.28,x+per*0.74,L.gy+4]);g.fill();}
var y1=L.gy+4*u,tp=26*u,o2=SPX.sc%tp;g.fillStyle='#4a3020';for(x=L.sx-o2;x<L.sx+L.sw+tp;x+=tp)g.fillRect(x,y1-3*u,8*u,10*u);
g.fillStyle='#9a9aaa';g.fillRect(L.sx-CM,y1-2*u,L.sw+2*CM,2.5*u);g.fillRect(L.sx-CM,y1+4*u,L.sw+2*CM,2.5*u);
if(SPX.fork){x=L.sx+L.sw*0.9;g.fillStyle='#5a3a1a';g.fillRect(x-2*u,L.gy-70*u,4*u,70*u);rr(g,x-26*u,L.gy-94*u,52*u,26*u,4*u);g.fill();fp(g,[x-22*u,L.gy-81*u,x-8*u,L.gy-90*u,x-8*u,L.gy-72*u],SPX.fork===2&&SPX.win?'#ffffff':'#7aff8a');fp(g,[x+22*u,L.gy-81*u,x+8*u,L.gy-90*u,x+8*u,L.gy-72*u],'#ff7a7a');}}}
function spDrawFront(){if(!SPX)return;var k=SPX.k,i,z,n=0;
if(k==='cook'){drawPot(H.x+62*u,L.gy,u,'#ffb030',6);if(B)drawPot(B.x-86*u*B.s,L.gy,u*1.1,'#b05ad8',5);
if(SPX.cards)for(i=0;i<Z.length;i++){z=Z[i];if(z.tg!==6||z.st!==0)continue;var cx=z.x,cy=z.y-100*ZS*u*z.s-34*u;line(g,[cx,cy+14*u,cx,cy+44*u],'#6a4a2a',3*u);rr(g,cx-22*u,cy-17*u,44*u,32*u,5*u);g.fillStyle='#fffdf4';g.fill();g.strokeStyle=LVC[SPX.c];g.lineWidth=3*u;g.stroke();hudText(SPX.cards[n%3],cx,cy,Math.round(19*su),SPX.win?'#e0202a':'#3a3a6a');n++;}}
else if(k==='truck'){drawCart(SPX.cx,L.gy,u);z=SPX.gz;if(z&&z.st===0&&z.tg===8)drawCart(z.x,L.gy,u);}
else if(k==='janken'){var sh=SPX.sh?Math.sin(now*30)*4*u:0;drawHand(H.x+34*u,H.y-178*u+sh,30*u,SPX.hh,LVC[SPX.c]);if(B&&B.a>0.3)drawHand(B.x-80*u*B.s,B.y-206*u*B.s-sh,30*u*(SPX.big&&SPX.bh===0?1.7:1),SPX.bh,'#a050e0');
if(SPX.zz&&B)for(i=0;i<3;i++){var zt=(now*0.8+i/3)%1;hudText('Z',B.x-40*u+zt*30*u,B.y-150*u*B.s-zt*60*u,Math.round((14+zt*10)*su),'#c8d8ff');}}
else if(k==='bowl'){var b=SPX.ball;if(b.on){var bx=b.on===1?H.x+30*u:b.x,by=b.on===1?H.y-60*u:b.y,br=b.r;g.globalCompositeOperation='lighter';g.globalAlpha=0.7;g.drawImage(GL[lvg(SPX.c)],bx-br*3,by-br*3,br*6,br*6);g.globalAlpha=1;g.globalCompositeOperation='source-over';
g.fillStyle=RG(g,bx-br*0.35,by-br*0.4,1,bx,by,br,[0,'#ffffff',0.35,LVC[SPX.c],1,'#1a0a2a']);circ(g,bx,by,br);g.fill();g.fillStyle='rgba(0,0,0,.55)';for(i=0;i<3;i++){var aa=b.rot+i*0.6;circ(g,bx+Math.cos(aa)*br*0.45,by+Math.sin(aa)*br*0.45,br*0.12);g.fill();}}}}
// ---------- 場面ごとの うごき ----------
function sceneTick(d){
if(scene==='field'&&(phase==='idle'||phase==='spin')){
ambT-=d;var n=0,i,z;for(i=0;i<Z.length;i++)if(Z[i].st===0&&Z[i].tg!==1)n++;
if(ambT<=0&&n<3){ambT=2+R()*2.5;addZ(L.sx+L.sw+30*u,L.gy-R()*L.sh*0.04,rz(),0.8+R()*0.15,-(16+R()*12));}
for(i=0;i<Z.length;i++){z=Z[i];if(z.st===0&&!z.tg&&z.x<H.x+62*u&&z.x>H.x-10*u){swing();killZ(z,1,0.8);}}
}
gunTick(d);rushTick(d);spTick(d);
}
// ---------- ボタン ----------
function mainBtn(){
if(push){pressPush();return;}
if(phase==='win'){ffw=true;return;}
if(phase==='rush'&&rush&&rush.on){rushTap();return;}
if(phase==='result'){sfx('click');closeResult();return;}
if(phase==='spin'){stopReq();return;}
if(phase==='idle'){startSpin();}
}
function updBtns(){
if(dead)return;var m=freeM||BETS[st.bet];
bBet.innerHTML=freeM?'無料<b>'+3*m+'</b>枚分':'入れる<b>'+3*m+'</b>枚';bBet.disabled=phase!=='idle'||!!freeM;
bAuto.innerHTML=auto?'オート<b>■</b>':'オート<b>▶</b>';bAuto.className='omu-b'+(auto?' on':'');
var t='スピン',c='omu-b omu-sp';
if(push){t='PUSH!';c+=' push';}else if(phase==='rush'&&rush&&rush.on){t='連打!';c+=' rush';}else if(phase==='spin'){t='とめる';c+=' stop';}else if(phase==='result')t='つぎへ';else if(phase==='win')t='はやく';
bSpin.innerHTML=t;bSpin.className=c;bSpin.disabled=!(push||phase==='idle'||phase==='spin'||phase==='result'||phase==='win'||(phase==='rush'&&rush&&rush.on));
}
function onTap(){if(dead||modal)return;if(push){pressPush();return;}if(phase==='win'){ffw=true;return;}if(phase==='rush'&&rush&&rush.on){rushTap();return;}if(phase==='result'){closeResult();return;}if(phase==='spin')stopReq();else if(phase==='idle'&&scene==='field')idlePoke();}
// 2026-12-06 足した遊び: 待っている間に 画面をタップすると 勇者が 近くのゾンビを ポコッ(見た目だけ。メダル・くじには 関係ない)
var pokeT=0,pokeN=0,pokeLast=0,POKE=['ポコッ','いてっ','ひえ〜','またね〜','ぐえっ','おたすけ〜','あ〜れ〜','ちょっと!','なんで〜','ふぎゃ'];
function idlePoke(){
if(now-pokeT<0.3)return;pokeT=now;if(now-pokeLast>5)pokeN=0;pokeLast=now;pokeN++;
var z=nearZ(H.x,true,true),home=L.sx+L.sw*0.2;
if(!z){swing();if(pokeN%5===0)bub(pokeN>=10?'ゾンビ… こない…':'だれも いない…',0,1.1,H.x+30*u,H.y-120*u);return;}
var f=z.x>=H.x?1:-1;H.flip=f<0;tw(H,{x:Math.max(L.sx+30*u,Math.min(L.sx+L.sw-30*u,z.x-f*48*u))},0.1,1);
later(0.09,function(){if(dead)return;swing();if(z.st===0)killZ(z,f,0.9+Math.min(0.7,pokeN*0.05));
var t=pokeN>=12&&pokeN%4===0?'もう ゆるして〜':pokeN===8?'つよすぎ!':POKE[Math.floor(R()*POKE.length)];
bub(t,pokeN>=8?2:0,1.0,z.x,z.y-95*ZS*u*z.s);shk=Math.max(shk,0.22);if(pokeN%10===0){flash('#fff',0.15,0.35);burst(z.x,z.y-50*ZS*u*z.s,10,1,260,1.1);}});
later(0.65,function(){if(dead||scene!=='field'||(phase!=='idle'&&phase!=='spin'))return;H.flip=false;tw(H,{x:home},0.35,2);});
}
function onTouch(e){if(e.cancelable)e.preventDefault();onTap();}
function onMouse(){onTap();}
cv.addEventListener('touchstart',onTouch,false);cv.addEventListener('mousedown',onMouse,false);
// ---------- 遊び方・図鑑 ----------
function closeModal(){if(modal){if(modal.parentNode)wrap.removeChild(modal);modal=null;}}
function openModal(html){closeModal();modal=document.createElement('div');modal.className='omu-md';
modal.innerHTML='<div class="omu-sh"><button class="omu-x">とじる</button>'+html+'</div>';
modal.onclick=function(e){if(e.target===modal||e.target.className==='omu-x'){sfx('click');closeModal();}};wrap.appendChild(modal);return modal;}
function lv(i){return '<span class="omu-lv" style="background:'+(i===4?'linear-gradient(90deg,#ff7a9a,#ffe07a,#7affb0,#7ac8ff,#d09aff)':LVC[i])+'">'+LVN[i]+'</span>';}
function openHelp(){
var m=freeM||BETS[st.bet];
openModal('<h2>地底無双 の 遊び方</h2>'+
'<p>地下の洞窟に ゾンビが あふれた! 光の剣の勇者が なぎ倒します。<br>1回 <b>'+3*m+'枚</b>(ベットで 3・6・15枚。もらえる枚数も 同じ倍)。</p>'+
'<h3>3つの 数字が そろうと 大当たり</h3><p>左と右が そろうと <b>リーチ</b>。まん中も そろえば 大当たり(およそ 112回に 1回)。<br>「とめる」を押すと はやく止まります(結果は 回したときに 決まっています)。</p>'+
'<h3>小さな 当たり('+3*m+'枚のとき)</h3><p>・<b>リプレイ</b>: つぎの1回が 無料<br>・<b>ポーション</b>: '+POT*m+'枚<br>・<b>宝箱</b>: '+BOX*m+'枚</p>'+
'<h3>無双ラッシュ</h3><p>大当たりで はじまります。勇者が ゾンビを なぎ倒し、<b>倒した数 × '+m+'枚</b> もらえます(1セット 30〜150体)。<br>セットのあとの <b>継続バトル</b> に勝つと、つぎのセットへ。<br>継続率: <b>7で そろうと 80%</b>・ほかの数字は 50%。<br>連打すると はやく倒せます(倒す数は かわりません)。</p>'+
'<h3>演出と 色</h3><p>予告(セリフ・看板・コウモリ・群れ・くしゃみ・落下物・合唱・しゃべる宝箱・地ゆれ・ひび割れ・虹たいまつ・剣光・カットイン)と リーチと ボタンには 色が あります。<br>'+lv(0)+lv(1)+lv(2)+lv(3)+lv(4)+' の順に、<b>いま回した この1回</b>が 当たりのことが 多くなります。虹は かならず当たり。</p>'+
'<p>リーチは ノーマル → 群れ突破 → 大ボス戦 → <b>おもしろリーチ</b> → 最終決戦 と 発展するほど 当たりやすい演出です。<br>おもしろリーチは 6つ: 料理対決・ゾンビ盆踊り・トロッコ大追跡・組体操タワー・ジャンケン大将戦・ゾンビボウリング。外れても なにかが 起きます。</p>'+
'<p>外れたように 見えても、<b>逆転</b>(お母さん・巨大ニワトリ・ちゃぶ台返し・じつは いい人・復活)で 当たることも あります。逆転は 当たりのときだけ です。<b>つぎの回のことは わかりません。</b></p>'+
'<p>大当たりの 演出中は タッチすると はやく 進みます。</p>'+
'<h3>そのほか</h3><p>・300回 つづけて 大当たりが ないと、その次は かならず 大当たり(天井)。<br>・ごくまれに <b>島の大JP</b>(3つの台で ためている メダル)。<br>・倒した ゾンビの 合計で 勇者が つよくなり、剣と よろいが かわります。<br>・図鑑に 出会った 演出と ボスが のこります(うめても メダルは もらえません。記念の 記録です)。<br>・ながく遊ぶと、入れたメダル100枚につき 平均で およそ96枚が もどるように 作ってあります。へることの ほうが 多いです。</p>'+
'<p class="omu-note">メダルは 本物のお金では ありません。お金で買えず、換金も できません。人に わたすことも できません。遊びすぎに 気をつけてね。</p>');
}
var BOOK=[['y_serif','セリフ予告',1],['y_horde','群れ予告',1],['y_quake','地ゆれ予告',2],['y_slash','剣光予告',3],['y_cut0','カットイン 青',1],['y_cut1','カットイン 緑',2],['y_cut2','カットイン 赤',3],['y_cut3','カットイン 金',4],['y_cut4','カットイン 虹',5],
['r_n','ノーマルリーチ',1],['r_gun','群れ突破リーチ',2],['r_boss','大ボス戦リーチ',3],['r_fin','最終決戦リーチ',4],['btn0','ボタン 青',1],['btn1','ボタン 緑',2],['btn2','ボタン 赤',3],['btn3','ボタン 金',4],['btn4','ボタン 虹',5],
['zen','全回転',5],['rev','復活',4],['up','覚醒(7に かわる)',4],['jp','島の大JP',5],
['y_kanban','看板予告',1],['y_bat','コウモリ予告',1],['y_sneeze','くしゃみ予告',2],['y_fall','落下物予告',2],['y_chorus','ゾンビ合唱予告',2],['y_talk','しゃべる宝箱予告',2],['y_crack','ひび割れ予告',3],['y_torch','虹たいまつ予告',3],['y_cutz','ゾンビ カットイン',2],
['sp_cook','料理対決リーチ',3],['sp_bon','ゾンビ盆踊りリーチ',3],['sp_truck','トロッコ大追跡リーチ',3],['sp_tower','組体操タワーリーチ',3],['sp_janken','ジャンケン大将戦リーチ',3],['sp_bowl','ゾンビボウリングリーチ',3],
['rv_mama','逆転 お母さん登場',5],['rv_tori','逆転 巨大ニワトリ',5],['rv_chabu','逆転 ちゃぶ台返し',5],['rv_iihito','逆転 じつは いい人',5]];
function openBook(){
var i,h='<h2>図鑑</h2><div class="omu-row"><canvas id="omuHero" width="120" height="150" style="width:84px;height:105px"></canvas><span><b>'+RANKS[rk].n+'</b><br>'+RANKS[rk].sw+'<br>倒したゾンビ <b>'+fmt(st.kills)+'</b>体'+(RANKS[rk+1]?'<br>つぎ('+RANKS[rk+1].n+')まで あと '+fmt(RANKS[rk+1].need-st.kills)+'体':'<br>いちばん上の 位です!')+'</span></div>';
h+='<h3>記録</h3><div class="omu-g"><div>回した回数 <b>'+fmt(st.spins)+'</b></div><div>大当たり <b>'+fmt(st.hits)+'</b>回</div><div>いちばん長い 連チャン <b>'+st.chain+'</b></div><div>1回の いちばん多い獲得 <b>'+fmt(st.best)+'</b>枚</div><div>島の大JP <b>'+st.jp+'</b>回</div><div>出会った ゾンビ <b>'+st.zs.filter(function(v){return v;}).length+'</b>/'+ZC.length+'</div></div>';
h+='<h3>ボス</h3>';for(i=0;i<BOSS.length;i++)h+='<div class="omu-row"><canvas data-b="'+i+'" width="96" height="96" style="width:64px;height:64px"></canvas><span>'+(st.bs[i]?'<b>'+BOSS[i].n+'</b><br>'+BOSS[i].d+'<br>出会った '+st.bs[i]+'回・たおした '+st.bw[i]+'回':'<b>？？？</b><br>まだ 出会っていない')+'</span></div>';
h+='<h3>ゾンビ</h3><div class="omu-g">';for(i=0;i<ZC.length;i++)h+='<div'+(st.zs[i]?'':' class="no"')+'><canvas data-z="'+i+'" width="48" height="60" style="width:32px;height:40px;vertical-align:middle;margin-right:6px"></canvas>'+(st.zs[i]?ZN[i]:'？？？')+'</div>';h+='</div>';
h+='<h3>演出(★が多いほど めずらしい)</h3><div class="omu-g">';
for(i=0;i<BOOK.length;i++){var s=st.seen[BOOK[i][0]]|0,sr='';for(var j=0;j<BOOK[i][2];j++)sr+='★';h+='<div'+(s?'':' class="no"')+'>'+(s?BOOK[i][1]:'？？？')+'<br><span style="color:#ffd23a">'+sr+'</span>'+(s?' '+s+'回':'')+'</div>';}
h+='</div><h3>勇者の 位</h3><p>';for(i=0;i<RANKS.length;i++)h+=(i===rk?'<b>▶ ':'')+RANKS[i].n+'('+RANKS[i].sw+')… '+fmt(RANKS[i].need)+'体'+(i===rk?'</b>':'')+'<br>';
h+='</p><p class="omu-note">図鑑を うめても メダルや 品物は もらえません。この端末の中だけの 記念の 記録です。</p>';
var md=openModal(h),c=md.querySelector('#omuHero'),x,cs=md.getElementsByTagName('canvas');
if(c){x=c.getContext('2d');x.drawImage(HB[4],10,8,100,140);
x.save();x.translate(66+Math.cos(-1.95)*22,66+Math.sin(-1.95)*22);x.rotate(-1.95);x.globalCompositeOperation='lighter';x.drawImage(SWG,-24,-25,140,50);x.globalCompositeOperation='source-over';x.drawImage(SWI,-14,-15,120,30);x.restore();}
for(i=0;i<cs.length;i++){var zq=cs[i].getAttribute('data-z');if(zq!==null){zq=+zq;x=cs[i].getContext('2d');x.drawImage(ZI[zq*2],0,0,48,60);if(!st.zs[zq]){x.globalCompositeOperation='source-in';x.fillStyle='#3a2a5a';x.fillRect(0,0,48,60);}continue;}
var b=cs[i].getAttribute('data-b');if(b===null)continue;b=+b;x=cs[i].getContext('2d');var bi=bossImg(b);x.drawImage(st.bs[b]?bi.img:bi.wh,0,0,96,96);if(!st.bs[b]){x.globalCompositeOperation='source-in';x.fillStyle='#3a2a5a';x.fillRect(0,0,96,96);}}
}
// ---------- 毎コマ ----------
function tick(dt){
if(dead)return;
var dt0=Math.min(0.1,dt||0.016);dt=Math.min(0.05,dt||0.016)*SPD*(ffw&&phase==='win'?3:1);
if(slowT>0){slowT-=dt;if(slowT<=0)slowF=1;}
var d=dt*slowF;now+=d;
for(var i=0;i<timers.length;i++)if(now>=timers[i].at){var f=timers[i].fn;timers.splice(i,1);i--;f();if(dead)return;}
tickTw();tickReels(d);tickZ(d);tickPT(d);sceneTick(d);if(B&&B.hit>0)B.hit-=d;
if(H.gh>0){H.gh-=d;H.hist.unshift(H.x,H.y-H.jy,H.fr,H.flip?1:0);if(H.hist.length>20)H.hist.length=20;}else if(H.hist.length)H.hist.length=0;
if(hb&&phase==='act'){hbT-=d;if(hbT<=0){hbT=scol>=2?0.55:0.75;snd('heart');hbP=1;}}hbP=Math.max(0,hbP-d*3);
for(i=0;i<FX.length;i++)if(now-FX[i].t0>FX[i].d){FX.splice(i,1);i--;}
shk=Math.max(0,shk-d*2.4);
if(push&&now>push.end)pressPush();
if(phase==='idle'&&pw<8){bossImg(pw);pw++;}
var t0=performance.now();render();lastMs=performance.now()-t0;
if(!lowQ){qT+=dt0;qN++;if(qT>3){if(qT/qN>0.027&&DPR>1.2){lowQ=true;resize();}qT=0;qN=0;}}
}
var lastMs=0,pw=0,qT=0,qN=0;
function destroy(){
if(dead)return;
try{
if(due>0){if(O&&O.k==='hit')st.kills+=Math.round(due/curM);ctx.pay(due,'地底無双');due=0;}
if(jpDue){var v=ctx.jp.win();ctx.pay(v,'地底無双 島の大JP');jpDue=false;}
if(freeM){ctx.pay(3*freeM,'地底無双 リプレイ');freeM=0;}
save();
}catch(e){}
dead=true;timers=[];TW=[];Z=[];PT=[];FX=[];try{if(AU.o)AU.o.disconnect();}catch(e){}
cv.removeEventListener('touchstart',onTouch,false);cv.removeEventListener('mousedown',onMouse,false);
closeModal();if(wrap.parentNode)wrap.parentNode.removeChild(wrap);
}
resize();
return{
tick:tick,resize:resize,destroy:destroy,
// 試し用: window.__G.force('super' | 'supermiss' | 'normal' | 'normalhit' | 'gun' | 'gunhit' | 'final' | 'finalmiss' | 'revive' | 'zen' | 'yokoku' | 'hit' | 'seven' | 'up' | 'jp' | 'rush' | 'miss' | 'pot' | 'rep' | 'box'
//   | 'cook' 'bon' 'truck' 'tower' 'janken' 'bowl'(当たり。うしろに miss で 外れ) | 'rv_mama' 'rv_tori' 'rv_chabu' 'rv_iihito' 'rv_rev'(逆転) | 'yk_kanban' など(予告だけ)。くじの数は かえない)
force:function(k){force=k||'';},spin:function(){mainBtn();},help:openHelp,book:openBook,speed:function(k){SPD=k||1;},
push:function(){if(push)pressPush();},tap:function(){onTap();},
state:function(){return{phase:phase,scene:scene,sp:SPX?SPX.k:'',rv:PL?PL.rv:'',mom:!!MOM,tori:!!TORI,fr:CAM.fr,since:st.since,due:due,free:freeM,msg:msg,push:!!push,rush:rush?{i:rush.i,k:rush.k,tgt:rush.tgt,sets:rush.sets.length,on:rush.on}:null,
z:Z.length,pt:PT.length,o:O?{k:O.k,m:curM,v:O.sets?sum(O.sets)*curM:0,jp:O.jp}:null,won:won,fx:FX.length,ms:Math.round(lastMs*100)/100,lowQ:lowQ,dpr:DPR,kills:st.kills,rank:rk,reels:RE.map(function(r){return digitAt(r.p)+r.st[1];}).join(','),now:now};}
};
}
musou.title='地底無双(スロット)';
musou.M={sim:sim,decide:decide,plan:plan};
GAMES.musou=musou;
})();
