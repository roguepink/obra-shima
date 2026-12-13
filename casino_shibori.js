/* オブラ・エテルナ メダルの大広間 ── 月影バカラ「しぼりの間」(2026-12-06)
   元の遊び: バカラ(光=プレイヤー・影=バンカー)と、マカオで人気の「しぼり」(カードを はしから 少しずつ めくって ドキドキを長くする)。
   型: 光・影・ひきわけ・ペア に メダルを置く → 4まい配る → 自分の側の 2まいめ(と 3まいめ)を 指でなぞって しぼる → 9に近いほうが 勝ち。
   当たり外れは 配った しゅんかんに くじ(8デッキの山)で 決まる。しぼるのは 見せ方だけ。腕前では 変わらない。
   もどる割合は 光 約94%・影 約94%・ひきわけ 約95%・ペア 約96%(下の sim で確認)。決まり: docs/medal_dai.md・docs/medal_kimari.md
   (メダルは お金と関係ない・「次は当たりそう」と言わない・勝ち負けの 流れの表(罫線)は 出さない。演出は「いまの 1回」だけ)
   2026-12-06 みがき直し: 結果の画面で閉じると 2回はらうバグ・向きを変えると カードが ずれるバグ・横向きで ボタンが はみ出すのを 直した。
   ヨイヅキさんの 表情(しぼりを じーっ・キラキラ目)と ひとこと・連勝の 演出・折り目から もれる光・山と 宮殿・賭け場の しるし・チップ・手ぶくろ を 描きなおし。くじは そのまま */
