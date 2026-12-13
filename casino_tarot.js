/* オブラ・エテルナ メダルの大広間 ── タロットの台「星詠みのアルカナ」(2026-12-06)
   ノブさん「タロットカードの仕組みを完全に作り上げて、その仕組みを使った何かしらのものを作りたい。タロットカードメインの何かを」
   部品: tarot_core.js(window.OBRA_TAROT。78枚の意味・並べ方・読み・カードの絵)を 同じフォルダから 読みこむ。
   遊び 1「じっくり占い」(メダルは使わない): 並べ方を えらぶ → 指で まぜる → カット → 1枚ずつ めくる → 1枚ずつの意味 → 全体の読み。
            1日1回の「きょうの1枚」。引いたカードの 図鑑(そろえても 物は もらえない。記念の 記録)。
   遊び 2「運命の三枚」(メダル): 山から 3枚 引いて、役で メダルが もどる。運命の輪が 出たら 輪のチャンス。
            当たり外れは「かける」を押した 瞬間の くじ(本物と 同じ 78枚の 山を まぜて 3枚)で 決まる。めくる演出は それを 見せるだけ。
            もどる割合 約95%(下の sim で確認)。決まり: docs/medal_dai.md・docs/medal_kimari.md
   (メダルは お金と関係ない・「次は当たりそう」と言わない・天井なし。演出は「いま遊んだ 1回」の結果だけ) */
