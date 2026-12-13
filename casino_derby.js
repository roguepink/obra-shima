/* オブラ・エテルナ メダルの大広間 ── 海の生きものレース「潮騒ダービー」(2026-12-06)
   元の遊び: ゲームセンターの 大画面の レースのメダルゲーム + みんなで 1つを 応援する 空気。(作品の見た目・名前は まねしない)
   走るのは 6匹(カメ吉・タコすけ・キララ・タツノン・ペン太・カニ蔵)。浅瀬の 100m コースを 走る。
   賭け方: 1着を当てる / 1着と2着を 順番どおり / 1着と2着を どちらでも。1枚〜30枚。1レースで 5枚の券まで。
   くじ: スタートの前に 順位を ぜんぶ くじで決める(倍率に 合った確率。Plackett-Luce)。走りの演出は 結果に 合わせて 見せるだけ。
   倍率 = 0.95 ÷ 確率(0.1 きざみ)。はしたは くじで 1枚に(平均が ずれないように)。もどる割合は どの券でも 約95%(下の sim)。
   決まり: docs/medal_dai.md・docs/medal_kimari.md(メダルは お金と関係ない・先を読ませる表示は しない・前のレースの 勝ち負けの 流れは 出さない)
   2026-12-06 みがき直し: 光を弱めて 色を 出した・たての画面の カメラ・メダル不足の 券・実況(先頭交代/のこり○m/しんがり)・島の ハプニング3種・
   ゴール前の カットイン・ぶっちぎり・観客の フラッシュ・アイコンの ふちどりと ほっぺ。くじと 倍率は そのまま */