(function(){
'use strict';
var GAMES=window.OBRA_casino_games=window.OBRA_casino_games||{};
var TAU=Math.PI*2,PI=Math.PI;
// ================= くじ(数字だけ。見た目とは 別) =================
// 8デッキ(416まい)。のこり 70まいより へったら まぜなおす。カード r:1〜13(11〜13 は 絵札)・s:0〜3(月のかたち)。点は 10・絵札が 0。
// 払い(もどる枚数。賭けた分も ふくむ):
//   光 の勝ち ×2 / 影 の勝ち ×2(影が 6 で勝つと ×1.5)/ ひきわけ のとき 光と影に 賭けた分は 半分もどる
//   ひきわけ ×10 / 光ペア・影ペア(さいしょの2まいが 同じ数) ×12・同じ月の形の ペアは ×16
// 半分(0.5まい)は「はんぱ」に ためて、1まいに なったら はらう(もどる割合を ぴったり守るため)。
var DECKS=8,CUT=70,PAYP=2,PAYB=2,PAYB6=1.5,TIEBACK=0.5,PAYT=10,PAYPR=12,PAYPS=16,MAXBET=30;
function mkShoe(R){var a=[],d,s,r,i,j,t;for(d=0;d<DECKS;d++)for(s=0;s<4;s++)for(r=1;r<=13;r++)a.push({r:r,s:s});
for(i=a.length-1;i>0;i--){j=Math.floor(R()*(i+1));t=a[i];a[i]=a[j];a[j]=t;}return a;}
function val(c){return c.r>=10?0:c.r;}
function tot(a){var s=0,i;for(i=0;i<a.length;i++)s+=val(a[i]);return s%10;}
function bankerDraws(bt,p3){if(p3<0)return bt<=5;if(bt<=2)return true;if(bt===3)return p3!==8;if(bt===4)return p3>=2&&p3<=7;if(bt===5)return p3>=4&&p3<=7;if(bt===6)return p3===6||p3===7;return false;}
// 1回ぶん配る(山から 取る)。結果の 数字だけを 返す
function deal(shoe){
var P=[shoe.pop()],B=[shoe.pop()];P.push(shoe.pop());B.push(shoe.pop());
var pt=tot(P),bt=tot(B),nat=pt>=8||bt>=8,p3=-1;
if(!nat){if(pt<=5){P.push(shoe.pop());p3=val(P[2]);}if(bankerDraws(bt,p3))B.push(shoe.pop());}
pt=tot(P);bt=tot(B);
return{P:P,B:B,pt:pt,bt:bt,nat:nat,pn:nat&&tot(P.slice(0,2))>=8,bn:nat&&tot(B.slice(0,2))>=8,
w:pt===bt?'T':pt>bt?'P':'B',pp:P[0].r===P[1].r,ps:P[0].r===P[1].r&&P[0].s===P[1].s,bp:B[0].r===B[1].r,bs:B[0].r===B[1].r&&B[0].s===B[1].s};}
// 払い(賭け b={P,B,T,PP,BP} にたいして もどる枚数。小数 0.5 も ありえる)
function settle(o,b){var r={P:0,B:0,T:0,PP:0,BP:0};
if(o.w==='P')r.P=b.P*PAYP;else if(o.w==='T')r.P=b.P*TIEBACK;
if(o.w==='B')r.B=b.B*(o.bt===6?PAYB6:PAYB);else if(o.w==='T')r.B=b.B*TIEBACK;
if(o.w==='T')r.T=b.T*PAYT;
if(o.pp)r.PP=b.PP*(o.ps?PAYPS:PAYPR);
if(o.bp)r.BP=b.BP*(o.bs?PAYPS:PAYPR);
r.sum=r.P+r.B+r.T+r.PP+r.BP;return r;}
// 試し用: のぞむ結果が 出るまで べつの山で 配りなおす(本当の山は さわらない)
var FORCE={p:function(o){return o.w==='P';},b:function(o){return o.w==='B';},tie:function(o){return o.w==='T';},lose:function(o){return o.w==='B';},
ppair:function(o){return o.pp&&!o.ps;},bpair:function(o){return o.bp&&!o.bs;},spair:function(o){return o.ps;},
n9:function(o){return o.w==='P'&&o.pn&&tot(o.P.slice(0,2))===9;},b6:function(o){return o.w==='B'&&o.bt===6;},
p3:function(o){return o.P.length===3&&o.B.length===2;},b3:function(o){return o.P.length===3&&o.B.length===3;},
rainbow:function(o){return o.w==='P';},crumple:function(o){return true;},blow:function(o){return true;},nat:function(o){return o.nat;}};
function decide(R,shoe,force){
if(force&&FORCE[force]){var t=0,s=mkShoe(R),o;while(t++<40000){if(s.length<CUT)s=mkShoe(R);o=deal(s);if(FORCE[force](o))return o;}}
return deal(shoe);}
// 数字だけで n 回 配って、賭け場所ごとの もどる割合を 確かめる(どこも 1まいずつ 賭けたとして)
function sim(n){
var R=Math.random,shoe=mkShoe(R),i,o,s={P:0,B:0,T:0,PP:0,BP:0},c={P:0,B:0,T:0,pp:0,ps:0,n9:0,b6:0,nat:0,three:0},b={P:1,B:1,T:1,PP:1,BP:1},r,k;
for(i=0;i<n;i++){if(shoe.length<CUT)shoe=mkShoe(R);o=deal(shoe);r=settle(o,b);for(k in s)s[k]+=r[k];c[o.w]++;if(o.pp)c.pp++;if(o.ps)c.ps++;if(o.nat)c.nat++;if(o.P.length+o.B.length>4)c.three++;
if(o.w==='B'&&o.bt===6)c.b6++;if(o.pn&&tot(o.P.slice(0,2))===9&&o.w==='P')c.n9++;}
function r4(x){return Math.round(x*10000)/10000;}
var mix=(s.P*10+s.B*10+s.T*2+s.PP+s.BP)/(n*24);
return{rounds:n,rtpP:r4(s.P/n),rtpB:r4(s.B/n),rtpT:r4(s.T/n),rtpPP:r4(s.PP/n),rtpBP:r4(s.BP/n),rtpMix:r4(mix),
winP:r4(c.P/n),winB:r4(c.B/n),tie:r4(c.T/n),pairP:r4(c.pp/n),suitedP:r4(c.ps/n),natural:r4(c.nat/n),thirdCard:r4(c.three/n),bank6:r4(c.b6/n),pNat9Win:r4(c.n9/n)};
}
// ================= 見せ方(くじの あとで 決める。もどる割合には 関係ない) =================
// 期待の色: 0青 1緑 2赤 3金 4虹(虹は 勝つときだけ)。しぼるカードの うらの光と、しぼる前の 予告に 使う。
function wpick(R,w){var t=0,i,x;for(i=0;i<w.length;i++)t+=w[i];x=R()*t;for(i=0;i<w.length;i++){x-=w[i];if(x<0)return i;}return 0;}
var YKS=['kumo','nagare','dango','mochi','serif'];
function plan(R,o,b,force){
var ms=b.B>b.P?'B':'P',tb=b.P+b.B+b.T+b.PP+b.BP,ret=settle(o,b).sum,good=ret>tb,p={ms:ms,good:good,ret:ret,col:[],yk:[],blow:R()<0.35,full:false};
// しぼるのは 自分の側の 2まいめ と 3まいめ(あれば)。色は しぼるたびに 決める
for(var i=0;i<2;i++){var c=good?wpick(R,[6,16,30,33,15]):wpick(R,[52,30,15,3,0]);if(force==='rainbow'&&good)c=4;p.col.push(c);
var y=[],j;for(j=0;j<YKS.length;j++)if(R()<(good?0.4:0.16))y.push(YKS[j]);while(y.length>2)y.splice(Math.floor(R()*y.length),1);if(force==='rainbow')y=['mochi','serif'];p.yk.push(y);}
var mine=ms==='P'?o.P:o.B;
if((ms==='P'?o.pn:o.bn)&&tot(mine.slice(0,2))===9)p.full=true;
if(force==='blow')p.blow=true;if(force==='crumple')p.crumple=true;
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
function star5(g,x,y,r,ri){g.beginPath();for(var i=0;i<10;i++){var a=-PI/2+i*PI/5,q=i%2?ri:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}g.closePath();}
function spark4(g,x,y,r){g.beginPath();g.moveTo(x,y-r);g.quadraticCurveTo(x,y,x+r,y);g.quadraticCurveTo(x,y,x,y+r);g.quadraticCurveTo(x,y,x-r,y);g.quadraticCurveTo(x,y,x,y-r);}
function fmt(n){n=Math.floor(n);return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');}
var LVC=['#4aa8ff','#4af08a','#ff4a5a','#ffd23a','#ff7ae0'],LVN=['青','緑','赤','金','虹'];
// 月の形(カードの しるし)。0 満月(金)・1 半月(銀)・2 三日月(夕やけ)・3 新月(青いふち)
var SUIT=['満月','半月','三日月','新月'],SC=['#ffd24a','#e4ebf8','#ff9a4a','#6a8aff'],SC2=['#b8860e','#8a94ac','#c2461a','#1a2a7a'];
var RN=['','1','2','3','4','5','6','7','8','9','10','うさぎ騎士','月の姫','月の王'];
function pip(g,x,y,r,s,flip){
g.save();g.translate(x,y);if(flip)g.rotate(PI);
if(s===0){g.fillStyle=RG(g,-r*0.3,-r*0.3,r*0.1,0,0,r,[0,'#fff7d0',0.5,SC[0],1,SC2[0]]);circ(g,0,0,r);g.fill();g.fillStyle='rgba(150,100,10,.35)';circ(g,r*0.3,-r*0.15,r*0.22);g.fill();circ(g,-r*0.25,r*0.35,r*0.15);g.fill();}
else if(s===1){g.fillStyle='rgba(60,70,100,.5)';circ(g,0,0,r);g.fill();g.fillStyle=LG(g,-r,0,r,0,[0,'#ffffff',1,SC2[1]]);g.beginPath();g.arc(0,0,r,-PI/2,PI/2,true);g.closePath();g.fill();}
else if(s===2){g.fillStyle=LG(g,-r,-r,r,r,[0,'#ffe0a0',0.5,SC[2],1,SC2[2]]);g.beginPath();g.arc(0,0,r,0,TAU);g.arc(r*0.42,-r*0.2,r*0.82,0,TAU,true);g.fill('evenodd');}
else{g.fillStyle=RG(g,0,0,r*0.2,0,0,r,[0,'#1a2050',0.8,'#10143a',1,'#7aa0ff']);circ(g,0,0,r);g.fill();g.strokeStyle='#9ab8ff';g.lineWidth=Math.max(1,r*0.14);circ(g,0,0,r*0.9);g.stroke();g.fillStyle='#cfe0ff';star5(g,r*0.15,-r*0.1,r*0.28,r*0.12);g.fill();}
g.restore();}
// しるしの ならび(カードの中の 0〜1 の位置)
var PIPS={1:[[.5,.5]],2:[[.5,.17],[.5,.83]],3:[[.5,.17],[.5,.5],[.5,.83]],4:[[.28,.17],[.72,.17],[.28,.83],[.72,.83]],5:[[.28,.17],[.72,.17],[.5,.5],[.28,.83],[.72,.83]],
6:[[.28,.17],[.72,.17],[.28,.5],[.72,.5],[.28,.83],[.72,.83]],7:[[.28,.17],[.72,.17],[.5,.335],[.28,.5],[.72,.5],[.28,.83],[.72,.83]],
8:[[.28,.17],[.72,.17],[.5,.335],[.28,.5],[.72,.5],[.5,.665],[.28,.83],[.72,.83]],
9:[[.28,.15],[.72,.15],[.28,.383],[.72,.383],[.5,.5],[.28,.617],[.72,.617],[.28,.85],[.72,.85]],
10:[[.28,.15],[.72,.15],[.5,.27],[.28,.383],[.72,.383],[.28,.617],[.72,.617],[.5,.73],[.28,.85],[.72,.85]]};
function faceArt(g,w,h,c){
var s=c.s,r=c.r,i,u=w/100;
g.fillStyle=LG(g,0,0,0,h,[0,'#fffdf6',1,'#efe6d2']);rr(g,0,0,w,h,8*u);g.fill();
g.strokeStyle=SC2[s];g.lineWidth=2.2*u;rr(g,4*u,4*u,w-8*u,h-8*u,6*u);g.stroke();
g.strokeStyle='rgba(120,100,60,.25)';g.lineWidth=1*u;rr(g,7*u,7*u,w-14*u,h-14*u,4*u);g.stroke();
if(r<=10){var pr=r===1?22*u:r>=9?9.5*u:11*u,P2=PIPS[r];for(i=0;i<P2.length;i++)pip(g,P2[i][0]*w,P2[i][1]*h,pr,s,P2[i][1]>0.55);
if(r===1){g.strokeStyle=SC[s];g.lineWidth=1.5*u;for(i=0;i<8;i++){var a=i*TAU/8;g.beginPath();g.moveTo(w/2+Math.cos(a)*28*u,h/2+Math.sin(a)*28*u);g.lineTo(w/2+Math.cos(a)*36*u,h/2+Math.sin(a)*36*u);g.stroke();}}
return;}
// 絵札: 枠の中に 人物(うさぎ騎士・月の姫・月の王)
var fx=14*u,fy=14*u,fw=w-28*u,fh=h-28*u;
g.fillStyle=LG(g,0,fy,0,fy+fh,[0,'#1c1844',1,'#3a2a6a']);rr(g,fx,fy,fw,fh,5*u);g.fill();
g.strokeStyle=SC[s];g.lineWidth=2*u;rr(g,fx,fy,fw,fh,5*u);g.stroke();
for(i=0;i<14;i++){g.fillStyle='rgba(255,255,230,'+(0.3+(i%3)*0.2)+')';circ(g,fx+((i*37)%97)/97*fw,fy+((i*53)%89)/89*fh*0.5,0.9*u);g.fill();}
pip(g,w/2,fy+16*u,9*u,s,false);
var cx=w/2,cy=fy+fh*0.56;
g.save();g.translate(cx,cy);
// からだ
g.fillStyle=r===11?'#c8d4f0':r===12?'#f4b8d8':'#6a3ab0';g.beginPath();g.moveTo(-22*u,40*u);g.quadraticCurveTo(-20*u,4*u,0,0);g.quadraticCurveTo(20*u,4*u,22*u,40*u);g.closePath();g.fill();
g.fillStyle=SC[s];g.fillRect(-22*u,30*u,44*u,4*u);
if(r===11){// うさぎ騎士
g.fillStyle='#ffffff';ell(g,-7*u,-30*u,4*u,13*u,-0.15);g.fill();ell(g,7*u,-30*u,4*u,13*u,0.15);g.fill();g.fillStyle='#ffb8c8';ell(g,-7*u,-29*u,2*u,9*u,-0.15);g.fill();ell(g,7*u,-29*u,2*u,9*u,0.15);g.fill();
g.fillStyle='#ffffff';circ(g,0,-10*u,12*u);g.fill();g.fillStyle='#a0a8c0';rr(g,-13*u,-14*u,26*u,6*u,3*u);g.fill();
g.fillStyle='#d01a3a';circ(g,-4.5*u,-8*u,1.8*u);g.fill();circ(g,4.5*u,-8*u,1.8*u);g.fill();
g.strokeStyle='#d8dce8';g.lineWidth=3*u;g.beginPath();g.moveTo(18*u,30*u);g.lineTo(26*u,-14*u);g.stroke();g.fillStyle=SC[s];star5(g,26*u,-16*u,5*u,2.2*u);g.fill();}
else{// 姫・王
g.fillStyle='#f6e6d8';circ(g,0,-10*u,11*u);g.fill();
g.fillStyle=r===12?'#2a1a3a':'#e8e8f0';if(r===12){g.beginPath();g.arc(0,-12*u,13*u,PI,0);g.lineTo(13*u,10*u);g.lineTo(9*u,8*u);g.lineTo(8*u,-8*u);g.lineTo(-8*u,-8*u);g.lineTo(-9*u,8*u);g.lineTo(-13*u,10*u);g.closePath();g.fill();}
else{g.beginPath();g.moveTo(-9*u,-2*u);g.quadraticCurveTo(0,16*u,9*u,-2*u);g.lineTo(6*u,-4*u);g.quadraticCurveTo(0,4*u,-6*u,-4*u);g.closePath();g.fill();}
g.fillStyle='#3a2a2a';circ(g,-4*u,-11*u,1.4*u);g.fill();circ(g,4*u,-11*u,1.4*u);g.fill();
g.fillStyle=SC[s];g.beginPath();g.moveTo(-10*u,-20*u);g.lineTo(-10*u,-30*u);g.lineTo(-5*u,-24*u);g.lineTo(0,-33*u);g.lineTo(5*u,-24*u);g.lineTo(10*u,-30*u);g.lineTo(10*u,-20*u);g.closePath();g.fill();
if(r===13){g.strokeStyle='#d8b05a';g.lineWidth=2.5*u;g.beginPath();g.moveTo(-20*u,34*u);g.lineTo(-24*u,-6*u);g.stroke();pip(g,-24*u,-9*u,5*u,s,false);}
else{g.fillStyle='rgba(255,240,250,.85)';ell(g,0,28*u,24*u,8*u,0);g.fill();}}
g.restore();
g.font='700 '+Math.round(9*u)+'px '+SANS;g.textAlign='center';g.fillStyle='#f6e8c0';g.fillText(RN[r],w/2,fy+fh-6*u);
}
function backArt(g,w,h){
var u=w/100,i;
g.fillStyle=LG(g,0,0,w,h,[0,'#2a1c6a',0.5,'#160e44',1,'#2a1458']);rr(g,0,0,w,h,8*u);g.fill();
g.strokeStyle='#e3c27a';g.lineWidth=2*u;rr(g,5*u,5*u,w-10*u,h-10*u,6*u);g.stroke();
g.save();rr(g,9*u,9*u,w-18*u,h-18*u,4*u);g.clip();
g.strokeStyle='rgba(227,194,122,.22)';g.lineWidth=1*u;for(i=-20;i<30;i++){g.beginPath();g.moveTo(i*9*u,0);g.lineTo(i*9*u+h,h);g.stroke();g.beginPath();g.moveTo(i*9*u,h);g.lineTo(i*9*u+h,0);g.stroke();}
g.restore();
g.fillStyle='rgba(10,6,30,.85)';ell(g,w/2,h/2,30*u,40*u,0);g.fill();g.strokeStyle='#e3c27a';g.lineWidth=1.6*u;ell(g,w/2,h/2,30*u,40*u,0);g.stroke();
g.fillStyle=LG(g,0,h/2-26*u,0,h/2+26*u,[0,'#fff2b0',1,'#c8901a']);g.beginPath();g.arc(w/2-2*u,h/2,22*u,0,TAU);g.arc(w/2+8*u,h/2-6*u,19*u,0,TAU,true);g.fill('evenodd');
g.fillStyle='#fff6d0';star5(g,w/2+12*u,h/2+10*u,5*u,2.2*u);g.fill();
}
// ================= 台 =================
function shibori(ctx){
var root=ctx.root,dead=false,now=0,SPD=1,R=Math.random;
var SV=ctx.load('shibori')||{};
var st={rounds:SV.rounds|0,carry:+SV.carry||0,best:SV.best|0,seen:SV.seen||{},rec:SV.rec||{},chip:SV.chip|0,last:SV.last||null,won:SV.won|0,maxR:SV.maxR|0};
function save(){ctx.save('shibori',st);}
function rec(k,n){st.rec[k]=(st.rec[k]|0)+(n||1);}
function sfx(n){try{ctx.sfx(n);}catch(e){}}
function vib(ms){try{ctx.vibrate(ms);}catch(e){}}
// ---------- 音(台が 自分で 作る。ctx.ac が ないときは ctx.sfx に もどる。音量は ひかえめ・連打は 間引く) ----------
var AU={c:null,o:null,nb:null,last:{},w:0,n:0};
var SFB={deal:'click',flip:'stop',chip:'bet',rub:'',heart:'',roll:'tease',jaan:'win',win:'win',fanfare:'big',moon:'jp',lose:'lose',tie:'win',pair:'win',crumple:'drop',blow:'spin',dance:'coin',kira:'coin',coin:'coin',cough:'click',whoosh:'spin',tease:'tease',boing:'lose',bell:'reel'};
function auc(){if(AU.c)return AU.c.state==='closed'?null:AU.c;var c=null;try{c=ctx.ac?ctx.ac():null;}catch(e){c=null;}if(!c||!c.createOscillator)return null;
try{AU.o=c.createGain();AU.o.gain.value=1;AU.o.connect(c.destination);var n=c.sampleRate|0,b=c.createBuffer(1,n,c.sampleRate),dd=b.getChannelData(0);for(var i=0;i<n;i++)dd[i]=Math.random()*2-1;AU.nb=b;AU.c=c;}catch(e){return null;}return c;}
function os(c,f,len,vol,type,f2,dl,lfo,lfd){var t=c.currentTime+(dl||0),o=c.createOscillator(),gn=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+len);
gn.gain.setValueAtTime(0.0001,t);gn.gain.linearRampToValueAtTime(vol,t+0.01);gn.gain.exponentialRampToValueAtTime(0.0004,t+len);o.connect(gn);gn.connect(AU.o);
if(lfo){var l=c.createOscillator(),lg=c.createGain();l.frequency.value=lfo;lg.gain.value=lfd||10;l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+len+0.05);}o.start(t);o.stop(t+len+0.05);}
function nz(c,len,vol,ft,f1,f2,q,dl,am,at){var t=c.currentTime+(dl||0),s=c.createBufferSource(),fl=c.createBiquadFilter(),gn=c.createGain();s.buffer=AU.nb;s.loop=true;fl.type=ft||'bandpass';fl.frequency.setValueAtTime(f1,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+len);fl.Q.value=q||1;
gn.gain.setValueAtTime(0.0001,t);gn.gain.linearRampToValueAtTime(vol,t+(at||Math.min(0.015,len*0.3)));gn.gain.exponentialRampToValueAtTime(0.0004,t+len);s.connect(fl);fl.connect(gn);
if(am){var a=c.createGain(),l=c.createOscillator(),lg=c.createGain();a.gain.value=0.5;l.type='square';l.frequency.value=am;lg.gain.value=0.5;l.connect(lg);lg.connect(a.gain);gn.connect(a);a.connect(AU.o);l.start(t);l.stop(t+len+0.05);}else gn.connect(AU.o);
s.start(t,Math.random()*0.5);s.stop(t+len+0.05);}
function snd(n,v){
var k=performance.now();if(AU.last[n]&&k-AU.last[n]<(n==='rub'||n==='coin'||n==='chip'?70:110))return;AU.last[n]=k;
if(k-AU.w>150){AU.w=k;AU.n=0;}if(++AU.n>6)return;
var c=auc();if(!c){if(SFB[n])sfx(SFB[n]);return;}
v=v||1;var i;
try{
if(n==='deal'){nz(c,0.14,0.05,'bandpass',2600,700,0.9);}
else if(n==='flip'){nz(c,0.05,0.07,'highpass',2500,0,0.7);os(c,900,0.05,0.04,'triangle',500);}
else if(n==='chip'){os(c,2700+R()*300,0.09,0.03,'sine');os(c,3500,0.07,0.02,'sine',0,0.03);nz(c,0.04,0.03,'highpass',5000,0,0.7);}
else if(n==='rub')nz(c,0.13,0.025*v,'bandpass',900+R()*700,0,0.6);
else if(n==='heart'){os(c,62,0.13,0.08,'sine',38);os(c,56,0.13,0.06,'sine',36,0.19);}
else if(n==='roll')nz(c,v>1?v:1.2,0.045,'bandpass',900,1400,0.9,0,26,0.4);
else if(n==='jaan'){var J=[262,330,392,523];for(i=0;i<4;i++)os(c,J[i]*(1+0.004*i),0.9,0.025,'sawtooth',0,0,5,2);nz(c,0.8,0.04,'highpass',4000,0,0.6);}
else if(n==='win'){var W2=[523,659,784,1047];for(i=0;i<4;i++)os(c,W2[i],0.22,0.04,'square',0,i*0.09);}
else if(n==='fanfare'){var F=[523,659,784,1047,784,1047,1319],T=[0,0.12,0.24,0.38,0.56,0.66,0.8];for(i=0;i<F.length;i++){os(c,F[i],i===F.length-1?0.8:0.18,0.045,'square',0,T[i]);os(c,F[i]/2,i===F.length-1?0.8:0.18,0.03,'triangle',0,T[i]);}}
else if(n==='moon'){os(c,98,2.6,0.09,'sine',92);os(c,196,2.2,0.035,'sine',0,0,4,1.5);for(i=0;i<8;i++)os(c,1568+i*220,0.6,0.016,'sine',0,0.3+i*0.09);nz(c,1.8,0.03,'highpass',5000,0,0.5,0.2,0,0.6);}
else if(n==='lose'){os(c,420,0.7,0.05,'sine',190,0,6,12);}
else if(n==='tie'||n==='bell'){for(i=0;i<3;i++){os(c,1320,0.5,0.03,'triangle',0,i*0.18);os(c,1760,0.45,0.02,'sine',0,i*0.18+0.02);}}
else if(n==='pair'){var C2=[784,988,1175,1568,1976];for(i=0;i<5;i++)os(c,C2[i],0.4,0.03,'triangle',0,i*0.07);}
else if(n==='crumple'){for(i=0;i<9;i++)nz(c,0.05+R()*0.05,0.06,'bandpass',1500+R()*3000,0,1.2,i*0.045);}
else if(n==='blow')nz(c,0.9,0.06,'lowpass',900,350,0.7,0,0,0.25);
else if(n==='dance'){var D=[523,659,523,784,659,880,784,1047];for(i=0;i<8;i++)os(c,D[i],0.12,0.03,'square',0,i*0.13);for(i=0;i<4;i++)os(c,131,0.1,0.06,'sine',65,i*0.26);}
else if(n==='kira'){os(c,1900,0.35,0.03,'sine');os(c,2850,0.45,0.025,'sine',0,0.08);os(c,3800,0.5,0.018,'sine',0,0.16);}
else if(n==='coin'){os(c,1800+R()*400,0.08,0.025,'square',2600);}
else if(n==='cough'){os(c,180,0.09,0.05,'square',140);os(c,170,0.12,0.05,'square',120,0.16);nz(c,0.1,0.03,'bandpass',800,0,1,0.16);}
else if(n==='whoosh')nz(c,0.35,0.05,'bandpass',400,3200,1.1);
else if(n==='tease'){os(c,300,0.9,0.03,'sine',900,0,7,8);}
else if(n==='boing')os(c,140,0.42,0.06,'sine',520,0,13,60);
}catch(e){}
}
// ---------- 画面の部品 ----------
var wrap=document.createElement('div');wrap.className='osb';root.appendChild(wrap);
var css=document.createElement('style');
css.textContent='.osb{position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;background:#0a0618;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;font-family:'+SANS+'}'+
'.osb-cv{position:absolute;left:0;top:0;display:block}'+
'.osb-bar{position:absolute;display:flex;align-items:center;justify-content:space-around;box-sizing:border-box;padding:6px;padding-bottom:max(6px,env(safe-area-inset-bottom));background:linear-gradient(180deg,#1e1442,#08061a);border-top:1px solid rgba(227,194,122,.55)}'+
'.osb-bar.v{display:grid;grid-template-columns:1fr 1fr;align-content:center;justify-items:center;grid-gap:4px 2px;border-top:0;border-left:1px solid rgba(227,194,122,.55);padding:8px 6px}.osb-bar.v .osb-sp{grid-column:1/3}.osb-bar.v .osb-b{margin:0}'+
'.osb-b{-webkit-appearance:none;appearance:none;border:2px solid rgba(227,194,122,.8);background:linear-gradient(180deg,#2e2266,#120c30);color:#f6dc92;border-radius:16px;font-family:inherit;font-weight:700;font-size:13px;line-height:1.15;min-width:60px;min-height:60px;padding:4px 6px;margin:2px;box-shadow:0 3px 0 #04020a,inset 0 1px 0 rgba(255,255,255,.15)}'+
'.osb-b:active{transform:translateY(2px);box-shadow:0 1px 0 #04020a}.osb-b b{display:block;font-size:20px;color:#fff3c4}'+
'.osb-b.on{background:linear-gradient(180deg,#a0183a,#4a0818);border-color:#ffd77a}.osb-b[disabled]{opacity:.38}'+
'.osb-sp{width:92px;height:92px;min-height:92px;border-radius:50%;border:4px solid #f0d08a;background:radial-gradient(circle at 50% 32%,#fff6d0 0,#e7c24c 40%,#8d6a12 78%,#4a3506 100%);color:#2a1604;font-family:'+MIN+';font-weight:900;font-size:22px;box-shadow:0 0 0 3px #1e1450,0 0 24px rgba(255,225,130,.6),0 5px 0 #04020a}'+
'.osb-sp.ei{font-size:19px;white-space:nowrap;background:radial-gradient(circle at 50% 32%,#ffe0f0 0,#ff4a8a 40%,#7a0a3a 82%);color:#fff;font-family:'+SANS+';animation:osbP .35s ease-in-out infinite alternate}'+
'.osb-sp.ff{background:radial-gradient(circle at 50% 32%,#d8e8ff 0,#4a7ae2 42%,#0a2a7a 82%);color:#fff;font-family:'+SANS+';font-size:20px}'+
'@keyframes osbP{from{transform:scale(1)}to{transform:scale(1.07)}}'+
'.osb-md{position:absolute;left:0;top:0;right:0;bottom:0;background:rgba(3,2,12,.88);display:flex;align-items:center;justify-content:center;z-index:5}'+
'.osb-sh{width:94%;max-width:560px;max-height:92%;overflow:auto;-webkit-overflow-scrolling:touch;background:linear-gradient(#1e1644,#0a0822);border:2px solid #e3c27a;border-radius:18px;padding:12px 16px 18px;color:#f3ecda;font-size:15px;line-height:1.65;box-sizing:border-box}'+
'.osb-sh h2{font-family:'+MIN+';color:#f2cf75;margin:4px 0 6px;font-size:21px}.osb-sh h3{color:#a8c8ff;margin:16px 0 6px;font-size:16px;border-bottom:1px solid rgba(227,194,122,.35)}'+
'.osb-sh p{margin:6px 0}.osb-sh b{color:#ffe08a}.osb-x{float:right;-webkit-appearance:none;border:2px solid #e3c27a;background:#2e2266;color:#f6dc92;border-radius:999px;font-size:15px;font-weight:700;padding:8px 16px}'+
'.osb-tb{width:100%;border-collapse:collapse;font-size:14px}.osb-tb td{padding:4px 6px;border-bottom:1px solid rgba(255,255,255,.08)}.osb-tb td:last-child{text-align:right;color:#ffe08a;font-weight:700}'+
'.osb-cards{display:grid;grid-template-columns:repeat(7,1fr);grid-gap:4px;margin:4px 0}.osb-cards canvas{width:100%;height:auto;border-radius:4px}'+
'.osb-g{display:grid;grid-template-columns:1fr 1fr;grid-gap:6px}.osb-g div{background:rgba(255,255,255,.05);border-radius:10px;padding:6px 8px;font-size:14px}.osb-g .no{color:#6a6290}'+
'.osb-note{font-size:13px;color:#b9ad8c;border-top:1px solid rgba(227,194,122,.3);margin-top:14px;padding-top:8px}'+
'@media (max-width:359px){.osb-b{min-width:52px;padding:4px 3px;font-size:12px}.osb-sp{width:80px;height:80px;min-height:80px;font-size:19px}}';
wrap.appendChild(css);
var cv=document.createElement('canvas');cv.className='osb-cv';wrap.appendChild(cv);
var g=cv.getContext('2d');
var bar=document.createElement('div');bar.className='osb-bar';wrap.appendChild(bar);
function btn(cls,fn){var b=document.createElement('button');b.className='osb-b '+cls;b.onclick=function(e){e.preventDefault();if(!dead&&!b.disabled)fn();};bar.appendChild(b);return b;}
var B1=btn('',function(){bt1();}),B2=btn('',function(){bt2();}),B3=btn('osb-sp',function(){bt3();}),B4=btn('',function(){bt4();}),B5=btn('',function(){bt5();});
var modal=null;
// ---------- 状態 ----------
// phase: bet(賭ける)→ deal(配る・めくる)→ sq(しぼる)→ res(結果)→ bet
var streak=0,phase='bet',settled=true,O=null,PL=null,force='',bets={P:0,B:0,T:0,PP:0,BP:0},cur={P:0,B:0,T:0,PP:0,BP:0},ret=null,auto=false,ffw=false,won=0,carryShow=0;
var CHIPS=[1,5,10],timers=[],TW=[],PT=[],TX=[],CARDS=[],SQ=null,sqN=0;
var FL={c:'#fff',a:0},RAYS={a:0,c:'#fff'},MOON={ph:0.35,glow:0,full:0},DX={e:0,until:0},RB={m:'',t0:0,x:0,y:0,a:0},RAKE=null,hl={},msg='',msg2='',shk=0,dim=0,need='',hint=0,ykC=-1;
var shoe=mkShoe(R);
function later(s,fn){timers.push({at:now+s,fn:fn});}
var EZ=[function(k){return k;},function(k){return 1-Math.pow(1-k,3);},function(k){return k*k*k;},function(k){var c=1.7;k-=1;return 1+k*k*((c+1)*k+c);},function(k){return 0.5-0.5*Math.cos(PI*k);}];
function tw(o,to,d,ez,dl){TW.push({o:o,to:to,f:null,t0:now+(dl||0),d:Math.max(0.001,d),ez:ez||0});}
function tickTw(){for(var i=0;i<TW.length;i++){var w=TW[i],k=(now-w.t0)/w.d,p,e;if(k<0)continue;if(!w.f){w.f={};for(p in w.to)w.f[p]=w.o[p];}if(k>1)k=1;e=EZ[w.ez](k);for(p in w.to)w.o[p]=w.f[p]+(w.to[p]-w.f[p])*e;if(k>=1){TW.splice(i,1);i--;}}}
// ---------- 大きさ(たて 390x640 を 基本に、のびちぢみ) ----------
var W=390,H2=650,DPR=1,s=1,VW=390,VH=640,CW=390,X0=0,K=1,lowQ=false,BG=null,SKY=null,BACK=null,FACE={},FACEN=0,DEAL={},GLOW={},LY={},AREAS=[];
function resize(){
if(dead)return;
var rw=root.clientWidth||390,rh=root.clientHeight||700,land=rw>rh*1.15,bh,bw;
DPR=Math.min(lowQ?1.25:2,window.devicePixelRatio||1);
if(land){bw=Math.max(150,Math.min(190,rw*0.18));W=rw-bw;H2=rh;bar.className='osb-bar v';bar.style.cssText='top:0;bottom:0;right:0;width:'+bw+'px';}
else{bh=Math.max(84,Math.min(104,rh*0.14));W=rw;H2=rh-bh;bar.className='osb-bar';bar.style.cssText='left:0;right:0;bottom:0;height:'+bh+'px';}
cv.width=Math.round(W*DPR);cv.height=Math.round(H2*DPR);cv.style.width=W+'px';cv.style.height=H2+'px';
s=Math.min(W/390,H2/640);VW=W/s;VH=H2/s;CW=Math.min(VW,470);X0=(VW-CW)/2;K=DPR*s;
layout();build();updBtns();
for(var i=0;i<CARDS.length;i++){var c=CARDS[i],A=slotPos(c.side,c.i);c.tx=A.x;c.ty=A.y;c.x=A.x;c.y=A.y;}
for(i=0;i<TW.length;i++){var w=TW[i];if(w.o&&w.o.side&&w.to.x!==undefined){w.to.x=w.o.tx;w.to.y=w.o.ty;if(w.f){w.f.x=w.o.tx;w.f.y=w.o.ty;}}}
}
function layout(){
var ex=Math.max(0,VH-640),cw=CW;
LY.sky=150+ex*0.25;LY.moonX=cw*0.15;LY.moonY=56+ex*0.1;LY.dx=cw*0.5;LY.dy=LY.sky-150;
LY.cw=Math.min(66,cw*0.165);LY.ch=LY.cw*1.45;
LY.hy=LY.sky+26+ex*0.08;LY.cy=LY.hy+34+LY.ch/2;LY.c3y=LY.cy+LY.ch*0.5+LY.cw*0.5-6;
LY.px=cw*0.26;LY.bx=cw*0.74;LY.my=LY.c3y+LY.cw*0.5+22+ex*0.07;
var y1=LY.my+18,h1=58+ex*0.06,y2=y1+h1+8,h2=Math.max(110,VH-y2-10);
AREAS=[{k:'PP',n:'光ペア',p:'×12',x:6,y:y1,w:cw*0.3-6,h:h1,c:'#7ab8ff'},{k:'T',n:'ひきわけ',p:'×10',x:cw*0.32,y:y1,w:cw*0.36,h:h1,c:'#7af0a8'},{k:'BP',n:'影ペア',p:'×12',x:cw*0.7,y:y1,w:cw*0.3-6,h:h1,c:'#c08aff'},
{k:'P',n:'光',p:'×2',x:6,y:y2,w:cw/2-10,h:h2,c:'#9ad0ff'},{k:'B',n:'影',p:'×2',x:cw/2+4,y:y2,w:cw/2-10,h:h2,c:'#c89aff'}];
LY.sqW=Math.min(cw*0.56,215,(VH-LY.sky)*0.42);LY.sqH=LY.sqW*1.45;LY.sqX=cw/2;LY.sqY=Math.max(LY.sky+LY.sqH/2-10,VH*0.47);
}
function area(k){for(var i=0;i<AREAS.length;i++)if(AREAS[i].k===k)return AREAS[i];return null;}
function build(){
var x,i;
BG=mk(W*DPR,H2*DPR);x=BG.getContext('2d');x.scale(K,K);bgArt(x);
FACE={};FACEN=0;DEAL={};BACK=null;CHIPI={};
GLOW.w=glowImg('255,255,255');GLOW.g=glowImg('255,214,90');GLOW.b=glowImg('110,170,255');
for(i=0;i<5;i++)GLOW[i]=glowImg(['74,168,255','74,240,138','255,74,90','255,210,58','255,122,224'][i]);
}
function glowImg(col){var c=mk(128,128),x=c.getContext('2d');x.fillStyle=RG(x,64,64,0,64,64,64,[0,'rgba(255,255,255,1)',0.2,'rgba('+col+',.9)',0.55,'rgba('+col+',.3)',1,'rgba('+col+',0)']);x.fillRect(0,0,128,128);return c;}
// カードの絵(しぼる大きさで 1回だけ 描いて とっておく)
function cardImg(c){var k=c.r+'_'+c.s;if(FACE[k])return FACE[k];if(FACEN>14){FACE={};FACEN=0;}var sc=K*1.0,cc=mk(LY.sqW*sc,LY.sqH*sc),x=cc.getContext('2d');faceArt(x,cc.width,cc.height,c);FACE[k]=cc;FACEN++;return cc;}
function backImg(){if(!BACK){BACK=mk(LY.sqW*K,LY.sqH*K);backArt(BACK.getContext('2d'),BACK.width,BACK.height);}return BACK;}
function dealerImg(e){if(DEAL[e])return DEAL[e];var c=mk(170*K,140*K),x=c.getContext('2d');x.scale(K,K);dealerArt(x,e);DEAL[e]=c;return c;}
// ---------- 背景(テーブル・空・賭ける場所) ----------
function bgArt(x){
var i,cw=CW;
x.fillStyle=RG(x,VW/2,VH*0.55,10,VW/2,VH*0.55,VH*0.9,[0,'#2a1a5a',0.6,'#140c34',1,'#06040f']);x.fillRect(0,0,VW,VH);
x.save();x.globalAlpha=0.08;x.fillStyle='#e3c27a';for(i=0;i<60;i++){var px=(i*97)%VW,py=(i*61)%VH;x.beginPath();x.arc(px,py,6,0,TAU);x.arc(px+3,py-2,5,0,TAU,true);x.fill('evenodd');}x.restore();
x.translate(X0,0);
// 空
var sy=LY.sky;x.fillStyle=LG(x,0,0,0,sy,[0,'#05041a',0.6,'#1a1450',1,'#3a2a70']);rr(x,0,0,cw,sy+20,0);x.fill();
for(i=0;i<70;i++){var a=(i*0.618)%1,b=((i*0.371)%1);x.fillStyle='rgba(255,250,230,'+(0.25+((i*7)%10)/14)+')';x.beginPath();x.arc(a*cw,b*sy*0.9,0.6+((i*3)%4)*0.35,0,TAU);x.fill();}
// 遠くの 山と 宮殿
farArt(x,cw,sy);
// アーチの 枠
x.strokeStyle='#e3c27a';x.lineWidth=3;x.beginPath();x.moveTo(4,sy+10);x.lineTo(4,30);x.quadraticCurveTo(4,4,30,4);x.lineTo(cw-30,4);x.quadraticCurveTo(cw-4,4,cw-4,30);x.lineTo(cw-4,sy+10);x.stroke();
x.strokeStyle='rgba(227,194,122,.35)';x.lineWidth=1;x.strokeRect(9,9,cw-18,sy);
// テーブル
x.fillStyle=LG(x,0,sy,0,VH,[0,'#1c3a6a',0.35,'#14285a',1,'#0a1434']);x.beginPath();x.moveTo(0,sy+14);x.quadraticCurveTo(cw/2,sy-14,cw,sy+14);x.lineTo(cw,VH);x.lineTo(0,VH);x.closePath();x.fill();
x.strokeStyle='#e3c27a';x.lineWidth=4;x.beginPath();x.moveTo(0,sy+14);x.quadraticCurveTo(cw/2,sy-14,cw,sy+14);x.stroke();
x.strokeStyle='rgba(255,240,200,.5)';x.lineWidth=1;x.beginPath();x.moveTo(0,sy+19);x.quadraticCurveTo(cw/2,sy-9,cw,sy+19);x.stroke();
x.save();x.globalAlpha=0.06;x.strokeStyle='#fff';for(i=0;i<9;i++){x.beginPath();x.arc(cw/2,VH+160,140+i*60,PI*1.1,PI*1.9);x.stroke();}x.restore();
// カードの 置き場
function slot(cx,lab,col){x.strokeStyle=col;x.lineWidth=1.5;x.setLineDash([5,4]);rr(x,cx-LY.cw-6,LY.cy-LY.ch/2-4,LY.cw*2+12,LY.ch+8,8);x.stroke();x.setLineDash([]);
x.font='900 22px '+MIN;x.textAlign='center';x.textBaseline='middle';x.fillStyle=col;x.fillText(lab,cx-26,LY.hy+2);}
slot(LY.px,'光','#bfe0ff');slot(LY.bx,'影','#dcc0ff');shoeArt(x,CW*0.86,LY.sky-22);
// 賭ける場所
for(i=0;i<AREAS.length;i++){var A=AREAS[i],big=A.k==='P'||A.k==='B';
x.fillStyle=big?(A.k==='P'?'rgba(120,180,255,.10)':'rgba(170,120,255,.12)'):'rgba(255,255,255,.05)';rr(x,A.x,A.y,A.w,A.h,14);x.fill();
x.strokeStyle=A.c;x.lineWidth=2;rr(x,A.x,A.y,A.w,A.h,14);x.stroke();x.strokeStyle='rgba(255,255,255,.12)';x.lineWidth=1;rr(x,A.x+4,A.y+4,A.w-8,A.h-8,11);x.stroke();corners(x,A);
x.textAlign='center';x.textBaseline='middle';
if(big){x.font='900 34px '+MIN;x.fillStyle=A.c;x.fillText(A.n,A.x+A.w/2,A.y+30);x.font='700 16px '+SANS;x.fillStyle='#f6e6b0';x.fillText(A.k==='P'?'当たると ×2':'当たると ×2',A.x+A.w/2,A.y+58);
x.font='13px '+SANS;x.fillStyle='rgba(240,230,210,.75)';x.fillText(A.k==='P'?'(プレイヤー)':'6で勝つと ×1.5',A.x+A.w/2,A.y+78);
emblem(x,A.k,A.x+A.w/2,A.y+A.h*0.68,Math.min(34,A.h*0.3));}
else{x.font='900 17px '+SANS;x.fillStyle=A.c;x.fillText(A.n,A.x+A.w/2,A.y+17);x.font='800 16px '+SANS;x.fillStyle='#f6e6b0';x.fillText(A.p,A.x+A.w/2,A.y+37);if(A.k!=='T'){x.font='12px '+SANS;x.fillStyle='rgba(240,230,210,.8)';x.fillText('同じ月 ×16',A.x+A.w/2,A.y+51);}}}
}
// 遠くの 山(2重・ふちが 月あかりで 光る)と 月の宮殿(窓に あかり)
function farArt(x,cw,sy){
var i,P1=[],P2=[];for(i=0;i<=16;i++){P1.push([i*cw/16,sy-30-Math.sin(i*0.9+0.6)*12-Math.sin(i*2.3)*5]);P2.push([i*cw/16,sy-14-Math.sin(i*1.3+2)*8-Math.cos(i*3.1)*3]);}
function ridge(P,f0,f1,top){x.fillStyle=LG(x,0,top,0,sy,[0,f0,1,f1]);x.beginPath();x.moveTo(0,sy+2);x.lineTo(P[0][0],P[0][1]);for(var j=1;j<P.length;j++){var mx=(P[j-1][0]+P[j][0])/2,my=(P[j-1][1]+P[j][1])/2;x.quadraticCurveTo(P[j-1][0],P[j-1][1],mx,my);}x.lineTo(cw,P[P.length-1][1]);x.lineTo(cw,sy+2);x.closePath();x.fill();
x.strokeStyle='rgba(190,180,255,.28)';x.lineWidth=1.2;x.beginPath();x.moveTo(P[0][0],P[0][1]);for(j=1;j<P.length;j++){mx=(P[j-1][0]+P[j][0])/2;my=(P[j-1][1]+P[j][1])/2;x.quadraticCurveTo(P[j-1][0],P[j-1][1],mx,my);}x.stroke();}
ridge(P1,'#2c2470','#16103e',sy-48);
// 宮殿
var px=cw*0.635,b=sy-8;
x.save();x.globalCompositeOperation='lighter';x.fillStyle=RG(x,px+30,b-30,2,px+30,b-30,60,[0,'rgba(255,205,120,.22)',1,'rgba(255,205,120,0)']);x.fillRect(px-40,b-100,140,110);x.restore();
var wl='#0d0a2e',hi='#2e2766';
function tower(tx,tw2,th){x.fillStyle=wl;x.fillRect(tx,b-th,tw2,th);x.fillStyle=hi;x.fillRect(tx,b-th,1.4,th);
x.beginPath();x.moveTo(tx-3,b-th);x.lineTo(tx+tw2/2,b-th-17);x.lineTo(tx+tw2+3,b-th);x.closePath();x.fillStyle='#1c1650';x.fill();x.strokeStyle='rgba(227,194,122,.6)';x.lineWidth=0.8;x.stroke();
x.strokeStyle='#e3c27a';x.lineWidth=1;x.beginPath();x.moveTo(tx+tw2/2,b-th-17);x.lineTo(tx+tw2/2,b-th-26);x.stroke();x.fillStyle='#ff8ab0';x.beginPath();x.moveTo(tx+tw2/2,b-th-26);x.lineTo(tx+tw2/2+7,b-th-23.5);x.lineTo(tx+tw2/2,b-th-21);x.closePath();x.fill();
for(var k=0;k<2;k++){x.fillStyle='rgba(255,214,120,.85)';rr(x,tx+tw2/2-1.6,b-th+7+k*12,3.2,5,1.5);x.fill();}}
tower(px,9,48);tower(px+52,9,44);
x.fillStyle=wl;x.fillRect(px+8,b-28,45,28);x.fillStyle=hi;x.fillRect(px+8,b-28,45,1.4);
x.beginPath();x.arc(px+30.5,b-28,15,PI,0);x.closePath();x.fill();x.strokeStyle='rgba(227,194,122,.55)';x.lineWidth=1;x.beginPath();x.arc(px+30.5,b-28,15,PI,0);x.stroke();
x.strokeStyle='#e3c27a';x.beginPath();x.moveTo(px+30.5,b-43);x.lineTo(px+30.5,b-51);x.stroke();x.fillStyle='#ffe7a0';star5(x,px+30.5,b-55,4.6,2);x.fill();
for(i=0;i<4;i++){x.fillStyle='rgba(255,214,120,'+(i%3?0.85:0.55)+')';rr(x,px+12+i*10,b-20,4,8,2);x.fill();}
x.fillStyle='rgba(255,230,160,.9)';rr(x,px+27.5,b-12,6,12,3);x.fill();
ridge(P2,'#1a1450','#0c0828',sy-26);
x.fillStyle=LG(x,0,sy-14,0,sy+8,[0,'rgba(120,110,200,0)',1,'rgba(120,110,200,.18)']);x.fillRect(0,sy-14,cw,22);
}
// 賭け場の しるし(光=放つ光の玉、影=三日月と星)と 四すみの 金の飾り
function emblem(x,k,cx,cy,r){
x.save();x.globalAlpha=0.42;
if(k==='P'){x.globalCompositeOperation='lighter';x.fillStyle=RG(x,cx,cy,0,cx,cy,r*1.9,[0,'rgba(170,215,255,.55)',1,'rgba(170,215,255,0)']);circ(x,cx,cy,r*1.9);x.fill();x.globalCompositeOperation='source-over';
x.fillStyle='#cfe6ff';for(var i=0;i<16;i++){var a=i*TAU/16,l=i%2?r*1.25:r*1.6;x.beginPath();x.moveTo(cx+Math.cos(a-0.07)*r*0.8,cy+Math.sin(a-0.07)*r*0.8);x.lineTo(cx+Math.cos(a)*l,cy+Math.sin(a)*l);x.lineTo(cx+Math.cos(a+0.07)*r*0.8,cy+Math.sin(a+0.07)*r*0.8);x.closePath();x.fill();}
x.fillStyle=RG(x,cx-r*0.3,cy-r*0.3,r*0.1,cx,cy,r*0.8,[0,'#ffffff',0.6,'#bfdcff',1,'#6a9ae0']);circ(x,cx,cy,r*0.8);x.fill();}
else{x.fillStyle=RG(x,cx,cy,0,cx,cy,r*1.7,[0,'rgba(170,120,255,.4)',1,'rgba(170,120,255,0)']);circ(x,cx,cy,r*1.7);x.fill();
x.fillStyle=LG(x,cx-r,cy-r,cx+r,cy+r,[0,'#f0e0ff',1,'#8a5ae0']);x.beginPath();x.arc(cx-r*0.12,cy,r,0,TAU);x.arc(cx+r*0.38,cy-r*0.24,r*0.86,0,TAU,true);x.fill('evenodd');
x.fillStyle='#f6eaff';star5(x,cx+r*0.55,cy+r*0.32,r*0.26,r*0.11);x.fill();star5(x,cx+r*0.9,cy-r*0.55,r*0.16,r*0.07);x.fill();star5(x,cx+r*0.2,cy-r*0.95,r*0.12,r*0.05);x.fill();}
x.restore();}
function corners(x,A){x.save();x.strokeStyle='rgba(227,194,122,.75)';x.fillStyle='#e3c27a';x.lineWidth=1.3;var C=[[A.x+9,A.y+9,1,1],[A.x+A.w-9,A.y+9,-1,1],[A.x+9,A.y+A.h-9,1,-1],[A.x+A.w-9,A.y+A.h-9,-1,-1]],i,c;
for(i=0;i<4;i++){c=C[i];x.beginPath();x.moveTo(c[0],c[1]+c[3]*12);x.quadraticCurveTo(c[0],c[1],c[0]+c[2]*12,c[1]);x.stroke();x.beginPath();x.moveTo(c[0]+c[2]*3,c[1]+c[3]*7);x.quadraticCurveTo(c[0]+c[2]*3,c[1]+c[3]*3,c[0]+c[2]*7,c[1]+c[3]*3);x.stroke();
x.beginPath();x.moveTo(c[0],c[1]-2.4);x.lineTo(c[0]+2.4,c[1]);x.lineTo(c[0],c[1]+2.4);x.lineTo(c[0]-2.4,c[1]);x.closePath();x.fill();}x.restore();}
function shoeArt(x,sx,sy){
x.fillStyle='rgba(0,0,0,.35)';ell(x,sx+2,sy+20,32,6,0);x.fill();
x.fillStyle=LG(x,sx-30,sy-14,sx+30,sy+18,[0,'#7a4e22',0.5,'#4a2c10',1,'#2a1606']);x.beginPath();x.moveTo(sx-30,sy+18);x.lineTo(sx-30,sy-6);x.lineTo(sx+18,sy-16);x.lineTo(sx+30,sy-16);x.lineTo(sx+30,sy+18);x.closePath();x.fill();
x.strokeStyle='#e3c27a';x.lineWidth=1.5;x.stroke();
x.fillStyle='#2a1c6a';x.beginPath();x.moveTo(sx-26,sy-4);x.lineTo(sx+16,sy-13);x.lineTo(sx+26,sy-13);x.lineTo(sx+26,sy-8);x.lineTo(sx-26,sy+1);x.closePath();x.fill();
x.strokeStyle='rgba(227,194,122,.6)';x.lineWidth=0.8;for(var i=0;i<4;i++){x.beginPath();x.moveTo(sx-24+i*2,sy-3.5-i*0.4);x.lineTo(sx+20,sy-12.5-i*0.4);x.stroke();}
x.fillStyle='#e3c27a';circ(x,sx-22,sy+12,2);x.fill();circ(x,sx+24,sy+12,2);x.fill();x.fillStyle='#ffe7a0';x.beginPath();x.arc(sx+2,sy+7,6,0,TAU);x.arc(sx+4.5,sy+5.5,5,0,TAU,true);x.fill('evenodd');}
// ---------- ディーラー「ヨイヅキさん」(三日月の ずきんの 月の精) ----------
// e: 0 にこにこ 1 びっくり 2 あせり 3 しょんぼり 4 うれしい 5 じーっ(しぼりを 見つめる) 6 キラキラ目
function dealerArt(x,e){
var cx=85,hy=58;
// からだ
x.fillStyle=LG(x,0,96,0,140,[0,'#2a2470',1,'#120e3a']);x.beginPath();x.moveTo(cx-56,140);x.quadraticCurveTo(cx-50,96,cx,92);x.quadraticCurveTo(cx+50,96,cx+56,140);x.closePath();x.fill();
x.fillStyle='#f4f0ff';x.beginPath();x.moveTo(cx-14,94);x.lineTo(cx,128);x.lineTo(cx+14,94);x.closePath();x.fill();
x.fillStyle='#1a144a';x.beginPath();x.moveTo(cx-14,94);x.lineTo(cx-4,126);x.lineTo(cx-28,104);x.closePath();x.fill();x.beginPath();x.moveTo(cx+14,94);x.lineTo(cx+4,126);x.lineTo(cx+28,104);x.closePath();x.fill();
x.fillStyle='#d8304a';x.beginPath();x.moveTo(cx,100);x.lineTo(cx-11,94);x.lineTo(cx-11,106);x.closePath();x.fill();x.beginPath();x.moveTo(cx,100);x.lineTo(cx+11,94);x.lineTo(cx+11,106);x.closePath();x.fill();circ(x,cx,100,3);x.fill();
x.fillStyle='#e3c27a';circ(x,cx-30,118,2.5);x.fill();circ(x,cx+30,118,2.5);x.fill();
// 三日月の ずきん
x.save();x.fillStyle=LG(x,cx-46,10,cx+30,100,[0,'#fff6c0',0.5,'#ffd24a',1,'#b8800e']);x.beginPath();x.arc(cx-4,hy,44,0,TAU);x.arc(cx+12,hy-8,38,0,TAU,true);x.fill('evenodd');x.restore();
x.fillStyle='#fff6d0';star5(x,cx+30,hy-40,6,2.6);x.fill();
// かお
x.fillStyle=RG(x,cx+2,hy-4,4,cx+4,hy,26,[0,'#fbf6ff',1,'#e2d6f6']);circ(x,cx+4,hy+2,25);x.fill();
x.fillStyle='rgba(255,140,170,.45)';ell(x,cx-9,hy+11,5,3,0);x.fill();ell(x,cx+17,hy+11,5,3,0);x.fill();
x.strokeStyle='#2a1a4a';x.fillStyle='#2a1a4a';x.lineWidth=2.4;x.lineCap='round';
var ex1=cx-6,ex2=cx+14,ey=hy;
if(e===0||e===4){x.beginPath();x.arc(ex1,ey+2,4,PI*1.15,PI*1.85);x.stroke();x.beginPath();x.arc(ex2,ey+2,4,PI*1.15,PI*1.85);x.stroke();}
else if(e===1){circ(x,ex1,ey,3.6);x.fill();circ(x,ex2,ey,3.6);x.fill();x.fillStyle='#fff';circ(x,ex1+1,ey-1,1.2);x.fill();circ(x,ex2+1,ey-1,1.2);x.fill();x.fillStyle='#2a1a4a';}
else if(e===2){x.beginPath();x.moveTo(ex1-4,ey-2);x.lineTo(ex1+3,ey+1);x.lineTo(ex1-4,ey+3);x.stroke();x.beginPath();x.moveTo(ex2+4,ey-2);x.lineTo(ex2-3,ey+1);x.lineTo(ex2+4,ey+3);x.stroke();}
else if(e===5){x.fillStyle='#fff';ell(x,ex1,ey+1,4.6,3.2,0);x.fill();ell(x,ex2,ey+1,4.6,3.2,0);x.fill();x.fillStyle='#2a1a4a';circ(x,ex1+1.2,ey+2,2.3);x.fill();circ(x,ex2+1.2,ey+2,2.3);x.fill();x.lineWidth=2.6;x.beginPath();x.moveTo(ex1-5.5,ey-1);x.lineTo(ex1+5.5,ey-1);x.stroke();x.beginPath();x.moveTo(ex2-5.5,ey-1);x.lineTo(ex2+5.5,ey-1);x.stroke();x.lineWidth=1.6;x.beginPath();x.moveTo(ex1-5,ey-6);x.lineTo(ex1+4,ey-4);x.stroke();x.beginPath();x.moveTo(ex2+5,ey-6);x.lineTo(ex2-4,ey-4);x.stroke();x.lineWidth=2.4;}
else if(e===6){for(var si=0;si<2;si++){var sx2=si?ex2:ex1;x.fillStyle='#ffd23a';star5(x,sx2,ey,6.2,2.6);x.fill();x.fillStyle='#fff8d0';star5(x,sx2-0.6,ey-0.6,2.6,1.1);x.fill();}x.fillStyle='#2a1a4a';}
else{x.beginPath();x.arc(ex1,ey-1,4,PI*0.15,PI*0.85);x.stroke();x.beginPath();x.arc(ex2,ey-1,4,PI*0.15,PI*0.85);x.stroke();}
if(e===0){x.beginPath();x.arc(cx+4,hy+10,6,PI*0.2,PI*0.8);x.stroke();}
else if(e===4){x.fillStyle='#8a2a4a';x.beginPath();x.arc(cx+4,hy+10,7,0,PI);x.closePath();x.fill();}
else if(e===1){x.fillStyle='#5a1a3a';ell(x,cx+4,hy+14,4,5,0);x.fill();}
else if(e===5){x.fillStyle='#5a1a3a';ell(x,cx+4,hy+15,2.4,2.8,0);x.fill();x.fillStyle='#8ac8ff';x.beginPath();x.moveTo(cx-20,hy-16);x.quadraticCurveTo(cx-14,hy-4,cx-20,hy-2);x.quadraticCurveTo(cx-26,hy-4,cx-20,hy-16);x.fill();}
else if(e===6){x.fillStyle='#8a2a4a';x.beginPath();x.arc(cx+4,hy+9,8,0,PI);x.closePath();x.fill();x.fillStyle='#ff8aa8';ell(x,cx+4,hy+14,4,2,0);x.fill();}
else if(e===2){x.beginPath();x.moveTo(cx-4,hy+15);for(var i=0;i<4;i++)x.lineTo(cx-2+i*4,hy+(i%2?12:16));x.stroke();x.fillStyle='#8ac8ff';x.beginPath();x.moveTo(cx+30,hy-14);x.quadraticCurveTo(cx+36,hy-2,cx+30,hy);x.quadraticCurveTo(cx+24,hy-2,cx+30,hy-14);x.fill();}
else{x.beginPath();x.arc(cx+4,hy+18,6,PI*1.2,PI*1.8);x.stroke();}
}
// ---------- 月うさぎ「モチ」 ----------
function rabbit(x,px,py,sc,pose,t){
x.save();x.translate(px,py);x.scale(sc,sc);
var bob=pose==='dance'?Math.abs(Math.sin(t*9))*-10:0,sw=pose==='dance'?Math.sin(t*9)*0.25:0;
x.translate(0,bob);x.rotate(sw);
if(pose!=='peek'){
x.fillStyle='#ffffff';ell(x,0,22,20,22,0);x.fill();x.fillStyle='#ffe8f0';ell(x,0,28,11,13,0);x.fill();
// うで
var aw=pose==='dance'?Math.sin(t*9)*0.9:0.3;x.strokeStyle='#ffffff';x.lineWidth=7;x.lineCap='round';
x.beginPath();x.moveTo(-14,14);x.lineTo(-14-Math.cos(aw)*12,14-Math.sin(aw)*16-(pose==='dance'?8:0));x.stroke();x.beginPath();x.moveTo(14,14);x.lineTo(14+Math.cos(-aw)*12,14+Math.sin(-aw)*16-(pose==='dance'?8:0));x.stroke();
x.fillStyle='#ffffff';ell(x,-10,44,8,5,0);x.fill();ell(x,10,44,8,5,0);x.fill();}
// みみ
var ea=pose==='sad'?0.9:pose==='dance'?Math.sin(t*9+1)*0.3:0.12;
x.fillStyle='#ffffff';ell(x,-9,-28,6,17,-ea);x.fill();ell(x,9,-28,6,17,ea);x.fill();
x.fillStyle='#ffb8cc';ell(x,-9,-27,3,12,-ea);x.fill();ell(x,9,-27,3,12,ea);x.fill();
// あたま
x.fillStyle='#ffffff';circ(x,0,-4,17);x.fill();
x.strokeStyle='rgba(180,170,210,.6)';x.lineWidth=1;circ(x,0,-4,17);x.stroke();
var puff=pose==='blow'?1:0;
x.fillStyle='rgba(255,150,180,.55)';circ(x,-10,2,4+puff*5);x.fill();circ(x,10,2,4+puff*5);x.fill();
x.fillStyle='#d0183a';if(pose==='sad'){x.strokeStyle='#d0183a';x.lineWidth=1.8;x.beginPath();x.moveTo(-9,-6);x.lineTo(-3,-5);x.stroke();x.beginPath();x.moveTo(9,-6);x.lineTo(3,-5);x.stroke();}
else{circ(x,-6,-6,2.6);x.fill();circ(x,6,-6,2.6);x.fill();x.fillStyle='#fff';circ(x,-5.2,-6.8,0.9);x.fill();circ(x,6.8,-6.8,0.9);x.fill();}
x.fillStyle='#ff8aa8';circ(x,0,-1,1.8);x.fill();
x.strokeStyle='#a05070';x.lineWidth=1.4;
if(pose==='blow'){x.fillStyle='#a05070';circ(x,0,4,2.4);x.fill();}
else if(pose==='dance'){x.beginPath();x.arc(0,2,4,0.1*PI,0.9*PI);x.stroke();}
else{x.beginPath();x.moveTo(-3,3);x.quadraticCurveTo(0,5,0,2);x.quadraticCurveTo(0,5,3,3);x.stroke();}
x.restore();}
// ---------- 月 ----------
function moonDraw(x,mx,my,r,ph,gl){
x.globalCompositeOperation='lighter';x.globalAlpha=Math.min(1,0.35+gl*0.65);x.drawImage(GLOW.g,mx-r*3.2,my-r*3.2,r*6.4,r*6.4);x.globalAlpha=1;x.globalCompositeOperation='source-over';
x.fillStyle=RG(x,mx-r*0.3,my-r*0.3,r*0.1,mx,my,r,[0,'#fffbe6',0.6,'#ffe7a0',1,'#e0b450']);circ(x,mx,my,r);x.fill();
x.fillStyle='rgba(190,150,70,.35)';circ(x,mx+r*0.3,my-r*0.2,r*0.2);x.fill();circ(x,mx-r*0.25,my+r*0.3,r*0.14);x.fill();circ(x,mx-r*0.35,my-r*0.35,r*0.1);x.fill();
if(ph<0.99){x.save();circ(x,mx,my,r+0.5);x.clip();x.fillStyle='rgba(10,8,40,.92)';circ(x,mx-r*(0.3+2*ph),my-r*0.1*(1-ph),r*1.04);x.fill();x.restore();}
}
// ---------- カードの もの ----------
function newCard(c,side,i){var A=slotPos(side,i);return{c:c,side:side,i:i,x:CW*0.86,y:LY.sky-26,tx:A.x,ty:A.y,rot:-0.6,trot:A.rot,face:0,sc:0.75,a:0,glow:-1,crum:0,pop:0,val:val(c),shown:false};}
function slotPos(side,i){var cx=side==='P'?LY.px:LY.bx;if(i<2)return{x:cx+(i?1:-1)*(LY.cw/2+3),y:LY.cy,rot:0};return{x:cx,y:LY.c3y,rot:PI/2};}
function cardsOf(side){var a=[],i;for(i=0;i<CARDS.length;i++)if(CARDS[i].side===side)a.push(CARDS[i]);return a;}
function shownTot(side){var a=cardsOf(side),t=0,n=0,i;for(i=0;i<a.length;i++)if(a[i].shown){t+=a[i].val;n++;}return n?t%10:-1;}
// ---------- 賭ける ----------
function totalBet(b){b=b||bets;return b.P+b.B+b.T+b.PP+b.BP;}
function placeBet(k){
if(phase!=='bet'){return;}
var v=CHIPS[st.chip],t=totalBet(),room=Math.min(MAXBET-t,ctx.medals()-t);
if(room<=0){msg=t>=MAXBET?'1回は '+MAXBET+'枚まで':'メダルが たりません';msg2='';snd('boing');return;}
v=Math.min(v,room);bets[k]+=v;snd('chip');vib(8);hl[k]=now;msg='賭け '+totalBet()+'枚';msg2='「配る」で はじめる';
var A=area(k);for(var i=0;i<5;i++)part(A.x+A.w/2,A.y+A.h*0.62,(R()-0.5)*80,-(40+R()*80),0.5,'#ffe08a',2.5,'spark');
updBtns();}
// ---------- 1回の 勝負 ----------
function startRound(){
if(phase!=='bet'||dead)return;
var t=totalBet();
if(t<=0){if(st.last&&totalBet(st.last)>0){repeatBet();t=totalBet();if(t<=0)return;}else{msg='賭ける場所を タップしてね';msg2='光・影・ひきわけ・ペア';snd('boing');return;}}
if(!ctx.spend(t)){msg='メダルが たりません';msg2='';ctx.toast('メダルが たりません。少し休むと すこし もどります');auto=false;updBtns();snd('lose');return;}
if(shoe.length<CUT){shoe=mkShoe(R);toastIn('カードを まぜなおしました');snd('whoosh');}
for(var k in bets)cur[k]=bets[k];st.last={P:bets.P,B:bets.B,T:bets.T,PP:bets.PP,BP:bets.BP};
var f=force;force='';
O=decide(R,shoe,f);PL=plan(R,O,cur,f);ret=settle(O,cur);
phase='deal';settled=false;won=0;st.rounds++;msg='';msg2='';CARDS=[];sqN=0;RAKE=null;need='';
save();updBtns();
// 4まい配る(光・影・光・影)
var seq=[['P',0],['B',0],['P',1],['B',1]],i;
for(i=0;i<4;i++)(function(i){later(0.1+i*0.28,function(){var sd=seq[i][0],c=newCard(O[sd][seq[i][1]],sd,seq[i][1]);CARDS.push(c);c.a=1;tw(c,{x:c.tx,y:c.ty,rot:0,sc:1},0.32,1);snd('deal');});})(i);
DX.e=0;snd('cough');
later(1.4,revealOpen);
}
// 相手の側 2まい → 自分の側 1まいめ を 自動で めくる → 自分の側の 2まいめを しぼる
function revealOpen(){
var ms=PL.ms,os2=ms==='P'?'B':'P',a=cardsOf(os2),m=cardsOf(ms);
flipCard(a[0],0);flipCard(a[1],0.42);flipCard(m[0],0.84);
later(1.35,function(){startSq(m[1]);});
}
function flipCard(c,dl){later(dl,function(){tw(c,{face:1},0.28,4);tw(c,{pop:1},0.14,1);tw(c,{pop:0},0.2,1,0.14);snd('flip');later(0.15,function(){c.shown=true;seeCard(c.c);});});}
function seeCard(c){var k=c.s+'_'+c.r;st.seen[k]=(st.seen[k]|0)+1;}
function afterSq(){
// 2まいめを しぼったあと(または 3まいめのあと)
if(sqN===1){
var pt=tot(O.P.slice(0,2)),bt=tot(O.B.slice(0,2));
if(O.nat){natural();return;}
later(0.5,third);return;}
later(0.6,finish);
}
function natural(){
var who=O.pn&&O.bn?'光も影も':O.pn?'光':'影',n9=(O.pn&&tot(O.P.slice(0,2))===9)||(O.bn&&tot(O.B.slice(0,2))===9);
big('ナチュラル!',n9?'gold':'white',40,0.2,1.3);toastIn(who+' が 8か9 → 3まいめは 引かない');snd('jaan');
if(n9){if(PL.full&&PL.good)fullMoon();else{tw(MOON,{glow:1},0.4,1);tw(MOON,{glow:0},0.8,1,1.2);snd('kira');}}
later(PL.full&&PL.good?3.2:1.4,finish);
}
function third(){
var hasP=O.P.length===3,hasB=O.B.length===3;
if(!hasP&&!hasB){toastIn('3まいめは なし');later(0.7,finish);return;}
if(hasP){dealThird('P',function(){if(hasB)later(0.4,function(){dealThird('B',function(){later(0.4,finish);});});else later(0.4,finish);});}
else dealThird('B',function(){later(0.4,finish);});
}
function dealThird(sd,cb){
var c=newCard(O[sd][2],sd,2);CARDS.push(c);c.a=1;tw(c,{x:c.tx,y:c.ty,rot:c.trot,sc:1},0.34,1);snd('deal');
msg=(sd==='P'?'光':'影')+' の 3まいめ';msg2='';
later(0.6,function(){
if(sd===PL.ms){afterCb=cb;need=needText(sd);startSq(c);}
else{// 相手の側は ヨイヅキさんが しぼる
afterCb=cb;need='';startSq(c,true);}
});
}
var afterCb=null;
// 最後のカードのとき、勝つ数を 出す(いま見えている カードだけで わかること)
function needText(sd){
if(sd!=='B')return '';// 影の 3まいめ は いつも 最後の 1まい。光の 3まいめ は あとで 影が 引くかが まだ わからないので 出さない
var wins=[],ties=[],v,pt=tot(O.P),b2=tot(O.B.slice(0,2)),ms=PL.ms,bt;
for(v=0;v<10;v++){bt=(b2+v)%10;if(pt===bt)ties.push(v);else if((pt>bt)===(ms==='P'))wins.push(v);}
var t=wins.length===10?'どれでも 勝ち!':wins.length?(ms==='P'?'光':'影')+'の勝ち: '+wins.join('・'):'';
if(ties.length&&t)t+='  ひきわけ: '+ties.join('・');
return t;}
// ---------- しぼる ----------
// SQ.trav: 指で なぞった 長さ(カードの長さ L が 1)。折り目は 指の下。0.75 で ひらく。
function startSq(c,dealer){
phase='sq';sqN++;var ci=Math.min(1,sqN-1);
SQ={c:c,mode:'v',trav:0,tilt:0,drag:null,wear:0,auto:dealer||auto,dealer:!!dealer,done:false,t0:now,idle:now,blown:false,blowA:0,col:dealer?-1:PL.col[ci],crum:0,flap:0,open:0,ang:0};
c.hide=true;dim=0;
tw(SQSTATE,{k:1},0.4,1);
if(!dealer){msg=(c.side==='P'?'光':'影')+' の '+(c.i===2?'3':'2')+'まいめ';msg2=SQ.auto?'':'カードを 下から 上へ なぞって しぼってね';
// しぼる前の 予告(いまの 1まいの 結果だけ)
var y=PL.yk[ci]||[],i;for(i=0;i<y.length;i++)(function(k,t){later(t,function(){yokoku(k,SQ?SQ.col:0);});})(y[i],0.3+i*0.9);
ykC=SQ.col;if(SQ.col>=2)snd('heart');if(SQ.col>=3)snd('kira');
if(PL.crumple)SQ.forceCrumple=true;}
else{msg='ヨイヅキさんが しぼります';msg2='';DX.e=0;}
if(SQ.auto)autoPeel(dealer?1.7:1.5);
updBtns();
}
var SQSTATE={k:0};
function autoPeel(sp){
var q=SQ,t=0.6/sp;
var keys=[[0.18,0.7],[0.12,0.5],[0.36,0.8],[0.3,0.4],[0.55,0.8],[0.5,0.45],[0.8,0.5]];
q.tilt=(R()-0.5)*0.5;
for(var i=0;i<keys.length;i++)(function(k){later(t,function(){if(SQ!==q||q.done)return;tw(q,{trav:k[0]},k[1]/sp,4);snd('rub');});t+=k[1]/sp+(R()*0.25)/sp;})(keys[i]);
if(PL.blow&&!q.dealer&&!q.blown)later(t*0.45,function(){if(SQ===q&&!q.done)blow();});
later(t+0.1,function(){if(SQ===q&&!q.done)openSq();});
}
function sqGeo(){// カードの 大きさと 中心(テーブルの 座標)
return{x:LY.sqX,y:LY.sqY,w:LY.sqW,h:LY.sqH};}
function sqNormal(q){var t=q.tilt;return q.mode==='v'?{x:-Math.sin(t),y:Math.cos(t)}:{x:Math.cos(t),y:Math.sin(t)};}
function onSqDown(px,py){
var q=SQ;if(!q||q.done||q.auto)return false;var G=sqGeo();
if(Math.abs(px-G.x)>G.w/2+50||Math.abs(py-G.y)>G.h/2+50)return false;
q.drag={sx:px,sy:py,t0:q.trav};q.idle=now;hint=0;return true;}
function onSqMove(px,py){
var q=SQ;if(!q||!q.drag||q.done)return;var G=sqGeo(),L=q.mode==='v'?G.h:G.w,d=q.drag;
var pr=q.mode==='v'?(d.sy-py):(d.sx-px),nt=Math.max(0,Math.min(1.1,d.t0+pr/L));
var dd=nt-q.trav;q.wear+=dd<0?-dd*1.4:dd*0.15;q.trav=nt;
q.tilt=q.mode==='v'?Math.max(-0.42,Math.min(0.42,-(px-G.x)/(G.w/2)*0.32)):Math.max(-0.42,Math.min(0.42,(py-G.y)/(G.h/2)*0.32));
q.idle=now;if(Math.abs(dd)>0.004)snd('rub',Math.min(2,Math.abs(dd)*30));
if(q.forceCrumple&&q.trav>0.3)q.wear=9;
if(q.wear>2.4&&q.trav<0.72){crumple();return;}
if(q.trav>=0.75)openSq();}
function onSqUp(){var q=SQ;if(!q||!q.drag)return;q.drag=null;if(!q.done&&q.trav>0.02)tw(q,{trav:q.trav*0.9},0.25,1);}
function setMode(m){var q=SQ;if(!q||q.done||q.auto)return;if(q.mode!==m){q.mode=m;q.trav=0;q.tilt=0;snd('flip');msg2=m==='v'?'下から 上へ なぞってね':'右から 左へ なぞってね';}updBtns();}
function blow(){
var q=SQ;if(!q||q.done||q.blown)return;q.blown=true;rec('blow');
RB.m='peek';RB.t0=now;RB.a=0;tw(RB,{a:1},0.3,1);snd('boing');
later(0.6,function(){if(dead)return;RB.m='blow';TX.push({t:'ふーーーっ!',col:'white',sz:28,t0:now,d:1.1,y:LY.sqY-LY.sqH*0.22,x:Math.min(CW-80,LY.sqX+LY.sqW*0.42)});snd('blow');tw(q,{blowA:1},0.15,1);tw(q,{blowA:0},0.9,1,0.3);
var G=sqGeo();for(var i=0;i<14;i++)part(G.x+G.w*0.5+30,G.y+(R()-0.5)*G.h*0.6,-(260+R()*200),(R()-0.5)*40,0.7,'rgba(220,240,255,.8)',3,'wind');});
later(1.9,function(){if(dead)return;tw(RB,{a:0},0.3,1);later(0.3,function(){if(RB.m==='blow')RB.m='';});});
}
function crumple(){
var q=SQ;if(!q||q.done)return;q.done=true;q.drag=null;rec('kusha');q.c.crum=1;PL.kusha=true;
snd('crumple');vib(60);shk=0.8;DX.e=2;DX.until=now+2.2;
big('くしゃっ!','red',40,0.1,1.1);toastIn('しぼりすぎて カードが まるまった!');
tw(q,{crum:1},0.25,1);
later(0.9,function(){if(dead)return;big('…ひらきます','white',22,0.15,0.8,LY.sqY+LY.sqH*0.62);openSq(true);});
}
function openSq(fromCrum){
var q=SQ;if(!q||(q.done&&!fromCrum))return;q.done=true;q.drag=null;
tw(q,{open:1},0.3,4);snd('flip');
later(0.3,function(){if(dead||SQ!==q)return;
var c=q.c;c.face=1;c.shown=true;seeCard(c.c);
snd('jaan');vib(25);FL.c=q.col>=0?LVC[q.col]:'#fff';FL.a=0.35;
var G=sqGeo(),col=q.col>=0?q.col:0;for(var i=0;i<(lowQ?14:26);i++){var a=R()*TAU,v=120+R()*240;part(G.x,G.y,Math.cos(a)*v,Math.sin(a)*v,0.8,LVC[col],3,'spark');}
bigNum(c.val,G.x,G.y-G.h*0.62);
later(1.0,function(){if(dead)return;q.c.hide=false;SQ=null;tw(SQSTATE,{k:0},0.3,1);c.x=LY.sqX;c.y=LY.sqY;c.sc=LY.sqW/LY.cw;tw(c,{x:c.tx,y:c.ty,sc:1,rot:c.trot},0.35,1);
phase='deal';updBtns();later(0.4,function(){if(afterCb){var f=afterCb;afterCb=null;f();}else afterSq();});});
});
}
// ---------- 予告(しぼる前。いまの 1まいの 結果だけを 色で 見せる) ----------
var SERIF=['しぼりがいが ありますね','おや…?','ドキドキ…!','金の 月あかり…!','虹の 月の輪!!'];
function yokoku(k,c){
st.seen['y_'+k]=(st.seen['y_'+k]|0)+1;
if(k==='kumo'){FX.push({k:'kumo',t0:now,d:2.2,c:c});snd('whoosh');if(c<=1)big('雲が…','blue',22,0.15,1.0,LY.moonY+40);else{later(1.1,function(){tw(MOON,{glow:1},0.3,1);tw(MOON,{glow:0},0.8,1,0.6);big('月が 顔を出した!',['blue','green','red','gold','rainbow'][c],22,0.15,1.0,LY.moonY+40);snd('kira');});}}
else if(k==='nagare'){var n=[1,2,3,5,8][c];for(var i=0;i<n;i++)FX.push({k:'star',t0:now+i*0.12,d:0.9,x:CW*(0.2+R()*0.7),y:10+R()*LY.sky*0.4,c:c});snd('kira');big('流れ星 ×'+n,['blue','green','red','gold','rainbow'][c],24,0.15,1.0,LY.sky*0.3);}
else if(k==='dango'){FX.push({k:'dango',t0:now,d:1.8,c:c});snd('chip');later(0.25,function(){snd('chip');});big('月見だんご',['blue','green','red','gold','rainbow'][c],24,0.15,1.0,LY.sky*0.3);}
else if(k==='mochi'){RB.m='sign';RB.t0=now;RB.c=c;RB.a=0;tw(RB,{a:1},0.25,1);snd('boing');later(1.6,function(){if(RB.m==='sign')tw(RB,{a:0},0.25,1);});later(1.9,function(){if(RB.m==='sign')RB.m='';});}
else if(k==='serif'){bubble(SERIF[c],c);snd('cough');DX.e=c>=3?1:0;DX.until=now+1.6;}
}
var FX=[],BUB=null;
function bubble(t,c){BUB={t:t,c:c,t0:now,d:1.7};}
// ---------- 結果 ----------
function finish(){
if(dead)return;phase='res';TOAST=null;
var o=O,ms=PL.ms,r=ret,tb=totalBet(cur),i;
var ww=o.w==='P'?'光の勝ち':o.w==='B'?'影の勝ち':'ひきわけ';
var pay=0;if(!settled){settled=true;st.carry+=r.sum;pay=Math.floor(st.carry+1e-9);st.carry=Math.round((st.carry-pay)*100)/100;
if(pay>0)ctx.pay(pay,'しぼりの間');}won=pay;
if(r.sum>st.best)st.best=Math.floor(r.sum);st.won+=pay;
if(o.w==='T')rec('tie');if(o.w==='B'&&o.bt===6)rec('b6');if(o.pp)rec('ppair');if(o.bp)rec('bpair');if(o.ps||o.bs)rec('spair');
if(o.nat)rec('nat');
var winA={P:r.P>0,B:r.B>0,T:r.T>0,PP:r.PP>0,BP:r.BP>0};
big(ww,o.w==='P'?'blue':o.w==='B'?'purple':'green',46,0.1,1.7,LY.sky*0.62);if(pay>0)later(0.5,function(){TX.push({t:'+'+fmt(pay)+'枚',col:'gold',sz:34,t0:now,d:1.6,y:LY.sky*0.62+46});});
msg=ww+'  光 '+o.pt+' − 影 '+o.bt;msg2=pay>0?'+'+fmt(pay)+'枚':'';
if(st.carry>0)msg2+=(msg2?'  ':'')+'はんぱ '+st.carry+'枚 あずかり中';
hl.win=winA;hl.winT=now;
// 負けた チップは ヨイヅキさんが 回収
RAKE={t0:now+0.6,lose:{P:cur.P&&!winA.P,B:cur.B&&!winA.B,T:cur.T&&!winA.T,PP:cur.PP&&!winA.PP,BP:cur.BP&&!winA.BP}};
var good=r.sum>tb,bigw=r.sum>=tb*4&&r.sum>=10,n9w=PL.full&&PL.good;
if(o.w==='T'&&cur.T>0){snd('tie');big('ひきわけ 的中!','gold',32,0.9,1.4,LY.sky*0.3);}
if((o.pp&&cur.PP>0)||(o.bp&&cur.BP>0)){snd('pair');later(0.4,function(){big((o.ps&&cur.PP)||(o.bs&&cur.BP)?'同じ月の ペア!':'ペア 的中!','gold',30,0.2,1.4,LY.sky*0.3);});}
if(good){if(n9w){rec('n9win');later(0.2,function(){snd('fanfare');});}else if(bigw)snd('fanfare');else snd('win');
DX.e=4;DX.until=now+3;dance(n9w||bigw?3.6:2.4);if(bigw||n9w)fireworks(n9w?16:8);vib(bigw?120:40);
for(var k in winA)if(winA[k]){var A=area(k);(function(A){for(var j=0;j<(lowQ?6:12);j++)later(j*0.06,function(){part(A.x+A.w/2+(R()-0.5)*30,A.y+A.h*0.62,(R()-0.5)*140,-(200+R()*200),0.9,'#ffd23a',4,'coin');snd('coin');});})(A);}
var o2=ms==='P'?'B':'P';if(o.w===ms&&O[ms].length===3&&tot(O[ms].slice(0,2))<tot(O[o2].slice(0,2)))rec('gyakuten');}
else if(r.sum>0){snd('bell');DX.e=0;DX.until=now+2;}
else{snd('lose');DX.e=3;DX.until=now+2;RB.m='sad';RB.t0=now;RB.a=0;tw(RB,{a:1},0.3,1);later(2,function(){if(RB.m==='sad')tw(RB,{a:0},0.3,1);});later(2.4,function(){if(RB.m==='sad')RB.m='';});}
// ヨイヅキさんの ひとこと と 連勝(いまの 結果を よろこぶだけ。先のことは 言わない)
if(good){streak++;if(streak>st.maxR)st.maxR=streak;if(streak>=3)rec('ren3');
say(n9w?'満月です!! まぶしい〜!':bigw?pick(['ひゃ〜っ! おみごと!','お月さまも びっくり!','大当たり〜!']):(o.w==='T'&&cur.T>0)?'おあいこ 的中〜!':pick(['おみごと!','いい月夜ですね','光が さしました','やりますね〜','うふふ、まいりました']),n9w||bigw?6:4,2.6);
if(streak>=2){var sn=streak;later(1.6,function(){streakFx(sn);});}}
else{streak=0;
if(r.sum>=tb)say('とんとん ですね',0,2);else if(r.sum>0)say(o.w==='T'?pick(['おあいこ〜 半分 おかえし','ひきわけ ですね']):'すこし もどりました',0,2);
else say(PL.kusha?'カードが しわしわ…':pick(['あらら…','月が かくれちゃいました','ドンマイ です','くやしい〜','こんな 夜も あります']),3,2.2);}
save();updBtns();
later(auto?2.6:3.4,function(){if(phase==='res')endRound();});
}
function endRound(){
if(phase!=='res')return;phase='bet';CARDS=[];RAKE=null;hl.win=null;RB.m=RB.m==='dance'?'':RB.m;
for(var k in bets)bets[k]=0;msg=auto?'オート中':'賭ける場所を タップ';msg2=auto?'':'チップ '+CHIPS[st.chip]+'枚ずつ';tw(MOON,{ph:0.35,full:0,glow:0},0.6,1);
updBtns();
if(auto)later(0.5,function(){if(auto&&phase==='bet'){repeatBet();if(totalBet()>0)startRound();else{auto=false;updBtns();}}});
}
function repeatBet(){if(!st.last)return;var t=totalBet(st.last);if(t>ctx.medals()){msg='メダルが たりません';auto=false;return;}for(var k in bets)bets[k]=st.last[k]|0;snd('chip');msg='前と同じ 賭け '+t+'枚';msg2='';}
// ---------- 大きな演出 ----------
function fullMoon(){
rec('fullmoon');tw(MOON,{ph:1,glow:1,full:1},1.0,1);snd('moon');vib(150);DX.e=1;DX.until=now+3;
later(0.5,function(){FL.c='#fff6d0';FL.a=0.85;RAYS.a=1;RAYS.c='#ffe7a0';tw(RAYS,{a:0},2.6,1,0.6);big('満月!!','rainbow',60,0.1,2.4,LY.sky+30);fireworks(10);});
}
function streakFx(n){if(dead)return;var c=n>=7?'rainbow':n>=5?'gold':n>=4?'red':n>=3?'green':'blue';big(n+'連勝!',c,30+Math.min(n,8)*3,0,1.6,LY.sky*0.3);snd('pair');vib(30);
if(n>=3)fireworks(Math.min(14,n*2));if(n>=5){RAYS.a=0.9;RAYS.c=n>=7?'#ffb8f0':'#fff0a0';tw(RAYS,{a:0},2,1,0.4);FL.c='#fff6d0';FL.a=0.4;}}
function dance(d){RB.m='dance';RB.t0=now;RB.a=0;tw(RB,{a:1},0.25,1);snd('dance');later(d,function(){if(RB.m==='dance')tw(RB,{a:0},0.3,1);});later(d+0.35,function(){if(RB.m==='dance')RB.m='';});}
function fireworks(n){for(var i=0;i<n;i++)later(i*0.18,function(){var x=CW*(0.15+R()*0.7),y=LY.sky*(0.25+R()*0.6),c=['#ffd23a','#ff7ae0','#7ad0ff','#7af0a8','#ff8a4a'][Math.floor(R()*5)];for(var j=0;j<(lowQ?12:22);j++){var a=j/22*TAU,v=90+R()*60;part(x,y,Math.cos(a)*v,Math.sin(a)*v,1.0,c,2.6,'spark',120);}snd('kira');});}
function big(t,col,sz,dl,d,y){later(dl||0,function(){TX.push({t:t,col:col,sz:sz,t0:now,d:d||1.2,y:y||LY.sqY-20});if(TX.length>6)TX.shift();});}
function bigNum(v,x,y){TX.push({t:String(v),col:'num',sz:64,t0:now,d:1.0,y:y,x:x});}
var TOAST=null;function toastIn(t){TOAST={t:t,t0:now};}
function part(x,y,vx,vy,l,col,r,kind,gr){if(PT.length>240)PT.shift();PT.push({x:x,y:y,vx:vx,vy:vy,l:l,l0:l,c:col,r:r||3,k:kind||'spark',g:gr===undefined?(kind==='coin'?600:kind==='wind'?0:60):gr,rot:R()*TAU});}
function tickPT(d){for(var i=0;i<PT.length;i++){var p=PT[i];p.l-=d;if(p.l<=0){PT[i]=PT[PT.length-1];PT.pop();i--;continue;}p.x+=p.vx*d;p.y+=p.vy*d;p.vy+=p.g*d;p.rot+=d*6;}}
// ---------- 描く ----------
function render(){
g.setTransform(DPR,0,0,DPR,0,0);g.drawImage(BG,0,0,W,H2);
var ox=shk>0?(R()-0.5)*shk*10:0,oy=shk>0?(R()-0.5)*shk*8:0;
g.setTransform(K,0,0,K,K*(X0+ox),K*oy);
drawSky();
drawAreas();
var i;for(i=0;i<CARDS.length;i++)if(!CARDS[i].hide)drawCard(CARDS[i],CARDS[i].x,CARDS[i].y,LY.cw,LY.ch,CARDS[i].rot,CARDS[i].sc*(1+CARDS[i].pop*0.12),CARDS[i].face);
drawTotals();
if(SQSTATE.k>0.01)drawSq();
drawBub();
drawFX();
drawPT();
drawRabbit();
drawText();
drawMsg();
if(FL.a>0.01){g.setTransform(DPR,0,0,DPR,0,0);g.globalCompositeOperation='lighter';g.globalAlpha=Math.min(1,FL.a);g.fillStyle=FL.c;g.fillRect(0,0,W,H2);g.globalAlpha=1;g.globalCompositeOperation='source-over';}
}
function drawSky(){
var mr=26+MOON.full*12,mx=LY.moonX,my=LY.moonY;
moonDraw(g,mx,my,mr,MOON.ph,MOON.glow);
if(RAYS.a>0.01){g.save();g.translate(CW/2,LY.sky*0.6);g.rotate(now*0.4);g.globalCompositeOperation='lighter';g.globalAlpha=RAYS.a*0.5;g.fillStyle=RAYS.c;for(var i=0;i<14;i++){g.rotate(TAU/14);g.beginPath();g.moveTo(0,0);g.lineTo(VH,-VH*0.08);g.lineTo(VH,VH*0.08);g.closePath();g.fill();}g.restore();g.globalAlpha=RAYS.a;g.globalCompositeOperation='lighter';g.drawImage(GLOW.g,CW/2-VH*0.5,LY.sky*0.6-VH*0.5,VH,VH);g.globalCompositeOperation='source-over';g.globalAlpha=1;}
if(SQSTATE.k<0.97)drawDealer(1);
// カードの はこ(シュー)
var sx=CW*0.86,sy=LY.sky-22;g.font='700 14px '+SANS;var stx='のこり '+shoe.length,sw2=g.measureText(stx).width+14;g.fillStyle='rgba(16,10,40,.88)';rr(g,Math.min(CW-sw2-4,sx-sw2/2),sy+22,sw2,20,10);g.fill();g.strokeStyle='rgba(227,194,122,.7)';g.lineWidth=1;rr(g,Math.min(CW-sw2-4,sx-sw2/2),sy+22,sw2,20,10);g.stroke();
g.fillStyle='#f6dc92';g.textAlign='center';g.textBaseline='middle';g.fillText(stx,Math.min(CW-sw2-4,sx-sw2/2)+sw2/2,sy+32.5);
}
// ヨイヅキさん(しぼり中は めくり具合で 表情: じーっ → あせり → びっくり)
function dealerFace(){
var e=now<DX.until?DX.e:(phase==='res'?DX.e:0),q=SQ;
if(phase==='sq'&&q&&!q.done&&now>=DX.until){if(q.dealer)e=5;else{var tv=q.trav;e=q.wear>1.3?2:tv>0.55?(q.col>=2?1:5):tv>0.12?(q.col>=3?2:5):(q.col>=3?1:0);}}
return e;}
function drawDealer(a){
var e=dealerFace(),di=dealerImg(e),bob=Math.sin(now*1.6)*1.5,lean=phase==='sq'&&SQ&&!SQ.done?Math.min(1,SQSTATE.k)*(4+(e===1?3:0)):0;
g.globalAlpha=a;g.drawImage(di,LY.dx-85,LY.dy+12+bob+lean,170,140);
// 手(白い手ぶくろ: 手のひらと 指)
var hx=Math.sin(now*1.2)*3,hs=e===1?6:0;glove(LY.dx-46+hx-hs,LY.sky+4,1);glove(LY.dx+46-hx+hs,LY.sky+4,-1);
if(e===2||e===5){var sw=(now*1.7)%1;g.globalAlpha=a*(1-sw);g.fillStyle='#9ad4ff';var dx2=LY.dx+40,dy2=LY.dy+44+lean+sw*14;g.beginPath();g.moveTo(dx2,dy2-7);g.quadraticCurveTo(dx2+5,dy2+1,dx2,dy2+3);g.quadraticCurveTo(dx2-5,dy2+1,dx2,dy2-7);g.fill();}
g.globalAlpha=1;}
var GLV=null;function glove(x,y,sd){if(!GLV||GLV.k!==K){GLV=mk(32*K,24*K);GLV.k=K;var sg=g;g=GLV.getContext('2d');g.scale(K,K);gloveArt(16,13,1);g=sg;}g.save();g.translate(x,y);g.scale(sd,1);g.drawImage(GLV,-16,-13,32,24);g.restore();}
function gloveArt(x,y,sd){g.save();g.translate(x,y);g.scale(sd,1);g.rotate(0.2);g.fillStyle='#f6f2ff';g.strokeStyle='rgba(120,110,160,.7)';g.lineWidth=1;
ell(g,0,0,10,7,0);g.fill();g.stroke();for(var i=0;i<4;i++){ell(g,-7+i*4.6,-6.5+Math.abs(i-1.5)*1.2,2.4,4,0);g.fill();g.stroke();}ell(g,9,1,4,2.4,0.6);g.fill();g.stroke();
g.strokeStyle='rgba(227,194,122,.8)';g.lineWidth=1.5;g.beginPath();g.moveTo(-9,5);g.lineTo(9,5);g.stroke();g.restore();}
function drawBub(){
if(!BUB||now-BUB.t0>=BUB.d)return;var k=Math.min(1,(now-BUB.t0)*6,(BUB.d-(now-BUB.t0))*4),bx=LY.dx+64,by=LY.dy+50;g.globalAlpha=k;g.font='700 16px '+SANS;var tw2=g.measureText(BUB.t).width+24,x0=Math.max(4,Math.min(CW-tw2-6,bx)),bc=BUB.c>=0?LVC[BUB.c]:'#e3c27a';
g.fillStyle='rgba(255,255,255,.96)';rr(g,x0,by-18,tw2,36,14);g.fill();g.beginPath();g.moveTo(x0+10,by+4);g.lineTo(x0-8,by+14);g.lineTo(x0+16,by+14);g.closePath();g.fill();
g.strokeStyle=bc;g.lineWidth=3;rr(g,x0,by-18,tw2,36,14);g.stroke();
g.fillStyle=BUB.c>=2?'#c0183a':'#2a1a4a';g.textAlign='left';g.textBaseline='middle';g.fillText(BUB.t,x0+12,by+1);g.globalAlpha=1;}
function say(t,e,d){BUB={t:t,c:-1,t0:now,d:d||2.2};if(e!==undefined){DX.e=e;DX.until=now+(d||2.2);}snd('cough');}
function pick(a){return a[Math.floor(R()*a.length)];}
// チップ(上の面を 1回だけ 描いて とっておく。横の しま模様つき)
var CHIPI={},CHC=[['#f0f0f0','#b8bcc8','#2a4a9a'],['#3a8ae8','#1e4a8a','#ffffff'],['#e8483a','#8a1e18','#ffffff']];
function chipImg(t){if(CHIPI[t])return CHIPI[t];var C=CHC[t],cc=mk(40*K,20*K),x=cc.getContext('2d'),i;x.scale(K,K);
x.fillStyle=C[0];ell(x,20,10,17,7,0);x.fill();x.fillStyle=C[2];for(i=0;i<8;i++){var a=i*TAU/8;x.save();x.translate(20+Math.cos(a)*14.6,10+Math.sin(a)*5.9);x.rotate(Math.atan2(Math.sin(a)*7,Math.cos(a)*17)+PI/2);x.fillRect(-2.3,-1.1,4.6,2.2);x.restore();}
x.strokeStyle=C[2];x.globalAlpha=0.8;x.lineWidth=0.9;ell(x,20,10,11.5,4.6,0);x.stroke();x.globalAlpha=1;x.fillStyle=RG(x,17,8,1,20,10,10,[0,'rgba(255,255,255,.55)',1,'rgba(255,255,255,0)']);ell(x,20,10,10,4,0);x.fill();
x.fillStyle=C[2];x.globalAlpha=0.7;x.beginPath();x.arc(19.4,10,2.6,0,TAU);x.arc(20.6,9.4,2.2,0,TAU,true);x.fill('evenodd');x.globalAlpha=1;CHIPI[t]=cc;return cc;}
function chipStack(x,y,n,a,sc){
if(n<=0)return;sc=sc||1;var t=n>=10?2:n>=5?1:0,C=CHC[t],h=Math.min(sc<1?3:6,1+Math.floor(n/3)),i,ci=chipImg(t),st2=4*sc,rx=17*sc,ry=7*sc;
g.globalAlpha=a===undefined?1:a;g.fillStyle='rgba(0,0,0,.35)';ell(g,x+1,y+3*sc,rx+1,ry,0);g.fill();
for(i=0;i<h;i++){var yy=y-i*st2;g.fillStyle=C[1];ell(g,x,yy+2.6*sc,rx,ry,0);g.fill();g.fillRect(x-rx,yy,rx*2,2.6*sc);g.fillStyle=C[2];for(var j=-1;j<=1;j++)g.fillRect(x+j*rx*0.6-1.6*sc,yy+ry*0.82,3.2*sc,2.2*sc);g.drawImage(ci,x-20*sc,yy-10*sc,40*sc,20*sc);}
g.font='900 '+Math.round(16*Math.max(0.9,sc))+'px '+SANS;g.textAlign='center';g.textBaseline='middle';g.lineWidth=4;g.strokeStyle='#1a0e30';var ly=y-(h-1)*st2-ry-9;g.strokeText(n,x,ly);g.fillStyle='#fff3c4';g.fillText(n,x,ly);g.globalAlpha=1;}
function drawAreas(){
var i,b=phase==='bet'?bets:cur;
for(i=0;i<AREAS.length;i++){var A=AREAS[i],t=hl[A.k]?now-hl[A.k]:9;
if(t<0.5){g.globalCompositeOperation='lighter';g.globalAlpha=(0.5-t)*0.8;g.fillStyle=A.c;rr(g,A.x,A.y,A.w,A.h,14);g.fill();g.globalAlpha=1;g.globalCompositeOperation='source-over';}
if(hl.win&&hl.win[A.k]){var k=0.5+0.5*Math.sin((now-hl.winT)*10);g.globalCompositeOperation='lighter';g.globalAlpha=0.25+k*0.35;g.fillStyle='#ffd23a';rr(g,A.x,A.y,A.w,A.h,14);g.fill();g.globalAlpha=1;g.globalCompositeOperation='source-over';g.strokeStyle='#fff3a0';g.lineWidth=3;rr(g,A.x,A.y,A.w,A.h,14);g.stroke();}
var n=b[A.k];if(n>0){var cx=A.x+A.w/2,cy=A.k==='P'||A.k==='B'?A.y+A.h*0.68:A.y+A.h*0.5+4,a=1;
if(RAKE&&RAKE.lose[A.k]&&now>RAKE.t0){var k2=Math.min(1,(now-RAKE.t0)/0.6);cx+=(LY.dx-cx)*k2;cy+=(LY.sky-cy)*k2;a=1-k2;}
var small=A.k!=='P'&&A.k!=='B';if(small){cx=A.x+A.w-19;cy=A.y+A.h-14;if(RAKE&&RAKE.lose[A.k]&&now>RAKE.t0){var k3=Math.min(1,(now-RAKE.t0)/0.6);cx+=(LY.dx-cx)*k3;cy+=(LY.sky-cy)*k3;}}
chipStack(cx,cy,n,a,small?0.72:1);}}
// 自分のメダル・賭け
g.font='700 14px '+SANS;g.textAlign='left';g.textBaseline='middle';
var tb=totalBet(b);g.font='700 13px '+SANS;g.fillStyle='#f6e6b0';g.fillText('賭け '+tb+' / '+MAXBET,10,LY.my+5);g.textAlign='right';g.fillText('🪙 '+fmt(ctx.medals()),CW-10,LY.my+5);
}
// カード 1まい(テーブルに 置いた 小さい カード)
function drawCard(c,x,y,w,h,rot,sc,face){
var fl=Math.abs(Math.cos(PI*face)),showF=face>0.5;
g.save();g.translate(x,y);g.rotate(rot);g.scale(sc*Math.max(0.04,fl),sc);
g.fillStyle='rgba(0,0,0,.35)';rr(g,-w/2+3,-h/2+4,w,h,6);g.fill();
g.drawImage(showF?cardImg(c.c):backImg(),-w/2,-h/2,w,h);
if(c.crum&&showF)crease(w,h,0.8);
g.restore();
}
function crease(w,h,a){g.strokeStyle='rgba(90,70,40,'+(0.45*a)+')';g.lineWidth=1;var P2=[[-0.4,-0.45,0.1,-0.1,0.45,-0.3],[-0.45,0.2,-0.05,0.05,0.4,0.42],[-0.1,-0.5,0.05,0,-0.2,0.5],[0.2,-0.48,0.3,0.1,0.15,0.5]],i;
for(i=0;i<P2.length;i++){var p=P2[i];g.beginPath();g.moveTo(p[0]*w,p[1]*h);g.lineTo(p[2]*w,p[3]*h);g.lineTo(p[4]*w,p[5]*h);g.stroke();}
g.fillStyle='rgba(255,255,255,'+(0.12*a)+')';g.beginPath();g.moveTo(-0.4*w,-0.45*h);g.lineTo(0.1*w,-0.1*h);g.lineTo(-0.45*w,0.2*h);g.closePath();g.fill();}
function drawTotals(){
var sd=['P','B'],i;
for(i=0;i<2;i++){var t=shownTot(sd[i]);if(t<0)continue;var cx=(sd[i]==='P'?LY.px:LY.bx)+18,cy=LY.hy+2,win=phase==='res'&&O&&O.w===sd[i];
g.fillStyle=win?'#ffd23a':'rgba(10,6,30,.8)';circ(g,cx,cy,17);g.fill();g.strokeStyle=sd[i]==='P'?'#bfe0ff':'#dcc0ff';g.lineWidth=2.5;circ(g,cx,cy,17);g.stroke();
g.font='900 22px '+SANS;g.textAlign='center';g.textBaseline='middle';g.fillStyle=win?'#2a1604':'#fff';g.fillText(t,cx,cy+1);}
}
function drawMsg(){
g.textAlign='center';g.textBaseline='middle';
if(phase==='sq'&&SQ)return;
var y=LY.my-34;
if(msg&&CARDS.length>4){g.font='700 17px '+SANS;var mw=Math.max(g.measureText(msg).width,msg2?g.measureText(msg2).width*0.85:0)+28;g.fillStyle='rgba(8,4,28,.82)';rr(g,CW/2-mw/2,y-14,mw,msg2?48:28,14);g.fill();}
if(msg){g.font='700 17px '+SANS;g.lineWidth=4;g.strokeStyle='rgba(8,4,24,.9)';g.strokeText(msg,CW/2,y);g.fillStyle='#ffe9a8';g.fillText(msg,CW/2,y);}
if(msg2){g.font='600 14px '+SANS;g.strokeText(msg2,CW/2,y+19);g.fillStyle='#d8d0f0';g.fillText(msg2,CW/2,y+19);}
if(TOAST&&now-TOAST.t0<2.2){var a=Math.min(1,(2.2-(now-TOAST.t0))*3);g.globalAlpha=a;g.font='700 15px '+SANS;var w=g.measureText(TOAST.t).width+28;g.fillStyle='rgba(20,12,50,.92)';var ty=LY.c3y-15;rr(g,CW/2-w/2,ty,w,30,15);g.fill();g.strokeStyle='#e3c27a';g.lineWidth=1.5;rr(g,CW/2-w/2,ty,w,30,15);g.stroke();g.fillStyle='#fff3c4';g.fillText(TOAST.t,CW/2,ty+15);g.globalAlpha=1;}
}
// しぼる カード(大きく)
function drawSq(){
var k=SQSTATE.k,q=SQ;
g.globalAlpha=k*0.72;g.fillStyle='#04030c';g.fillRect(-X0,0,VW,VH);g.globalAlpha=1;
if(k>0.05)drawDealer(k);
if(!q)return;
var G=sqGeo(),w=G.w,h=G.h,c=q.c,i;
// 期待の色の 光(うしろ)
if(q.col>=0){var gl=GLOW[q.col],pul=0.75+0.25*Math.sin(now*(q.col>=3?9:5));g.globalCompositeOperation='lighter';g.globalAlpha=k*pul*(q.col>=2?1:0.7);
if(q.col===4){for(i=0;i<5;i++){g.globalAlpha=k*0.45;g.drawImage(GLOW[i],G.x-w*1.1+Math.cos(now*2+i*1.26)*18,G.y-h*0.9+Math.sin(now*2+i*1.26)*18,w*2.2,h*1.8);}}
else g.drawImage(gl,G.x-w*1.1,G.y-h*0.85,w*2.2,h*1.7);g.globalAlpha=1;g.globalCompositeOperation='source-over';}
// 上に 文字
g.textAlign='center';g.textBaseline='middle';
var top=G.y-h/2-30;
g.font='800 19px '+SANS;g.lineWidth=4;g.strokeStyle='#08041a';var t1=msg;g.strokeText(t1,G.x,top);g.fillStyle='#ffe9a8';g.fillText(t1,G.x,top);
var pt=shownTot('P'),bt=shownTot('B');g.font='700 16px '+SANS;var t2='光 '+(pt<0?'-':pt)+'   影 '+(bt<0?'-':bt);g.strokeText(t2,G.x,top-24);g.fillStyle='#d8e4ff';g.fillText(t2,G.x,top-24);
var sc=1+q.open*0.08-q.crum*0.1,jit=q.crum>0&&!q.open?(R()-0.5)*4:0;
g.save();g.translate(G.x+jit,G.y);g.rotate(q.crum*0.06*Math.sin(now*30)*(1-q.open));g.scale(sc,sc*(1-q.crum*0.08));
if(q.open>0.01){// ひらいた: しぼり終わりは ぽんと 表に、うらからは くるっと
var f=Math.min(1,q.open),fc=q.trav>=0.45;
if(fc)g.scale(1+0.1*Math.sin(PI*f),1+0.1*Math.sin(PI*f));else g.scale(Math.max(0.05,Math.abs(Math.cos(PI*f))),1);
g.fillStyle='rgba(0,0,0,.4)';rr(g,-w/2+5,-h/2+7,w,h,10);g.fill();g.drawImage(fc||f>0.5?cardImg(c.c):backImg(),-w/2,-h/2,w,h);if(c.crum)crease(w,h,1);g.restore();}
else{peelDraw(q,w,h,c);edgeGlow(q,w,h);g.restore();}
// 下の 文字(なぞり方・勝つ数)
var by=G.y+h/2+26;
if(!q.done){
if(!q.auto){g.font='700 15px '+SANS;g.lineWidth=4;g.strokeStyle='#08041a';var t3=q.mode==='v'?'↑ 下から なぞって しぼる ↑':'← 右から なぞって しぼる ←';g.strokeText(t3,G.x,by);g.fillStyle='#ffffff';g.fillText(t3,G.x,by);
if(now-q.idle>1.2&&!q.drag){var a=(now*1.2)%1;g.globalAlpha=1-a;g.fillStyle='#fff';var fx=q.mode==='v'?G.x:G.x+w/2-a*w*0.5,fy=q.mode==='v'?G.y+h/2-a*h*0.5:G.y;circ(g,fx,fy,14);g.fill();g.globalAlpha=1;}}
if(need){g.font='800 16px '+SANS;g.strokeText(need,G.x,by+24);g.fillStyle='#ffd23a';g.fillText(need,G.x,by+24);}}
}
// 期待の色の ふち(脈打つ。虹は 色が まわる)
function edgeGlow(q,w,h){if(q.col<0)return;var pul=0.55+0.45*Math.sin(now*(q.col>=3?10:5)),i;g.save();g.globalCompositeOperation='lighter';
for(i=0;i<3;i++){g.globalAlpha=(0.55-i*0.15)*pul*SQSTATE.k;g.strokeStyle=q.col===4?'hsl('+((now*260+i*40)%360)+',95%,62%)':LVC[q.col];g.lineWidth=4+i*6;rr(g,-w/2-3-i*3,-h/2-3-i*3,w+6+i*6,h+6+i*6,12+i*3);g.stroke();}
g.restore();}
// めくれた 角を 描く: 折り目より 外がわ(はし)が もちあがって、うらがえしに たおれる。
function peelDraw(q,w,h,c){
var hw=w/2,hh=h/2,n=sqNormal(q),e=hw*Math.abs(n.x)+hh*Math.abs(n.y),L=q.mode==='v'?h:w;
var tr=q.trav+q.blowA*0.05*Math.sin(now*40)+(q.blowA>0?0.03*q.blowA:0),cc=e-Math.max(0,tr)*L,big2=w+h;
var BK=backImg(),FC=cardImg(c.c);
g.fillStyle='rgba(0,0,0,.4)';rr(g,-hw+5,-hh+7,w,h,10);g.fill();
// 1) のこっている うら(折り目より 内がわ)
g.save();halfPlane(n,cc,-1,big2);g.clip();g.drawImage(BK,-hw,-hh,w,h);g.restore();
if(tr<=0.002)return;
// 2) めくれて たおれた 部分(表が 鏡うつしで 見える)。折り目で うつす 変換 M は 2回 かけると もとにもどる
var a=1-2*n.x*n.x,b=-2*n.x*n.y,d=1-2*n.y*n.y,ex=2*cc*n.x,ey=2*cc*n.y,fx=n.x*cc,fy=n.y*cc,ln=Math.max(6,tr*L);
g.save();halfPlane(n,cc,-1,big2);g.clip();g.translate(-n.x*7,-n.y*7);g.transform(a,b,b,d,ex,ey);rr(g,-hw,-hh,w,h,10);g.clip();halfPlane(n,cc,1,big2);g.fillStyle='rgba(0,0,0,.38)';g.fill();g.restore();
g.save();halfPlane(n,cc,-1,big2);g.clip();g.transform(a,b,b,d,ex,ey);rr(g,-hw,-hh,w,h,10);g.clip();halfPlane(n,cc,1,big2);g.clip();
g.drawImage(FC,-hw,-hh,w,h);
g.transform(a,b,b,d,ex,ey);
g.fillStyle=LG(g,fx,fy,fx-n.x*ln,fy-n.y*ln,[0,'rgba(255,255,255,.45)',0.18,'rgba(255,255,255,0)',0.7,'rgba(0,0,40,.05)',1,'rgba(0,0,40,.28)']);g.fillRect(-big2,-big2,big2*2,big2*2);
g.restore();
// 折り目の 線
if(q.col>=2&&tr>0.06){var lc=q.col===4?'hsla('+Math.round((now*240)%360)+',95%,65%,':q.col===3?'rgba(255,214,90,':'rgba(255,90,110,',pu=0.75+0.25*Math.sin(now*12),lw=L*(0.18+0.22*Math.min(1,tr*2));
g.save();halfPlane(n,cc,-1,big2);g.clip();rr(g,-hw,-hh,w,h,10);g.clip();g.globalCompositeOperation='lighter';g.fillStyle=LG(g,fx,fy,fx-n.x*lw,fy-n.y*lw,[0,lc+(0.75*pu)+')',0.35,lc+(0.3*pu)+')',1,lc+'0)']);g.fillRect(-big2,-big2,big2*2,big2*2);g.restore();}
g.strokeStyle=q.col>=3?'rgba(255,255,220,1)':'rgba(255,255,240,.85)';g.lineWidth=q.col>=3?2.6:1.6;var px=-n.y,py=n.x;g.save();rr(g,-hw,-hh,w,h,10);g.clip();g.beginPath();g.moveTo(fx-px*big2,fy-py*big2);g.lineTo(fx+px*big2,fy+py*big2);g.stroke();g.restore();
if(q.crum>0)crease(w,h,q.crum);
}
// 半分の 平面(sg=-1: X・n <= c の がわ / sg=1: X・n >= c の がわ)
function halfPlane(n,c,sg,B2){var px=-n.y,py=n.x,fx=n.x*c,fy=n.y*c,ox=n.x*B2*sg,oy=n.y*B2*sg;
g.beginPath();g.moveTo(fx-px*B2,fy-py*B2);g.lineTo(fx+px*B2,fy+py*B2);g.lineTo(fx+px*B2+ox,fy+py*B2+oy);g.lineTo(fx-px*B2+ox,fy-py*B2+oy);g.closePath();}
function drawFX(){
for(var i=0;i<FX.length;i++){var f=FX[i],k=(now-f.t0)/f.d;if(k<0)continue;if(k>1){FX.splice(i,1);i--;continue;}
if(f.k==='kumo'){var x=LY.moonX-90+k*200,y=LY.moonY;g.globalAlpha=Math.sin(k*PI)*0.95;g.fillStyle=f.c<=1?'#4a4a7a':'#6a6aa0';for(var j=0;j<5;j++){ell(g,x+j*18-36,y+(j%2)*6,24,13,0);g.fill();}g.globalAlpha=1;}
else if(f.k==='star'){var sx=f.x-k*120,sy=f.y+k*70;g.strokeStyle=LVC[f.c];g.lineWidth=3;g.globalAlpha=1-k;g.beginPath();g.moveTo(sx,sy);g.lineTo(sx+60,sy-35);g.stroke();g.fillStyle='#fff';star5(g,sx,sy,6,2.6);g.fill();g.globalAlpha=1;}
else if(f.k==='dango'){var G=sqGeo(),dx=G.x-G.w/2-34,dy=G.y+G.h*0.3,a=Math.min(1,k*4)*Math.min(1,(1-k)*4),cl=['#f0f0ff','#c8ffd8','#ffb8c8','#ffe07a',null][f.c];
g.globalAlpha=a;g.fillStyle='#e8d8a8';rr(g,dx-22,dy+20,44,8,3);g.fill();var pos=[[-12,12],[0,12],[12,12],[-6,1],[6,1],[0,-10]];
for(var m=0;m<pos.length;m++){g.fillStyle=cl||('hsl('+((now*200+m*60)%360)+',90%,75%)');circ(g,dx+pos[m][0],dy+pos[m][1],7);g.fill();g.fillStyle='rgba(255,255,255,.6)';circ(g,dx+pos[m][0]-2,dy+pos[m][1]-2,2);g.fill();}g.globalAlpha=1;}}
}
function drawPT(){
for(var i=0;i<PT.length;i++){var p=PT[i],a=Math.min(1,p.l/p.l0*1.5);g.globalAlpha=a;
if(p.k==='spark'){g.fillStyle=p.c;spark4(g,p.x,p.y,p.r*2);g.fill();}
else if(p.k==='coin'){g.fillStyle='#ffd23a';ell(g,p.x,p.y,p.r*2*Math.abs(Math.cos(p.rot)),p.r*2,0);g.fill();g.strokeStyle='#a87a10';g.lineWidth=1;g.stroke();}
else if(p.k==='wind'){g.strokeStyle=p.c;g.lineWidth=2;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x+30,p.y);g.stroke();}
else{g.fillStyle=p.c;circ(g,p.x,p.y,p.r);g.fill();}}
g.globalAlpha=1;
}
function drawRabbit(){
if(!RB.m||RB.a<0.01)return;var t=now-RB.t0;g.globalAlpha=Math.min(1,RB.a);
if(RB.m==='peek'||RB.m==='blow'){var G=sqGeo();var x=G.x+G.w/2+48-(1-RB.a)*60,y=G.y-G.h*0.05;g.save();g.translate(x,y);g.rotate(-0.25);rabbit(g,0,0,1.5,RB.m==='blow'?'blow':'peek',now);g.restore();
if(RB.m==='peek'){g.font='700 15px '+SANS;g.textAlign='center';g.fillStyle='#fff';g.strokeStyle='#08041a';g.lineWidth=4;g.strokeText('すぅ…',x-6,y-62);g.fillText('すぅ…',x-6,y-62);}}
else if(RB.m==='sign'){var G2=sqGeo(),x2=G2.x+G2.w/2+40,y2=G2.y+G2.h*0.35,c=RB.c|0;rabbit(g,x2,y2,1.2,'dance',now*0.3);
g.fillStyle='#8a6a3a';g.fillRect(x2-2,y2-80,4,40);var tx=['がんばれ〜','いけ〜!','アツい!','金だ〜!','虹だ〜!!'][c];g.font='800 15px '+SANS;var tw2=g.measureText(tx).width+18;
g.fillStyle=c===4?'hsl('+((now*300)%360)+',90%,60%)':LVC[c];rr(g,x2-tw2/2,y2-106,tw2,30,6);g.fill();g.fillStyle=c>=3?'#2a1604':'#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(tx,x2,y2-90);}
else if(RB.m==='dance'){var n=PL&&PL.full&&PL.good?3:2,xs=n===3?[0.13,0.5,0.87]:[0.13,0.87];for(var i=0;i<n;i++){var dx=CW*xs[i],dy=(i===1&&n===3?LY.c3y:LY.sky-30)+Math.sin(t*3+i)*2;rabbit(g,dx,dy,1.0,'dance',now+i*0.3);}
g.font='800 16px '+SANS;g.textAlign='center';g.fillStyle='#ffe9a8';g.strokeStyle='#08041a';g.lineWidth=4;var tt=['♪ ぴょんぴょん ♪','♪ もっちもち ♪','♪ やったね ♪'][Math.floor(t*1.2)%3];g.strokeText(tt,CW/2,22);g.fillText(tt,CW/2,22);}
else if(RB.m==='sad'){rabbit(g,CW*0.87,LY.sky-26,1.0,'sad',now);g.font='700 15px '+SANS;g.textAlign='center';g.lineWidth=4;g.strokeStyle='#08041a';g.strokeText('しょぼん…',CW*0.82,LY.sky-96);g.fillStyle='#d8d0f0';g.fillText('しょぼん…',CW*0.82,LY.sky-96);}
g.globalAlpha=1;
}
function drawText(){
for(var i=0;i<TX.length;i++){var t=TX[i],k=(now-t.t0)/t.d;if(k>1){TX.splice(i,1);i--;continue;}if(k<0)continue;
var sc=k<0.15?0.3+k/0.15*0.9:k<0.25?1.2-(k-0.15)*2:1,a=k>0.8?(1-k)/0.2:1,x=t.x||CW/2,y=t.y;
g.save();g.translate(x,y);g.scale(sc,sc);g.globalAlpha=a;g.textAlign='center';g.textBaseline='middle';
g.font='900 '+t.sz+'px '+(t.col==='num'?SANS:MIN);g.lineJoin='round';g.lineWidth=Math.max(5,t.sz*0.16);g.strokeStyle='#0a0418';g.strokeText(t.t,0,0);
var fill;if(t.col==='rainbow'){fill=g.createLinearGradient(-t.sz*2,0,t.sz*2,0);for(var j=0;j<7;j++)fill.addColorStop(j/6,'hsl('+((j*50+now*240)%360)+',95%,65%)');}
else if(t.col==='gold'||t.col==='num')fill=LG(g,0,-t.sz/2,0,t.sz/2,[0,'#fffbe0',0.5,'#ffd23a',1,'#c07a10']);
else fill={white:'#ffffff',red:'#ff5a6a',blue:'#8ac8ff',green:'#7af0a8',purple:'#d0a8ff'}[t.col]||'#fff';
g.fillStyle=fill;g.fillText(t.t,0,0);g.restore();}
g.globalAlpha=1;
}
// ---------- ボタン ----------
function updBtns(){
var sq=phase==='sq'&&SQ&&!SQ.done&&!SQ.auto;
function set(b,h,on,cls){b.innerHTML=h;b.disabled=!on;if(cls!==undefined)b.className=cls;}
if(sq){set(B1,'<b>↑</b>たて',true,'osb-b'+(SQ.mode==='v'?' on':''));set(B2,'<b>←</b>よこ',true,'osb-b'+(SQ.mode==='h'?' on':''));set(B3,'えいっ!',true,'osb-b osb-sp ei');set(B4,'<b>🌙</b>まかせる',true,'osb-b');}
else if(phase==='bet'){set(B1,'<b>📖</b>図鑑',true,'osb-b');set(B2,'<b>'+CHIPS[st.chip]+'</b>チップ',true,'osb-b');set(B3,'配る',true,'osb-b osb-sp');
set(B4,totalBet()>0?'<b>✕</b>とりけし':'<b>↺</b>同じ賭け',totalBet()>0||!!st.last,'osb-b');}
else{set(B1,'<b>📖</b>図鑑',false,'osb-b');set(B2,'<b>'+CHIPS[st.chip]+'</b>チップ',false,'osb-b');set(B3,'▶▶',true,'osb-b osb-sp ff');set(B4,'<b>✕</b>とりけし',false,'osb-b');}
set(B5,'<b>'+(auto?'■':'▶')+'</b>オート',true,'osb-b'+(auto?' on':''));
}
function bt1(){if(phase==='sq'){setMode('v');return;}snd('flip');openBook();}
function bt2(){if(phase==='sq'){setMode('h');return;}if(phase!=='bet')return;st.chip=(st.chip+1)%3;snd('chip');msg2='チップ '+CHIPS[st.chip]+'枚ずつ';save();updBtns();}
function bt3(){if(phase==='bet'){startRound();return;}if(phase==='sq'&&SQ&&!SQ.done&&!SQ.auto){rec('ei');snd('whoosh');big('えいっ!','red',38,0,0.7,LY.sqY+LY.sqH*0.6);openSq();updBtns();return;}tapFF();}
function bt4(){if(phase==='sq'&&SQ&&!SQ.done){SQ.auto=true;autoPeel(1.4);updBtns();return;}if(phase!=='bet')return;if(totalBet()>0){for(var k in bets)bets[k]=0;snd('flip');msg='とりけしました';msg2='';}else repeatBet();updBtns();}
function bt5(){auto=!auto;snd('flip');if(auto&&phase==='bet'){if(totalBet()<=0)repeatBet();if(totalBet()>0)startRound();else{auto=false;msg='さきに 賭けてね';}}if(auto&&SQ&&!SQ.done&&!SQ.auto&&!SQ.drag){SQ.auto=true;autoPeel(1.4);}updBtns();}
function tapFF(){if(phase==='res'){endRound();return;}if(phase==='deal'){ffw=true;}if(phase==='sq'&&SQ&&SQ.auto&&!SQ.done)openSq();}
// ---------- タッチ ----------
function toV(cx,cy){var r=cv.getBoundingClientRect();return{x:(cx-r.left)/s-X0,y:(cy-r.top)/s};}
var tDown=false;
function down(px,py){
if(modal)return;
if(phase==='sq'&&SQ){if(onSqDown(px,py)){tDown=true;return;}return;}
if(phase==='bet'){for(var i=0;i<AREAS.length;i++){var A=AREAS[i];if(px>=A.x&&px<=A.x+A.w&&py>=A.y&&py<=A.y+A.h){placeBet(A.k);return;}}return;}
tapFF();}
function onTS(e){if(e.cancelable)e.preventDefault();var t=e.changedTouches[0],p=toV(t.clientX,t.clientY);down(p.x,p.y);}
function onTM(e){if(e.cancelable)e.preventDefault();if(!tDown)return;var t=e.changedTouches[0],p=toV(t.clientX,t.clientY);onSqMove(p.x,p.y);}
function onTE(e){if(tDown){tDown=false;onSqUp();}}
var mDown=false;
function onMD(e){var p=toV(e.clientX,e.clientY);mDown=true;down(p.x,p.y);}
function onMM(e){if(!mDown||!tDown)return;var p=toV(e.clientX,e.clientY);onSqMove(p.x,p.y);}
function onMU(){mDown=false;if(tDown){tDown=false;onSqUp();}}
cv.addEventListener('touchstart',onTS,false);cv.addEventListener('touchmove',onTM,false);cv.addEventListener('touchend',onTE,false);cv.addEventListener('touchcancel',onTE,false);
cv.addEventListener('mousedown',onMD,false);window.addEventListener('mousemove',onMM,false);window.addEventListener('mouseup',onMU,false);
// ---------- 図鑑・遊び方 ----------
function closeModal(){if(modal){if(modal.parentNode)wrap.removeChild(modal);modal=null;}}
function openModal(html){closeModal();modal=document.createElement('div');modal.className='osb-md';modal.innerHTML='<div class="osb-sh"><button class="osb-x">とじる</button>'+html+'</div>';wrap.appendChild(modal);
modal.querySelector('.osb-x').onclick=function(){snd('flip');closeModal();};modal.onclick=function(e){if(e.target===modal)closeModal();};return modal;}
var RECN=[['n9win','満月(ナチュラル9)で 勝った'],['fullmoon','満月の 夜を 見た'],['nat','ナチュラルが 出た'],['tie','ひきわけが 出た'],['b6','影が 6で 勝った'],['ppair','光ペアが 出た'],['bpair','影ペアが 出た'],['spair','同じ月の ペアが 出た'],['kusha','カードを くしゃっと した'],['blow','モチが ふーっと した'],['ei','えいっ! で ひらいた'],['gyakuten','3まいめで 逆転した'],['ren3','3連勝 以上 した']];
function openBook(){
var h='<h2>📖 月の満ち欠け図鑑</h2><p>出たカードが うまっていきます('+cnt()+' / 52)。</p>',si,r;
for(si=0;si<4;si++){h+='<h3>'+SUIT[si]+'</h3><div class="osb-cards">';for(r=1;r<=13;r++)h+='<canvas width="60" height="87" data-c="'+si+'_'+r+'"></canvas>';h+='</div>';}
h+='<h3>記念</h3><div class="osb-g">';for(var i=0;i<RECN.length;i++){var n=st.rec[RECN[i][0]]|0;h+='<div'+(n?'':' class="no"')+'>'+(n?RECN[i][1]+'<br><b>'+n+'回</b>':'？？？')+'</div>';}
h+='</div><h3>これまで</h3><table class="osb-tb"><tr><td>遊んだ回数</td><td>'+fmt(st.rounds)+'回</td></tr><tr><td>1回で いちばん もどった</td><td>'+fmt(st.best)+'枚</td></tr><tr><td>いちばん長い 連勝</td><td>'+fmt(st.maxR)+'回</td></tr></table>';
h+='<p style="margin-top:12px"><button class="osb-x" id="osbHelp" style="float:none">？ 遊び方を 見る</button></p>';
h+='<p class="osb-note">図鑑や 記念を うめても メダルや 品物は もらえません。この端末の中だけの 記念の 記録です。</p>';
var md=openModal(h),cs=md.getElementsByTagName('canvas');
for(var j=0;j<cs.length;j++){var dc=cs[j].getAttribute('data-c').split('_'),c={s:+dc[0],r:+dc[1]},x=cs[j].getContext('2d'),seen=st.seen[dc[0]+'_'+dc[1]]|0;
if(seen)faceArt(x,60,87,c);else{backArt(x,60,87);x.fillStyle='rgba(8,4,24,.55)';x.fillRect(0,0,60,87);}}
md.querySelector('#osbHelp').onclick=function(){openHelp();};
}
function cnt(){var n=0,k;for(k in st.seen)if(k.indexOf('y_')!==0&&st.seen[k])n++;return n;}
function openHelp(){
openModal('<h2>月影バカラ「しぼりの間」</h2>'+
'<p>光(プレイヤー)と 影(バンカー)の どちらが <b>9に近いか</b> を あてる 遊びです。</p>'+
'<h3>遊び方</h3><p>① チップを えらんで、賭ける場所を タップ(1回 '+MAXBET+'枚まで)。<br>② 「配る」で 4まい 配られます。<br>③ 自分の側の カードは <b>指で なぞって しぼる</b>(少しずつ めくる)。たて・よこ・「えいっ!」で 全部ひらく、が えらべます。</p>'+
'<p>カードの 点: 1〜9 は そのまま、10 と 絵札は 0。合計の 1のくらい が 点です(7+8=15 → 5)。<br>2まいで 8か9 は「ナチュラル」で おしまい。それ以外は 決まりに したがって 3まいめを 引きます(自動)。</p>'+
'<h3>もどる枚数(賭けた分も ふくむ)</h3><table class="osb-tb"><tr><td>光 が 勝つ</td><td>×2</td></tr><tr><td>影 が 勝つ</td><td>×2(6で勝つと ×1.5)</td></tr><tr><td>ひきわけ</td><td>×10</td></tr><tr><td>ひきわけ の とき 光・影の 賭け</td><td>半分 もどる</td></tr><tr><td>光ペア・影ペア(さいしょの2まいが 同じ)</td><td>×12</td></tr><tr><td>同じ月の形の ペア</td><td>×16</td></tr></table>'+
'<p>0.5枚は「はんぱ」として ためておき、1枚に なったら もどします。もどる割合は 光・影 約94%・ひきわけ 約95%・ペア 約96% です。</p>'+
'<h3>しぼり の たのしみ</h3><p>カードの うらの 光の色は 青 → 緑 → 赤 → 金 → 虹 の 順に 期待大。<b>虹は 勝つときだけ</b>。<br>しぼりすぎると カードが くしゃっと…。ときどき 月うさぎの モチが のぞきに きます。<br>ナチュラル9で 勝つと 満月の夜! 続けて 勝つと 「○連勝!」。</p>'+
'<p class="osb-note">勝ち負けは 配った ときに くじで 決まっています。しぼり方で 結果は 変わりません。メダルは 本物のお金では 買えず、換金も できません。前の勝負の 流れの表は 出しません(毎回 べつべつ)。</p>');
}
// ---------- 毎コマ ----------
var lastMs=0,qT=0,qN=0,hbT=0;
function tick(dt){
if(dead)return;
var dt0=Math.min(0.1,dt||0.016),sp=SPD*(ffw&&phase!=='sq'?3:1);dt=Math.min(0.05,dt||0.016)*sp;
if(phase==='bet'||phase==='sq')ffw=false;
now+=dt;
for(var i=0;i<timers.length;i++)if(now>=timers[i].at){var f=timers[i].fn;timers.splice(i,1);i--;f();if(dead)return;}
tickTw();tickPT(dt);
FL.a=Math.max(0,FL.a-dt*1.6);shk=Math.max(0,shk-dt*2.4);
var q=SQ;if(q&&!q.done&&!q.auto&&!q.drag&&!q.blown&&PL&&PL.blow&&now-q.idle>2.2)blow();
if(q&&!q.done&&!q.dealer){if(!q.auto&&q.wear>1.25&&!q.warn){q.warn=1;say('やさしく やさしく…',2,1.6);}
else if(!q.auto&&!q.drag&&!q.jir&&now-q.idle>3.8&&(q.blown||!PL.blow)){q.jir=1;say(pick(['じらしますね〜','まだかな まだかな','ドキドキ…']),5,1.8);}
if(q.col>=3&&q.trav>0.5&&!q.leak){q.leak=1;say(q.col===4?'に、虹色の 光が…!':'あっ…光が もれてる!',1,1.5);}}
// しぼっている あいだの 心臓の音(赤より上の色のとき。めくるほど 速く)
if(q&&!q.done&&q.col>=2){hbT-=dt;if(hbT<=0){hbT=Math.max(0.38,0.75-q.trav*0.5);snd('heart');}}
var t0=performance.now();render();lastMs=performance.now()-t0;
if(!lowQ){qT+=dt0;qN++;if(qT>3){if(qT/qN>0.027&&DPR>1.2){lowQ=true;resize();}qT=0;qN=0;}}
}
function destroy(){
if(dead)return;
try{if(!settled&&ret&&O){settled=true;// 勝負の とちゅうで とじたら、決まっている 結果を はらう
st.carry+=ret.sum;var p=Math.floor(st.carry+1e-9);st.carry=Math.round((st.carry-p)*100)/100;if(p>0)ctx.pay(p,'しぼりの間');ret=null;}
save();}catch(e){}
dead=true;timers=[];TW=[];PT=[];TX=[];FX=[];CARDS=[];SQ=null;try{if(AU.o)AU.o.disconnect();}catch(e){}
cv.removeEventListener('touchstart',onTS,false);cv.removeEventListener('touchmove',onTM,false);cv.removeEventListener('touchend',onTE,false);cv.removeEventListener('touchcancel',onTE,false);
cv.removeEventListener('mousedown',onMD,false);window.removeEventListener('mousemove',onMM,false);window.removeEventListener('mouseup',onMU,false);
closeModal();if(wrap.parentNode)wrap.parentNode.removeChild(wrap);BG=null;FACE={};DEAL={};BACK=null;
}
resize();msg='賭ける場所を タップ';msg2='チップ '+CHIPS[st.chip]+'枚ずつ';
if(st.carry>0)msg2='はんぱ '+st.carry+'枚 あずかり中';
return{
tick:tick,resize:resize,destroy:destroy,
// 試し用: window.__G.force('p'|'b'|'tie'|'lose'|'ppair'|'bpair'|'spair'|'n9'|'b6'|'p3'|'b3'|'nat'|'rainbow'|'crumple'|'blow')。つぎの1回だけ。本当の山は さわらない
force:function(k){force=k||'';},deal:function(){startRound();},bet:function(k,n){for(var i=0;i<(n||1);i++)placeBet(k);},chip:function(i){st.chip=i|0;updBtns();},
speed:function(k){SPD=k||1;},help:openHelp,book:openBook,ei:function(){bt3();},omakase:function(){bt4();},mode:function(m){setMode(m);},tap:function(){tapFF();},auto:function(){bt5();},
peel:function(v,tilt){if(SQ&&!SQ.done){SQ.trav=v;SQ.tilt=tilt||0;if(v>=0.75)openSq();}},drag:function(x0,y0,x1,y1){down(x0,y0);onSqMove(x1,y1);},
geo:function(){return{sq:sqGeo(),areas:AREAS.map(function(a){return{k:a.k,x:a.x,y:a.y,w:a.w,h:a.h};}),s:s,x0:X0};},
state:function(){return{phase:phase,sq:SQ?{mode:SQ.mode,trav:Math.round(SQ.trav*100)/100,auto:SQ.auto,dealer:SQ.dealer,done:SQ.done,col:SQ.col,wear:Math.round(SQ.wear*100)/100,blown:SQ.blown}:null,
o:O?{w:O.w,pt:O.pt,bt:O.bt,P:O.P.map(function(c){return c.r;}),B:O.B.map(function(c){return c.r;}),nat:O.nat}:null,ret:ret?ret.sum:0,won:won,carry:st.carry,bets:bets,cur:cur,msg:msg,msg2:msg2,
cards:CARDS.length,pt:PT.length,tx:TX.length,rb:RB.m,ms:Math.round(lastMs*100)/100,lowQ:lowQ,dpr:DPR,shoe:shoe.length,full:MOON.full,rounds:st.rounds,now:now};}
};
}
shibori.title='月影バカラ しぼりの間';
shibori.M={sim:sim,decide:decide,settle:settle,plan:plan,deal:deal,mkShoe:mkShoe};
GAMES.shibori=shibori;
})();