(function(){
'use strict';
var GAMES=window.OBRA_casino_games=window.OBRA_casino_games||{};
var TAU=Math.PI*2,PI=Math.PI;
// ---------- 部品(tarot_core.js)を 同じフォルダから 読みこむ ----------
var BASE=(function(){try{var s=document.currentScript&&document.currentScript.src;if(s)return s.replace(/[^\/]*$/,'');}catch(e){}return '';})();
var CORE={st:window.OBRA_TAROT?2:0,cb:[]};
function loadCore(cb){
if(window.OBRA_TAROT){CORE.st=2;if(cb)cb(true);return;}
if(cb)CORE.cb.push(cb);if(CORE.st===1||CORE.st===3){if(CORE.st===3&&cb)cb(false);return;}
CORE.st=1;var s=document.createElement('script');s.src=BASE+'tarot_core.js';
function done(){CORE.st=window.OBRA_TAROT?2:3;var a=CORE.cb;CORE.cb=[];for(var i=0;i<a.length;i++)a[i](CORE.st===2);}
s.onload=done;s.onerror=done;(document.head||document.body).appendChild(s);}
loadCore(null);
// ================= くじ「運命の三枚」(数字だけ。見た目とは 別) =================
// 78枚の山を まぜて 上から 3枚。役は 下の表。払いは かけた枚数 × 倍率(かけた分も ふくむ)。
// 運命の輪(10番)が 3枚の中に あると、輪のチャンス(12マス: ×1〜×8 を 追加)。
// 太陽・審判・世界(19・20・21)の 大アルカナ連番は 島の大JP も。
var BETS=[1,3,5,10,20,30];
var PAY={mseq:150,sanmi:80,sflush:80,court3:15,major3:10,seq:8,flush:5,pair:1,major2:1,major1:0,none:0};
var HN={mseq:'大アルカナ連番',sanmi:'同じ数 3枚',sflush:'スートの 連番',court3:'人物札 3枚',major3:'大アルカナ 3枚',seq:'数の 連番',flush:'同じスート 3枚',pair:'同じ数 2枚',major2:'大アルカナ 2枚',major1:'',none:''};
var HORDER=['mseq','sanmi','sflush','court3','major3','seq','flush','pair','major2'];
var TIER={mseq:4,sanmi:4,sflush:4,court3:3,major3:2,seq:2,flush:2,pair:1,major2:1,major1:0,none:0};
var WHEEL=[1,2,1,3,2,5,1,2,3,1,8,2];
function cinfo(id){if(id<22)return{M:true,n:id,s:-1};var k=id-22;return{M:false,s:Math.floor(k/14),n:k%14+1};}
function consec(a){a=a.slice().sort(function(x,y){return x-y;});return a[1]===a[0]+1&&a[2]===a[1]+1;}
function classify(ids){
var c=[cinfo(ids[0]),cinfo(ids[1]),cinfo(ids[2])],nM=(c[0].M?1:0)+(c[1].M?1:0)+(c[2].M?1:0),r,s;
if(nM===3)return consec([c[0].n,c[1].n,c[2].n])?'mseq':'major3';
if(nM===0){r=[c[0].n,c[1].n,c[2].n];s=[c[0].s,c[1].s,c[2].s];
if(r[0]===r[1]&&r[1]===r[2])return 'sanmi';
if(r[0]>10&&r[1]>10&&r[2]>10)return 'court3';
var fl=s[0]===s[1]&&s[1]===s[2],sq=consec(r);
if(fl&&sq)return 'sflush';if(fl)return 'flush';if(sq)return 'seq';
if(r[0]===r[1]||r[1]===r[2]||r[0]===r[2])return 'pair';return 'none';}
if(nM===2)return 'major2';
var m=[];for(var i=0;i<3;i++)if(!c[i].M)m.push(c[i]);
return m[0].n===m[1].n?'pair':'major1';}
function shuf(R){var d=[],k,m,t;for(k=0;k<78;k++)d.push(k);for(k=77;k>0;k--){m=Math.floor(R()*(k+1));t=d[k];d[k]=d[m];d[m]=t;}return d;}
var PRES={cat:'flush',run:'major3',ball:'court3',rainbow:'sanmi'};
function decide(R,force){
var d=shuf(R),ids=d.slice(0,3),k=classify(ids),t;if(force&&PRES[force])force=PRES[force];
if(force&&(PAY[force]!==undefined||force==='jp'||force==='wheel'||force==='wheel8')){
if(force==='jp'){ids=[19,20,21];for(t=2;t>0;t--){var m=Math.floor(R()*(t+1)),x=ids[t];ids[t]=ids[m];ids[m]=x;}}
else for(t=0;t<300000;t++){d=shuf(R);ids=d.slice(0,3);k=classify(ids);var hw=ids.indexOf(10)>=0;
if(force==='wheel'||force==='wheel8'){if(hw)break;}else if(k===force&&!(k==='mseq'&&ids.indexOf(19)>=0&&ids.indexOf(20)>=0&&ids.indexOf(21)>=0))break;}
k=classify(ids);}
var o={ids:ids,k:k,mult:PAY[k],wheel:ids.indexOf(10)>=0,seg:-1,wm:0,jp:false};
if(o.wheel){o.seg=force==='wheel8'?10:Math.floor(R()*WHEEL.length);o.wm=WHEEL[o.seg];}
if(k==='mseq'&&ids.indexOf(19)>=0&&ids.indexOf(20)>=0&&ids.indexOf(21)>=0)o.jp=true;
o.pay=o.mult+o.wm;return o;}
// 数字だけで n 回 遊んで、もどる割合を 確かめる(1枚がけ。島の大JP は jpA 枚として 別に 数える)
function sim(n,jpA){
var R=Math.random,i,o,inn=0,out=0,pj=0,hits=0,ws=0,wsum=0,cnt={},big=0;jpA=jpA||1500;
for(i=0;i<n;i++){inn+=1;o=decide(R,'');out+=o.pay;if(o.pay>0)hits++;if(o.pay>1)big++;if(o.wheel){ws++;wsum+=o.wm;}if(o.jp)pj+=jpA;cnt[o.k]=(cnt[o.k]||0)+1;}
function r4(x){return Math.round(x*10000)/10000;}var per={};for(var k in cnt)per[k]=r4(cnt[k]/n);
return{plays:n,rtp:r4(out/inn),rtpWithJp:r4((out+pj)/inn),hitRate:r4(hits/n),plusRate:r4(big/n),wheelRate:r4(ws/n),wheelAvg:r4(wsum/Math.max(1,ws)),jpHits:pj/jpA,hands:per};}
// ================= 見せ方(くじの あとで 決める。もどる割合には 関係ない) =================
// 期待の色: 0青 1緑 2赤 3金 4虹(虹は 当たり(かけた分より 多く もどる)のときだけ)
function wpick(R,w){var t=0,i,x;for(i=0;i<w.length;i++)t+=w[i];x=R()*t;for(i=0;i<w.length;i++){x-=w[i];if(x<0)return i;}return 0;}
var COLW=[[58,30,10,2,0],[40,35,20,5,0],[5,20,40,28,7],[0,5,30,40,25],[0,0,15,40,45]];
function reachOf(a,b){var x=cinfo(a),y=cinfo(b);
if(x.M&&y.M)return Math.abs(x.n-y.n)<=2&&x.n!==y.n?'mseq':'major3';
if(!x.M&&!y.M){if(x.n===y.n)return 'sanmi';if(x.s===y.s)return Math.abs(x.n-y.n)<=2?'sflush':'flush';if(x.n>10&&y.n>10)return 'court3';if(Math.abs(x.n-y.n)<=2)return 'seq';}
return '';}
function planM(R,o,force){
var tr=TIER[o.k],p={col:0,yk:[],reach:reachOf(o.ids[0],o.ids[1]),st:'n',lose:Math.floor(R()*5)};
p.col=wpick(R,COLW[tr]);if(tr<2&&p.col>3)p.col=3;
function q(a,b){return R()<(tr>=2?a:b);}
if(q(0.55,0.12))p.yk.push('serif');if(q(0.35,0.06))p.yk.push('ball');if(q(0.3,0.05))p.yk.push('shoot');if(q(0.28,0.05))p.yk.push('candle');if(R()<(tr>=2?0.18:0.05))p.yk.push('cat');
while(p.yk.length>3)p.yk.splice(Math.floor(R()*p.yk.length),1);
if(p.reach)p.st=['n','cat','run','ball'][wpick(R,tr>=2?[25,22,22,31]:[60,15,15,10])];
if(force==='rainbow'){p.col=tr>=2?4:3;}
if(force==='cat'||force==='run'||force==='ball')p.st=force;
if(force==='yokoku')p.yk=['serif','ball','shoot','candle','cat'];
if(force&&force.indexOf('yk_')===0)p.yk=[force.slice(3)];
return p;}
// ================= 絵の道具 =================
var MIN='"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif',SANS='"Hiragino Sans","Noto Sans JP",system-ui,sans-serif';
function mk(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;}
function LG(g,x0,y0,x1,y1,a){var r=g.createLinearGradient(x0,y0,x1,y1),i;for(i=0;i<a.length;i+=2)r.addColorStop(a[i],a[i+1]);return r;}
function RG(g,x,y,r0,r1,a){var r=g.createRadialGradient(x,y,r0,x,y,r1),i;for(i=0;i<a.length;i+=2)r.addColorStop(a[i],a[i+1]);return r;}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function circ(g,x,y,r){g.beginPath();g.arc(x,y,Math.max(0.1,r),0,TAU);}
function ell(g,x,y,rx,ry){g.save();g.translate(x,y);g.scale(Math.max(0.01,rx),Math.max(0.01,ry));g.beginPath();g.arc(0,0,1,0,TAU);g.restore();}
function poly(g,p){g.beginPath();g.moveTo(p[0],p[1]);for(var i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();}
function star(g,x,y,n,r,ri,rot){g.beginPath();for(var k=0;k<n*2;k++){var a=(rot===undefined?-PI/2:rot)+k*PI/n,q=k%2?ri:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}g.closePath();}
function spark4(g,x,y,r){g.beginPath();g.moveTo(x,y-r);g.quadraticCurveTo(x,y,x+r,y);g.quadraticCurveTo(x,y,x,y+r);g.quadraticCurveTo(x,y,x-r,y);g.quadraticCurveTo(x,y,x,y-r);}
function heart(g,x,y,s){g.beginPath();g.moveTo(x,y+s*0.9);g.bezierCurveTo(x-s*1.4,y-s*0.1,x-s*0.6,y-s*1.1,x,y-s*0.35);g.bezierCurveTo(x+s*0.6,y-s*1.1,x+s*1.4,y-s*0.1,x,y+s*0.9);g.closePath();}
function fmt(n){n=Math.floor(n);return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');}
var MINQ=MIN.replace(/"/g,"'");
var LVC=['#4a8aff','#3ad07a','#ff3a4a','#ffc832','#ff7ae0'],LVN=['青','緑','赤','金','虹'];
function rainbow(g,x0,y0,x1,y1,sh){var a=['#ff5a7a','#ffb03a','#fff05a','#5aff9a','#5ac8ff','#b07aff','#ff5a7a'],r=g.createLinearGradient(x0,y0,x1,y1);for(var i=0;i<7;i++)r.addColorStop(((i/6)+(sh||0))%1,a[i]);return r;}
function colStyle(g,c,x0,y0,x1,y1,t){return c===4?rainbow(g,x0,y0,x1,y1,(t||0)%1):LVC[c];}
function today(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
// ================= 台 =================
function tarot(ctx){
var root=ctx.root,dead=false,now=0,SPD=1,R=Math.random;
var T=window.OBRA_TAROT||null;
var SV=null;try{SV=ctx.load('tarot');}catch(e){SV=null;}
var st={bet:3,rev:0.5,seen:{},daily:null,plays:0,wins:0,best:0,wheel:0,jp:0,hands:{},fort:0,spreads:{}};
if(SV&&typeof SV==='object')for(var kk in SV)if(SV.hasOwnProperty(kk))st[kk]=SV[kk];
if(BETS.indexOf(st.bet)<0)st.bet=3;if(!st.seen||typeof st.seen!=='object')st.seen={};if(!st.hands)st.hands={};if(!st.spreads)st.spreads={};
function save(){try{ctx.save('tarot',st);}catch(e){}}
function sfx(n){try{ctx.sfx(n);}catch(e){}}
function vib(ms){try{ctx.vibrate(ms);}catch(e){}}
function seen(id,rev){var nw=!st.seen[id],a=st.seen[id]||[0,0];a[rev?1:0]++;st.seen[id]=a;return nw;}
function newMark(c){pop('NEW!',c.x,c.y-c.h*c.sc*0.5-14,Math.max(20,Math.min(28,W*0.065)),'#ffd76a',1.6,{rise:1});snd('kira');burst(c.x,c.y-c.h*c.sc*0.5,8,'star','#fff6c0',120,0.7);}
// ---------- 音(台が 自分で 作る。ctx.ac が ないときは ctx.sfx に もどる。音は ひかえめ・同じ音の 連打は 間引く) ----------
var AU={c:null,o:null,nb:null,last:{},w:0,n:0};
var SFB={flip:'click',deal:'reel',swish:'spin',chime:'win',mystic:'tease',heart:'',roll:'tease',fanfare:'big',coin:'coin',boing:'lose',meow:'click',whoosh:'spin',thunder:'drop',kira:'coin',bell:'stop',gong:'drop',tick:'reel',zuko:'lose',magic:'tease',choir:'win',purr:'',pop:'click',jaan:'big'};
function auc(){if(AU.c)return AU.c.state==='closed'?null:AU.c;var c=null;try{c=ctx.ac?ctx.ac():null;}catch(e){c=null;}if(!c||!c.createOscillator)return null;
try{AU.o=c.createGain();AU.o.gain.value=1;AU.o.connect(c.destination);var n=c.sampleRate|0,b=c.createBuffer(1,n,c.sampleRate),dd=b.getChannelData(0);for(var i=0;i<n;i++)dd[i]=Math.random()*2-1;AU.nb=b;AU.c=c;}catch(e){return null;}return c;}
function os(c,f,len,vol,type,f2,dl,lfo,lfd){var t=c.currentTime+(dl||0),o=c.createOscillator(),gn=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+len);
gn.gain.setValueAtTime(0.0001,t);gn.gain.linearRampToValueAtTime(vol,t+0.012);gn.gain.exponentialRampToValueAtTime(0.0004,t+len);o.connect(gn);gn.connect(AU.o);
if(lfo){var l=c.createOscillator(),lg=c.createGain();l.frequency.value=lfo;lg.gain.value=lfd||8;l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+len+0.05);}o.start(t);o.stop(t+len+0.05);}
function nz(c,len,vol,ft,f1,f2,q,dl,am,at){var t=c.currentTime+(dl||0),s=c.createBufferSource(),fl=c.createBiquadFilter(),gn=c.createGain();s.buffer=AU.nb;s.loop=true;fl.type=ft||'bandpass';fl.frequency.setValueAtTime(f1,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+len);fl.Q.value=q||1;
gn.gain.setValueAtTime(0.0001,t);gn.gain.linearRampToValueAtTime(vol,t+(at||Math.min(0.015,len*0.3)));gn.gain.exponentialRampToValueAtTime(0.0004,t+len);s.connect(fl);fl.connect(gn);
if(am){var a=c.createGain(),l=c.createOscillator(),lg=c.createGain();a.gain.value=0.5;l.type='square';l.frequency.value=am;lg.gain.value=0.5;l.connect(lg);lg.connect(a.gain);gn.connect(a);a.connect(AU.o);l.start(t);l.stop(t+len+0.05);}else gn.connect(AU.o);
s.start(t,Math.random()*0.5);s.stop(t+len+0.05);}
function snd(n,v){
var k=performance.now();if(AU.last[n]&&k-AU.last[n]<(n==='tick'||n==='coin'||n==='flip'?55:110))return;AU.last[n]=k;if(k-AU.w>150){AU.w=k;AU.n=0;}if(++AU.n>6)return;
var c=auc();if(!c){if(SFB[n])sfx(SFB[n]);return;}v=v||1;var i;
try{
if(n==='flip'){nz(c,0.09,0.06*v,'highpass',2500,6000,0.8);os(c,900,0.05,0.025,'square',500,0.03);}
else if(n==='deal')nz(c,0.13,0.05*v,'bandpass',900,3000,1.2);
else if(n==='swish'){for(i=0;i<6;i++)nz(c,0.06,0.035,'bandpass',1800+i*300,3500,1.4,i*0.045);}
else if(n==='chime'){var C=[784,988,1175,1568];for(i=0;i<4;i++)os(c,C[i],0.5,0.035,'triangle',0,i*0.08);}
else if(n==='mystic'){os(c,220,1.6,0.03,'sine',0,0,0.7,3);os(c,330,1.6,0.022,'sine',0,0.1,0.9,3);os(c,440*1.26,1.4,0.016,'triangle',0,0.25,5,4);}
else if(n==='heart'){os(c,62,0.13,0.08,'sine',38);os(c,56,0.13,0.06,'sine',36,0.19);}
else if(n==='roll')nz(c,v>1?v:1.4,0.05,'bandpass',900,1400,0.9,0,28,0.4);
else if(n==='fanfare'){var F=[523,659,784,1047,784,1047,1319],TT=[0,0.12,0.24,0.38,0.56,0.66,0.8];for(i=0;i<F.length;i++){os(c,F[i],i===F.length-1?0.8:0.18,0.045,'square',0,TT[i]);os(c,F[i]/2,i===F.length-1?0.8:0.18,0.03,'triangle',0,TT[i]);}}
else if(n==='coin'){os(c,1800+Math.random()*300,0.12,0.03,'square',0);os(c,2600,0.18,0.025,'sine',0,0.05);}
else if(n==='boing')os(c,140,0.42,0.06*v,'sine',520,0,13,60);
else if(n==='meow'){os(c,560,0.18,0.04,'triangle',880,0,7,20);os(c,880,0.28,0.035,'triangle',520,0.17,6,25);}
else if(n==='whoosh')nz(c,0.38,0.06,'bandpass',400,3200,1.1);
else if(n==='thunder'){nz(c,0.12,0.07*v,'highpass',2500,0,0.7);nz(c,1.3,0.07*v,'lowpass',900,120,0.7,0.04);}
else if(n==='kira'){os(c,1900,0.35,0.03,'sine');os(c,2850,0.45,0.025,'sine',0,0.08);os(c,3800,0.5,0.018,'sine',0,0.16);}
else if(n==='bell'){os(c,880,1.3,0.04,'sine');os(c,880*2.76,0.9,0.015,'sine');os(c,880*5.4,0.5,0.008,'sine');}
else if(n==='gong'){os(c,110,1.8,0.06,'sine',104);os(c,110*2.3,1.4,0.02,'sine');nz(c,0.4,0.03,'lowpass',600,0,0.7);}
else if(n==='tick')os(c,1400,0.03,0.03,'square');
else if(n==='zuko'){os(c,900,0.55,0.05,'sine',180);os(c,90,0.2,0.07,'sine',50,0.5);}
else if(n==='magic'){for(i=0;i<8;i++)os(c,520*Math.pow(1.19,i),0.25,0.025,'triangle',0,i*0.05);nz(c,0.8,0.025,'highpass',6000,0,0.6,0.1);}
else if(n==='choir'){var H=[262,330,392,523];for(i=0;i<4;i++)os(c,H[i],1.5,0.018,'triangle',0,i*0.03,5.2,3);}
else if(n==='purr')nz(c,0.9,0.05,'lowpass',260,0,0.8,0,24,0.1);
else if(n==='pop')os(c,380,0.12,0.05*v,'sine',980);
else if(n==='jaan'){var J=[262,330,392,523];for(i=0;i<4;i++)os(c,J[i]*(1+0.004*i),1.0,0.025,'sawtooth',0,0,5,2);nz(c,0.9,0.05,'highpass',4000,0,0.6);}
}catch(e){}}
// ---------- 画面の部品 ----------
var wrap=document.createElement('div');wrap.className='otr';root.appendChild(wrap);
var css=document.createElement('style');
css.textContent='.otr{position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;background:#0a0618;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;font-family:'+SANS+';color:#f3ecda}'+
'.otr-cv{position:absolute;left:0;top:0;display:block}'+
'.otr-bar{position:absolute;display:flex;align-items:center;justify-content:space-around;box-sizing:border-box;padding:6px;padding-bottom:max(6px,env(safe-area-inset-bottom));background:linear-gradient(180deg,#26144a,#0a0618);border-top:1px solid rgba(227,194,122,.55)}'+
'.otr-bar.v{flex-direction:column;border-top:0;border-left:1px solid rgba(227,194,122,.55);padding:10px 8px}'+
'.otr-b{-webkit-appearance:none;appearance:none;border:2px solid rgba(227,194,122,.8);background:linear-gradient(180deg,#3a2066,#160c30);color:#f6dc92;border-radius:16px;font-family:inherit;font-weight:700;font-size:13px;line-height:1.15;min-width:60px;min-height:60px;padding:4px 6px;margin:2px;box-shadow:0 3px 0 #04020a,inset 0 1px 0 rgba(255,255,255,.15)}'+
'.otr-b:active{transform:translateY(2px);box-shadow:0 1px 0 #04020a}.otr-b b{display:block;font-size:19px;color:#fff3c4}.otr-b.on{background:linear-gradient(180deg,#a0183a,#4a0818);border-color:#ffd77a}.otr-b[disabled]{opacity:.38}.otr-b.hide{visibility:hidden}'+
'.otr-sp{width:94px;height:94px;min-height:94px;border-radius:50%;border:4px solid #f0d08a;background:radial-gradient(circle at 50% 32%,#fff0b8 0,#e7ae3c 40%,#8d5c12 78%,#4a2f06 100%);color:#2a1604;font-family:'+MIN+';font-weight:900;font-size:20px;box-shadow:0 0 0 3px #2a1450,0 0 24px rgba(255,205,110,.6),0 5px 0 #04020a}'+
'.otr-sp.c0{background:radial-gradient(circle at 50% 32%,#d8e8ff 0,#3a7ae2 42%,#0a2a7a 82%);color:#fff}.otr-sp.c1{background:radial-gradient(circle at 50% 32%,#d8ffe8 0,#2ac06a 42%,#0a5a2a 82%);color:#fff}'+
'.otr-sp.c2{background:radial-gradient(circle at 50% 32%,#ffe0e0 0,#ff2a3a 40%,#7a0010 82%);color:#fff}.otr-sp.c3{background:radial-gradient(circle at 50% 32%,#fffbe0 0,#ffc832 42%,#8a5a00 82%);color:#3a2000}'+
'.otr-sp.c4{background:conic-gradient(#ff5a7a,#ffb03a,#fff05a,#5aff9a,#5ac8ff,#b07aff,#ff5a7a);color:#fff;text-shadow:0 1px 3px #000}.otr-sp.go{animation:otrP .3s ease-in-out infinite alternate}'+
'@keyframes otrP{from{transform:scale(1)}to{transform:scale(1.08)}}'+
'.otr-md{position:absolute;left:0;top:0;right:0;bottom:0;background:rgba(4,2,12,.86);display:flex;align-items:center;justify-content:center;z-index:5}'+
'.otr-md.low{align-items:flex-end;background:rgba(4,2,12,.5)}'+
'.otr-sh{width:94%;max-width:560px;max-height:92%;overflow:auto;-webkit-overflow-scrolling:touch;background:linear-gradient(#22123e,#0c0820);border:2px solid #e3c27a;border-radius:18px;padding:12px 16px 18px;color:#f3ecda;font-size:15px;line-height:1.7;box-sizing:border-box;touch-action:pan-y}'+
'.otr-md.low .otr-sh{max-height:74%;border-radius:18px 18px 0 0;width:100%;margin:0}'+
'.otr-sh h2{font-family:'+MIN+';color:#f2cf75;margin:4px 0 6px;font-size:21px}.otr-sh h3{color:#9fd3ff;margin:14px 0 6px;font-size:16px;border-bottom:1px solid rgba(227,194,122,.35)}'+
'.otr-sh p{margin:6px 0}.otr-sh b{color:#ffe08a}.otr-x{float:right;-webkit-appearance:none;border:2px solid #e3c27a;background:#3a2066;color:#f6dc92;border-radius:999px;font-size:15px;font-weight:700;padding:8px 16px;margin-left:8px}'+
'.otr-big{display:block;width:100%;-webkit-appearance:none;border:2px solid #e3c27a;background:linear-gradient(180deg,#4a2a7a,#1e1040);color:#fff3c4;border-radius:16px;font-family:inherit;font-size:17px;font-weight:700;padding:12px 14px;margin:8px 0;text-align:left;line-height:1.45}'+
'.otr-big small{display:block;font-size:14px;color:#d8cba8;font-weight:500}.otr-big.gold{background:linear-gradient(180deg,#c8902a,#6a4410);color:#fff}'+
'.otr-chips{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}.otr-chip{-webkit-appearance:none;border:2px solid rgba(227,194,122,.6);background:#20103e;color:#f6dc92;border-radius:999px;font-size:15px;font-weight:700;padding:8px 14px;font-family:inherit}.otr-chip.on{background:#c8902a;color:#fff;border-color:#ffe08a}'+
'.otr-card{display:flex;align-items:flex-start;clear:both}.otr-card canvas{flex:0 0 auto;border-radius:8px;margin-right:12px}.otr-card>div{flex:1 1 auto;min-width:0}.otr-top{overflow:hidden;margin-bottom:6px;line-height:44px}.otr-kw{display:inline-block;background:rgba(232,197,106,.18);border:1px solid rgba(232,197,106,.5);border-radius:999px;padding:0 9px;margin:2px 3px 2px 0;font-size:14px}'+
'.otr-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));grid-gap:6px}.otr-g div{text-align:center;font-size:12px;line-height:1.2;color:#d8cba8}.otr-g canvas{width:46px;height:78px;border-radius:5px;display:block;margin:0 auto 2px}'+
'.otr-sum p{padding:6px 8px;background:rgba(255,255,255,.05);border-radius:10px}.otr-note{font-size:13px;color:#b9ad8c;border-top:1px solid rgba(227,194,122,.3);margin-top:14px;padding-top:8px}'+
'.otr-tag{display:inline-block;border-radius:6px;padding:0 6px;margin-right:4px;font-size:13px;font-weight:700;color:#1a0e30}'+
'.otr-bar.v .otr-b{min-height:48px;padding:2px 4px}.otr-bar.v .otr-sp{width:80px;height:80px;min-height:80px}'+
'@media (max-width:359px){.otr-b{min-width:52px;padding:4px 3px;font-size:12px}.otr-sp{width:82px;height:82px;min-height:82px;font-size:18px}}';
wrap.appendChild(css);
var cv=document.createElement('canvas');cv.className='otr-cv';wrap.appendChild(cv);
var g=cv.getContext('2d');
var bar=document.createElement('div');bar.className='otr-bar';wrap.appendChild(bar);
function btn(cls,html,fn){var b=document.createElement('button');b.className='otr-b '+cls;b.innerHTML=html;b.onclick=function(e){e.preventDefault();e.stopPropagation();if(!dead)fn();};bar.appendChild(b);return b;}
var bMenu=btn('','<b>☰</b>メニュー',function(){sfx('click');openMenu();});
var bL=btn('','',function(){leftBtn();});
var bMain=btn('otr-sp','',function(){mainBtn();});
var bR=btn('','',function(){rightBtn();});
var bHome=btn('','<b>⌂</b>もどる',function(){sfx('click');goHome();});
var modal=null;
// ---------- 状態 ----------
var mode='home',phase='idle',force='',auto=false,ffw=false;
var timers=[],TW=[],PT=[],RG2=[],TXT=[],CARDS=[],BOLT=[];
var msg='',msgT=0,face='n',faceT=0,bubbleC=-1,ballC=-1,ballA=0;
var shk=0,flashA=0,flashC='#fff',dimA=0,lbA=0,raysA=0,raysC='#ffe08a',frameC=-1,frameA=0,camRot=0;
var CUT=null,WH=null,BAN=null,CAT={on:false,x:-60,y:0,tx:0,ty:0,pose:'walk',t:0,flip:false,onCard:null,sp:90},wt=null;
var O=null,PL=null,due=0,jpDue=false,won=0,lastWin=null;
var LINK=null,FT={spread:'three',topic:'kokoro',items:null,deck:null,i:0,daily:false,stirD:0,stirT:0,pile:-1,ptr:null};
var LOADMSG=T?'':'カードを よみこみ中…';
function later(s,fn){timers.push({at:now+s,fn:fn});}
function clearTimers(){timers=[];}
var EZ=[function(k){return k;},function(k){return 1-Math.pow(1-k,3);},function(k){return k*k*k;},function(k){var c=1.7;k-=1;return 1+k*k*((c+1)*k+c);},function(k){return 0.5-0.5*Math.cos(PI*k);}];
function tw(o,to,d,ez,dl){TW.push({o:o,to:to,f:null,t0:now+(dl||0),d:Math.max(0.001,d),ez:ez||0});}
function tickTw(){for(var i=0;i<TW.length;i++){var w=TW[i],k=(now-w.t0)/w.d,p,e;if(k<0)continue;if(!w.f){w.f={};for(p in w.to)w.f[p]=w.o[p];}if(k>1)k=1;e=EZ[w.ez](k);for(p in w.to)w.o[p]=w.f[p]+(w.to[p]-w.f[p])*e;if(k>=1){TW.splice(i,1);i--;}}}
function say(t,fc,col){msg=t;msgT=now;if(fc){face=fc;faceT=now+2.2;}bubbleC=col===undefined?-1:col;}
// ---------- 大きさ ----------
var W=390,H2=650,DPR=1,lowQ=false,L={},BG=null,MIRA={},PAYC=null,payHL='';
function resize(){
if(dead)return;
var rw=root.clientWidth||390,rh=root.clientHeight||700,land=rw>rh*1.15,bh,bw;
DPR=Math.min(lowQ?1.25:2,window.devicePixelRatio||1);
if(land){bw=Math.max(150,Math.min(200,rw*0.19));W=rw-bw;H2=rh;bar.className='otr-bar v';bar.style.cssText='top:0;bottom:0;right:0;width:'+bw+'px';}
else{bh=Math.max(86,Math.min(108,rh*0.14));W=rw;H2=rh-bh;bar.className='otr-bar';bar.style.cssText='left:0;right:0;bottom:0;height:'+bh+'px';}
cv.width=Math.round(W*DPR);cv.height=Math.round(H2*DPR);cv.style.width=W+'px';cv.style.height=H2+'px';
var tb=Math.max(108,Math.min(150,H2*0.19));
L={land:land,tb:tb,ms:tb*0.95,mx:6,my:4,bx:tb*0.86+6,by:10,bw:W-tb*0.86-16,bh:Math.min(tb-26,84)};
L.ty=tb;L.th=H2-tb;
// 運命の三枚
var ptH=L.land?0:Math.min(132,L.th*0.26);L.pt={x:8,y:H2-ptH-6,w:W-16,h:ptH};
var area=L.th-ptH-16;L.cw=Math.min(W*0.27,area*0.62/1.7,150);L.ch=L.cw*1.7;
L.cy=L.ty+area*0.56;L.slot=[W/2-L.cw*1.12,W/2,W/2+L.cw*1.12];L.deck={x:W-L.cw*0.42-10,y:L.ty+L.cw*0.36+10};
if(L.land){L.pt={x:W*0.7,y:L.ty+8,w:W*0.3-8,h:L.th-16};L.slot=[W*0.35-L.cw*1.12,W*0.35,W*0.35+L.cw*1.12];L.deck={x:W*0.62,y:L.ty+L.cw*0.62+14};}
buildBG();buildMira();PAYC=null;layoutCards();updBtns();
}
function buildBG(){
BG=mk(W*DPR,H2*DPR);var x=BG.getContext('2d'),i,R2=T?T.rng(9):Math.random;x.scale(DPR,DPR);
x.fillStyle=RG(x,W/2,H2*0.4,20,Math.max(W,H2)*0.8,[0,'#3a1a6a',0.5,'#1a0c3a',1,'#06030f']);x.fillRect(0,0,W,H2);
for(i=0;i<9;i++){var cx=i*W/8;x.fillStyle=LG(x,cx-W/16,0,cx+W/16,0,[0,'rgba(0,0,0,.25)',0.5,'rgba(120,70,180,.12)',1,'rgba(0,0,0,.25)']);x.fillRect(cx-W/16,0,W/8,H2);}
for(i=0;i<90;i++){x.fillStyle='rgba(255,240,200,'+(0.2+R2()*0.6)+')';var s=R2()*1.8+0.4;x.fillRect(R2()*W,R2()*H2*0.7,s,s);}
for(i=0;i<6;i++){var hx=W*(0.1+i*0.16),hy=L.tb*0.1+R2()*20;x.strokeStyle='rgba(232,197,106,.4)';x.lineWidth=1;x.beginPath();x.moveTo(hx,0);x.lineTo(hx,hy);x.stroke();star(x,hx,hy+6,5,6,2.6);x.fillStyle='rgba(255,224,138,.8)';x.fill();}
// テーブル
var ty=L.ty+4,tw2=W*1.1;x.fillStyle=RG(x,W/2,ty+L.th*0.5,10,tw2*0.7,[0,'#3a1a5e',0.6,'#24104a',1,'#12082a']);rr(x,-W*0.05,ty,tw2,H2-ty+20,40);x.fill();
x.strokeStyle='rgba(232,197,106,.7)';x.lineWidth=2;rr(x,8,ty+6,W-16,H2-ty-12,26);x.stroke();x.strokeStyle='rgba(232,197,106,.3)';x.lineWidth=1;rr(x,14,ty+12,W-28,H2-ty-24,22);x.stroke();
x.save();x.globalAlpha=0.12;x.translate(W/2,ty+L.th*0.45);for(i=0;i<12;i++){x.rotate(PI/6);x.strokeStyle='#e8c56a';x.lineWidth=1;x.beginPath();x.moveTo(0,0);x.lineTo(0,-Math.min(W,L.th)*0.42);x.stroke();}
x.beginPath();x.arc(0,0,Math.min(W,L.th)*0.3,0,TAU);x.stroke();x.beginPath();x.arc(0,0,Math.min(W,L.th)*0.42,0,TAU);x.stroke();star(x,0,0,8,40,14);x.stroke();x.restore();
}
// 星よみの ミラ(オリジナルの 占い師)。n ふつう / joy にっこり / oh おどろき / ase あせ
function buildMira(){var S=L.ms/130,ks=['n','joy','oh','ase'],k;MIRA={};for(k=0;k<4;k++){var c=mk(120*S*DPR,130*S*DPR),x=c.getContext('2d');x.scale(S*DPR,S*DPR);miraArt(x,ks[k]);MIRA[ks[k]]=c;}}
function miraArt(x,e){
x.fillStyle='#2a1660';x.beginPath();x.moveTo(8,130);x.quadraticCurveTo(10,40,60,14);x.quadraticCurveTo(110,40,112,130);x.closePath();x.fill();
x.fillStyle=LG(x,0,90,0,130,[0,'#3a2080',1,'#1a0c40']);x.beginPath();x.moveTo(16,130);x.quadraticCurveTo(28,88,60,86);x.quadraticCurveTo(92,88,104,130);x.closePath();x.fill();
for(var i=0;i<6;i++){star(x,26+i*14,118-(i%2)*6,5,3,1.3);x.fillStyle='#e8c56a';x.fill();}
x.fillStyle='#d8c8f0';x.beginPath();x.moveTo(32,74);x.quadraticCurveTo(26,100,36,104);x.lineTo(42,72);x.closePath();x.fill();x.beginPath();x.moveTo(88,74);x.quadraticCurveTo(94,100,84,104);x.lineTo(78,72);x.closePath();x.fill();
circ(x,60,62,25);x.fillStyle='#fbe2cc';x.fill();
x.fillStyle='#e6d6fa';x.beginPath();x.moveTo(34,62);x.quadraticCurveTo(36,34,60,34);x.quadraticCurveTo(84,34,86,62);x.quadraticCurveTo(78,48,70,52);x.quadraticCurveTo(64,44,58,50);x.quadraticCurveTo(50,44,44,54);x.quadraticCurveTo(38,52,34,62);x.closePath();x.fill();
x.fillStyle='#3a2090';x.beginPath();x.moveTo(26,72);x.quadraticCurveTo(24,22,60,18);x.quadraticCurveTo(96,22,94,72);x.quadraticCurveTo(90,40,60,36);x.quadraticCurveTo(30,40,26,72);x.closePath();x.fill();
x.strokeStyle='#e8c56a';x.lineWidth=2;x.beginPath();x.moveTo(26,72);x.quadraticCurveTo(24,22,60,18);x.quadraticCurveTo(96,22,94,72);x.stroke();
star(x,60,26,4,6,2,0);x.fillStyle='#ffe08a';x.fill();circ(x,60,26,2);x.fillStyle='#fff';x.fill();
x.fillStyle='rgba(255,140,170,.35)';circ(x,45,70,5);x.fill();circ(x,75,70,5);x.fill();
x.lineCap='round';x.strokeStyle='#2a1640';x.fillStyle='#2a1640';x.lineWidth=2.4;
if(e==='joy'){x.beginPath();x.arc(50,63,5,PI+0.3,-0.3);x.stroke();x.beginPath();x.arc(70,63,5,PI+0.3,-0.3);x.stroke();x.beginPath();x.arc(60,72,6,0.1,PI-0.1);x.fillStyle='#c84a6a';x.fill();}
else if(e==='oh'){circ(x,50,62,4.6);x.fill();circ(x,70,62,4.6);x.fill();x.fillStyle='#fff';circ(x,51.5,60.5,1.6);x.fill();circ(x,71.5,60.5,1.6);x.fill();x.fillStyle='#c84a6a';ell(x,60,75,3.4,4.4);x.fill();}
else{x.fillStyle='#2a1640';ell(x,50,62,3.6,4.6);x.fill();ell(x,70,62,3.6,4.6);x.fill();x.fillStyle='#fff';circ(x,51,60.5,1.4);x.fill();circ(x,71,60.5,1.4);x.fill();
if(e==='ase'){x.beginPath();x.moveTo(53,75);x.quadraticCurveTo(56,72,60,75);x.quadraticCurveTo(64,78,67,75);x.stroke();x.fillStyle='#8ad8ff';x.beginPath();x.moveTo(86,46);x.quadraticCurveTo(92,56,86,58);x.quadraticCurveTo(80,56,86,46);x.fill();}
else{x.beginPath();x.arc(60,71,5,0.3,PI-0.3);x.stroke();}}
}
// ---------- ねこの ポポ ----------
function drawCat(x,y,s,pose,t,flip){
g.save();g.translate(x,y);g.scale(flip?-s:s,s);
var bob=pose==='walk'||pose==='run'?Math.abs(Math.sin(t*(pose==='run'?18:10)))*2:0;
g.fillStyle='#16101e';
if(pose==='sleep'){ell(g,0,-8,18,9);g.fill();circ(g,14,-10,8);g.fill();poly(g,[9,-16,11,-23,15,-17]);g.fill();poly(g,[16,-17,20,-23,21,-15]);g.fill();
g.strokeStyle='#ffd040';g.lineWidth=1.4;g.beginPath();g.moveTo(11,-11);g.lineTo(14,-11);g.moveTo(16,-11);g.lineTo(19,-11);g.stroke();g.strokeStyle='#16101e';g.lineWidth=4;g.beginPath();g.moveTo(-16,-6);g.quadraticCurveTo(-24,0,-14,2);g.stroke();
g.fillStyle='#e8e0ff';g.font='700 10px '+SANS;g.fillText('z',22,-24-Math.sin(t*2)*3);g.fillText('Z',28,-32-Math.sin(t*2+1)*3);g.restore();return;}
var sit=pose==='sit';
if(sit){ell(g,0,-12,11,13);g.fill();}else{ell(g,0,-12-bob,16,8);g.fill();
for(var i=0;i<4;i++){var lx=-10+i*6.5,ph=Math.sin(t*(pose==='run'?18:10)+i*1.7)*3;g.fillRect(lx+ph*0.5,-6-bob,3,7+Math.max(0,ph*0.4));}}
var hx=sit?2:13,hy=sit?-28:-20-bob;circ(g,hx,hy,9);g.fill();poly(g,[hx-7,hy-4,hx-5,hy-13,hx-1,hy-7]);g.fill();poly(g,[hx+1,hy-7,hx+5,hy-13,hx+7,hy-4]);g.fill();
g.strokeStyle='#16101e';g.lineWidth=3.4;g.lineCap='round';g.beginPath();g.moveTo(sit?-8:-15,sit?-4:-13-bob);g.quadraticCurveTo(sit?-20:-26,sit?-8:-24-bob+Math.sin(t*4)*4,sit?-14:-22,sit?-22:-30-bob);g.stroke();
g.fillStyle='#ffd040';ell(g,hx-3.4,hy,2.2,pose==='surp'?3:2.6);g.fill();ell(g,hx+3.4,hy,2.2,pose==='surp'?3:2.6);g.fill();g.fillStyle='#16101e';g.fillRect(hx-3.9,hy-1.8,1,3.6);g.fillRect(hx+2.9,hy-1.8,1,3.6);
g.fillStyle='#ff9ab8';poly(g,[hx-1,hy+3,hx+1,hy+3,hx,hy+4.4]);g.fill();
g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=0.6;g.beginPath();g.moveTo(hx+4,hy+3);g.lineTo(hx+11,hy+2);g.moveTo(hx+4,hy+4);g.lineTo(hx+11,hy+5);g.moveTo(hx-4,hy+3);g.lineTo(hx-11,hy+2);g.stroke();
g.restore();}
// ---------- カード(テーブルの上の もの) ----------
function newCard(id,x,y,w,o){var c={id:id,x:x,y:y,w:w,h:w*1.7,sc:1,rot:0,f:0,rev:false,z:0,aura:-1,auraA:0,lift:0,a:1,legs:0,hl:0,badge:'',lab:'',vx:0,vy:0,vr:0,shake:0};if(o)for(var k in o)c[k]=o[k];CARDS.push(c);return c;}
function drawTCard(c){
if(c.a<=0.01)return;var w=c.w*c.sc,h=c.h*c.sc,fx=Math.cos(c.f*PI),sx=Math.abs(fx),showFace=c.f>0.5&&T,x=c.x+(c.shake?Math.sin(now*60)*c.shake:0),y=c.y-c.lift;
g.save();g.globalAlpha=c.a;g.translate(x,y);g.rotate(c.rot);
if(c.lift>1||c.sc>1.05){g.fillStyle='rgba(0,0,0,.35)';rr(g,-w/2+6,-h/2+8+c.lift*0.3,w,h,w*0.07);g.fill();}
if(c.aura>=0&&c.auraA>0){var p=0.75+Math.sin(now*7)*0.25;g.globalCompositeOperation='lighter';g.globalAlpha=c.a*c.auraA*p;g.fillStyle=colStyle(g,c.aura,-w,-h,w,h,now*0.4);
for(var q=0;q<3;q++){rr(g,-w/2-6-q*5,-h/2-6-q*5,w+12+q*10,h+12+q*10,w*0.12+q*4);g.globalAlpha=c.a*c.auraA*p*(0.5-q*0.14);g.fill();}g.globalCompositeOperation='source-over';g.globalAlpha=c.a;}
if(c.hl>0){var pp=0.5+Math.sin(now*6)*0.5;g.strokeStyle='rgba(255,230,140,'+(0.5+pp*0.5)*c.hl+')';g.lineWidth=3+pp*2;rr(g,-w/2-5,-h/2-5,w+10,h+10,w*0.1);g.stroke();}
g.scale(Math.max(0.02,sx),1);
if(T){if(showFace)T.drawCard(g,c.id,w,h,{x:-w/2,y:-h/2,rev:c.rev,dpr:DPR});else T.drawCard(g,0,w,h,{x:-w/2,y:-h/2,back:true,dpr:DPR});}
else{rr(g,-w/2,-h/2,w,h,6);g.fillStyle='#2a1660';g.fill();}
g.restore();
if(c.legs>0){g.save();g.translate(x,y+h/2);g.strokeStyle='#f3ecda';g.lineWidth=4;g.lineCap='round';for(var l=-1;l<=1;l+=2){var ph=Math.sin(now*20+l*1.6)*9;g.beginPath();g.moveTo(l*w*0.2,-2);g.lineTo(l*w*0.2+ph,18);g.lineTo(l*w*0.2+ph+l*7,18);g.stroke();}
g.fillStyle='#fff';circ(g,-w*0.14,-h*0.86,4);g.fill();circ(g,w*0.14,-h*0.86,4);g.fill();g.fillStyle='#000';circ(g,-w*0.14+2,-h*0.86,2);g.fill();circ(g,w*0.14+2,-h*0.86,2);g.fill();g.restore();}
if(c.badge){var bx=c.x-w/2+4,by=c.y-h/2+4;circ(g,bx+9,by+9,11);g.fillStyle=c.hl>0?'#ffd76a':'rgba(20,10,40,.85)';g.fill();g.strokeStyle='#e8c56a';g.lineWidth=1.4;g.stroke();g.fillStyle=c.hl>0?'#2a1404':'#ffe6a0';g.font='700 14px '+SANS;g.textAlign='center';g.textBaseline='middle';g.fillText(c.badge,bx+9,by+10);}
if(c.lab){g.fillStyle='#ffe6a0';g.font='700 15px '+SANS;g.textAlign='center';g.textBaseline='top';g.fillText(c.lab,c.x,c.y+h/2+6);}
}
// ---------- 光の つぶ ----------
function part(o){if(PT.length>(lowQ?140:260))PT.shift();o.t=0;o.life=o.life||1;o.rot=o.rot||0;o.vr=o.vr||0;o.g=o.g||0;PT.push(o);}
function burst(x,y,n,kind,col,sp,life){for(var i=0;i<n;i++){var a=Math.random()*TAU,v=(sp||200)*(0.3+Math.random()*0.7);part({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,kind:kind,col:col,s:4+Math.random()*6,life:(life||1)*(0.6+Math.random()*0.6),vr:(Math.random()-0.5)*8,g:kind==='coin'?600:kind==='petal'||kind==='feather'?30:0});}}
function ring(x,y,col,r1,life,w){RG2.push({x:x,y:y,col:col,r0:4,r1:r1||160,t:0,life:life||0.7,w:w||6});}
function pop(t,x,y,size,col,life,o){TXT.push({t:t,x:x,y:y,s:size||28,col:col||'#ffe08a',t0:now,life:life||1.4,o:o||{}});}
function flash(c,a){flashC=c||'#fff';flashA=a||0.7;}
function bolt(x0,y0,x1,y1){var p=[x0,y0],n=9,i;for(i=1;i<n;i++){var k=i/n;p.push(x0+(x1-x0)*k+(Math.random()-0.5)*50,y0+(y1-y0)*k);}p.push(x1,y1);BOLT.push({p:p,t:0});}
function tickPT(d){var i,p;for(i=0;i<PT.length;i++){p=PT[i];p.t+=d;if(p.t>p.life){PT.splice(i,1);i--;continue;}p.vy+=p.g*d;p.x+=p.vx*d;p.y+=p.vy*d;p.rot+=p.vr*d;if(p.kind==='feather'||p.kind==='petal'){p.vx+=Math.sin(now*3+p.s)*40*d;p.vx*=0.98;p.vy*=0.98;}if(p.kind==='mist'){p.vx*=0.99;}}
for(i=0;i<RG2.length;i++){RG2[i].t+=d;if(RG2[i].t>RG2[i].life){RG2.splice(i,1);i--;}}
for(i=0;i<TXT.length;i++)if(now-TXT[i].t0>TXT[i].life){TXT.splice(i,1);i--;}
for(i=0;i<BOLT.length;i++){BOLT[i].t+=d;if(BOLT[i].t>0.35){BOLT.splice(i,1);i--;}}}
function drawPT(){var i,p,k;
for(i=0;i<RG2.length;i++){var r=RG2[i],q=r.t/r.life;g.globalAlpha=1-q;g.strokeStyle=r.col==='rb'?rainbow(g,r.x-r.r1,0,r.x+r.r1,0,now):r.col;g.lineWidth=r.w*(1-q)+1;circ(g,r.x,r.y,r.r0+(r.r1-r.r0)*EZ[1](q));g.stroke();}
g.globalAlpha=1;
for(i=0;i<PT.length;i++){p=PT[i];k=1-p.t/p.life;g.globalAlpha=Math.min(1,k*2);g.save();g.translate(p.x,p.y);g.rotate(p.rot);
if(p.kind==='spark'){g.globalCompositeOperation='lighter';g.fillStyle=p.col;spark4(g,0,0,p.s);g.fill();g.globalCompositeOperation='source-over';}
else if(p.kind==='coin'){g.scale(Math.abs(Math.cos(p.rot*1.5))+0.15,1);circ(g,0,0,p.s*1.1);g.fillStyle='#e8b030';g.fill();circ(g,0,0,p.s*0.75);g.fillStyle='#ffe08a';g.fill();}
else if(p.kind==='petal'){ell(g,0,0,p.s,p.s*0.55);g.fillStyle=p.col;g.fill();}
else if(p.kind==='heart'){heart(g,0,0,p.s);g.fillStyle=p.col;g.fill();}
else if(p.kind==='feather'){g.beginPath();g.moveTo(0,-p.s*2);g.quadraticCurveTo(p.s,0,0,p.s*2);g.quadraticCurveTo(-p.s,0,0,-p.s*2);g.fillStyle='#fff';g.fill();}
else if(p.kind==='bfly'){var fl=Math.abs(Math.sin(now*14+p.s));g.fillStyle=p.col;ell(g,-p.s*0.6*fl,0,p.s*0.7*fl+0.5,p.s*0.9);g.fill();ell(g,p.s*0.6*fl,0,p.s*0.7*fl+0.5,p.s*0.9);g.fill();}
else if(p.kind==='drop'){circ(g,0,0,p.s*0.6);g.fillStyle=p.col;g.fill();}
else if(p.kind==='smoke'||p.kind==='mist'){g.globalAlpha=Math.min(1,k*2)*0.35;circ(g,0,0,p.s*(2-k));g.fillStyle=p.col;g.fill();}
else if(p.kind==='star'){star(g,0,0,5,p.s,p.s*0.45);g.fillStyle=p.col;g.fill();}
else if(p.kind==='conf'){g.fillStyle=p.col;g.fillRect(-p.s*0.6,-p.s*0.25,p.s*1.2,p.s*0.5);}
else if(p.kind==='shoot'){g.globalCompositeOperation='lighter';g.strokeStyle=LG(g,0,0,-p.vx*0.12,-p.vy*0.12,[0,p.col,1,'rgba(0,0,0,0)']);g.lineWidth=3;g.beginPath();g.moveTo(0,0);g.lineTo(-p.vx*0.12,-p.vy*0.12);g.stroke();g.fillStyle='#fff';circ(g,0,0,2.5);g.fill();g.globalCompositeOperation='source-over';}
else if(p.kind==='icon'&&T){T.suitIcon(g,p.col,0,0,1.3,0);}
g.restore();}
g.globalAlpha=1;
for(i=0;i<BOLT.length;i++){var b=BOLT[i];g.strokeStyle='rgba(255,255,220,'+(1-b.t/0.35)+')';g.lineWidth=5;g.beginPath();g.moveTo(b.p[0],b.p[1]);for(k=2;k<b.p.length;k+=2)g.lineTo(b.p[k],b.p[k+1]);g.stroke();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();}
for(i=0;i<TXT.length;i++){var t=TXT[i],q2=(now-t.t0)/t.life,sc=q2<0.15?0.4+q2/0.15*0.7:q2<0.3?1.1-(q2-0.15)/0.15*0.1:1;g.save();g.translate(t.x,t.y-(t.o.rise?q2*40:0));g.scale(sc,sc);g.globalAlpha=q2>0.8?(1-q2)/0.2:1;
g.font='900 '+t.s+'px '+(t.o.min?MIN:SANS);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=Math.max(4,t.s*0.16);g.strokeStyle='rgba(20,6,40,.9)';g.strokeText(t.t,0,0);
g.fillStyle=t.col==='rb'?rainbow(g,-t.s*3,0,t.s*3,0,now*0.6):t.col==='gold'?LG(g,0,-t.s/2,0,t.s/2,[0,'#fff6c8',0.5,'#ffd040',1,'#c88a10']):t.col;g.fillText(t.t,0,0);g.restore();}
g.globalAlpha=1;}
// ---------- 全体の よみ: 星座の ように カードを 光の線で つなぐ ----------
function drawLink(){var q=Math.min(1,(now-LINK.t0)/1.4),n=CARDS.length,seg=q*(n-1),i,a=now-LINK.t0>2.2?0.28+0.1*Math.sin(now*2):1;
g.save();g.globalCompositeOperation='lighter';g.lineCap='round';
for(var pass=0;pass<2;pass++){g.strokeStyle=pass?'rgba(255,250,220,'+(0.9*a)+')':'rgba(255,200,90,'+(0.35*a)+')';g.lineWidth=pass?1.6:7;g.beginPath();g.moveTo(CARDS[0].x,CARDS[0].y);
for(i=1;i<n;i++){var k=Math.min(1,seg-(i-1));if(k<=0)break;var p=CARDS[i-1],c=CARDS[i];g.lineTo(p.x+(c.x-p.x)*k,p.y+(c.y-p.y)*k);}g.stroke();}
for(i=0;i<n;i++){if(i>seg+0.01)break;var c2=CARDS[i],r=8+Math.sin(now*5+i)*2;g.fillStyle=RG(g,c2.x,c2.y,0,r*2.4,[0,'rgba(255,250,220,'+a+')',1,'rgba(255,200,90,0)']);g.fillRect(c2.x-r*2.4,c2.y-r*2.4,r*4.8,r*4.8);g.fillStyle='rgba(255,255,255,'+a+')';spark4(g,c2.x,c2.y,r);g.fill();}
g.restore();}
// ---------- ふきだし ----------
function wrapText(t,mw,font){g.font=font;var out=[],line='',i,ch;for(i=0;i<t.length;i++){ch=t[i];if(ch==='\n'){out.push(line);line='';continue;}if(g.measureText(line+ch).width>mw&&line){out.push(line);line=ch===' '?'':ch;}else line+=ch;}if(line)out.push(line);return out;}
function drawBubble(){if(!msg)return;var x=L.bx,y=L.by,w=L.bw,h=L.bh,n=Math.min(msg.length,Math.floor((now-msgT)*40)+1),t=msg.slice(0,n);
g.fillStyle='rgba(16,8,36,.88)';rr(g,x,y,w,h,14);g.fill();g.strokeStyle=bubbleC>=0?colStyle(g,bubbleC,x,y,x+w,y,now*0.5):'rgba(232,197,106,.8)';g.lineWidth=bubbleC>=0?3.4:1.6;g.stroke();
poly(g,[x+2,y+h*0.5,x-10,y+h*0.62,x+2,y+h*0.7]);g.fillStyle='rgba(16,8,36,.88)';g.fill();
var fs=W<360?14:15.5,lines=wrapText(t,w-20,'700 '+fs+'px '+SANS),lh=fs*1.38;if(lines.length>3)lines=lines.slice(lines.length-3);
g.fillStyle='#fff3d6';g.textAlign='left';g.textBaseline='top';for(var i=0;i<lines.length;i++)g.fillText(lines[i],x+11,y+(h-lines.length*lh)/2+i*lh+1);}
// ---------- ミラ(水晶玉は その場で 描く) ----------
function drawMira(){var fc=now<faceT?face:'n',img=MIRA[fc]||MIRA.n,s=L.ms/130,x=L.mx,y=L.my+Math.sin(now*1.6)*1.5;
g.drawImage(img,x,y,120*s,130*s);
var bx=x+60*s,by=y+L.ms*0.86,br=13*s+2;g.fillStyle='#8a6a2a';poly(g,[bx-br*0.9,by+br*1.1,bx+br*0.9,by+br*1.1,bx+br*0.5,by+br*0.6,bx-br*0.5,by+br*0.6]);g.fill();
var c=ballC>=0?(ballC===4?['#ff9ae0','#7ad8ff']:[LVC[ballC],LVC[ballC]]):['#9ab8ff','#4a3aa8'];
g.fillStyle=RG(g,bx-br*0.3,by-br*0.3,1,br,[0,'#ffffff',0.35,c[0],1,c[1]]);circ(g,bx,by,br);g.fill();
if(ballA>0){g.globalCompositeOperation='lighter';g.globalAlpha=ballA*(0.6+Math.sin(now*9)*0.4);g.fillStyle=RG(g,bx,by,0,br*3.4,[0,ballC===4?'rgba(255,200,255,.9)':ballC>=0?LVC[ballC]:'#9ab8ff',1,'rgba(0,0,0,0)']);g.fillRect(bx-br*3.4,by-br*3.4,br*6.8,br*6.8);g.globalCompositeOperation='source-over';g.globalAlpha=1;}}
// ---------- 運命の三枚 の 表 ----------
function buildPay(){var p=L.pt;if(p.h<40){PAYC=null;return;}PAYC=mk(p.w*DPR,p.h*DPR);var x=PAYC.getContext('2d'),i,b=BETS[st.bet],rows=HORDER.concat(['wheel']),cols=L.land?1:2,per=Math.ceil(rows.length/cols),rh=(p.h-26)/per,cw=p.w/cols;x.scale(DPR,DPR);
x.fillStyle='rgba(12,6,30,.82)';rr(x,0,0,p.w,p.h,12);x.fill();x.strokeStyle='rgba(232,197,106,.6)';x.lineWidth=1.2;rr(x,0.5,0.5,p.w-1,p.h-1,12);x.stroke();
x.fillStyle='#f2cf75';var tt0='役と もどる枚数(かけ '+b+'枚のとき)',tf=14;x.font='700 14px '+SANS;if(x.measureText(tt0).width>p.w-12){tt0='かけ '+b+'枚の もどり';}x.font='700 '+tf+'px '+SANS;x.textAlign='center';x.textBaseline='middle';x.fillText(tt0,p.w/2,13);
var fs=Math.min(14.5,rh*0.78);
for(i=0;i<rows.length;i++){var col=Math.floor(i/per),r=i%per,yy=26+r*rh+rh/2,xx=col*cw,k=rows[i],hl=payHL===k;
if(hl){x.fillStyle='rgba(255,200,60,.35)';rr(x,xx+4,yy-rh/2+1,cw-8,rh-2,6);x.fill();}
x.textAlign='left';x.fillStyle=hl?'#fff':'#f3ecda';x.font='700 '+fs+'px '+SANS;x.fillText(k==='wheel'?'運命の輪 → 輪':HN[k],xx+10,yy);
x.textAlign='right';x.fillStyle=hl?'#fff6c0':'#ffd76a';x.fillText(k==='wheel'?'+'+b+'〜'+b*8:fmt(PAY[k]*b),xx+cw-10,yy);}}
// ================= 毎コマ の 絵 =================
function render(){
var sx=shk>0?(Math.random()-0.5)*shk*14:0,sy=shk>0?(Math.random()-0.5)*shk*14:0;
g.setTransform(DPR,0,0,DPR,0,0);g.drawImage(BG,0,0,W,H2);
g.save();g.translate(sx,sy);if(camRot){g.translate(W/2,H2/2);g.rotate(camRot);g.translate(-W/2,-H2/2);}
if(raysA>0){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=raysA;g.translate(W/2,L.cy);g.rotate(now*0.5);g.fillStyle=raysC==='rb'?rainbow(g,-200,0,200,0,now*0.3):raysC;for(var i=0;i<14;i++){g.rotate(TAU/14);g.beginPath();g.moveTo(0,0);g.lineTo(-30,-Math.max(W,H2));g.lineTo(30,-Math.max(W,H2));g.closePath();g.globalAlpha=raysA*0.35;g.fill();}g.restore();}
if(mode==='medal'){if(!PAYC)buildPay();if(PAYC)g.drawImage(PAYC,L.pt.x,L.pt.y,L.pt.w,L.pt.h);
if(T){T.drawCard(g,0,L.cw*0.62,L.cw*1.054,{x:L.deck.x-L.cw*0.31,y:L.deck.y-L.cw*0.52,back:true,dpr:DPR});}
g.fillStyle='#f3ecda';g.font='700 14px '+SANS;g.textAlign='center';g.textBaseline='middle';g.fillText('山',L.deck.x,L.deck.y+L.cw*0.62);
var by=L.cy+L.ch*0.5+14;if(!L.land&&by<L.pt.y-8){g.fillStyle='#d8cba8';g.font='700 15px '+SANS;g.fillText('かけ '+BETS[st.bet]+'枚'+(won>0?'   もどり '+fmt(won)+'枚':''),W/2,by+4);}}
var arr=CARDS.slice().sort(function(a,b){return a.z-b.z;});for(var j=0;j<arr.length;j++)drawTCard(arr[j]);
if(LINK&&mode==='fort'&&CARDS.length>2)drawLink();
if(CAT.on)drawCat(CAT.x,CAT.y,Math.max(1,L.cw/80),CAT.pose,now,CAT.flip);
drawPT();
g.restore();
// 上の帯(ゆれない)
if(lbA>0){var lb0=H2*0.07*lbA;g.fillStyle='#000';g.fillRect(0,L.tb,W,lb0*0.5);g.fillRect(0,H2-lb0,W,lb0);}
drawMira();drawBubble();
g.fillStyle='rgba(16,8,36,.8)';var mt='🪙 '+fmt(ctx.medals()),mw;g.font='700 14px '+SANS;mw=g.measureText(mt).width+16;rr(g,W-mw-8,L.tb-26,mw,22,11);g.fill();g.fillStyle='#ffe08a';g.textAlign='center';g.textBaseline='middle';g.fillText(mt,W-mw/2-8,L.tb-15);
if(dimA>0){g.fillStyle='rgba(4,2,12,'+dimA+')';g.fillRect(0,0,W,H2);}
if(CUT)drawCut();
if(WH)drawWheel();
if(frameA>0&&frameC>=0){g.save();g.globalAlpha=frameA*(0.7+Math.sin(now*8)*0.3);g.strokeStyle=colStyle(g,frameC,0,0,W,H2,now*0.5);g.lineWidth=7;g.strokeRect(3.5,3.5,W-7,H2-7);g.restore();}
if(BAN)drawBan();
if(flashA>0){g.globalAlpha=flashA;g.fillStyle=flashC;g.fillRect(0,0,W,H2);g.globalAlpha=1;}
if(LOADMSG){g.fillStyle='rgba(4,2,12,.7)';g.fillRect(0,H2/2-40,W,80);g.fillStyle='#ffe08a';g.font='700 18px '+SANS;g.textAlign='center';g.textBaseline='middle';g.fillText(LOADMSG,W/2,H2/2);}
}
// ---------- 大アルカナの 登場(カット・イン)。1枚ずつ ちがう 光 ----------
var MFX=[['feather','#ffffff'],['orbit','#ffd76a'],['ripple','#cfe0ff'],['petal','#ff9ab8'],['crown','#ffd040'],['bell','#ffe9a0'],['heart','#ff7aa8'],['speed','#9fd3ff'],['roar','#ffb040'],['lantern','#ffe0a0'],['wheel','#ffd76a'],['gleam','#e0e8ff'],
['upside','#9fe0ff'],['bfly','#d8a0ff'],['water','#8ad8ff'],['smoke','#c06aff'],['bolt','#fff6a0'],['shoot','#fff8d0'],['mist','#c8c8ff'],['sun','#ffcf3a'],['pillar','#fff0c0'],['wreath','#7ae0a0']];
function arcanaCut(id,rev,dur,fn){
var fx=MFX[id],c=T.CARDS[id];CUT={id:id,rev:rev,t0:now,d:dur||2.0,k:fx[0],col:fx[1],fn:fn,sc:0,em:0};
var cx=W/2,cy=H2*0.46;snd('magic');snd('gong');vib(40);flash(fx[1],0.5);ring(cx,cy,fx[1],Math.max(W,H2)*0.6,0.9,10);
say('大アルカナ「'+c.ja+'」!'+(rev?'(ぎゃくいち)':''),'oh');
var k=fx[0];
if(k==='bolt'){snd('thunder',1.4);shk=1.2;flash('#fff',0.95);bolt(cx+20,0,cx-10,cy);later(0.25,function(){bolt(cx-40,0,cx+30,cy+60);snd('thunder');});}
else if(k==='bell')snd('bell');else if(k==='roar'){shk=0.8;ring(cx,cy,'#ffb040',W,0.6,14);snd('thunder',0.6);}else if(k==='sun'){flash('#fff6c0',0.8);snd('choir');}else if(k==='pillar'){snd('fanfare');}
else if(k==='upside'){CUT.up=1;snd('boing');}else if(k==='heart'||k==='petal')snd('kira');else if(k==='smoke')snd('purr');else if(k==='wheel'){snd('roll',1.6);}else snd('choir');
tw(CUT,{sc:1},0.45,3);}
function tickCut(d){if(!CUT)return;var q=(now-CUT.t0)/CUT.d,cx=W/2,cy=H2*0.46,k=CUT.k,col=CUT.col,cw=Math.min(W*0.46,H2*0.42/1.7);
CUT.em+=d;var rate=lowQ?0.06:0.035;
if(CUT.up){camRot=q<0.15?q/0.15*PI:q<0.6?PI:q<0.75?PI*(1-(q-0.6)/0.15):0;}
while(CUT.em>rate){CUT.em-=rate;var a=Math.random()*TAU,rx=cx+Math.cos(a)*cw*0.9,ry=cy+Math.sin(a)*cw*1.3;
if(k==='feather')part({x:Math.random()*W,y:-10,vx:20,vy:60+Math.random()*60,kind:'feather',s:5,life:2.4,vr:1});
else if(k==='petal')part({x:Math.random()*W,y:-10,vx:0,vy:80+Math.random()*80,kind:'petal',col:Math.random()<0.5?'#ff9ab8':'#fff0f6',s:5,life:2.2,vr:3});
else if(k==='heart')part({x:cx+(Math.random()-0.5)*W*0.8,y:H2,vx:0,vy:-140-Math.random()*100,kind:'heart',col:Math.random()<0.5?'#ff7aa8':'#ffc0d8',s:6+Math.random()*6,life:2});
else if(k==='bfly')part({x:rx,y:ry,vx:(Math.random()-0.5)*120,vy:-60-Math.random()*80,kind:'bfly',col:Math.random()<0.5?'#d8a0ff':'#ffe9a0',s:8,life:2});
else if(k==='water')part({x:cx-cw,y:cy-cw*0.6,vx:180+Math.random()*80,vy:-160-Math.random()*60,kind:'drop',col:'#8ad8ff',s:5,life:1.6,g:300});
else if(k==='smoke')part({x:rx,y:cy+cw*0.9,vx:(Math.random()-0.5)*40,vy:-50,kind:'smoke',col:'#8a3aca',s:16,life:1.8});
else if(k==='mist')part({x:-30,y:cy+(Math.random()-0.5)*H2*0.6,vx:90+Math.random()*60,vy:0,kind:'mist',col:'#b8b8ff',s:30,life:3});
else if(k==='shoot'){if(Math.random()<0.4)part({x:Math.random()*W,y:-10,vx:-260,vy:300,kind:'shoot',col:'#fff8d0',s:3,life:1.2});}
else if(k==='wreath'){part({x:Math.random()*W,y:-10,vx:(Math.random()-0.5)*60,vy:120+Math.random()*100,kind:'conf',col:['#7ae0a0','#ffd76a','#ff9ab8','#8ad8ff'][Math.floor(Math.random()*4)],s:7,life:2.2,vr:8});}
else if(k==='orbit'){if(Math.random()<0.3)part({x:rx,y:ry,vx:0,vy:0,kind:'spark',col:'#ffd76a',s:6,life:0.7});}
else part({x:rx,y:ry,vx:(rx-cx)*0.8,vy:(ry-cy)*0.8,kind:'spark',col:col,s:5+Math.random()*5,life:0.8});}
if(k==='ripple'&&Math.random()<d*3)ring(cx,cy+cw*0.8,'#cfe0ff',cw*2,1.2,3);
if(k==='bell'&&Math.random()<d*2.5)ring(cx,cy,'#ffe9a0',cw*2.4,0.9,4);
if(k==='roar'&&Math.random()<d*2)ring(cx,cy,'#ffb040',W,0.6,8);
if(k==='bolt'&&Math.random()<d*1.5){bolt(Math.random()*W,0,cx+(Math.random()-0.5)*cw,cy);flash('#fff',0.4);}
if(k==='pillar'&&Math.random()<d*3)part({x:Math.random()*W,y:H2,vx:0,vy:-300,kind:'spark',col:'#fff0c0',s:8,life:1.4});
if(k==='crown'&&Math.random()<d*6)part({x:cx+(Math.random()-0.5)*cw*1.6,y:cy-cw*1.2,vx:0,vy:-30,kind:'star',col:'#ffd040',s:6,life:1});
if(q>=1||(ffw&&q>0.35)){var f=CUT.fn;CUT=null;camRot=0;if(f)f();}}
function drawCut(){var q=(now-CUT.t0)/CUT.d,cx=W/2,cy=H2*0.46,cw=Math.min(W*0.46,H2*0.42/1.7)*(0.3+0.7*CUT.sc),ch=cw*1.7,a=q>0.88?(1-q)/0.12:1,k=CUT.k,c=T.CARDS[CUT.id],i;
g.save();g.globalAlpha=a;g.fillStyle='rgba(4,2,14,.78)';g.fillRect(0,0,W,H2);
g.globalCompositeOperation='lighter';g.translate(cx,cy);
if(k==='wheel'){g.save();g.rotate(now*2.4);g.strokeStyle='rgba(255,215,106,.5)';g.lineWidth=6;circ(g,0,0,cw*1.25);g.stroke();for(i=0;i<8;i++){g.rotate(PI/4);g.beginPath();g.moveTo(0,0);g.lineTo(0,cw*1.25);g.stroke();}g.restore();}
if(k==='lantern'){g.fillStyle=RG(g,0,0,cw*0.2,cw*1.8,[0,'rgba(255,224,160,.55)',1,'rgba(0,0,0,0)']);circ(g,0,0,cw*1.8);g.fill();}
if(k==='speed'){g.strokeStyle='rgba(159,211,255,.6)';g.lineWidth=2;for(i=0;i<16;i++){var yy=(i/16-0.5)*H2,off=((now*900+i*137)%(W*1.6))-W*0.8;g.beginPath();g.moveTo(off,yy);g.lineTo(off-120,yy);g.stroke();}}
if(k==='sun'){g.save();g.rotate(now*0.8);g.fillStyle='rgba(255,207,58,.35)';for(i=0;i<18;i++){g.rotate(TAU/18);g.beginPath();g.moveTo(0,0);g.lineTo(-24,-W);g.lineTo(24,-W);g.closePath();g.fill();}g.restore();}
if(k==='gleam'){var gx=((now-CUT.t0)*1.4%1.2-0.6)*cw*2;g.fillStyle=LG(g,gx-30,0,gx+30,0,[0,'rgba(255,255,255,0)',0.5,'rgba(255,255,255,.6)',1,'rgba(255,255,255,0)']);g.fillRect(gx-30,-ch,60,ch*2);}
if(k==='orbit'){for(i=0;i<4;i++){var oa=now*2+i*PI/2;g.save();g.globalCompositeOperation='source-over';T.suitIcon(g,['wand','cup','sword','pent'][i],Math.cos(oa)*cw*0.95,Math.sin(oa)*cw*1.2,1.6,0);g.restore();}}
g.save();g.rotate(-now*0.4);g.fillStyle=RG(g,0,0,cw*0.3,cw*1.6,[0,CUT.col,1,'rgba(0,0,0,0)']);g.globalAlpha=a*0.55;for(i=0;i<12;i++){g.rotate(TAU/12);g.beginPath();g.moveTo(0,0);g.lineTo(-cw*0.18,-cw*1.9);g.lineTo(cw*0.18,-cw*1.9);g.closePath();g.fill();}g.restore();
g.globalCompositeOperation='source-over';g.globalAlpha=a;
if(camRot)g.rotate(camRot);T.drawCard(g,CUT.id,cw,ch,{x:-cw/2,y:-ch/2,rev:CUT.rev,dpr:DPR});
g.restore();
g.save();g.globalAlpha=a;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
var ny=Math.min(H2-50,cy+ch/2+40),fs=Math.min(38,W*0.1);g.font='900 '+fs+'px '+MIN;g.lineWidth=6;g.strokeStyle='rgba(20,6,40,.95)';g.strokeText(c.roman+'  '+c.ja,W/2,ny);g.fillStyle=LG(g,0,ny-fs/2,0,ny+fs/2,[0,'#fff6c8',0.5,'#ffd040',1,'#c88a10']);g.fillText(c.roman+'  '+c.ja,W/2,ny);
g.font='700 15px '+MIN;g.fillStyle='#f6e7c1';g.fillText(c.en+'  ― '+(CUT.rev?c.rv.s:c.up.s),W/2,ny+fs*0.85);g.restore();}
// ---------- 期待の 文字(チャンス/好機!/激アツ!/超激アツ!!/虹色 確定!!) ----------
function banner(t,col,dur){BAN={t:t,col:col,t0:now,d:dur||1.4};}
function drawBan(){var q=(now-BAN.t0)/BAN.d;if(q>1){BAN=null;return;}var x=q<0.15?W*(1.2-q/0.15*0.7):q>0.85?W*(0.5-(q-0.85)/0.15*0.8):W/2,y=H2*0.5,h=Math.min(80,H2*0.11);
g.save();g.fillStyle='rgba(6,2,16,.82)';g.fillRect(0,y-h/2,W,h);g.fillStyle=colStyle(g,BAN.col,0,0,W,0,now);g.fillRect(0,y-h/2,W,4);g.fillRect(0,y+h/2-4,W,4);
g.font='900 '+Math.min(44,W*0.11)+'px '+SANS;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=7;g.strokeStyle='#14062a';g.strokeText(BAN.t,x,y+2);g.fillStyle=colStyle(g,BAN.col,x-150,0,x+150,0,now);g.fillText(BAN.t,x,y+2);g.restore();}
var BANT=['チャンス','好機!','激アツ!','超激アツ!!','虹色 確定!!'];
// ---------- 運命の輪(12マス)----------
var WHC={1:'#3a4a9a',2:'#2a8a6a',3:'#a83a5a',5:'#c89a2a',8:'#fff0b0'};
function drawWheel(){var cx=W/2,cy=H2*0.5,r=Math.min(W*0.42,H2*0.3),n=WHEEL.length,i,st2=TAU/n;
g.save();g.fillStyle='rgba(4,2,14,.72)';g.fillRect(0,0,W,H2);g.translate(cx,cy);
g.globalCompositeOperation='lighter';g.fillStyle=RG(g,0,0,r*0.5,r*1.6,[0,'rgba(255,215,106,.5)',1,'rgba(0,0,0,0)']);circ(g,0,0,r*1.6);g.fill();g.globalCompositeOperation='source-over';
g.save();g.rotate(WH.a);for(i=0;i<n;i++){g.beginPath();g.moveTo(0,0);g.arc(0,0,r,i*st2,(i+1)*st2);g.closePath();g.fillStyle=WHC[WHEEL[i]];g.fill();g.strokeStyle='#e8c56a';g.lineWidth=2;g.stroke();
g.save();g.rotate((i+0.5)*st2);g.translate(r*0.7,0);g.rotate(PI/2);g.fillStyle=WHEEL[i]===8?'#6a3a00':'#fff6d8';g.font='900 '+Math.round(r*0.16)+'px '+SANS;g.textAlign='center';g.textBaseline='middle';g.fillText('×'+WHEEL[i],0,0);g.restore();}
circ(g,0,0,r);g.strokeStyle='#e8c56a';g.lineWidth=6;g.stroke();circ(g,0,0,r*0.2);g.fillStyle='#2a1660';g.fill();g.strokeStyle='#e8c56a';g.lineWidth=3;g.stroke();star(g,0,0,8,r*0.15,r*0.06);g.fillStyle='#ffe08a';g.fill();
for(i=0;i<n;i++){var a=i*st2;circ(g,Math.cos(a)*r,Math.sin(a)*r,3.4);g.fillStyle='#fff6d0';g.fill();}g.restore();
poly(g,[-14,-r-18,14,-r-18,0,-r+10]);g.fillStyle='#ff3a5a';g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();
g.restore();g.fillStyle='#ffe08a';g.font='900 '+Math.min(30,W*0.08)+'px '+MIN;g.textAlign='center';g.textBaseline='middle';g.lineWidth=5;g.strokeStyle='#14062a';g.strokeText('運命の輪 チャンス!',W/2,cy-r-44);g.fillText('運命の輪 チャンス!',W/2,cy-r-44);
if(WH.done){g.font='900 '+Math.min(44,W*0.12)+'px '+SANS;g.lineWidth=7;g.strokeText('+'+fmt(WH.v)+'枚',W/2,cy+r+48);g.fillStyle=LG(g,0,cy+r+28,0,cy+r+68,[0,'#fff6c8',0.5,'#ffd040',1,'#c88a10']);g.fillText('+'+fmt(WH.v)+'枚',W/2,cy+r+48);}}
function tickWheel(d){if(!WH||WH.done)return;var q=Math.min(1,(now-WH.t0)/WH.d),e=1-Math.pow(1-q,3.2),a=WH.a0+(WH.a1-WH.a0)*e,st2=TAU/WHEEL.length;
if(Math.floor(a/st2)!==Math.floor(WH.a/st2))snd('tick');WH.a=a;if(q>=1){WH.done=true;WH.fn();}}
function spinWheel(seg,v,fn){var st2=TAU/WHEEL.length,a1=-PI/2-(seg+0.5)*st2-TAU*6;WH={a:0,a0:0,a1:a1,t0:now,d:4.2,done:false,v:v,fn:fn};snd('roll',2.6);}
// ================= 運命の三枚(メダル)=================
function layoutCards(){var i,c;
if(mode==='medal'){for(i=0;i<CARDS.length;i++){c=CARDS[i];if(c.slot!==undefined){c.w=L.cw;c.h=L.ch;if(!c.moving){c.x=L.slot[c.slot];c.y=L.cy;}}}}
else if(mode==='fort'&&FT.items&&phase!=='stir'){layoutSpread(true);}}
function slotCards(){CARDS=[];for(var i=0;i<3;i++)newCard(0,L.slot[i],L.cy,L.cw,{slot:i,a:0.18,z:i});}
function startM(){
if(phase!=='idle'&&phase!=='result')return;if(!T)return;
var b=BETS[st.bet];if(!ctx.spend(b)){say('メダルが 足りないみたい…。少し 休むと もどるよ','ase');snd('boing');ctx.toast&&ctx.toast('メダルが 足りません');return;}
clearTable();
O=decide(R,force);PL=planM(R,O,force);force='';won=0;payHL='';PAYC=null;st.plays++;save();
phase='yk';sfx('bet');snd('swish');ffw=false;slotCards();
var t=0.2,i;
for(i=0;i<PL.yk.length;i++){(function(k,dl){later(dl,function(){yokoku(k);});})(PL.yk[i],t);t+=1.0;}
if(!PL.yk.length)say('カードを まぜるよ…','n');
later(t+0.1,deal);updBtns();}
function yokoku(k){var c=PL.col;
if(k==='serif'){say(['さあ、運命の 三枚を…','ふむふむ…いい 風が ふいてる','おや? カードが あたたかい…!','星が さわいでる…!!','虹の 光が 見えた!!'][c],c>=2?'oh':'n',c);snd(c>=3?'kira':'mystic');}
else if(k==='ball'){ballC=c;ballA=1;snd('mystic');say('水晶玉が '+LVN[c]+'に 光った…','oh',c);later(1.6,function(){ballA=0;});}
else if(k==='shoot'){for(var i=0;i<(c+2)*2;i++)part({x:W*0.3+Math.random()*W*0.9,y:-10-Math.random()*60,vx:-300,vy:260,kind:'shoot',col:c===4?'#ffb0f0':LVC[c],s:3,life:1.4});snd('kira');}
else if(k==='candle'){flash(c===4?'#ffb0f0':LVC[c],0.35);for(var j=0;j<6;j++)part({x:W*(0.1+j*0.16),y:L.tb*0.2,vx:0,vy:-30,kind:'spark',col:c===4?'#ffb0f0':LVC[c],s:10,life:1});snd('whoosh');say('ろうそくの 火が '+LVN[c]+'に…!','oh',c);}
else if(k==='cat'){CAT.on=true;CAT.pose='walk';CAT.x=-40;CAT.y=L.cy+L.ch*0.62;CAT.flip=false;tw(CAT,{x:W+50},2.2,0);snd('meow');say('あっ、ポポが 通った。ねこが 横切ると…?','joy');later(2.3,function(){CAT.on=false;});}}
function deal(){phase='deal';snd('deal');var i;for(i=0;i<3;i++){(function(i){var c=CARDS[i];c.id=O.ids[i];c.a=1;c.x=L.deck.x;c.y=L.deck.y;c.sc=0.6;c.rot=-0.3;c.moving=true;c.z=10+i;
tw(c,{x:L.slot[i],y:L.cy,sc:1,rot:0},0.35,1,i*0.16);later(i*0.16,function(){snd('deal');});later(i*0.16+0.36,function(){c.moving=false;});})(i);}
say(PL.yk.length?msg:'3枚 ならんだよ。1枚ずつ めくってね','n',bubbleC);later(0.9,function(){waitFlip(0);});}
function waitFlip(i){ffw=false;phase='w'+i;CARDS[i].hl=1;wt={fn:function(){flipM(i);},lab:'めくる',col:-1};if(i===2&&PL.reach)wt.col=PL.col;updBtns();if(auto)later(0.9,function(){if(wt&&phase==='w'+i)fireWait();});}
function fireWait(){if(!wt)return;var f=wt.fn;wt=null;updBtns();f();}
function flipM(i){var c=CARDS[i];c.hl=0;phase='flip';snd('flip');vib(15);tw(c,{lift:16},0.12,1);tw(c,{f:1},0.34,4,0.05);tw(c,{lift:0},0.2,1,0.4);
later(0.42,function(){burst(c.x,c.y,10,'spark','#ffe9a0',160,0.6);if(seen(c.id,false))newMark(c);
var maj=c.id<22;
if(maj){arcanaCut(c.id,false,i===2?2.2:1.7,function(){after(i);});}
else{say(T.CARDS[c.id].ja+'「'+T.CARDS[c.id].up.s+'」','n');after(i);}});}
function after(i){if(i===0){later(0.25,function(){waitFlip(1);});return;}
if(i===1){if(PL.reach){later(0.3,reach);}else later(0.3,function(){say('さいごの 1枚','n');waitFlip(2);});return;}
later(0.35,result);}
var RTXT={mseq:'大アルカナが ならんだ…! 数が つながれば…!?',major3:'大アルカナが 2枚…! さいごも 大アルカナなら!',sanmi:'同じ 数が 2枚…! もう1枚 そろえば…!',sflush:'同じ スートで 数が 近い…!',flush:'スートが そろってる…!',court3:'人物札が ふたり…! もうひとり 来れば!',seq:'数が つながってる…!'};
function reach(){phase='reach';var c=CARDS[2],col=PL.col;tw(RF,{lb:1},0.4,1);
snd('heart');later(0.5,function(){snd('heart');});banner('リーチ!',col,1.2);snd('jaan');say(RTXT[PL.reach]||'リーチ!','oh',col);
c.z=30;c.moving=true;tw(c,{x:W/2,y:L.cy+L.ch*0.05,sc:1.35},0.5,3,0.3);tw(CARDS[0],{x:W/2-L.cw*1.35,sc:0.8},0.4,1,0.3);tw(CARDS[1],{x:W/2+L.cw*1.35,sc:0.8},0.4,1,0.3);
c.aura=col;tw(c,{auraA:1},0.6,1,0.6);frameC=col;tw(RF,{fr:col>=2?1:0.5},0.5,1,0.6);hbOn=true;
var st2=PL.st,t=1.4;
if(st2==='cat'){later(t,function(){CAT.on=true;CAT.pose='run';CAT.x=-40;CAT.y=c.y+c.h*c.sc*0.5;CAT.flip=false;snd('meow');tw(CAT,{x:c.x,y:c.y-c.h*c.sc*0.35},0.9,1);
later(0.95,function(){CAT.pose='sit';snd('purr');say('ポポ! カードの 上に すわらないで〜!','ase',col);wt={fn:function(){shoo();},lab:'どかす',col:-1};updBtns();if(auto)later(0.9,function(){if(wt)fireWait();});});});return;}
if(st2==='run'){later(t,function(){c.legs=1;snd('boing');say('あっ! カードが にげた!?','ase',col);var p0={x:c.x,y:c.y},pts=[[W*0.82,L.ty+L.th*0.25],[W*0.2,L.ty+L.th*0.3],[W*0.75,L.ty+L.th*0.62],[W*0.25,L.ty+L.th*0.55]],k;
for(k=0;k<pts.length;k++)tw(c,{x:pts[k][0],y:pts[k][1]},0.45,4,k*0.45);
later(0.6,function(){CAT.on=true;CAT.pose='run';CAT.x=-40;CAT.y=L.ty+L.th*0.4;tw(CAT,{x:W*0.25,y:L.ty+L.th*0.55+c.h*0.5},1.4,1);snd('meow');say('ポポ! つかまえて〜!','joy',col);});
later(1.9,function(){c.legs=0;snd('pop');burst(c.x,c.y,14,'star','#ffe08a',160,0.7);say('つかまえた! えらいぞ ポポ','joy',col);tw(c,{x:p0.x,y:p0.y},0.5,3);CAT.pose='sit';tw(CAT,{x:p0.x-c.w*0.9,y:p0.y+c.h*0.6},0.5,1);
later(0.6,function(){waitLast();});});});return;}
if(st2==='ball'){later(t,function(){ballC=col;ballA=1;snd('mystic');say('水晶玉を のぞくと…','oh',col);flash(col===4?'#ffb0f0':LVC[col],0.5);ring(L.mx+L.ms*0.46,L.my+L.ms*0.82,col===4?'rb':LVC[col],W,1,10);
later(1.2,function(){banner(BANT[col],col,1.3);snd(col>=3?'fanfare':'kira');later(1.4,function(){ballA=0;waitLast();});});});return;}
later(t,function(){if(col>=2){banner(BANT[col],col,1.2);snd('kira');later(1.3,waitLast);}else waitLast();});}
function shoo(){CAT.pose='surp';snd('meow');snd('boing');say('ふう…。さあ、めくろう','n',PL.col);tw(CAT,{x:W+60,y:CAT.y-60},0.6,2);later(0.65,function(){CAT.on=false;waitLast();});}
var RF={lb:0,fr:0},hbOn=false,hbT=0;
function waitLast(){ffw=false;var col=PL.col;CARDS[2].shake=col>=2?2:1;say('さいごの 1枚… めくって!','oh',col);phase='w2';CARDS[2].hl=1;wt={fn:function(){lastFlip();},lab:'めくる',col:col};updBtns();if(auto)later(1.0,function(){if(wt&&phase==='w2')fireWait();});}
function lastFlip(){var c=CARDS[2];c.shake=0;c.hl=0;phase='flip';snd('roll',0.9);tw(c,{sc:1.5,lift:20},0.5,1);
later(0.6,function(){snd('flip');tw(c,{f:1},0.32,4);later(0.36,function(){if(seen(c.id,false))newMark(c);flash(PL.col===4?'#ffb0f0':'#fff',0.6);burst(c.x,c.y,20,'spark',PL.col===4?'#ffb0f0':LVC[PL.col],240,0.8);
if(c.id<22)arcanaCut(c.id,false,2.0,endReach);else endReach();});});}
function endReach(){hbOn=false;tw(RF,{lb:0,fr:0},0.4,1);var c=CARDS[2];tw(c,{auraA:0,sc:1,lift:0},0.4,1);
tw(c,{x:L.slot[2],y:L.cy},0.4,1,0.2);tw(CARDS[0],{x:L.slot[0],sc:1},0.4,1,0.2);tw(CARDS[1],{x:L.slot[1],sc:1},0.4,1,0.2);later(0.65,function(){c.moving=false;result();});}
function result(){
var b=BETS[st.bet],k=O.k,base=O.mult*b,tr=TIER[k],i;phase='res';payHL=k;PAYC=null;
st.hands[k]=(st.hands[k]||0)+1;
if(base>0){due+=base;won+=base;
for(i=0;i<3;i++)CARDS[i].aura=Math.min(4,Math.max(tr>=2?tr:0,0)),tw(CARDS[i],{auraA:tr>=1?0.8:0},0.3,1);
var tt=HN[k];
if(tr>=4){banner(tt+'!!',4,1.8);snd('fanfare');snd('choir');raysC='rb';tw(RF,{fr:1},0.3,1);frameC=4;flash('#fff',0.9);shk=0.8;vib(200);for(i=0;i<3;i++)burst(CARDS[i].x,CARDS[i].y,30,'coin','',380,1.6);later(0.5,function(){for(var j=0;j<4;j++)ring(W/2,L.cy,'rb',W*0.9,1,10);});raysA=0.9;say('すごい!! 「'+tt+'」で ×'+O.mult+'!!','joy',4);}
else if(tr>=2){banner(tt+'!',tr===3?3:2,1.4);snd('fanfare');raysC=tr===3?'#ffd040':'#ff9a6a';raysA=0.7;flash('#fff6c0',0.6);vib(80);for(i=0;i<3;i++)burst(CARDS[i].x,CARDS[i].y,16,'coin','',300,1.3);ring(W/2,L.cy,'#ffd040',W*0.8,0.8,8);say('やったね! 「'+tt+'」で ×'+O.mult+'!','joy',tr===3?3:2);}
else{snd('chime');say('「'+tt+'」で かけた分が もどったよ','n');burst(W/2,L.cy,10,'coin','',200,1);}
pop('+'+fmt(base)+'枚',W/2,L.cy-L.ch*0.7,Math.min(46,W*0.12),'gold',2.2,{rise:1});snd('coin');
var cc=Math.min(20,Math.ceil(base/b)+3);for(i=0;i<cc;i++)later(0.08*i,function(){snd('coin');});}
else{var LZ=['ざんねん…でも カードを きらいに ならないでね','ポポが あくび してる…','今回は 静かな 三枚だったね','ふふ、カードも 気まぐれ','この 三枚の 意味は 図鑑で 見られるよ'];say(LZ[PL.lose],'ase');snd('zuko');
if(PL.lose===1){CAT.on=true;CAT.pose='sleep';CAT.x=W*0.82;CAT.y=L.cy+L.ch*0.58;later(2.5,function(){if(phase==='result'||phase==='idle')CAT.on=false;});}}
var fin=function(){
if(O.wheel){later(tr>=2?1.6:0.6,function(){wheelBonus();});return;}
finish();};
fin();}
function wheelBonus(){phase='wheel';var b=BETS[st.bet],v=O.wm*b;say('運命の輪が 出た! 輪を まわすよ!','oh',3);banner('運命の輪 チャンス',3,1.3);snd('jaan');st.wheel++;
later(1.4,function(){spinWheel(O.seg,v,function(){due+=v;won+=v;snd(O.wm>=5?'fanfare':'chime');flash('#ffe08a',0.5);burst(W/2,H2*0.5,24,'coin','',360,1.4);pop('×'+O.wm,W/2,H2*0.5,Math.min(60,W*0.16),O.wm>=8?'gold':'#fff6d0',1.6);say('輪は ×'+O.wm+'! +'+fmt(v)+'枚','joy',O.wm>=5?3:1);
later(2.0,function(){WH=null;finish();});});});}
function finish(){var b=BETS[st.bet];
if(O.jp){jpDue=true;phase='jp';banner('島の大JP!!',4,2.2);snd('fanfare');snd('choir');raysC='rb';raysA=1;flash('#fff',1);shk=1;vib(400);var v=0;try{v=ctx.jp.win();}catch(e){v=0;}jpDue=false;due+=v;won+=v;st.jp++;pop('島の大JP +'+fmt(v),W/2,H2*0.64,Math.min(40,W*0.1),'rb',3);say('太陽・審判・世界…! 完成の 三枚で 島の大JP!!','joy',4);for(var i=0;i<6;i++)later(i*0.3,function(){burst(Math.random()*W,H2*0.4,30,'coin','',400,1.6);});}
payout();if(won>0){st.wins++;if(won>st.best)st.best=won;}save();
phase='result';later(O.jp?3:0.2,function(){updBtns();});updBtns();
if(auto)later(won>0?2.6:1.4,function(){if(phase==='result'&&auto){startM();}});}
function payout(){if(due>0){try{ctx.pay(due,'星詠みのアルカナ');}catch(e){}due=0;}}
function clearTable(){tw(RF,{fr:0},0.3,1);raysA=0;CAT.on=false;payHL='';PAYC=null;TXT=[];BAN=null;RG2=[];PT=[];BOLT=[];ballA=0;bubbleC=-1;}
// ================= じっくり占い =================
function goFort(sp,daily){if(!T)return;closeModal();clearAll();mode='fort';FT.spread=sp||FT.spread;FT.daily=!!daily;FT.items=null;phase='stir';startStir();updBtns();}
function startStir(){CARDS=[];var i,n=lowQ?16:24,cw=Math.min(W*0.17,L.th*0.16/1.0);FT.stirD=0;FT.stirT=0;
for(i=0;i<n;i++)newCard(0,W/2+(Math.random()-0.5)*W*0.6,L.ty+L.th*0.45+(Math.random()-0.5)*L.th*0.5,cw,{rot:(Math.random()-0.5)*1.6,z:i});
var sp=T.SPREADS[FT.spread];say(FT.daily?'きょうの 1枚を 引こう。テーブルの カードを ゆびで くるくる まぜてね':'「'+sp.ja+'」で 占うよ。聞きたいことを 思いうかべながら、ゆびで カードを まぜてね','n');snd('swish');}
function stirMove(x,y,dx,dy){var i,c,r=Math.max(50,W*0.14),moved=0;for(i=0;i<CARDS.length;i++){c=CARDS[i];var ex=c.x-x,ey=c.y-y,d=Math.sqrt(ex*ex+ey*ey);if(d<r){var k=(1-d/r);c.vx+=dx*14*k;c.vy+=dy*14*k;c.vr+=(dx*ey-dy*ex)*0.0009*k;moved++;}}
if(moved){FT.stirD+=Math.sqrt(dx*dx+dy*dy);if(Math.random()<0.15)snd('swish');var lv=Math.floor(FT.stirD/900);if(lv!==FT.lv){FT.lv=lv;if(lv===1)say('いいね、その ちょうし…','joy');else if(lv===2)say('心の 中で 聞きたいことを 思いうかべて…','n');else if(lv===3){say('カードが あたたまって きた。「まぜおわり」を おしてね','joy');}
if(lv===4&&!FT.gag){FT.gag=1;var g2=CARDS[Math.floor(Math.random()*CARDS.length)];g2.vx+=900;g2.vy-=500;g2.vr+=12;snd('boing');say('あっ、1枚 とんでいった…! …あ、もどってきた','ase');}}}}
function tickStir(d){var i,c,x0,x1,y0,y1;for(i=0;i<CARDS.length;i++){c=CARDS[i];x0=c.w*0.55+10;x1=W-x0;y0=L.ty+c.h*0.5+10;y1=H2-c.h*0.5-10;c.x+=c.vx*d;c.y+=c.vy*d;c.rot+=c.vr*d;c.vx*=Math.pow(0.04,d);c.vy*=Math.pow(0.04,d);c.vr*=Math.pow(0.08,d);
if(c.x<x0){c.x=x0;c.vx=Math.abs(c.vx)*0.6;}if(c.x>x1){c.x=x1;c.vx=-Math.abs(c.vx)*0.6;}if(c.y<y0){c.y=y0;c.vy=Math.abs(c.vy)*0.6;}if(c.y>y1){c.y=y1;c.vy=-Math.abs(c.vy)*0.6;}}}
function autoStir(cb){var t;for(t=0;t<10;t++)(function(t){later(t*0.11,function(){var a=t*0.9,x=W/2+Math.cos(a)*W*0.25,y=L.ty+L.th*0.45+Math.sin(a)*L.th*0.2;stirMove(x,y,Math.cos(a+PI/2)*40,Math.sin(a+PI/2)*40);});})(t);later(1.2,cb);}
function endStir(){if(phase!=='stir')return;phase='gather';snd('whoosh');var i,cx=W/2,cy=L.ty+L.th*0.45;
if(FT.stirD<200){phase='autostir';autoStir(function(){FT.stirD=999;phase='stir';endStir();});updBtns();return;}
for(i=0;i<CARDS.length;i++){CARDS[i].vx=CARDS[i].vy=CARDS[i].vr=0;tw(CARDS[i],{x:cx+i*0.3,y:cy-i*0.6,rot:0},0.45,1,i*0.012);}
FT.deck=T.shuffle(R);say('まとめて…','n');later(0.8,startCut);updBtns();}
function startCut(){phase='cut';var i,n=CARDS.length,cx=W/2,cy=L.ty+L.th*0.45,px=[W*0.2,W*0.5,W*0.8];
for(i=0;i<n;i++){var p=Math.floor(i*3/n);CARDS[i].pile=p;tw(CARDS[i],{x:px[p]+i*0.2,y:cy-(i%(n/3))*0.8},0.4,3,0.05*p);}
if(!FT.daily&&Math.random()<0.3){later(0.5,function(){CAT.on=true;CAT.pose='walk';CAT.x=W+40;CAT.y=cy+40;CAT.flip=true;tw(CAT,{x:W*0.5},1,0);snd('meow');later(1.05,function(){CAT.pose='sleep';say('ポポが まん中の 山の 前で ねちゃった…。すきな 山を タップしてね','joy');});});}
else say('3つの 山に わけたよ。すきな 山を タップしてね','n');snd('deal');updBtns();}
function pickPile(p){if(phase!=='cut')return;phase='merge';snd('pop');FT.deck=T.cut3(FT.deck,p,R);CAT.on=false;
var i,cx=W/2,cy=L.ty+L.th*0.45;for(i=0;i<CARDS.length;i++){var c=CARDS[i];if(c.pile===p)c.z=100+i;tw(c,{x:cx,y:c.pile===p?cy-6:cy,lift:c.pile===p?14:0},0.4,1,c.pile===p?0:0.25);}
later(0.3,function(){burst(W*[0.2,0.5,0.8][p],cy,12,'spark','#ffe08a',140,0.6);});say(['左','まん中','右'][p]+'の 山だね。では、ならべるよ','joy');later(0.9,dealSpread);updBtns();}
function spreadGeom(){var sp=T.SPREADS[FT.spread],ax=16,ay=L.ty+16,aw=W-32,ah=H2-ay-(FT.spread==='one'||FT.spread==='three'?40:14),cw;
if(L.land){aw=W*0.94;ax=W*0.03;}
if(sp.id==='one')cw=Math.min(aw*0.45,ah*0.75/1.7);else if(sp.id==='three')cw=Math.min(aw*0.29,ah*0.7/1.7);else if(sp.id==='hexa')cw=Math.min(aw*0.22,ah*0.125);
else{ax=L.land?W*0.03:12;aw=L.land?W*0.94:W-24;ay=L.ty+14;ah=H2-ay-14;cw=Math.min((aw-26)/4.7,(ah-12)/5.78,L.land?999:150);}// ケルト十字は 画面いっぱいに(前より 3わり 大きい)
return{sp:sp,ax:ax,ay:ay,aw:aw,ah:ah,cw:cw};}
function posXY(G,p){var mx=G.cw*0.55,my=G.cw*0.85;
if(G.sp.id==='celtic'){// ケルト十字: 左に 十字(過去・中心・未来・上・下)、右に 4枚の 柱
var i=G.sp.pos.indexOf(p),cw=G.cw,ch=cw*1.7,gp=6,grp=3.7*cw+2*gp,room=G.aw-cw-12,x0=G.ax+Math.max(0,(room-grp)/2),cx=x0+cw+gp+0.85*cw,cy=G.ay+G.ah/2,stp=(G.ah-ch)/3;
if(i===0||i===1)return{x:cx,y:cy};if(i===2)return{x:cx,y:cy-ch-gp};if(i===3)return{x:cx,y:cy+ch+gp};if(i===4)return{x:x0+cw/2,y:cy};if(i===5)return{x:cx+0.85*cw+gp+cw/2,y:cy};
return{x:G.ax+G.aw-cw/2,y:G.ay+ch/2+(9-i)*stp};}
return{x:G.ax+mx+(G.aw-2*mx)*p.x,y:G.ay+my+(G.ah-2*my)*p.y};}
function layoutSpread(inst){var G=spreadGeom(),i;for(i=0;i<CARDS.length;i++){var c=CARDS[i],p=G.sp.pos[c.pi];if(!p)continue;var q=posXY(G,p);c.w=G.cw;c.h=G.cw*1.7;if(inst&&!c.moving){c.x=q.x;c.y=q.y;}}}
function dealSpread(){phase='deal';var G=spreadGeom(),sp=G.sp,i,cx=W/2,cy=L.ty+L.th*0.45,its=[];
var dd=T.draw(R,sp.n,{rev:st.rev,deck:FT.deck});for(i=0;i<dd.length;i++)its.push({pos:sp.pos[i],card:dd[i].card,rev:dd[i].rev});FT.items=its;FT.i=0;LINK=null;
if(FT.daily){st.daily={d:today(),id:its[0].card.id,rev:its[0].rev};save();}
CARDS=[];for(i=0;i<sp.n;i++)(function(i){var q=posXY(G,sp.pos[i]),c=newCard(its[i].card.id,cx,cy,G.cw,{rev:its[i].rev,pi:i,z:i,sc:0.7,moving:true,badge:sp.n>1?String(i+1):'',lab:(sp.id==='three'||sp.id==='one')?sp.pos[i].ja:''});
if(sp.pos[i].rot)c.z=20;tw(c,{x:q.x,y:q.y,sc:1,rot:sp.pos[i].rot?PI/2:0},0.4,1,i*0.2);later(i*0.2,function(){snd('deal');});later(i*0.2+0.42,function(){c.moving=false;});})(i);
later(sp.n*0.2+0.5,function(){nextFlip();});updBtns();}
function nextFlip(){var sp=T.SPREADS[FT.spread];if(FT.i>=sp.n){phase='sum';say('これが 全体の よみだよ','joy');if(sp.n>=3){LINK={t0:now};snd('choir');for(var i=0;i<CARDS.length;i++)(function(c,i){later(0.12*i,function(){burst(c.x,c.y,8,'star',i%2?'#fff6c0':'#cfe0ff',110,0.8);snd('kira');});})(CARDS[i],i);}later(sp.n>=3?1.5:0.4,openSummary);updBtns();return;}
ffw=false;phase='fw';var c=CARDS[FT.i];c.hl=1;var p=sp.pos[FT.i];say(sp.n>1?(FT.i+1)+'まいめ「'+p.ja+'」('+p.d+')を めくってね':'カードを めくってね','n');wt={fn:function(){flipF();},lab:'めくる',col:-1};updBtns();}
function flipF(){var c=CARDS[FT.i],it=FT.items[FT.i],sp=T.SPREADS[FT.spread],big=sp.n>=7,dl=0;c.hl=0;phase='flip';snd('flip');vib(15);
if(big){c.moving=true;c.z=200;var S=Math.min(W*0.5,L.th*0.62/1.7)/c.w;tw(c,{x:W/2,y:L.ty+L.th*0.5,sc:S,rot:0},0.32,1);snd('whoosh');dl=0.32;}
tw(c,{lift:14},0.12,1,dl);tw(c,{f:1},0.38,4,dl+0.05);tw(c,{lift:0},0.2,1,dl+0.45);
function back(){if(!big)return;var q=posXY(spreadGeom(),sp.pos[c.pi]);tw(c,{x:q.x,y:q.y,sc:1,rot:sp.pos[c.pi].rot?PI/2:0},0.35,1);later(0.37,function(){c.moving=false;c.z=c.pi+(sp.pos[c.pi].rot?20:0);});}
later(dl+0.46,function(){burst(c.x,c.y,big?22:12,'spark','#ffe9a0',big?240:150,0.6);if(big)ring(c.x,c.y,'#ffe9a0',W*0.6,0.6,5);if(seen(it.card.id,it.rev))newMark(c);
if(it.card.arcana==='major'){back();arcanaCut(it.card.id,it.rev,2.3,function(){showItem();});}else{say(it.card.ja+(it.rev?'(ぎゃくいち)':'')+'「'+(it.rev?it.card.rv.s:it.card.up.s)+'」','n');later(big?1.1:0.5,function(){back();later(big?0.4:0,showItem);});}});}
function showItem(){phase='sheet';openItem(FT.i);updBtns();}
function afterItem(){closeModal();FT.i++;nextFlip();}
function finishFort(){var sp=FT.spread;st.fort++;st.spreads[sp]=(st.spreads[sp]||0)+1;
if(FT.daily&&FT.items){st.daily={d:today(),id:FT.items[0].card.id,rev:FT.items[0].rev};}save();}
// ---------- 説明の シート ----------
function closeModal(){if(modal){if(modal.parentNode)wrap.removeChild(modal);modal=null;}}
function openModal(html,low){closeModal();modal=document.createElement('div');modal.className='otr-md'+(low?' low':'');modal.innerHTML='<div class="otr-sh">'+html+'</div>';
modal.onclick=function(e){var t=e.target;if(t===modal&&!low){sfx('click');closeModal();updBtns();return;}var a=t&&t.getAttribute&&t.getAttribute('data-a');if(!a&&t&&t.parentNode&&t.parentNode.getAttribute)a=t.parentNode.getAttribute('data-a');if(a){e.stopPropagation();sfx('click');act(a,t.getAttribute('data-v')||(t.parentNode&&t.parentNode.getAttribute&&t.parentNode.getAttribute('data-v')));}};
wrap.appendChild(modal);return modal;}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');}
function cardCanvasHTML(id){return '<canvas data-card="'+id+'" width="10" height="10" style="width:132px;height:224px"></canvas>';}
function paintCanvases(md,revMap){var cs=md.getElementsByTagName('canvas'),i;for(i=0;i<cs.length;i++){var id=cs[i].getAttribute('data-card');if(id===null)continue;var w=parseFloat(cs[i].style.width),h=parseFloat(cs[i].style.height);cs[i].width=Math.round(w*DPR);cs[i].height=Math.round(h*DPR);var x=cs[i].getContext('2d');x.scale(DPR,DPR);T.drawCard(x,+id,w,h,{rev:cs[i].getAttribute('data-rev')==='1',dpr:DPR});}}
function cardInfoHTML(c,rev,pos,topic){var m=rev?c.rv:c.up,e=T.EL[c.el],h='';
h+='<div class="otr-card"><canvas data-card="'+c.id+'" data-rev="'+(rev?1:0)+'" width="10" height="10" style="width:132px;height:224px"></canvas><div>';
if(pos)h+='<div style="color:#9fd3ff;font-weight:700">'+esc(pos.ja)+'<br><span style="font-size:14px;color:#c8bca0;font-weight:500">'+esc(pos.d)+'</span></div>';
h+='<div style="font-family:'+MINQ+';font-size:22px;color:#ffe08a;font-weight:700;line-height:1.3;margin-top:4px">'+(c.arcana==='major'?c.roman+' ':'')+esc(c.ja)+'</div>';
if(c.yomi)h+='<div style="font-size:14px;color:#c8bca0">('+esc(c.yomi)+')</div>';
h+='<div style="font-size:13px;color:#c8bca0">'+esc(c.en)+'</div>';
h+='<div style="margin-top:4px"><span class="otr-tag" style="background:'+(rev?'#ff9ab8':'#8ad8ff')+'">'+(rev?'ぎゃくいち(さかさ)':'せいいち(まっすぐ)')+'</span></div>';
h+='<div style="font-size:19px;font-weight:700;color:#fff;margin-top:6px">「'+esc(m.s)+'」</div></div></div>';
h+='<p>'+esc(m.l)+'</p><p>';for(var i=0;i<c.kw.length;i++)h+='<span class="otr-kw">'+esc(c.kw[i])+'</span>';h+='</p>';
h+='<p style="font-size:14px;color:#d8cba8">元素「'+c.el+'」… '+e.m+(c.numMean?'<br>数「'+(c.court?['','','','','','','','','','','','ペイジ','ナイト','クイーン','キング'][c.num]:c.num)+'」… '+c.numMean:'')+(c.arcana==='major'?'<br>大アルカナ … 人生の 大きな テーマを あらわす 22枚':'<br>'+T.SUITS[c.suitIdx].ja+' … '+T.SUITS[c.suitIdx].d)+'</p>';
if(topic&&T.TOPICS[topic])h+='<p><b>'+T.TOPICS[topic]+'</b>: '+esc(T.topicText(c,rev,topic))+'</p>';
if(rev)h+='<p style="font-size:14px;color:#d8cba8">せいいちの ときは「'+esc(c.up.s)+'」という 意味です。</p>';
return h;}
function openItem(i){var it=FT.items[i],sp=T.SPREADS[FT.spread],last=i>=sp.n-1;
var h='<div class="otr-top"><button class="otr-x" data-a="hideSheet">テーブルを見る</button>'+(sp.n>1?'<span style="color:#c8bca0;font-size:15px">'+(i+1)+' / '+sp.n+'まいめ</span>':'')+'</div>'+cardInfoHTML(it.card,it.rev,sp.n>1?it.pos:null,FT.topic);
h+='<button class="otr-big gold" data-a="nextItem">'+(last?(sp.n>1?'全体の よみを 見る ▶':'まとめを 見る ▶'):'つぎの カードへ ▶')+'</button>';
var md=openModal(h,true);paintCanvases(md);}
function openSummary(){var s=T.summarize(FT.items,{spread:FT.spread,topic:FT.topic}),sp=T.SPREADS[FT.spread],i,h;finishFort();
h='<button class="otr-x" data-a="hideSheet">テーブルを見る</button><h2>'+(FT.daily?'きょうの 1枚':'全体の よみ')+'</h2><div style="color:#ffe08a;font-family:'+MINQ+';font-size:19px;font-weight:700">― '+esc(s.title)+' ―</div><div class="otr-sum">';
for(i=0;i<s.lines.length;i++)h+='<p>'+esc(s.lines[i])+'</p>';h+='</div>';
if(sp.n>1){h+='<h3>ならんだ カード</h3>';for(i=0;i<FT.items.length;i++){var it=FT.items[i];h+='<div data-a="showOne" data-v="'+i+'" style="padding:6px 8px;margin:4px 0;background:rgba(255,255,255,.05);border-radius:10px">'+(i+1)+'. <b>'+esc(it.pos.ja)+'</b> … '+esc(it.card.ja)+(it.rev?'(ぎゃく)':'')+' 「'+esc(it.rev?it.card.rv.s:it.card.up.s)+'」</div>';}}
h+='<button class="otr-big gold" data-a="again">もう一度 占う<small>並べ方を えらびなおす</small></button><button class="otr-big" data-a="home">はじめの 画面へ</button>';
h+='<p class="otr-note">占いは 楽しむための ものです。大事なことは まわりの 人とも 相談してね。</p>';
openModal(h,true);phase='end';updBtns();}
function openSpreadMenu(){var h='<button class="otr-x" data-a="close">とじる</button><h2>じっくり占い</h2><p>メダルは 使いません。並べ方を えらんでね。</p>',i,k;
for(i=0;i<T.SPREAD_ORDER.length;i++){k=T.SPREAD_ORDER[i];var sp=T.SPREADS[k];h+='<button class="otr-big'+(FT.spread===k?' gold':'')+'" data-a="spread" data-v="'+k+'">'+sp.ja+'('+sp.n+'枚)<small>'+sp.d+'</small></button>';}
h+='<h3>なにを 占う?</h3><div class="otr-chips">';for(k in T.TOPICS)h+='<button class="otr-chip'+(FT.topic===k?' on':'')+'" data-a="topic" data-v="'+k+'">'+T.TOPICS[k]+'</button>';h+='</div>';
h+='<h3>ぎゃくいち(さかさの カード)</h3><div class="otr-chips">';var RV=[[0,'出さない'],[0.25,'すこし'],[0.5,'ふつう(半分)']];for(i=0;i<3;i++)h+='<button class="otr-chip'+(st.rev===RV[i][0]?' on':'')+'" data-a="rev" data-v="'+RV[i][0]+'">'+RV[i][1]+'</button>';h+='</div>';
h+='<button class="otr-big gold" data-a="startFort" style="text-align:center;margin-top:14px">この 並べ方で はじめる ▶</button>';openModal(h);}
// ---------- はじめの 画面・メニュー ----------
function goHome(){clearAll();closeModal();mode='home';phase='idle';CARDS=[];
var cw=Math.min(W*0.2,L.th*0.2/1.0);for(var i=0;i<5;i++)newCard(i===2?10:[0,17,19,21][i>2?i-1:i],W/2+(i-2)*cw*0.75,L.ty+L.th*0.24,cw,{rot:(i-2)*0.18,f:1,z:i,y:L.ty+L.th*0.24+Math.abs(i-2)*cw*0.12});
say('ようこそ、星詠みの 間へ。わたしは ミラ。こっちは ねこの ポポ','joy');CAT.on=true;CAT.pose='sit';CAT.x=W*0.84;CAT.y=L.ty+L.th*0.42;CAT.flip=true;openHome();updBtns();}
function openHome(){var d=st.daily&&st.daily.d===today();
var h='<h2 style="text-align:center">星詠みの アルカナ</h2><p style="text-align:center;font-size:14px;color:#c8bca0">78枚の タロットカードで 遊ぶ 台</p>'+
'<button class="otr-big gold" data-a="pickFort">🔮 じっくり占い<small>並べ方を えらんで、1枚ずつ めくって 意味を 読む(メダルは 使いません)</small></button>'+
'<button class="otr-big" data-a="daily">🌙 きょうの 1枚'+(d?'(もう 引きました)':'')+'<small>1日に 1回だけの 特別な 1枚</small></button>'+
'<button class="otr-big" data-a="medal">🪙 運命の 三枚<small>山から 3枚。役が そろうと メダルが もどる(1回 1〜30枚)</small></button>'+
'<button class="otr-big" data-a="book">📖 カード図鑑<small>出会った カード '+countSeen()+' / 78</small></button>';
var md=openModal(h,false);md.onclick=(function(f){return function(e){if(e.target===md)return;f(e);};})(md.onclick);md.style.background='rgba(4,2,12,.35)';md.style.alignItems='flex-end';md.firstChild.style.marginBottom='8px';}
function countSeen(){var n=0;for(var k in st.seen)n++;return n;}
function goMedal(){closeModal();clearAll();mode='medal';phase='idle';slotCards();PAYC=null;say('メダルを かけて「引く」を おしてね。3枚の 役で メダルが もどるよ','n');CAT.on=false;updBtns();}
function openMenu(){var h='<button class="otr-x" data-a="close">とじる</button><h2>メニュー</h2>'+
'<button class="otr-big" data-a="help">？ 遊び方</button><button class="otr-big" data-a="book">📖 カード図鑑('+countSeen()+' / 78)</button><button class="otr-big" data-a="daily">🌙 きょうの 1枚</button>'+
'<button class="otr-big" data-a="pickFort">🔮 じっくり占い</button><button class="otr-big" data-a="medal">🪙 運命の 三枚</button><button class="otr-big" data-a="rec">記録</button>';openModal(h);}
function openHelp(){var b=BETS[st.bet],i,rows='';for(i=0;i<HORDER.length;i++)rows+=HN[HORDER[i]]+' … <b>×'+PAY[HORDER[i]]+'</b><br>';
openModal('<button class="otr-x" data-a="close">とじる</button><h2>星詠みの アルカナ の 遊び方</h2>'+
'<p>78枚の タロットカード(大アルカナ 22枚・小アルカナ 56枚)で 遊ぶ 台です。カードの 絵は この島だけの オリジナルです。</p>'+
'<h3>🔮 じっくり占い(メダルは 使いません)</h3><p>並べ方を えらぶ → 指で カードを まぜる → 3つの 山から 1つ えらぶ(カット)→ 1枚ずつ めくる → 1枚ずつの 意味 → 全体の よみ。<br>並べ方: ワンオラクル(1枚)・スリーカード(3枚)・ヘキサグラム(7枚)・ケルト十字(10枚)。<br>カードが さかさに 出ると「ぎゃくいち」。意味が 少し かわります(出る割合は えらべます)。</p>'+
'<h3>🌙 きょうの 1枚</h3><p>1日 1回だけ 引ける 1枚。その日は 何度 見ても 同じ カードです。</p>'+
'<h3>🪙 運命の 三枚</h3><p>1回 '+BETS.join('・')+'枚から えらんで かけます。山から 3枚 ひいて、役が そろうと <b>かけた枚数 × 倍率</b> が もどります。</p><p>'+rows+'運命の輪(10番)が 出たら 輪のチャンス … <b>×1〜×8</b> を 追加<br>太陽・審判・世界 の 三枚 … さらに <b>島の大JP</b></p>'+
'<p>出る カードは「引く」を おしたときに 決まっています(本物と 同じ 78枚の 山を まぜて 上から 3枚)。めくる 順番や 演出で かわることは ありません。</p>'+
'<p>リーチや 予告(セリフ・水晶玉・流れ星・ろうそく・ねこ)には 色が あります。'+LVN.join('<')+' の順に、<b>いま遊んだ この1回</b>が 当たりの ことが 多くなります。虹は かならず 当たり。<b>つぎの回の ことは わかりません。</b></p>'+
'<p>ながく遊ぶと、かけた メダル100枚につき 平均で およそ95枚が もどるように 作ってあります。へることの ほうが 多いです。</p>'+
'<h3>カード図鑑</h3><p>出会った カードが のこります。うめても メダルや 品物は もらえません。この端末の中だけの 記念の 記録です。</p>'+
'<p class="otr-note">メダルは 本物のお金では ありません。お金で買えず、換金も できません。人に わたすことも できません。占いは 楽しむための ものです。遊びすぎに 気をつけてね。</p>');}
var BOOKQ=[];
function openBook(){var h='<button class="otr-x" data-a="close">とじる</button><h2>カード図鑑</h2><p>出会った カード <b>'+countSeen()+'</b> / 78(タップで 意味を 見る)</p>',i,c;
var grp=[['大アルカナ',0,22],['ワンド',22,36],['カップ',36,50],['ソード',50,64],['ペンタクル',64,78]];
for(var gi=0;gi<5;gi++){h+='<h3>'+grp[gi][0]+'</h3><div class="otr-g">';for(i=grp[gi][1];i<grp[gi][2];i++){c=T.CARDS[i];var s=st.seen[i];h+='<div data-a="bookOne" data-v="'+i+'"><canvas data-bk="'+i+'" width="10" height="10"></canvas>'+(s?esc(c.arcana==='major'?c.ja:(c.court?['','','','','','','','','','','','ペイジ','ナイト','クイーン','キング'][c.num]:c.num===1?'エース':c.num)):'？')+'</div>';}h+='</div>';}
h+='<p class="otr-note">図鑑を うめても メダルや 品物は もらえません。この端末の中だけの 記念の 記録です。</p>';
var md=openModal(h),cs=md.getElementsByTagName('canvas');BOOKQ=[];for(i=0;i<cs.length;i++)BOOKQ.push(cs[i]);}
function tickBook(){var n=0;while(BOOKQ.length&&n<(lowQ?4:8)){var cnv=BOOKQ.shift(),id=+cnv.getAttribute('data-bk');n++;if(!cnv.parentNode)continue;cnv.width=Math.round(46*DPR);cnv.height=Math.round(78*DPR);var x=cnv.getContext('2d');x.scale(DPR,DPR);
if(st.seen[id])T.drawCard(x,id,46,78,{dpr:DPR});else{T.drawCard(x,0,46,78,{back:true,dpr:DPR});x.fillStyle='rgba(10,4,24,.55)';x.fillRect(0,0,46,78);x.fillStyle='#ffe08a';x.font='700 18px '+SANS;x.textAlign='center';x.textBaseline='middle';x.fillText('?',23,39);}}}
function openBookOne(id){var c=T.CARDS[id],s=st.seen[id];if(!s){openModal('<button class="otr-x" data-a="book">もどる</button><h2>？？？</h2><p>まだ 出会って いない カードです。占いや 運命の 三枚で 出会えます。</p>');return;}
var md=openModal('<div class="otr-top"><button class="otr-x" data-a="book">もどる</button></div>'+cardInfoHTML(c,false,null,'')+'<h3>ぎゃくいちの とき</h3><p>「'+esc(c.rv.s)+'」… '+esc(c.rv.l)+'</p><p style="font-size:14px;color:#d8cba8">出会った 回数: せいいち '+s[0]+'回・ぎゃくいち '+s[1]+'回</p>');paintCanvases(md);}
function openDaily(){if(!T)return;var d=st.daily;
if(d&&d.d===today()){var c=T.CARDS[d.id];var md=openModal('<div class="otr-top"><button class="otr-x" data-a="close">とじる</button></div><h2>🌙 きょうの 1枚</h2><p style="font-size:14px;color:#c8bca0">きょうは もう 引きました。あしたに なると また 引けます。</p>'+cardInfoHTML(c,d.rev,null,'kyou'));paintCanvases(md);return;}
goFort('one',true);}
function openRec(){var hs='',k;for(k=0;k<HORDER.length;k++)if(st.hands[HORDER[k]])hs+=HN[HORDER[k]]+' '+st.hands[HORDER[k]]+'回<br>';
openModal('<button class="otr-x" data-a="close">とじる</button><h2>記録</h2><p>じっくり占い <b>'+st.fort+'</b>回<br>出会った カード <b>'+countSeen()+'</b> / 78</p><h3>運命の 三枚</h3><p>遊んだ回数 <b>'+fmt(st.plays)+'</b><br>役が できた <b>'+fmt(st.wins)+'</b>回<br>1回の いちばん多い もどり <b>'+fmt(st.best)+'</b>枚<br>運命の輪 <b>'+st.wheel+'</b>回<br>島の大JP <b>'+st.jp+'</b>回</p><p>'+(hs||'まだ 役は ありません')+'</p>');}
function act(a,v){
if(a==='close'){closeModal();if(mode==='home')openHome();updBtns();}
else if(a==='hideSheet'){closeModal();updBtns();}
else if(a==='nextItem'){if(FT.i>=T.SPREADS[FT.spread].n-1){closeModal();FT.i++;nextFlip();}else afterItem();}
else if(a==='spread'){FT.spread=v;openSpreadMenu();}
else if(a==='topic'){FT.topic=v;openSpreadMenu();}
else if(a==='rev'){st.rev=+v;save();openSpreadMenu();}
else if(a==='startFort'){goFort(FT.spread,false);}
else if(a==='pickFort'){openSpreadMenu();}
else if(a==='again'){openSpreadMenu();}
else if(a==='home'){goHome();}
else if(a==='daily'){openDaily();}
else if(a==='medal'){goMedal();}
else if(a==='book'){openBook();}
else if(a==='bookOne'){openBookOne(+v);}
else if(a==='help'){openHelp();}
else if(a==='rec'){openRec();}
else if(a==='showOne'){var it=FT.items[+v];var md=openModal('<div class="otr-top"><button class="otr-x" data-a="sum">もどる</button></div>'+cardInfoHTML(it.card,it.rev,it.pos,FT.topic),true);paintCanvases(md);}
else if(a==='sum'){var s2=T.summarize(FT.items,{spread:FT.spread,topic:FT.topic});openSummaryAgain();}}
function openSummaryAgain(){var f=finishFort;finishFort=function(){};openSummary();finishFort=f;}
function clearAll(){LINK=null;clearTimers();TW=[];PT=[];RG2=[];TXT=[];BOLT=[];CUT=null;WH=null;BAN=null;wt=null;raysA=0;dimA=0;flashA=0;shk=0;camRot=0;RF.lb=0;RF.fr=0;frameA=0;hbOn=false;ballA=0;ballC=-1;bubbleC=-1;CAT.on=false;
if(due>0)payout();}
// ---------- ボタン ----------
function updBtns(){if(dead)return;var t='',c='otr-b otr-sp',dis=false,lh='',rh='',ld=false,rdis=false,lhide=false,rhide=false;
if(mode==='home'){t='えらぶ';lhide=rhide=true;}
else if(mode==='medal'){lh='かけ<b>'+BETS[st.bet]+'</b>枚';ld=!(phase==='idle'||phase==='result');rh=auto?'オート<b>■</b>':'オート<b>▶</b>';
if(wt){t=wt.lab;if(wt.col>=0)c+=' c'+wt.col+' go';else c+=' go';}else if(phase==='idle'||phase==='result'){t='引く';}else{t='はやく';}}
else{lh='並べ方<b>🔮</b>';ld=!(phase==='end'||phase==='stir');rh='意味<b>📜</b>';rdis=!(phase==='end'||phase==='sheet'||(phase==='fw'&&FT.i>0));
if(phase==='stir')t='まぜ<br>おわり';else if(phase==='cut')t='まん中<br>の山';else if(wt)t=wt.lab,c+=' go';else if(phase==='sheet')t='せつめい';else if(phase==='end')t='よみ';else t='はやく';}
bMain.innerHTML=t;bMain.className=c;bMain.disabled=dis;bL.innerHTML=lh;bL.disabled=ld;bR.innerHTML=rh;bR.disabled=rdis;bL.className='otr-b'+(lhide?' hide':'');bR.className='otr-b'+(rhide?' hide':'')+(mode==='medal'&&auto?' on':'');
bHome.disabled=mode==='home';}
function mainBtn(){if(dead||!T)return;
if(modal&&mode!=='home'){if(phase==='sheet'||phase==='end'){closeModal();updBtns();return;}}
if(mode==='home'){openHome();return;}
if(mode==='medal'){if(wt){fireWait();return;}if(phase==='idle'||phase==='result'){startM();return;}ffw=true;return;}
if(phase==='stir'){endStir();return;}if(phase==='cut'){pickPile(1);return;}if(wt){fireWait();return;}
if(phase==='sheet'){openItem(FT.i);return;}if(phase==='end'){openSummaryAgain();return;}ffw=true;}
function leftBtn(){sfx('click');if(mode==='medal'){if(phase!=='idle'&&phase!=='result')return;st.bet=(st.bet+1)%BETS.length;snd('pop');PAYC=null;save();updBtns();}else if(mode==='fort'){openSpreadMenu();}}
function rightBtn(){sfx('click');if(mode==='medal'){auto=!auto;updBtns();if(auto&&(phase==='idle'||phase==='result'))startM();else if(auto&&wt)later(0.5,function(){if(wt)fireWait();});}
else if(mode==='fort'){if(phase==='end')openSummaryAgain();else if(phase==='sheet')openItem(FT.i);else if(FT.i>0)openItem(FT.i-1);}}
// ---------- タッチ ----------
var PTR=null;
function ptXY(e){var r=cv.getBoundingClientRect(),t=e.touches&&e.touches.length?e.touches[0]:e.changedTouches&&e.changedTouches.length?e.changedTouches[0]:e;return{x:t.clientX-r.left,y:t.clientY-r.top};}
function onDown(e){if(dead)return;if(e.cancelable)e.preventDefault();var p=ptXY(e);PTR={x:p.x,y:p.y,x0:p.x,y0:p.y,t:now};
if(mode==='fort'&&phase==='cut'){pickPile(p.x<W/3?0:p.x<W*2/3?1:2);return;}
if(mode==='fort'&&phase==='stir')return;
onTap(p.x,p.y);}
function onMove(e){if(!PTR||dead)return;if(e.cancelable)e.preventDefault();var p=ptXY(e),dx=p.x-PTR.x,dy=p.y-PTR.y;PTR.x=p.x;PTR.y=p.y;if(mode==='fort'&&phase==='stir')stirMove(p.x,p.y,dx,dy);}
function onUp(){PTR=null;}
function onTap(x,y){if(modal)return;if(CUT){ffw=true;return;}
if(mode==='medal'){if(wt){fireWait();return;}if(phase==='idle'||phase==='result'){if(y>L.ty)startM();return;}ffw=true;return;}
if(mode==='fort'){if(wt){fireWait();return;}if(phase==='sheet'){openItem(FT.i);return;}ffw=true;}}
cv.addEventListener('touchstart',onDown,false);cv.addEventListener('touchmove',onMove,false);cv.addEventListener('touchend',onUp,false);
cv.addEventListener('mousedown',onDown,false);window.addEventListener('mousemove',onMove,false);window.addEventListener('mouseup',onUp,false);
// ---------- 毎コマ ----------
var lastMs=0,qT=0,qN=0;
function tick(dt){
if(dead)return;var dt0=Math.min(0.1,dt||0.016);dt=Math.min(0.05,dt||0.016)*SPD*(ffw?2.6:1);var d=dt;now+=d;
for(var i=0;i<timers.length;i++)if(now>=timers[i].at){var f=timers[i].fn;timers.splice(i,1);i--;f();if(dead)return;}
tickTw();tickPT(d);tickCut(d);tickWheel(d);
if(mode==='fort'&&(phase==='stir'||phase==='autostir'))tickStir(d);
if(BOOKQ.length&&T)tickBook();
lbA=RF.lb;frameA=RF.fr;
if(hbOn){hbT-=d;if(hbT<=0){hbT=PL&&PL.col>=2?0.55:0.75;snd('heart');}}
shk=Math.max(0,shk-d*2.4);flashA=Math.max(0,flashA-d*2.2);if(raysA>0&&phase!=='res'&&phase!=='wheel'&&phase!=='jp')raysA=Math.max(0,raysA-d*(phase==='result'?0.25:0.8));
if(phase==='result'||phase==='idle'){ffw=false;}
if(!wt&&!CUT&&mode==='medal'&&(phase==='idle'||phase==='result'))ffw=false;
var t0=performance.now();render();lastMs=performance.now()-t0;
if(!lowQ){qT+=dt0;qN++;if(qT>3){if(qT/qN>0.027&&DPR>1.2){lowQ=true;resize();}qT=0;qN=0;}}}
function destroy(){
if(dead)return;try{payout();if(jpDue){var v=ctx.jp.win();ctx.pay(v,'星詠みのアルカナ 島の大JP');jpDue=false;}save();}catch(e){}
dead=true;timers=[];TW=[];PT=[];CARDS=[];try{if(AU.o)AU.o.disconnect();}catch(e){}
cv.removeEventListener('touchstart',onDown,false);cv.removeEventListener('touchmove',onMove,false);cv.removeEventListener('touchend',onUp,false);
cv.removeEventListener('mousedown',onDown,false);window.removeEventListener('mousemove',onMove,false);window.removeEventListener('mouseup',onUp,false);
closeModal();if(wrap.parentNode)wrap.parentNode.removeChild(wrap);}
resize();
if(T)goHome();else{loadCore(function(ok){if(dead)return;if(ok){T=window.OBRA_TAROT;LOADMSG='';resize();goHome();}else{LOADMSG='カードの 部品(tarot_core.js)が よみこめません';say('ごめんね、カードが 見つからないみたい…','ase');}});}
return{tick:tick,resize:resize,destroy:destroy,
// 試し用: window.__G.force('mseq'|'jp'|'sanmi'|'sflush'|'court3'|'major3'|'seq'|'flush'|'pair'|'major2'|'major1'|'none'|'wheel'|'wheel8'|'cat'|'run'|'ball'|'rainbow'|'yokoku'|'yk_cat' など)。くじの 割合は かえない
force:function(k){force=k||'';},speed:function(k){SPD=k||1;},main:mainBtn,tap:function(x,y){onTap(x||W/2,y||H2/2);},
mode:function(m,sp){if(m==='medal')goMedal();else if(m==='fort')goFort(sp||FT.spread,false);else if(m==='daily')openDaily();else goHome();},
spreadMenu:openSpreadMenu,pick:function(p){pickPile(p);},stir:function(){stirMove(W/2,L.ty+L.th*0.45,30,10);},act:act,book:openBook,help:openHelp,menu:openMenu,auto:function(v){auto=!!v;updBtns();},
bet:function(i){st.bet=i;PAYC=null;updBtns();},rev:function(r){st.rev=r;},
state:function(){return{mode:mode,phase:phase,wait:wt?wt.lab:'',cut:CUT?CUT.id:-1,wheel:!!WH,modal:!!modal,o:O?{ids:O.ids,k:O.k,pay:O.pay,wheel:O.wheel,wm:O.wm,jp:O.jp}:null,pl:PL?{col:PL.col,reach:PL.reach,st:PL.st,yk:PL.yk}:null,
won:won,due:due,cards:CARDS.length,pt:PT.length,ms:Math.round(lastMs*100)/100,lowQ:lowQ,dpr:DPR,seen:countSeen(),fi:FT.i,spread:FT.spread,items:FT.items?FT.items.map(function(x){return x.card.id+(x.rev?'r':'');}).join(','):'',core:!!T,msg:msg};}};
}
tarot.title='星詠みのアルカナ(タロット)';
tarot.M={sim:sim,decide:decide,classify:classify,planM:planM,PAY:PAY,WHEEL:WHEEL};
GAMES.tarot=tarot;
})();