(function(){
'use strict';
var GAMES=window.OBRA_casino_games=window.OBRA_casino_games||{};
var TAU=Math.PI*2,PI=Math.PI;
// ================= くじ(数字だけ。見た目とは 別) =================
var RTPT=0.95,L=100,NR=6,MAXTK=5,P_BIG=0.12;
var RUN=[
{k:'kame',n:'カメ吉',c:'#3fae4f',h:0x3fae4f,tag:'のんびり屋。とちゅうで 昼寝を することも',gag:'nap'},
{k:'tako',n:'タコすけ',c:'#ec5466',h:0xec5466,tag:'あわてんぼう。墨を はくと 自分も 見えない',gag:'ink'},
{k:'iruka',n:'キララ',c:'#3a8ef0',h:0x3a8ef0,tag:'ジャンプが 大好き。とびすぎ 注意',gag:'jump'},
{k:'tatsu',n:'タツノン',c:'#f2b01e',h:0xf2b01e,tag:'まじめ。うれしいと くるくる 回る',gag:'spin'},
{k:'pen',n:'ペン太',c:'#5a5f86',h:0x2e3248,tag:'氷の上なら おなかで 一気に すべる',gag:'slide'},
{k:'kani',n:'カニ蔵',c:'#f07a2a',h:0xf07a2a,tag:'横にしか 走れない。よく 道に 迷う',gag:'lost'}];
var TIER=[30,22,17,13,10,8];
function od(x){return Math.max(1.1,Math.round(x*10)/10);}
// 1レースの 出走表(調子は 毎回 くじ。倍率は 確率から 決まる)
function card(R,big){
var o=[0,1,2,3,4,5],i,j,t,w=[],s=0,p=[],c={p:p,win:[],ex:[],qu:[],P:[],pop:[],big:!!big};
for(i=5;i>0;i--){j=Math.floor(R()*(i+1));t=o[i];o[i]=o[j];o[j]=t;}
for(i=0;i<NR;i++)w[o[i]]=TIER[i]*(0.8+R()*0.4);
for(i=0;i<NR;i++)s+=w[i];
for(i=0;i<NR;i++)p[i]=w[i]/s;
for(i=0;i<NR;i++){c.win[i]=od(RTPT/p[i]);c.P[i]=[];c.ex[i]=[];c.qu[i]=[];for(j=0;j<NR;j++)c.P[i][j]=i===j?0:p[i]*p[j]/(1-p[i]);}
for(i=0;i<NR;i++)for(j=0;j<NR;j++)if(i!==j){c.ex[i][j]=od(RTPT/c.P[i][j]);c.qu[i][j]=od(RTPT/(c.P[i][j]+c.P[j][i]));}
var ix=[0,1,2,3,4,5].sort(function(a,b){return p[b]-p[a];});for(i=0;i<NR;i++)c.pop[ix[i]]=i+1;
return c;
}
function plDraw(R,p,ord,used){var n,i,s,x;while(ord.length<NR){s=0;for(i=0;i<NR;i++)if(!used[i])s+=p[i];x=R()*s;n=-1;for(i=0;i<NR;i++)if(!used[i]){n=i;x-=p[i];if(x<0)break;}ord.push(n);used[n]=1;}return ord;}
function drawOrder(R,p){return plDraw(R,p,[],{});}
// force: 'win3'(3番が1着)・'long'(いちばん人気のない子が1着)・'fav'(1番人気が1着)。試し用。くじの数は かえない
function decide(R,c,force){
var k=-1,m=force?/^win(\d)$/.exec(force):null,i;
if(m)k=+m[1];else if(force==='long'||force==='fav'){k=0;for(i=1;i<NR;i++)if(force==='long'?c.p[i]<c.p[k]:c.p[i]>c.p[k])k=i;}
if(k>=0&&k<NR){var u={};u[k]=1;return plDraw(R,c.p,[k],u);}
return drawOrder(R,c.p);
}
function tkOdds(c,tk){return tk.t==='win'?c.win[tk.a]:tk.t==='ex'?c.ex[tk.a][tk.b]:c.qu[tk.a][tk.b];}
function tkHit(tk,o){return tk.t==='win'?o[0]===tk.a:tk.t==='ex'?(o[0]===tk.a&&o[1]===tk.b):((o[0]===tk.a&&o[1]===tk.b)||(o[0]===tk.b&&o[1]===tk.a));}
function payOf(R,c,tk,o){if(!tkHit(tk,o))return 0;var v=tk.n*tkOdds(c,tk),f=Math.floor(v+1e-9);return f+(R()<v-f?1:0);}
// 数字だけで n レース。券の種類・えらぶ子・枚数は でたらめ。exact は 出走表ごとの 計算の 平均(くじの ぶれなし)
function sim(n){
var R=Math.random,i,c,o,t,a,b,amt,v,tk,T=['win','ex','qu'],B={win:[0,0,0,0],ex:[0,0,0,0],qu:[0,0,0,0]},inn=0,out=0,big=0;
var E={win:0,ex:0,qu:0},ne=0,lo=9,hi=0,j;
for(i=0;i<n;i++){
c=card(R,R()<P_BIG);if(c.big)big++;o=drawOrder(R,c.p);
t=T[i%3];a=Math.floor(R()*6);b=(a+1+Math.floor(R()*5))%6;amt=[1,3,5,10,30][Math.floor(R()*5)];
tk={t:t,a:a,b:b,n:amt};v=payOf(R,c,tk,o);inn+=amt;out+=v;B[t][0]+=amt;B[t][1]+=v;B[t][2]++;if(v)B[t][3]++;
if(i<30000){ne++;var sw=0,se=0,sq=0,x;
for(a=0;a<NR;a++){x=c.p[a]*c.win[a];sw+=x/6;if(x<lo)lo=x;if(x>hi)hi=x;
for(b=0;b<NR;b++)if(a!==b){x=c.P[a][b]*c.ex[a][b];se+=x/30;if(x<lo)lo=x;if(x>hi)hi=x;if(a<b){x=(c.P[a][b]+c.P[b][a])*c.qu[a][b];sq+=x/15;if(x<lo)lo=x;if(x>hi)hi=x;}}}
E.win+=sw;E.ex+=se;E.qu+=sq;}
}
function r4(x){return Math.round(x*10000)/10000;}
var res={races:n,rtp:r4(out/inn),bigShare:r4(big/n),exact:{win:r4(E.win/ne),ex:r4(E.ex/ne),qu:r4(E.qu/ne)},selMin:r4(lo),selMax:r4(hi)};
for(j=0;j<3;j++){t=T[j];res[t]={rtp:r4(B[t][1]/B[t][0]),hit:r4(B[t][3]/Math.max(1,B[t][2]))};}
return res;
}
// ================= 見せ方(くじの あとで 決める。もどる割合には 関係ない) =================
// 走りの形: 各自 0〜1 の「進みぐあい」を 時間 u=0,0.1,…,1 の 11点で決め、ゴールの時刻 T に ぴったり 着く。順位は くじのまま。
// おもしろ(gag): 昼寝・墨・とびすぎ・くるくる・氷すべり・迷子。どの順位でも 起きる(昼寝しても 勝つことも)。
var GAGN={nap:'昼寝',ink:'墨',jump:'とびすぎ',spin:'くるくる',slide:'氷すべり',lost:'迷子'};
var GLEN={nap:2,ink:1.3,jump:1.1,spin:1,slide:1,lost:1.5};
function plan(R,c,ord,force){
var p={T:[],F:[],M:[],gags:[],photo:false,come:false,ord:ord},i,k,w,A=[],s0,e,t,acc,g;
p.photo=force==='photo'||(force!=='nophoto'&&R()<0.27);
var T1=30+R()*4;p.T[ord[0]]=T1;p.T[ord[1]]=T1+(p.photo?0.03+R()*0.04:0.3+R()*0.9);
for(k=2;k<NR;k++)p.T[ord[k]]=p.T[ord[k-1]]+0.2+R()*1.1;
p.come=force==='come'||(!p.photo&&R()<0.3);
for(i=0;i<NR;i++)A[i]=0.62+R()*0.13;
if(p.come)A[ord[0]]=0.5+R()*0.04;
if(p.photo)A[ord[1]]=A[ord[0]];
// おもしろ
var want={};for(i=0;i<NR;i++)if(R()<0.38)want[i]=1;
var FG={nap:0,ink:1,jump:2,spin:3,slide:4,lost:5};
if(force&&FG[force]!==undefined)want[FG[force]]=2;
if(force==='gags')for(i=0;i<NR;i++)want[i]=2;
var cnt=0,opt=[];for(i=0;i<NR;i++){if(want[i])cnt++;if(want[i]===1)opt.push(i);}
while(cnt>3&&opt.length){k=opt.splice(Math.floor(R()*opt.length),1)[0];delete want[k];cnt--;}
for(i=0;i<NR;i++)if(want[i]){
var gk=RUN[i].gag,sg=1+Math.floor(R()*4);
if(gk==='nap')sg=1+Math.floor(R()*3);
if(gk==='slide'&&(ord[0]===i||ord[1]===i)&&!p.photo&&R()<0.5)sg=7;// 終盤の 大逆転すべり
p.gags.push({r:i,k:gk,s:sg,u0:sg/10,u1:(sg+GLEN[gk])/10,on:false,done:false,dir:R()<0.5?-1:1});
}
for(i=0;i<NR;i++){
w=[];for(k=0;k<10;k++)w[k]=0.8+R()*0.5;
var rk=RUN[i].k;
if(rk==='kame'){w[0]*=0.7;w[1]*=0.8;}else if(rk==='iruka'){w[0]*=1.35;w[1]*=1.2;}else if(rk==='tatsu'){for(k=0;k<10;k++)w[k]=1+(w[k]-1.05)*0.3;}else if(rk==='tako'){w[3]*=1.3;}
for(k=0;k<p.gags.length;k++){g=p.gags[k];if(g.r!==i)continue;
if(g.k==='nap'){w[g.s]=0.02;w[g.s+1]=0.03;}
else if(g.k==='ink'){w[g.s]*=0.55;}
else if(g.k==='jump'){w[g.s]*=0.6;}
else if(g.k==='spin'){w[g.s]*=0.35;if(g.s<9)w[g.s+1]*=1.5;}
else if(g.k==='slide'){w[g.s]*=3.2;}
else if(g.k==='lost'){w[g.s]*=0.5;}}
p.F[i]=w;
}
if(p.photo)for(k=7;k<10;k++)p.F[ord[1]][k]=p.F[ord[0]][k];
for(i=0;i<NR;i++){w=p.F[i];e=0;t=0;for(k=0;k<7;k++)e+=w[k];for(k=7;k<10;k++)t+=w[k];
var F=[0];acc=0;for(k=0;k<7;k++){acc+=w[k]/e*A[i];F.push(acc);}for(k=7;k<10;k++){acc+=w[k]/t*(1-A[i]);F.push(acc);}F[10]=1;
p.F[i]=F;p.M[i]=mono(F);}
// 島の ハプニング(カモメ乱入・大波・沖の クジラ)。見せるだけで 走りは かわらない
p.hap=null;if(force==='kamome'||force==='nami'||force==='kujira')p.hap={k:force,t:6+R()*5};else if(force!=='nohap'&&R()<0.42)p.hap={k:['kamome','nami','kujira'][Math.floor(R()*3)],t:5+R()*9};
p.Tend=p.T[ord[NR-1]];
return p;
}
function mono(F){var n=F.length,d=[],m=[],i,a,b,s,q;for(i=0;i<n-1;i++)d[i]=(F[i+1]-F[i])/0.1;m[0]=d[0];m[n-1]=d[n-2];
for(i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:(d[i-1]+d[i])/2;
for(i=0;i<n-1;i++){if(d[i]===0){m[i]=0;m[i+1]=0;continue;}a=m[i]/d[i];b=m[i+1]/d[i];s=a*a+b*b;if(s>9){q=3/Math.sqrt(s);m[i]=q*a*d[i];m[i+1]=q*b*d[i];}}return m;}
function feval(F,m,u){if(u<=0)return 0;if(u>=1)return 1;var k=Math.min(9,Math.floor(u*10)),h=0.1,t=(u-k*h)/h,t2=t*t,t3=t2*t;
return (2*t3-3*t2+1)*F[k]+(t3-2*t2+t)*h*m[k]+(-2*t3+3*t2)*F[k+1]+(t3-t2)*h*m[k+1];}
// ================= 絵の道具 =================
var SANS='"Hiragino Sans","Noto Sans JP",system-ui,sans-serif',MIN='"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif';
function mk(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function circ(g,x,y,r){g.beginPath();g.arc(x,y,r,0,TAU);}
function ell(g,x,y,rx,ry,a){g.save();g.translate(x,y);g.rotate(a||0);g.scale(rx,ry);g.beginPath();g.arc(0,0,1,0,TAU);g.restore();}
function fmt(n){return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g,',');}
// 顔の アイコン(64x64)。絵文字は 機種で ちがうので 自分で 描く
function eye2(g,x,y,r){g.fillStyle='#fff';circ(g,x,y,r);g.fill();g.fillStyle='#111';circ(g,x+r*0.25,y,r*0.55);g.fill();g.fillStyle='#fff';circ(g,x+r*0.4,y-r*0.3,r*0.2);g.fill();}
function icon(k){
var c=mk(64,64),g=c.getContext('2d');g.lineCap='round';
if(k==='kame'){g.fillStyle='#7cc46a';circ(g,48,30,10);g.fill();g.fillStyle='#2f7a3a';ell(g,28,36,22,16);g.fill();g.fillStyle='#55a84a';ell(g,28,33,12,8);g.fill();g.strokeStyle='#e8d27a';g.lineWidth=3;ell(g,28,36,22,16);g.stroke();eye2(g,50,27,4);g.fillStyle='#7cc46a';ell(g,14,50,6,3,0.4);g.fill();ell(g,40,52,6,3,-0.4);g.fill();}
else if(k==='tako'){g.strokeStyle='#ec5466';g.lineWidth=6;for(var i=0;i<5;i++){g.beginPath();g.moveTo(16+i*8,38);g.quadraticCurveTo(10+i*10,52,16+i*8+(i%2?6:-6),58);g.stroke();}g.fillStyle='#ec5466';ell(g,32,26,18,18);g.fill();eye2(g,25,26,5);eye2(g,39,26,5);g.fillStyle='#b8303e';ell(g,32,37,4,3);g.fill();}
else if(k==='iruka'){g.fillStyle='#3a8ef0';g.beginPath();g.moveTo(6,40);g.quadraticCurveTo(20,14,46,22);g.quadraticCurveTo(60,26,58,34);g.quadraticCurveTo(40,40,20,44);g.closePath();g.fill();g.fillStyle='#dfeefc';ell(g,38,34,14,5,-0.1);g.fill();g.fillStyle='#3a8ef0';g.beginPath();g.moveTo(30,22);g.lineTo(26,10);g.lineTo(38,22);g.fill();g.beginPath();g.moveTo(8,40);g.lineTo(2,30);g.lineTo(6,48);g.lineTo(14,44);g.fill();eye2(g,46,27,3.5);}
else if(k==='tatsu'){g.strokeStyle='#d8901a';g.lineWidth=7;g.beginPath();g.arc(26,48,7,PI*0.1,PI*1.6);g.stroke();g.fillStyle='#f2b01e';ell(g,30,36,9,12,0.2);g.fill();ell(g,32,16,9,8);g.fill();g.fillRect(36,14,14,5);g.fillStyle='#ffe08a';ell(g,32,38,5,8,0.2);g.fill();g.fillStyle='#d8901a';g.beginPath();g.moveTo(26,10);g.lineTo(28,2);g.lineTo(32,9);g.lineTo(34,1);g.lineTo(37,10);g.fill();eye2(g,35,15,3.5);}
else if(k==='pen'){g.fillStyle='#2e3248';ell(g,32,36,17,24);g.fill();g.fillStyle='#fff';ell(g,34,40,11,17);g.fill();ell(g,32,22,12,9);g.fill();eye2(g,27,21,3.5);eye2(g,38,21,3.5);g.fillStyle='#ffa31a';g.beginPath();g.moveTo(29,26);g.lineTo(37,26);g.lineTo(33,32);g.fill();ell(g,24,60,6,3);g.fill();ell(g,40,60,6,3);g.fill();}
else{g.strokeStyle='#c4561a';g.lineWidth=3;for(var j=0;j<3;j++){g.beginPath();g.moveTo(18,40+j*4);g.lineTo(6,46+j*5);g.stroke();g.beginPath();g.moveTo(46,40+j*4);g.lineTo(58,46+j*5);g.stroke();}g.fillStyle='#f07a2a';ell(g,32,40,20,12);g.fill();ell(g,9,24,7,6);g.fill();ell(g,55,24,7,6);g.fill();g.strokeStyle='#f07a2a';g.lineWidth=3;g.beginPath();g.moveTo(25,30);g.lineTo(24,18);g.moveTo(39,30);g.lineTo(40,18);g.stroke();eye2(g,24,16,5);eye2(g,40,16,5);g.strokeStyle='#8a2a0a';g.lineWidth=2;g.beginPath();g.arc(32,40,6,0.2,PI-0.2);g.stroke();}
deco(g,k);return outline(c);
}
function blush(g,x,y,r){g.fillStyle='rgba(255,120,150,.55)';ell(g,x,y,r,r*0.6);g.fill();}
function deco(g,k){g.lineCap='round';
if(k==='kame'){g.strokeStyle='rgba(20,70,30,.8)';g.lineWidth=1.6;g.beginPath();g.moveTo(28,25);g.lineTo(34,30);g.lineTo(34,38);g.lineTo(28,43);g.lineTo(22,38);g.lineTo(22,30);g.closePath();g.stroke();
g.beginPath();g.moveTo(34,30);g.lineTo(44,27);g.moveTo(34,38);g.lineTo(44,42);g.moveTo(22,30);g.lineTo(12,27);g.moveTo(22,38);g.lineTo(12,42);g.moveTo(28,25);g.lineTo(28,21);g.moveTo(28,43);g.lineTo(28,51);g.stroke();
g.fillStyle='rgba(255,255,255,.35)';ell(g,22,27,6,3,-0.4);g.fill();blush(g,53,33,2.6);g.strokeStyle='#2a5a2a';g.lineWidth=1.4;g.beginPath();g.arc(53,30,3,0.3,PI*0.8);g.stroke();}
else if(k==='tako'){g.fillStyle='rgba(255,210,220,.7)';circ(g,22,16,2.6);g.fill();circ(g,42,14,2);g.fill();circ(g,33,11,1.6);g.fill();blush(g,20,33,3.2);blush(g,44,33,3.2);g.fillStyle='rgba(255,255,255,.4)';ell(g,25,15,5,3,-0.5);g.fill();}
else if(k==='iruka'){g.strokeStyle='#1a4a9a';g.lineWidth=1.6;g.beginPath();g.arc(50,30,4,0.2,PI*0.7);g.stroke();blush(g,44,32,2.4);g.fillStyle='rgba(255,255,255,.45)';ell(g,30,24,8,2.4,-0.25);g.fill();}
else if(k==='tatsu'){g.strokeStyle='rgba(180,110,10,.8)';g.lineWidth=1.3;for(var i=0;i<4;i++){g.beginPath();g.moveTo(25,30+i*4);g.lineTo(36,28+i*4);g.stroke();}blush(g,30,19,2.4);g.fillStyle='rgba(255,255,255,.45)';ell(g,29,13,3.5,2,-0.4);g.fill();}
else if(k==='pen'){blush(g,22,26,3);blush(g,43,26,3);g.fillStyle='rgba(255,255,255,.25)';ell(g,24,30,3,8,0.3);g.fill();}
else if(k==='kani'){blush(g,18,34,3.4);blush(g,46,34,3.4);g.fillStyle='rgba(255,230,200,.45)';ell(g,26,34,7,3,-0.2);g.fill();g.fillStyle='rgba(150,50,10,.4)';circ(g,40,44,1.6);g.fill();circ(g,22,46,1.4);g.fill();}}
// ふちどり: 形を 少し ちぢめて、こい あい色の ふちを つける
function outline(c){var o=mk(64,64),x=o.getContext('2d'),t=mk(64,64),y=t.getContext('2d');y.drawImage(c,4,4,56,56);y.globalCompositeOperation='source-in';y.fillStyle='#0c2a48';y.fillRect(0,0,64,64);
var D=[[-2,0],[2,0],[0,-2],[0,2],[-1.5,-1.5],[1.5,-1.5],[-1.5,1.5],[1.5,1.5]],i;for(i=0;i<D.length;i++)x.drawImage(t,D[i][0],D[i][1]);x.drawImage(c,4,4,56,56);return o;}
// ================= 台 =================
function derby(ctx){
var THREE=ctx.THREE,root=ctx.root,dead=false,now=0,SPD=1,R=Math.random;
var SV=ctx.load('derby')||{};
var st={races:SV.races|0,tks:SV.tks|0,hits:SV.hits|0,best:SV.best|0,bestOdds:+SV.bestOdds||0,fav:SV.fav===undefined?-1:SV.fav|0,favWins:SV.favWins||[0,0,0,0,0,0],seen:SV.seen||{},last:SV.last||null,amt:SV.amt||5};
function save(){try{ctx.save('derby',st);}catch(e){}}
function sfx(n){try{ctx.sfx(n);}catch(e){}}
function vib(ms){try{ctx.vibrate(ms);}catch(e){}}
function see(k){st.seen[k]=(st.seen[k]|0)+1;}
// ---------- 音(台が 自分で 作る。ctx.ac が ないときは ctx.sfx に もどる。音量は ひかえめ) ----------
var AU={c:null,o:null,nb:null,last:{},w:0,n:0};
var SFB={fan:'big',gate:'stop',splash:'drop',cheer:'win',groan:'lose',whistle:'click',roll:'tease',shutter:'stop',heart:'',boing:'lose',blub:'drop',snore:'',whoosh:'spin',crab:'click',squeak:'coin',win:'big',coin:'coin',pop:'click',kira:'coin',chime:'win',horn:'jp',tik:'',bell:'reel',ooh:'tease',boom:'drop'};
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
var k=performance.now();if(AU.last[n]&&k-AU.last[n]<(n==='splash'||n==='tik'||n==='crab'?80:140))return;AU.last[n]=k;
if(k-AU.w>150){AU.w=k;AU.n=0;}if(++AU.n>6)return;
var c=auc();if(!c){if(SFB[n])sfx(SFB[n]);return;}
v=v||1;var i,F,T;
try{
if(n==='fan'){F=[392,523,659,784,659,784,1047];T=[0,0.14,0.28,0.42,0.62,0.76,0.92];for(i=0;i<F.length;i++){os(c,F[i],i===6?0.9:0.2,0.04,'square',0,T[i]);os(c,F[i]/2,i===6?0.9:0.2,0.025,'triangle',0,T[i]);}}
else if(n==='horn'){F=[523,659,784,1047,1319];for(i=0;i<5;i++)os(c,F[i],1.4-i*0.15,0.03,'sawtooth',0,i*0.1,5,3);nz(c,1.2,0.04,'highpass',3500,0,0.6,0.4);}
else if(n==='gate'){nz(c,0.12,0.08,'lowpass',1800,400,0.8);os(c,220,0.25,0.06,'square',90);os(c,660,0.3,0.03,'triangle',0,0.02);}
else if(n==='splash'){nz(c,0.22,0.05*v,'bandpass',2200,700,0.9);}
else if(n==='cheer'){nz(c,1.8,0.05*v,'bandpass',1300,1700,0.6,0,0,0.35);nz(c,1.4,0.025*v,'bandpass',2600,0,1.2,0.2,0,0.3);os(c,880,0.3,0.012,'triangle',1200,0.3);}
else if(n==='groan'){nz(c,1.4,0.045,'bandpass',700,350,0.7,0,0,0.3);os(c,330,1.2,0.02,'sawtooth',180,0,4,6);os(c,262,1.2,0.015,'triangle',150,0.05,4,5);}
else if(n==='ooh'){nz(c,1.2,0.04,'bandpass',600,1400,0.8,0,0,0.4);os(c,260,1.0,0.015,'triangle',420,0,5,4);}
else if(n==='whistle'){os(c,2100,0.35,0.035,'sine',0,0,40,120);}
else if(n==='roll')nz(c,v>1?v:1.6,0.05,'bandpass',900,1400,0.9,0,28,0.5);
else if(n==='shutter'){nz(c,0.05,0.09,'highpass',3000,0,0.7);nz(c,0.07,0.07,'bandpass',1500,0,1,0.08);os(c,1800,0.05,0.03,'square',0,0.08);}
else if(n==='heart'){os(c,62,0.13,0.08,'sine',38);os(c,56,0.13,0.06,'sine',36,0.19);}
else if(n==='boing')os(c,140,0.42,0.06*v,'sine',520,0,13,60);
else if(n==='blub'){for(i=0;i<4;i++)os(c,180+i*60,0.12,0.05,'sine',520+i*90,i*0.09);}
else if(n==='snore'){nz(c,0.9,0.05,'lowpass',380,180,1.2,0,0,0.5);os(c,90,0.9,0.03,'sawtooth',70,0,24,10);os(c,1200,0.25,0.015,'sine',900,1.0);}
else if(n==='whoosh')nz(c,0.5,0.06,'bandpass',400,3600,1.1);
else if(n==='crab'){for(i=0;i<4;i++){nz(c,0.03,0.05,'highpass',3000,0,1,i*0.07);}}
else if(n==='squeak'){os(c,1600,0.12,0.03,'sine',2600);os(c,2000,0.18,0.03,'sine',3200,0.12,30,200);}
else if(n==='win'){F=[523,659,784,1047,784,1047,1319,1568];T=[0,0.1,0.2,0.32,0.48,0.56,0.68,0.84];for(i=0;i<F.length;i++){os(c,F[i],i===7?1.0:0.16,0.04,'square',0,T[i]);os(c,F[i]*0.75,i===7?1.0:0.16,0.022,'triangle',0,T[i]);}}
else if(n==='coin'){os(c,1320,0.08,0.035,'square');os(c,1760,0.25,0.03,'square',0,0.07);}
else if(n==='pop')os(c,380,0.12,0.05*v,'sine',980);
else if(n==='kira'){os(c,1900,0.35,0.03,'sine');os(c,2850,0.45,0.025,'sine',0,0.08);os(c,3800,0.5,0.018,'sine',0,0.16);}
else if(n==='chime'){F=[784,988,1175,1568];for(i=0;i<4;i++)os(c,F[i],0.4,0.035,'triangle',0,i*0.08);}
else if(n==='tik'){os(c,v>1?150:110,0.09,0.035,'sine',55);nz(c,0.03,0.02,'highpass',5000,0,0.7);}
else if(n==='bell'){os(c,1046,0.6,0.03,'triangle');os(c,1568,0.5,0.02,'sine',0,0.01);}
else if(n==='boom'){nz(c,0.7,0.07*v,'lowpass',600,90,0.8);nz(c,0.4,0.02*v,'highpass',3000,0,0.7,0.15,40);}
}catch(e){}
}
// ---------- 画面の 部品(DOM) ----------
var wrap=document.createElement('div');wrap.className='odb';root.appendChild(wrap);
var css=document.createElement('style');
css.textContent='.odb{position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;background:#8fd0f0;font-family:'+SANS+';user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;color:#fff}'+
'.odb-gl{position:absolute;left:0;top:0;display:block;touch-action:manipulation}'+
'.odb-scr{position:absolute;left:6px;right:6px;top:6px;z-index:3;border-radius:12px;background:linear-gradient(#0e2c52,#071a33);border:2px solid #7fd8ff;box-shadow:0 0 14px rgba(80,200,255,.55),inset 0 0 18px rgba(80,180,255,.25);padding:5px 9px 6px;transition:border-color .3s,box-shadow .3s}'+
'.odb-scr.hot{border-color:#ff5a4a;box-shadow:0 0 18px rgba(255,90,70,.8)}.odb-scr.gold{border-color:#ffd24a;box-shadow:0 0 22px rgba(255,210,74,.9)}'+
'.odb-cap{font-size:16px;font-weight:800;line-height:1.35;min-height:22px;text-shadow:0 1px 0 #000}.odb-live{display:inline-block;background:#e8323a;color:#fff;border-radius:6px;font-size:14px;padding:0 6px;margin-right:6px;vertical-align:1px}'+
'.odb-rk{display:flex;align-items:center;justify-content:space-between;margin-top:4px;height:30px}.odb-rk div{position:relative;width:15.5%;height:30px;border-radius:8px;background:rgba(255,255,255,.1);display:flex;align-items:center;justify-content:center}'+
'.odb-rk img{width:28px;height:28px}.odb-rk i{position:absolute;left:2px;top:0;font-style:normal;font-size:14px;font-weight:900;color:#ffe27a;text-shadow:0 1px 2px #000}.odb-rk .me{outline:2px solid #ffd24a}'+
'.odb-pan{position:absolute;left:0;right:0;bottom:0;z-index:3;box-sizing:border-box;background:linear-gradient(rgba(14,52,92,.97),rgba(6,24,46,.98));border-top:2px solid #7fd8ff;padding:6px 8px;padding-bottom:max(8px,env(safe-area-inset-bottom))}'+
'.odb-pan.side{left:auto;top:0;width:360px;border-top:0;border-left:2px solid #7fd8ff;overflow:auto}'+
'.odb-tabs{display:flex;gap:4px;margin-bottom:4px}.odb-tabs button{flex:1}'+
'.odb button{-webkit-appearance:none;appearance:none;font-family:inherit;font-weight:800;font-size:14px;color:#fff;border:2px solid rgba(127,216,255,.7);background:linear-gradient(#1f5a92,#0e3360);border-radius:12px;padding:6px 6px;min-height:40px;box-shadow:0 3px 0 #031426}'+
'.odb button:active{transform:translateY(2px);box-shadow:0 1px 0 #031426}.odb button.on{background:linear-gradient(#ffcf4a,#e08a10);color:#3a1a00;border-color:#fff2b0}.odb button[disabled]{opacity:.4}'+
'.odb-row{display:flex;align-items:center;height:36px;margin:3px 0;border-radius:10px;background:rgba(255,255,255,.07);padding:0 6px;border:2px solid transparent}'+
'.odb-row img{width:32px;height:32px;margin-right:4px}.odb-row .no{width:22px;height:22px;border-radius:50%;font-size:14px;font-weight:900;display:flex;align-items:center;justify-content:center;margin-right:6px;color:#fff;text-shadow:0 1px 1px #000}'+
'.odb-row .nm{flex:1;font-size:16px;font-weight:800}.odb-row .nm small{font-size:14px;color:#ffd24a;margin-left:4px}.odb-row .po{font-size:14px;color:#bfe6ff;margin-right:8px}.odb-row .od{font-size:18px;font-weight:900;color:#ffe27a;min-width:62px;text-align:right}'+
'.odb-row .mk{min-width:34px;text-align:center;font-size:14px;font-weight:900;border-radius:8px;margin-left:4px}.odb-row.s1{border-color:#ffd24a;background:rgba(255,200,60,.25)}.odb-row.s1 .mk{background:#ffd24a;color:#3a1a00}'+
'.odb-sel{display:flex;align-items:center;gap:4px;margin-top:4px;font-size:15px;font-weight:800}.odb-sel .tx{flex:1;min-height:20px}.odb-sel b{color:#ffe27a;font-size:17px}'+
'.odb-amt{display:flex;align-items:center;gap:4px;margin-top:4px}.odb-amt button{min-width:40px;padding:4px}.odb-amt .v{min-width:56px;text-align:center;font-size:18px;font-weight:900;color:#ffe27a}.odb-amt .buy{flex:1;background:linear-gradient(#3ac06a,#16803a);border-color:#b8ffc8}'+
'.odb-tk{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px;min-height:28px}.odb-tk span{display:inline-flex;align-items:center;font-size:14px;background:rgba(255,255,255,.12);border-radius:8px;padding:2px 4px 2px 6px}.odb-tk span img{width:20px;height:20px}.odb-tk span b{margin-left:4px;color:#ff9a9a;font-size:16px;padding:0 4px}'+
'.odb-go{display:flex;gap:4px;margin-top:5px}.odb-go .st{flex:1.6;font-size:18px;background:linear-gradient(#ff6a3a,#c4200a);border-color:#ffd0b0}'+
'.odb-rb{position:absolute;left:0;right:0;bottom:0;z-index:3;display:none;gap:6px;padding:6px 8px;padding-bottom:max(8px,env(safe-area-inset-bottom));background:linear-gradient(rgba(6,24,46,0),rgba(6,24,46,.9))}.odb-rb .tks{flex:1;font-size:14px;font-weight:700;align-self:center;text-shadow:0 1px 2px #000;line-height:1.3}'+
'.odb-big{position:absolute;left:0;right:0;top:36%;z-index:4;text-align:center;pointer-events:none}.odb-big span{display:inline-block;font-weight:900;padding:2px 14px;font-family:'+SANS+';-webkit-text-stroke:1.5px rgba(0,0,0,.55);animation:odbPop .45s cubic-bezier(.2,1.6,.4,1) both}'+
'.odb-big .c0{color:#9fd8ff;text-shadow:0 0 14px #2a8aff,0 3px 0 #0a2a6a}.odb-big .c1{color:#9fffb0;text-shadow:0 0 14px #1ac04a,0 3px 0 #0a4a1a}.odb-big .c2{color:#ff8a8a;text-shadow:0 0 16px #ff2a2a,0 3px 0 #6a0a0a}'+
'.odb-big .c3{color:#ffe27a;text-shadow:0 0 20px #ffb000,0 3px 0 #6a4000}.odb-big .c4{background:linear-gradient(90deg,#ff4a4a,#ffb84a,#fff24a,#4aff7a,#4ad8ff,#8a6aff,#ff6ad8);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-stroke:1.5px rgba(255,255,255,.8);filter:drop-shadow(0 0 10px #fff)}'+
'.odb-big .cw{color:#fff;text-shadow:0 0 12px #000,0 3px 0 #333}'+
'@keyframes odbPop{0%{transform:scale(2.6);opacity:0}60%{opacity:1}100%{transform:scale(1);opacity:1}}'+
'.odb-ci{position:absolute;left:0;right:0;top:57%;z-index:4;pointer-events:none;display:none;text-align:center;overflow:hidden}.odb-ci div{display:inline-flex;align-items:center;white-space:nowrap;padding:4px 30px;background:linear-gradient(90deg,rgba(255,80,40,0),rgba(255,80,40,.92) 18%,rgba(255,196,40,.96) 50%,rgba(255,80,40,.92) 82%,rgba(255,80,40,0));animation:odbCi .45s cubic-bezier(.2,1.5,.4,1) both}.odb-ci img{width:64px;height:64px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.5))}.odb-ci span{font-size:25px;font-weight:900;color:#fff;-webkit-text-stroke:1.5px rgba(80,20,0,.7);text-shadow:0 2px 0 #7a2a00;margin-left:6px;transform:skewX(-8deg)}'+
'@keyframes odbCi{0%{transform:translateX(-110%)}100%{transform:translateX(0)}}'+
'.odb-fl{position:absolute;left:0;top:0;right:0;bottom:0;z-index:4;pointer-events:none;opacity:0;background:#fff}'+
'.odb-photo{position:absolute;left:0;top:0;right:0;bottom:0;z-index:4;pointer-events:none;display:none;border:10px solid #f6f0e0;box-shadow:inset 0 0 0 3px #222,inset 0 0 60px rgba(0,0,0,.6)}.odb-photo .ln{position:absolute;top:0;bottom:0;width:3px;background:#ff2a2a;box-shadow:0 0 8px #ff2a2a}'+
'.odb-photo .lb{position:absolute;left:0;right:0;bottom:16%;text-align:center;font-size:22px;font-weight:900;color:#fff;text-shadow:0 2px 4px #000}'+
'.odb-md{position:absolute;left:0;top:0;right:0;bottom:0;z-index:6;background:rgba(2,10,24,.82);display:flex;align-items:center;justify-content:center}'+
'.odb-sh{width:94%;max-width:540px;max-height:92%;overflow:auto;-webkit-overflow-scrolling:touch;box-sizing:border-box;background:linear-gradient(#123a66,#08203e);border:2px solid #7fd8ff;border-radius:18px;padding:12px 16px 18px;font-size:15px;line-height:1.65}'+
'.odb-sh h2{margin:4px 0 6px;font-size:21px;color:#ffe27a;font-family:'+MIN+'}.odb-sh h3{margin:14px 0 6px;font-size:16px;color:#9fe0ff;border-bottom:1px solid rgba(127,216,255,.35)}.odb-sh p{margin:6px 0}.odb-sh b{color:#ffe27a}'+
'.odb-x{float:right;min-height:36px!important}.odb-note{font-size:14px;color:#a9c4dc;border-top:1px solid rgba(127,216,255,.3);margin-top:12px;padding-top:8px}'+
'.odb-r3{display:flex;align-items:center;margin:4px 0;padding:4px 8px;border-radius:10px;background:rgba(255,255,255,.07);font-size:16px;font-weight:800}.odb-r3 img{width:36px;height:36px;margin:0 6px}.odb-r3 .pl{font-size:20px;color:#ffe27a;min-width:44px}'+
'.odb-tr{display:flex;align-items:center;font-size:15px;margin:3px 0;padding:3px 6px;border-radius:8px;background:rgba(255,255,255,.05)}.odb-tr img{width:22px;height:22px}.odb-tr .r{margin-left:auto;font-weight:900}.odb-tr.ok{background:rgba(255,210,74,.2)}'+
'.odb-tot{text-align:center;font-size:24px;font-weight:900;margin:10px 0 4px}.odb-sh.win{border-color:#ffd24a;box-shadow:0 0 30px rgba(255,210,74,.7)}'+
'.odb-sh.rb{border:3px solid transparent;background:linear-gradient(#123a66,#08203e) padding-box,linear-gradient(90deg,#ff4a4a,#ffb84a,#fff24a,#4aff7a,#4ad8ff,#8a6aff,#ff6ad8) border-box;box-shadow:0 0 36px rgba(255,255,255,.6)}'+
'.odb-fv{display:grid;grid-template-columns:1fr 1fr;grid-gap:6px}.odb-fv button{display:flex;align-items:center;font-size:15px;min-height:46px}.odb-fv img{width:30px;height:30px;margin-right:4px}'+
'.odb-g{display:grid;grid-template-columns:1fr 1fr;grid-gap:6px}.odb-g div{background:rgba(255,255,255,.06);border-radius:10px;padding:6px 8px;font-size:14px}.odb-g .no{color:#6f89a6}'+
'@media (max-width:359px){.odb-row .nm{font-size:14px}.odb button{font-size:14px;padding:4px 3px}.odb-row .po{display:none}}';
wrap.appendChild(css);
var ICON=[],ICU=[],i0;for(i0=0;i0<NR;i0++){ICON[i0]=icon(RUN[i0].k);ICU[i0]=ICON[i0].toDataURL();}
function im(i,w){return '<img src="'+ICU[i]+'" alt=""'+(w?' style="width:'+w+'px;height:'+w+'px"':'')+'>';}
function el(tag,cls,par,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!==undefined)e.innerHTML=html;(par||wrap).appendChild(e);return e;}
var scr=el('div','odb-scr'),capEl=el('div','odb-cap',scr),rkEl=el('div','odb-rk',scr),rkC=[];
for(i0=0;i0<NR;i0++){var dv=el('div','',rkEl,'<i></i><img src="'+ICU[i0]+'" alt="">');rkC.push(dv);}
var ciEl=el('div','odb-ci'),bigEl=el('div','odb-big'),flEl=el('div','odb-fl'),phEl=el('div','odb-photo','', '<div class="ln"></div><div class="lb">写真判定</div>');
var pan=el('div','odb-pan'),rb=el('div','odb-rb');
var LS=[];function on(t,ev,fn,o){t.addEventListener(ev,fn,o||false);LS.push([t,ev,fn,o||false]);}
// ---------- three の 舞台 ----------
var renderer=null,scene,cam,DPR=Math.min(window.devicePixelRatio||1,2),lowQ=false,W=1,H=1;
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}catch(e){renderer=null;}
if(renderer){renderer.setPixelRatio(DPR);if(THREE.SRGBColorSpace)renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.domElement.className='odb-gl';wrap.insertBefore(renderer.domElement,scr);}
else{el('div','odb-cap','', '<div style="position:absolute;top:40%;width:100%;text-align:center;color:#063">この端末では 3Dが 使えません。<br>結果だけ 表示します。</div>');}
scene=new THREE.Scene();
cam=new THREE.PerspectiveCamera(60,1,0.3,900);
var MAT={};function lam(c,o){var k=c+(o?'e':'');if(MAT[k])return MAT[k];var m=new THREE.MeshLambertMaterial({color:c});if(o)m.emissive=new THREE.Color(o);MAT[k]=m;return m;}
function tex(c,rx,ry){var t=new THREE.CanvasTexture(c);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;if(rx){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry||1);}return t;}
function add(o,p){(p||scene).add(o);return o;}
function addB(m){m.transparent=true;m.depthWrite=false;m.blending=THREE.AdditiveBlending;return m;}
var GS=new THREE.SphereGeometry(1,14,10),GC=new THREE.CylinderGeometry(1,1,1,10),GK=new THREE.ConeGeometry(1,1,10),GTO=new THREE.TorusGeometry(0.22,0.07,6,14,PI*1.5);
function part(par,geo,mat,px,py,pz,sx,sy,sz,rx,ry,rz){var m=new THREE.Mesh(geo,mat);m.position.set(px,py,pz);m.scale.set(sx,sy,sz);if(rx||ry||rz)m.rotation.set(rx||0,ry||0,rz||0);par.add(m);return m;}
function piv(par,x,y,z){var g=new THREE.Group();g.position.set(x,y,z);par.add(g);return g;}
var WHT=lam(0xffffff),BLK=lam(0x15151c);
function eyes(par,x,y,z,r,face){var o=[],s;for(s=-1;s<=1;s+=2){var px=face==='z'?x+s*z:x,pz=face==='z'?y:s*z,py=face==='z'?0:y;
if(face==='z'){part(par,GS,WHT,x+s*z,y,0.05,r,r,r);o.push(part(par,GS,BLK,x+s*z,y,0.05+r*0.75,r*0.55,r*0.55,r*0.4));}
else{part(par,GS,WHT,x,y,s*z,r,r,r);o.push(part(par,GS,BLK,x+r*0.72,y,s*z,r*0.4,r*0.55,r*0.55));}}return o;}
// 空と海と砂
(function(){
var c=mk(64,512),g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,512);gr.addColorStop(0,'#2f86d8');gr.addColorStop(0.5,'#7cc4ef');gr.addColorStop(0.62,'#cfeefc');gr.addColorStop(1,'#eaf7ff');g.fillStyle=gr;g.fillRect(0,0,64,512);
scene.background=tex(c);scene.fog=new THREE.Fog(0xcfeefc,120,520);
add(new THREE.HemisphereLight(0xdff2ff,0xc8b080,0.82));var dl=new THREE.DirectionalLight(0xfff4dc,1.12);dl.position.set(30,60,40);add(dl);
// 浅瀬(コース)
var wc=mk(256,256),wg=wc.getContext('2d');wg.fillStyle='#3fd0d8';wg.fillRect(0,0,256,256);
for(var i=0;i<60;i++){wg.strokeStyle='rgba(255,255,255,'+(0.15+Math.random()*0.3)+')';wg.lineWidth=1+Math.random()*2;var x=Math.random()*256,y=Math.random()*256,l=10+Math.random()*30;wg.beginPath();wg.moveTo(x,y);wg.quadraticCurveTo(x+l/2,y-4,x+l,y);wg.stroke();}
WT=tex(wc,14,3);var wm=new THREE.MeshLambertMaterial({map:WT,transparent:true,opacity:0.92});
var wp=add(new THREE.Mesh(new THREE.PlaneGeometry(170,15),wm));wp.rotation.x=-PI/2;wp.position.set(50,0,0);
var sb=add(new THREE.Mesh(new THREE.PlaneGeometry(170,15),lam(0xf4e2a8)));sb.rotation.x=-PI/2;sb.position.set(50,-0.35,0);
// 沖の海
var sc=mk(256,256),sg=sc.getContext('2d');sg.fillStyle='#1f7fc4';sg.fillRect(0,0,256,256);for(i=0;i<50;i++){sg.strokeStyle='rgba(255,255,255,'+(0.1+Math.random()*0.25)+')';sg.lineWidth=2;x=Math.random()*256;y=Math.random()*256;sg.beginPath();sg.moveTo(x,y);sg.quadraticCurveTo(x+8,y-5,x+16,y);sg.stroke();}
ST=tex(sc,40,20);var sp=add(new THREE.Mesh(new THREE.PlaneGeometry(1400,700),new THREE.MeshLambertMaterial({map:ST})));sp.rotation.x=-PI/2;sp.position.set(50,-0.05,-357.5);
// 砂浜
var dc=mk(128,128),dg=dc.getContext('2d');dg.fillStyle='#f2dc9c';dg.fillRect(0,0,128,128);for(i=0;i<500;i++){dg.fillStyle=Math.random()<0.5?'rgba(190,150,80,.35)':'rgba(255,255,240,.5)';dg.fillRect(Math.random()*128,Math.random()*128,2,2);}
var bp=add(new THREE.Mesh(new THREE.PlaneGeometry(1400,120),new THREE.MeshLambertMaterial({map:tex(dc,120,10)})));bp.rotation.x=-PI/2;bp.position.set(50,0.02,67.5);
// 波打ちぎわ
var fo=add(new THREE.Mesh(new THREE.PlaneGeometry(1400,1.2),lam(0xffffff)));fo.rotation.x=-PI/2;fo.position.set(50,0.03,7.6);
// 浜の うしろの 丘
for(i=0;i<9;i++){var hl=add(new THREE.Mesh(GS,lam(i%2?0x5aa860:0x4a9a58)));hl.scale.set(40+i%3*14,14+i%4*5,22);hl.position.set(-150+i*45,-3,95+i%2*12);}
// 遠くの島
for(i=0;i<4;i++){var is=add(new THREE.Mesh(GK,lam(0x4a9a5a)));is.scale.set(30+i*12,10+i*4,24);is.position.set(-120+i*130,0,-260-i*40);}
// 太陽と雲
var sunc=mk(128,128),su=sunc.getContext('2d'),rg=su.createRadialGradient(64,64,4,64,64,64);rg.addColorStop(0,'rgba(255,255,240,1)');rg.addColorStop(0.25,'rgba(255,240,180,.9)');rg.addColorStop(1,'rgba(255,220,120,0)');su.fillStyle=rg;su.fillRect(0,0,128,128);
var sun=add(new THREE.Sprite(addB(new THREE.SpriteMaterial({map:tex(sunc),fog:false}))));sun.scale.set(120,120,1);sun.position.set(420,140,-320);
var cc=mk(256,128),cg=cc.getContext('2d');cg.fillStyle='#fff';for(i=0;i<9;i++){circ(cg,40+i*22,70+Math.sin(i)*12,22+Math.random()*16);cg.fill();}
var cm=new THREE.SpriteMaterial({map:tex(cc),transparent:true,opacity:0.9,fog:false,depthWrite:false});
for(i=0;i<9;i++){var cl=add(new THREE.Sprite(cm));cl.scale.set(70+Math.random()*50,30+Math.random()*16,1);cl.position.set(-150+i*90+Math.random()*30,60+Math.random()*50,-300-Math.random()*80);}
})();
var WT,ST;
// コースの 浮き(ロープ)
(function(){
var zs=[-6,-4,-2,0,2,4,6],n=0,x,j,M=new THREE.Object3D(),col=new THREE.Color();
var fl=new THREE.InstancedMesh(new THREE.SphereGeometry(0.14,6,4),new THREE.MeshLambertMaterial({color:0xffffff}),7*72);
for(j=0;j<7;j++)for(x=-6;x<109;x+=2.3){M.position.set(x,0.06,zs[j]);M.updateMatrix();fl.setMatrixAt(n,M.matrix);col.set(x>L-12&&x<=L?0xffd24a:(n%2?0xffffff:(j===0||j===6?0x2a6af0:0xff4a3a)));fl.setColorAt(n,col);n++;if(n>=7*72)break;}
fl.count=n;add(fl);FLOAT=fl;
})();
var FLOAT;
// スタートの 門・ゴールの 門・のこりの 看板
var DOORS=[],GATEG=new THREE.Group(),FINB;
(function(){
add(GATEG);var red=lam(0xd8303a),wt=lam(0xf4f4f4),gd=lam(0xe0b040);
part(GATEG,new THREE.BoxGeometry(1.2,0.7,14),red,0,2.7,0,1,1,1);
for(var j=0;j<7;j++)part(GATEG,GC,wt,0,1.2,-6+j*2,0.12,2.6,0.12);
for(j=0;j<6;j++){var pv=piv(GATEG,0.35,0,-6+j*2+0.95);var d=part(pv,new THREE.BoxGeometry(0.08,1.6,1.9),j%2?wt:gd,0,0.95,-0.95,1,1,1);DOORS.push(pv);}
var nc=mk(512,64),ng=nc.getContext('2d');ng.fillStyle='#d8303a';ng.fillRect(0,0,512,64);ng.font='bold 40px '+SANS;ng.textAlign='center';ng.textBaseline='middle';
for(j=0;j<6;j++){ng.fillStyle=RUN[j].c;circ(ng,42+j*85.5,32,24);ng.fill();ng.fillStyle='#fff';ng.fillText(String(j+1),42+j*85.5,34);}
var np=new THREE.Mesh(new THREE.PlaneGeometry(12,1.5),new THREE.MeshBasicMaterial({map:tex(nc)}));np.rotation.y=-PI/2;np.position.set(-0.62,2.7,0);GATEG.add(np);
var np2=np.clone();np2.rotation.y=PI/2;np2.position.x=0.62;GATEG.add(np2);
// ゴール
var FG=new THREE.Group();FG.position.x=L;add(FG);
part(FG,GC,gd,0,2.6,-8.4,0.25,5.2,0.25);part(FG,GC,gd,0,2.6,8.4,0.25,5.2,0.25);
var gc=mk(512,96),gg=gc.getContext('2d');gg.fillStyle='#ff4a3a';gg.fillRect(0,0,512,96);gg.fillStyle='#fff';gg.fillRect(0,6,512,4);gg.fillRect(0,86,512,4);gg.font='900 58px '+SANS;gg.textAlign='center';gg.textBaseline='middle';gg.fillText('ゴール',256,50);
var gt=tex(gc);FINB=part(FG,new THREE.BoxGeometry(0.3,1.6,17.2),lam(0xff4a3a),0,5.0,0,1,1,1);
FINB.material=[new THREE.MeshBasicMaterial({map:gt}),new THREE.MeshBasicMaterial({map:gt}),lam(0xff4a3a),lam(0xff4a3a),lam(0xff4a3a),lam(0xff4a3a)];
var kc=mk(16,128),kg=kc.getContext('2d');for(j=0;j<16;j++){kg.fillStyle=j%2?'#111':'#fff';kg.fillRect(0,j*8,8,8);kg.fillStyle=j%2?'#fff':'#111';kg.fillRect(8,j*8,8,8);}
var kl=part(FG,new THREE.PlaneGeometry(1,14),new THREE.MeshBasicMaterial({map:tex(kc,1,4),transparent:true,opacity:0.9}),0,0.08,0,1,1,1);kl.rotation.x=-PI/2;
// のこりの 看板
for(j=1;j<4;j++){var sc2=mk(256,128),s2=sc2.getContext('2d');s2.fillStyle='#fff';rr(s2,4,4,248,120,18);s2.fill();s2.strokeStyle='#2a6af0';s2.lineWidth=8;rr(s2,8,8,240,112,14);s2.stroke();s2.fillStyle='#1a3a8a';s2.font='bold 36px '+SANS;s2.textAlign='center';s2.fillText('のこり',128,52);s2.font='900 48px '+SANS;s2.fillText((L-j*25)+'m',128,104);
var sg2=add(new THREE.Sprite(new THREE.SpriteMaterial({map:tex(sc2)})));sg2.scale.set(3.2,1.6,1);sg2.position.set(j*25,3.4,-8.2);part(scene,GC,wt,j*25,1.3,-8.2,0.08,2.6,0.08);}
})();
// 観客席と 住人(たくさん。1つの 形を まとめて 描く)
var CROWD=[],CB,CH,CF,NC=150,NF=40,CM=new THREE.Object3D(),CC=new THREE.Color();
(function(){
var cols=[0x4a8ad8,0x3aa8b8,0x5a6ac8];
for(var r=0;r<3;r++){var h=0.5+r*0.7;part(scene,new THREE.BoxGeometry(122,h,2.2),lam(cols[r]),52,h/2,11.6+r*2.2,1,1,1);}
var bg=new THREE.CylinderGeometry(0.3,0.38,0.9,7);bg.translate(0,0.45,0);
CB=add(new THREE.InstancedMesh(bg,new THREE.MeshLambertMaterial({color:0xffffff}),NC));
CH=add(new THREE.InstancedMesh(new THREE.SphereGeometry(0.3,9,7),new THREE.MeshLambertMaterial({color:0xffffff}),NC));
var fg=new THREE.PlaneGeometry(0.9,0.6);fg.translate(0.45,0,0);
CF=add(new THREE.InstancedMesh(fg,new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide}),NF));
var skin=[0xf2c8a0,0xe0a878,0xc08458,0xf6dcc0,0x8a5a3a],n=0;
for(r=0;r<3;r++)for(var k=0;k<50;k++){var o={x:-7+k*2.4+(Math.random()-0.5)*0.8,y:0.5+r*0.7,z:11.6+r*2.2+(Math.random()-0.5)*0.4,ph:Math.random()*TAU,sp:0,jump:0,lean:0,fl:-1,cheer:0};
CC.set(skin[Math.floor(Math.random()*skin.length)]);CH.setColorAt(n,CC);CROWD.push(o);n++;}
for(k=0;k<NF;k++){var ci=Math.floor(k*NC/NF+Math.random()*2)%NC;CROWD[ci].fl=k;}
})();
// やしの木
(function(){
var tr=add(new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18,0.3,6,6),lam(0x9a6a3a),12)),lv=add(new THREE.InstancedMesh(new THREE.ConeGeometry(0.6,3.4,4),lam(0x2f9a4a),60)),M=new THREE.Object3D(),n=0;
for(var i=0;i<12;i++){var x=-14+i*11+Math.random()*3;if(x>52&&x<73)x+=24;var z=20+Math.random()*4,tl=(Math.random()-0.5)*0.3;M.position.set(x,3,z);M.rotation.set(tl,0,tl*0.6);M.scale.set(1,1,1);M.updateMatrix();tr.setMatrixAt(i,M.matrix);
for(var j=0;j<5;j++){var a=j*TAU/5+Math.random()*0.4;M.position.set(x+Math.cos(a)*1.4+tl*3,6.1,z+Math.sin(a)*1.4);M.rotation.set(0,-a,0);M.rotateZ(-PI/2-0.45);M.updateMatrix();lv.setMatrixAt(n++,M.matrix);}}
})();
// 大画面(島のみんなで 見る)
var SCRC=mk(512,256),SCRG=SCRC.getContext('2d'),SCRT=tex(SCRC);
(function(){var g=new THREE.Group();g.position.set(62,0,23);add(g);var fr=lam(0x2a2e3a);
part(g,GC,fr,-6,4,0,0.3,8,0.3);part(g,GC,fr,6,4,0,0.3,8,0.3);part(g,new THREE.BoxGeometry(17,8.6,0.5),fr,0,10,0.1,1,1,1);
var sm=new THREE.Mesh(new THREE.PlaneGeometry(16,8),new THREE.MeshBasicMaterial({map:SCRT,fog:false}));sm.position.set(0,10,-0.2);sm.rotation.y=PI;g.add(sm);})();
// 粒(しぶき・紙ふぶき・花火)
function glowTex(col){var c=mk(64,64),g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(0.35,col);r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return tex(c);}
function pool(n,size,map,add2,vc){var gm=new THREE.BufferGeometry(),pos=new Float32Array(n*3),i;for(i=0;i<n;i++)pos[i*3+1]=-99;gm.setAttribute('position',new THREE.BufferAttribute(pos,3));
var col=null;if(vc){col=new Float32Array(n*3);for(i=0;i<n*3;i++)col[i]=1;gm.setAttribute('color',new THREE.BufferAttribute(col,3));}
var m=new THREE.PointsMaterial({size:size,map:map,transparent:true,depthWrite:false,vertexColors:!!vc});if(add2)m.blending=THREE.AdditiveBlending;
var p=add(new THREE.Points(gm,m));p.frustumCulled=false;var P={o:p,pos:pos,col:col,n:n,v:new Float32Array(n*3),life:new Float32Array(n),k:0};return P;}
var SPL=pool(260,0.45,glowTex('rgba(220,250,255,.8)'),false,false),CONF=pool(320,0.5,glowTex('rgba(255,255,255,.9)'),false,true),FW=pool(360,1.4,glowTex('rgba(255,220,150,.8)'),true,true);
function emit(P,x,y,z,vx,vy,vz,life,r,g,b){var k=P.k;P.k=(k+1)%P.n;P.pos[k*3]=x;P.pos[k*3+1]=y;P.pos[k*3+2]=z;P.v[k*3]=vx;P.v[k*3+1]=vy;P.v[k*3+2]=vz;P.life[k]=life;if(P.col&&r!==undefined){P.col[k*3]=r;P.col[k*3+1]=g;P.col[k*3+2]=b;}}
function stepPool(P,dt,grav,drag){var i,a=false;for(i=0;i<P.n;i++){if(P.life[i]<=0)continue;a=true;P.life[i]-=dt;if(P.life[i]<=0){P.pos[i*3+1]=-99;continue;}
P.v[i*3+1]-=grav*dt;if(drag){P.v[i*3]*=1-drag*dt;P.v[i*3+2]*=1-drag*dt;P.v[i*3+1]*=1-drag*dt;}P.pos[i*3]+=P.v[i*3]*dt;P.pos[i*3+1]+=P.v[i*3+1]*dt;P.pos[i*3+2]+=P.v[i*3+2]*dt;}
if(a||P.was){P.o.geometry.attributes.position.needsUpdate=true;if(P.col)P.o.geometry.attributes.color.needsUpdate=true;}P.was=a;}
// 文字の 吹き出し(スプライト)
function bubT(t,fg,bg,w){var c=mk(w||256,128),g=c.getContext('2d');g.fillStyle=bg||'#fff';rr(g,6,6,(w||256)-12,92,30);g.fill();g.beginPath();g.moveTo((w||256)/2-14,96);g.lineTo((w||256)/2,124);g.lineTo((w||256)/2+14,96);g.fill();
g.fillStyle=fg||'#123';g.font='900 '+(t.length>4?40:54)+'px '+SANS;g.textAlign='center';g.textBaseline='middle';g.fillText(t,(w||256)/2,53);return tex(c);}
var BT={zzz:bubT('Zzz…','#3a4a9a'),q:bubT('？','#c4302a'),ex:bubT('！！','#c4302a'),are:bubT('あれ？','#8a3a10'),yatta:bubT('やった！','#c47a00','#fff6c0'),hyu:bubT('ひゅ〜','#1a6ac4'),doko:bubT('どこ？','#222','#ddd'),kuru:bubT('くるくる','#c47a00'),sui:bubT('すい〜っ','#1a6ac4','#e0f6ff')};
var CBT=[bubT('がんばれー！','#c4302a'),bubT('いけー！','#c4302a'),bubT('わー！','#2a6ac4'),bubT('えーっ！？','#6a3a9a'),bubT('やったー！','#c47a00','#fff6c0'),bubT('おしい！','#6a3a9a')];
var FLM=new THREE.SpriteMaterial({map:glowTex('rgba(255,255,255,.9)'),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}),FLS=[];for(i0=0;i0<10;i0++){var fs=add(new THREE.Sprite(FLM));fs.visible=false;fs.scale.set(1.6,1.6,1);FLS.push({s:fs,t:0});}
var CBS=[];for(i0=0;i0<4;i0++){var cs=add(new THREE.Sprite(new THREE.SpriteMaterial({map:CBT[0],transparent:true,depthTest:false})));cs.visible=false;cs.scale.set(3.6,1.8,1);cs.renderOrder=5;CBS.push({s:cs,t:0});}
// ---------- 生きもの(かんたんな 形の 組み合わせ。顔は +x 向き) ----------
var RN=[];
function shadow(par){var m=new THREE.Mesh(new THREE.CircleGeometry(1,16),new THREE.MeshBasicMaterial({color:0x003040,transparent:true,opacity:0.25,depthWrite:false}));m.rotation.x=-PI/2;m.position.y=0.03;par.add(m);return m;}
function badge(i){var c=mk(128,128),g=c.getContext('2d');g.fillStyle='#fff';circ(g,64,64,56);g.fill();g.fillStyle=RUN[i].c;circ(g,64,64,48);g.fill();g.fillStyle='#fff';g.font='900 72px '+SANS;g.textAlign='center';g.textBaseline='middle';g.fillText(String(i+1),64,70);
var s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex(c),depthTest:false,transparent:true}));s.scale.set(0.9,0.9,1);s.renderOrder=4;return s;}
function build(i){
var k=RUN[i].k,G=new THREE.Group(),B=piv(G,0,0,0),o={i:i,k:k,G:G,B:B,P:{},x:-2,z:0,y:0,v:0,ph:Math.random()*TAU,ex:0},P=o.P,c=RUN[i].h;
var mc=lam(c);
if(k==='kame'){B.position.y=0.45;part(B,GS,lam(0x2f7a3a),0,0.15,0,0.95,0.55,0.8);part(B,GS,lam(0x5ab04a),0,0.55,0,0.5,0.18,0.42);part(B,GS,lam(0xe8d27a),0,-0.08,0,0.9,0.3,0.75);
P.head=piv(B,0.95,0.12,0);part(P.head,GS,lam(0x7cc46a),0,0,0,0.34,0.3,0.3);P.eye=eyes(P.head,0.2,0.1,0.14,0.1);P.eyeY=P.eye[0].scale.y;
P.fl=[];for(var s=0;s<4;s++){var fp=piv(B,s<2?0.5:-0.5,-0.1,s%2?0.6:-0.6);part(fp,GS,lam(0x7cc46a),s<2?0.15:-0.1,0,s%2?0.15:-0.15,0.34,0.08,0.18);P.fl.push(fp);}}
else if(k==='tako'){B.position.y=0.45;part(B,GS,mc,0,0.95,0,0.62,0.78,0.62);P.eye=eyes(B,0.5,0.85,0.22,0.15);part(B,GS,lam(0xb8303e),0.58,0.52,0,0.1,0.08,0.13);
part(B,new THREE.TorusGeometry(0.6,0.08,6,18),lam(0xffffff),0,1.25,0,1,1,1,PI/2,0,0);
P.legs=[];for(s=0;s<8;s++){var a=s*TAU/8,lp=piv(B,Math.cos(a)*0.38,0.35,Math.sin(a)*0.38);lp.rotation.y=-a;part(lp,GK,mc,0.25,-0.3,0,0.13,0.75,0.13,0,0,PI+0.6);P.legs.push(lp);}}
else if(k==='iruka'){B.position.y=0.6;part(B,GS,mc,0,0,0,1.15,0.44,0.44);part(B,GS,lam(0xdfeefc),0.15,-0.14,0,0.95,0.3,0.36);part(B,GK,mc,1.3,-0.06,0,0.16,0.45,0.16,0,0,-PI/2);
part(B,GK,mc,-0.05,0.5,0,0.14,0.45,0.05,0,0,0.5);P.eye=eyes(B,0.8,0.12,0.3,0.09);P.tail=piv(B,-1.05,0,0);part(P.tail,GS,mc,-0.15,0,0,0.25,0.06,0.5);}
else if(k==='tatsu'){B.position.y=0.15;var yl=mc,ly=lam(0xffe08a);part(B,GS,yl,0.05,1.6,0,0.32,0.3,0.28);part(B,GC,yl,0.42,1.55,0,0.08,0.4,0.08,0,0,PI/2);part(B,GS,yl,0,1.15,0,0.36,0.42,0.3);part(B,GS,ly,0.1,1.1,0,0.27,0.34,0.25);part(B,GS,yl,-0.05,0.72,0,0.3,0.34,0.26);
part(B,GTO,lam(0xd8901a),-0.12,0.32,0,1.2,1.2,1.2,0,0,0.6);for(s=0;s<3;s++)part(B,GK,lam(0xd8901a),-0.05-s*0.08,1.9-s*0.02,0,0.06,0.22,0.06,0,0,0.3);part(B,GK,lam(0xffd04a),-0.38,1.1,0,0.06,0.4,0.2,0,0,1.6);
P.eye=eyes(B,0.2,1.66,0.18,0.09);}
else if(k==='pen'){B.position.y=0;part(B,GS,mc,0,0.82,0,0.56,0.82,0.52);part(B,GS,WHT,0.2,0.74,0,0.42,0.66,0.42);P.eye=eyes(B,0.44,1.22,0.16,0.09);part(B,GK,lam(0xffa31a),0.62,1.08,0,0.09,0.24,0.11,0,0,-PI/2);
P.fl=[];for(s=-1;s<=1;s+=2){fp=piv(B,0,1.05,s*0.5);part(fp,GS,mc,0,-0.38,0,0.12,0.42,0.06);P.fl.push(fp);}part(B,GS,lam(0xffa31a),0.2,0.04,0.2,0.26,0.06,0.14);part(B,GS,lam(0xffa31a),0.2,0.04,-0.2,0.26,0.06,0.14);}
else{B.position.y=0.4;// カニ: 顔は 客席(+z)向き。横に 走る
part(B,GS,mc,0,0.2,0,0.85,0.4,0.6);part(B,GC,mc,-0.25,0.55,0.35,0.05,0.4,0.05);part(B,GC,mc,0.25,0.55,0.35,0.05,0.4,0.05);
part(B,GS,WHT,-0.25,0.82,0.35,0.13,0.13,0.13);part(B,GS,WHT,0.25,0.82,0.35,0.13,0.13,0.13);P.eye=[part(B,GS,BLK,-0.25,0.82,0.46,0.07,0.07,0.05),part(B,GS,BLK,0.25,0.82,0.46,0.07,0.07,0.05)];
P.cl=[];for(s=-1;s<=1;s+=2){var cp=piv(B,s*0.8,0.3,0.45);part(cp,GS,mc,s*0.15,0.1,0,0.3,0.22,0.22);part(cp,GK,mc,s*0.3,0.32,0,0.08,0.3,0.08,0,0,-s*0.5);P.cl.push(cp);}
P.lg=[];for(s=0;s<6;s++){var sd=s<3?1:-1,lz=((s%3)-1)*0.3-0.1,lpp=piv(B,sd*0.6,0.1,lz);part(lpp,GC,lam(0xc4561a),sd*0.4,-0.12,0,0.05,0.62,0.05,0,0,sd*1.1);P.lg.push(lpp);}
part(B,new THREE.TorusGeometry(0.12,0.03,4,10,PI),lam(0x8a2a0a),0,0.28,0.58,1,1,1,0,0,PI);}
// ほっぺと 模様(遠くからでも かわいく 見えるように)
var CK=lam(0xff9ab0);function cheek(par,x,y,z,r){part(par,GS,CK,x,y,z,r,r*0.6,r);part(par,GS,CK,x,y,-z,r,r*0.6,r);}
if(k==='kame'){cheek(P.head,0.22,-0.05,0.2,0.07);var pl=lam(0x245e2c);for(var q=0;q<6;q++){var qa=q*TAU/6;part(B,GS,pl,Math.cos(qa)*0.58,0.4,Math.sin(qa)*0.48,0.24,0.09,0.2,0,-qa,0);}}
else if(k==='tako'){cheek(B,0.5,0.66,0.38,0.1);part(B,GS,lam(0xffc4cc),0.15,1.45,0.28,0.1,0.07,0.1);}
else if(k==='iruka')cheek(B,0.95,-0.04,0.27,0.07);
else if(k==='tatsu')cheek(B,0.22,1.54,0.2,0.06);
else if(k==='pen')cheek(B,0.46,1.08,0.3,0.08);
else{part(B,GS,CK,-0.45,0.22,0.52,0.1,0.06,0.06);part(B,GS,CK,0.45,0.22,0.52,0.1,0.06,0.06);}
o.sh=shadow(G);o.sh.scale.set(k==='kani'?1.1:1,1,k==='kani'?1.3:0.8);
o.bd=badge(i);o.bd.position.set(0,k==='tatsu'?2.6:k==='tako'?2.5:k==='pen'?2.2:k==='kani'?1.9:1.9,0);G.add(o.bd);
o.em=new THREE.Sprite(new THREE.SpriteMaterial({map:BT.zzz,depthTest:false,transparent:true}));o.em.scale.set(2.2,1.1,1);o.em.visible=false;o.em.renderOrder=6;scene.add(o.em);o.emT=0;
if(k==='tako'){o.ink=[];var ic=mk(64,64),ig=ic.getContext('2d'),rg=ig.createRadialGradient(32,32,4,32,32,32);rg.addColorStop(0,'rgba(20,10,30,.95)');rg.addColorStop(0.7,'rgba(30,20,40,.7)');rg.addColorStop(1,'rgba(30,20,40,0)');ig.fillStyle=rg;ig.fillRect(0,0,64,64);
var im2=new THREE.SpriteMaterial({map:tex(ic),transparent:true,depthWrite:false});for(s=0;s<8;s++){var sp=new THREE.Sprite(im2);sp.visible=false;scene.add(sp);o.ink.push(sp);}}
if(k==='pen'){o.ice=add(new THREE.Mesh(new THREE.BoxGeometry(14,0.1,1.7),new THREE.MeshLambertMaterial({color:0xd8f6ff,emissive:0x3a6a80,transparent:true,opacity:0})));o.ice.visible=false;
var lc=mk(128,16),lg=lc.getContext('2d'),gr=lg.createLinearGradient(0,0,128,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(1,'rgba(255,255,255,.9)');lg.fillStyle=gr;lg.fillRect(0,4,128,8);
o.lines=[];var lm=addB(new THREE.MeshBasicMaterial({map:tex(lc),opacity:0,side:THREE.DoubleSide}));for(s=0;s<4;s++){var ln=new THREE.Mesh(new THREE.PlaneGeometry(3,0.12),lm);ln.visible=false;scene.add(ln);o.lines.push(ln);}o.lm=lm;}
scene.add(G);return o;
}
var LANE=[-5,-3,-1,1,3,5];
for(i0=0;i0<NR;i0++){RN.push(build(i0));RN[i0].z=LANE[i0];}
// かち の 光の柱・トロフィー
var BEAMS=[];(function(){var bg=new THREE.CylinderGeometry(0.18,0.9,14,12,1,true);for(var i=0;i<3;i++){var m=add(new THREE.Mesh(bg,addB(new THREE.MeshBasicMaterial({color:[0xfff0b0,0x9fe0ff,0xffb0e0][i],opacity:0,side:THREE.DoubleSide}))));m.visible=false;BEAMS.push(m);}})();
var TROPHY=new THREE.Group();(function(){var gd=new THREE.MeshLambertMaterial({color:0xffcf3a,emissive:0x6a4a00}),pts=[],a=[[0,0],[0.5,0],[0.5,0.12],[0.15,0.2],[0.12,0.6],[0.2,0.7],[0.55,0.95],[0.6,1.4],[0.52,1.4],[0.45,1.0],[0,0.85]];
for(var i=0;i<a.length;i++)pts.push(new THREE.Vector2(a[i][0],a[i][1]));TROPHY.add(new THREE.Mesh(new THREE.LatheGeometry(pts,18),gd));TROPHY.visible=false;add(TROPHY);})();
// ---------- ハプニングの 形 ----------
var HAP={on:null,t:0,camT:0,cm:'',x:0},GULL=new THREE.Group(),WAVE=new THREE.Group(),WHALE=new THREE.Group(),SPOUT;
(function(){
var wt=lam(0xffffff),gy=lam(0xa8b4c4),bk=lam(0x30343c),yl=lam(0xffb020);
part(GULL,GS,wt,0,0,0,0.55,0.24,0.24);part(GULL,GS,wt,0.5,0.1,0,0.19,0.17,0.17);part(GULL,GK,yl,0.74,0.08,0,0.05,0.2,0.05,0,0,-PI/2);
eyes(GULL,0.58,0.16,0.1,0.045);part(GULL,GK,wt,-0.62,0.02,0,0.12,0.36,0.06,0,0,PI/2);
GULL.W=[];for(var s2=-1;s2<=1;s2+=2){var wp=piv(GULL,0,0.08,s2*0.15);part(wp,new THREE.BoxGeometry(0.42,0.04,1.0),gy,0,0,s2*0.5,1,1,1);part(wp,new THREE.BoxGeometry(0.3,0.045,0.3),bk,-0.04,0,s2*0.95,1,1,1);GULL.W.push(wp);}
GULL.scale.set(2.4,2.4,2.4);GULL.visible=false;add(GULL);
var wm=new THREE.MeshLambertMaterial({color:0x1670c0,emissive:0x06305a,transparent:true,opacity:0.86}),fm=lam(0xffffff);
var wc=new THREE.CylinderGeometry(1,1,1,14,1,false,0,PI);part(WAVE,wc,wm,0,0,0,1.1,30,1.5,0,0,PI/2);part(WAVE,GC,fm,0,1.08,0.25,0.28,30,0.28,0,0,PI/2);
for(var i=0;i<9;i++)part(WAVE,GS,fm,-13+i*3.2,1.25,0.35,0.55,0.35,0.45);WAVE.visible=false;add(WAVE);
var wb=lam(0x3a4a6a),wl=lam(0xc8d4e4);part(WHALE,GS,wb,0,0,0,6,2.2,2.5);part(WHALE,GS,wl,0.8,-0.9,0,4.6,1.2,1.9);part(WHALE,GS,wb,-6.4,0.6,0,1.6,0.5,0.6);
part(WHALE,new THREE.BoxGeometry(1.4,0.2,4),wb,-7.6,1.0,0,1,1,1,0,0,0.3);eyes(WHALE,4.2,0.2,1.9,0.32);
SPOUT=part(WHALE,GK,new THREE.MeshLambertMaterial({color:0xeaf8ff,transparent:true,opacity:0.75}),2.6,3.6,0,0.7,5,0.7,PI,0,0);SPOUT.visible=false;WHALE.visible=false;WHALE.scale.set(1.3,1.3,1.3);add(WHALE);
})();
// ---------- 状態 ----------
var phase='card',C=null,ORD=null,PL=null,force='',tickets=[],tkType='win',sel=[],amt=Math.min(30,Math.max(1,st.amt|0)),pend=0,paid=true,pays=[];
var rt=0,slow=1,ffw=1,photoT=0,postT=0,leadX=0,lastCap='',capT=0,beatT=0,focus=-1,focusT=0,camMode='card',camT=0,shk=0,flA=0,scrT=0,crowdT=0,announced=false,photoDone=false,finList=[],resT=0;
var timers=[];function later(s,fn){timers.push({at:now+s,fn:fn});}
var support=[];
function newCard(){
C=card(R,force==='big'||(force!=='nobig'&&R()<P_BIG));ORD=null;PL=null;
// 住人の 応援(人気の 子ほど 応援が 多い)
var cum=[],s=0,i,j;for(i=0;i<NR;i++){s+=C.p[i]*0.7+0.05;cum.push(s);}
for(j=0;j<NC;j++){var x=R()*s;for(i=0;i<NR;i++)if(x<cum[i])break;support[j]=Math.min(5,i);CROWD[j].cheer=0;CC.set(RUN[support[j]].h);CB.setColorAt(j,CC);if(CROWD[j].fl>=0)CF.setColorAt(CROWD[j].fl,CC);}
if(CB.instanceColor)CB.instanceColor.needsUpdate=true;if(CF.instanceColor)CF.instanceColor.needsUpdate=true;if(CH.instanceColor)CH.instanceColor.needsUpdate=true;
for(i=0;i<NR;i++){var o=RN[i];o.x=3;o.z=LANE[i];o.y=0;o.G.visible=true;o.G.scale.set(1,1,1);o.done=false;o.pose=0;}
for(i=0;i<DOORS.length;i++)DOORS[i].rotation.y=0;
GATEG.visible=true;TROPHY.visible=false;for(i=0;i<BEAMS.length;i++)BEAMS[i].visible=false;
var gm=C.big?0xffd24a:null;FLOAT.material.color.set(C.big?0xfff0b0:0xffffff);
cap(C.big?'★ 大レース「潮騒カップ」! 券を えらんでね':'つぎのレース! 券を えらんでね');
}
// ---------- 大画面(上の帯 と 3Dの 画面) ----------
function cap(t){if(t===lastCap)return;lastCap=t;capEl.innerHTML='<span class="odb-live">'+(phase==='race'||phase==='pre'?'LIVE':'実況')+'</span>'+t;capT=0;}
var ORDC=null,ORDF=-1;function curOrder(){if(phase!=='race'||ORDF!==FR||!ORDC){ORDF=FR;ORDC=curOrder0();}return ORDC.slice();}
function curOrder0(){var a=[0,1,2,3,4,5];if(phase==='card'||!PL)return a.sort(function(x,y){return C.pop[x]-C.pop[y];});
return a.sort(function(x,y){var dx=(RN[y].done?1000-PL.T[y]:RN[y].x)-(RN[x].done?1000-PL.T[x]:RN[x].x);return dx;});}
function mine(i){for(var k=0;k<tickets.length;k++)if(tickets[k].a===i||(tickets[k].t!=='win'&&tickets[k].b===i))return true;return false;}
function drawRank(){var o=curOrder(),i;for(i=0;i<NR;i++){var d=rkC[i];d.firstChild.textContent=String(i+1);d.lastChild.src=ICU[o[i]];d.className=mine(o[i])?'me':'';}
var g=SCRG;g.fillStyle='#061a33';g.fillRect(0,0,512,256);g.fillStyle=C&&C.big?'#ffd24a':'#3ab0ff';g.fillRect(0,0,512,40);g.fillStyle='#061a33';g.font='900 26px '+SANS;g.textAlign='left';g.textBaseline='middle';
g.fillText(C&&C.big?'★ 潮騒カップ':'潮騒ダービー',12,21);g.fillStyle='#e8323a';rr(g,400,8,100,26,6);g.fill();g.fillStyle='#fff';g.textAlign='center';g.fillText(phase==='race'?'LIVE':'まもなく',450,22);
for(i=0;i<NR;i++){var cx=i<3?12:262,cy=52+(i%3)*66;g.fillStyle='rgba(255,255,255,.08)';rr(g,cx,cy,238,58,10);g.fill();g.fillStyle='#ffe27a';g.font='900 34px '+SANS;g.textAlign='left';g.fillText(String(i+1),cx+8,cy+31);
g.drawImage(ICON[o[i]],cx+40,cy+3,52,52);g.fillStyle='#fff';g.font='bold 26px '+SANS;g.fillText(RUN[o[i]].n,cx+98,cy+30);}
SCRT.needsUpdate=true;}
// ---------- 演出の 道具 ----------
function big(t,c,size,dur){var s=document.createElement('span');s.className='c'+c;s.style.fontSize=(size||34)+'px';s.innerHTML=t;bigEl.innerHTML='';bigEl.appendChild(s);var my=s;later(dur||1.4,function(){if(my.parentNode===bigEl)bigEl.innerHTML='';});}
function flash(a){flA=Math.max(flA,a||0.8);}
function crowdSay(k,x){var b=null,i;for(i=0;i<CBS.length;i++)if(CBS[i].t<=0){b=CBS[i];break;}if(!b)return;var j=Math.floor(R()*NC),cw=CROWD[j];if(x!==undefined){for(i=0;i<20;i++){j=Math.floor(R()*NC);if(Math.abs(CROWD[j].x-x)<14)break;}cw=CROWD[j];}
b.s.material.map=CBT[k];b.s.material.needsUpdate=true;b.s.position.set(cw.x,cw.y+2.6,cw.z);b.s.visible=true;b.t=1.8;}
function emo(o,key,d){o.em.material.map=BT[key];o.em.material.needsUpdate=true;o.em.visible=true;o.emT=d||1.6;}
// ---------- 券(買う画面) ----------
function tabs(){var h='<div class="odb-tabs">',T=[['win','1着を<br>あてる'],['ex','1着・2着<br>順番どおり'],['qu','1着・2着<br>どちらでも']],i;
for(i=0;i<3;i++)h+='<button data-t="'+T[i][0]+'" class="'+(tkType===T[i][0]?'on':'')+'" style="line-height:1.15">'+T[i][1]+'</button>';return h+'</div>';}
function renderPan(){
if(phase!=='card'){pan.style.display='none';vo();return;}pan.style.display='block';
var h=tabs(),i,o=[0,1,2,3,4,5];
for(i=0;i<NR;i++){var s1=sel.indexOf(i),mk2='';if(s1>=0)mk2=tkType==='win'?'◎':tkType==='ex'?(s1===0?'1着':'2着'):'○';
h+='<div class="odb-row'+(s1>=0?' s1':'')+'" data-r="'+i+'">'+im(i)+'<span class="no" style="background:'+RUN[i].c+'">'+(i+1)+'</span><span class="nm">'+RUN[i].n+(st.fav===i?'<small>★</small>':'')+'</span><span class="po">'+C.pop[i]+'番人気</span><span class="od">×'+C.win[i].toFixed(1)+'</span><span class="mk">'+mk2+'</span></div>';}
var tx='';
if(tkType==='win')tx=sel.length?im(sel[0],22)+' '+RUN[sel[0]].n+' が 1着 → <b>×'+C.win[sel[0]].toFixed(1)+'</b>':'1匹 えらんでね';
else if(sel.length<2)tx=(tkType==='ex'?'1着 → 2着 の 順に ':'')+'2匹 えらんでね'+(sel.length?'(あと1匹)':'');
else tx=im(sel[0],22)+(tkType==='ex'?' → ':' と ')+im(sel[1],22)+' <b>×'+tkOdds(C,{t:tkType,a:sel[0],b:sel[1]}).toFixed(1)+'</b>';
h+='<div class="odb-sel"><span class="tx">'+tx+'</span></div>';
var ok=tkType==='win'?sel.length===1:sel.length===2,have=ctx.medals(),usd=0;for(i=0;i<tickets.length;i++)usd+=tickets[i].n;var poor=usd+amt>have;
h+='<div class="odb-amt"><button data-a="-">−</button><span class="v">'+amt+'枚</span><button data-a="+">＋</button><button data-a="1">1</button><button data-a="10">10</button><button data-a="30">30</button><button class="buy" data-buy="1"'+(ok&&tickets.length<MAXTK&&!poor?'':' disabled')+'>'+(poor&&ok?'メダルが<br>たりない':tickets.length>=MAXTK?'券は<br>5枚まで':'券を買う')+'</button></div>';
h+='<div class="odb-tk">';var tot=0;
for(i=0;i<tickets.length;i++){var t=tickets[i];tot+=t.n;h+='<span>'+(t.t==='win'?'1着 ':t.t==='ex'?'順番 ':'どちら ')+im(t.a)+(t.t==='win'?'':(t.t==='ex'?'→':'・')+im(t.b))+' ×'+tkOdds(C,t).toFixed(1)+' '+t.n+'枚<b data-del="'+i+'">✕</b></span>';}
if(!tickets.length)h+='<span style="background:none;color:#bfe6ff">券は まだ ありません(見るだけも できます)</span>';
h+='</div><div class="odb-go"><button data-m="help">？<br>遊び方</button><button data-m="rec">★<br>記録</button><button data-m="same"'+(st.last&&st.last.length?'':' disabled')+'>前と<br>同じ</button><button class="st" data-m="go">'+(tot?'スタート!<br><small style="font-size:14px">'+tot+'枚</small>':'見るだけ<br>スタート')+'</button></div>';
pan.innerHTML=h;layout();vo();
}
function onPan(e){
var t=e.target;while(t&&t!==pan&&!t.getAttribute('data-t')&&!t.getAttribute('data-r')&&!t.getAttribute('data-a')&&!t.getAttribute('data-buy')&&!t.getAttribute('data-del')&&!t.getAttribute('data-m'))t=t.parentNode;
if(!t||t===pan||phase!=='card'||dead)return;var v;
if((v=t.getAttribute('data-t'))){tkType=v;sel=[];sfx('click');snd('pop');}
else if((v=t.getAttribute('data-r'))!==null&&v!==''){var r=+v,ix=sel.indexOf(r);snd('pop');
if(tkType==='win')sel=[r];else if(ix>=0)sel.splice(ix,1);else{if(sel.length>=2)sel=[];sel.push(r);}}
else if((v=t.getAttribute('data-a'))){if(v==='-')amt=Math.max(1,amt-1);else if(v==='+')amt=Math.min(30,amt+1);else amt=+v;st.amt=amt;sfx('bet');}
else if(t.getAttribute('data-buy')){var ok=tkType==='win'?sel.length===1:sel.length===2,u2=0;for(var q2=0;q2<tickets.length;q2++)u2+=tickets[q2].n;if(ok&&tickets.length<MAXTK&&u2+amt<=ctx.medals()){tickets.push({t:tkType,a:sel[0],b:tkType==='win'?-1:sel[1],n:amt});sel=[];snd('coin');}}
else if((v=t.getAttribute('data-del'))!==null&&v!==''){tickets.splice(+v,1);sfx('click');}
else if((v=t.getAttribute('data-m'))){if(v==='help')openHelp();else if(v==='rec')openRec();else if(v==='same')same();else if(v==='go')startRace();return;}
renderPan();drawRank();
}
on(pan,'click',onPan);
function same(){if(!st.last)return;tickets=[];for(var i=0;i<st.last.length&&i<MAXTK;i++){var t=st.last[i];tickets.push({t:t.t,a:t.a,b:t.b,n:t.n});}snd('coin');renderPan();drawRank();}
function rbRender(){if(phase==='card'||phase==='result'){rb.style.display='none';return;}rb.style.display='flex';var h='<span class="tks">',i;
if(!tickets.length)h+='見るだけ';for(i=0;i<tickets.length;i++){var t=tickets[i];h+=(i?'　':'')+(t.t==='win'?'1着 ':t.t==='ex'?'順番 ':'どちら ')+im(t.a,20)+(t.t==='win'?'':(t.t==='ex'?'→':'・')+im(t.b,20))+t.n+'枚';}
rb.innerHTML=h+'</span><button data-f="1" class="'+(ffw>1&&ffw<6?'on':'')+'">▶▶<br>はやく</button><button data-f="2">⏭<br>とばす</button>';}
on(rb,'click',function(e){var t=e.target;while(t&&t!==rb&&!t.getAttribute('data-f'))t=t.parentNode;if(!t||t===rb)return;var v=t.getAttribute('data-f');if(v==='1')ffw=ffw>1?1:3;else ffw=12;sfx('click');rbRender();});
// ---------- レースの 進み ----------
function startRace(){
if(phase!=='card')return;
var tot=0,i;for(i=0;i<tickets.length;i++)tot+=tickets[i].n;
if(tot>0&&!ctx.spend(tot)){try{ctx.toast('メダルが たりないよ');}catch(e){}big('メダルが たりないよ','cw',26,1.4);return;}
var f=force;force='';
ORD=decide(R,C,f);PL=plan(R,C,ORD,f);
// 払い出しは ここで 決まる(はしたの くじも ここで)
pend=0;pays=[];for(i=0;i<tickets.length;i++){var v=payOf(R,C,tickets[i],ORD);pays.push(v);pend+=v;}paid=false;
if(tickets.length){st.last=tickets.map(function(t){return{t:t.t,a:t.a,b:t.b,n:t.n};});st.tks+=tickets.length;}
st.races++;save();
phase='pre';rt=0;slow=1;ffw=1;photoT=0;postT=0;announced=false;photoDone=false;finList=[];focus=-1;focusT=0;
for(i=0;i<PL.gags.length;i++){PL.gags[i].on=false;PL.gags[i].done=false;}COM.lead=-1;COM.mk=0;COM.leadT=0;endHap({});ciEl.style.display='none';
for(i=0;i<NR;i++){RN[i].x=-2;RN[i].z=LANE[i];}
sel=[];renderPan();rbRender();cut('gate');
snd(C.big?'horn':'fan');sfx('spin');if(C.big){fireworks(30,14,-6,4);fireworks(70,16,-8,4);}
cap(C.big?'大レース「潮騒カップ」まもなく スタート!':'各者 スタートの 位置に ついて…');
big('3','cw',60,0.9);later(1.0,function(){big('2','cw',60,0.9);snd('tik',2);});later(2.0,function(){big('1','cw',60,0.9);snd('tik',2);});
later(3.0,function(){phase='race';rt=0;snd('gate');snd('whistle');big('スタート!!','c3',44,1.0);flash(0.5);shk=0.6;vib(30);cap('スタートしました!! 6匹 いっせいに 飛びだした!');crowdSay(2);crowdSay(1);snd('cheer',0.6);rbRender();});
}
function gagStart(g){
var o=RN[g.r],n=RUN[g.r].n,lead=leadX<L*0.8;g.on=true;see('g_'+g.k);
if(lead&&focusT<=0&&HAP.camT<=0){focus=g.r;focusT=2.8;cut('focus');}
if(g.k==='nap'){cap('おっと!? '+n+'、まさかの 昼寝!? ぐうぐう…');big(n+' 昼寝!?','c0',30,1.6);snd('snore');emo(o,'zzz',4.5);crowdSay(3,o.x);}
else if(g.k==='ink'){cap(n+'、あわてて 墨を はいた! 自分が 見えない!');big('まさかの 墨!!','c1',32,1.5);snd('blub');snd('boing');emo(o,'doko',3);}
else if(g.k==='jump'){cap(n+'、大ジャンプ! …とびすぎ! コースの 外へ!?');big('とびすぎ〜!!','c1',32,1.5);snd('squeak');snd('whoosh');emo(o,'hyu',2.5);}
else if(g.k==='spin'){cap(n+'、うれしくて くるくる回っている! 前を 見て!');big('くるくる〜!','c0',30,1.4);snd('kira');snd('boing');emo(o,'kuru',2.2);}
else if(g.k==='slide'){var x=o.x;cap(n+'、氷を 見つけた! おなかで すべって 一気に いく!!');big('すべった〜!!','c2',34,1.5);snd('whoosh');emo(o,'sui',2.4);
o.ice.visible=true;o.ice.position.set(x+7,0.04,o.z);o.ice.material.opacity=0.85;o.iceT=5;}
else if(g.k==='lost'){cap(n+'、横へ 横へ… どこへ 行く!? 道に 迷った!');big(n+' 迷子!?','c0',30,1.5);snd('crab');emo(o,'are',3);crowdSay(5,o.x);}
}
function gagEnd(g){var o=RN[g.r];g.done=true;
if(g.k==='nap'){emo(o,'ex',1.2);snd('boing');cap(RUN[g.r].n+'、はっと 起きた! あわてて 追いかける!');}
else if(g.k==='jump'){snd('splash');emo(o,'ex',1);}
else if(g.k==='lost'){emo(o,'ex',1);cap(RUN[g.r].n+'、もとの コースに もどった!');}
}
function gagEnv(i,u){var k,g;for(k=0;k<PL.gags.length;k++){g=PL.gags[k];if(g.r===i&&u>=g.u0&&u<=g.u1)return{g:g,e:Math.sin(PI*(u-g.u0)/(g.u1-g.u0)),f:(u-g.u0)/(g.u1-g.u0)};}return null;}
function stepRace(d){
rt+=d;var i,o,u,best=-1,bx=-99,x;
for(i=0;i<NR;i++){o=RN[i];var T=PL.T[i];u=rt/T;
if(u<1)x=-2+(L+2)*feval(PL.F[i],PL.M[i],u);else{x=L+7*(1-Math.exp(-(rt-T)*0.9));if(!o.done){o.done=true;finList.push(i);onFinish(i);}}
o.v=(x-o.x)/Math.max(d,1e-4);o.x=x;var ge=gagEnv(i,Math.min(u,1)),z=LANE[i],y=0;
if(ge){var g=ge.g;if(!g.on)gagStart(g);if(g.k==='nap'&&R()<d*0.9)snd('snore');if(g.k==='lost'&&R()<d*3)snd('crab');
if(g.k==='lost')z+=Math.sin(ge.f*PI*2)*ge.e*3.2*g.dir;
else if(g.k==='jump'){z-=ge.e*(LANE[i]+11);y=ge.e*3.5;}}
for(var k=0;k<PL.gags.length;k++){var gg=PL.gags[k];if(gg.r===i&&gg.on&&!gg.done&&u>gg.u1)gagEnd(gg);}
o.z+=(z-o.z)*Math.min(1,d*6);o.ge=ge;o.gy=y;
if(!o.done&&x>bx){bx=x;best=i;}}
leadX=Math.max(0,bx);
// 写真判定の スロー
if(PL.photo&&!photoDone){var a=RN[ORD[0]].x,b=RN[ORD[1]].x;if(Math.max(a,b)>L*0.92&&slow===1){slow=0.3;cut('photo');cap('ならんだ ならんだ!! '+RUN[ORD[0]].n+' か '+RUN[ORD[1]].n+' か!?');big('ならんだ!!','c'+photoCol(),38,1.6);snd('roll',2.5);snd('ooh');flash(0.35);}}
// 実況(ふつうの とき)
commentary(d);stepHap(d);
if(leadX>L*0.78&&!announced){announced=true;cap(PL.come?'うしろから '+RUN[ORD[0]].n+' が すごい 追い上げ!! さあ ゴール前!!':'さあ ゴール前!! 先頭あらそいは '+RUN[curOrder()[0]].n+'!');var pc=finalCol();if(tickets.length)big('ゴール前!!','c'+pc,36,1.2);snd('cheer',0.8);crowdSay(0);crowdSay(1);if(pc>=2)scr.className='odb-scr '+(pc>=3?'gold':'hot');finalCutIn();}
// 足音の 太鼓
beatT-=d;if(beatT<=0){beatT=leadX>L*0.75?0.28:0.55;snd('tik',leadX>L*0.75?2:1);if(leadX>L*0.75)snd('heart');}
}
// 実況: 先頭が かわった・25m ごと・ならび・しんがり(いまの 走りを 言うだけ)
var COM={lead:-1,leadT:0,mk:0};
function pick(a){return a[Math.floor(R()*a.length)];}
function commentary(d){
capT+=d;COM.leadT-=d;if(leadX>=L*0.78)return;var oo=curOrder(),n0=RUN[oo[0]].n,n1=RUN[oo[1]].n,n2=RUN[oo[2]].n;
if(rt>2.5&&oo[0]!==COM.lead){if(COM.lead>=0&&COM.leadT<=0&&capT>1.2){cap(pick([n0+'が 先頭に 立った!!',n0+'、ぬけだした! 先頭は '+n0+'!','ここで '+n0+'が 前へ! 会場が わいた!']));COM.leadT=2.5;crowdSay(2,RN[oo[0]].x);snd('ooh');}COM.lead=oo[0];}
var m=Math.floor(leadX/25);if(m>COM.mk&&m<=3){COM.mk=m;if(capT>1.2)cap('のこり '+(L-m*25)+'m! 先頭 '+n0+'、2番手 '+n1+'!');}
if(capT>4.5){var r=Math.floor(R()*4),last=oo[NR-1];cap(r===0?'先頭は '+n0+'! 2番手 '+n1+'、3番手 '+n2+'!':r===1?n0+' と '+n1+'、ならんで 走る!':r===2?n2+'も くらいついている! まだ わからない!':'しんがりは '+RUN[last].n+'。マイペースで 楽しそう!');}}
// 島の ハプニング(見せるだけ)
function stepHap(d){
var h=PL.hap,i,o;if(!h)return;
if(!h.on&&rt>=h.t&&leadX<L*0.72){h.on=true;HAP.on=h;HAP.t=0;HAP.x=leadX-5;see('h_'+h.k);focusT=0;focus=-1;
if(h.k==='kamome'){cap('あっ!? カモメが コースに 乱入!! みんな びっくり!');big('カモメ乱入!?','c1',32,1.6);snd('squeak');crowdSay(3);HAP.camT=2.4;HAP.cm='hap';GULL.visible=true;}
else if(h.k==='nami'){cap('大波だ〜!! みんな まとめて ざぶーん!');big('大波 ざぶーん!!','c0',34,1.6);snd('whoosh');HAP.camT=2.6;HAP.cm='wide';WAVE.visible=true;}
else{cap('沖で クジラが しおを ふいた! 島のみんなも 大さわぎ!');big('クジラだ〜!','c0',32,1.6);snd('boom',0.5);HAP.camT=2.8;HAP.cm='hap';WHALE.visible=true;HAP.x=leadX+30;}}
if(!h.on||h.done)return;HAP.t+=d;HAP.camT-=d;var t=HAP.t;
if(h.k==='kamome'){var k=Math.min(1,t/2.6);GULL.position.set(HAP.x+k*7,6.5-Math.sin(k*PI)*3.6,-15+k*30);GULL.rotation.set(0,-PI/2+0.25,Math.sin(t*3)*0.15);for(i=0;i<2;i++)GULL.W[i].rotation.x=(i?-1:1)*Math.sin(t*16)*0.8;
if(t>1.0&&!h.q){h.q=1;var nq=0;for(i=0;i<NR&&nq<2;i++){o=RN[i];if(Math.abs(o.x-GULL.position.x)<6){emo(o,nq?'ex':'q',1.4);nq++;}}snd('squeak');}if(t>2.6)endHap(h);}
else if(h.k==='nami'){var wz=-11+t*9;WAVE.position.set(HAP.x+2,0,wz);WAVE.scale.y=0.6+Math.sin(Math.min(1,t/2.4)*PI)*0.7;
if(R()<d*30)emit(SPL,HAP.x+2+(R()-0.5)*28,1.2,wz+0.6,(R()-0.5)*2,3+R()*3,2+R()*2,0.7);if(t>1.2&&!h.q){h.q=1;snd('splash',2);crowdSay(2);}if(wz>11)endHap(h);}
else{var up=t<0.8?-3+t*4.2:t<2.4?0.4:0.4-(t-2.4)*3;WHALE.position.set(HAP.x,up,-30);WHALE.rotation.set(0,0.3,Math.sin(t*1.2)*0.05);
SPOUT.visible=t>0.9&&t<2.6;if(SPOUT.visible){var sk=Math.min(1,(t-0.9)*3);SPOUT.scale.set(0.5+sk*0.6,5*sk,0.5+sk*0.6);SPOUT.position.y=1.1+2.5*sk;SPOUT.material.opacity=0.8*Math.min(1,(2.6-t)*2);if(!h.q){h.q=1;snd('splash',2);crowdSay(2);}}
if(t>3.4)endHap(h);}}
function endHap(h){h.done=true;HAP.on=null;HAP.camT=0;GULL.visible=WAVE.visible=WHALE.visible=false;SPOUT.visible=false;}
function waveLift(o){if(!HAP.on||HAP.on.k!=='nami')return 0;var dz=Math.abs(o.z-WAVE.position.z);return dz<2.2?(1-dz/2.2)*1.3*WAVE.scale.y:0;}
function finalCutIn(){var oo=curOrder(),k=-1,i,txt='いけーっ!!';for(i=0;i<2;i++)if(mine(oo[i])){k=oo[i];break;}
if(k<0&&st.fav>=0&&(oo[0]===st.fav||oo[1]===st.fav)){k=st.fav;txt='がんばれ〜!';}if(k<0)return;
later(0.45,function(){if(dead||phase!=='race')return;ciEl.innerHTML='<div>'+im(k,64)+'<span>'+RUN[k].n+' '+txt+'</span></div>';ciEl.style.display='block';snd('cheer',0.7);vib(20);later(1.4,function(){ciEl.style.display='none';});});}
function photoCol(){if(!tickets.length)return 1;var h=pend>0,inv=false,i;for(i=0;i<tickets.length;i++){var t=tickets[i];if(t.a===ORD[0]||t.a===ORD[1]||t.b===ORD[0]||t.b===ORD[1])inv=true;}
if(h)return R()<0.65?3:2;return inv?(R()<0.7?2:1):1;}
function finalCol(){var i,inv=false;for(i=0;i<tickets.length;i++){var t=tickets[i];if(ORD.slice(0,3).indexOf(t.a)>=0)inv=true;}if(pend>0)return R()<0.5?3:2;return inv?(R()<0.4?2:1):R()<0.7?0:1;}
function onFinish(i){
var o=RN[i];snd('splash');
if(i===ORD[0]){
if(PL.photo&&!photoDone){photoFreeze();return;}
announceWin();}
else if(i===ORD[1]&&finList.length===2){cap('1着 '+RUN[ORD[0]].n+'! 2着 '+RUN[i].n+'!');}
}
function photoFreeze(){photoDone=true;phase='photo';photoT=2.6;slow=1;snd('shutter');flash(1);vib(60);
var v=new THREE.Vector3(L,0.5,0);v.project(cam);phEl.style.display='block';phEl.firstChild.style.left=Math.round((v.x*0.5+0.5)*W)+'px';phEl.lastChild.textContent='写真判定…';
if(renderer)renderer.domElement.style.filter='grayscale(0.85) contrast(1.15) sepia(0.25)';snd('roll',2.4);cap('写真判定です! …どっちだ!?');bigEl.innerHTML='';see('photo');}
function photoEnd(){phEl.style.display='none';if(renderer)renderer.domElement.style.filter='';phase='race';flash(0.9);snd('jaan');snd('boom');announceWin(true);}
function announceWin(ph){
var w=ORD[0],n=RUN[w].n,o=RN[w],pop=C.pop[w];
var col=pend>0?(pend>=10*totBet()?4:3):(pop<=2?1:0);
var buchi=!ph&&PL.T[ORD[1]]-PL.T[w]>0.9;big((ph?'ハナの差!<br>':buchi?'ぶっちぎり!<br>':'')+'1着 '+n+'!!','c'+col,38,2.4);if(buchi)see('buchi');ciEl.style.display='none';snd('cheer');snd('win');flash(0.7);vib(pend>0?120:40);shk=0.5;
if(pop>=4){cap('なんと!! '+pop+'番人気の '+n+' が 1着!! 会場は 大さわぎ!');snd('groan');crowdSay(3);crowdSay(3);see('upset');}else cap(buchi?'ぶっちぎりの 1着は '+n+'!! 強い 強い!':'1着は '+n+'!! 島のみんなも 大よろこび!');
crowdSay(4);if(PL.come)see('come');
for(var i=0;i<PL.gags.length;i++)if(PL.gags[i].r===w&&PL.gags[i].k==='nap')see('napwin');
o.pose=1;o.poseT=0;cut('win');postT=4.2;
for(i=0;i<3;i++){BEAMS[i].visible=true;BEAMS[i].material.opacity=0;}
confetti(o.x,o.z,C.big?260:150);if(C.big){fireworks(o.x+2,15,-6,6);TROPHY.visible=true;}
if(st.fav===w){st.favWins[w]=(st.favWins[w]|0)+1;later(1.2,function(){big('★ 応援中の '+n+' が 勝った!','c3',26,1.8);snd('chime');});}
for(i=0;i<NC;i++)CROWD[i].cheer=support[i]===w?1:-1;
}
function totBet(){var s=0;for(var i=0;i<tickets.length;i++)s+=tickets[i].n;return Math.max(1,s);}
function confetti(x,z,n){var cl=[[1,0.3,0.3],[1,0.85,0.2],[0.3,0.8,1],[0.4,1,0.5],[1,0.5,0.9],[1,1,1]];for(var i=0;i<n;i++){var c=cl[i%6];emit(CONF,x+(R()-0.5)*8,6+R()*5,z+(R()-0.5)*8,(R()-0.5)*3,R()*2,(R()-0.5)*3,3+R()*2,c[0],c[1],c[2]);}}
function fireworks(x,y,z,k){var j,i;for(j=0;j<k;j++){(function(j){later(j*0.35,function(){var cx=x+(R()-0.5)*16,cy=y+R()*6,cz=z+(R()-0.5)*6,c=[[1,0.8,0.3],[1,0.4,0.6],[0.4,0.9,1],[0.6,1,0.5]][j%4];snd('boom',0.6);
for(i=0;i<50;i++){var a=R()*TAU,b=Math.acos(2*R()-1),s=5+R()*2;emit(FW,cx,cy,cz,Math.sin(b)*Math.cos(a)*s,Math.cos(b)*s,Math.sin(b)*Math.sin(a)*s,1.2+R()*0.5,c[0],c[1],c[2]);}});})(j);}}
function showResult(){
if(phase==='result')return;phase='result';rbRender();scr.className='odb-scr';
var i,h='',w=ORD[0],tot=pend,ok=tot>0;
if(!paid){if(pend>0)ctx.pay(pend,'潮騒ダービー');paid=true;}
if(ok){st.hits++;if(tot>st.best)st.best=tot;for(i=0;i<tickets.length;i++)if(pays[i]>0){var oo=tkOdds(C,tickets[i]);if(oo>st.bestOdds)st.bestOdds=oo;}}
save();
h+='<h2>レース結果'+(C.big?' ★潮騒カップ':'')+'</h2>';
for(i=0;i<3;i++)h+='<div class="odb-r3"><span class="pl">'+(i+1)+'着</span>'+im(ORD[i])+'<span>'+RUN[ORD[i]].n+'</span><span style="margin-left:auto;font-size:14px;color:#bfe6ff">'+C.pop[ORD[i]]+'番人気</span></div>';
h+='<div style="font-size:14px;color:#bfe6ff;margin:4px 0">1着 ×'+C.win[w].toFixed(1)+'・順番どおり ×'+C.ex[ORD[0]][ORD[1]].toFixed(1)+'・どちらでも ×'+C.qu[ORD[0]][ORD[1]].toFixed(1)+'</div>';
if(tickets.length){h+='<h3>あなたの 券</h3>';for(i=0;i<tickets.length;i++){var t=tickets[i];h+='<div class="odb-tr'+(pays[i]?' ok':'')+'">'+(t.t==='win'?'1着 ':t.t==='ex'?'順番 ':'どちら ')+im(t.a)+(t.t==='win'?'':(t.t==='ex'?'→':'・')+im(t.b))+' '+t.n+'枚 ×'+tkOdds(C,t).toFixed(1)+'<span class="r">'+(pays[i]?'◎ 🪙'+pays[i]+'枚':'×')+'</span></div>';}
h+='<div class="odb-tot">'+(ok?'🪙 <b>'+fmt(tot)+'</b>枚 もらった!':'ざんねん…<br>また つぎの レースで')+'</div>';}
else h+='<div class="odb-tot" style="font-size:18px">見るだけの レースでした</div>';
if(st.fav>=0)h+='<p style="text-align:center;font-size:14px">★ 応援中: '+im(st.fav,22)+RUN[st.fav].n+'(勝った数 '+(st.favWins[st.fav]|0)+')'+ribbon(st.favWins[st.fav]|0)+'</p>';
h+='<div style="text-align:center;margin-top:8px"><button data-nx="1" style="font-size:18px;padding:8px 22px">つぎの レースへ</button></div>';
var md=openModal(h,ok?(tot>=10*totBet()?'rb':'win'):'',true);
if(ok){snd('coin');later(0.15,function(){snd('coin');});if(tot>=10*totBet()){snd('win');see('bigwin');}}
}
var RIB=[[1,'貝の リボン','#f6d0c0'],[3,'青い リボン','#4a9aff'],[10,'緑の リボン','#3ac06a'],[30,'赤い リボン','#ff4a4a'],[100,'金の リボン','#ffd24a']];
function ribbon(n){var s='',i;for(i=0;i<RIB.length;i++)if(n>=RIB[i][0])s+='<span title="'+RIB[i][1]+'" style="color:'+RIB[i][2]+';font-size:18px">🎀</span>';return s;}
function nextRace(){closeModal();endHap({});ciEl.style.display='none';tickets=[];sel=[];phase='card';pend=0;paid=true;newCard();cut('card');renderPan();rbRender();drawRank();}
// ---------- カメラ(遠く・追いかけ・ゴール前 を 切りかえ) ----------
var CP=new THREE.Vector3(),CT=new THREE.Vector3(),GP=new THREE.Vector3(),GT=new THREE.Vector3();
function cut(m){camMode=m;camT=0;camGoal();CP.copy(GP);CT.copy(GT);}
function camGoal(){
var i,mid=0,lead=-9,o;for(i=0;i<NR;i++){mid+=RN[i].x;lead=Math.max(lead,RN[i].x);}mid/=NR;var por=W<H;
if(camMode==='card'){GP.set(por?13.5:11,por?3.6:3,(por?8.5:7)+Math.sin(now*0.15)*1.5);GT.set(2.5,0.9,-0.5);}
else if(camMode==='gate'){GP.set(-13,5.5,Math.sin(now*0.4)*3);GT.set(4,0.4,0);}
else if(camMode==='chase'){GP.set(mid-(por?15:12),por?7:5.5,2.5);GT.set(lead+6,0.3,0);}
else if(camMode==='wide'){GP.set(mid+1,por?15:12,por?-26:-21);GT.set(mid+4,0.5,3);}
else if(camMode==='side'){GP.set(lead-(por?6:3),por?5.6:3.4,por?14.5:9.6);GT.set(lead-1,0.6,-0.5);}
else if(camMode==='focus'&&focus>=0){o=RN[focus];var fz=Math.min(por?13:9.6,o.z+(por?8.5:6)),fd=Math.max(0,o.z+(por?8.5:7.5)-fz);GP.set(o.x+(por?5.5:4.5)+fd*0.7,(por?3.4:2.6)+fd*0.45+o.gy*0.5,fz);GT.set(o.x+0.8,0.8+o.gy*0.6,o.z);}
else if(camMode==='finish'){GP.set(L+(por?16:13),por?7:3.5,3);GT.set(L-10,por?-0.6:0.4,0);}
else if(camMode==='photo'){GP.set(L+1.2,4.2,9.6);GT.set(L-0.3,0.4,-1.5);}
else if(camMode==='hap'){if(PL&&PL.hap&&PL.hap.k==='kujira'){GP.set(HAP.x-14,por?5.5:4.5,por?9:7);GT.set(HAP.x,2.5,-30);}else{GP.set(HAP.x-(por?9:7),por?5:4,por?13:10);GT.set(GULL.position.x,Math.max(1,GULL.position.y*0.6),GULL.position.z*0.5);}}
else if(camMode==='win'){o=RN[ORD[0]];var a=camT*0.35+0.5,rw=por?7.5:6.5;var wz=o.z+Math.sin(a)*rw;GP.set(o.x+Math.cos(a)*rw+Math.max(0,wz-9.6)*0.8,2.6+Math.max(0,wz-9.6)*0.4,Math.min(9.6,wz));GT.set(o.x,1.2,o.z);}
}
function director(){
if(phase==='race'){var want;
if(focusT>0&&focus>=0)want='focus';else if(slow<1)want='photo';else if(leadX>L*0.8)want='finish';else if(HAP.camT>0)want=HAP.cm;
else{var c=rt%22;want=c<4?'chase':c<9?'wide':c<14?'chase':c<18?'side':'wide';if(rt<4)want='chase';}
if(want!==camMode&&!(camMode==='win'))cut(want);}
}
// ---------- まいフレーム ----------
function animRunner(o,d,t){
var k=o.k,B=o.B,P=o.P,sp=Math.min(3,Math.abs(o.v)/3.3),ge=o.ge,gk=ge?ge.g.k:'',e=ge?ge.e:0,ph;
o.ph+=d*(4+sp*8);ph=o.ph;var racing=phase==='race'||phase==='photo';if(!racing&&!o.pose)sp=0.15;
o.G.position.set(o.x,o.y,o.z);B.rotation.x=0;B.rotation.z=0;o.G.rotation.y=0;o.G.visible=true;var by=0;
if(k==='kame'){var nap=gk==='nap';B.position.y=0.45+(nap?0:Math.abs(Math.sin(ph))*0.08*sp);for(var s=0;s<4;s++)P.fl[s].rotation.y=nap?0:Math.sin(ph+s*PI/2)*0.7*Math.max(0.2,sp);
P.head.position.x=nap?0.62:0.95;P.eye[0].scale.y=P.eye[1].scale.y=nap?P.eyeY*0.2:P.eyeY;if(nap)B.rotation.z=Math.sin(t*1.5)*0.05;}
else if(k==='tako'){B.position.y=0.45+Math.abs(Math.sin(ph))*0.25*sp;B.scale.set(1+Math.sin(ph*2)*0.05,1-Math.sin(ph*2)*0.05,1);for(s=0;s<8;s++)P.legs[s].rotation.z=Math.sin(ph*2+s)*0.5;
var inv=gk==='ink';o.G.visible=!(inv&&e>0.25);if(o.ink){for(s=0;s<8;s++){var spr=o.ink[s];if(inv||o.inkT>0){spr.visible=true;var a2=s*0.8+t*0.6,rr2=0.4+e*0.9+s*0.06;spr.position.set(o.x+Math.cos(a2)*rr2*0.6,0.8+Math.sin(s*1.7+t*2)*0.5+s*0.12,o.z+Math.sin(a2)*rr2*0.6);var sc=0.9+e*1.2;spr.scale.set(sc,sc,1);spr.material.opacity=0.8*Math.max(0,inv?e:o.inkT);}else spr.visible=false;}
if(inv)o.inkT=0.6;else o.inkT=Math.max(0,(o.inkT||0)-d);}}
else if(k==='iruka'){var hop=Math.abs(Math.sin(ph*0.5))*0.9*Math.min(1,sp+0.1);by=hop+(o.gy||0);B.position.y=0.6;B.rotation.z=Math.cos(ph*0.5)*0.35*Math.sign(Math.sin(ph*0.5))*Math.min(1,sp+0.1)+(gk==='jump'?Math.cos(ge.f*PI)*0.6:0);P.tail.rotation.y=Math.sin(ph*2)*0.4;
if(gk==='jump'){B.rotation.x=ge.f*TAU;}}
else if(k==='tatsu'){B.position.y=0.15+Math.sin(ph*0.8)*0.18;B.rotation.z=-0.12*sp+Math.sin(ph*0.8)*0.06;if(gk==='spin')o.G.rotation.y=ge.f*TAU*3;}
else if(k==='pen'){var sl=gk==='slide';if(sl){B.rotation.z=-PI/2*Math.min(1,e*3);B.position.y=0.55*Math.min(1,e*3);for(s=0;s<2;s++)P.fl[s].rotation.x=(s?-1:1)*1.2;}
else{B.position.y=Math.abs(Math.sin(ph))*0.06;B.rotation.x=Math.sin(ph)*0.2*Math.max(0.3,sp);for(s=0;s<2;s++)P.fl[s].rotation.x=(s?-1:1)*(0.3+Math.abs(Math.sin(ph*2))*0.5*sp);}
if(o.lines){for(s=0;s<4;s++){var ln=o.lines[s];ln.visible=sl;if(sl){ln.position.set(o.x-2-s*0.4,0.4+s*0.25,o.z+(s-1.5)*0.35);ln.rotation.x=-0.3;}}o.lm.opacity=sl?e*0.9:0;}
if(o.iceT>0){o.iceT-=d;o.ice.material.opacity=Math.min(0.85,o.iceT*0.4);if(o.iceT<=0)o.ice.visible=false;}}
else{B.position.y=0.4+Math.abs(Math.sin(ph*1.5))*0.06;for(s=0;s<6;s++)P.lg[s].rotation.x=Math.sin(ph*2+s*1.3)*0.5*Math.max(0.2,sp);P.cl[0].rotation.z=Math.sin(ph)*0.3;P.cl[1].rotation.z=-Math.sin(ph)*0.3;B.rotation.y=gk==='lost'?Math.sin(t*6)*0.5:0;}
// かちポーズ
if(o.pose){o.poseT+=d;var q=o.poseT;by+=Math.abs(Math.sin(q*4))*1.2*Math.max(0,1-q/4)+0.2;
if(k==='kame')B.rotation.z=Math.sin(q*6)*0.25;else if(k==='tako'){for(s=0;s<8;s++)P.legs[s].rotation.z=-0.9+Math.sin(q*10+s)*0.5;}
else if(k==='iruka'){B.rotation.z=q*3;}else if(k==='tatsu'){o.G.rotation.y=q*8;}else if(k==='pen'){for(s=0;s<2;s++)P.fl[s].rotation.x=(s?-1:1)*(1.2+Math.sin(q*16)*0.6);}
else{P.cl[0].rotation.z=1.2+Math.sin(q*10)*0.4;P.cl[1].rotation.z=-1.2-Math.sin(q*10)*0.4;}
if(TROPHY.visible&&o.i===ORD[0]){TROPHY.position.set(o.x,by+(k==='tatsu'?2.4:2.1)+Math.sin(q*3)*0.1,o.z);TROPHY.rotation.y=q*2;}}
by+=waveLift(o);o.G.position.y=by;o.sh.position.y=0.03-by;o.sh.material.opacity=Math.max(0.05,0.25-by*0.06);
o.em.position.set(o.x,by+(k==='tatsu'?3.6:3),o.z);if(o.em.visible){var eds=cam.position.distanceTo(o.em.position),es=Math.max(0.9,Math.min(1.9,eds*0.1));o.em.scale.set(es*2,es,1);}if(o.emT>0){o.emT-=d;if(o.emT<=0)o.em.visible=false;}
// しぶき
if(racing&&sp>0.3&&!o.done&&R()<d*12*Math.min(2,sp))emit(SPL,o.x-0.8,0.2,o.z+(R()-0.5)*0.8,-1-R()*2,2+R()*2.5,(R()-0.5)*1.5,0.5+R()*0.3);
if(k==='iruka'&&o.gy>0.3&&R()<d*10)emit(SPL,o.x,0.1,o.z,(R()-0.5)*3,3+R()*2,(R()-0.5)*3,0.6);
}
function animCrowd(d,t){
var i,ex=phase==='race'?(leadX>L*0.75?1:0.4):phase==='result'||phase==='photo'?0.3:0.1,top2=-1,top1=-1;
if((phase==='race'||phase==='photo')&&PL){var oo=curOrder();top1=oo[0];top2=oo[1];}
for(i=0;i<NC;i++){var c=CROWD[i],j=0,lean=0,sy=1;
if(c.cheer>0){j=Math.abs(Math.sin(t*7+c.ph))*0.7;}else if(c.cheer<0){sy=0.86;lean=0.25;j=0;}
else{var mineR=support[i]===top1||support[i]===top2;j=Math.abs(Math.sin(t*(mineR?8:3)+c.ph))*(mineR?ex*0.7:0.06);}
CM.position.set(c.x,c.y+j,c.z);CM.rotation.set(-lean,0,0);CM.scale.set(1,sy,1);CM.updateMatrix();CB.setMatrixAt(i,CM.matrix);
CM.position.set(c.x,c.y+j+0.9*sy+0.25,c.z-lean*0.3);CM.scale.set(1,1,1);CM.rotation.set(0,0,0);CM.updateMatrix();CH.setMatrixAt(i,CM.matrix);
if(c.fl>=0){CM.position.set(c.x+0.25,c.y+j+1.6,c.z);CM.rotation.set(0,Math.sin(t*(c.cheer>0||j>0.2?9:2)+c.ph)*0.7-0.4,0);CM.updateMatrix();CF.setMatrixAt(c.fl,CM.matrix);}}
CB.instanceMatrix.needsUpdate=true;CH.instanceMatrix.needsUpdate=true;CF.instanceMatrix.needsUpdate=true;
var fon=(phase==='race'&&leadX>L*0.82)||postT>0;if(fon&&R()<d*14){for(i=0;i<FLS.length;i++)if(FLS[i].t<=0){var cc2=CROWD[Math.floor(R()*NC)];FLS[i].t=0.14;FLS[i].s.visible=true;FLS[i].s.position.set(cc2.x+0.3,cc2.y+1.6,cc2.z-0.3);var fz2=1.2+R()*1.4;FLS[i].s.scale.set(fz2,fz2,1);break;}}
for(i=0;i<FLS.length;i++)if(FLS[i].t>0){FLS[i].t-=d;if(FLS[i].t<=0)FLS[i].s.visible=false;}
for(i=0;i<CBS.length;i++){var b=CBS[i];if(b.t>0){b.t-=d;b.s.position.y+=d*0.6;b.s.material.opacity=Math.min(1,b.t*1.5);if(b.t<=0)b.s.visible=false;}}
}
var lastMs=0,qT=0,qN=0,FR=0;
function tick(dt){
if(dead)return;var t0=performance.now();
var dt0=Math.min(0.1,dt||0.016),g=Math.min(0.05,dt||0.016)*SPD,i;
var d=g*(phase==='card'||phase==='result'?1:ffw);
now+=d;
for(i=0;i<timers.length;i++)if(now>=timers[i].at){var f=timers[i].fn;timers.splice(i,1);i--;f();if(dead)return;}
if(phase==='race'){var dr=d*slow;stepRace(dr);if(focusT>0){focusT-=d;if(focusT<=0)focus=-1;}
if(postT>0){postT-=d;if(postT<=0)showResult();}
director();}
else if(phase==='photo'){photoT-=d;if(photoT<=0)photoEnd();}
else if(phase==='pre'){if(now>0){for(i=0;i<DOORS.length;i++)DOORS[i].rotation.y=0;}}
if(phase==='race'&&rt<1.2)for(i=0;i<DOORS.length;i++)DOORS[i].rotation.y=Math.min(1.5,rt*4);
if(phase!=='photo'){camT+=d;for(i=0;i<NR;i++)animRunner(RN[i],phase==='race'?d*slow:d,now);
animCrowd(d,now);stepPool(SPL,d*slow,7,0);stepPool(CONF,d,2.2,1.2);stepPool(FW,d,1.5,1.4);
if(WT)WT.offset.x-=d*0.03;if(ST){ST.offset.x+=d*0.004;ST.offset.y+=d*0.002;}
for(i=0;i<3;i++)if(BEAMS[i].visible&&ORD){var o=RN[ORD[0]],ca=Math.atan2(cam.position.z-o.z,cam.position.x-o.x)+PI+(i-1)*0.7+Math.sin(now*0.9+i)*0.2;BEAMS[i].position.set(o.x+Math.cos(ca)*3.2,7,o.z+Math.sin(ca)*3.2);BEAMS[i].rotation.set(Math.sin(now+i)*0.15,0,Math.cos(now*1.3+i)*0.15);BEAMS[i].material.opacity=Math.min(0.2,BEAMS[i].material.opacity+d*0.3);}
camGoal();var kf=camMode==='win'||camMode==='card'?1-Math.exp(-d*2):1-Math.exp(-d*5);CP.lerp(GP,kf);CT.lerp(GT,kf);
for(i=0;i<NR;i++){var bdd=RN[i].bd,ds=cam.position.distanceTo(RN[i].G.position),bs=Math.max(0.35,Math.min(2.4,ds*0.055));bdd.scale.set(bs,bs,1);}
cam.position.copy(CP);if(shk>0){shk=Math.max(0,shk-d*1.5);cam.position.x+=(R()-0.5)*shk;cam.position.y+=(R()-0.5)*shk;}cam.lookAt(CT);
scrT-=d;if(scrT<=0){scrT=phase==='race'?0.25:1.5;drawRank();}
if(renderer)renderer.render(scene,cam);}
if(flA>0){flA=Math.max(0,flA-dt0*2.5);flEl.style.opacity=flA.toFixed(2);}
FR++;lastMs=performance.now()-t0;
if(!lowQ&&renderer){qT+=dt0;qN++;if(qT>3){if(qT/qN>0.027&&DPR>1.2){lowQ=true;DPR=1;renderer.setPixelRatio(1);resize();}qT=0;qN=0;}}
}
// ---------- 画面の 大きさ ----------
function layout(){var side=W>H*1.15&&W>700;pan.className='odb-pan'+(side?' side':'');scr.style.right=side&&phase==='card'?'368px':'6px';}
function resize(){if(dead)return;W=Math.max(1,root.clientWidth);H=Math.max(1,root.clientHeight);if(renderer)renderer.setSize(W,H);cam.aspect=W/H;cam.fov=W<H?68:46;layout();vo();if(renderer&&phase==='photo')renderer.render(scene,cam);}
// 見えている所(上の帯と 下の板の あいだ)の まん中に 舞台が 来るように ずらす
function vo(){if(dead)return;var top=scr.offsetTop+scr.offsetHeight,bot=H,side=pan.className.indexOf('side')>=0,ox=0,oy;
if(phase==='card'&&pan.style.display!=='none'){if(side)ox=pan.offsetWidth/2;else bot=pan.offsetTop;}oy=H/2-(top+bot)/2;
if(Math.abs(oy)>1||ox)cam.setViewOffset(W,H,ox,oy,W,H);else cam.clearViewOffset();cam.updateProjectionMatrix();}
// 画面を タップ → はやく
function onTap(e){if(phase==='pre'||phase==='race'||phase==='photo'){ffw=ffw>1?1:3;rbRender();}}
if(renderer)on(renderer.domElement,'click',onTap);
// ---------- ウィンドウ(遊び方・記録・結果) ----------
var modal=null;
function openModal(h,cls,noX){closeModal();modal=el('div','odb-md');var s=el('div','odb-sh'+(cls?' '+cls:''),modal,(noX?'':'<button class="odb-x" data-x="1">とじる</button>')+h);
modal.onclick=function(e){var t=e.target;if(t.getAttribute('data-x')){sfx('click');closeModal();}else if(t.getAttribute('data-nx')){sfx('click');nextRace();}else if(t.getAttribute('data-fv')!==null&&t.getAttribute('data-fv')!==''||t.parentNode&&t.parentNode.getAttribute&&t.parentNode.getAttribute('data-fv')){var b=t.getAttribute('data-fv')!==null?t:t.parentNode;var v=+b.getAttribute('data-fv');st.fav=st.fav===v?-1:v;save();snd('chime');openRec();renderPan();}};
return s;}
function closeModal(){if(modal&&modal.parentNode)modal.parentNode.removeChild(modal);modal=null;}
function openHelp(){
openModal('<h2>潮騒ダービー の 遊び方</h2><p>浅瀬の コースを 海の生きもの 6匹が 走ります。<b>どの子が 勝つか</b> 券を 買って 応援しよう。島のみんなも 同じ レースを 見ています。</p>'+
'<h3>券の 種類</h3><p>・<b>1着を あてる</b>: えらんだ 1匹が 1着なら 当たり。<br>・<b>1着・2着 順番どおり</b>: 1着と 2着を 順番まで あてる。むずかしいぶん 倍率が 高い。<br>・<b>1着・2着 どちらでも</b>: 1着と 2着の 2匹を あてる(順番は どちらでも)。</p>'+
'<p>1枚の 券は <b>1〜30枚</b>。1レースで <b>5枚</b>まで 券を 買えます。当たると <b>かけた枚数 × 倍率</b> の メダル(はしたは くじで 1枚に なることも)。</p>'+
'<h3>倍率と くじ</h3><p>倍率は レースごとに かわります。<b>倍率が 低い子ほど 勝ちやすく</b>、高い子ほど めったに 勝ちません。<br>順位は <b>スタートの 前に くじで 決まっています</b>。昼寝・墨・とびすぎ・氷すべり などの 場面は 結果に 合わせた 演出で、勝ち負けは かわりません。<b>つぎの レースの ことは わかりません。</b></p>'+
'<h3>おもしろ場面</h3><p>カメ吉の 昼寝(でも 勝つことも)・タコすけの 墨・キララの とびすぎ・タツノンの くるくる・ペン太の 氷すべり・カニ蔵の 迷子。ゴール前で ならぶと <b>スロー</b> と <b>写真判定</b>!</p>'+
'<h3>島の ハプニング</h3><p>ときどき カモメの 乱入・大波・沖の クジラ が 起きます。見て たのしむ ものなので、順位は かわりません。</p>'+
'<h3>そのほか</h3><p>・画面を タップ(または ▶▶)で はやく、⏭ で とばせます。<br>・ときどき <b>大レース「潮騒カップ」</b>。見た目が 豪華に なるだけで、倍率の 決まりは 同じです。<br>・「記録」で お気に入りの 1匹を <b>応援登録</b>。その子が 勝つと 勝った数と リボン(記念)が ふえます。<br>・ながく遊ぶと、かけた メダル 100枚につき 平均で およそ 95枚が もどるように 作ってあります(どの券でも 同じ)。へることの ほうが 多いです。</p>'+
'<p class="odb-note">メダルは 本物のお金では ありません。お金で買えず、換金も できません。人に わたすことも できません。遊びすぎに 気をつけてね。</p>');}
var SEEN=[['g_nap','カメ吉の 昼寝'],['napwin','昼寝したのに 1着'],['g_ink','タコすけの 墨'],['g_jump','キララの とびすぎ'],['g_spin','タツノンの くるくる'],['g_slide','ペン太の 氷すべり'],['g_lost','カニ蔵の 迷子'],['photo','写真判定'],['come','うしろからの 大逆転'],['upset','人気のない子が 1着'],['bigwin','大きな 当たり'],['buchi','ぶっちぎりの 1着'],['h_kamome','カモメの 乱入'],['h_nami','大波 ざぶーん'],['h_kujira','沖の クジラ']];
function openRec(){
var i,h='<h2>記録と 応援登録</h2><h3>応援する 子を えらぶ(1匹)</h3><div class="odb-fv">';
for(i=0;i<NR;i++)h+='<button data-fv="'+i+'" class="'+(st.fav===i?'on':'')+'">'+im(i)+RUN[i].n+(st.fav===i?' ★':'')+'</button>';
h+='</div>';if(st.fav>=0)h+='<p>★ '+RUN[st.fav].n+'('+RUN[st.fav].tag+')<br>応援してから 勝った数 <b>'+(st.favWins[st.fav]|0)+'</b> '+ribbon(st.favWins[st.fav]|0)+'</p>';
h+='<p style="font-size:14px">リボン: 1勝 貝・3勝 青・10勝 緑・30勝 赤・100勝 金(記念の しるしです)</p>';
h+='<h3>あなたの 記録</h3><div class="odb-g"><div>見た レース <b>'+fmt(st.races)+'</b></div><div>買った 券 <b>'+fmt(st.tks)+'</b>枚</div><div>当たった レース <b>'+fmt(st.hits)+'</b></div><div>1レースの いちばん多い 当たり <b>'+fmt(st.best)+'</b>枚</div><div>当てた いちばん高い 倍率 <b>×'+(st.bestOdds||0).toFixed(1)+'</b></div></div>';
h+='<h3>見た おもしろ場面</h3><div class="odb-g">';for(i=0;i<SEEN.length;i++){var n=st.seen[SEEN[i][0]]|0;h+='<div'+(n?'':' class="no"')+'>'+(n?SEEN[i][1]+' '+n+'回':'？？？')+'</div>';}
h+='</div><p class="odb-note">記録や リボンを 集めても メダルや 品物は もらえません。この端末の中だけの 記念です。</p>';
openModal(h);}
// ---------- 片づけ ----------
function destroy(){
if(dead)return;
try{if(!paid&&pend>0)ctx.pay(pend,'潮騒ダービー');paid=true;save();}catch(e){}
dead=true;timers=[];
for(var k=0;k<LS.length;k++)LS[k][0].removeEventListener(LS[k][1],LS[k][2],LS[k][3]);
closeModal();try{if(AU.o)AU.o.disconnect();}catch(e){}
if(scene){scene.traverse(function(o){if(o.geometry)o.geometry.dispose();if(o.material){var ms=o.material.length?o.material:[o.material];for(var j=0;j<ms.length;j++){if(ms[j].map)ms[j].map.dispose();ms[j].dispose();}}});if(scene.background&&scene.background.dispose)scene.background.dispose();}
GS.dispose();GC.dispose();GK.dispose();GTO.dispose();try{var bk;for(bk in BT)BT[bk].dispose();for(bk=0;bk<CBT.length;bk++)CBT[bk].dispose();}catch(e){}
if(renderer){renderer.dispose();try{renderer.forceContextLoss();}catch(e){}}
if(wrap.parentNode)wrap.parentNode.removeChild(wrap);
scene=renderer=null;
}
// ---------- はじめ ----------
newCard();resize();cut('card');renderPan();rbRender();drawRank();
var G={
tick:tick,resize:resize,destroy:destroy,
// 試し用: __G.force('photo'|'nophoto'|'come'|'nap'|'ink'|'jump'|'spin'|'slide'|'lost'|'gags'|'win3'|'long'|'fav'|'big'(つぎの出走表)) くじの数(確率)は かえない
force:function(k){force=k||'';if(k==='big'&&phase==='card'){newCard();force='';renderPan();drawRank();}},
speed:function(k){SPD=k||1;},start:function(){startRace();},next:function(){nextRace();},tap:function(){onTap();},skip:function(){ffw=12;},help:openHelp,rec:openRec,
dbg:function(){return{BEAMS:BEAMS,CONF:CONF,FW:FW,SPL:SPL,TROPHY:TROPHY,cam:cam,scene:scene};},
bet:function(t,a,b,n){if(phase!=='card'||tickets.length>=MAXTK)return false;tickets.push({t:t,a:a,b:t==='win'?-1:b,n:n||1});renderPan();return true;},
state:function(){return{phase:phase,rt:Math.round(rt*100)/100,slow:slow,cam:camMode,ffw:ffw,ord:ORD,photo:PL?PL.photo:null,come:PL?PL.come:null,gags:PL?PL.gags.map(function(g){return g.k+'@'+g.r+(g.on?'+':'')}):[],
pend:pend,paid:paid,tickets:tickets.length,big:C?C.big:false,odds:C?C.win:null,lead:Math.round(leadX*10)/10,ms:Math.round(lastMs*100)/100,lowQ:lowQ,dpr:DPR,fin:finList.slice(),medals:ctx.medals(),frames:FR};}
};
return G;
}
derby.title='潮騒ダービー(レース)';
derby.M={sim:sim,decide:decide,plan:plan,card:card,payOf:payOf};
GAMES.derby=derby;
})();
