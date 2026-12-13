/* オブラ・エテルナ メダルの大広間 ── スロット「地中海の宝箱」(2026-12-05)
   ノブさん「かなり本格的に。最新の人気のアプリを調べて。オブラ・エテルナのイメージを大事に」
   型: 5リール×3段・20ライン(Wolf Gold・Le Pharaoh などのホールド&スピン型 + Gates of Olympus 型の倍率フリースピン)。
   当たりは回した瞬間にくじで決まる。止めボタンは見せ方だけ(腕前で変わらない)。もどる割合は 約96%(下の sim で確認)。
   決まり: docs/medal_dai.md・docs/medal_kimari.md(メダルはお金と関係ない・「次は当たりそう」と言わない) */
(function(){
'use strict';
var GAMES=window.OBRA_casino_games=window.OBRA_casino_games||{};
var TAU=Math.PI*2;
// ================= くじ(数字だけ。見た目と別) =================
var NS=11,S7=0,TOW=1,SHIP=2,TILE=3,CRY=4,GRP=5,LEM=6,ORG=7,WILD=8,SCAT=9,COIN=10;
// 3つ・4つ・5つの当たり(3枚入れたときのメダル。6枚なら2倍・15枚なら5倍)
var PAY=[[150,400,1500],[15,50,150],[10,30,100],[6,20,60],[5,15,50],[3,8,25],[2,4,12],[1,3,10]];
var SCPAY=[0,0,0,2,5,25];// 宝箱(入れた枚数の何倍)
var LINES=[[1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],[0,0,1,0,0],[2,2,1,2,2],[1,2,2,2,1],[1,0,0,0,1],[1,0,1,0,1],
[1,2,1,2,1],[0,1,0,1,0],[2,1,2,1,2],[1,1,0,1,1],[1,1,2,1,1],[0,1,1,1,0],[2,1,1,1,2],[0,2,0,2,0],[2,0,2,0,2],[0,2,2,2,0]];
//        7 塔 船 タ 水 ぶ レ オ W S C   (リールの帯に入っている数)
var BC=[[1,3,4,5,6,8,9,10,0,1,5],[1,3,4,5,6,8,9,11,1,2,5],[2,3,4,5,6,8,9,11,1,2,5],[2,3,4,5,6,8,9,11,1,2,5],[2,3,4,5,6,8,9,10,0,2,5]];
var FC=[[1,3,4,5,6,8,9,10,0,1,0],[1,3,4,5,6,8,9,10,1,2,0],[2,3,4,5,6,8,9,10,1,2,0],[2,3,4,5,6,8,9,10,1,2,0],[2,3,4,5,6,8,9,10,0,2,0]];
// 貝のコインの値(入れた枚数の何倍)。k: 0ふつう 1ミニ 2マイナー 3メジャー 4島の大JP
var CVV=[1,2,3,5,8,10,20,50,200],CVK=[0,0,0,0,0,0,1,2,3],CVW=[43,28,14,8,4,3,2.5,0.6,0.08];
var HSP=0.045,JPP=1/1500,GRAND=1000,CEIL=300;
function mkRng(s){return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function mkStrip(cnt,seed){
var a=[],it=[],s,i,j,t,R=mkRng(seed),L,pass,bad,m;
for(s=0;s<NS;s++)for(i=0;i<cnt[s];i++){
if(s===COIN&&i+1<cnt[s]&&(i%3)<2){it.push([s,s]);i++;}else it.push([s]);
}
for(i=it.length-1;i>0;i--){j=Math.floor(R()*(i+1));t=it[i];it[i]=it[j];it[j]=t;}
for(i=0;i<it.length;i++)a=a.concat(it[i]);
L=a.length;
function near(k){return a[(k+1)%L]===SCAT||a[(k+2)%L]===SCAT||a[(k+L-1)%L]===SCAT||a[(k+L-2)%L]===SCAT;}
for(pass=0;pass<400;pass++){
bad=-1;
for(i=0;i<L;i++)if(a[i]===SCAT&&near(i)){bad=i;break;}
if(bad<0)break;
j=Math.floor(R()*L);
if(a[j]!==SCAT&&!near(j)){m=a[j];a[j]=SCAT;a[bad]=m;}
}
return a;
}
var BS=[],FS=[],q;
for(q=0;q<5;q++){BS.push(mkStrip(BC[q],77+q*31));FS.push(mkStrip(FC[q],901+q*17));}
function drawGrid(st,R){
var g=[],c,L,p;
for(c=0;c<5;c++){L=st[c].length;p=Math.floor(R()*L);g.push([st[c][p],st[c][(p+1)%L],st[c][(p+2)%L]]);}
return g;
}
function coinVal(R){
var tot=0,i,x;
for(i=0;i<CVW.length;i++)tot+=CVW[i];
x=R()*tot;
for(i=0;i<CVW.length;i++){x-=CVW[i];if(x<0)break;}
if(i>=CVW.length)i=0;
return{v:CVV[i],k:CVK[i]};
}
function evalGrid(g){
var out={lines:[],win:0,sc:0,coins:0,seven:false},l,c,r,s,n,ln,x;
for(c=0;c<5;c++)for(r=0;r<3;r++){if(g[c][r]===SCAT)out.sc++;if(g[c][r]===COIN)out.coins++;}
for(l=0;l<20;l++){
ln=LINES[l];s=g[0][ln[0]];
if(s>ORG)continue;
for(n=1;n<5;n++){x=g[n][ln[n]];if(x!==s&&x!==WILD)break;}
if(n>=3){out.lines.push({l:l,s:s,n:n,u:PAY[s][n-3]});out.win+=PAY[s][n-3];if(s===S7)out.seven=true;}
}
return out;
}
function pick(R,a,n){a=a.slice();var i,j,t;for(i=a.length-1;i>0;i--){j=Math.floor(R()*(i+1));t=a[i];a[i]=a[j];a[j]=t;}return a.slice(0,n);}
// 試し用・天井用に、盤の形を作る
function shape(g,force,R){
var c,r,k,n,cells;
if(force==='free'||force==='tease'){
for(c=0;c<5;c++)for(r=0;r<3;r++)if(g[c][r]===SCAT)g[c][r]=LEM;
cells=force==='free'?pick(R,[0,1,2,3,4],3):[0,2];
for(k=0;k<cells.length;k++)g[cells[k]][Math.floor(R()*3)]=SCAT;
}else if(force==='hold'||force==='grand'||force==='jp'){
n=0;
for(c=0;c<5;c++)for(r=0;r<3;r++)if(g[c][r]===COIN)n++;
while(n<(force==='hold'?6:9)){c=Math.floor(R()*5);r=Math.floor(R()*3);if(g[c][r]!==COIN){g[c][r]=COIN;n++;}}
}else if(force==='seven'){g[0][1]=S7;g[1][1]=S7;g[2][1]=S7;g[3][1]=LEM;}
else if(force==='big'){for(c=0;c<4;c++){g[c][1]=TOW;g[c][0]=SHIP;}g[4][1]=GRP;g[4][0]=ORG;}
else if(force==='mega'){for(c=0;c<5;c++)for(r=0;r<3;r++)g[c][r]=(c>0&&c<4&&r===1)?WILD:S7;}
else if(force==='win'){g[0][1]=GRP;g[1][1]=GRP;g[2][1]=WILD;g[3][1]=LEM;}
}
function decideBase(R,since,force){
var g=drawGrid(BS,R),ev,cv={},c,r,ceil=false,roll;
if(force)shape(g,force,R);
ev=evalGrid(g);
if(!force&&since>=CEIL-1&&!(ev.sc>=3||ev.coins>=6||ev.seven)){
roll=R();ceil=true;
shape(g,roll<0.45?'free':roll<0.85?'hold':'seven',R);
ev=evalGrid(g);
}
for(c=0;c<5;c++)for(r=0;r<3;r++)if(g[c][r]===COIN)cv[c*3+r]=coinVal(R);
return{g:g,cv:cv,ev:ev,fs:ev.sc>=3,hs:ev.coins>=6,seven:ev.seven,ceil:ceil};
}
function decideFree(R,force){var g=drawGrid(FS,R);if(force)shape(g,force,R);return{g:g,cv:{},ev:evalGrid(g)};}
// ホールド&スピンの1回分。cells[i] = null か {v,k}
function hsStep(cells,R,force,jpDone){
var add=[],emp=[],i,e;
for(i=0;i<15;i++)if(!cells[i])emp.push(i);
if(force==='jp'&&!jpDone&&emp.length){i=emp[Math.floor(R()*emp.length)];cells[i]={v:0,k:4};add.push(i);jpDone=true;}
for(e=0;e<emp.length;e++){
i=emp[e];if(cells[i])continue;
if(force==='grand'||R()<HSP){if(!jpDone&&R()<JPP){cells[i]={v:0,k:4};jpDone=true;}else cells[i]=coinVal(R);add.push(i);}
}
return add;
}
function full(cells){for(var i=0;i<15;i++)if(!cells[i])return false;return true;}
function hasJp(cells){for(var i=0;i<15;i++)if(cells[i]&&cells[i].k===4)return true;return false;}
function spinWin(ev,bet){return ev.win*bet/3+(ev.sc>=3?SCPAY[Math.min(5,ev.sc)]*bet:0);}
// 数字だけで n 回まわして、もどる割合を確かめる(3枚入れ。島の大JP は jpAssume 枚として別に数える)
function sim(n,jpAssume){
var R=Math.random,i,k,res,since=0,bet=3,out=0,inn=0,hit=0,nfs=0,nhs=0,n7=0,nce=0,nG=0,nJ=0,
pB=0,pF=0,pH=0,pJ=0,fr,left,mult,w,cells,add,resp,tot,big=0;
jpAssume=jpAssume||1500;
for(i=0;i<n;i++){
inn+=bet;res=decideBase(R,since,'');
w=spinWin(res.ev,bet);pB+=w;out+=w;tot=w;if(w>0)hit++;
if(res.ceil)nce++;
if(res.fs||res.hs||res.seven)since=0;else since++;
if(res.seven)n7++;
if(res.fs){
nfs++;left=10;mult=1;
while(left>0){
left--;fr=decideFree(R,'');
w=spinWin(fr.ev,bet);if(w>0){w*=mult;mult++;}
if(fr.ev.sc>=3)left+=5;
pF+=w;out+=w;tot+=w;
}
}
if(res.hs){
nhs++;cells=[];resp=3;
for(k=0;k<15;k++)cells.push(res.cv[k]||null);
while(resp>0){add=hsStep(cells,R,'',hasJp(cells));resp=add.length?3:resp-1;if(full(cells))break;}
w=0;
for(k=0;k<15;k++)if(cells[k]){if(cells[k].k===4){pJ+=jpAssume;nJ++;}else w+=cells[k].v*bet;}
if(full(cells)){w+=GRAND*bet;nG++;}
pH+=w;out+=w;tot+=w;
}
if(tot>=10*bet)big++;
}
function r4(x){return Math.round(x*10000)/10000;}
return{spins:n,rtp:r4(out/inn),rtpWithJp:r4((out+pJ)/inn),hit:r4(hit/n),base:r4(pB/inn),free:r4(pF/inn),hold:r4(pH/inn),jp:r4(pJ/inn),
fsEvery:Math.round(n/Math.max(1,nfs)),hsEvery:Math.round(n/Math.max(1,nhs)),sevenEvery:Math.round(n/Math.max(1,n7)),
ceilEvery:Math.round(n/Math.max(1,nce)),bigEvery:Math.round(n/Math.max(1,big)),grand:nG,jpHits:nJ};
}

// ================= 絵(前もって別の canvas に描いて使い回す) =================
var GOLD=[0,'#fff4c8',0.3,'#f5d06a',0.55,'#c8952f',0.8,'#8a5f17',1,'#f0cc6a'];
var MIN='"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif',SANS='"Hiragino Sans","Noto Sans JP",system-ui,sans-serif';
function mk(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;}
function LG(g,x0,y0,x1,y1,a){var r=g.createLinearGradient(x0,y0,x1,y1),i;for(i=0;i<a.length;i+=2)r.addColorStop(a[i],a[i+1]);return r;}
function RG(g,x0,y0,r0,x1,y1,r1,a){var r=g.createRadialGradient(x0,y0,r0,x1,y1,r1),i;for(i=0;i<a.length;i+=2)r.addColorStop(a[i],a[i+1]);return r;}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function circ(g,x,y,r){g.beginPath();g.arc(x,y,r,0,TAU);}
function poly(g,p,col){g.beginPath();g.moveTo(p[0],p[1]);for(var i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();if(col){g.fillStyle=col;g.fill();}}
function star(g,x,y,r,col){g.fillStyle=col;g.beginPath();g.moveTo(x,y-r);g.quadraticCurveTo(x,y,x+r,y);g.quadraticCurveTo(x,y,x,y+r);g.quadraticCurveTo(x,y,x-r,y);g.quadraticCurveTo(x,y,x,y-r);g.fill();}
function leaf(g,x,y,a,s){
g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);
g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(10,-12,26,0);g.quadraticCurveTo(10,12,0,0);
g.fillStyle=LG(g,0,-8,0,8,[0,'#8fdc6a',1,'#2f7a2a']);g.fill();
g.strokeStyle='rgba(20,60,20,.6)';g.lineWidth=1;g.beginPath();g.moveTo(1,0);g.lineTo(24,0);g.stroke();g.restore();
}
function medal(g,c0,c1){
g.save();g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=6;g.shadowOffsetY=2;
circ(g,50,50,45);g.fillStyle=RG(g,42,34,4,50,50,48,[0,c0,1,c1]);g.fill();g.restore();
g.lineWidth=5;g.strokeStyle=LG(g,0,4,0,96,GOLD);circ(g,50,50,44);g.stroke();
g.lineWidth=1;g.strokeStyle='rgba(255,236,180,.55)';circ(g,50,50,40.3);g.stroke();
}
function stars(g,n,seed,x0,y0,w,h,a){var R=mkRng(seed),i;for(i=0;i<n;i++){g.fillStyle='rgba(255,248,220,'+(a*(0.3+R()*0.7))+')';g.fillRect(x0+R()*w,y0+R()*h,0.9+R()*1.1,0.9+R()*1.1);}}
function glossTop(g,x,y,w,h){g.save();g.globalCompositeOperation='source-atop';g.fillStyle=LG(g,0,y,0,y+h,[0,'rgba(255,255,255,.45)',1,'rgba(255,255,255,0)']);g.fillRect(x,y,w,h);g.restore();}
function azTile(g,x,y,s,light){// アスレホの青いタイル(小)
g.fillStyle=light?'#f1ebdc':'#16245a';g.fillRect(x,y,s,s);
var b=light?'#1e4fa6':'rgba(120,170,255,.35)',h=s/2;
g.fillStyle=b;g.save();g.beginPath();g.rect(x,y,s,s);g.clip();
circ(g,x,y,s*0.3);g.fill();circ(g,x+s,y,s*0.3);g.fill();circ(g,x,y+s,s*0.3);g.fill();circ(g,x+s,y+s,s*0.3);g.fill();
g.beginPath();g.moveTo(x+h,y+s*0.14);g.quadraticCurveTo(x+h+s*0.1,y+h-s*0.1,x+s*0.86,y+h);g.quadraticCurveTo(x+h+s*0.1,y+h+s*0.1,x+h,y+s*0.86);
g.quadraticCurveTo(x+h-s*0.1,y+h+s*0.1,x+s*0.14,y+h);g.quadraticCurveTo(x+h-s*0.1,y+h-s*0.1,x+h,y+s*0.14);g.fill();
g.fillStyle=light?'#e6a93a':'rgba(240,200,110,.5)';circ(g,x+h,y+h,s*0.08);g.fill();g.restore();
}
var ART=[];
ART[S7]=function(g){
g.save();g.font='bold 94px Georgia,"Times New Roman",serif';g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round';
g.shadowColor='rgba(255,70,40,.8)';g.shadowBlur=14;g.lineWidth=11;g.strokeStyle='#2a0505';g.strokeText('7',51,86);g.shadowBlur=0;
g.lineWidth=5;g.strokeStyle=LG(g,0,12,0,88,GOLD);g.strokeText('7',51,86);
g.fillStyle=LG(g,0,16,0,86,[0,'#ffc2a0',0.22,'#ff4433',0.6,'#c3001c',1,'#5c0010']);g.fillText('7',51,86);
glossTop(g,0,10,100,34);g.restore();star(g,80,20,9,'#fff6d0');
};
ART[TOW]=function(g){// オブラの塔(木のタワー)
medal(g,'#30509e','#0a1438');g.save();circ(g,50,50,41.5);g.clip();
stars(g,18,5,10,8,80,50,1);
g.fillStyle=LG(g,0,70,0,100,[0,'#1f5f96',1,'#0a2244']);g.fillRect(0,74,100,30);
g.fillStyle='rgba(255,215,130,.35)';g.fillRect(47,76,6,20);
function xl(y){return 31+13*(80-y)/58;}
g.save();g.shadowColor='rgba(255,200,110,.6)';g.shadowBlur=10;
poly(g,[31,80,69,80,55,22,45,22],LG(g,31,0,69,0,[0,'#5a3214',0.42,'#d39553',0.55,'#eab271',1,'#4e2a10']));g.restore();
g.strokeStyle='rgba(60,30,10,.75)';g.lineWidth=1;
var ys=[80,66,52,38,22],i,a,b;
for(i=0;i<4;i++){a=ys[i];b=ys[i+1];g.beginPath();g.moveTo(xl(a),a);g.lineTo(100-xl(b),b);g.moveTo(100-xl(a),a);g.lineTo(xl(b),b);g.stroke();}
for(i=1;i<4;i++){a=ys[i];g.fillStyle=LG(g,0,a-2,0,a+2,GOLD);g.fillRect(xl(a)-4,a-1.8,100-2*xl(a)+8,3.6);}
g.fillStyle='#ffd97a';g.shadowColor='#ffcc55';g.shadowBlur=6;
for(i=0;i<4;i++){a=ys[i]-7;g.fillRect(48.5,a-2,3,4);}
g.shadowBlur=0;poly(g,[45,22,55,22,50,8],LG(g,44,0,56,0,GOLD));
g.fillStyle=RG(g,50,9,0,50,9,8,[0,'rgba(255,250,220,1)',1,'rgba(255,210,120,0)']);circ(g,50,9,8);g.fill();
g.restore();
};
ART[SHIP]=function(g){// 帆船
medal(g,'#3a62b4','#0b1a44');g.save();circ(g,50,50,41.5);g.clip();
stars(g,12,9,10,8,80,40,1);
g.fillStyle='#fff3c8';circ(g,72,26,7);g.fill();g.fillStyle='#2a4a9a';circ(g,75,24,6);g.fill();
g.fillStyle=LG(g,0,66,0,96,[0,'#2a70b4',1,'#0a2552']);g.fillRect(0,68,100,32);
g.beginPath();g.moveTo(18,58);g.lineTo(84,56);g.quadraticCurveTo(76,74,58,75);g.lineTo(34,75);g.quadraticCurveTo(22,72,18,58);
g.fillStyle=LG(g,0,56,0,76,[0,'#a8642c',1,'#4a2510']);g.fill();
g.strokeStyle=LG(g,18,0,84,0,GOLD);g.lineWidth=2;g.beginPath();g.moveTo(20,62);g.lineTo(82,60);g.stroke();
g.strokeStyle='#3a200c';g.lineWidth=1.6;var m=[[36,18],[52,12],[67,22]],i,x,t;
for(i=0;i<3;i++){g.beginPath();g.moveTo(m[i][0],58);g.lineTo(m[i][0],m[i][1]);g.stroke();}
for(i=0;i<3;i++){
x=m[i][0];t=m[i][1]+4;
g.beginPath();g.moveTo(x-10,t);g.quadraticCurveTo(x+2,t+9,x-9,t+17);g.lineTo(x+9,t+17);g.quadraticCurveTo(x+15,t+9,x+10,t);g.closePath();
g.fillStyle=LG(g,x-10,0,x+12,0,[0,'#fffaf0',1,'#cfc4a8']);g.fill();
g.beginPath();g.moveTo(x-8,t+19);g.quadraticCurveTo(x+2,t+26,x-7,t+31);g.lineTo(x+8,t+31);g.quadraticCurveTo(x+13,t+25,x+8,t+19);g.closePath();g.fill();
poly(g,[x,m[i][1],x+8,m[i][1]+2.5,x,m[i][1]+5],'#d8283a');
}
g.strokeStyle='rgba(220,240,255,.75)';g.lineWidth=1.4;
for(i=0;i<3;i++){g.beginPath();g.moveTo(8+i*4,80+i*6);g.quadraticCurveTo(30,76+i*6,50,80+i*6);g.quadraticCurveTo(70,84+i*6,92-i*4,79+i*6);g.stroke();}
g.restore();
};
ART[TILE]=function(g){// アスレホのタイル
g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=6;g.shadowOffsetY=2;rr(g,9,9,82,82,7);g.fillStyle='#f3eee1';g.fill();g.restore();
g.save();rr(g,9,9,82,82,7);g.clip();
var B='#1d4ea8',i,a;
g.strokeStyle=B;g.lineWidth=3;g.strokeRect(14,14,72,72);
g.fillStyle=B;var cs=[[9,9],[91,9],[9,91],[91,91]];
for(i=0;i<4;i++){circ(g,cs[i][0],cs[i][1],17);g.fill();}
g.fillStyle='#f3eee1';for(i=0;i<4;i++){circ(g,cs[i][0],cs[i][1],10);g.fill();}
g.fillStyle='#e1a43a';for(i=0;i<4;i++){circ(g,cs[i][0],cs[i][1],4.5);g.fill();}
g.save();g.translate(50,50);
for(i=0;i<8;i++){a=i*TAU/8;g.save();g.rotate(a);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(9,-14,0,-31);g.quadraticCurveTo(-9,-14,0,0);g.fillStyle=i%2?'#2f6cc8':B;g.fill();g.restore();}
for(i=0;i<8;i++){a=i*TAU/8+TAU/16;g.save();g.rotate(a);g.beginPath();g.moveTo(0,-6);g.quadraticCurveTo(4,-12,0,-19);g.quadraticCurveTo(-4,-12,0,-6);g.fillStyle='#f3eee1';g.fill();g.restore();}
circ(g,0,0,8);g.fillStyle='#e8ad3e';g.fill();g.lineWidth=2;g.strokeStyle=B;g.stroke();g.restore();
g.fillStyle=LG(g,9,9,91,91,[0,'rgba(255,255,255,.5)',0.4,'rgba(255,255,255,0)',1,'rgba(0,0,40,.12)']);g.fillRect(9,9,82,82);
g.restore();g.lineWidth=3;g.strokeStyle=LG(g,0,9,0,91,GOLD);rr(g,9,9,82,82,7);g.stroke();
};
ART[CRY]=function(g){// 洞窟の水晶
g.save();g.shadowColor='rgba(120,220,255,.9)';g.shadowBlur=16;poly(g,[34,20,66,20,84,40,50,90,16,40],'#5cc3f5');g.restore();
poly(g,[34,20,66,20,73,40,27,40],'#c8f7ff');poly(g,[34,20,27,40,16,40],'#7fdcff');poly(g,[66,20,84,40,73,40],'#3d98e6');
poly(g,[16,40,27,40,50,90],'#56b8f2');poly(g,[27,40,50,40,50,90],'#a9ecff');poly(g,[50,40,73,40,50,90],'#62c6f6');poly(g,[73,40,84,40,50,90],'#2a6fc4');
g.fillStyle=LG(g,16,20,84,90,[0,'rgba(200,120,255,0)',1,'rgba(170,90,255,.35)']);poly(g,[34,20,66,20,84,40,50,90,16,40]);g.fill();
g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=1;poly(g,[34,20,66,20,84,40,50,90,16,40]);g.stroke();
star(g,38,28,8,'#ffffff');star(g,74,62,5,'#e6fbff');
};
ART[GRP]=function(g){// ぶどう
g.strokeStyle='#6b4520';g.lineWidth=3;g.beginPath();g.moveTo(50,28);g.quadraticCurveTo(50,16,58,10);g.stroke();
leaf(g,52,18,-0.5,1.05);
var p=[[38,34],[50,31],[62,34],[32,46],[44,45],[56,45],[68,46],[38,57],[50,57],[62,57],[44,68],[56,68],[50,79]],i,x,y;
for(i=0;i<p.length;i++){
x=p[i][0];y=p[i][1];g.fillStyle=RG(g,x-3,y-3,1,x,y,9.5,[0,'#efc8ff',0.4,'#8f42d0',1,'#33095e']);circ(g,x,y,9);g.fill();
g.fillStyle='rgba(255,255,255,.7)';circ(g,x-3,y-3.5,1.8);g.fill();
}
};
ART[LEM]=function(g){// レモン
g.save();g.translate(50,56);g.rotate(-0.35);g.shadowColor='rgba(0,0,0,.4)';g.shadowBlur=5;
g.beginPath();g.moveTo(-42,0);g.quadraticCurveTo(-38,-6,-33,-10);g.bezierCurveTo(-20,-30,20,-30,33,-10);g.quadraticCurveTo(38,-6,42,0);
g.quadraticCurveTo(38,6,33,10);g.bezierCurveTo(20,30,-20,30,-33,10);g.quadraticCurveTo(-38,6,-42,0);
g.fillStyle=RG(g,-12,-12,2,0,0,42,[0,'#fff9c2',0.45,'#ffd83a',1,'#c48600']);g.fill();g.shadowBlur=0;
var R=mkRng(3),i;g.fillStyle='rgba(150,100,0,.25)';for(i=0;i<26;i++){circ(g,-28+R()*56,-16+R()*32,0.9);g.fill();}
g.fillStyle='rgba(255,255,255,.45)';g.beginPath();g.ellipse?g.ellipse(-10,-11,12,5,-0.2,0,TAU):circ(g,-10,-11,6);g.fill();
g.restore();leaf(g,58,24,-0.9,1);
};
ART[ORG]=function(g){// オレンジと白い花(スペインのアサアール)
g.save();g.shadowColor='rgba(0,0,0,.4)';g.shadowBlur=5;circ(g,50,58,32);
g.fillStyle=RG(g,40,46,3,50,58,34,[0,'#ffd59a',0.35,'#ff9d22',1,'#b04800']);g.fill();g.restore();
var R=mkRng(8),i,a;g.fillStyle='rgba(140,50,0,.22)';for(i=0;i<30;i++){a=R()*TAU;circ(g,50+Math.cos(a)*R()*28,58+Math.sin(a)*R()*28,0.9);g.fill();}
g.fillStyle='rgba(255,255,255,.45)';circ(g,39,46,7);g.fill();
leaf(g,54,27,-0.6,0.95);
g.save();g.translate(34,26);g.fillStyle='#fffdf6';g.shadowColor='rgba(0,0,0,.3)';g.shadowBlur=3;
for(i=0;i<5;i++){g.save();g.rotate(i*TAU/5);g.beginPath();g.ellipse?g.ellipse(0,-6,3.6,6,0,0,TAU):circ(g,0,-6,4);g.fill();g.restore();}
g.shadowBlur=0;g.fillStyle='#f2c230';circ(g,0,0,2.6);g.fill();g.restore();
};
function coinBase(g,jp){
g.save();g.shadowColor=jp?'rgba(120,200,255,.9)':'rgba(255,200,90,.7)';g.shadowBlur=10;
circ(g,50,50,44);g.fillStyle=RG(g,38,32,4,50,50,46,[0,'#fff6d2',0.35,'#f6cf62',0.75,'#bd8722',1,'#76500e']);g.fill();g.restore();
g.lineWidth=3;g.strokeStyle='#8a5e14';circ(g,50,50,40.5);g.stroke();g.lineWidth=1.5;g.strokeStyle='#ffeaa8';circ(g,50,50,43.5);g.stroke();
var i,a;g.fillStyle='#fff0b8';for(i=0;i<28;i++){a=i*TAU/28;circ(g,50+Math.cos(a)*37,50+Math.sin(a)*37,0.9);g.fill();}
if(jp){circ(g,50,50,33);g.fillStyle=RG(g,44,40,2,50,50,34,[0,'#6fb6ff',0.6,'#1d4fb0',1,'#0b1f5a']);g.fill();return;}
g.save();g.translate(50,56);
g.beginPath();g.moveTo(0,14);
for(i=0;i<=7;i++){a=Math.PI+0.35+i*(Math.PI-0.7)/7;g.lineTo(Math.cos(a)*28,Math.sin(a)*28-4);}
g.closePath();g.fillStyle=LG(g,0,-32,0,14,[0,'#fff3c0',1,'#d39a2c']);g.fill();
g.strokeStyle='rgba(120,80,10,.7)';g.lineWidth=1.3;g.stroke();
for(i=1;i<7;i++){a=Math.PI+0.35+i*(Math.PI-0.7)/7;g.beginPath();g.moveTo(0,12);g.lineTo(Math.cos(a)*27,Math.sin(a)*27-4);g.stroke();}
poly(g,[-7,10,7,10,10,17,-10,17],'#e6b448');g.stroke();g.restore();
}
ART[COIN]=function(g){coinBase(g,false);};
ART[11]=function(g){// 島の大JPのコイン
coinBase(g,true);g.save();g.translate(50,50);
poly(g,[-14,6,-14,-8,-7,-1,0,-14,7,-1,14,-8,14,6],LG(g,0,-14,0,6,GOLD));g.fillStyle='#ff5c7a';circ(g,0,-3,2.6);g.fill();
g.font='bold 13px '+SANS;g.textAlign='center';g.fillStyle='#fff3c4';g.fillText('大JP',0,21);g.restore();
};
ART[WILD]=function(g){// ワイルド(金の太陽)
var i,a;g.save();g.translate(50,50);
for(i=0;i<16;i++){a=i*TAU/16;g.fillStyle=i%2?'rgba(255,214,110,.55)':'rgba(255,240,180,.9)';g.beginPath();g.moveTo(Math.cos(a-0.12)*18,Math.sin(a-0.12)*18);g.lineTo(Math.cos(a)*48,Math.sin(a)*48);g.lineTo(Math.cos(a+0.12)*18,Math.sin(a+0.12)*18);g.fill();}
circ(g,0,0,30);g.fillStyle=RG(g,-8,-8,2,0,0,32,[0,'#fff4c8',0.5,'#f0bd46',1,'#9a6512']);g.fill();g.restore();
g.save();g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=5;rr(g,3,34,94,34,10);g.fillStyle=LG(g,0,34,0,68,[0,'#a3163a',1,'#45061a']);g.fill();g.restore();
g.lineWidth=2.5;g.strokeStyle=LG(g,0,34,0,68,GOLD);rr(g,3,34,94,34,10);g.stroke();
g.font='900 25px '+SANS;g.textAlign='center';g.textBaseline='middle';
var w=g.measureText('ワイルド').width,k=Math.min(1,88/w);
g.save();g.translate(50,52.5);g.scale(k,1);g.lineWidth=4;g.strokeStyle='#2a0410';g.strokeText('ワイルド',0,0);g.fillStyle=LG(g,0,-10,0,10,GOLD);g.fillText('ワイルド',0,0);g.restore();
for(i=0;i<3;i++)poly(g,[38+i*12,29,41+i*12,22,44+i*12,29,41+i*12,33],LG(g,0,22,0,33,GOLD));
};
ART[SCAT]=function(g){// 宝箱
var i;g.fillStyle=RG(g,50,46,2,50,46,50,[0,'rgba(255,236,150,.85)',0.5,'rgba(255,190,80,.25)',1,'rgba(255,190,80,0)']);circ(g,50,46,50);g.fill();
g.save();g.globalAlpha=0.5;for(i=0;i<7;i++)poly(g,[50,44,22+i*9.3,0,26+i*9.3,0],'rgba(255,248,210,.55)');g.restore();
g.beginPath();g.moveTo(16,50);g.lineTo(21,24);g.quadraticCurveTo(50,10,79,24);g.lineTo(84,50);g.closePath();
g.fillStyle=LG(g,0,14,0,50,[0,'#7a3a14',1,'#2e1206']);g.fill();g.lineWidth=3;g.strokeStyle=LG(g,0,14,0,50,GOLD);g.stroke();
var R=mkRng(21),cl=['#ff3b5c','#3bc6ff','#5cff8a','#fff'];
for(i=0;i<18;i++){var x=24+R()*52,y=42+R()*8;g.fillStyle='#f6cf5a';circ(g,x,y,5);g.fill();g.strokeStyle='#9a6a14';g.lineWidth=1;g.stroke();}
for(i=0;i<4;i++){g.fillStyle=cl[i];poly(g,[30+i*13,40,34+i*13,35,38+i*13,40,34+i*13,45]);g.fill();}
g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=5;rr(g,15,48,70,34,4);g.fillStyle=LG(g,0,48,0,82,[0,'#9a5524',1,'#4a210a']);g.fill();g.restore();
g.fillStyle=LG(g,0,46,0,84,GOLD);g.fillRect(15,48,70,5);g.fillRect(27,48,6,34);g.fillRect(67,48,6,34);
rr(g,44,55,12,15,2);g.fill();g.fillStyle='#3a1a06';circ(g,50,61,2);g.fill();g.fillRect(49.2,61,1.6,5);
g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=4;rr(g,24,80,52,16,5);g.fillStyle='#1d4ea8';g.fill();g.restore();
g.lineWidth=1.5;g.strokeStyle='#f2cf75';rr(g,24,80,52,16,5);g.stroke();
g.font='bold 12px '+SANS;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff6d8';g.fillText('宝箱',50,88.5);
star(g,76,26,7,'#fffbe8');
};
var SNAME=['7','オブラの塔','帆船','アスレホ(青いタイル)','水晶','ぶどう','レモン','オレンジ','ワイルド','宝箱','貝のコイン'];

// ================= 台 =================
function slot(ctx){
var root=ctx.root,dead=false,now=0,BETS=[3,6,15];
var SV=ctx.load('slot')||{};
var since=SV.since|0,betI=Math.min(2,SV.bet|0),spins=SV.spins|0,best=SV.best|0;
var autoOpt=SV.auto||{bonus:true,big:true,half:true};
function save(){ctx.save('slot',{since:since,bet:betI,spins:spins,best:best,auto:autoOpt});}
function sfx(n){try{ctx.sfx(n);}catch(e){}}
// ---------- 画面の部品 ----------
var wrap=document.createElement('div');wrap.className='osl';root.appendChild(wrap);
var css=document.createElement('style');
css.textContent='.osl{position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;background:#060918;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;font-family:'+SANS+'}'+
'.osl-cv{position:absolute;left:0;top:0;display:block}'+
'.osl-bar{position:absolute;display:flex;align-items:center;justify-content:space-around;box-sizing:border-box;padding:6px 8px;padding-bottom:max(6px,env(safe-area-inset-bottom));background:linear-gradient(180deg,#131b42,#070b1c);border-top:1px solid rgba(227,194,122,.55)}'+
'.osl-bar.v{flex-direction:column;border-top:0;border-left:1px solid rgba(227,194,122,.55);padding:10px 8px}'+
'.osl-b{-webkit-appearance:none;appearance:none;border:2px solid rgba(227,194,122,.8);background:linear-gradient(180deg,#24326e,#101840);color:#f6dc92;border-radius:16px;font-family:inherit;font-weight:700;font-size:13px;line-height:1.15;min-width:66px;min-height:60px;padding:4px 8px;margin:3px;box-shadow:0 3px 0 #04060e,inset 0 1px 0 rgba(255,255,255,.15)}'+
'.osl-b:active{transform:translateY(2px);box-shadow:0 1px 0 #04060e}.osl-b b{display:block;font-size:22px;color:#fff3c4}'+
'.osl-b.on{background:linear-gradient(180deg,#86183a,#3f0818);border-color:#ffd77a}.osl-b[disabled]{opacity:.4}'+
'.osl-sp{width:94px;height:94px;min-height:94px;border-radius:50%;border:4px solid #f0d08a;background:radial-gradient(circle at 50% 32%,#fff0b8 0,#e7ae3c 40%,#8d5c12 78%,#4a2f06 100%);color:#2a1604;font-family:'+MIN+';font-weight:900;font-size:22px;box-shadow:0 0 0 3px #1a2350,0 0 24px rgba(255,205,110,.6),0 5px 0 #04060e}'+
'.osl-sp.stop{background:radial-gradient(circle at 50% 32%,#ffc0b0 0,#e2323c 42%,#7a0a14 82%);color:#fff}'+
'.osl-md{position:absolute;left:0;top:0;right:0;bottom:0;background:rgba(3,5,14,.84);display:flex;align-items:center;justify-content:center;z-index:5}'+
'.osl-sh{width:94%;max-width:560px;max-height:92%;overflow:auto;-webkit-overflow-scrolling:touch;background:linear-gradient(#151d46,#0a0f26);border:2px solid #e3c27a;border-radius:18px;padding:12px 16px 18px;color:#f3ecda;font-size:15px;line-height:1.65;box-sizing:border-box}'+
'.osl-sh h2{font-family:'+MIN+';color:#f2cf75;margin:4px 0 6px;font-size:21px}.osl-sh h3{color:#9fd3ff;margin:16px 0 6px;font-size:16px;border-bottom:1px solid rgba(227,194,122,.35)}'+
'.osl-sh p{margin:6px 0}.osl-pt{display:flex;align-items:center;margin:4px 0}.osl-pt canvas{width:50px;height:50px;flex:0 0 50px;margin-right:10px}.osl-pt span{font-size:14px}'+
'.osl-pt b{color:#ffe08a}.osl-ln{display:grid;grid-template-columns:repeat(5,1fr);grid-gap:6px}.osl-ln div{text-align:center;font-size:11px;color:#c9b98a}.osl-ln canvas{width:100%;height:auto;display:block}'+
'.osl-x{float:right;-webkit-appearance:none;border:2px solid #e3c27a;background:#24326e;color:#f6dc92;border-radius:999px;font-size:15px;font-weight:700;padding:8px 16px}'+
'.osl-row{display:flex;flex-wrap:wrap;margin:8px 0}.osl-row .osl-b{flex:1}.osl-ck{display:block;margin:10px 0;font-size:16px}.osl-ck input{width:24px;height:24px;vertical-align:middle;margin-right:8px}'+
'.osl-note{font-size:12px;color:#b9ad8c;border-top:1px solid rgba(227,194,122,.3);margin-top:14px;padding-top:8px}'+
'@media (max-width:359px){.osl-b{min-width:54px;padding:4px 4px;margin:2px;font-size:12px}.osl-sp{width:80px;height:80px;min-height:80px;font-size:19px}}';
wrap.appendChild(css);
var cv=document.createElement('canvas');cv.className='osl-cv';wrap.appendChild(cv);
var g=cv.getContext('2d');
var bar=document.createElement('div');bar.className='osl-bar';wrap.appendChild(bar);
function btn(cls,html,fn){var b=document.createElement('button');b.className='osl-b '+cls;b.innerHTML=html;b.onclick=function(e){e.preventDefault();if(!dead)fn();};bar.appendChild(b);return b;}
var bHelp=btn('','<b>？</b>遊び方',function(){sfx('click');openHelp();});
var bBet=btn('','',function(){if(busy())return;betI=(betI+1)%3;sfx('bet');updBtns();save();});
var bSpin=btn('osl-sp','スピン',function(){onSpinBtn();});
var bAuto=btn('','',function(){sfx('click');if(auto.left>0){auto.left=0;updBtns();}else if(!busy())openAuto();});
var modal=null;
// ---------- 状態 ----------
var mode='base',phase='idle',res=null,baseRes=null,force='',timers=[],parts=[],unpaid=0,queue=[],pend=[],coinT=0;
var auto={left:0,start:0};
var fs={left:0,mult:1,total:0,n:0};
var hs=null,ovl=null,show=null;
var msg='スピンを おしてね',msgT=0,jpShow=ctx.jp.get(),jpT=0,dispMed=ctx.medals(),win={from:0,to:0,t0:0,dur:0.01};
var reels=[],c0;
for(c0=0;c0<5;c0++)reels.push({pos:3+c0*7,v:0,st:'done',ov:{},ovv:{},K:0,p0:0,t0:0,dur:0,at:0,tease:false,lit:0});
function bet(){return BETS[betI];}
function busy(){return phase!=='idle'||mode!=='base'||!!ovl;}
function later(s,fn){timers.push({at:now+s,fn:fn});}
function setMsg(t){msg=t;msgT=now;}
function credit(){if(unpaid>0){ctx.pay(unpaid,'スロット 地中海の宝箱');best=Math.max(best,unpaid);}unpaid=0;save();}
function setWin(to,dur){win={from:curWin(),to:to,t0:now,dur:dur||0.6};}
function curWin(){var u=Math.min(1,(now-win.t0)/win.dur);return Math.floor(win.from+(win.to-win.from)*u);}
function fmt(n){n=Math.floor(n);return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');}
// ---------- 大きさ ----------
var W=390,H=700,DPR=1,L={},SPR=[],BLR=[],bgB=null,bgF=null,shade=null,coinF=[],spark=null;
function resize(){
if(dead)return;
var rw=root.clientWidth||390,rh=root.clientHeight||700,land=rw>rh*1.1,bh,bw;
DPR=Math.min(2,window.devicePixelRatio||1);
if(land){bw=Math.max(150,Math.min(210,rw*0.2));W=rw-bw;H=rh;bar.className='osl-bar v';bar.style.cssText='top:0;bottom:0;right:0;width:'+bw+'px';}
else{bh=Math.max(84,Math.min(112,rh*0.14));W=rw;H=rh-bh;bar.className='osl-bar';bar.style.cssText='left:0;right:0;bottom:0;height:'+bh+'px';}
cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);cv.style.width=W+'px';cv.style.height=H+'px';
var sm=H<540,pad=12,fr=9,ts=sm?10:14,stopH=land||sm?38:46,infoH=land||sm?48:58;
var tb=land?Math.max(58,H*0.15):sm?Math.max(62,H*0.16):Math.max(92,H*0.19);
var cw=Math.floor((W-2*pad-2*fr)/5),avail=H-tb-stopH-infoH-2*fr-2*ts-(sm?24:34),ch=Math.min(Math.floor(cw*1.1),Math.floor(avail/3));
if(cw>ch*1.35)cw=Math.floor(ch*1.35);
var extra=avail-3*ch;tb+=extra*0.55;
L={land:land,cw:cw,ch:ch,s:Math.floor(Math.min(cw,ch)*0.94),rx:Math.floor((W-5*cw)/2),ry:Math.floor(tb+fr+ts+5),tb:tb,fr:fr,ts:ts};
L.stopY=L.ry+3*ch+fr+ts+9+extra*0.12;L.stopH=stopH;L.infoY=L.stopY+stopH+8+extra*0.1;L.infoH=infoH;
makeSprites();bgB=makeBg(false);bgF=makeBg(true);updBtns();
}
function makeSprites(){
var S=Math.round(L.s*DPR),i,c,x,k;
SPR=[];BLR=[];
for(i=0;i<12;i++){
c=mk(S,S);x=c.getContext('2d');x.scale(S/100,S/100);ART[i](x);SPR.push(c);
var b=mk(S,S),y=b.getContext('2d');
for(k=-3;k<=3;k++){y.globalAlpha=0.24;y.drawImage(c,0,k*S*0.07);}
BLR.push(b);
}
var cs=Math.round(26*DPR);coinF=[];
for(i=0;i<8;i++){c=mk(cs,cs);x=c.getContext('2d');x.translate(cs/2,cs/2);x.scale(Math.max(0.12,Math.abs(Math.cos(i*Math.PI/8))),1);x.drawImage(SPR[COIN],-cs/2,-cs/2,cs,cs);coinF.push(c);}
spark=mk(32*DPR,32*DPR);x=spark.getContext('2d');x.scale(DPR,DPR);x.fillStyle=RG(x,16,16,0,16,16,16,[0,'rgba(255,250,220,.9)',1,'rgba(255,220,140,0)']);circ(x,16,16,16);x.fill();star(x,16,16,15,'#fffbea');
shade=mk(5*L.cw*DPR,3*L.ch*DPR);x=shade.getContext('2d');
x.fillStyle=LG(x,0,0,0,shade.height,[0,'rgba(2,4,16,.8)',0.16,'rgba(2,4,16,0)',0.84,'rgba(2,4,16,0)',1,'rgba(2,4,16,.8)']);x.fillRect(0,0,shade.width,shade.height);
}
function makeBg(free){
var c=mk(W*DPR,H*DPR),x=c.getContext('2d'),i,R=mkRng(free?44:12),tb=L.tb,rx=L.rx,ry=L.ry,rw=5*L.cw,rh=3*L.ch,fr=L.fr;
x.scale(DPR,DPR);
x.fillStyle=LG(x,0,0,0,H,free?[0,'#1c0838',1,'#07030f']:[0,'#0a1030',1,'#050816']);x.fillRect(0,0,W,H);
var t=mk(40,40),tg=t.getContext('2d');azTile(tg,0,0,40,false);x.save();x.globalAlpha=free?0.18:0.28;x.fillStyle=x.createPattern(t,'repeat');x.fillRect(0,tb,W,H-tb);x.restore();
// 空と海と白い町
x.fillStyle=LG(x,0,0,0,tb,free?[0,'#12042a',0.6,'#3a1260',1,'#6a2a7a']:[0,'#070d2c',0.65,'#16285e',1,'#2b4a88']);x.fillRect(0,0,W,tb);
stars(x,70,free?3:7,0,0,W,tb*0.7,1);
if(free){for(i=0;i<3;i++){x.fillStyle='rgba('+(i?'120,255,220':'200,120,255')+',.12)';x.beginPath();x.ellipse?x.ellipse(W*(0.2+i*0.3),tb*0.3,W*0.3,tb*0.12,-0.2+i*0.2,0,TAU):x.rect(0,0,1,1);x.fill();}}
else{x.fillStyle='#fff4cf';circ(x,W*0.83,tb*0.24,Math.min(14,tb*0.13));x.fill();x.fillStyle='#0d1840';circ(x,W*0.83+5,tb*0.24-3,Math.min(13,tb*0.12));x.fill();}
var sea=tb*0.8;x.fillStyle=LG(x,0,sea,0,tb,free?[0,'#3a1460',1,'#1a0630']:[0,'#123a78',1,'#071a3e']);x.fillRect(0,sea,W,tb-sea);
x.fillStyle='rgba(255,230,160,.35)';for(i=0;i<6;i++)x.fillRect(W*0.83-10+R()*20-i*2,sea+2+i*3,14+i*3,1.2);
// 2026-12-06 描き直し: 丘に重なる白い町(光の面と影の面・青い丸屋根・アーチの窓・花)・段の木のタワー・3本マストの帆船
var WH=free?'#d6c6ef':'#eef2fa',SH=free?'#a993cf':'#c3cde3',DM=free?'#7a44c0':'#2a5bb8',DM2=free?'#b48cf0':'#5a8ee0';
function hill(x0,x1,base,hh,col){x.fillStyle=col;x.beginPath();x.moveTo(x0,base);var k,n=14;for(k=0;k<=n;k++){var u=k/n,xx=x0+(x1-x0)*u;x.lineTo(xx,base-hh*(0.35+0.65*Math.pow(1-u,1.3))-Math.sin(u*9)*hh*0.05);}x.lineTo(x1,base);x.closePath();x.fill();}
function house(hx,by,w,h,front,dim){
x.save();if(dim)x.globalAlpha=0.82;
x.fillStyle=WH;x.fillRect(hx,by-h,w,h);x.fillStyle=SH;x.fillRect(hx+w*0.74,by-h,w*0.26,h);
x.fillStyle='rgba(0,0,0,.18)';x.fillRect(hx-1,by-h-1.5,w+2,1.5);x.fillStyle=WH;x.fillRect(hx-1,by-h-2.6,w+2,1.2);
var nw=w>20?2:1,k;for(k=0;k<nw;k++){var wx=hx+w*(nw>1?0.18+k*0.42:0.32),wy=by-h*0.62,ww=Math.max(2.4,w*0.16),wh=Math.max(3.4,h*0.24);
x.fillStyle=R()<0.62?'#ffd27a':DM;x.beginPath();x.moveTo(wx,wy+wh);x.lineTo(wx,wy+ww/2);x.arc(wx+ww/2,wy+ww/2,ww/2,Math.PI,0);x.lineTo(wx+ww,wy+wh);x.closePath();x.fill();}
if(front&&w>15&&R()<0.5){x.fillStyle=DM;var dx=hx+w*0.52,dw=Math.max(3,w*0.2),dh=Math.min(h*0.42,9);x.beginPath();x.moveTo(dx,by);x.lineTo(dx,by-dh+dw/2);x.arc(dx+dw/2,by-dh+dw/2,dw/2,Math.PI,0);x.lineTo(dx+dw,by);x.closePath();x.fill();}
if(R()<0.28){var cx=hx+w*0.45,cr=Math.min(w*0.36,9),cy=by-h-1;x.fillStyle=WH;x.fillRect(cx-cr*0.9,cy-2.5,cr*1.8,2.5);
x.fillStyle=LG(x,cx-cr,0,cx+cr,0,[0,DM2,0.45,DM,1,free?'#3a1a70':'#163a80']);x.beginPath();x.arc(cx,cy-2.5,cr,Math.PI,0);x.fill();
x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.arc(cx-cr*0.35,cy-2.5-cr*0.45,cr*0.22,0,TAU);x.fill();x.fillStyle='#f2cf75';circ(x,cx,cy-2.5-cr-1.4,1.3);x.fill();}
if(R()<0.22){var bx=R()<0.5?hx+1:hx+w-3;for(k=0;k<7;k++){x.fillStyle=k%3?'#e04a9a':'#ff8ac8';circ(x,bx+R()*4,by-h*0.15-R()*h*0.5,1+R()*0.9);x.fill();}}
x.restore();
}
function town(x0,x1,base,dir){
var lo=Math.min(x0,x1),hi=Math.max(x0,x1),edge=dir>0?lo:hi;
hill(edge,dir>0?hi+10:lo-10,base,tb*0.34,free?'#2a1446':'#122450');
var rows=[[base-tb*0.15,0.62,true],[base-tb*0.07,0.8,true],[base,1,false]],ri,px,w,h,hx;
for(ri=0;ri<3;ri++){var by=rows[ri][0],sc=rows[ri][1],lim=dir>0?lo+(hi-lo)*(1-ri*0.22):hi-(hi-lo)*(1-ri*0.22);
px=dir>0?lo-2:hi+2;
while((dir>0&&px<lim)||(dir<0&&px>lim)){w=(12+R()*14)*sc;h=(9+R()*tb*0.14)*sc;hx=dir>0?px:px-w;house(hx,by+ (ri<2?R()*3:0),w,h,ri===2,rows[ri][2]);px+=dir*(w-0.5+(R()<0.25?3*sc:0));}}
x.fillStyle=free?'rgba(200,170,255,.5)':'rgba(255,240,200,.45)';for(var k=0;k<5;k++){var sx2=dir>0?lo+(hi-lo)*(0.15+k*0.16):hi-(hi-lo)*(0.15+k*0.16);x.fillRect(sx2,base-2-k*0.6,4,1);}// 石段
}
town(-4,W*0.3,sea+2,1);town(W+4,W*0.7,sea+2,-1);
// 木のタワー(右): 段ごとに 少し細くなる・窓の明かり・てっぺんの星
var tx=W*0.75,th=tb*0.62,ti,tw0=12;
for(ti=0;ti<5;ti++){var y0=sea-th*ti/5,y1=sea-th*(ti+1)/5+2,w0=tw0-ti*1.9,w1=w0-1.4;
x.fillStyle=LG(x,tx-w0,0,tx+w0,0,free?[0,'#5a2e52',0.5,'#8a4e7a',1,'#40203a']:[0,'#5a3418',0.45,'#a0682e',1,'#4a2a12']);poly(x,[tx-w0,y0,tx+w0,y0,tx+w1,y1,tx-w1,y1]);x.fill();
x.fillStyle='#f2cf75';x.fillRect(tx-w0-1,y0-1.6,w0*2+2,1.6);
x.fillStyle='#ffd77a';x.fillRect(tx-w1*0.55,(y0+y1)/2-1.5,2,3);x.fillRect(tx+w1*0.55-2,(y0+y1)/2-1.5,2,3);if(w0>8)x.fillRect(tx-1,(y0+y1)/2-1.5,2,3);}
x.fillStyle='#a0682e';poly(x,[tx-2.5,sea-th+2,tx+2.5,sea-th+2,tx,sea-th-9]);x.fill();
x.fillStyle=RG(x,tx,sea-th-11,0,tx,sea-th-11,9,[0,'rgba(255,240,180,.9)',1,'rgba(255,240,180,0)']);circ(x,tx,sea-th-11,9);x.fill();star(x,tx,sea-th-11,4.5,'#fff2c0');
x.fillStyle='rgba(255,215,130,.3)';for(ti=0;ti<5;ti++)x.fillRect(tx-5+R()*4-ti,sea+3+ti*3.2,8+ti*2,1.2);// 海に映る光
// 帆船(左): 船体・金の線・3本のマスト・ふくらんだ帆・旗・波
var sx=W*0.2,sy=sea+5;
x.fillStyle=free?'#2a1640':'#2a1a10';x.beginPath();x.moveTo(sx-19,sy-8);x.quadraticCurveTo(sx,sy-5,sx+21,sy-10);x.lineTo(sx+14,sy);x.quadraticCurveTo(sx,sy+1.5,sx-13,sy);x.closePath();x.fill();
x.strokeStyle='#d9b45a';x.lineWidth=1.2;x.beginPath();x.moveTo(sx-17,sy-6);x.quadraticCurveTo(sx,sy-3.5,sx+18,sy-7.5);x.stroke();
x.fillStyle='#ffd27a';for(var k2=0;k2<4;k2++)x.fillRect(sx-9+k2*5,sy-4.5,1.6,1.6);
var mast=[[-9,22],[1,28],[11,20]];x.strokeStyle='#5a3a1a';x.lineWidth=1.2;
for(k2=0;k2<3;k2++){var mx=sx+mast[k2][0],mh=mast[k2][1];x.beginPath();x.moveTo(mx,sy-7);x.lineTo(mx,sy-7-mh);x.stroke();
x.fillStyle=free?'#e6d4ff':'#f6f0e0';for(var sl=0;sl<2;sl++){var st=sy-9-mh*(sl?0.55:0.08),sb2=st-mh*0.4,sw=(7-sl*1.5);x.beginPath();x.moveTo(mx-sw,st);x.quadraticCurveTo(mx+2,(st+sb2)/2,mx-sw,sb2);x.lineTo(mx+sw,sb2);x.quadraticCurveTo(mx+sw+3,(st+sb2)/2,mx+sw,st);x.closePath();x.fill();}
x.fillStyle='#e04a5a';poly(x,[mx,sy-7-mh,mx+6,sy-5.5-mh,mx,sy-4-mh]);x.fill();}
x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=1;for(k2=0;k2<3;k2++){x.beginPath();x.moveTo(sx-20+k2*3,sy+2+k2*2.2);x.quadraticCurveTo(sx,sy+3.5+k2*2.2,sx+20-k2*3,sy+2+k2*2.2);x.stroke();}
// 題名の札
var pw=Math.min(W*0.78,300),ph=Math.min(48,tb*0.36),py=tb*0.36-ph/2,px=(W-pw)/2;
x.save();x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=10;rr(x,px,py,pw,ph,ph/2);x.fillStyle='rgba(8,12,36,.88)';x.fill();x.restore();
x.lineWidth=2.5;x.strokeStyle=LG(x,0,py,0,py+ph,GOLD);rr(x,px,py,pw,ph,ph/2);x.stroke();
x.lineWidth=1;x.strokeStyle='rgba(242,207,117,.5)';rr(x,px+4,py+4,pw-8,ph-8,ph/2-4);x.stroke();
var fs2=Math.min(28,ph*0.6,pw/8.2);x.font='900 '+fs2+'px '+MIN;x.textAlign='center';x.textBaseline='middle';
x.lineWidth=4;x.strokeStyle='#2a1404';x.strokeText('地中海の宝箱',W/2,py+ph/2+1);x.fillStyle=LG(x,0,py+8,0,py+ph-8,GOLD);x.fillText('地中海の宝箱',W/2,py+ph/2+1);
for(i=-1;i<=1;i+=2){star(x,W/2+i*(pw/2-ph*0.45),py+ph/2,ph*0.22,'#f2cf75');}
// 金のわく + タイルの帯
var fx=rx-fr,fy=ry-fr,fw=rw+2*fr,fh=rh+2*fr,ts=L.ts;
for(i=0;i*ts<fw;i++){azTile(x,fx+i*ts,fy-ts-2,ts,true);azTile(x,fx+i*ts,fy+fh+2,ts,true);}
x.save();x.shadowColor=free?'rgba(170,110,255,.8)':'rgba(255,200,100,.55)';x.shadowBlur=18;rr(x,fx,fy,fw,fh,12);x.fillStyle='#04060f';x.fill();x.restore();
x.lineWidth=5;x.strokeStyle=LG(x,0,fy,0,fy+fh,GOLD);rr(x,fx+2,fy+2,fw-4,fh-4,11);x.stroke();
for(i=0;i<5;i++){
x.fillStyle=LG(x,0,ry,0,ry+rh,free?[0,'#160a30',0.5,'#2c1856',1,'#160a30']:[0,'#0b1230',0.5,'#1a2756',1,'#0b1230']);x.fillRect(rx+i*L.cw+1,ry,L.cw-2,rh);
if(i){x.fillStyle='rgba(242,207,117,.35)';x.fillRect(rx+i*L.cw-0.5,ry,1,rh);}
}
for(i=0;i<4;i++)star(x,i%2?fx+fw-2:fx+2,i<2?fy+2:fy+fh-2,7,'#fff2c0');
return c;
}
// ---------- リール ----------
function strips(){return mode==='free'?FS:BS;}
function symAt(c,k){var o=reels[c].ov[k];if(o!==undefined)return o;var st=strips()[c],n=st.length;return st[((-k%n)+n)%n];}
function startSpin(){
if(dead||phase!=='idle')return;
var b=bet(),c,r,k,R=Math.random;
if(mode==='base'){
if(!ctx.spend(b)){setMsg('メダルが たりません');ctx.toast('メダルが たりません。少し休むと すこし もどります');auto.left=0;updBtns();sfx('lose');return;}
res=decideBase(R,since,force);res.force=force;force='';spins++;baseRes=res;
if(res.fs||res.hs||res.seven)since=0;else since++;
res.win=spinWin(res.ev,b);unpaid+=res.win;save();
}else{
res=decideFree(R,force==='free'?'free':'');force='';
res.win=spinWin(res.ev,b);if(res.win>0)res.win*=fs.mult;unpaid+=res.win;fs.total+=res.win;
}
var sc4=0;for(c=0;c<4;c++)for(r=0;r<3;r++)if(res.g[c][r]===SCAT)sc4++;
res.tease=sc4===2;
show=null;phase='spin';setWin(0,0.01);setMsg(mode==='free'?'':'とめるボタンで 1本ずつ とめられるよ');sfx('spin');
var fast=mode==='free'||auto.left>0?0.8:1;
for(c=0;c<5;c++){
var e=reels[c];for(k in e.ov)if(+k<Math.floor(e.pos)-5){delete e.ov[k];delete e.ovv[k];}
e.st='spin';e.v=-3;e.t0=now+c*0.05;e.at=now+(0.55+c*0.2)*fast;e.tease=false;e.lit=0;
}
if(res.tease)reels[4].at=1e9;// じらしは ほかの4本が止まってから
updBtns();
}
function reqStop(c){
var e=reels[c];if(e.st!=='spin'||now<e.t0+0.12)return;
var k=Math.floor(e.pos)+4,r;
e.K=k;e.p0=e.pos;e.t0=now;e.dur=Math.max(0.28,Math.min(0.75,(k-e.pos)*3.8/Math.max(8,e.v)));
for(r=0;r<3;r++){e.ov[k-r]=res.g[c][r];if(res.cv[c*3+r])e.ovv[k-r]=res.cv[c*3+r];else delete e.ovv[k-r];}
e.st='stop';
}
function stopAll(){var c,d=0;for(c=0;c<5;c++)if(reels[c].st==='spin'&&!reels[c].tease){reels[c].at=Math.min(reels[c].at,now+d);d+=0.07;}}
function ease(u){var x=u-1;return 1+1.8*x*x*x+0.8*x*x;}
function tickReels(dt){
var c,e,u,allDone=true,others;
for(c=0;c<5;c++){
e=reels[c];
if(e.st==='spin'){
allDone=false;
if(now<e.t0)continue;
var vmax=e.tease?9:26;e.v=Math.min(vmax,e.v+120*dt);if(e.tease&&e.v>vmax)e.v=vmax;
e.pos+=e.v*dt;
if(now>=e.at)reqStop(c);
}else if(e.st==='stop'){
allDone=false;u=Math.min(1,(now-e.t0)/e.dur);
e.pos=e.p0+(e.K-e.p0)*ease(u);
if(u>=1){e.pos=e.K;e.st='done';landed(c);}
}
}
// じらし: 宝箱が2つ出ていて、最後のリールだけが回っているとき
if(phase==='spin'&&res&&res.tease&&reels[4].st==='spin'&&!reels[4].tease){
others=true;for(c=0;c<4;c++)if(reels[c].st!=='done')others=false;
if(others){reels[4].tease=true;reels[4].at=now+1.7;sfx('tease');setMsg('');}
}
if(phase==='spin'&&allDone){phase='show';allStopped();updBtns();}
}
function landed(c){
var r,s,e=reels[c],hit=false;
sfx('stop');
for(r=0;r<3;r++){s=res.g[c][r];if(s===SCAT||s===COIN){hit=true;burst(cellX(c),cellY(r),6,1);}}
if(hit){sfx(res.g[c].indexOf(SCAT)>=0?'ball':'drop');e.lit=now;}
}
function cellX(c){return L.rx+(c+0.5)*L.cw;}
function cellY(r){return L.ry+(r+0.5)*L.ch;}
// ---------- 結果を見せる ----------
function allStopped(){
var b=bet(),w=res.win,ev=res.ev,big=w>=10*b;
show={t0:now,lines:ev.lines,sc:ev.sc>=3,coins:res.hs,mult:mode==='free'&&w>0?fs.mult:1};
queue=[];
if(mode==='base'){pend=[];if(res.seven)queue.push('seven');else if(big)queue.push('big');if(res.fs)pend.push('free');if(res.hs)pend.push('hold');}
else{if(big)queue.push('big');if(ev.sc>=3)queue.push('more');}
if(w>0){
setWin(w,Math.min(2,0.4+w/b*0.08));sfx(big?'big':'win');
setMsg(show.mult>1?'倍率 ×'+show.mult+'!':'当たり!');
if(big)ctx.vibrate(60);
}else if(!queue.length&&!pend.length)setMsg(mode==='free'?'':'スピンを おしてね');
if(res.ceil)setMsg('300回ぶんの おまたせボーナス!');
if(mode==='free'&&w>0)fs.mult++;
later(w>0||queue.length?0.9:0.15,nextStep);
}
function nextStep(){
if(dead)return;
var k=queue.shift(),b=bet();
if(k==='seven'){openOvl('seven',res.win,nextStep);sfx('big');return;}
if(k==='big'){openOvl('big',res.win,nextStep);return;}
if(k==='more'){fs.left+=5;sfx('win');openOvl('more',0,nextStep);return;}
if(!k&&mode==='base'&&pend.length){k=pend.shift();credit();if(k==='free')startFree();else startHold();return;}
endSpin();
}
function endSpin(){
if(mode==='free'){phase='idle';updBtns();later(0.55,fsNext);return;}
credit();phase='idle';
if(auto.left>0){
auto.left--;
var b=bet(),m=ctx.medals(),last=baseRes||{win:0};
if((autoOpt.bonus&&(last.fs||last.hs||last.seven))||(autoOpt.big&&last.win>=10*b)||(autoOpt.half&&m<auto.start/2)||m<b)auto.left=0;
if(auto.left>0)later(0.5,function(){if(phase==='idle'&&mode==='base'&&auto.left>0)startSpin();});
}
updBtns();
}
function onSpinBtn(){
if(ovl){tapOvl();return;}
if(phase==='spin'){sfx('click');stopAll();return;}
if(mode!=='base')return;
if(phase==='show')return;
if(phase==='idle'){if(auto.left>0){auto.left=0;updBtns();return;}startSpin();}
}
// ---------- フリースピン ----------
function startFree(){mode='free';fs={left:10,mult:1,total:0,n:0};sfx('big');openOvl('fsin',0,function(){phase='idle';fsNext();});updBtns();}
function fsNext(){
if(dead||mode!=='free'||phase!=='idle'||ovl)return;
if(fs.left<=0){var t=fs.total;openOvl('fsout',t,function(){credit();mode='base';phase='show';afterFeature();});if(t>=10*bet())sfx('big');return;}
fs.left--;fs.n++;startSpin();
}
function afterFeature(){queue=[];nextStep();}
// ---------- ホールド&スピン ----------
function startHold(){
var k;mode='hold';hs={cells:[],resp:3,total:0,t:now,spin:null,col:-1,colT:0,force:res.force==='grand'||res.force==='jp'?res.force:'',bet:bet()};
for(k=0;k<15;k++)hs.cells.push(res.cv[k]||null);
sfx('big');openOvl('hsin',0,function(){later(0.4,hsRespin);});updBtns();
}
function hsRespin(){
if(dead||!hs)return;
var before=[],k,add;
for(k=0;k<15;k++)before.push(!hs.cells[k]);
add=hsStep(hs.cells,Math.random,hs.force,hasJp(hs.cells));hs.force='';
hs.spin={t0:now,emp:before,add:add,end:0};sfx('spin');
var n=0;for(k=0;k<15;k++)if(before[k]){n++;}
hs.spin.end=now+0.55+n*0.06;
later(0.55+n*0.06+0.15,function(){
if(dead||!hs)return;
hs.spin=null;
if(add.length){hs.resp=3;sfx('coin');}else hs.resp--;
if(hs.resp<=0||full(hs.cells))later(0.6,hsCollect);else later(0.55,hsRespin);
});
}
function hsCellStop(k){var i,n=0;for(i=0;i<k;i++)if(hs.spin.emp[i])n++;return hs.spin.t0+0.55+n*0.06;}
function hsCollect(){
if(dead||!hs)return;
hs.col++;
while(hs.col<15&&!hs.cells[hs.col])hs.col++;
if(hs.col>=15){
if(full(hs.cells)){var gv=GRAND*hs.bet;hs.total+=gv;unpaid+=gv;sfx('jp');ctx.vibrate(200);openOvl('grand',gv,hsEnd);return;}
hsEnd();return;
}
var cl=hs.cells[hs.col],v;hs.colT=now;
if(cl.k===4){v=ctx.jp.win();cl.paid=v;hs.total+=v;unpaid+=v;jpShow=ctx.jp.get();sfx('jp');ctx.vibrate(300);openOvl('jp',v,function(){later(0.2,hsCollect);});return;}
v=cl.v*hs.bet;hs.total+=v;unpaid+=v;sfx('coin');
fly(cellX(Math.floor(hs.col/3)),cellY(hs.col%3),W/2,L.tb*0.82);
later(0.2,hsCollect);
}
function hsEnd(){var t=hs.total;openOvl('hsout',t,function(){credit();mode='base';hs=null;phase='show';afterFeature();});if(t>=10*hs.bet)sfx('big');}
// 途中で とじたときは、残りをその場で決めて払う(取りこぼさない)
function quickFinish(){
var R=Math.random,b=bet(),k,w,fr,add;
if(phase==='spin'&&res){// 回っている途中なら、その回の結果から続きを決める
if(mode==='base'){pend=[];if(res.fs)pend.push('free');if(res.hs)pend.push('hold');}
else{if(res.win>0)fs.mult++;if(res.ev.sc>=3)fs.left+=5;}
}
if(mode==='free'||pend.indexOf('free')>=0){
if(mode!=='free')fs={left:10,mult:1,total:0,n:0};
if(queue.indexOf('more')>=0)fs.left+=5;
while(fs.left>0){fs.left--;fr=decideFree(R,'');w=spinWin(fr.ev,b);if(w>0){w*=fs.mult;fs.mult++;}if(fr.ev.sc>=3)fs.left+=5;unpaid+=w;}
}
if(mode==='hold'||pend.indexOf('hold')>=0){
if(mode!=='hold'){hs={cells:[],resp:3,total:0,bet:b,col:-1};for(k=0;k<15;k++)hs.cells.push(baseRes.cv[k]||null);}
while(hs.resp>0&&!full(hs.cells)&&hs.col<0){add=hsStep(hs.cells,R,'',hasJp(hs.cells));hs.resp=add.length?3:hs.resp-1;}
for(k=Math.max(0,hs.col+1);k<15;k++)if(hs.cells[k])unpaid+=hs.cells[k].k===4?(hs.cells[k].paid?0:ctx.jp.win()):hs.cells[k].v*hs.bet;
if(full(hs.cells)&&!(ovl&&ovl.kind==='grand')&&hs.col<15)unpaid+=GRAND*hs.bet;
}
credit();
}
// ---------- 大きな知らせ(大当たりなど) ----------
var OV={
big:['大当たり!',''],seven:['セブンボーナス!','7が3つ そろった!'],fsin:['フリースピン 10回!','当たるたびに 倍率が|×1 → ×2 → ×3 と上がる!'],
more:['+5回!','宝箱がまた3つ!'],fsout:['フリースピン おわり','ごうけい'],hsin:['ホールド&スピン!','貝のコインを あつめよう|新しいコインが出ると のこり3回に もどる'],
hsout:['ホールド&スピン おわり','ごうけい'],grand:['グランド!','15マス ぜんぶ うまった!'],jp:['島の大JP!','おめでとう!']
};
function openOvl(kind,val,done){
var b=bet(),r=val/b;
ovl={kind:kind,val:val,t0:now,done:done,dur:val>0?Math.min(6,1.2+r*0.06):0,end:0,tier:-1};
if(kind==='fsin'||kind==='hsin')ovl.auto=2.6;else if(kind==='more')ovl.auto=1.4;else ovl.auto=ovl.dur+1.8;
updBtns();
}
function tapOvl(){
if(!ovl)return;
if(now-ovl.t0<0.35)return;
if(ovl.dur&&now-ovl.t0<ovl.dur){ovl.t0=now-ovl.dur;return;}
closeOvl();
}
function closeOvl(){var d=ovl&&ovl.done;ovl=null;updBtns();if(d)d();}
function tierOf(r){return r>=50?2:r>=25?1:r>=10?0:-1;}
var TIER=['大当たり!','特大当たり!','超特大当たり!'];
// ---------- つぶ(コイン・きらきら) ----------
function burst(x,y,n,kind){for(var i=0;i<n&&parts.length<170;i++){var a=Math.random()*TAU,s=40+Math.random()*120;parts.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:0,max:0.5+Math.random()*0.4,k:kind,s:10+Math.random()*10});}}
function fountain(n){for(var i=0;i<n&&parts.length<170;i++)parts.push({x:W/2+(Math.random()-0.5)*W*0.5,y:H+10,vx:(Math.random()-0.5)*260,vy:-(420+Math.random()*380),life:0,max:2.2,k:0,s:16+Math.random()*12,f:Math.random()*8});}
function fly(x,y,tx,ty){parts.push({x:x,y:y,sx:x,sy:y,tx:tx,ty:ty,life:0,max:0.45,k:2,s:22,f:0});}
function tickParts(dt){
for(var i=parts.length-1;i>=0;i--){
var p=parts[i];p.life+=dt;
if(p.life>=p.max){parts.splice(i,1);continue;}
if(p.k===2){var u=p.life/p.max;p.x=p.sx+(p.tx-p.sx)*u;p.y=p.sy+(p.ty-p.sy)*u-Math.sin(u*Math.PI)*60;}
else{p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.k===0)p.vy+=900*dt;else{p.vx*=0.92;p.vy*=0.92;}}
if(p.f!==undefined)p.f+=dt*14;
}
}
// ---------- 描く ----------
function txt(t,x,y,size,fill,stroke,font,align){
g.font=(font||'800 ')+size+'px '+SANS;
g.textAlign=align||'center';g.textBaseline='middle';
if(stroke){g.lineJoin='round';g.lineWidth=Math.max(3,size*0.16);g.strokeStyle=stroke;g.strokeText(t,x,y);}
g.fillStyle=fill;g.fillText(t,x,y);
}
function coinLabel(v,x,y,s,k){
var t,col='#fff';
if(!v)return;
if(v.k===4){t='島の大JP';col='#bfe6ff';}
else if(v.k===3){t='メジャー';col='#ff8ab0';}else if(v.k===2){t='マイナー';col='#9effa8';}else if(v.k===1){t='ミニ';col='#9fdcff';}
else t=fmt(v.v*(k||bet()));
var fsz=s*(t.length>4?0.19:t.length>3?0.24:0.3);
txt(t,x,y+s*0.02,fsz,col,'#3a1e02','900 ');
}
function render(){
var free=mode==='free',c,r,k,e,x,y,s=L.s,cw=L.cw,ch=L.ch,i;
g.setTransform(1,0,0,1,0,0);g.drawImage(free?bgF:bgB,0,0);
g.setTransform(DPR,0,0,DPR,0,0);
drawSky();
drawTop();
if(mode==='hold')drawHold();
else{
for(c=0;c<5;c++){
e=reels[c];x=L.rx+c*cw;
g.save();g.beginPath();g.rect(x,L.ry,cw,3*ch);g.clip();
var blur=(e.st==='spin'&&e.v>12)||(e.st==='stop'&&now-e.t0<e.dur*0.35),f=Math.floor(e.pos);
for(k=f-3;k<=f+1;k++){
y=L.ry+(e.pos-k)*ch;if(y<=-ch+L.ry-1||y>=L.ry+3*ch)continue;
var sy=symAt(c,k),img=blur?BLR[sy]:SPR[sy];
g.drawImage(img,x+(cw-s)/2,y+(ch-s)/2,s,s);
if(sy===COIN&&!blur&&e.ovv[k])coinLabel(e.ovv[k],x+cw/2,y+ch/2,s);
}
g.restore();
if(e.tease){var pu=0.5+0.5*Math.sin(now*12);g.save();g.shadowColor='#ffe27a';g.shadowBlur=20;g.lineWidth=4;g.strokeStyle='rgba(255,226,122,'+(0.6+pu*0.4)+')';g.strokeRect(x+2,L.ry+2,cw-4,3*ch-4);g.restore();if(Math.random()<0.4)burst(x+Math.random()*cw,L.ry+Math.random()*3*ch,1,1);}
}
g.drawImage(shade,L.rx,L.ry,5*cw,3*ch);
if(phase!=='spin'&&show)drawShow();
}
drawStops();drawInfo();
for(i=0;i<parts.length;i++){
var p=parts[i],a=1-p.life/p.max;
if(p.k===1){g.globalAlpha=a;g.drawImage(spark,p.x-p.s/2,p.y-p.s/2,p.s,p.s);}
else{g.globalAlpha=Math.min(1,a*3);g.drawImage(coinF[Math.floor(p.f||0)%8],p.x-p.s/2,p.y-p.s/2,p.s,p.s);}
}
g.globalAlpha=1;
if(Math.random()<0.06){var fx=L.rx-L.fr+Math.random()*(5*cw+2*L.fr);parts.length<150&&parts.push({x:fx,y:Math.random()<0.5?L.ry-L.fr:L.ry+3*ch+L.fr,vx:0,vy:0,life:0,max:0.6,k:1,s:12});}
if(ovl)drawOvl();
}
// 空の動き(2026-12-06): タワーの星のまたたき・ときどき流れ星・フリースピンと大当たりの花火(見た目だけ。当たりには関係ない)
var SK={next:4,sh:[],fw:[],fwT:0};
var FWC=['255,214,120','255,140,200','140,220,255','190,255,170','255,255,255'];
function drawSky(){
var tb=L.tb,sea=tb*0.8,tx=W*0.75,sy=sea-tb*0.62-11,k,p,u;
var tw=0.5+0.5*Math.sin(now*3.1)+(Math.sin(now*7.3)>0.95?0.7:0);
g.globalAlpha=Math.min(1,0.3+0.45*tw);g.drawImage(spark,tx-10-5*tw,sy-10-5*tw,20+10*tw,20+10*tw);g.globalAlpha=1;
if(now>SK.next){SK.next=now+5+Math.random()*9;SK.sh.push({x:W*(0.08+Math.random()*0.55),y:tb*(0.04+Math.random()*0.16),t0:now,d:0.7+Math.random()*0.4});}
for(k=SK.sh.length-1;k>=0;k--){p=SK.sh[k];u=(now-p.t0)/p.d;if(u>1||u<0){SK.sh.splice(k,1);continue;}
var hx=p.x+u*W*0.32,hy=p.y+u*tb*0.22,lx=hx-W*0.09,ly=hy-tb*0.062,al=Math.sin(u*Math.PI);
g.strokeStyle=LG(g,lx,ly,hx,hy,[0,'rgba(255,250,220,0)',1,'rgba(255,250,220,'+(0.9*al)+')']);g.lineWidth=2;g.beginPath();g.moveTo(lx,ly);g.lineTo(hx,hy);g.stroke();
g.globalAlpha=al;g.drawImage(spark,hx-6,hy-6,12,12);g.globalAlpha=1;}
var party=mode==='free'||(ovl&&(ovl.kind==='big'||ovl.kind==='seven'||ovl.kind==='grand'||ovl.kind==='jp'||ovl.kind==='fsout'));
if(party&&now>SK.fwT&&SK.fw.length<6){SK.fwT=now+(ovl?0.45:1.1)+Math.random()*0.5;SK.fw.push({x:W*(0.12+Math.random()*0.76),y:tb*(0.12+Math.random()*0.42),t0:now,c:FWC[Math.floor(Math.random()*5)],n:10+Math.floor(Math.random()*6),r:tb*(0.16+Math.random()*0.12)});}
for(k=SK.fw.length-1;k>=0;k--){p=SK.fw[k];u=(now-p.t0)/1.3;if(u>1||u<0){SK.fw.splice(k,1);continue;}
var rr2=p.r*(1-Math.pow(1-Math.min(1,u*1.6),3)),a2=1-u,j;g.fillStyle='rgba('+p.c+','+a2+')';
for(j=0;j<p.n;j++){var an=j*TAU/p.n+p.t0,px2=p.x+Math.cos(an)*rr2,py2=p.y+Math.sin(an)*rr2+u*u*tb*0.08;g.fillRect(px2-1.4,py2-1.4,2.8,2.8);g.fillRect(p.x+Math.cos(an)*rr2*0.6-0.8,p.y+Math.sin(an)*rr2*0.6+u*u*tb*0.06-0.8,1.6,1.6);}
if(u<0.15){g.globalAlpha=1-u/0.15;g.drawImage(spark,p.x-12,p.y-12,24,24);g.globalAlpha=1;}}
}
function pill(x,y,w,h,fill,line){rr(g,x,y,w,h,h/2);g.fillStyle=fill;g.fill();g.lineWidth=1.5;g.strokeStyle=line||'rgba(242,207,117,.8)';g.stroke();}
function drawTop(){
var y=L.tb*0.36+Math.min(48,L.tb*0.36)/2+6,h=Math.min(30,L.tb*0.24),w=Math.min(W*0.92,360),x=(W-w)/2,i;
if(y+h>L.ry-L.fr-L.ts-6)y=L.ry-L.fr-L.ts-6-h;
if(mode==='free'){
pill(x,y,w,h,'rgba(40,10,70,.9)','#d7a8ff');
txt('のこり '+fs.left+'回',x+w*0.17,y+h/2,h*0.5,'#fff',null);
txt('倍率 ×'+fs.mult,x+w/2,y+h/2,h*0.62,'#ffe27a','#3a0a40');
txt('合計 '+fmt(fs.total)+'枚',x+w*0.83,y+h/2,h*0.5,'#fff',null);
}else if(mode==='hold'){
var lab=['ミニ','マイナー','メジャー','グランド'],mv=[20,50,200,GRAND],cl=['#9fdcff','#9effa8','#ff8ab0','#ffe27a'],bw=w/4;
h*=1.45;y=Math.max(2,Math.min(y,L.ry-L.fr-L.ts-6-h));
for(i=0;i<4;i++){rr(g,x+i*bw+2,y,bw-4,h,10);g.fillStyle='rgba(8,12,36,.92)';g.fill();g.lineWidth=1.5;g.strokeStyle=cl[i];g.stroke();
txt(lab[i],x+i*bw+bw/2,y+h*0.3,Math.min(h*0.3,bw/5),cl[i],null);txt(fmt(mv[i]*hs.bet),x+i*bw+bw/2,y+h*0.68,Math.min(h*0.38,bw/4.2),'#fff',null);}
}else{
w=Math.min(W*0.7,250);x=(W-w)/2;
pill(x,y,w,h,'rgba(8,12,36,.92)');
txt('島の大JP',x+w*0.24,y+h/2,h*0.45,'#bfe6ff',null);
txt(fmt(jpShow)+'枚',x+w*0.66,y+h/2,h*0.6,'#ffe27a','#2a1404');
}
}
var LCOL=['#ffd84a','#4ae0ff','#ff5ca8','#7dff6a','#ff9a3a','#b98cff','#ff4a4a','#4affc8','#fff27a','#5ca0ff'];
function drawShow(){
var t=now-show.t0,ln=show.lines,i,j,k,c,n,l,col,x,y,b=bet(),list=[],cells={};
if(!ln.length&&!show.sc&&!show.coins)return;
var cyc=ln.length?Math.floor(Math.max(0,t-1.2)/0.9)%ln.length:0;
if(t<1.2||ln.length<=1)list=ln;else list=[ln[cyc]];
for(i=0;i<list.length;i++)for(j=0;j<list[i].n;j++)cells[j*3+LINES[list[i].l][j]]=1;
if(show.sc||show.coins)for(c=0;c<5;c++)for(j=0;j<3;j++)if(res.g[c][j]===(show.sc?SCAT:COIN))cells[c*3+j]=1;
g.fillStyle='rgba(2,4,14,.5)';
for(c=0;c<5;c++)for(j=0;j<3;j++)if(!cells[c*3+j])g.fillRect(L.rx+c*L.cw,L.ry+j*L.ch,L.cw,L.ch);
var pu=0.6+0.4*Math.sin(now*8);
for(k in cells){c=Math.floor(k/3);j=k%3;g.save();g.shadowColor='#ffd84a';g.shadowBlur=12;g.lineWidth=2.5;g.strokeStyle='rgba(255,226,122,'+pu+')';rr(g,L.rx+c*L.cw+3,L.ry+j*L.ch+3,L.cw-6,L.ch-6,8);g.stroke();g.restore();}
for(i=0;i<list.length;i++){
l=list[i];col=LCOL[l.l%10];
g.save();g.lineJoin='round';g.lineCap='round';
for(n=0;n<2;n++){
g.beginPath();
for(c=0;c<5;c++){x=cellX(c);y=cellY(LINES[l.l][c]);if(c)g.lineTo(x,y);else g.moveTo(L.rx-4,y);}
g.lineTo(L.rx+5*L.cw+4,y);
g.lineWidth=n?3:10;g.strokeStyle=n?col:'rgba(255,255,255,.25)';if(!n){g.shadowColor=col;g.shadowBlur=14;}else g.shadowBlur=0;g.stroke();
}
g.restore();
if(list.length===1||ln.length<=3){
c=l.n-1;x=cellX(c);y=L.ry+(LINES[l.l][c]+0.85)*L.ch;var v=fmt(l.u*b/3*show.mult),pw=22+v.length*10;
pill(x-pw/2,y-13,pw,26,'rgba(10,8,30,.9)',col);txt(v,x,y,16,'#fff',null);
}
}
}
function drawStops(){
var c,x,y=L.stopY,h=L.stopH-6,on,e;
if(mode==='hold'){txt('のこり',W/2-70,y+h/2,16,'#f6dc92',null);for(c=0;c<3;c++){g.globalAlpha=c<hs.resp?1:0.25;g.drawImage(SPR[COIN],W/2-30+c*40,y+h/2-16,32,32);}g.globalAlpha=1;return;}
for(c=0;c<5;c++){
e=reels[c];on=e.st==='spin'&&now>e.t0+0.12;x=L.rx+c*L.cw+4;
rr(g,x,y,L.cw-8,h,12);
g.fillStyle=on?LG(g,0,y,0,y+h,[0,'#ff7a6a',0.5,'#c8102e',1,'#6a0614']):'rgba(30,36,70,.85)';g.fill();
g.lineWidth=2;g.strokeStyle=on?'#ffe08a':'rgba(242,207,117,.3)';g.stroke();
txt('とめる',x+(L.cw-8)/2,y+h/2,Math.min(15,L.cw*0.21),on?'#fff':'rgba(255,255,255,.35)',on?'#5a0010':null);
}
}
function drawInfo(){
var y=L.infoY,h=L.infoH,w=Math.min(W-24,460),x=(W-w)/2,lw=w*0.36;
dispMed+=(ctx.medals()-dispMed)*0.25;if(Math.abs(ctx.medals()-dispMed)<0.6)dispMed=ctx.medals();
rr(g,x,y,w,h,14);g.fillStyle='rgba(6,10,30,.88)';g.fill();g.lineWidth=2;g.strokeStyle=LG(g,0,y,0,y+h,GOLD);g.stroke();
g.fillStyle='rgba(242,207,117,.35)';g.fillRect(x+lw,y+8,1,h-16);
txt('メダル',x+lw/2,y+h*0.28,12,'#c9b98a',null);
txt(fmt(dispMed),x+lw/2,y+h*0.66,Math.min(24,h*0.42),'#fff',null);
var cwn=curWin(),rx=x+lw+(w-lw)/2;
if(mode==='hold'){
txt('あつめたメダル',rx,y+h*0.28,12,'#c9b98a',null);txt(fmt(hs.total)+'枚',rx,y+h*0.66,Math.min(28,h*0.48),'#ffe27a','#3a1e02');
}else if(cwn>0||mode==='free'){
txt(mode==='free'?'この回の当たり':'当たり',rx,y+h*0.28,12,'#c9b98a',null);
txt(fmt(cwn)+'枚',rx,y+h*0.66,Math.min(28,h*0.48),'#ffe27a','#3a1e02');
if(show&&show.mult>1&&now-show.t0<2)txt('×'+show.mult,x+w-30,y+h/2,22+6*Math.max(0,1-(now-show.t0)*3),'#ff8ae0','#2a0430','900 ');
}else txt(msg,rx,y+h/2,Math.min(15,(w-lw-12)/Math.max(8,msg.length)),'#f3ecda',null);
}
function drawHold(){
var k,c,r,x,y,s=L.s,cl,t,R;
g.fillStyle='rgba(4,6,20,.55)';g.fillRect(L.rx,L.ry,5*L.cw,3*L.ch);
for(k=0;k<15;k++){
c=Math.floor(k/3);r=k%3;x=L.rx+c*L.cw;y=L.ry+r*L.ch;cl=hs.cells[k];
var spinning=hs.spin&&hs.spin.emp[k]&&now<hsCellStop(k);
if(spinning){
g.save();g.beginPath();g.rect(x,y,L.cw,L.ch);g.clip();g.globalAlpha=0.55;
var off=((now*9+k*0.37)%1)*L.ch;g.drawImage(BLR[COIN],x+(L.cw-s)/2,y+off-L.ch+(L.ch-s)/2,s,s);g.drawImage(BLR[COIN],x+(L.cw-s)/2,y+off+(L.ch-s)/2,s,s);
g.restore();g.globalAlpha=1;continue;
}
if(cl&&!(hs.spin&&hs.spin.emp[k]&&now<hsCellStop(k))){
t=hs.spin&&hs.spin.emp[k]?now-hsCellStop(k):9;var sc=t<0.25?1.25-t:1,ss=s*sc;
var done=hs.col>=0&&k<=hs.col;
g.globalAlpha=done?0.45:1;g.drawImage(SPR[cl.k===4?11:COIN],x+(L.cw-ss)/2,y+(L.ch-ss)/2,ss,ss);
if(cl.k!==4)coinLabel(cl,x+L.cw/2,y+L.ch/2,ss,hs.bet);g.globalAlpha=1;
if(k===hs.col&&now-hs.colT<0.3){g.save();g.shadowColor='#fff';g.shadowBlur=20;g.lineWidth=3;g.strokeStyle='#fff6c8';rr(g,x+4,y+4,L.cw-8,L.ch-8,10);g.stroke();g.restore();}
if(t<0.3&&t>0&&Math.random()<0.5)burst(x+L.cw/2,y+L.ch/2,3,1);
}else{g.globalAlpha=0.12;g.drawImage(SPR[COIN],x+(L.cw-s*0.6)/2,y+(L.ch-s*0.6)/2,s*0.6,s*0.6);g.globalAlpha=1;}
}
g.drawImage(shade,L.rx,L.ry,5*L.cw,3*L.ch);
}
function drawOvl(){
var o=ovl,t=now-o.t0,a=Math.min(1,t*4),info=OV[o.kind],cx=W/2,cy=H*0.42,i,b=bet();
if(o.auto&&t>o.auto){closeOvl();return;}
g.fillStyle='rgba(3,4,14,'+(0.68*a)+')';g.fillRect(0,0,W,H);
var u=o.dur?Math.min(1,t/o.dur):1,val=Math.floor(o.val*(1-Math.pow(1-u,2))),title=info[0],tr=-1;
if(o.kind==='big'||o.kind==='seven'||o.kind==='fsout'||o.kind==='hsout'){tr=tierOf(val/b);if(o.kind==='big')title=TIER[Math.max(0,tr)];else if(o.kind==='seven'?tr>=1:tr>=0&&u>=1)title=TIER[tr];}
if(tr>o.tier){if(o.tier>=-1&&t>0.1&&tr>=0){sfx('big');ctx.vibrate(40);}o.tier=tr;o.pop=now;}
var rad=Math.min(W,H)*0.62,rot=now*0.5,gold=o.kind==='fsin'||o.kind==='more'?'200,150,255':o.kind==='jp'?'120,200,255':'255,214,110';
g.save();g.translate(cx,cy);g.rotate(rot);g.beginPath();
for(i=0;i<18;i++){var an=i*TAU/18;g.moveTo(0,0);g.lineTo(Math.cos(an-0.08)*rad,Math.sin(an-0.08)*rad);g.lineTo(Math.cos(an+0.08)*rad,Math.sin(an+0.08)*rad);}
g.fillStyle=RG(g,0,0,0,0,0,rad,[0,'rgba('+gold+','+0.55*a+')',1,'rgba('+gold+',0)']);g.fill();g.restore();
var icon={seven:S7,fsin:SCAT,more:SCAT,hsin:COIN,grand:COIN,jp:11,fsout:SCAT,hsout:COIN}[o.kind];
if(icon!==undefined){var is=Math.min(W,H)*0.24*(0.8+0.2*Math.min(1,t*3));g.drawImage(SPR[icon],cx-is/2,cy-is*1.32,is,is);if(o.kind==='seven'){g.drawImage(SPR[S7],cx-is*1.3,cy-is*1.17,is*0.8,is*0.8);g.drawImage(SPR[S7],cx+is*0.5,cy-is*1.17,is*0.8,is*0.8);}}
var pop=o.pop?Math.max(0,1-(now-o.pop)*4):0,fsz=Math.min(W/(title.length*0.95+1),54)*(1+pop*0.3)*(0.7+0.3*a);
g.save();g.shadowColor='rgba('+gold+',.9)';g.shadowBlur=18;
g.font='900 '+fsz+'px '+MIN;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=fsz*0.18;g.strokeStyle='#2a1404';g.strokeText(title,cx,cy+fsz*0.2);
g.shadowBlur=0;g.fillStyle=LG(g,0,cy-fsz*0.3,0,cy+fsz*0.7,GOLD);g.fillText(title,cx,cy+fsz*0.2);g.restore();
var sub=info[1]?info[1].split('|'):[],sl=0,ssz;for(i=0;i<sub.length;i++)sl=Math.max(sl,sub[i].length);
ssz=Math.min(17,W*0.88/Math.max(8,sl));for(i=0;i<sub.length;i++)txt(sub[i],cx,cy+fsz*0.95+i*ssz*1.4,ssz,'#f3ecda','#05070f');
if(o.val>0){var nsz=Math.min(W/6,50);txt(fmt(val)+'枚',cx,cy+fsz*0.95+(sub.length-1)*ssz*1.4+nsz*0.95,nsz,'#fff6c8','#3a1e02','900 ');if(u<1&&now-coinT>0.09){coinT=now;sfx('coin');}}
if(o.val>0&&u<1&&parts.length<140)fountain(o.val>=10*b?3:1);
if(t>0.8)txt('タップで つぎへ',cx,H-22,13,'rgba(243,236,218,'+(0.5+0.3*Math.sin(now*4))+')',null);
}
// ---------- ボタン ----------
function updBtns(){
if(dead)return;
bBet.innerHTML='入れる<b>'+bet()+'</b>枚';bBet.disabled=busy();
bAuto.innerHTML=auto.left>0?'オート<b>'+auto.left+'</b>やめる':'オート<b>▶</b>';bAuto.className='osl-b'+(auto.left>0?' on':'');
var sp=phase==='spin';
bSpin.innerHTML=ovl?'つぎへ':sp?'とめる':'スピン';bSpin.className='osl-b osl-sp'+(sp?' stop':'');
bSpin.disabled=!ovl&&!sp&&(mode!=='base'||phase!=='idle');
bHelp.disabled=mode!=='base'||phase==='spin';
}
function onTap(px,py){
if(dead)return;
if(modal)return;
if(ovl){tapOvl();return;}
if(phase==='spin'&&mode!=='hold'){
var c=Math.floor((px-L.rx)/L.cw);
if(c>=0&&c<5&&py>L.ry-10&&py<L.stopY+L.stopH+6){if(reels[c].st==='spin'){sfx('click');reels[c].at=now;}}
}
}
function onTouch(e){var t=e.changedTouches&&e.changedTouches[0],b=cv.getBoundingClientRect();if(!t)return;e.preventDefault();onTap(t.clientX-b.left,t.clientY-b.top);}
function onMouse(e){var b=cv.getBoundingClientRect();onTap(e.clientX-b.left,e.clientY-b.top);}
cv.addEventListener('touchstart',onTouch,false);cv.addEventListener('mousedown',onMouse,false);
// ---------- 遊び方・配当表 ----------
function closeModal(){if(modal){wrap.removeChild(modal);modal=null;}}
function openModal(html){
closeModal();modal=document.createElement('div');modal.className='osl-md';
modal.innerHTML='<div class="osl-sh"><button class="osl-x">とじる</button>'+html+'</div>';
modal.onclick=function(e){if(e.target===modal||e.target.className==='osl-x'){sfx('click');closeModal();}};
wrap.appendChild(modal);return modal;
}
function openHelp(){
var b=bet(),m=b/3,i,h='<h2>地中海の宝箱 あそびかた</h2>'+
'<p>① 下の「入れる」で、1回に入れるメダルを 3・6・15枚から えらびます。<br>② 「スピン」で回します。<br>③ 「とめる」で リールを1本ずつ とめられます。でも当たりは、回したときに もう決まっています。とめ方では かわりません。</p>'+
'<h3>当たりかた</h3><p>20本のラインのどれかで、<b>左から</b>同じ絵が3つ以上ならぶと当たりです。いまは '+b+'枚入れたときの枚数を出しています。</p>';
var ord=[S7,TOW,SHIP,TILE,CRY,GRP,LEM,ORG];
for(i=0;i<ord.length;i++)h+='<div class="osl-pt"><canvas data-s="'+ord[i]+'"></canvas><span>'+SNAME[ord[i]]+'<br>3つ <b>'+PAY[ord[i]][0]*m+'</b>枚・4つ <b>'+PAY[ord[i]][1]*m+'</b>枚・5つ <b>'+PAY[ord[i]][2]*m+'</b>枚</span></div>';
h+='<h3>とくべつな絵</h3>'+
'<div class="osl-pt"><canvas data-s="'+WILD+'"></canvas><span><b>ワイルド</b>: 2・3・4本目にだけ出ます。ほかの絵の かわりになります(宝箱と貝のコインの かわりには なりません)。</span></div>'+
'<div class="osl-pt"><canvas data-s="'+SCAT+'"></canvas><span><b>宝箱</b>: どこでも3つで <b>フリースピン10回</b>(メダルはいりません)。当たるたびに 倍率が ×1→×2→×3… と上がります。フリースピン中に また3つで +5回。3つ '+SCPAY[3]*b+'枚・4つ '+SCPAY[4]*b+'枚・5つ '+SCPAY[5]*b+'枚 も もらえます。</span></div>'+
'<div class="osl-pt"><canvas data-s="'+COIN+'"></canvas><span><b>貝のコイン</b>: 6つ以上で <b>ホールド&スピン</b>。コインは その場に のこり、空いたマスだけ回ります。のこり3回、新しいコインが出ると3回に もどります。コインは '+b+'〜'+10*b+'枚・ミニ '+20*b+'・マイナー '+50*b+'・メジャー '+200*b+'枚。<b>15マス ぜんぶ うまると グランド '+fmt(GRAND*b)+'枚</b>。</span></div>'+
'<div class="osl-pt"><canvas data-s="11"></canvas><span><b>島の大JPコイン</b>: ホールド&スピンで ごくまれに出ます。出ると<b>島の大JP</b>(3つの台で ためている メダル)が ぜんぶ もらえます。</span></div>'+
'<div class="osl-pt"><canvas data-s="'+S7+'"></canvas><span><b>セブンボーナス</b>: 7が3つ ならぶと '+150*m+'枚。</span></div>'+
'<h3>20本のライン</h3><div class="osl-ln">';
for(i=0;i<20;i++)h+='<div><canvas data-l="'+i+'" width="100" height="60"></canvas>'+(i+1)+'</div>';
h+='</div><h3>そのほか</h3><p>・300回つづけて ボーナス(フリースピン・ホールド&スピン・セブンボーナス)が ないと、その次は かならずボーナスに なります。<br>'+
'・ながく遊ぶと、入れたメダル100枚につき 平均で およそ96枚が もどるように 作ってあります。へることの ほうが 多いです。<br>'+
'・オートは 10回か25回。ボーナスや大当たりのときに 止められます。</p>'+
'<p class="osl-note">メダルは 本物のお金では ありません。お金で買えず、換金も できません。人に わたすことも できません。遊びすぎに 気をつけてね。</p>';
var md=openModal(h),cs=md.getElementsByTagName('canvas'),x,n,c,r;
for(i=0;i<cs.length;i++){
x=cs[i].getContext('2d');
if(cs[i].getAttribute('data-s')!==null){cs[i].width=100;cs[i].height=100;x.drawImage(SPR[+cs[i].getAttribute('data-s')],0,0,100,100);}
else{
n=+cs[i].getAttribute('data-l');x.fillStyle='#0b1230';x.fillRect(0,0,100,60);
for(c=0;c<5;c++)for(r=0;r<3;r++){x.fillStyle=LINES[n][c]===r?LCOL[n%10]:'rgba(255,255,255,.12)';x.fillRect(c*20+2,r*20+2,16,16);}
}
}
}
function openAuto(){
var md=openModal('<h2>オート</h2><p>自動で 続けて回します。</p>'+
'<label class="osl-ck"><input type="checkbox" id="oa1"'+(autoOpt.bonus?' checked':'')+'>ボーナスに なったら とめる</label>'+
'<label class="osl-ck"><input type="checkbox" id="oa2"'+(autoOpt.big?' checked':'')+'>大当たりで とめる</label>'+
'<label class="osl-ck"><input type="checkbox" id="oa3"'+(autoOpt.half?' checked':'')+'>メダルが はじめの半分に なったら とめる</label>'+
'<div class="osl-row"><button class="osl-b" data-n="10"><b>10</b>回</button><button class="osl-b" data-n="25"><b>25</b>回</button></div>');
var bs=md.getElementsByTagName('button'),i;
for(i=0;i<bs.length;i++)if(bs[i].getAttribute('data-n'))bs[i].onclick=function(){
autoOpt={bonus:md.querySelector('#oa1').checked,big:md.querySelector('#oa2').checked,half:md.querySelector('#oa3').checked};
auto.left=+this.getAttribute('data-n');auto.start=ctx.medals();save();closeModal();sfx('click');updBtns();startSpin();
};
}
// ---------- まわす ----------
function tick(dt,t){
if(dead)return;
now+=dt;
for(var i=0;i<timers.length;i++)if(now>=timers[i].at){var f=timers[i].fn;timers.splice(i,1);i--;f();if(dead)return;}
tickReels(dt);tickParts(dt);
if(now-jpT>0.5){jpT=now;jpShow=ctx.jp.get();}
render();
}
function destroy(){
if(dead)return;
try{quickFinish();}catch(e){}
dead=true;timers=[];parts=[];
cv.removeEventListener('touchstart',onTouch,false);cv.removeEventListener('mousedown',onMouse,false);
closeModal();if(wrap.parentNode)wrap.parentNode.removeChild(wrap);
}
resize();
return{
tick:tick,resize:resize,destroy:destroy,
// 試し用: window.__G.force('free' | 'hold' | 'seven' | 'big' | 'mega' | 'tease' | 'grand' | 'jp' | 'win')
force:function(k){force=k||'';},
spin:function(){onSpinBtn();},help:openHelp,
state:function(){return{mode:mode,phase:phase,ovl:ovl?ovl.kind:'',since:since,unpaid:unpaid,fs:fs,hsResp:hs?hs.resp:-1,msg:msg,reels:reels.map(function(e){return e.st+(e.tease?'*':'');}).join(','),now:now};}
};
}
slot.title='地中海の宝箱(スロット)';
slot.M={sim:sim,PAY:PAY,LINES:LINES,decideBase:decideBase,evalGrid:evalGrid};
GAMES.slot=slot;
})();
