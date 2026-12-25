/* オブラ・エテルナ メダルの大広間 ── 占いと記念写真の「月読みの館」(2026-12-06)
   ノブさん「カジノの台を あと3つ。ゲーム以外でもいい。ゲームセンターも交えた感じ」
   勝ち負けのない遊び。元にしたしくみ: ゲームセンターの占いの機械(からくり人形が運勢カードを出す)・
   プリクラ(撮って飾って残す)・夜の無料の噴水ショー。名前・絵はまねず、すべてコードで描く。
   3つの部屋: 1) からくり占い師 ミカヅキさん(1日1回むりょう・2回目からは 3枚)
             2) 記念写真の機械(カメラは使わない。島の人形を着せかえて 名所の前で撮る。画像で保存できる)
             3) 光の噴水ショー(むりょう・約1分・three で 水と光と花火)
   メダルが増える しくみは 作らない(ctx.pay は 使わない)。図鑑は 1日1枚。全部そろえても 何も もらえない(思い出の アルバム)。
   決まり: docs/medal_dai.md・docs/medal_kimari.md */
(function(){
'use strict';
var GAMES=window.OBRA_casino_games=window.OBRA_casino_games||{};
var TAU=Math.PI*2,PI=Math.PI;
var COST=3;
// ================= 占いの くじ(見た目とは 別。メダルは 返さない) =================
var RANKS=['末吉','小吉','吉','中吉','大吉','満月の大吉'];
var RANKW=[12,18,26,24,18,2];
var RANKC=[0,1,1,2,3,4];// 期待の色 0青 1緑 2赤 3金 4虹(虹は 満月の大吉だけ)
var RANKK={'末吉':'すえきち(すえっこの 吉)','小吉':'こきち(子ねこの 吉)','吉':'きち きち(2ばいの 吉)','中吉':'ちゅうきち(ねずみの 吉)','大吉':'大きち(大きい 吉)','満月の大吉':'まんまるの 大きち'};
var LCOL=[['むらさき','#9a5ae0'],['きんいろ','#f2c64a'],['そらいろ','#6ac4ff'],['さくらいろ','#ffb0c8'],['わかくさいろ','#8ad85a'],['みかんいろ','#ff9a3a'],['しろ','#f4f4f8'],['あかね','#e0485a'],['るりいろ','#3a5ae0'],['ぎんいろ','#c8ccd8'],['レモンいろ','#fff060'],['ももいろ','#ff8ab8']];
var ITEMS=['貝がら','ランタン','まるい 石','星の かざり','あたたかい お茶','手紙','ハンカチ','小さな かぎ','島の 地図','ふうせん','どんぐり','青い ペン','鈴','ぼうし','花の たね','ふでばこ'];
var HINTS=[
'夜に 木のタワーを 見上げてごらん。枝の 光が またたくよ',
'地下の 鍾乳洞には 天窓から 光が ふってくる 所が あるよ',
'タワーの 景色エレベーターで 「はやく」を おしてみて',
'まつりの岬の 見晴らしの丘から 大きな木と タワーと 夕日を いっしょに 見てごらん',
'貝殻の 弧の道を さいごまで 歩いてみて',
'サーフィンの浜で 夕日の 光の道を さがしてみて',
'プラサ・マヨールの 赤い 建物の カフェを のぞいてみて',
'世界の市場は 迷路。まよったら 空を 見上げてみて',
'あそびの島で 観覧車に のってみて',
'屋久杉の 木は 少しずつ 育っているよ。また 見に来てね',
'手のひらの山の 上から 島を ながめてみて',
'崖の迷路の 出口は どこかな',
'地下の 映画館の 席に すわってみて',
'ベネチアの 町を のんびり さんぽしてみて',
'リスボンの 町の 坂道を のぼってみて',
'バルセロナの 町の 広い 通りを 歩いてみて',
'光の大通りの 明かりを 見に行こう',
'タワーの らせん階段を 1階ずつ のぼってみて',
'光の輪を くぐってみて。いい 気分に なれるよ',
'木の橋の 上で 波の 音を きいてみて',
'島の 人たちに 話しかけてみて。いいことを 教えてくれるかも',
'夜の 島を 空から 見てみて。夜景が きれいだよ',
'和の町の 小道を さんぽしてみて',
'この館の 光の噴水ショーも 見ていってね'];
var WORDS=[
['ゆっくりで だいじょうぶ。いいことは あとから 来るよ','きょうは 深呼吸の日。空を 見上げてね','小さな 一歩が 明日の 光に なるよ','あったかい 飲みものが 心を ほどいてくれるよ','あせらず いこう。月も 毎日 すこしずつ まるくなるよ','早めに ねると あしたが 光るよ'],
['ちいさな うれしいが 3つ 見つかる日','すきな 歌を 口ずさむと いいことが あるよ','やさしい 一言が 自分に かえってくるよ','くつを そろえると いいこと 1つ','窓を あけて 風を 入れてみて','ありがとうを 1回 多めに 言ってみよう'],
['いつもの 道に 新しい 発見が あるよ','だれかと わらうと 運が 上がるよ','おいしい ものを 食べると 元気 100ばい','すきな 色の ものを 身につけてみて','ちょっと 遠回りすると 発見が あるよ','写真を 1まい とると いい思い出に なるよ'],
['思いきって やってみると うまくいく日','ひさしぶりの 人から 声が かかるかも','手をつないだ ところから 幸せが 広がるよ','気になって いたことに 手を のばす日','だれかの いいところを 見つけて 伝えてみて','歌いたく なったら 歌っちゃおう'],
['きょうは きらきらの 日! なにを しても たのしいよ','あなたの えがおが 島じゅうを 明るくするよ','ねがいごとを 口に 出してみて。月が きいてるよ','思いついたら すぐ 動くと 大当たり','きょうの あなたは 島の 主役だよ','ずっと やりたかった ことを はじめる 日'],
['まんまるの 月が あなたを 見守っているよ。最高の 日!','100年に 1度の 光の 日。ぜんぶ うまくいくよ','月と 星が おいわい しているよ','月の うさぎも おどりだす 日','ねがいが ひとつ かないそうな 予感','島じゅうの 光が あなたを 応援しているよ']];
var OMAKE=['おまけ: くつは 右から はくと いいかも','おまけ: きょうの 鼻歌は 2曲まで','おまけ: 3回 わらうと 福が くるよ','おまけ: 手を ぱちんと たたくと 気分 すっきり','おまけ: のびを すると 運が のびるよ'];
var EVS=['kushami','zombie','nimai','neko','boushi'];
var EVN={kushami:'くしゃみ',zombie:'ゾンビが うつる',nimai:'2まい くっつき',neko:'くろねこ',boushi:'ぼうしが とぶ'};
function wpick(R,w){var t=0,i,x;for(i=0;i<w.length;i++)t+=w[i];x=R()*t;for(i=0;i<w.length;i++){x-=w[i];if(x<0)return i;}return 0;}
// 占いの 結果を 決める(force: 'daikichi' 'mangetsu' 'suekichi' 'kichi' や 笑える演出の 名前)
function decide(R,force){
var r=wpick(R,RANKW),o={r:r,c:Math.floor(R()*LCOL.length),h:Math.floor(R()*HINTS.length),i:Math.floor(R()*ITEMS.length),w:0,ev:[],om:Math.floor(R()*OMAKE.length)},i;
if(force==='daikichi')o.r=4;else if(force==='mangetsu')o.r=5;else if(force==='suekichi')o.r=0;else if(force==='kichi')o.r=2;else if(force==='chukichi')o.r=3;else if(force==='shokichi')o.r=1;
o.w=Math.floor(R()*WORDS[o.r].length);
for(i=0;i<EVS.length;i++)if(R()<0.12)o.ev.push(EVS[i]);
while(o.ev.length>2)o.ev.splice(Math.floor(R()*o.ev.length),1);
if(force&&EVN[force])o.ev=[force];
if(force==='all')o.ev=['zombie','neko','boushi','kushami','nimai'];
if(force==='plain'||force==='daikichi'||force==='mangetsu')o.ev=[];
return o;
}
// メダルが 増えないことの 確かめ(占いは 何回やっても もどりは 0)
function check(n){var R=Math.random,i,o,ev=0,ranks=[0,0,0,0,0,0];for(i=0;i<n;i++){o=decide(R,'');ranks[o.r]++;ev+=o.ev.length;}return{n:n,paidBack:0,ranks:ranks,evPerDraw:Math.round(ev/n*1000)/1000};}
// ================= 写真の えらぶもの =================
var PH={
hat:{n:'ぼうし',o:['なし','三日月ぼうし','王かん','ベレーぼう','うさみみ','むぎわら','まほうつかい']},
fuku:{n:'ふく',o:['星の ドレス','セーラー','はっぴ','月の ローブ','しましま','パーカー','タキシード']},
pose:{n:'ポーズ',o:['ピース','ばんざい','手を ふる','ハート','ジャンプ']},
kao:{n:'かお',o:['にこにこ','びっくり','てれてれ','キリッ','大わらい','ほっこり']},
bg:{n:'はいけい',o:['月の館','木のタワーの夜','鍾乳洞の天窓','プラサ・マヨール','まつりの岬','夕日の浜','あそびの島','世界の市場']},
waku:{n:'わく',o:['なし','金の月','星くず','花かざり','ハート','フィルム']},
st:{n:'スタンプ',o:['星','ハート','月','音ぷ','キラキラ','ねこ','花','王かん']},
moji:{n:'文字',o:['なし','オブラ・エテルナに きたよ!','たのしかった!','また 来るね','ともだちと いっしょ','月読みの館にて','じぶんで かく']}};
var PHK=['bg','hat','fuku','pose','kao','waku','st','moji'];
// ================= 絵の道具 =================
var MIN='"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif',SANS='"Hiragino Sans","Noto Sans JP",system-ui,sans-serif';
function mk(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;}
function LG(g,x0,y0,x1,y1,a){var r=g.createLinearGradient(x0,y0,x1,y1),i;for(i=0;i<a.length;i+=2)r.addColorStop(a[i],a[i+1]);return r;}
function RG(g,x0,y0,r0,x1,y1,r1,a){var r=g.createRadialGradient(x0,y0,r0,x1,y1,r1),i;for(i=0;i<a.length;i+=2)r.addColorStop(a[i],a[i+1]);return r;}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);g.lineTo(x+w,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);g.lineTo(x+r,y+h);g.quadraticCurveTo(x,y+h,x,y+h-r);g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath();}
function starP(g,cx,cy,r1,r2,n,rot){g.beginPath();for(var i=0;i<n*2;i++){var a=(rot||0)-PI/2+i*PI/n,r=i%2?r2:r1;if(i)g.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);else g.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);}g.closePath();}
function heartP(g,cx,cy,s){g.beginPath();g.moveTo(cx,cy+s*0.9);g.bezierCurveTo(cx-s*1.3,cy+s*0.1,cx-s*0.9,cy-s*0.9,cx,cy-s*0.35);g.bezierCurveTo(cx+s*0.9,cy-s*0.9,cx+s*1.3,cy+s*0.1,cx,cy+s*0.9);g.closePath();}
function moonP(g,cx,cy,r){g.beginPath();g.arc(cx,cy,r,PI*0.35,PI*1.65,false);g.arc(cx+r*0.45,cy-r*0.1,r*0.85,PI*1.55,PI*0.45,true);g.closePath();}
function hsl(h,s,l){return 'hsl('+((h%360+360)%360)+','+s+'%,'+l+'%)';}
var EXC=['#4aa8ff','#4ee08a','#ff4a5a','#ffd24a','#ffffff'];
function pc(k){return k>=4?'rainbow':EXC[k];}
function exc(k,t){return k>=4?hsl(t*240,100,62):EXC[k];}
function wrapT(g,s,mw){var w=s.split(' '),L=[],cur='',i,j,c;for(i=0;i<w.length;i++){var tk=w[i];if(g.measureText(cur+tk).width<=mw){cur+=tk;continue;}
if(cur){L.push(cur);cur='';}if(g.measureText(tk).width<=mw){cur=tk;continue;}for(j=0;j<tk.length;j++){c=tk[j];if(g.measureText(cur+c).width>mw&&cur){L.push(cur);cur='';}cur+=c;}}if(cur)L.push(cur);return L;}
function ease(k){return k<0?0:k>1?1:0.5-0.5*Math.cos(PI*k);}
function eout(k){k=k<0?0:k>1?1:k;return 1-Math.pow(1-k,3);}
function today(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function todayJ(){var d=new Date();return d.getFullYear()+'年 '+(d.getMonth()+1)+'月 '+d.getDate()+'日';}
// ---------- 運勢カードの 絵 ----------
function cardArt(x,w,h,o,kus,t){
var k=RANKC[o.r],col=exc(k,0.3),i;
x.save();rr(x,0,0,w,h,w*0.07);x.clip();
x.fillStyle=LG(x,0,0,0,h,[0,'#2a1458',0.55,'#170a36',1,'#0b0620']);x.fillRect(0,0,w,h);
var R=mkR(o.h*7+o.r);for(i=0;i<40;i++){x.fillStyle='rgba(255,240,200,'+(0.15+R()*0.5)+')';x.fillRect(R()*w,R()*h,1.5,1.5);}
if(k>=4){for(i=0;i<7;i++){x.fillStyle=hsl(i*50,90,60);x.globalAlpha=0.22;x.fillRect(0,h*0.03+i*h*0.012,w,h*0.012);}x.globalAlpha=1;}
x.fillStyle=k>=4?LG(x,0,0,w,0,[0,'#ff6a8a',0.25,'#ffd24a',0.5,'#6aff9a',0.75,'#6ac4ff',1,'#c46aff']):col;x.globalAlpha=0.9;x.fillRect(0,0,w,h*0.025);x.fillRect(0,h*0.975,w,h*0.025);x.globalAlpha=1;
x.restore();
x.strokeStyle='#f2cf75';x.lineWidth=w*0.018;rr(x,w*0.025,w*0.025,w*0.95,h-w*0.05,w*0.06);x.stroke();
x.strokeStyle='rgba(242,207,117,.45)';x.lineWidth=w*0.006;rr(x,w*0.055,w*0.055,w*0.89,h-w*0.11,w*0.045);x.stroke();
x.textAlign='center';x.textBaseline='middle';
x.fillStyle='#d8c08a';x.font='700 '+Math.round(w*0.052)+'px '+SANS;x.fillText('ミカヅキさんの 運勢カード',w/2,w*0.11);
x.fillStyle='#f2cf75';moonP(x,w/2-w*0.03,w*0.21,w*0.055);x.fill();
var rs=kus?RANKK[RANKS[o.r]]:RANKS[o.r],fs=Math.round(w*(rs.length>5?(kus?0.085:0.13):0.2));
x.font='900 '+fs+'px '+MIN;
if(g_measure(x,rs)>w*0.86){fs=Math.round(fs*w*0.86/g_measure(x,rs));x.font='900 '+fs+'px '+MIN;}
x.shadowColor=k>=3?'rgba(255,220,120,.9)':col;x.shadowBlur=w*0.05;
x.fillStyle=k>=4?LG(x,w*0.1,0,w*0.9,0,[0,'#ff8aa8',0.3,'#ffe06a',0.6,'#8affb0',1,'#8ac8ff']):k===3?LG(x,0,w*0.3,0,w*0.46,[0,'#fff6c8',1,'#e8a830']):col;
x.fillText(rs,w/2,w*0.39);x.shadowBlur=0;
if(kus){x.fillStyle='#ffb0c8';x.font='700 '+Math.round(w*0.045)+'px '+SANS;x.fillText('くしゃみで ずれちゃった。いい意味だよ',w/2,w*0.5);}
var y=w*0.6;x.textAlign='left';x.font='700 '+Math.round(w*0.055)+'px '+SANS;
x.fillStyle='#bfa6ff';x.fillText('ラッキーカラー',w*0.1,y);var lw=g_measure(x,LCOL[o.c][0]);x.fillStyle=LCOL[o.c][1];x.beginPath();x.arc(w*0.86-lw,y,w*0.032,0,TAU);x.fill();x.strokeStyle='#fff';x.lineWidth=1.5;x.stroke();
x.fillStyle='#fff3d0';x.textAlign='right';x.fillText(LCOL[o.c][0],w*0.9,y);
y+=w*0.1;x.fillStyle='#bfa6ff';x.textAlign='left';x.fillText('ラッキーアイテム',w*0.1,y);x.fillStyle='#fff3d0';x.textAlign='right';x.fillText(ITEMS[o.i],w*0.9,y);
y+=w*0.1;x.textAlign='center';x.fillStyle='rgba(242,207,117,.3)';x.fillRect(w*0.1,y-1,w*0.8,1.5);
y+=w*0.07;x.fillStyle='#f2cf75';x.font='800 '+Math.round(w*0.055)+'px '+SANS;x.fillText('★ 島の ひみつ ★',w/2,y);
x.font='600 '+Math.round(w*0.057)+'px '+SANS;x.fillStyle='#fff';var L=wrapT(x,HINTS[o.h],w*0.8);for(i=0;i<L.length;i++)x.fillText(L[i],w/2,y+w*0.09+i*w*0.083);
y+=w*0.09+L.length*w*0.083;x.fillStyle='rgba(242,207,117,.3)';x.fillRect(w*0.1,y-1,w*0.8,1.5);
x.font='600 '+Math.round(w*0.054)+'px '+SANS;x.fillStyle='#ffe6f0';L=wrapT(x,WORDS[o.r][o.w],w*0.8);for(i=0;i<L.length;i++)x.fillText(L[i],w/2,y+w*0.075+i*w*0.08);
x.fillStyle='#a898c8';x.font='600 '+Math.round(w*0.045)+'px '+SANS;x.fillText(todayJ(),w/2,h-w*0.1);
}
function g_measure(x,s){return x.measureText(s).width;}
function mkR(s){s=(s*2654435761)>>>0||1;return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function cardBack(x,w,h){x.save();rr(x,0,0,w,h,w*0.07);x.clip();x.fillStyle=LG(x,0,0,w,h,[0,'#3a1a70',1,'#140830']);x.fillRect(0,0,w,h);
x.strokeStyle='rgba(242,207,117,.3)';x.lineWidth=1;for(var i=-10;i<20;i++){x.beginPath();x.moveTo(i*w*0.12,0);x.lineTo(i*w*0.12+h,h);x.stroke();x.beginPath();x.moveTo(i*w*0.12,h);x.lineTo(i*w*0.12+h,0);x.stroke();}
x.restore();x.strokeStyle='#f2cf75';x.lineWidth=w*0.02;rr(x,w*0.03,w*0.03,w*0.94,h-w*0.06,w*0.06);x.stroke();
x.fillStyle='#f2cf75';moonP(x,w*0.47,h*0.5,w*0.2);x.fill();x.fillStyle='#fff3c0';starP(x,w*0.62,h*0.4,w*0.05,w*0.02,5);x.fill();}
// ---------- 写真: 背景 ----------
function bgArt(x,w,h,k){
var i,R=mkR(k+3);
function stars(n,y1){for(i=0;i<n;i++){x.fillStyle='rgba(255,250,230,'+(0.3+R()*0.7)+')';var s=R()*2.2+0.6;x.fillRect(R()*w,R()*h*y1,s,s);}}
if(k===0){x.fillStyle=LG(x,0,0,0,h,[0,'#1a0a3a',0.6,'#3a1a6a',1,'#5a2a7a']);x.fillRect(0,0,w,h);stars(120,0.8);
x.fillStyle=RG(x,w*0.7,h*0.2,0,w*0.7,h*0.2,w*0.35,[0,'rgba(255,240,180,.5)',1,'rgba(255,240,180,0)']);x.fillRect(0,0,w,h);x.fillStyle='#fff3c0';x.beginPath();x.arc(w*0.7,h*0.2,w*0.11,0,TAU);x.fill();
x.fillStyle='#2a1050';for(i=0;i<5;i++){var ax=i*w/4;x.beginPath();x.moveTo(ax-w*0.13,h);x.lineTo(ax-w*0.13,h*0.55);x.arc(ax,h*0.55,w*0.13,PI,0);x.lineTo(ax+w*0.13,h);x.fill();}
x.fillStyle='#4a2080';x.fillRect(0,h*0.82,w,h*0.18);x.fillStyle='rgba(242,207,117,.4)';for(i=0;i<12;i++)x.fillRect(i*w/12,h*0.82,1.5,h*0.18);}
else if(k===1){x.fillStyle=LG(x,0,0,0,h,[0,'#050a24',0.7,'#1a2050',1,'#2a2050']);x.fillRect(0,0,w,h);stars(160,0.9);
x.fillStyle='#120a18';x.beginPath();x.moveTo(w*0.42,h);x.bezierCurveTo(w*0.38,h*0.6,w*0.56,h*0.45,w*0.47,h*0.05);x.lineTo(w*0.53,h*0.05);x.bezierCurveTo(w*0.64,h*0.45,w*0.5,h*0.6,w*0.6,h);x.fill();
x.strokeStyle='#120a18';x.lineWidth=w*0.02;for(i=0;i<8;i++){var yy=h*(0.15+i*0.09),dir=i%2?1:-1;x.beginPath();x.moveTo(w*0.5,yy);x.quadraticCurveTo(w*(0.5+dir*0.15),yy-h*0.04,w*(0.5+dir*0.28),yy-h*0.01);x.stroke();
x.fillStyle='rgba(255,220,130,.9)';for(var j=0;j<6;j++){x.beginPath();x.arc(w*(0.5+dir*(0.05+j*0.045)),yy-h*0.02+R()*h*0.02,2+R()*2,0,TAU);x.fill();}}
x.fillStyle=RG(x,w/2,h*0.3,0,w/2,h*0.3,w*0.6,[0,'rgba(255,200,120,.15)',1,'rgba(0,0,0,0)']);x.fillRect(0,0,w,h);
x.fillStyle='#0a0612';x.fillRect(0,h*0.85,w,h*0.15);}
else if(k===2){x.fillStyle=LG(x,0,0,0,h,[0,'#1a2a30',1,'#08100f']);x.fillRect(0,0,w,h);
x.fillStyle='#0a1414';for(i=0;i<9;i++){var sx=R()*w,sw=w*(0.04+R()*0.05),sl=h*(0.1+R()*0.25);x.beginPath();x.moveTo(sx-sw,0);x.lineTo(sx+sw,0);x.lineTo(sx,sl);x.fill();}
x.globalCompositeOperation='lighter';x.fillStyle=LG(x,w*0.45,0,w*0.6,h,[0,'rgba(200,240,255,.6)',1,'rgba(120,200,255,0)']);x.beginPath();x.moveTo(w*0.4,0);x.lineTo(w*0.58,0);x.lineTo(w*0.85,h);x.lineTo(w*0.2,h);x.fill();
for(i=0;i<40;i++){x.fillStyle='rgba(220,250,255,'+R()*0.6+')';x.fillRect(w*(0.3+R()*0.45),R()*h,2,2);}x.globalCompositeOperation='source-over';
x.fillStyle='#0f2020';x.beginPath();x.ellipse(w/2,h*0.95,w*0.7,h*0.12,0,0,TAU);x.fill();x.fillStyle='rgba(140,220,255,.25)';x.beginPath();x.ellipse(w*0.52,h*0.92,w*0.25,h*0.03,0,0,TAU);x.fill();}
else if(k===3){x.fillStyle=LG(x,0,0,0,h,[0,'#5ab0f0',1,'#bfe4ff']);x.fillRect(0,0,w,h);
x.fillStyle='#b8402a';x.fillRect(0,h*0.2,w,h*0.62);x.fillStyle='#8a2a1a';x.fillRect(0,h*0.2,w,h*0.025);
for(i=0;i<5;i++){var ax2=w*(0.1+i*0.2);x.fillStyle='#f4e0b0';rr(x,ax2-w*0.045,h*0.3,w*0.09,h*0.12,4);x.fill();x.fillStyle='#2a3a5a';x.fillRect(ax2-w*0.035,h*0.31,w*0.07,h*0.1);x.fillStyle='#1a1a1a';x.fillRect(ax2-w*0.05,h*0.42,w*0.1,h*0.008);
x.fillStyle='#f4e0b0';x.beginPath();x.moveTo(ax2-w*0.08,h*0.82);x.lineTo(ax2-w*0.08,h*0.62);x.arc(ax2,h*0.62,w*0.08,PI,0);x.lineTo(ax2+w*0.08,h*0.82);x.fill();x.fillStyle='#3a2010';x.beginPath();x.moveTo(ax2-w*0.06,h*0.82);x.lineTo(ax2-w*0.06,h*0.63);x.arc(ax2,h*0.63,w*0.06,PI,0);x.lineTo(ax2+w*0.06,h*0.82);x.fill();}
x.fillStyle='#d8c8a0';x.fillRect(0,h*0.82,w,h*0.18);x.strokeStyle='rgba(120,90,50,.4)';for(i=0;i<10;i++){x.beginPath();x.moveTo(0,h*0.82+i*h*0.02);x.lineTo(w,h*0.82+i*h*0.02);x.stroke();}}
else if(k===4){x.fillStyle=LG(x,0,0,0,h,[0,'#2a2a6a',0.5,'#e07a6a',0.75,'#ffc080',1,'#ffd8a0']);x.fillRect(0,0,w,h);stars(40,0.3);
x.fillStyle='#2a3a6a';x.fillRect(0,h*0.72,w,h*0.28);x.fillStyle='#0f2a18';x.beginPath();x.moveTo(w*0.5,h*0.08);x.lineTo(w*0.82,h*0.78);x.lineTo(w*0.18,h*0.78);x.fill();
for(i=0;i<60;i++){var ty=h*(0.12+R()*0.62),tw2=(ty-h*0.08)/(h*0.7)*w*0.3;x.fillStyle=['#ffe080','#ff8080','#80c0ff','#fff'][i%4];x.beginPath();x.arc(w*0.5+(R()*2-1)*tw2,ty,2.5,0,TAU);x.fill();}
x.fillStyle='#ffe060';starP(x,w*0.5,h*0.08,w*0.05,w*0.02,5);x.fill();x.fillStyle='#e8d8b0';x.fillRect(0,h*0.86,w,h*0.14);}
else if(k===5){x.fillStyle=LG(x,0,0,0,h,[0,'#6a4aa0',0.45,'#ff8a5a',0.62,'#ffd080']);x.fillRect(0,0,w,h);
x.fillStyle=RG(x,w/2,h*0.58,0,w/2,h*0.58,w*0.4,[0,'rgba(255,240,180,1)',0.2,'rgba(255,200,120,.6)',1,'rgba(255,160,90,0)']);x.fillRect(0,0,w,h);x.fillStyle='#fff0c0';x.beginPath();x.arc(w/2,h*0.6,w*0.09,PI,0);x.fill();
x.fillStyle=LG(x,0,h*0.6,0,h,[0,'#e06a5a',1,'#2a2a5a']);x.fillRect(0,h*0.6,w,h*0.4);x.fillStyle='rgba(255,230,160,.7)';for(i=0;i<26;i++){var yy2=h*(0.61+i*0.012),ww=w*(0.02+i*0.006);x.fillRect(w/2-ww/2+(R()-0.5)*ww,yy2,ww*0.6,2);}
x.fillStyle='#f0d8a8';x.beginPath();x.moveTo(0,h*0.86);x.quadraticCurveTo(w/2,h*0.8,w,h*0.88);x.lineTo(w,h);x.lineTo(0,h);x.fill();}
else if(k===6){x.fillStyle=LG(x,0,0,0,h,[0,'#7ac8ff',1,'#e0f4ff']);x.fillRect(0,0,w,h);x.fillStyle='rgba(255,255,255,.8)';for(i=0;i<4;i++){x.beginPath();x.ellipse(R()*w,h*(0.08+R()*0.2),w*0.12,h*0.025,0,0,TAU);x.fill();}
var fx=w*0.5,fy=h*0.4,fr=w*0.34;x.strokeStyle='#e04a7a';x.lineWidth=w*0.015;x.beginPath();x.arc(fx,fy,fr,0,TAU);x.stroke();x.lineWidth=w*0.006;
for(i=0;i<12;i++){var a=i*TAU/12;x.strokeStyle='#f0a0c0';x.beginPath();x.moveTo(fx,fy);x.lineTo(fx+Math.cos(a)*fr,fy+Math.sin(a)*fr);x.stroke();x.fillStyle=['#ffd24a','#4ae0c0','#ff6a8a','#6a9aff'][i%4];rr(x,fx+Math.cos(a)*fr-w*0.025,fy+Math.sin(a)*fr,w*0.05,h*0.035,4);x.fill();}
x.strokeStyle='#c03a6a';x.lineWidth=w*0.02;x.beginPath();x.moveTo(fx,fy);x.lineTo(fx-w*0.2,h*0.8);x.moveTo(fx,fy);x.lineTo(fx+w*0.2,h*0.8);x.stroke();
x.fillStyle='#3a8ae0';x.fillRect(0,h*0.74,w,h*0.08);x.fillStyle='#f0e0b0';x.fillRect(0,h*0.8,w,h*0.2);}
else{x.fillStyle=LG(x,0,0,0,h,[0,'#1a1040',1,'#3a2050']);x.fillRect(0,0,w,h);
var CS=['#e04a4a','#2a8ae0','#f0b030','#3ab070','#a050d0'];for(i=0;i<5;i++){var bx=i*w/4-w*0.05,by=h*(0.3+(i%2)*0.08);x.fillStyle='#5a3a20';x.fillRect(bx,by,w*0.3,h*0.5);
for(var j2=0;j2<6;j2++){x.fillStyle=j2%2?'#fff':CS[i];x.beginPath();x.moveTo(bx+j2*w*0.05,by);x.lineTo(bx+(j2+1)*w*0.05,by);x.lineTo(bx+(j2+1)*w*0.05,by+h*0.05);x.arc(bx+(j2+0.5)*w*0.05,by+h*0.05,w*0.025,0,PI);x.fill();}
for(j2=0;j2<8;j2++){x.fillStyle=CS[(i+j2)%5];x.beginPath();x.arc(bx+w*0.04+(j2%4)*w*0.07,by+h*0.2+Math.floor(j2/4)*h*0.08,w*0.025,0,TAU);x.fill();}}
x.strokeStyle='rgba(60,40,20,.8)';x.lineWidth=2;x.beginPath();x.moveTo(0,h*0.12);x.quadraticCurveTo(w/2,h*0.2,w,h*0.12);x.stroke();for(i=0;i<9;i++){var lx=w*(0.05+i*0.11),ly=h*0.12+Math.sin(lx/w*PI)*h*0.07;x.fillStyle=RG(x,lx,ly+10,0,lx,ly+10,22,[0,'rgba(255,200,100,.7)',1,'rgba(255,200,100,0)']);x.fillRect(lx-22,ly-12,44,44);x.fillStyle=['#ff6a4a','#ffd24a','#ff8ab0'][i%3];x.beginPath();x.ellipse(lx,ly+10,9,12,0,0,TAU);x.fill();}
x.fillStyle='#2a1a10';x.fillRect(0,h*0.85,w,h*0.15);}
}
// ---------- 写真: 島の人形 ----------
var FUKUC=[['#7a3ad0','#f2cf75'],['#1a2a6a','#ffffff'],['#2a3a8a','#ffffff'],['#2a1a5a','#f2cf75'],['#e04a5a','#ffffff'],['#ffc83a','#ffffff'],['#1a1a22','#ffffff']];
function shd(h,k){var n=parseInt(h.slice(1),16),r=n>>16&255,g2=n>>8&255,b=n&255;function f(v){v=k>0?v+(255-v)*k:v*(1+k);return Math.max(0,Math.min(255,Math.round(v)));}return 'rgb('+f(r)+','+f(g2)+','+f(b)+')';}
// 島の人形(ちびキャラ)。ふちどり・かげ・手の形まで 描く
function avatar(x,cx,fy,s,o,bob){
var p=o.pose|0,f=o.fuku|0,jump=p===4?s*0.55:0,y0=fy-jump-(bob||0),hy=y0-s*3.0,by=y0-s*1.95,fc=FUKUC[f],i,OL='rgba(40,16,48,.75)',ow=s*0.055,SK='#fde2cc',SK2='#f2c4a6',HC='#6a3a20',main=fc[0];
var dress=f===0||f===3,hem=dress?by+s*(f===3?1.55:1.3):by+s*0.95;
function ol(){x.strokeStyle=OL;x.lineWidth=ow;x.lineJoin='round';x.stroke();}
// かげ
x.fillStyle='rgba(0,0,0,.25)';x.beginPath();x.ellipse(cx,fy,s*0.95*(jump?0.65:1),s*0.18,0,0,TAU);x.fill();
// あし(くつした と くつ)
var lx=[[-0.26,-0.3],[0.26,0.3]],legTop=dress?hem-s*0.1:by+s*1.0;
for(i=0;i<2;i++){var sx=cx+lx[i][0]*s,ex=jump?cx+lx[i][1]*s*1.9:cx+lx[i][1]*s,ey=y0-s*0.12,kx=jump?(sx+ex)/2+lx[i][0]*s*0.9:(sx+ex)/2;
x.strokeStyle=OL;x.lineCap='round';x.lineWidth=s*0.27;x.beginPath();x.moveTo(sx,legTop);x.quadraticCurveTo(kx,(legTop+ey)/2,ex,ey);x.stroke();
x.strokeStyle=SK;x.lineWidth=s*0.19;x.stroke();x.strokeStyle='#fff';x.lineWidth=s*0.2;x.beginPath();x.moveTo(ex+(kx-ex)*0.35,ey-(ey-legTop)*0.2);x.lineTo(ex,ey);x.stroke();
x.fillStyle=f===6?'#1a1a22':'#6a2a1a';x.beginPath();x.ellipse(ex+lx[i][0]*s*0.12,y0-s*0.06,s*0.24,s*0.13,0,0,TAU);x.fill();ol();x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.ellipse(ex+lx[i][0]*s*0.12-s*0.06,y0-s*0.1,s*0.08,s*0.035,0,0,TAU);x.fill();}
// したの ふく(ズボン・スカート)
if(!dress){var bc=f===1?'#1a2a6a':f===4?'#3a5aa0':f===5?'#3a3a5a':f===6?'#1a1a22':'#2a3a8a';
if(f===1){x.fillStyle=bc;x.beginPath();x.moveTo(cx-s*0.56,by+s*0.85);x.lineTo(cx+s*0.56,by+s*0.85);x.lineTo(cx+s*0.82,by+s*1.3);x.lineTo(cx-s*0.82,by+s*1.3);x.closePath();x.fill();ol();x.strokeStyle='rgba(255,255,255,.25)';x.lineWidth=s*0.03;for(i=-2;i<=2;i++){x.beginPath();x.moveTo(cx+i*s*0.2,by+s*0.9);x.lineTo(cx+i*s*0.3,by+s*1.28);x.stroke();}}
else{x.fillStyle=bc;x.beginPath();x.moveTo(cx-s*0.56,by+s*0.8);x.lineTo(cx+s*0.56,by+s*0.8);x.lineTo(cx+s*0.6,by+s*(f===4?1.2:1.42));x.lineTo(cx+s*0.06,by+s*(f===4?1.2:1.42));x.lineTo(cx,by+s*1.05);x.lineTo(cx-s*0.06,by+s*(f===4?1.2:1.42));x.lineTo(cx-s*0.6,by+s*(f===4?1.2:1.42));x.closePath();x.fill();ol();}}
// うで
var A=[[[1.05,-0.15],[-0.85,1.05]],[[1.25,-1.75],[-1.25,-1.75]],[[1.35,-0.95],[-0.85,1.05]],[[0.22,-1.62],[-0.22,-1.62]],[[1.3,-1.25],[-1.3,-1.25]]][p];
function arm(side,hx,hyy){var sx=cx+side*s*0.52,sy=by+s*0.2,ex=cx+hx*s,ey=hyy,mx2=(sx+ex)/2+side*s*(p===3?0.95:0.25),my2=(sy+ey)/2+(ey<sy?s*0.15:0);
x.lineCap='round';x.strokeStyle=OL;x.lineWidth=s*0.34;x.beginPath();x.moveTo(sx,sy);x.quadraticCurveTo(mx2,my2,ex,ey);x.stroke();
x.strokeStyle=SK;x.lineWidth=s*0.24;x.stroke();
x.strokeStyle=main;x.lineWidth=s*0.29;x.beginPath();x.moveTo(sx,sy);var t=0.55,qx=(1-t)*(1-t)*sx+2*(1-t)*t*mx2+t*t*ex,qy=(1-t)*(1-t)*sy+2*(1-t)*t*my2+t*t*ey;x.quadraticCurveTo(sx+(mx2-sx)*t,sy+(my2-sy)*t,qx,qy);x.stroke();
x.fillStyle=SK;x.beginPath();x.arc(ex,ey,s*0.17,0,TAU);x.fill();ol();x.beginPath();x.ellipse(ex-side*s*0.13,ey-s*0.05,s*0.07,s*0.1,side*0.6,0,TAU);x.fillStyle=SK;x.fill();ol();
if(p===0&&side===1){x.strokeStyle=OL;x.lineWidth=s*0.13;x.beginPath();x.moveTo(ex,ey-s*0.08);x.lineTo(ex-s*0.06,ey-s*0.45);x.moveTo(ex+s*0.04,ey-s*0.08);x.lineTo(ex+s*0.2,ey-s*0.4);x.stroke();x.strokeStyle=SK;x.lineWidth=s*0.08;x.stroke();}
if(p===2&&side===1){x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=s*0.05;for(var k=1;k<3;k++){x.beginPath();x.arc(ex,ey,s*0.28*k,-PI*0.95,-PI*0.55);x.stroke();x.beginPath();x.arc(ex,ey,s*0.28*k,-PI*0.45,-PI*0.05);x.stroke();}}}
var up=p===1||p===3||p===4;
if(!up){arm(1,A[0][0],hy+A[0][1]*s);arm(-1,A[1][0],by+A[1][1]*s);}
// からだ(上の ふく)
x.fillStyle=LG(x,cx-s*0.9,0,cx+s*0.9,0,[0,shd(main,-0.25),0.4,shd(main,0.15),1,shd(main,-0.3)]);x.beginPath();
if(dress){x.moveTo(cx-s*0.48,by);x.lineTo(cx+s*0.48,by);x.quadraticCurveTo(cx+s*0.62,by+s*0.7,cx+s*0.95,hem);x.quadraticCurveTo(cx,hem+s*0.12,cx-s*0.95,hem);x.quadraticCurveTo(cx-s*0.62,by+s*0.7,cx-s*0.48,by);}
else rr(x,cx-s*0.6,by,s*1.2,s*0.98,s*0.28);x.closePath();x.fill();ol();
if(f===0){x.fillStyle=fc[1];for(i=0;i<7;i++){starP(x,cx+((i%4)-1.5)*s*0.38+(i>3?s*0.19:0),by+s*(0.5+Math.floor(i/4)*0.42),s*0.09,s*0.035,5);x.fill();}x.strokeStyle=fc[1];x.lineWidth=s*0.06;x.beginPath();x.moveTo(cx-s*0.9,hem-s*0.04);x.quadraticCurveTo(cx,hem+s*0.08,cx+s*0.9,hem-s*0.04);x.stroke();x.fillStyle='#ff8ab8';x.beginPath();x.ellipse(cx,by+s*0.22,s*0.14,s*0.09,0,0,TAU);x.fill();}
if(f===1){x.fillStyle='#fff';x.beginPath();x.moveTo(cx-s*0.6,by+s*0.05);x.lineTo(cx+s*0.6,by+s*0.05);x.lineTo(cx,by+s*0.62);x.fill();x.strokeStyle='#1a2a6a';x.lineWidth=s*0.05;x.beginPath();x.moveTo(cx-s*0.5,by+s*0.1);x.lineTo(cx,by+s*0.52);x.lineTo(cx+s*0.5,by+s*0.1);x.stroke();x.fillStyle='#e04a5a';x.beginPath();x.moveTo(cx-s*0.2,by+s*0.45);x.lineTo(cx+s*0.2,by+s*0.45);x.lineTo(cx,by+s*0.78);x.fill();}
if(f===2){x.fillStyle='#fff';x.beginPath();x.moveTo(cx-s*0.32,by);x.lineTo(cx-s*0.12,by);x.lineTo(cx-s*0.02,by+s*0.98);x.lineTo(cx-s*0.2,by+s*0.98);x.fill();x.beginPath();x.moveTo(cx+s*0.32,by);x.lineTo(cx+s*0.12,by);x.lineTo(cx+s*0.02,by+s*0.98);x.lineTo(cx+s*0.2,by+s*0.98);x.fill();x.fillStyle='#e04a5a';x.fillRect(cx-s*0.6,by+s*0.62,s*1.2,s*0.14);x.fillStyle='rgba(255,255,255,.85)';for(i=0;i<4;i++){x.beginPath();x.arc(cx+(i%2?0.4:-0.4)*s,by+s*(0.28+Math.floor(i/2)*0.48),s*0.07,0,TAU);x.fill();}}
if(f===3){x.fillStyle=fc[1];moonP(x,cx-s*0.06,by+s*0.72,s*0.28);x.fill();x.fillStyle='rgba(255,240,180,.8)';for(i=0;i<5;i++){starP(x,cx+(i-2)*s*0.32,hem-s*0.15,s*0.06,s*0.025,4);x.fill();}x.strokeStyle=fc[1];x.lineWidth=s*0.05;x.beginPath();x.moveTo(cx-s*0.45,by+s*0.05);x.quadraticCurveTo(cx,by+s*0.4,cx+s*0.45,by+s*0.05);x.stroke();}
if(f===4){x.save();rr(x,cx-s*0.6,by,s*1.2,s*0.98,s*0.28);x.clip();x.fillStyle='#fff';for(i=0;i<4;i++)x.fillRect(cx-s*0.6,by+s*(0.12+i*0.24),s*1.2,s*0.11);x.restore();}
if(f===5){x.fillStyle=shd(main,-0.15);rr(x,cx-s*0.34,by+s*0.55,s*0.68,s*0.3,s*0.1);x.fill();ol();x.fillStyle=shd(main,-0.2);x.beginPath();x.ellipse(cx,by+s*0.06,s*0.55,s*0.16,0,0,TAU);x.fill();x.strokeStyle='#fff';x.lineWidth=s*0.04;x.beginPath();x.moveTo(cx-s*0.14,by+s*0.08);x.lineTo(cx-s*0.16,by+s*0.42);x.moveTo(cx+s*0.14,by+s*0.08);x.lineTo(cx+s*0.16,by+s*0.42);x.stroke();}
if(f===6){x.fillStyle='#fff';x.beginPath();x.moveTo(cx-s*0.24,by);x.lineTo(cx+s*0.24,by);x.lineTo(cx,by+s*0.98);x.fill();x.fillStyle='#2a2a34';for(i=0;i<3;i++){x.beginPath();x.arc(cx,by+s*(0.4+i*0.18),s*0.035,0,TAU);x.fill();}x.fillStyle='#e04a5a';x.beginPath();x.moveTo(cx,by+s*0.14);x.lineTo(cx-s*0.24,by+s*0.02);x.lineTo(cx-s*0.24,by+s*0.27);x.closePath();x.moveTo(cx,by+s*0.14);x.lineTo(cx+s*0.24,by+s*0.02);x.lineTo(cx+s*0.24,by+s*0.27);x.closePath();x.fill();x.fillStyle='#ff8ab8';starP(x,cx-s*0.38,by+s*0.3,s*0.08,s*0.03,5);x.fill();}
// くび
x.fillStyle=SK2;x.fillRect(cx-s*0.16,by-s*0.18,s*0.32,s*0.22);
// かみ(うしろ)・かお
x.fillStyle=HC;x.beginPath();x.arc(cx,hy+s*0.1,s*1.1,0,TAU);x.fill();x.beginPath();x.moveTo(cx-s*1.08,hy);x.quadraticCurveTo(cx-s*1.15,hy+s*0.8,cx-s*0.9,hy+s*0.95);x.lineTo(cx+s*0.9,hy+s*0.95);x.quadraticCurveTo(cx+s*1.15,hy+s*0.8,cx+s*1.08,hy);x.fill();
x.beginPath();x.arc(cx,hy+s*0.1,s*1.1,PI*0.95,PI*2.05);ol();
x.fillStyle=RG(x,cx-s*0.3,hy-s*0.15,s*0.1,cx,hy+s*0.12,s*1.0,[0,'#fff1e4',0.6,SK,1,SK2]);x.beginPath();x.arc(cx,hy+s*0.12,s*0.95,0,TAU);x.fill();ol();
x.fillStyle=HC;x.beginPath();x.moveTo(cx-s*1.02,hy+s*0.1);x.quadraticCurveTo(cx-s*0.62,hy-s*1.08,cx+s*0.2,hy-s*0.98);x.quadraticCurveTo(cx+s*1.12,hy-s*0.82,cx+s*1.02,hy+s*0.15);x.quadraticCurveTo(cx+s*0.82,hy-s*0.3,cx+s*0.5,hy-s*0.32);x.quadraticCurveTo(cx+s*0.42,hy-s*0.15,cx+s*0.28,hy-s*0.38);x.quadraticCurveTo(cx-s*0.1,hy-s*0.3,cx-s*0.2,hy-s*0.45);x.quadraticCurveTo(cx-s*0.55,hy-s*0.3,cx-s*0.62,hy-s*0.1);x.quadraticCurveTo(cx-s*0.8,hy-s*0.15,cx-s*1.02,hy+s*0.1);x.closePath();x.fill();ol();
x.strokeStyle='rgba(255,230,200,.45)';x.lineWidth=s*0.07;x.lineCap='round';x.beginPath();x.arc(cx-s*0.1,hy-s*0.25,s*0.62,PI*1.18,PI*1.42);x.stroke();x.beginPath();x.arc(cx-s*0.1,hy-s*0.25,s*0.62,PI*1.5,PI*1.58);x.stroke();
face(x,cx,hy+s*0.2,s,o.kao|0);
hat(x,cx,hy,s,o.hat|0);
if(up){arm(1,A[0][0],hy+A[0][1]*s);arm(-1,A[1][0],hy+A[1][1]*s);if(p===3){heartP(x,cx,hy-s*2.05,s*0.32);x.fillStyle='#ff5a8a';x.fill();x.strokeStyle='#fff';x.lineWidth=s*0.05;x.stroke();}}
}
function face(x,cx,cy,s,k){
var ex=s*0.36,ey=cy-s*0.02;x.fillStyle='#2a1a1a';x.strokeStyle='#2a1a1a';x.lineCap='round';x.lineWidth=s*0.08;
x.fillStyle='rgba(255,120,140,'+(k===2?0.6:0.35)+')';x.beginPath();x.ellipse(cx-s*0.55,cy+s*0.22,s*0.17*(k===2?1.3:1),s*0.1,0,0,TAU);x.ellipse(cx+s*0.55,cy+s*0.22,s*0.17*(k===2?1.3:1),s*0.1,0,0,TAU);x.fill();x.fillStyle='#2a1a1a';
if(k===0||k===4){x.beginPath();x.arc(cx-ex,ey+s*0.05,s*0.13,PI*1.1,PI*1.9);x.stroke();x.beginPath();x.arc(cx+ex,ey+s*0.05,s*0.13,PI*1.1,PI*1.9);x.stroke();}
else if(k===1){x.fillStyle='#fff';x.beginPath();x.arc(cx-ex,ey,s*0.16,0,TAU);x.arc(cx+ex,ey,s*0.16,0,TAU);x.fill();x.strokeStyle='#2a1a1a';x.lineWidth=s*0.03;x.stroke();x.fillStyle='#2a1a1a';x.beginPath();x.arc(cx-ex,ey,s*0.09,0,TAU);x.arc(cx+ex,ey,s*0.09,0,TAU);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(cx-ex+s*0.03,ey-s*0.03,s*0.025,0,TAU);x.arc(cx+ex+s*0.03,ey-s*0.03,s*0.025,0,TAU);x.fill();x.lineWidth=s*0.08;}
else if(k===3){x.beginPath();x.ellipse(cx-ex,ey,s*0.075,s*0.115,0,0,TAU);x.ellipse(cx+ex,ey,s*0.075,s*0.115,0,0,TAU);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(cx-ex+s*0.025,ey-s*0.04,s*0.025,0,TAU);x.arc(cx+ex+s*0.025,ey-s*0.04,s*0.025,0,TAU);x.fill();x.fillStyle='#2a1a1a';x.beginPath();x.moveTo(cx-ex-s*0.15,ey-s*0.25);x.lineTo(cx-ex+s*0.12,ey-s*0.17);x.moveTo(cx+ex+s*0.15,ey-s*0.25);x.lineTo(cx+ex-s*0.12,ey-s*0.17);x.stroke();}
else{x.beginPath();x.ellipse(cx-ex,ey,s*0.07,s*0.1,0,0,TAU);x.ellipse(cx+ex,ey,s*0.07,s*0.1,0,0,TAU);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(cx-ex+s*0.025,ey-s*0.03,s*0.025,0,TAU);x.arc(cx+ex+s*0.025,ey-s*0.03,s*0.025,0,TAU);x.fill();x.fillStyle='#2a1a1a';}
var my=cy+s*0.35;x.lineWidth=s*0.07;
if(k===0){x.beginPath();x.arc(cx,my-s*0.08,s*0.16,PI*0.15,PI*0.85);x.stroke();}
else if(k===1){x.beginPath();x.ellipse(cx,my,s*0.09,s*0.12,0,0,TAU);x.fill();}
else if(k===2){x.beginPath();x.moveTo(cx-s*0.15,my);x.quadraticCurveTo(cx-s*0.07,my-s*0.07,cx,my);x.quadraticCurveTo(cx+s*0.07,my+s*0.07,cx+s*0.15,my);x.stroke();}
else if(k===3){x.beginPath();x.moveTo(cx-s*0.12,my);x.lineTo(cx+s*0.12,my);x.stroke();}
else if(k===4){x.fillStyle='#c0303a';x.beginPath();x.arc(cx,my-s*0.06,s*0.22,0,PI);x.fill();x.fillStyle='#ff8a9a';x.beginPath();x.arc(cx,my+s*0.08,s*0.1,PI,0);x.fill();}
else{x.beginPath();x.arc(cx,my-s*0.06,s*0.1,PI*0.2,PI*0.8);x.stroke();}
}
function hat(x,cx,hy,s,k){
var t=hy-s*0.75,i;
if(k===1){x.fillStyle='#3a1a7a';x.beginPath();x.ellipse(cx,t+s*0.05,s*1.15,s*0.22,0,0,TAU);x.fill();x.beginPath();x.moveTo(cx-s*0.7,t);x.quadraticCurveTo(cx-s*0.1,t-s*1.4,cx+s*0.5,t-s*1.1);x.quadraticCurveTo(cx+s*0.2,t-s*0.6,cx+s*0.7,t);x.fill();x.fillStyle='#f2cf75';moonP(x,cx-s*0.08,t-s*0.4,s*0.22);x.fill();}
else if(k===2){x.fillStyle='#f2c64a';x.beginPath();x.moveTo(cx-s*0.6,t+s*0.1);x.lineTo(cx-s*0.65,t-s*0.5);x.lineTo(cx-s*0.3,t-s*0.2);x.lineTo(cx,t-s*0.65);x.lineTo(cx+s*0.3,t-s*0.2);x.lineTo(cx+s*0.65,t-s*0.5);x.lineTo(cx+s*0.6,t+s*0.1);x.fill();x.fillStyle='#e04a5a';x.beginPath();x.arc(cx,t-s*0.1,s*0.1,0,TAU);x.fill();x.fillStyle='#4ac0ff';x.beginPath();x.arc(cx-s*0.35,t-s*0.02,s*0.07,0,TAU);x.arc(cx+s*0.35,t-s*0.02,s*0.07,0,TAU);x.fill();}
else if(k===3){x.fillStyle='#c03a4a';x.beginPath();x.ellipse(cx+s*0.15,t+s*0.12,s*0.95,s*0.38,-0.15,0,TAU);x.fill();x.fillRect(cx+s*0.1,t-s*0.35,s*0.06,s*0.2);}
else if(k===4){for(i=-1;i<2;i+=2){x.fillStyle='#fff';x.beginPath();x.ellipse(cx+i*s*0.42,t-s*0.55,s*0.2,s*0.6,i*0.18,0,TAU);x.fill();x.fillStyle='#ffb0c8';x.beginPath();x.ellipse(cx+i*s*0.42,t-s*0.52,s*0.09,s*0.42,i*0.18,0,TAU);x.fill();}}
else if(k===5){x.fillStyle='#f0d080';x.beginPath();x.ellipse(cx,t+s*0.2,s*1.45,s*0.3,0,0,TAU);x.fill();x.beginPath();x.ellipse(cx,t-s*0.05,s*0.75,s*0.45,0,PI,0);x.fill();x.fillStyle='#e04a5a';x.fillRect(cx-s*0.75,t-s*0.08,s*1.5,s*0.16);}
else if(k===6){x.fillStyle='#2a6a4a';x.beginPath();x.ellipse(cx,t+s*0.12,s*1.25,s*0.25,0,0,TAU);x.fill();x.beginPath();x.moveTo(cx-s*0.65,t+s*0.05);x.lineTo(cx+s*0.25,t-s*1.6);x.lineTo(cx+s*0.65,t+s*0.05);x.fill();x.fillStyle='#ffe060';starP(x,cx+s*0.05,t-s*0.45,s*0.18,s*0.07,5);x.fill();starP(x,cx-s*0.2,t-s*0.05,s*0.1,s*0.04,5);x.fill();}
}
// ---------- 写真: スタンプ・わく・文字 ----------
function stampArt(x,k,cx,cy,s,rot){
x.save();x.translate(cx,cy);x.rotate(rot||0);x.lineJoin='round';x.lineWidth=s*0.12;x.strokeStyle='#fff';
if(k===0){starP(x,0,0,s,s*0.42,5);x.fillStyle='#ffd24a';x.stroke();x.fill();}
else if(k===1){heartP(x,0,0,s*0.85);x.fillStyle='#ff5a8a';x.stroke();x.fill();}
else if(k===2){moonP(x,-s*0.1,0,s*0.85);x.fillStyle='#fff0a0';x.stroke();x.fill();}
else if(k===3){x.fillStyle='#6ac4ff';x.beginPath();x.ellipse(-s*0.3,s*0.45,s*0.32,s*0.24,-0.4,0,TAU);x.fill();x.fillRect(-s*0.04,-s*0.8,s*0.14,s*1.25);x.beginPath();x.moveTo(s*0.1,-s*0.8);x.quadraticCurveTo(s*0.7,-s*0.5,s*0.5,-s*0.05);x.quadraticCurveTo(s*0.5,-s*0.45,s*0.1,-s*0.45);x.fill();}
else if(k===4){x.fillStyle='#fff8c0';for(var i=0;i<3;i++){var px=[0,-s*0.6,s*0.55][i],py=[0,-s*0.5,s*0.45][i],r=[s,s*0.45,s*0.38][i];x.beginPath();x.moveTo(px,py-r);x.quadraticCurveTo(px,py,px+r,py);x.quadraticCurveTo(px,py,px,py+r);x.quadraticCurveTo(px,py,px-r,py);x.quadraticCurveTo(px,py,px,py-r);x.fill();}}
else if(k===5){x.fillStyle='#2a2030';x.beginPath();x.arc(0,s*0.1,s*0.7,0,TAU);x.fill();x.beginPath();x.moveTo(-s*0.65,-s*0.1);x.lineTo(-s*0.55,-s*0.9);x.lineTo(-s*0.15,-s*0.55);x.moveTo(s*0.65,-s*0.1);x.lineTo(s*0.55,-s*0.9);x.lineTo(s*0.15,-s*0.55);x.fill();x.fillStyle='#ffe060';x.beginPath();x.ellipse(-s*0.27,0,s*0.12,s*0.16,0,0,TAU);x.ellipse(s*0.27,0,s*0.12,s*0.16,0,0,TAU);x.fill();x.fillStyle='#ff8aa8';x.beginPath();x.arc(0,s*0.25,s*0.07,0,TAU);x.fill();}
else if(k===6){for(var j=0;j<5;j++){x.fillStyle='#ffb0d0';x.beginPath();x.arc(Math.cos(j*TAU/5)*s*0.45,Math.sin(j*TAU/5)*s*0.45,s*0.4,0,TAU);x.fill();}x.fillStyle='#ffe060';x.beginPath();x.arc(0,0,s*0.3,0,TAU);x.fill();}
else{x.fillStyle='#f2c64a';x.beginPath();x.moveTo(-s*0.8,s*0.5);x.lineTo(-s*0.9,-s*0.5);x.lineTo(-s*0.4,-s*0.05);x.lineTo(0,-s*0.75);x.lineTo(s*0.4,-s*0.05);x.lineTo(s*0.9,-s*0.5);x.lineTo(s*0.8,s*0.5);x.closePath();x.stroke();x.fill();}
x.restore();}
function frameArt(x,w,h,k){
var i,b=w*0.05;
if(k===1){x.strokeStyle='#f2cf75';x.lineWidth=b*0.5;x.strokeRect(b*0.5,b*0.5,w-b,h-b);x.lineWidth=2;x.strokeRect(b*1.1,b*1.1,w-b*2.2,h-b*2.2);x.fillStyle='#f2cf75';moonP(x,b*1.6,b*1.6,b*1.1);x.fill();moonP(x,w-b*1.4,h-b*1.6,b*1.1);x.fill();}
else if(k===2){var R=mkR(9);for(i=0;i<70;i++){var e=R()*4|0,px=e<2?R()*w:(e===2?R()*b*1.6:w-R()*b*1.6),py=e===0?R()*b*1.6:e===1?h-R()*b*1.6:R()*h;x.fillStyle=['#fff8c0','#ffd24a','#bfe4ff'][i%3];starP(x,px,py,4+R()*8,2+R()*3,5,R());x.fill();}}
else if(k===3){for(i=0;i<26;i++){var t=i/26,px2,py2;if(t<0.25){px2=t*4*w;py2=b;}else if(t<0.5){px2=w-b;py2=(t-0.25)*4*h;}else if(t<0.75){px2=w-(t-0.5)*4*w;py2=h-b;}else{px2=b;py2=h-(t-0.75)*4*h;}stampArt(x,6,px2,py2,b*0.75,i);x.fillStyle='#5ac06a';}}
else if(k===4){x.strokeStyle='#ff8ab8';x.lineWidth=b*0.6;rr(x,b*0.4,b*0.4,w-b*0.8,h-b*0.8,b*1.5);x.stroke();for(i=0;i<4;i++){heartP(x,i%2?w-b*1.4:b*1.4,i<2?b*1.4:h-b*1.4,b*0.9);x.fillStyle='#ff5a8a';x.fill();}}
else if(k===5){x.fillStyle='#141018';x.fillRect(0,0,b*1.4,h);x.fillRect(w-b*1.4,0,b*1.4,h);x.fillStyle='#f4f0e8';for(i=0;i<h/(b*1.2);i++){rr(x,b*0.4,i*b*1.2+b*0.3,b*0.6,b*0.6,3);x.fill();rr(x,w-b,i*b*1.2+b*0.3,b*0.6,b*0.6,3);x.fill();}}
}
// ================= 本体 =================
function tsukuyomi(ctx){
var THREE=ctx.THREE||window.THREE,root=ctx.root,dead=false,now=0,SPD=1;
var R=Math.random;
var SV=null;try{SV=ctx.load('tsukuyomi');}catch(e){}
var st={free:'',bookDay:'',got:{},days:[],album:[],last:null,draws:0,shows:0,photos:0,spent:0,seenEv:{}};
if(SV&&typeof SV==='object'){for(var k0 in st)if(SV[k0]!==undefined)st[k0]=SV[k0];}
function save(){try{ctx.save('tsukuyomi',st);}catch(e){}}
function sfx(n){try{ctx.sfx(n);}catch(e){}}
function vib(ms){try{ctx.vibrate(ms);}catch(e){}}
// ---------- 音(台が 自分で 作る。ないときは ctx.sfx) ----------
var AU={c:null,o:null,nb:null,last:{},w:0,n:0};
var SFB={chime:'win',kira:'coin',swirl:'spin',magic:'tease',gong:'big',paper:'reel',flip:'stop',fanfare:'big',sneeze:'drop',groan:'lose',meow:'click',pop:'click',shutter:'stop',beep:'click',flash:'ball',splash:'drop',boom:'drop',crackle:'coin',step:'click',boing:'lose',wipe:'reel',bell:'win',choir:'tease',heart:'',owl:''};
function auc(){if(AU.c)return AU.c.state==='closed'?null:AU.c;var c=null;try{c=ctx.ac?ctx.ac():null;}catch(e){c=null;}if(!c||!c.createOscillator)return null;
try{AU.o=c.createGain();AU.o.gain.value=1;AU.o.connect(c.destination);var n=c.sampleRate|0,b=c.createBuffer(1,n,c.sampleRate),dd=b.getChannelData(0);for(var i=0;i<n;i++)dd[i]=Math.random()*2-1;AU.nb=b;AU.c=c;}catch(e){return null;}return c;}
function os(c,f,len,vol,type,f2,dl,lfo,lfd,at0){var t=(at0||c.currentTime)+(dl||0),o=c.createOscillator(),gn=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+len);
gn.gain.setValueAtTime(0.0001,t);gn.gain.linearRampToValueAtTime(vol,t+0.012);gn.gain.exponentialRampToValueAtTime(0.0004,t+len);o.connect(gn);gn.connect(AU.o);
if(lfo){var l=c.createOscillator(),lg=c.createGain();l.frequency.value=lfo;lg.gain.value=lfd||10;l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+len+0.05);}o.start(t);o.stop(t+len+0.05);}
function nz(c,len,vol,ft,f1,f2,q,dl,at,at0){var t=(at0||c.currentTime)+(dl||0),s=c.createBufferSource(),fl=c.createBiquadFilter(),gn=c.createGain();s.buffer=AU.nb;s.loop=true;fl.type=ft||'bandpass';fl.frequency.setValueAtTime(f1,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+len);fl.Q.value=q||1;
gn.gain.setValueAtTime(0.0001,t);gn.gain.linearRampToValueAtTime(vol,t+(at||Math.min(0.015,len*0.3)));gn.gain.exponentialRampToValueAtTime(0.0004,t+len);s.connect(fl);fl.connect(gn);gn.connect(AU.o);s.start(t,Math.random()*0.5);s.stop(t+len+0.05);}
function snd(n,v){
var k=performance.now();if(AU.last[n]&&k-AU.last[n]<90)return;AU.last[n]=k;if(k-AU.w>150){AU.w=k;AU.n=0;}if(++AU.n>7)return;
var c=auc();if(!c){if(SFB[n])sfx(SFB[n]);return;}v=v||1;var i;
try{
if(n==='chime'){var C=[784,988,1175,1568];for(i=0;i<4;i++)os(c,C[i],0.6,0.035,'triangle',0,i*0.09);}
else if(n==='kira'){os(c,1900*v,0.35,0.03,'sine');os(c,2850*v,0.45,0.025,'sine',0,0.07);os(c,3800*v,0.5,0.018,'sine',0,0.14);}
else if(n==='swirl'){nz(c,2.6,0.05,'bandpass',300,3000,2,0,1.2);os(c,220,2.6,0.02,'sine',880,0,6,12);}
else if(n==='magic'){for(i=0;i<10;i++)os(c,660*Math.pow(1.122,i),0.4,0.02,'sine',0,i*0.05);}
else if(n==='gong'){os(c,110,3.0,0.08,'sine',104);os(c,221,2.6,0.04,'sine');os(c,347,2.0,0.03,'triangle');nz(c,1.5,0.05,'bandpass',900,300,0.7);}
else if(n==='paper')nz(c,1.6,0.04,'bandpass',2600,1400,1.2,0,0.3);
else if(n==='flip'){nz(c,0.12,0.06,'highpass',2500,0,0.7);os(c,600,0.12,0.03,'triangle',1200);}
else if(n==='fanfare'){var F=[523,659,784,1047,784,1047,1319],T=[0,0.12,0.24,0.38,0.56,0.66,0.8];for(i=0;i<F.length;i++){os(c,F[i],i===6?0.9:0.18,0.04,'square',0,T[i]);os(c,F[i]/2,i===6?0.9:0.18,0.03,'triangle',0,T[i]);}}
else if(n==='sneeze'){os(c,500,0.18,0.03,'triangle',700);os(c,560,0.18,0.03,'triangle',780,0.28);nz(c,0.35,0.08,'bandpass',2600,1200,0.8,0.62);}
else if(n==='groan')os(c,150,0.8,0.04,'sawtooth',95,0,6,8);
else if(n==='meow'){os(c,700,0.5,0.04,'triangle',500,0,7,30);os(c,1400,0.35,0.012,'sine',1000,0.05);}
else if(n==='pop')os(c,380,0.12,0.05,'sine',980);
else if(n==='shutter'){nz(c,0.05,0.09,'highpass',3000,0,0.7);nz(c,0.07,0.07,'bandpass',1800,0,1,0.09);}
else if(n==='beep')os(c,v>1?1320:880,0.16,0.04,'square');
else if(n==='flash'){nz(c,0.4,0.05,'highpass',5000,0,0.6);os(c,3000,0.3,0.02,'sine',6000);}
else if(n==='splash')nz(c,0.7*v,0.035,'bandpass',1200,400,0.8,0,0.08);
else if(n==='boom'){nz(c,0.9,0.08*v,'lowpass',500,70,0.8);os(c,70,0.6,0.06*v,'sine',35);}
else if(n==='crackle'){for(i=0;i<8;i++)nz(c,0.04,0.04,'highpass',4000,0,0.7,0.05+Math.random()*0.6);}
else if(n==='step'){nz(c,0.06,0.05,'lowpass',500,0,0.8);nz(c,0.06,0.05,'lowpass',450,0,0.8,0.22);}
else if(n==='boing')os(c,140,0.42,0.06,'sine',520,0,13,60);
else if(n==='wipe'){nz(c,0.18,0.04,'bandpass',3000,0,2);nz(c,0.18,0.04,'bandpass',2400,0,2,0.22);nz(c,0.18,0.04,'bandpass',3000,0,2,0.44);}
else if(n==='bell'){os(c,1047,1.2,0.04,'sine');os(c,2093,0.8,0.015,'sine');os(c,3140,0.5,0.01,'sine');}
else if(n==='choir'){var S=[262,330,392,523];for(i=0;i<4;i++)os(c,S[i]*v,2.2,0.016,'triangle',0,i*0.05,5,3);}
else if(n==='heart'){os(c,62,0.13,0.08,'sine',38);os(c,56,0.13,0.06,'sine',36,0.19);}
else if(n==='owl'){os(c,420,0.35,0.035,'sine',380);os(c,420,0.5,0.035,'sine',360,0.45);}
}catch(e){}
}
// ---------- 画面の部品 ----------
var wrap=document.createElement('div');wrap.className='otk';root.appendChild(wrap);
var css=document.createElement('style');
css.textContent='.otk{position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;background:#0c0620;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;font-family:'+SANS+';color:#f3ecda}'+
'.otk-tabs{position:absolute;left:0;right:0;top:0;height:50px;display:flex;background:linear-gradient(#2a1458,#160a34);border-bottom:1px solid rgba(242,207,117,.5)}'+
'.otk-tab{flex:1;-webkit-appearance:none;appearance:none;border:0;background:transparent;color:#cdb8ff;font-family:inherit;font-size:15px;font-weight:700;border-bottom:3px solid transparent}'+
'.otk-tab.on{color:#ffe08a;border-bottom-color:#f2cf75;background:rgba(242,207,117,.08)}'+
'.otk-st{position:absolute;left:0;right:0;top:50px;overflow:hidden;touch-action:none}'+
'.otk-cv,.otk-gl{position:absolute;left:0;top:0;display:block}'+
'.otk-bar{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:space-around;box-sizing:border-box;padding:6px;padding-bottom:max(6px,env(safe-area-inset-bottom));background:linear-gradient(#2a1458,#0c0620);border-top:1px solid rgba(242,207,117,.5)}'+
'.otk-b{-webkit-appearance:none;appearance:none;border:2px solid rgba(242,207,117,.8);background:linear-gradient(#3a2070,#170c34);color:#f6dc92;border-radius:16px;font-family:inherit;font-weight:700;font-size:14px;line-height:1.15;min-width:64px;min-height:60px;padding:4px 6px;margin:2px;box-shadow:0 3px 0 #04020a}'+
'.otk-b:active{transform:translateY(2px)}.otk-b b{display:block;font-size:20px}.otk-b[disabled]{opacity:.4}'+
'.otk-main{min-width:110px;min-height:72px;border-radius:36px;border:3px solid #f0d08a;background:radial-gradient(circle at 50% 30%,#c79aff 0,#7a3ad0 45%,#2a1060 100%);color:#fff;font-size:16px;box-shadow:0 0 18px rgba(200,150,255,.6),0 4px 0 #04020a}'+
'.otk-main small{display:block;font-size:14px;color:#ffe08a}'+
'.otk-pn{position:absolute;left:0;right:0;bottom:0;background:rgba(18,8,40,.94);border-top:1px solid rgba(242,207,117,.45);display:none}'+
'.otk-cat,.otk-opt{display:flex;overflow-x:auto;-webkit-overflow-scrolling:touch;padding:6px 6px 4px;touch-action:pan-x}'+
'.otk-cat button,.otk-opt button{flex:0 0 auto;-webkit-appearance:none;appearance:none;border:1.5px solid rgba(242,207,117,.5);background:#24124a;color:#e8dcff;border-radius:999px;font-family:inherit;font-size:14px;font-weight:700;padding:8px 12px;margin-right:6px;white-space:nowrap}'+
'.otk-cat button.on{background:#f2cf75;color:#2a1450}.otk-opt button.on{background:#7a3ad0;color:#fff;border-color:#ffe08a}'+
'.otk-hint{display:none;text-align:center;font-size:14px;font-weight:700;color:#ffe08a;padding:2px 0 4px}'+
'.otk-in{display:none;margin:2px 8px 6px;width:calc(100% - 16px);box-sizing:border-box;font-size:16px;padding:8px;border-radius:10px;border:1.5px solid #f2cf75;background:#100828;color:#fff}'+
'.otk-cap{position:absolute;left:0;right:0;top:10px;text-align:center;font-family:'+MIN+';font-size:20px;font-weight:900;color:#fff3c8;text-shadow:0 0 10px rgba(180,120,255,.9),0 2px 3px #000;pointer-events:none;transition:opacity .6s}'+
'.otk-cur{position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;z-index:8;overflow:hidden}'+
'.otk-cur div{position:absolute;top:0;bottom:0;width:51%;background:repeating-linear-gradient(90deg,#4a1a8a 0,#2a0a5a 18px,#4a1a8a 36px);transition:transform .42s ease-in-out;box-shadow:0 0 30px #000}'+
'.otk-cur .l{left:0;transform:translateX(-102%)}.otk-cur .r{right:0;transform:translateX(102%)}.otk-cur.cl .l,.otk-cur.cl .r{transform:translateX(0)}'+
'.otk-md{position:absolute;left:0;top:0;right:0;bottom:0;background:rgba(6,3,16,.88);display:flex;align-items:center;justify-content:center;z-index:9}'+
'.otk-sh{width:94%;max-width:560px;max-height:92%;overflow:auto;-webkit-overflow-scrolling:touch;background:linear-gradient(#24124a,#0e0824);border:2px solid #f2cf75;border-radius:18px;padding:12px 16px 18px;color:#f3ecda;font-size:15px;line-height:1.65;box-sizing:border-box}'+
'.otk-sh h2{font-family:'+MIN+';color:#f2cf75;margin:4px 0 6px;font-size:21px}.otk-sh h3{color:#c8a8ff;margin:14px 0 6px;font-size:16px;border-bottom:1px solid rgba(242,207,117,.35)}.otk-sh p{margin:6px 0}.otk-sh b{color:#ffe08a}'+
'.otk-x{float:right;-webkit-appearance:none;border:2px solid #f2cf75;background:#3a2070;color:#f6dc92;border-radius:999px;font-size:15px;font-weight:700;padding:8px 16px}'+
'.otk-g{display:grid;grid-template-columns:1fr 1fr 1fr;grid-gap:6px}.otk-g div{background:rgba(255,255,255,.06);border-radius:10px;padding:6px;font-size:14px;text-align:center;line-height:1.3}.otk-g .no{color:#6a6088}'+
'.otk-al{display:grid;grid-template-columns:1fr 1fr 1fr;grid-gap:8px}.otk-al canvas{width:100%;border-radius:8px;border:2px solid #f2cf75}'+
'.otk-img{display:block;width:84%;margin:8px auto;border:4px solid #fff;border-radius:6px;box-shadow:0 6px 20px #000;-webkit-touch-callout:default;user-select:auto;-webkit-user-select:auto}'+
'.otk-dl{display:block;text-align:center;margin:10px auto;padding:12px;border-radius:999px;background:#7a3ad0;color:#fff;font-weight:700;text-decoration:none;border:2px solid #f2cf75;font-size:16px}'+
'.otk-note{font-size:14px;color:#b9ad8c;border-top:1px solid rgba(242,207,117,.3);margin-top:14px;padding-top:8px}';
wrap.appendChild(css);
var tabs=document.createElement('div');tabs.className='otk-tabs';wrap.appendChild(tabs);
var stg=document.createElement('div');stg.className='otk-st';wrap.appendChild(stg);
var cv=document.createElement('canvas');cv.className='otk-cv';stg.appendChild(cv);var g=cv.getContext('2d');
var glc=document.createElement('canvas');glc.className='otk-gl';glc.style.display='none';stg.appendChild(glc);
var cap=document.createElement('div');cap.className='otk-cap';cap.style.opacity='0';stg.appendChild(cap);
var pn=document.createElement('div');pn.className='otk-pn';stg.appendChild(pn);
var pcat=document.createElement('div');pcat.className='otk-cat';pn.appendChild(pcat);
var popt=document.createElement('div');popt.className='otk-opt';pn.appendChild(popt);
var phint=document.createElement('div');phint.className='otk-hint';phint.textContent='☝ 写真を タップすると スタンプを おせるよ';pn.appendChild(phint);
var pin=document.createElement('input');pin.className='otk-in';pin.maxLength=14;pin.placeholder='ここに 文字を 書いてね(14文字まで)';pn.appendChild(pin);
var bar=document.createElement('div');bar.className='otk-bar';wrap.appendChild(bar);
var cur=document.createElement('div');cur.className='otk-cur';cur.innerHTML='<div class="l"></div><div class="r"></div>';wrap.appendChild(cur);
var modal=null;
function closeModal(){if(modal&&modal.parentNode)modal.parentNode.removeChild(modal);modal=null;}
function openModal(html){closeModal();modal=document.createElement('div');modal.className='otk-md';modal.innerHTML='<div class="otk-sh"><button class="otk-x">とじる</button>'+html+'</div>';wrap.appendChild(modal);
modal.querySelector('.otk-x').onclick=function(){sfx('click');closeModal();};modal.onclick=function(e){if(e.target===modal)closeModal();};return modal;}
var ROOMS=[['uranai','🔮 うらない'],['photo','📸 しゃしん'],['fun','⛲ ふんすい']],room='uranai',TB={};
ROOMS.forEach(function(r){var b=document.createElement('button');b.className='otk-tab';b.textContent=r[1];b.onclick=function(){if(!dead)goRoom(r[0]);};tabs.appendChild(b);TB[r[0]]=b;});
function btn(cls,html,fn){var b=document.createElement('button');b.className='otk-b '+cls;b.innerHTML=html;b.onclick=function(e){e.preventDefault();if(!dead)fn();};bar.appendChild(b);return b;}
var BT={};
function buildBar(){bar.innerHTML='';BT={};
BT.help=btn('','<b>？</b>あそびかた',function(){sfx('click');openHelp();});
if(room==='uranai'){BT.book=btn('','<b>📖</b>図鑑',function(){sfx('click');openBook();});BT.main=btn('otk-main','',function(){startDraw();});BT.last=btn('','<b>🎴</b>カード',function(){sfx('click');showLast();});}
else if(room==='photo'){BT.album=btn('','<b>🖼</b>アルバム',function(){sfx('click');openAlbum();});BT.main=btn('otk-main','📸 パシャ!<small>むりょう</small>',function(){startShot();});BT.save=btn('','<b>💾</b>保存',function(){sfx('click');savePhoto();});}
else{BT.cam=btn('','<b>🎥</b>カメラ',function(){sfx('click');if(FN)FN.view=(FN.view+1)%4;});BT.main=btn('otk-main','',function(){startShow();});BT.fast=btn('','<b>⏩</b>はやく',function(){sfx('click');FN&&(FN.fast=FN.fast>1?1:2);updBtns();});}
updBtns();}
function updBtns(){
for(var k in TB)TB[k].className='otk-tab'+(k===room?' on':'');
if(!BT.main)return;
if(room==='uranai'){var fr=st.free!==today();BT.main.innerHTML=U.ph==='idle'?('🔮 うらなう<small>'+(fr?'今日は むりょう':'🪙 '+COST+'まい')+'</small>'):U.ph==='card'?'🎴 とじる<small>タップ</small>':'⏩ はやく<small>タップ</small>';BT.last.disabled=!st.last||U.ph!=='idle';BT.book.disabled=U.ph!=='idle';}
else if(room==='photo'){BT.main.disabled=P.ph==='count';BT.save.disabled=P.ph==='count';BT.album.disabled=P.ph==='count';}
else{BT.main.innerHTML=FN&&FN.on?'⏹ やめる<small>ショーちゅう</small>':'⛲ はじめる<small>むりょう・約1分</small>';BT.fast.innerHTML='<b>⏩</b>'+(FN&&FN.fast>1?'ふつう':'はやく');}
}
// ---------- 大きさ ----------
var W=390,H2=600,DPR=1,u=1,lowQ=false,BG=null,BOOTH=null,FRONT=null,TABLE=null,CBK=null,CFR=null,BL={};
function resize(){
if(dead)return;
var rw=root.clientWidth||390,rh=root.clientHeight||700,bh=Math.max(84,Math.min(100,rh*0.13));
DPR=Math.min(lowQ?1.25:2,window.devicePixelRatio||1);
W=rw;H2=rh-50-bh;stg.style.height=H2+'px';bar.style.height=bh+'px';
cv.width=Math.round(W*DPR);cv.height=Math.round(H2*DPR);cv.style.width=W+'px';cv.style.height=H2+'px';
u=Math.min(W/390,H2/600);
buildFortune();layoutPhoto();
if(FN&&FN.r){FN.r.setSize(W,H2,false);glc.style.width=W+'px';glc.style.height=H2+'px';FN.cam.aspect=W/H2;FN.cam.updateProjectionMatrix();}
}
// ================= 1) からくり占い師 ミカヅキさん =================
var U={ph:'idle',t:0,o:null,ev:[],tl:[],ti:0,ff:false,glow:0.15,gc:0,col:0,sw:0,rays:0,flash:0,shk:0,hands:0,eye:1,blink:2,bub:'',bubT:0,
zombie:0,wipe:-1,cat:-1,hatY:0,hatR:0,hatV:0,hatOn:false,sn:0,kus:false,card:null,cardK:0,cardT0:0,flipT0:0,show:0,idleT:4,saved:false,parts:[],big:''};
var IDLE=['いらっしゃい。今日の 運勢を 見てあげようね','1日 1回は むりょうだよ','水晶玉が きらきら しているよ','月の 光が とどいているねえ','カードには 島の ひみつが 書いてあるよ','ふんすいの ショーも 見ていってね','ねじを まいたら 元気 100ばい!'];
function buildFortune(){
BL.bw=Math.min(W*0.9,H2*0.6);BL.bh=Math.min(H2*0.9,BL.bw*1.42);BL.cx=W/2;BL.top=Math.max(8,(H2-BL.bh)*0.3);BL.x0=BL.cx-BL.bw/2;
BL.hr=BL.bw*0.12;BL.hx=BL.cx;BL.hy=BL.top+BL.bh*0.38;BL.ty=BL.top+BL.bh*0.66;BL.br=BL.bw*0.13;BL.bx=BL.cx;BL.by=BL.ty-BL.br*0.72;BL.sy=BL.top+BL.bh*0.9;
BG=mk(W*DPR,H2*DPR);var x=BG.getContext('2d');x.scale(DPR,DPR);hallArt(x);
BOOTH=mk(W*DPR,H2*DPR);x=BOOTH.getContext('2d');x.scale(DPR,DPR);boothBack(x);
TABLE=mk(W*DPR,H2*DPR);x=TABLE.getContext('2d');x.scale(DPR,DPR);tableArt(x);
FRONT=mk(W*DPR,H2*DPR);x=FRONT.getContext('2d');x.scale(DPR,DPR);boothFront(x);
if(U.o)mkCard();
}
function hallArt(x){
var i,Rr=mkR(11);x.fillStyle=LG(x,0,0,0,H2,[0,'#120630',0.6,'#2a0e54',1,'#3a1468']);x.fillRect(0,0,W,H2);
for(i=0;i<90;i++){x.fillStyle='rgba(255,240,200,'+(0.2+Rr()*0.6)+')';var s=Rr()*2+0.5;x.fillRect(Rr()*W,Rr()*H2*0.7,s,s);}
for(i=0;i<6;i++){x.fillStyle='rgba(242,207,117,'+(0.15+Rr()*0.2)+')';starP(x,Rr()*W,Rr()*H2*0.5,4+Rr()*5,1.5+Rr()*2,4);x.fill();}
// まく
for(var side=0;side<2;side++){var sx=side?W:0,d=side?-1:1;x.fillStyle=LG(x,sx,0,sx+d*W*0.16,0,[0,'#5a1a8a',0.5,'#3a0a6a',1,'rgba(40,8,80,0)']);x.beginPath();x.moveTo(sx,0);x.lineTo(sx+d*W*0.2,0);x.quadraticCurveTo(sx+d*W*0.06,H2*0.4,sx+d*W*0.12,H2);x.lineTo(sx,H2);x.fill();
x.strokeStyle='rgba(0,0,0,.25)';x.lineWidth=2;for(i=1;i<4;i++){x.beginPath();x.moveTo(sx+d*i*W*0.04,0);x.quadraticCurveTo(sx+d*i*W*0.015,H2*0.4,sx+d*i*W*0.03,H2);x.stroke();}
x.fillStyle='#f2cf75';x.beginPath();x.arc(sx+d*W*0.07,H2*0.42,5,0,TAU);x.fill();x.fillRect(sx+d*W*0.07-2,H2*0.42,4,22);}
x.fillStyle=LG(x,0,0,W,0,[0,'#5a1a8a',0.5,'#7a2aaa',1,'#5a1a8a']);for(i=0;i<9;i++){x.beginPath();x.arc(i*W/8,0,W/16,0,PI);x.fill();}
x.fillStyle='#f2cf75';for(i=0;i<9;i++){x.beginPath();x.arc(i*W/8,W/16,2.5,0,TAU);x.fill();}
// ゆか
var fy=BL.top+BL.bh*0.95;x.fillStyle=LG(x,0,fy,0,H2,[0,'#2a1050',1,'#14062a']);x.fillRect(0,fy,W,H2-fy);
x.strokeStyle='rgba(242,207,117,.18)';x.lineWidth=1;for(i=-8;i<9;i++){x.beginPath();x.moveTo(W/2+i*W*0.03,fy);x.lineTo(W/2+i*W*0.2,H2);x.stroke();}
}
function boothBack(x){
var b=BL,x0=b.x0,w=b.bw,t=b.top,h=b.bh,i;
x.fillStyle=RG(x,b.cx,b.by,0,b.cx,b.by,w*0.9,[0,'rgba(170,110,255,.25)',1,'rgba(170,110,255,0)']);x.fillRect(0,0,W,H2);
// 外の 箱
x.fillStyle=LG(x,x0,0,x0+w,0,[0,'#3a1460',0.5,'#5a2488',1,'#3a1460']);x.beginPath();x.moveTo(x0,t+h);x.lineTo(x0,t+w*0.28);x.quadraticCurveTo(x0,t,b.cx,t);x.quadraticCurveTo(x0+w,t,x0+w,t+w*0.28);x.lineTo(x0+w,t+h);x.fill();
// 窓の中(ビロード)
var ix=x0+w*0.09,iw=w*0.82,it=t+w*0.22,ib=b.ty+w*0.03;
x.fillStyle=RG(x,b.cx,b.hy,0,b.cx,b.hy,w*0.6,[0,'#3a1a6a',0.6,'#1e0a3e',1,'#0e0420']);x.beginPath();x.moveTo(ix,ib);x.lineTo(ix,it+iw*0.25);x.quadraticCurveTo(ix,it-w*0.06,b.cx,it-w*0.06);x.quadraticCurveTo(ix+iw,it-w*0.06,ix+iw,it+iw*0.25);x.lineTo(ix+iw,ib);x.fill();
x.fillStyle='rgba(242,207,117,.25)';for(i=0;i<14;i++){starP(x,ix+iw*(0.08+((i*37)%100)/100*0.84),it+(ib-it)*(((i*53)%100)/100*0.55),3,1.2,4);x.fill();}
// 月の かざり(奥)
x.fillStyle='rgba(242,207,117,.3)';moonP(x,b.cx+w*0.22,it+w*0.08,w*0.06);x.fill();
}
function tableArt(x){
var b=BL,w=b.bw,i;
x.fillStyle=LG(x,0,b.ty,0,b.ty+w*0.2,[0,'#6a2a9a',1,'#2a0a4a']);x.beginPath();x.moveTo(b.cx-w*0.42,b.ty);x.lineTo(b.cx+w*0.42,b.ty);x.lineTo(b.cx+w*0.4,b.ty+w*0.2);x.lineTo(b.cx-w*0.4,b.ty+w*0.2);x.fill();
x.strokeStyle='#f2cf75';x.lineWidth=2;x.beginPath();x.moveTo(b.cx-w*0.42,b.ty);x.lineTo(b.cx+w*0.42,b.ty);x.stroke();
for(i=0;i<9;i++){x.fillStyle='#f2cf75';x.beginPath();x.moveTo(b.cx-w*0.4+i*w*0.1,b.ty+w*0.2);x.lineTo(b.cx-w*0.38+i*w*0.1,b.ty+w*0.24);x.lineTo(b.cx-w*0.36+i*w*0.1,b.ty+w*0.2);x.fill();}
x.fillStyle='#f2cf75';moonP(x,b.cx-w*0.02,b.ty+w*0.1,w*0.04);x.fill();starP(x,b.cx-w*0.2,b.ty+w*0.1,w*0.025,w*0.01,5);x.fill();starP(x,b.cx+w*0.2,b.ty+w*0.1,w*0.025,w*0.01,5);x.fill();
// 台座
x.fillStyle=LG(x,b.cx-b.br,0,b.cx+b.br,0,[0,'#8a6a2a',0.5,'#f2cf75',1,'#8a6a2a']);x.beginPath();x.moveTo(b.cx-b.br*0.75,b.ty);x.lineTo(b.cx-b.br*0.5,b.by+b.br*0.7);x.lineTo(b.cx+b.br*0.5,b.by+b.br*0.7);x.lineTo(b.cx+b.br*0.75,b.ty);x.fill();
}
function boothFront(x){
var b=BL,x0=b.x0,w=b.bw,t=b.top,h=b.bh,i;
var ix=x0+w*0.09,iw=w*0.82,it=t+w*0.22,ib=b.ty+w*0.03;
// ガラスの ひかり
x.save();x.beginPath();x.moveTo(ix,ib);x.lineTo(ix,it+iw*0.25);x.quadraticCurveTo(ix,it-w*0.06,b.cx,it-w*0.06);x.quadraticCurveTo(ix+iw,it-w*0.06,ix+iw,it+iw*0.25);x.lineTo(ix+iw,ib);x.clip();
x.fillStyle='rgba(255,255,255,.07)';x.beginPath();x.moveTo(ix,it+w*0.3);x.lineTo(ix+iw*0.3,it-w*0.06);x.lineTo(ix+iw*0.42,it-w*0.06);x.lineTo(ix,it+w*0.5);x.fill();x.restore();
// 金の わく
x.strokeStyle='#f2cf75';x.lineWidth=w*0.022;x.beginPath();x.moveTo(ix,ib);x.lineTo(ix,it+iw*0.25);x.quadraticCurveTo(ix,it-w*0.06,b.cx,it-w*0.06);x.quadraticCurveTo(ix+iw,it-w*0.06,ix+iw,it+iw*0.25);x.lineTo(ix+iw,ib);x.stroke();
x.lineWidth=w*0.012;x.beginPath();x.moveTo(x0,t+h);x.lineTo(x0,t+w*0.28);x.quadraticCurveTo(x0,t,b.cx,t);x.quadraticCurveTo(x0+w,t,x0+w,t+w*0.28);x.lineTo(x0+w,t+h);x.stroke();
// かんばん
x.fillStyle=LG(x,0,t-2,0,t+w*0.15,[0,'#f8e0a0',1,'#b8862a']);rr(x,b.cx-w*0.32,t-w*0.02,w*0.64,w*0.16,w*0.05);x.fill();x.strokeStyle='#5a3a10';x.lineWidth=1.5;x.stroke();
x.fillStyle='#3a1a50';x.textAlign='center';x.textBaseline='middle';x.font='900 '+Math.round(w*0.062)+'px '+MIN;x.fillText('月読みの館',b.cx,t+w*0.037);
x.font='700 '+Math.round(Math.max(14,w*0.04))+'px '+SANS;x.fillStyle='#5a2a20';x.fillText('からくり占い ミカヅキさん',b.cx,t+w*0.1);
// 下の 段(カードの 出口)
var sy=b.sy;x.fillStyle=LG(x,0,b.ty+w*0.24,0,t+h,[0,'#4a1a70',1,'#2a0a48']);x.fillRect(x0+w*0.04,b.ty+w*0.24,w*0.92,t+h-b.ty-w*0.24);
x.fillStyle='#0a0414';rr(x,b.cx-w*0.2,sy-w*0.018,w*0.4,w*0.036,w*0.018);x.fill();x.strokeStyle='#f2cf75';x.lineWidth=2;x.stroke();
x.fillStyle='#f2cf75';x.font='700 '+Math.round(Math.max(14,w*0.036))+'px '+SANS;x.fillText('▼ カードの 出口 ▼',b.cx,sy-w*0.055);
for(i=0;i<2;i++){x.fillStyle='#f2cf75';x.beginPath();x.arc(x0+w*(i?0.88:0.12),b.ty+w*0.32,w*0.03,0,TAU);x.fill();x.fillStyle='#3a1a50';x.beginPath();x.arc(x0+w*(i?0.88:0.12),b.ty+w*0.32,w*0.015,0,TAU);x.fill();}
}
// ミカヅキさん(からくり人形・オリジナル)
function drawDoll(x){
var b=BL,s=b.hr,cx=b.hx,cy=b.hy+Math.sin(now*1.6)*s*0.04,tilt=Math.sin(now*0.9)*0.04+(U.sn>0?-0.15*Math.sin(U.sn*20):0),i;
if(U.zombie>0)tilt+=Math.sin(now*30)*0.05;
// ローブ
x.fillStyle=LG(x,cx-s*2,0,cx+s*2,0,[0,'#3a1470',0.5,'#6a2ab0',1,'#3a1470']);x.beginPath();x.moveTo(cx-s*0.7,cy+s*0.9);x.quadraticCurveTo(cx-s*2.4,cy+s*1.3,cx-s*2.6,b.ty);x.lineTo(cx+s*2.6,b.ty);x.quadraticCurveTo(cx+s*2.4,cy+s*1.3,cx+s*0.7,cy+s*0.9);x.fill();
x.fillStyle='rgba(242,207,117,.7)';for(i=0;i<7;i++){starP(x,cx+(i-3)*s*0.62,cy+s*(1.6+(i%2)*0.5),s*0.12,s*0.05,5);x.fill();}
x.strokeStyle='#f2cf75';x.lineWidth=s*0.08;x.beginPath();x.moveTo(cx-s*0.7,cy+s*0.95);x.quadraticCurveTo(cx,cy+s*1.5,cx+s*0.7,cy+s*0.95);x.stroke();
x.fillStyle='#f2cf75';x.beginPath();x.arc(cx,cy+s*1.3,s*0.14,0,TAU);x.fill();
// くびの からくり
x.fillStyle='#b88a3a';x.fillRect(cx-s*0.22,cy+s*0.75,s*0.44,s*0.25);x.strokeStyle='#6a4a1a';x.lineWidth=1.5;x.beginPath();x.moveTo(cx-s*0.22,cy+s*0.85);x.lineTo(cx+s*0.22,cy+s*0.85);x.stroke();
x.save();x.translate(cx,cy);x.rotate(tilt);
// かみ(銀)
x.fillStyle='#d8d4ec';x.beginPath();x.moveTo(-s*1.05,-s*0.1);x.quadraticCurveTo(-s*1.25,s*0.9,-s*0.8,s*1.05);x.lineTo(-s*0.6,s*0.2);x.lineTo(s*0.6,s*0.2);x.lineTo(s*0.8,s*1.05);x.quadraticCurveTo(s*1.25,s*0.9,s*1.05,-s*0.1);x.fill();
// かお
x.fillStyle=U.zombie>0.5?'#e8ffe0':'#fbe6d4';x.beginPath();x.arc(0,0,s,0,TAU);x.fill();x.strokeStyle='rgba(120,80,40,.35)';x.lineWidth=1.5;x.stroke();
x.fillStyle='#d8d4ec';x.beginPath();x.moveTo(-s,-s*0.05);x.quadraticCurveTo(-s*0.8,-s*0.9,0,-s*0.92);x.quadraticCurveTo(s*0.8,-s*0.9,s,-s*0.05);x.quadraticCurveTo(s*0.6,-s*0.5,s*0.1,-s*0.45);x.quadraticCurveTo(-s*0.5,-s*0.55,-s,-s*0.05);x.fill();
// ほお
x.fillStyle='rgba(255,120,150,.45)';x.beginPath();x.ellipse(-s*0.55,s*0.32,s*0.18,s*0.1,0,0,TAU);x.ellipse(s*0.55,s*0.32,s*0.18,s*0.1,0,0,TAU);x.fill();
// め
var ey=s*0.05,ex=s*0.38,op=U.eye,sneezing=U.sn>0;
x.fillStyle='#2a1440';x.strokeStyle='#2a1440';x.lineWidth=s*0.08;x.lineCap='round';
if(sneezing&&U.sn<0.6){x.beginPath();x.moveTo(-ex-s*0.15,ey-s*0.08);x.lineTo(-ex+s*0.12,ey);x.lineTo(-ex-s*0.15,ey+s*0.08);x.moveTo(ex+s*0.15,ey-s*0.08);x.lineTo(ex-s*0.12,ey);x.lineTo(ex+s*0.15,ey+s*0.08);x.stroke();}
else if(op<0.2){x.beginPath();x.arc(-ex,ey,s*0.13,PI*0.15,PI*0.85);x.stroke();x.beginPath();x.arc(ex,ey,s*0.13,PI*0.15,PI*0.85);x.stroke();}
else{var ew=U.zombie>0?1.35:1;x.fillStyle='#fff';x.beginPath();x.ellipse(-ex,ey,s*0.17*ew,s*0.2*op*ew,0,0,TAU);x.ellipse(ex,ey,s*0.17*ew,s*0.2*op*ew,0,0,TAU);x.fill();
var lk=U.ph==='draw'?s*0.05:0;x.fillStyle='#5a2a9a';x.beginPath();x.ellipse(-ex,ey+lk,s*0.11,s*0.14*op,0,0,TAU);x.ellipse(ex,ey+lk,s*0.11,s*0.14*op,0,0,TAU);x.fill();
x.fillStyle='#fff';x.beginPath();x.arc(-ex+s*0.04,ey-s*0.05+lk,s*0.04,0,TAU);x.arc(ex+s*0.04,ey-s*0.05+lk,s*0.04,0,TAU);x.fill();}
// くち
x.fillStyle='#a0303a';x.strokeStyle='#7a2a3a';x.lineWidth=s*0.06;
if(sneezing&&U.sn>=0.6){x.beginPath();x.ellipse(0,s*0.5,s*0.16,s*0.2,0,0,TAU);x.fill();}
else if(U.zombie>0){x.beginPath();x.ellipse(0,s*0.5,s*0.12,s*0.14,0,0,TAU);x.fill();}
else{x.beginPath();x.arc(0,s*0.4,s*0.15,PI*0.15,PI*0.85);x.stroke();}
// あせ
if(U.zombie>0){x.fillStyle='#8ad0ff';x.beginPath();x.moveTo(s*0.9,-s*0.3);x.quadraticCurveTo(s*1.05,0,s*0.9,s*0.05);x.quadraticCurveTo(s*0.75,0,s*0.9,-s*0.3);x.fill();}
// ぼうし
if(!U.hatOn||U.hatY===0)drawHat(x,0,0,s,0);
x.restore();
if(U.hatOn&&U.hatY!==0)drawHat(x,cx,cy+U.hatY,s,U.hatR);
}
function drawHat(x,hx,hy,s,rot){x.save();x.translate(hx,hy);x.rotate(rot);
x.fillStyle='#3a1470';x.beginPath();x.ellipse(0,-s*0.7,s*1.25,s*0.25,0,0,TAU);x.fill();
x.fillStyle=LG(x,-s,0,s,0,[0,'#3a1470',0.5,'#6a2ab0',1,'#3a1470']);x.beginPath();x.moveTo(-s*0.8,-s*0.75);x.quadraticCurveTo(-s*0.3,-s*2.2,s*0.75,-s*2.3);x.quadraticCurveTo(s*0.2,-s*1.6,s*0.8,-s*0.75);x.fill();
x.fillStyle='#f2cf75';moonP(x,-s*0.05,-s*1.2,s*0.28);x.fill();x.fillStyle='#fff3c0';starP(x,s*0.75,-s*2.3,s*0.16,s*0.06,5);x.fill();
x.strokeStyle='#f2cf75';x.lineWidth=s*0.08;x.beginPath();x.moveTo(-s*0.8,-s*0.78);x.quadraticCurveTo(0,-s*0.6,s*0.8,-s*0.78);x.stroke();x.restore();}
function drawHands(x){
var b=BL,s=b.hr,h=U.hands,i;if(h<=0.01)return;
for(i=-1;i<2;i+=2){var a=now*(U.ph==='draw'?3+U.sw*3:1)+(i>0?PI:0),rx=b.br*(1.15+0.15*Math.sin(a)),hx=b.bx+i*rx,hy=b.by-b.br*0.2+Math.cos(a)*b.br*0.2*h-(1-h)*-b.br;
var sx=b.hx+i*s*1.6,sy=b.hy+s*1.4;x.strokeStyle='#5a22a0';x.lineWidth=s*0.42;x.lineCap='round';x.beginPath();x.moveTo(sx,sy);x.quadraticCurveTo(sx+i*s*0.3,hy,hx,hy);x.stroke();
x.fillStyle='#fbe6d4';x.beginPath();x.ellipse(hx,hy,s*0.24,s*0.2,i*0.4,0,TAU);x.fill();x.fillStyle='#f2cf75';x.beginPath();x.arc(hx-i*s*0.1,hy-s*0.12,s*0.05,0,TAU);x.fill();}
}
function drawBall(x){
var b=BL,r=b.br,cx=b.bx,cy=b.by,k=U.col,gl=U.glow,i,col=exc(k,now);
// 外の 光
x.globalCompositeOperation='lighter';
x.fillStyle=RG(x,cx,cy,r*0.2,cx,cy,r*(2.2+gl*2.5),[0,col,0.35,'rgba(255,255,255,'+(0.08*gl)+')',1,'rgba(0,0,0,0)']);x.globalAlpha=Math.min(1,gl*0.9);x.beginPath();x.arc(cx,cy,r*(2.2+gl*2.5),0,TAU);x.fill();x.globalAlpha=1;
x.globalCompositeOperation='source-over';
// ガラス
x.fillStyle=RG(x,cx-r*0.3,cy-r*0.35,r*0.1,cx,cy,r,[0,'#5a4a9a',0.6,'#241a50',1,'#0e0a28']);x.beginPath();x.arc(cx,cy,r,0,TAU);x.fill();
x.save();x.beginPath();x.arc(cx,cy,r*0.97,0,TAU);x.clip();
x.globalCompositeOperation='lighter';
x.fillStyle=RG(x,cx,cy,0,cx,cy,r,[0,col,1,'rgba(0,0,0,0)']);x.globalAlpha=Math.min(1,0.25+gl*0.8);x.fillRect(cx-r,cy-r,r*2,r*2);x.globalAlpha=1;
// うず
if(U.sw>0.01){x.lineWidth=r*0.07;x.lineCap='round';for(i=0;i<5;i++){var a0=now*(2+U.sw*7)+i*TAU/5;x.strokeStyle=k>=4?hsl(now*200+i*72,100,70):col;x.globalAlpha=Math.min(1,U.sw);x.beginPath();for(var j=0;j<14;j++){var rr2=r*(0.08+j*0.065),aa=a0+j*0.35;if(j)x.lineTo(cx+Math.cos(aa)*rr2,cy+Math.sin(aa)*rr2*0.85);else x.moveTo(cx+Math.cos(aa)*rr2,cy+Math.sin(aa)*rr2*0.85);}x.stroke();}x.globalAlpha=1;}
// きらきら
for(i=0;i<6;i++){var a1=now*1.3+i*1.7,rr3=r*(0.3+0.5*((i*0.37+now*0.1)%1));x.fillStyle='rgba(255,255,255,'+(0.3+0.4*Math.sin(now*5+i))+')';x.fillRect(cx+Math.cos(a1)*rr3,cy+Math.sin(a1)*rr3,2,2);}
x.globalCompositeOperation='source-over';
// ゾンビが うつる
if(U.zombie>0){var za=Math.min(1,U.zombie*2);x.globalAlpha=za;var zs=r*0.62;x.fillStyle='#7ac06a';x.beginPath();x.arc(cx,cy+zs*0.1,zs,0,TAU);x.fill();x.fillStyle='#4a8a3a';x.fillRect(cx-zs*0.8,cy-zs*0.75,zs*1.6,zs*0.3);
x.fillStyle='#fff';x.beginPath();x.arc(cx-zs*0.35,cy,zs*0.22,0,TAU);x.arc(cx+zs*0.35,cy,zs*0.18,0,TAU);x.fill();x.fillStyle='#2a1a1a';x.beginPath();x.arc(cx-zs*0.32,cy+zs*0.05,zs*0.08,0,TAU);x.arc(cx+zs*0.38,cy+zs*0.04,zs*0.07,0,TAU);x.fill();
x.strokeStyle='#2a3a1a';x.lineWidth=2;x.beginPath();x.moveTo(cx-zs*0.3,cy+zs*0.5);x.lineTo(cx+zs*0.3,cy+zs*0.45);x.stroke();x.fillStyle='#ff8aa0';x.beginPath();x.ellipse(cx+zs*0.12,cy+zs*0.6,zs*0.12,zs*0.16,0,0,TAU);x.fill();
x.strokeStyle='#3a2a1a';x.beginPath();for(i=0;i<3;i++){x.moveTo(cx-zs*0.7+i*zs*0.12,cy-zs*0.35);x.lineTo(cx-zs*0.65+i*zs*0.12,cy-zs*0.15);}x.stroke();x.globalAlpha=1;}
x.restore();
// ふく ぬの
if(U.wipe>=0){var wx=cx+Math.sin(U.wipe*12)*r*0.7,wy=cy+Math.cos(U.wipe*7)*r*0.3;x.fillStyle='#fff';x.beginPath();x.moveTo(wx-r*0.4,wy-r*0.2);x.quadraticCurveTo(wx,wy-r*0.45,wx+r*0.45,wy-r*0.15);x.lineTo(wx+r*0.35,wy+r*0.3);x.quadraticCurveTo(wx,wy+r*0.1,wx-r*0.35,wy+r*0.32);x.fill();x.strokeStyle='#c8c0d8';x.lineWidth=1;x.stroke();}
// ハイライト
x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.ellipse(cx-r*0.38,cy-r*0.45,r*0.25,r*0.13,-0.6,0,TAU);x.fill();
x.strokeStyle='rgba(255,255,255,.18)';x.lineWidth=1.5;x.beginPath();x.arc(cx,cy,r,0,TAU);x.stroke();
}
function drawCat(x){
if(U.cat<0)return;var b=BL,s=b.hr*0.7,t=U.cat,tx=b.cx+b.bw*0.42-Math.min(1,t/2)*b.bw*0.22,ty=b.ty+b.bw*0.24,walk=t<2,i;
x.save();x.translate(tx,ty);x.fillStyle='#16101e';
x.beginPath();x.ellipse(0,-s*0.55,s*0.75,s*0.5,0,0,TAU);x.fill();
x.beginPath();x.arc(-s*0.7,-s*1.05,s*0.42,0,TAU);x.fill();x.beginPath();x.moveTo(-s*1.05,-s*1.25);x.lineTo(-s*0.95,-s*1.65);x.lineTo(-s*0.75,-s*1.35);x.moveTo(-s*0.65,-s*1.4);x.lineTo(-s*0.45,-s*1.7);x.lineTo(-s*0.4,-s*1.25);x.fill();
x.strokeStyle='#16101e';x.lineWidth=s*0.16;x.lineCap='round';x.beginPath();x.moveTo(s*0.65,-s*0.6);x.quadraticCurveTo(s*1.3,-s*0.8+Math.sin(now*4)*s*0.3,s*1.1,-s*1.4);x.stroke();
var lg=walk?Math.sin(now*12)*s*0.15:0;x.lineWidth=s*0.18;x.beginPath();for(i=0;i<4;i++){var lx=-s*0.5+i*s*0.33;x.moveTo(lx,-s*0.3);x.lineTo(lx+(i%2?lg:-lg),0);}x.stroke();
var bl=Math.sin(now*2.3)>0.96?0.1:1;x.fillStyle='#ffe060';x.beginPath();x.ellipse(-s*0.85,-s*1.08,s*0.08,s*0.12*bl,0,0,TAU);x.ellipse(-s*0.55,-s*1.08,s*0.08,s*0.12*bl,0,0,TAU);x.fill();
if(!walk&&t<4.2){x.fillStyle='#16101e';x.beginPath();x.ellipse(-s*1.0,-s*0.5-Math.abs(Math.sin(now*6))*s*0.4,s*0.14,s*0.1,0,0,TAU);x.fill();}
x.restore();}
function bubble(x){
if(!U.bub||U.bubT<=0)return;var b=BL,fs=Math.max(14,Math.round(15*u)),bx=b.cx,by=b.top+b.bw*0.2;x.font='700 '+fs+'px '+SANS;
var L=wrapT(x,U.bub,Math.min(W*0.8,300)),w=0,i;for(i=0;i<L.length;i++)w=Math.max(w,x.measureText(L[i]).width);
var bw=w+fs*1.4,bh=L.length*fs*1.35+fs*0.8,y0=U.ph==='card'?4:Math.max(4,by-bh-6),a=Math.min(1,U.bubT*3);x.globalAlpha=a;
x.fillStyle='rgba(255,250,240,.96)';rr(x,bx-bw/2,y0,bw,bh,fs*0.7);x.fill();x.strokeStyle='#f2cf75';x.lineWidth=2;x.stroke();
if(U.ph!=='card'){x.fillStyle='rgba(255,250,240,.96)';x.beginPath();x.moveTo(bx-8,y0+bh-1);x.lineTo(bx+8,y0+bh-1);x.lineTo(bx+12,y0+bh+10);x.fill();}
x.fillStyle='#3a1a50';x.textAlign='center';x.textBaseline='middle';for(i=0;i<L.length;i++)x.fillText(L[i],bx,y0+fs*0.4+fs*1.35*(i+0.5));x.globalAlpha=1;}
function say(s,d){U.bub=s;U.bubT=d||2.4;}
function part(n,x0,y0,col,sp,life,sz,kind){for(var i=0;i<n;i++){if(U.parts.length>240)U.parts.shift();var a=R()*TAU,v=sp*(0.3+R()*0.9);U.parts.push({x:x0,y:y0,vx:Math.cos(a)*v,vy:Math.sin(a)*v-sp*0.2,l:0,d:life*(0.6+R()*0.6),c:col==='rainbow'?hsl(R()*360,100,65):col,s:sz*(0.6+R()*0.8),k:kind||0,r:R()*TAU});}}
function mkCard(){var cw=Math.min(W*0.8,H2*0.76/1.62),ch=cw*1.62,S=DPR;CFR=mk(cw*S,ch*S);var x=CFR.getContext('2d');x.scale(S,S);cardArt(x,cw,ch,U.o,U.kus);CBK=mk(cw*S,ch*S);x=CBK.getContext('2d');x.scale(S,S);cardBack(x,cw,ch);U.cw=cw;U.ch=ch;}
// 占いの 流れ(結果は 押したときに 決まる。演出は それを 見せるだけ)
function plan(o){
var T=[],t=0,k=RANKC[o.r],has=function(e){return o.ev.indexOf(e)>=0;},i;
T.push([0,function(){U.eye=1;say('ようこそ… 月読みの館へ。水晶玉に 手を かざすよ',2.2);snd('chime');}]);
T.push([0.9,function(){U.hands=1;U.glow=0.35;snd('magic');}]);
t=1.8;
if(has('zombie')){T.push([1.6,function(){U.zombie=1;snd('groan');say('あわわ! 水晶玉に ゾンビが うつった!',2.2);vib(40);U.shk=0.3;}]);
T.push([2.7,function(){U.wipe=0;snd('wipe');say('ちがう ちがう! ふきふき…',1.6);}]);
T.push([3.9,function(){U.zombie=0;U.wipe=-1;say('…よし! きれいに なったよ',1.4);snd('kira');}]);t=4.4;see('zombie');}
var S0=t;
T.push([S0,function(){U.sw=0.35;snd('swirl');say('むむむ… 見えてきた…',2.5);}]);
var steps=k+1;for(i=0;i<=k;i++)(function(i){T.push([S0+0.5+i*(3.2/steps),function(){U.col=i;U.glow=0.5+i*0.18;U.sw=0.5+i*0.15;snd('kira',1+i*0.12);part(10+i*6,BL.bx,BL.by,pc(i),140*u,0.9,4*u,1);U.shk=0.12+i*0.05;if(i>=2)snd('heart');}]);})(i);
if(has('neko')){T.push([S0+0.6,function(){U.cat=0;snd('meow');}]);see('neko');}
var add=0;
if(has('boushi')){T.push([S0+1.6,function(){U.hatOn=true;U.hatV=-BL.hr*9;U.hatY=-0.01;snd('pop');say('あらら! ぼうしが!',1.5);}]);see('boushi');}
if(has('kushami')){T.push([S0+2.6,function(){U.sn=0.01;say('はっ… はっ…',1.2);}]);T.push([S0+3.4,function(){say('はっくしょん!!',1.5);snd('sneeze');U.shk=0.6;U.flash=0.4;U.kus=true;mkCard();vib(60);part(24,BL.hx,BL.hy+BL.hr*0.5,'#ffffff',220*u,0.6,5*u,0);}]);add=1.4;see('kushami');}
var C=S0+3.9+add;
T.push([C-0.6,function(){U.sw=1.2;snd('choir',k>=3?1.26:1);}]);
T.push([C,function(){U.ring=0.001;U.flash=k>=3?1:0.7;U.rays=1;U.shk=0.5+k*0.1;U.glow=1.5;snd('gong');vib(k>=3?120:50);part(50+k*15,BL.bx,BL.by,pc(k),300*u,1.3,5*u,1);say(k>=4?'まんまるの 月が 見えた!!':k>=3?'こ、これは…!!':'見えたよ!',1.8);U.big=k>=4?'満月の 光!':k>=3?'大きな 光!':'';}]);
var E=C+0.9;
T.push([E,function(){U.show=1;U.cardT0=now;U.cardK=has('nimai')?2:1;snd('paper');if(has('nimai'))say('あれ? カードが 2まい くっついてる!',2);}]);
if(has('nimai'))see('nimai');
var V=E+2.6;
T.push([V,function(){U.show=2;U.flipT0=now;snd('flip');U.rays=Math.max(U.rays,0.6);}]);
T.push([V+0.55,function(){snd(k>=3?'fanfare':'bell');if(k>=3){part(70,W/2,H2*0.35,pc(k),360*u,2,6*u,2);U.flash=0.5;}else part(30,W/2,H2*0.4,pc(k),200*u,1.4,5*u,2);U.sw=0.2;U.glow=0.6;}]);
T.push([V+1.0,function(){U.ph='card';U.ff=false;U.hands=0;updBtns();finishDraw();}]);
T.sort(function(a,b){return a[0]-b[0];});return T;
}
function see(k){st.seenEv[k]=(st.seenEv[k]|0)+1;}
var forceK='';
function startDraw(){
if(dead||modal)return;
if(U.ph==='draw'){U.ff=true;sfx('click');return;}
if(U.ph==='card'){closeCard();return;}
var free=st.free!==today();
if(!free){if(!ctx.spend(COST)){say('メダルが たりないみたい。また あしたの むりょうで 見てあげるね',3);snd('boing');try{ctx.toast('メダルが たりないよ');}catch(e){}return;}st.spent+=COST;sfx('coin');}
else{st.free=today();sfx('bet');}
var o=decide(R,forceK);forceK='';
U.o=o;U.kus=false;U.ph='draw';U.t=0;U.ti=0;U.ff=false;U.tl=plan(o);U.col=0;U.glow=0.2;U.sw=0;U.rays=0;U.show=0;U.cat=-1;U.zombie=0;U.wipe=-1;U.hatOn=false;U.hatY=0;U.hatR=0;U.sn=0;U.big='';U.saved=free;U.free=free;
st.draws++;mkCard();updBtns();save();
}
function finishDraw(){mkCard();var o=U.o;st.last={r:o.r,c:o.c,h:o.h,i:o.i,w:o.w,kus:U.kus,om:o.om,ni:U.cardK===2};
if(U.saved&&st.bookDay!==today()){st.bookDay=today();st.got[o.h]=(st.got[o.h]|0)+1;st.days.unshift({d:today(),r:o.r,c:o.c,h:o.h});if(st.days.length>60)st.days.length=60;say('今日の カードは 図鑑に しまっておくね',3);}
else say(U.free?'今日の カードだよ':'おまけの 占いだよ(図鑑は 1日 1まい)',3);
save();}
function closeCard(){U.ph='idle';U.show=0;U.rays=0;U.ring=0;U.col=0;U.glow=0.15;U.cat=-1;U.hatOn=false;U.hatY=0;snd('pop');updBtns();}
function showLast(){if(!st.last||U.ph!=='idle')return;var l=st.last;U.o={r:l.r,c:l.c,h:l.h,i:l.i,w:l.w,ev:[],om:l.om||0};U.kus=!!l.kus;U.cardK=l.ni?2:1;mkCard();U.ph='card';U.show=3;U.flipT0=now-1;updBtns();}
function tickFortune(d){
if(U.ph==='draw'){var dd=d*(U.ff?7:1);U.t+=dd;while(U.ti<U.tl.length&&U.tl[U.ti][0]<=U.t){var f=U.tl[U.ti][1];U.ti++;f();if(dead)return;}}
else{U.idleT-=d;if(U.ph==='idle'&&U.idleT<=0){U.idleT=6+R()*4;say(IDLE[Math.floor(R()*IDLE.length)],3);if(R()<0.3)snd('owl');}}
U.blink-=d;if(U.blink<=0){U.eye=0.05;if(U.blink<-0.12){U.eye=1;U.blink=2+R()*3;}}
U.bubT-=d;U.flash=Math.max(0,U.flash-d*2.2);U.shk=Math.max(0,U.shk-d*1.6);U.rays=U.ph==='idle'?Math.max(0,U.rays-d):U.rays;
if(U.ph==='idle'){U.glow+=(0.15+0.05*Math.sin(now*2)-U.glow)*d*2;U.sw=Math.max(0,U.sw-d);U.hands=Math.max(0,U.hands-d*2);}
if(U.cat>=0)U.cat+=d;if(U.ring>0){U.ring+=d;if(U.ring>1.2)U.ring=0;}
if(U.wipe>=0)U.wipe+=d;
if(U.sn>0){U.sn+=d;if(U.sn>1.6)U.sn=0;}
if(U.hatOn&&U.hatY!==0){U.hatV+=BL.hr*22*d;U.hatY+=U.hatV*d;U.hatR+=d*9;if(U.hatY>=0&&U.hatV>0){U.hatY=0;U.hatOn=false;U.hatR=0;snd('boing');say('…ちょっと ななめ?',1.2);}}
for(var i=0;i<U.parts.length;i++){var p=U.parts[i];p.l+=d;if(p.l>p.d){U.parts.splice(i,1);i--;continue;}p.x+=p.vx*d;p.y+=p.vy*d;p.vy+=(p.k===2?160:40)*u*d;p.vx*=1-d*0.8;p.r+=d*4;}
}
function drawFortune(){
var x=g,i;x.setTransform(DPR,0,0,DPR,0,0);
var sx=U.shk>0?(R()-0.5)*U.shk*14*u:0,sy=U.shk>0?(R()-0.5)*U.shk*10*u:0;
x.drawImage(BG,0,0,W,H2);
x.save();x.translate(sx,sy);
// 光の すじ
if(U.rays>0.01){x.globalCompositeOperation='lighter';var col=exc(U.col,now),rl=Math.max(W,H2);x.save();x.translate(BL.bx,BL.by);x.rotate(now*0.4);for(i=0;i<14;i++){x.rotate(TAU/14);x.fillStyle=U.col>=4?hsl(i*26+now*120,100,65):col;x.globalAlpha=0.16*U.rays;x.beginPath();x.moveTo(0,0);x.lineTo(rl,-rl*0.09);x.lineTo(rl,rl*0.09);x.fill();}x.restore();x.globalAlpha=1;x.globalCompositeOperation='source-over';}
x.drawImage(BOOTH,0,0,W,H2);
drawDoll(x);x.drawImage(TABLE,0,0,W,H2);drawBall(x);drawHands(x);x.drawImage(FRONT,0,0,W,H2);
// 出口の 光
if(U.show===1){x.globalCompositeOperation='lighter';x.fillStyle=RG(x,BL.cx,BL.sy,0,BL.cx,BL.sy,BL.bw*0.35,[0,exc(RANKC[U.o.r]>=3?3:U.col,now),1,'rgba(0,0,0,0)']);x.globalAlpha=0.6+0.3*Math.sin(now*10);x.fillRect(BL.cx-BL.bw*0.4,BL.sy-BL.bw*0.3,BL.bw*0.8,BL.bw*0.6);x.globalAlpha=1;x.globalCompositeOperation='source-over';}
drawCat(x);
if(U.ring>0){var rk2=eout(U.ring/1.2);x.globalCompositeOperation='lighter';x.strokeStyle=U.col>=4?hsl(now*300,100,65):exc(U.col,now);x.globalAlpha=1-rk2;x.lineWidth=18*u*(1-rk2)+2;x.beginPath();x.arc(BL.bx,BL.by,BL.br*(1+rk2*8),0,TAU);x.stroke();x.lineWidth=6*u*(1-rk2)+1;x.beginPath();x.arc(BL.bx,BL.by,BL.br*(1+rk2*5),0,TAU);x.stroke();x.globalAlpha=1;x.globalCompositeOperation='source-over';}
if(U.ph==='idle'){var iy=(BL.top+BL.bh+H2)/2,ifs=Math.max(14,Math.round(15*u));if(iy<H2-ifs){x.font='700 '+ifs+'px '+SANS;x.textAlign='center';x.textBaseline='middle';x.fillStyle='#f2cf75';x.fillText(st.free!==today()?'🌙 今日の むりょう占い: のこり 1回':'今日の むりょうは つかったよ(つぎは 🪙'+COST+'まい)',W/2,iy-ifs*0.7);x.fillStyle='#bfa6ff';x.fillText('図鑑の カード '+Object.keys(st.got).length+' / '+HINTS.length+' しゅるい',W/2,iy+ifs*0.75);}}
x.restore();
// 出てくる カード
if(U.show&&CFR)drawCard(x);
// つぶ
x.globalCompositeOperation='lighter';
for(i=0;i<U.parts.length;i++){var p=U.parts[i],a=1-p.l/p.d;x.globalAlpha=a;x.fillStyle=p.c;if(p.k===2){x.save();x.translate(p.x,p.y);x.rotate(p.r);x.fillRect(-p.s,-p.s*0.4,p.s*2,p.s*0.8);x.restore();}else if(p.k===1){starP(x,p.x,p.y,p.s*1.4,p.s*0.5,4,p.r);x.fill();}else{x.beginPath();x.arc(p.x,p.y,p.s,0,TAU);x.fill();}}
x.globalAlpha=1;x.globalCompositeOperation='source-over';
if(U.big&&U.ph==='draw'&&U.show<2){var fs=Math.round(34*u);x.font='900 '+fs+'px '+MIN;x.textAlign='center';x.textBaseline='middle';x.lineWidth=6;x.strokeStyle='#2a0a40';var byy=BL.ty+BL.bw*0.12;x.strokeText(U.big,W/2,byy);x.fillStyle=U.col>=4?hsl(now*200,100,70):'#ffe08a';x.fillText(U.big,W/2,byy);}
if(U.sn>0.6&&U.sn<1.4){var f2=Math.round(40*u);x.save();x.translate(BL.hx+BL.hr*1.6,BL.hy-BL.hr*0.4);x.rotate(-0.15);x.font='900 '+f2+'px '+SANS;x.textAlign='center';x.lineWidth=7;x.strokeStyle='#fff';x.strokeText('くしょん!',0,0);x.fillStyle='#e0306a';x.fillText('くしょん!',0,0);x.restore();}
bubble(x);
if(U.flash>0){x.fillStyle='rgba(255,250,235,'+Math.min(1,U.flash)+')';x.fillRect(0,0,W,H2);}
if(U.ph==='draw'&&!U.ff&&U.show<2){x.font='700 14px '+SANS;x.textAlign='right';x.textBaseline='bottom';x.fillStyle='rgba(255,240,200,.7)';x.fillText('タップで はやく',W-10,H2-6);}
}
function drawCard(x){
var cw=U.cw,ch=U.ch,cx,cy,sc,fl=1,img=CFR,a;
if(U.show===1){var k=eout((now-U.cardT0)/(2.4/(U.ff?5:1)));sc=0.32;cx=BL.cx;cy=BL.sy+ch*sc*(k-0.5);
x.save();x.beginPath();x.rect(0,BL.sy,W,H2);x.clip();
if(U.cardK===2){x.save();x.translate(cx+cw*sc*0.12,cy+ch*sc*0.04);x.rotate(0.06);x.drawImage(CBK,-cw*sc/2,-ch*sc/2,cw*sc,ch*sc);x.restore();}
x.drawImage(CBK,cx-cw*sc/2,cy-ch*sc/2,cw*sc,ch*sc);x.restore();return;}
a=U.show===3?1:eout((now-U.flipT0)/0.6);cx=BL.cx+(W/2-BL.cx)*a;cy=BL.sy+(H2*0.5-BL.sy)*a;sc=0.32+0.68*a;
fl=Math.cos(PI*Math.min(1,a));if(fl>0)img=CBK;fl=Math.abs(fl);
x.fillStyle='rgba(6,2,16,'+(0.55*a)+')';x.fillRect(0,0,W,H2);
x.save();x.translate(cx,cy);x.scale(fl*sc,sc);
if(RANKC[U.o.r]>=3&&img===CFR){x.globalCompositeOperation='lighter';x.fillStyle=RG(x,0,0,cw*0.3,0,0,cw*0.9,[0,exc(RANKC[U.o.r],now),1,'rgba(0,0,0,0)']);x.globalAlpha=0.35+0.15*Math.sin(now*4);x.fillRect(-cw,-ch,cw*2,ch*2);x.globalAlpha=1;x.globalCompositeOperation='source-over';}
x.drawImage(img,-cw/2,-ch/2,cw,ch);x.restore();
if(U.cardK===2&&a>0.9){var nf=Math.max(14,Math.round(cw*0.05));x.font='700 '+nf+'px '+SANS;var L=wrapT(x,OMAKE[U.o.om],cw*0.8),nh=L.length*nf*1.4+16,nw=cw*0.92;x.save();x.translate(W/2,cy+ch*sc/2-nh*0.2);x.rotate(-0.035);x.fillStyle='#fff6e0';rr(x,-nw/2,-nh/2,nw,nh,10);x.fill();x.strokeStyle='#f2cf75';x.lineWidth=2;x.stroke();
x.fillStyle='#5a2a20';x.textAlign='center';x.textBaseline='middle';for(var i=0;i<L.length;i++)x.fillText(L[i],0,(i-(L.length-1)/2)*nf*1.4);x.restore();}
if(U.ph==='card'){x.font='700 14px '+SANS;x.textAlign='center';x.textBaseline='bottom';x.fillStyle='rgba(255,240,200,.85)';x.fillText('タップで とじる',W/2,H2-6);}
}
// ================= 2) 記念写真の機械 =================
var P={ph:'edit',cat:'bg',o:{bg:0,hat:1,fuku:0,pose:0,kao:0,waku:1,st:0,moji:1,txt:''},stamps:[],dirty:true,img:null,t:0,cnt:0,flash:0,print:0,rect:{x:0,y:0,w:1,h:1},bob:0};
var PW=600,PHh=800,BGC={},forceB=0;
function layoutPhoto(){
var pnh=Math.min(150,H2*0.3);pn.style.height=pnh+'px';
P.dirty=true;var aw=W*0.9,ah=H2-pnh-24,pw=Math.min(aw,ah*0.75),ph=pw/0.75;P.rect={x:(W-pw)/2,y:10+(ah-ph)/2,w:pw,h:ph};
}
function renderPhoto(x,w,h,o,stamps,bob){
var s=w/PW;x.save();x.scale(s,s);
if(!BGC[o.bg]){BGC[o.bg]=mk(PW,PHh);bgArt(BGC[o.bg].getContext('2d'),PW,PHh,o.bg);}
x.drawImage(BGC[o.bg],0,0,PW,PHh);
avatar(x,PW*0.5,PHh*0.9,PHh*0.105,o,bob||0);
if(o.bomb)bombArt(x,o.bomb|0);
for(var i=0;i<stamps.length;i++){var sp=stamps[i];stampArt(x,sp.k,sp.x*PW,sp.y*PHh,sp.s*PW,sp.r);}
frameArt(x,PW,PHh,o.waku|0);
var tx=o.moji===6?(o.txt||''):o.moji>0?PH.moji.o[o.moji]:'';
if(tx){var fs=tx.length>10?38:46;x.font='900 '+fs+'px '+SANS;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=10;x.strokeStyle='#3a1460';x.strokeText(tx,PW/2,PHh*0.1);x.lineWidth=4;x.strokeStyle='#fff';x.strokeText(tx,PW/2,PHh*0.1);x.fillStyle='#ff6aa8';x.fillText(tx,PW/2,PHh*0.1);}
x.font='700 22px '+SANS;x.textAlign='right';x.textBaseline='bottom';x.fillStyle='rgba(255,255,255,.85)';x.lineWidth=4;x.strokeStyle='rgba(30,10,50,.7)';var dt=todayJ()+' オブラ・エテルナ';x.strokeText(dt,PW-40,PHh-36);x.fillText(dt,PW-40,PHh-36);
x.restore();}
// うつりこみ(ときどき 写真に なにかが 入る。笑える おまけ)
function bombArt(x,k){var i;x.save();x.lineJoin='round';
if(k===1){var cx=PW*0.84,cy=PHh*0.83;x.fillStyle='#16101e';x.beginPath();x.arc(cx,cy,52,0,TAU);x.fill();x.beginPath();x.moveTo(cx-48,cy-18);x.lineTo(cx-40,cy-74);x.lineTo(cx-10,cy-46);x.moveTo(cx+48,cy-18);x.lineTo(cx+40,cy-74);x.lineTo(cx+10,cy-46);x.fill();x.fillRect(cx-60,cy+20,120,80);
x.fillStyle='#ffe060';x.beginPath();x.ellipse(cx-20,cy-6,11,15,0,0,TAU);x.ellipse(cx+20,cy-6,11,15,0,0,TAU);x.fill();x.fillStyle='#16101e';x.fillRect(cx-22,cy-18,4,24);x.fillRect(cx+18,cy-18,4,24);x.fillStyle='#ff9ab8';x.beginPath();x.moveTo(cx-6,cy+12);x.lineTo(cx+6,cy+12);x.lineTo(cx,cy+19);x.fill();
x.strokeStyle='rgba(255,255,255,.6)';x.lineWidth=2;x.beginPath();for(i=-1;i<=1;i+=2){x.moveTo(cx+i*14,cy+16);x.lineTo(cx+i*50,cy+10);x.moveTo(cx+i*14,cy+20);x.lineTo(cx+i*50,cy+24);}x.stroke();
x.fillStyle='#16101e';x.beginPath();x.ellipse(cx-70,cy+50,22,14,-0.3,0,TAU);x.fill();x.fillStyle='#ffb0c8';x.beginPath();x.arc(cx-76,cy+46,4,0,TAU);x.arc(cx-66,cy+44,4,0,TAU);x.fill();}
else if(k===2){var ux=PW*0.76,uy=PHh*0.24;x.globalCompositeOperation='lighter';x.fillStyle=LG(x,ux,uy,ux,uy+260,[0,'rgba(170,255,200,.45)',1,'rgba(170,255,200,0)']);x.beginPath();x.moveTo(ux-24,uy+10);x.lineTo(ux+24,uy+10);x.lineTo(ux+80,uy+260);x.lineTo(ux-80,uy+260);x.fill();x.globalCompositeOperation='source-over';
x.fillStyle='rgba(180,240,255,.85)';x.beginPath();x.ellipse(ux,uy-12,30,26,0,PI,TAU);x.fill();x.fillStyle=LG(x,0,uy-12,0,uy+16,[0,'#e8ecf4',1,'#7a8098']);x.beginPath();x.ellipse(ux,uy,78,20,-0.08,0,TAU);x.fill();x.strokeStyle='#3a3a50';x.lineWidth=3;x.stroke();
for(i=0;i<6;i++){x.fillStyle=['#ff5a7a','#ffe060','#5aff9a'][i%3];x.beginPath();x.arc(ux-55+i*22,uy+4-Math.abs(i-2.5)*1.5,5,0,TAU);x.fill();}
x.fillStyle='#7ae07a';x.beginPath();x.arc(ux,uy-20,9,0,TAU);x.fill();x.fillStyle='#16101e';x.beginPath();x.arc(ux-3,uy-21,2.2,0,TAU);x.arc(ux+3,uy-21,2.2,0,TAU);x.fill();}
else{var gx=PW*0.12,gy=PHh*0.5;x.fillStyle='rgba(255,255,255,.9)';x.beginPath();x.moveTo(gx-60,gy+90);x.lineTo(gx-60,gy-10);x.arc(gx,gy-10,60,PI,0);x.lineTo(gx+60,gy+90);for(i=0;i<4;i++){x.quadraticCurveTo(gx+45-i*30,gy+70,gx+30-i*30,gy+90);}x.closePath();x.fill();x.strokeStyle='#8a80b0';x.lineWidth=3;x.stroke();
x.fillStyle='#2a1a3a';x.beginPath();x.ellipse(gx-12,gy-14,8,11,0,0,TAU);x.ellipse(gx+22,gy-14,8,11,0,0,TAU);x.fill();x.fillStyle='#ff9ab8';x.beginPath();x.ellipse(gx+5,gy+12,10,7,0,0,PI);x.fill();x.fillStyle='rgba(255,140,170,.5)';x.beginPath();x.ellipse(gx-26,gy+4,9,5,0,0,TAU);x.ellipse(gx+36,gy+4,9,5,0,0,TAU);x.fill();}
x.restore();}
function photoImg(){if(!P.img||P.dirty){var S=Math.min(2,DPR)*P.rect.w/PW;P.img=mk(PW*S,PHh*S);renderPhoto(P.img.getContext('2d'),PW*S,PHh*S,P.o,P.stamps,0);P.dirty=false;}return P.img;}
function buildPanel(){
pcat.innerHTML='';PHK.forEach(function(k){var b=document.createElement('button');b.textContent=PH[k].n;if(k===P.cat)b.className='on';b.onclick=function(){if(dead)return;sfx('click');P.cat=k;buildPanel();};pcat.appendChild(b);});
popt.innerHTML='';var c=P.cat,o=PH[c].o;
o.forEach(function(nm,i){var b=document.createElement('button');b.textContent=nm;if(P.o[c]===i)b.className='on';b.onclick=function(){if(dead||P.ph==='count')return;P.o[c]=i;P.o.bomb=0;P.dirty=true;sfx('click');snd('pop');buildPanel();};popt.appendChild(b);});
if(c==='st'){var b1=document.createElement('button');b1.textContent='↩ 1つ もどす';b1.onclick=function(){P.stamps.pop();P.dirty=true;sfx('click');};popt.appendChild(b1);var b2=document.createElement('button');b2.textContent='ぜんぶ けす';b2.onclick=function(){P.stamps=[];P.dirty=true;sfx('click');};popt.appendChild(b2);}
pin.style.display=c==='moji'&&P.o.moji===6?'block':'none';phint.style.display=c==='st'?'block':'none';pin.value=P.o.txt||'';
}
pin.addEventListener('input',function(){P.o.txt=pin.value.slice(0,14);P.dirty=true;});
function startShot(){if(dead||modal||P.ph==='count')return;P.ph='count';P.t=0;P.cnt=3;snd('beep');updBtns();}
function tickPhoto(d){
P.flash=Math.max(0,P.flash-d*1.8);
if(P.ph==='count'){P.t+=d;var c=3-Math.floor(P.t/0.8);P.bob=Math.abs(Math.sin(P.t*PI/0.8))*PHh*0.025;
if(c!==P.cnt&&c>0){P.cnt=c;snd('beep');}
if(P.t>=2.4&&P.cnt>0){P.cnt=0;P.flash=1;P.bob=0;snd('shutter');snd('flash');vib(30);P.ph='print';P.print=0;st.photos++;P.o.bomb=R()<0.2?1+Math.floor(R()*3):0;if(forceB){P.o.bomb=forceB;forceB=0;}P.dirty=true;if(P.o.bomb){st.bombs=(st.bombs|0)+1;later(1.3,function(){snd(P.o.bomb===1?'meow':P.o.bomb===2?'magic':'boing');});}var a=JSON.parse(JSON.stringify({o:P.o,s:P.stamps}));st.album.unshift(a);if(st.album.length>12)st.album.length=12;save();updBtns();}}
if(P.ph==='print'){P.print+=d;if(P.print>2.6){P.ph='edit';}}
}
function drawPhotoRoom(){
var x=g,r=P.rect,i;x.setTransform(DPR,0,0,DPR,0,0);x.drawImage(BG,0,0,W,H2);
x.fillStyle='rgba(12,4,30,.55)';x.fillRect(0,0,W,H2);
// きかいの わく
x.fillStyle=LG(x,0,r.y-12,0,r.y+r.h+12,[0,'#6a2ab0',1,'#2a0a50']);rr(x,r.x-12,r.y-10,r.w+24,r.h+20,18);x.fill();x.strokeStyle='#f2cf75';x.lineWidth=2;x.stroke();
for(i=0;i<8;i++){x.fillStyle=hsl(now*120+i*45,90,70);x.beginPath();x.arc(r.x-4+(r.w+8)*i/7,r.y-4,3,0,TAU);x.fill();}
if(P.ph==='count'){var S=Math.min(2,DPR)*r.w/PW;if(!P.live||P.live.width!==Math.round(PW*S)){P.live=mk(PW*S,PHh*S);}var lx=P.live.getContext('2d');lx.setTransform(1,0,0,1,0,0);lx.clearRect(0,0,P.live.width,P.live.height);renderPhoto(lx,P.live.width,P.live.height,P.o,P.stamps,P.bob);x.drawImage(P.live,r.x,r.y,r.w,r.h);}
else x.drawImage(photoImg(),r.x,r.y,r.w,r.h);
if(P.ph==='count'&&P.cnt>0){var k=(P.t%0.8)/0.8,fs=Math.round(120*u*(1.3-k*0.4));x.font='900 '+fs+'px '+SANS;x.textAlign='center';x.textBaseline='middle';x.globalAlpha=1-k*0.5;x.lineWidth=10;x.strokeStyle='#3a1460';x.strokeText(''+P.cnt,W/2,r.y+r.h*0.45);x.fillStyle='#ffe08a';x.fillText(''+P.cnt,W/2,r.y+r.h*0.45);x.globalAlpha=1;}
if(P.ph==='print'){var k2=eout(P.print/0.9),f3=Math.round(54*u);x.save();x.translate(W/2,r.y+r.h*0.5);x.rotate((1-k2)*-0.3);x.scale(0.6+0.4*k2,0.6+0.4*k2);x.font='900 '+f3+'px '+SANS;x.textAlign='center';x.textBaseline='middle';x.lineWidth=9;x.strokeStyle='#fff';var pt=P.print<1.2?'パシャ!':P.o.bomb?'あれ? なにか うつってる!?':'できた!';var mw3=x.measureText(pt).width,sc3=k2*0.4+0.6;if(mw3*sc3>r.w*0.92){x.font='900 '+Math.floor(f3*r.w*0.92/(mw3*sc3))+'px '+SANS;}x.strokeText(pt,0,0);x.fillStyle='#e0306a';x.fillText(pt,0,0);x.restore();
if(P.print>1.2){x.font='700 15px '+SANS;x.fillStyle='#fff3c8';x.textAlign='center';x.fillText('💾 保存 で 写真を とっておけるよ',W/2,r.y+r.h*0.62);}}
if(P.flash>0){x.fillStyle='rgba(255,255,255,'+P.flash+')';x.fillRect(0,0,W,H2);}
}
function photoTap(px,py){var r=P.rect;if(P.ph!=='edit'||P.cat!=='st')return false;if(px<r.x||px>r.x+r.w||py<r.y||py>r.y+r.h)return false;if(P.stamps.length>=14){try{ctx.toast('スタンプは 14こ までだよ');}catch(e){}return true;}
P.stamps.push({k:P.o.st|0,x:(px-r.x)/r.w,y:(py-r.y)/r.h,s:0.05+R()*0.03,r:(R()-0.5)*0.8});P.dirty=true;snd('pop');return true;}
function photoURL(){var c=mk(720,960);renderPhoto(c.getContext('2d'),720,960,P.o,P.stamps,0);try{return c.toDataURL('image/png');}catch(e){return '';}}
function savePhoto(){
if(P.ph==='count')return;var url=photoURL();if(!url){try{ctx.toast('保存できなかったよ');}catch(e){}return;}
var d=new Date(),fn='obra_kinen_'+d.getFullYear()+(d.getMonth()+1)+d.getDate()+'_'+d.getHours()+d.getMinutes()+'.png';
var m=openModal('<h2>📸 記念写真</h2><img class="otk-img" alt="記念写真"><a class="otk-dl" download="'+fn+'">💾 画像を 保存する</a><p class="otk-note">iPhone は 写真を <b>長おし</b> して「写真に 追加」でも 保存できるよ。<br>写真は この 端末の 中だけ。人の 顔は 写していないよ。</p>');
m.querySelector('img').src=url;m.querySelector('a').href=url;}
function openAlbum(){
var m=openModal('<h2>🖼 アルバム</h2><p>さいきん 撮った 写真(12まいまで)。タップすると その 写真の かざりに もどせるよ。</p><div class="otk-al"></div>'+(st.album.length?'':'<p>まだ ないよ。📸 パシャ! で 撮ってみてね</p>')+'<p class="otk-note">これまでに 撮った 数: '+st.photos+'まい</p>');
var al=m.querySelector('.otk-al');st.album.forEach(function(a){var c=mk(180,240);renderPhoto(c.getContext('2d'),180,240,a.o,a.s||[],0);c.onclick=function(){P.o=JSON.parse(JSON.stringify(a.o));P.stamps=JSON.parse(JSON.stringify(a.s||[]));P.dirty=true;buildPanel();closeModal();snd('pop');};al.appendChild(c);});}
// ================= 3) 光の噴水ショー(three) =================
var FN=null,BEAT=0.625,SHOW=61;
var SECT=[[0,'はじまり … しずかな 月'],[5,'月の しずく'],[15,'星の なみ'],[25,'光の おどり'],[35,'のぼれ! 光の 柱'],[45,'フィナーレ!'],[52.5,'おやすみ、月の 館']];
function sect(T){var i=0;while(i+1<SECT.length&&T>=SECT[i+1][0])i++;return i;}
function initFountain(){
FN={on:false,T:0,fast:1,view:0,sec:-1,lb:-1,fail:false,J:[],fl:0,shk:0,songT:0,ev:null,ei:0,done:0,beams:[],rk:[]};
var i,J=FN.J;
J.push({x:0,z:0,dx:0,dz:0,H:13,h:0,ht:0,ln:0,lt:0,c:[0.4,0.7,1],ct:[0.4,0.7,1],acc:0,g:0});
for(i=0;i<12;i++){var a=i*TAU/12;J.push({x:Math.cos(a)*3.2,z:Math.sin(a)*3.2,dx:Math.cos(a),dz:Math.sin(a),H:7,h:0,ht:0,ln:0,lt:0,c:[0.3,0.6,1],ct:[0.3,0.6,1],acc:0,g:1,i:i,a:a});}
for(i=0;i<16;i++){var a2=i*TAU/16+0.2;J.push({x:Math.cos(a2)*6.3,z:Math.sin(a2)*6.3,dx:Math.cos(a2),dz:Math.sin(a2),H:4.6,h:0,ht:0,ln:0,lt:0,c:[0.6,0.3,1],ct:[0.6,0.3,1],acc:0,g:2,i:i,a:a2});}
if(!THREE){FN.fail=true;return;}
try{
var r=new THREE.WebGLRenderer({canvas:glc,antialias:!lowQ,alpha:false,powerPreference:'high-performance'});
r.setPixelRatio(Math.min(lowQ?1:1.5,window.devicePixelRatio||1));r.setSize(W,H2,false);glc.style.width=W+'px';glc.style.height=H2+'px';r.setClearColor(0x070418,1);
FN.r=r;var sc=new THREE.Scene();FN.sc=sc;sc.fog=new THREE.Fog(0x0a0620,30,80);
var cam=new THREE.PerspectiveCamera(50,W/H2,0.1,200);FN.cam=cam;
var dot=mk(64,64),dx=dot.getContext('2d');dx.fillStyle=RG(dx,32,32,0,32,32,32,[0,'rgba(255,255,255,1)',0.25,'rgba(255,255,255,.8)',1,'rgba(255,255,255,0)']);dx.fillRect(0,0,64,64);
FN.dotT=new THREE.CanvasTexture(dot);
// 空と 月
var sky=mk(16,256),sx=sky.getContext('2d');sx.fillStyle=LG(sx,0,0,0,256,[0,'#04020e',0.6,'#1a0a40',1,'#3a1a5a']);sx.fillRect(0,0,16,256);FN.skyT=new THREE.CanvasTexture(sky);sc.background=FN.skyT;
var mc=mk(256,256),mx=mc.getContext('2d');mx.fillStyle=RG(mx,128,128,0,128,128,128,[0,'rgba(255,248,220,1)',0.28,'rgba(255,240,190,1)',0.32,'rgba(255,230,170,.35)',1,'rgba(255,220,160,0)']);mx.fillRect(0,0,256,256);
FN.moonT=new THREE.CanvasTexture(mc);var moon=new THREE.Sprite(new THREE.SpriteMaterial({map:FN.moonT,transparent:true,depthWrite:false,fog:false}));moon.position.set(-18,26,-45);moon.scale.set(22,22,1);sc.add(moon);
var sg=new THREE.BufferGeometry(),sp=new Float32Array(700*3);for(i=0;i<700;i++){var th=R()*TAU,ph=R()*1.2+0.15,rad=90;sp[i*3]=Math.cos(th)*Math.cos(ph)*rad;sp[i*3+1]=Math.sin(ph)*rad*0.7;sp[i*3+2]=Math.sin(th)*Math.cos(ph)*rad;}
sg.setAttribute('position',new THREE.BufferAttribute(sp,3));FN.stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xfff4d8,size:0.5,map:FN.dotT,transparent:true,depthWrite:false,fog:false}));sc.add(FN.stars);
// ゆかと 池
var fl=new THREE.Mesh(new THREE.CircleGeometry(60,40),new THREE.MeshBasicMaterial({color:0x1a0c34}));fl.rotation.x=-PI/2;fl.position.y=-0.3;sc.add(fl);
var tc=mk(256,256),tx=tc.getContext('2d');tx.fillStyle='#1a0c34';tx.fillRect(0,0,256,256);tx.strokeStyle='rgba(242,207,117,.35)';tx.lineWidth=2;for(i=1;i<8;i++){tx.beginPath();tx.arc(128,128,i*16,0,TAU);tx.stroke();}for(i=0;i<16;i++){var a3=i*TAU/16;tx.beginPath();tx.moveTo(128,128);tx.lineTo(128+Math.cos(a3)*128,128+Math.sin(a3)*128);tx.stroke();}
FN.flT=new THREE.CanvasTexture(tc);var plaza=new THREE.Mesh(new THREE.RingGeometry(9.6,20,48),new THREE.MeshBasicMaterial({map:FN.flT}));plaza.rotation.x=-PI/2;plaza.position.y=-0.25;sc.add(plaza);
FN.water=new THREE.Mesh(new THREE.CircleGeometry(9.2,48),new THREE.MeshBasicMaterial({color:0x0a1840,transparent:true,opacity:0.82,depthWrite:false}));FN.water.rotation.x=-PI/2;FN.water.position.y=0;FN.water.renderOrder=1;sc.add(FN.water);
var rim=new THREE.Mesh(new THREE.TorusGeometry(9.4,0.38,8,64),new THREE.MeshBasicMaterial({color:0xb8924a}));rim.rotation.x=PI/2;rim.position.y=0.15;sc.add(rim);
var rim2=new THREE.Mesh(new THREE.TorusGeometry(3.9,0.18,6,40),new THREE.MeshBasicMaterial({color:0x8a6a3a}));rim2.rotation.x=PI/2;rim2.position.y=0.05;sc.add(rim2);
// 奥の 館(アーチと 塔の かげ・窓の 明かり)
var dark=new THREE.MeshBasicMaterial({color:0x140828}),bx=new THREE.BoxGeometry(1,1,1);FN.bx=bx;FN.dark=dark;
for(i=0;i<9;i++){var aa=PI*0.55+i*PI*0.11,m=new THREE.Mesh(bx,dark);m.scale.set(4,6+(i%3)*2,3);m.position.set(Math.cos(aa)*34,3+(i%3),-Math.sin(aa)*34*-1);m.lookAt(0,m.position.y,0);sc.add(m);}
var tw=new THREE.Mesh(new THREE.ConeGeometry(3,22,6),dark);tw.position.set(14,10,-38);sc.add(tw);FN.twG=tw.geometry;
var wg=new THREE.BufferGeometry(),wp=new Float32Array(140*3);for(i=0;i<140;i++){var ab=PI*0.5+R()*PI*1.0,rb=31+R()*2;wp[i*3]=Math.cos(ab)*rb*-1;wp[i*3+1]=1+R()*8;wp[i*3+2]=-Math.abs(Math.sin(ab))*rb;if(i<30){wp[i*3]=14+(R()-0.5)*3*(1-(i/30));wp[i*3+1]=2+i*0.6;wp[i*3+2]=-37;}}
wg.setAttribute('position',new THREE.BufferAttribute(wp,3));sc.add(new THREE.Points(wg,new THREE.PointsMaterial({color:0xffc870,size:0.6,map:FN.dotT,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})));FN.wg=wg;
// 水の つぶ
var MP=lowQ?2600:4200;FN.MP=MP;FN.pi=0;FN.pv=new Float32Array(MP*3);
var pg=new THREE.BufferGeometry(),pp=new Float32Array(MP*3),pc=new Float32Array(MP*3);for(i=0;i<MP;i++)pp[i*3+1]=-999;
pg.setAttribute('position',new THREE.BufferAttribute(pp,3));pg.setAttribute('color',new THREE.BufferAttribute(pc,3));FN.pg=pg;
FN.pm=new THREE.PointsMaterial({size:lowQ?0.3:0.26,map:FN.dotT,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
var pts=new THREE.Points(pg,FN.pm);pts.frustumCulled=false;pts.renderOrder=3;sc.add(pts);
FN.mm=new THREE.PointsMaterial({size:0.34,map:FN.dotT,vertexColors:true,transparent:true,opacity:0.22,depthWrite:false,blending:THREE.AdditiveBlending});
var mir=new THREE.Points(pg,FN.mm);mir.scale.y=-1;mir.frustumCulled=false;mir.renderOrder=2;sc.add(mir);
// 水の すじ(つぶの 動いた あとを 線で つなぐ。つぶつぶ でなく 水の 流れに 見せる)
var lg=new THREE.BufferGeometry(),lp=new Float32Array(MP*6),lc=new Float32Array(MP*6);for(i=0;i<MP*2;i++)lp[i*3+1]=-999;
lg.setAttribute('position',new THREE.BufferAttribute(lp,3));lg.setAttribute('color',new THREE.BufferAttribute(lc,3));FN.lg=lg;
FN.lm=new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0.85,depthWrite:false,blending:THREE.AdditiveBlending});var ls=new THREE.LineSegments(lg,FN.lm);ls.frustumCulled=false;ls.renderOrder=3;sc.add(ls);
// 水の 柱(ふきだし口から 上へ うすく 光る 筒)
var cc=mk(8,128),cx2=cc.getContext('2d');cx2.fillStyle=LG(cx2,0,128,0,0,[0,'rgba(255,255,255,1)',0.55,'rgba(255,255,255,.55)',1,'rgba(255,255,255,0)']);cx2.fillRect(0,0,8,128);FN.colT=new THREE.CanvasTexture(cc);
FN.colG=new THREE.CylinderGeometry(0.07,0.2,1,10,1,true);FN.colG.translate(0,0.5,0);FN.ax=new THREE.Vector3();FN.o3=new THREE.Object3D();FN.cc=new THREE.Color();
// 柱は 1つの まとめた 形で(描く回数を 1回に)。うすさは 色の 明るさで
FN.colIM=new THREE.InstancedMesh(FN.colG,new THREE.MeshBasicMaterial({map:FN.colT,color:0xffffff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}),J.length);FN.colIM.frustumCulled=false;FN.colIM.renderOrder=3;
for(i=0;i<J.length;i++){FN.colIM.setColorAt(i,FN.cc.setRGB(0,0,0));}sc.add(FN.colIM);
// 花火
var FP=lowQ?900:1400;FN.FP=FP;FN.fi=0;FN.fv=new Float32Array(FP*3);FN.fl2=new Float32Array(FP*2);FN.fc=new Float32Array(FP*3);
var fg=new THREE.BufferGeometry(),fp=new Float32Array(FP*3),fc=new Float32Array(FP*3);for(i=0;i<FP;i++)fp[i*3+1]=-999;
fg.setAttribute('position',new THREE.BufferAttribute(fp,3));fg.setAttribute('color',new THREE.BufferAttribute(fc,3));FN.fg=fg;
FN.fm=new THREE.PointsMaterial({size:0.85,map:FN.dotT,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});var fpt=new THREE.Points(fg,FN.fm);fpt.frustumCulled=false;fpt.renderOrder=4;sc.add(fpt);
FN.rk=[];
// 池の 明かり
FN.glM=[];FN.glG=new THREE.PlaneGeometry(1,1);for(i=0;i<J.length;i++){var sm=new THREE.MeshBasicMaterial({map:FN.dotT,color:0xffffff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});var s2=new THREE.Mesh(FN.glG,sm);s2.rotation.x=-PI/2;s2.position.set(J[i].x,0.04,J[i].z);s2.scale.set(2,2,1);s2.renderOrder=2;sc.add(s2);J[i].spr=s2;FN.glM.push(sm);}
// 光の 柱
FN.beams=[];var bg=new THREE.CylinderGeometry(0.03,0.22,40,6,1,true);bg.translate(0,20,0);FN.bg=bg;
for(i=0;i<8;i++){var bm=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false});var be=new THREE.Mesh(bg,bm);var a4=i*TAU/8;be.position.set(Math.cos(a4)*10.5,0,Math.sin(a4)*10.5);sc.add(be);FN.beams.push(be);}
}catch(e){FN.fail=true;FN.r=null;}
}
function setC(a,r,g2,b){a[0]=r;a[1]=g2;a[2]=b;}
function hueC(a,h,l){var c=new Array(3);h=((h%1)+1)%1;var k=function(n){var kk=(n+h*12)%12;return l-0.5*Math.min(l,1-l)*2*Math.max(-1,Math.min(kk-3,9-kk,1));};a[0]=k(0);a[1]=k(8);a[2]=k(4);}
function choreo(T){
var J=FN.J,b=T/BEAT,ph=b%1,pul=Math.exp(-ph*3.2),bi=Math.floor(b),sc2=sect(T),i,j,e;
for(i=0;i<J.length;i++){j=J[i];j.lt=0;}
if(sc2===0){var k=ease(T/5);J[0].ht=0.15+0.45*k;setC(J[0].ct,0.5,0.75,1);for(i=1;i<J.length;i++){J[i].ht=0;}}
else if(sc2===1){J[0].ht=0.45;setC(J[0].ct,0.6,0.85,1);for(i=1;i<J.length;i++){j=J[i];if(j.g===1){var on=(j.i%2)===(bi%2);j.ht=on?0.25+0.75*pul:0.18;if((Math.floor(bi/4))%2)setC(j.ct,0.2,0.9,0.9);else setC(j.ct,0.3,0.55,1);}else j.ht=0;}}
else if(sc2===2){J[0].ht=bi%2===0?0.3+0.6*pul:0.3;setC(J[0].ct,0.9,0.7,1);for(i=1;i<J.length;i++){j=J[i];if(j.g===2){var w=Math.max(0,Math.cos(j.a-T*2.2));j.ht=0.15+0.85*w*w*w;j.lt=Math.sin(T*1.5)*0.7;hueC(j.ct,0.78+0.12*Math.sin(j.a+T),0.6);}else{j.ht=0.3;setC(j.ct,0.55,0.35,1);}}}
else if(sc2===3){J[0].ht=bi%2===0?0.4+0.6*pul:0.35;setC(J[0].ct,1,0.85,0.4);for(i=1;i<J.length;i++){j=J[i];var half=(j.i<(j.g===1?6:8))?0:1;j.ht=j.g===1?0.65:(half===(bi%2)?0.4+0.5*pul:0.25);j.lt=Math.sin(b*PI/2)*0.9;if(j.g===1)setC(j.ct,1,0.75,0.25);else setC(j.ct,1,0.45,0.2);}}
else if(sc2===4){var kk=(T-35)/10;J[0].ht=0.4+0.6*kk;for(i=0;i<J.length;i++){j=J[i];if(i)j.ht=0.3+0.7*kk*(0.7+0.3*Math.sin(j.a*3+T*4));hueC(j.ct,T*0.15+(j.a||0)/TAU,0.6);}}
else if(sc2===5){for(i=0;i<J.length;i++){j=J[i];j.ht=0.85+0.15*pul;j.lt=j.g===2?Math.sin(T*3+j.a)*0.6:0;hueC(j.ct,T*0.6+(j.a||0)/TAU*2,0.62);}}
else{var kd=1-ease((T-52.5)/6);for(i=0;i<J.length;i++){j=J[i];j.ht=(i===0?0.5:0.2)*kd;setC(j.ct,0.6,0.7,1);}}
if(T>SHOW-2)for(i=0;i<J.length;i++)J[i].ht=0;
// 花火の 合図
if(bi!==FN.lb){FN.lb=bi;
if(sc2===4&&T>41&&bi%2===0)rocket(1);
if(sc2===5){rocket(bi%4===0?3:2);if(bi%2===0)snd('boom',0.8);}
if(sc2===1||sc2===2)if(bi%4===0)snd('splash');}
if(T>=48.75&&!FN.fin){FN.fin=1;for(e=0;e<8;e++)rocket(1);FN.fl=1;FN.shk=0.8;snd('boom',1.4);snd('crackle');vib(80);}
if(T>=45&&!FN.cl){FN.cl=1;FN.fl=0.7;snd('gong');}
for(i=0;i<FN.beams.length;i++){var be=FN.beams[i],bo=sc2===4?(T-35)/10*0.2:sc2===5?0.22+0.1*pul:0;be.material.opacity=bo;if(bo>0){be.rotation.z=Math.sin(T*1.2+i)*0.45;be.rotation.x=Math.cos(T*0.9+i*0.7)*0.3;var hc=[0,0,0];hueC(hc,T*0.2+i/8,0.55);be.material.color.setRGB(hc[0],hc[1],hc[2]);}}
}
function rocket(n){if(FN.fail)return;for(var i=0;i<n;i++){var a=R()*TAU,rr2=R()*8;var c=[0,0,0];hueC(c,R(),0.6);FN.rk.push({x:Math.cos(a)*rr2,y:0.5,z:Math.sin(a)*rr2-4,vy:16+R()*5,t:0.85+R()*0.45,c:c,sh:R()<0.22?2:R()<0.3?1:0});}}
// 花火の 形: 0 まる・1 わ・2 ハート(ときどき 形が かわる)
function burst(x,y,z,c,n,sh){var F=FN,p=F.fg.attributes.position.array,cl=F.fg.attributes.color.array;for(var i=0;i<n;i++){var k=F.fi;F.fi=(F.fi+1)%F.FP;var th=R()*TAU,ph=Math.acos(2*R()-1),v=7+R()*3,ux=Math.sin(ph)*Math.cos(th),uy=Math.cos(ph),uz=Math.sin(ph)*Math.sin(th);
if(sh===1){v=8.5+R()*0.6;ux=Math.cos(th);uy=Math.sin(th)*0.45;uz=Math.sin(th)*0.85;}else if(sh===2){var st3=Math.sin(th);v=0.55+R()*0.06;ux=16*st3*st3*st3;uy=13*Math.cos(th)-5*Math.cos(2*th)-2*Math.cos(3*th)-Math.cos(4*th);uz=(R()-0.5)*2;}
p[k*3]=x;p[k*3+1]=y;p[k*3+2]=z;F.fv[k*3]=ux*v;F.fv[k*3+1]=uy*v;F.fv[k*3+2]=uz*v;F.fl2[k*2]=0;F.fl2[k*2+1]=1.6+R()*0.8;var w=R()<0.2;F.fc[k*3]=w?1:c[0];F.fc[k*3+1]=w?1:c[1];F.fc[k*3+2]=w?1:c[2];}}
function startShow(){
if(dead||modal)return;if(!FN)initFountain();
if(FN.on){FN.on=false;FN.T=0;cap.style.opacity='0';updBtns();stopSong();return;}
FN.on=true;FN.T=0;FN.sec=-1;FN.lb=-1;FN.fin=0;FN.cl=0;st.shows++;save();snd('chime');startSong();updBtns();
}
// 噴水の 曲(台が 自分で 作る。ないときは 鳴らさない)
function startSong(){var c=auc();FN.ev=null;if(!c)return;var E=[],bar,i,b,t;
var CH=[[220,262,330],[175,220,262],[262,330,392],[196,247,294]],MEL=[659,587,523,440,523,587,659,784,880,784,659,587];
for(bar=0;bar<24;bar++){var ch=CH[bar%4],t0=bar*4*BEAT,sec2=sect(t0+0.01);
for(i=0;i<3;i++)E.push([t0,'pad',ch[i],4*BEAT,sec2>=5?0.022:0.016]);
if(sec2<6){E.push([t0,'bass',ch[0]/2,BEAT*1.6,0.05]);E.push([t0+2*BEAT,'bass',ch[0]/2,BEAT*1.6,0.045]);}
for(b=0;b<4;b++){t=t0+b*BEAT;
if(sec2>=1&&sec2<=5)E.push([t,'kick',0,0,sec2>=4?0.08:0.06]);
if(sec2>=2&&sec2<=5)E.push([t+BEAT/2,'hat',0,0,0.025]);
if(sec2>=3&&sec2<=5&&b%2===1)E.push([t,'snare',0,0,0.04]);
if(sec2===4&&bar>=16){E.push([t+BEAT/4,'snare',0,0,0.025]);E.push([t+BEAT*3/4,'snare',0,0,0.03]);}
var mi=(bar*4+b)%MEL.length;if(sec2>=1&&sec2<6&&((b+bar)%3!==2))E.push([t,'bell',MEL[mi]*(sec2>=5?1:0.5)*2,BEAT*1.4,0.03]);
if(sec2===6&&b===0)E.push([t,'bell',MEL[(bar*3)%MEL.length]*2,BEAT*3,0.025]);}}
E.sort(function(a,b){return a[0]-b[0];});FN.ev=E;FN.ei=0;FN.songT=c.currentTime+0.08;FN.songOn=true;}
function stopSong(){FN.songOn=false;try{if(AU.o){AU.o.disconnect();AU.o=null;AU.c=null;}}catch(e){}}
function songTick(){if(!FN.songOn||!FN.ev||FN.fast>1)return;var c=auc();if(!c)return;var tN=c.currentTime-FN.songT;if(Math.abs(tN-FN.T)>0.5){FN.songT=c.currentTime-FN.T;tN=FN.T;while(FN.ei<FN.ev.length&&FN.ev[FN.ei][0]<tN)FN.ei++;}
while(FN.ei<FN.ev.length&&FN.ev[FN.ei][0]<tN+0.25){var e=FN.ev[FN.ei++],at=FN.songT+e[0];if(at<c.currentTime)continue;
try{if(e[1]==='pad')os(c,e[2],e[3],e[4],'triangle',0,0,4.5,2,at);else if(e[1]==='bass')os(c,e[2],e[3],e[4],'sine',0,0,0,0,at);
else if(e[1]==='kick')os(c,110,0.22,e[4],'sine',40,0,0,0,at);else if(e[1]==='hat')nz(c,0.05,e[4],'highpass',7000,0,0.7,0,0,at);else if(e[1]==='snare')nz(c,0.14,e[4],'bandpass',1800,900,0.8,0,0,at);
else if(e[1]==='bell'){os(c,e[2],e[3],e[4],'sine',0,0,0,0,at);os(c,e[2]*2.01,e[3]*0.6,e[4]*0.35,'sine',0,0,0,0,at);}}catch(er){}}}
function tickFountain(d){
var F=FN,J=F.J,i,j;if(!F)return;
if(F.on){F.T+=d*F.fast;var s2=sect(F.T);if(s2!==F.sec){F.sec=s2;cap.textContent=SECT[s2][1];cap.style.opacity='1';F.capT=3;}
choreo(F.T);songTick();if(F.T>=SHOW){F.on=false;F.done++;cap.textContent='おしまい。また 見に来てね';cap.style.opacity='1';F.capT=3.5;snd('chime');updBtns();}}
else{for(i=0;i<J.length;i++){J[i].ht=i===0?0.18+0.06*Math.sin(now):0.06;setC(J[i].ct,0.45,0.6,1);J[i].lt=0;}for(i=0;i<F.beams.length;i++)F.beams[i].material.opacity=0;if(!(F.capT>0)&&room==='fun'&&!going&&cap.style.opacity!=='1'){cap.textContent='下の「⛲ はじめる」で ショーが はじまるよ';cap.style.opacity='1';}}
if(F.capT>0){F.capT-=d;if(F.capT<=0)cap.style.opacity='0';}
var kh=Math.min(1,d*8);for(i=0;i<J.length;i++){j=J[i];j.h+=(j.ht-j.h)*kh;j.ln+=(j.lt-j.ln)*Math.min(1,d*4);for(var c=0;c<3;c++)j.c[c]+=(j.ct[c]-j.c[c])*Math.min(1,d*5);}
F.fl=Math.max(0,F.fl-d*1.5);F.shk=Math.max(0,F.shk-d*1.2);
if(F.fail)return;
// 水の つぶ
var p=F.pg.attributes.position.array,cl=F.pg.attributes.color.array,v=F.pv,MP=F.MP,dt=d*F.fast,RATE=lowQ?54:72,emit=false,lp2=F.lg.attributes.position.array,lc2=F.lg.attributes.color.array,TL=0.055;
for(i=0;i<J.length;i++){j=J[i];if(j.h<0.03){j.acc=0;continue;}j.acc+=j.h*RATE*dt*(j.g===0?1.6:1);
while(j.acc>=1){j.acc-=1;emit=true;var k=F.pi;F.pi=(F.pi+1)%MP;var vy=Math.sqrt(2*9.8*j.H*j.h)*(0.94+R()*0.12),hz=j.ln*vy*0.32;
p[k*3]=j.x+(R()-0.5)*0.15;p[k*3+1]=0.2;p[k*3+2]=j.z+(R()-0.5)*0.15;v[k*3]=j.dx*hz+(R()-0.5)*0.5;v[k*3+1]=vy;v[k*3+2]=j.dz*hz+(R()-0.5)*0.5;
var br=0.75+R()*0.5;cl[k*3]=j.c[0]*br;cl[k*3+1]=j.c[1]*br;cl[k*3+2]=j.c[2]*br;var k6=k*6;lc2[k6]=cl[k*3]*0.8;lc2[k6+1]=cl[k*3+1]*0.8;lc2[k6+2]=cl[k*3+2]*0.8;lc2[k6+3]=cl[k*3]*0.08;lc2[k6+4]=cl[k*3+1]*0.08;lc2[k6+5]=cl[k*3+2]*0.08;}}
for(i=0;i<MP;i++){var b3=i*3,b6=i*6,y=p[b3+1];if(y<-50)continue;var vy2=v[b3+1]-9.8*dt;v[b3+1]=vy2;var nx=p[b3]+v[b3]*dt,ny=y+vy2*dt,nz=p[b3+2]+v[b3+2]*dt;p[b3]=nx;p[b3+2]=nz;
if(ny<0){p[b3+1]=-999;lp2[b6+1]=lp2[b6+4]=-999;continue;}p[b3+1]=ny;lp2[b6]=nx;lp2[b6+1]=ny;lp2[b6+2]=nz;var ty2=ny-vy2*TL;lp2[b6+3]=nx-v[b3]*TL;lp2[b6+4]=ty2<0?0:ty2;lp2[b6+5]=nz-v[b3+2]*TL;}
F.pg.attributes.position.needsUpdate=true;if(emit)F.pg.attributes.color.needsUpdate=true;
F.lg.attributes.position.needsUpdate=true;if(emit)F.lg.attributes.color.needsUpdate=true;
var o3=F.o3,IM=F.colIM;for(i=0;i<J.length;i++){j=J[i];var hh=j.H*j.h*0.82,op=j.h>0.04?Math.min(0.4,0.14+j.h*0.26):0,wd=j.g===0?1.8:1;o3.position.set(j.x,0.05,j.z);o3.scale.set(wd,Math.max(0.01,hh),wd);
var ang=Math.atan(j.ln*0.32);if(j.g&&Math.abs(ang)>0.001){F.ax.set(j.dz,0,-j.dx);o3.quaternion.setFromAxisAngle(F.ax,ang);}else o3.quaternion.set(0,0,0,1);o3.updateMatrix();IM.setMatrixAt(i,o3.matrix);IM.setColorAt(i,F.cc.setRGB(j.c[0]*op,j.c[1]*op,j.c[2]*op));}
IM.instanceMatrix.needsUpdate=true;if(IM.instanceColor)IM.instanceColor.needsUpdate=true;
// 花火
for(i=0;i<F.rk.length;i++){var r2=F.rk[i];r2.t-=dt;r2.y+=r2.vy*dt;r2.vy-=9.8*dt*0.6;if(r2.t<=0){burst(r2.x,r2.y,r2.z,r2.c,lowQ?70:110,r2.sh);F.rk.splice(i,1);i--;if(F.on&&F.T<48)snd('crackle');}}
var fp=F.fg.attributes.position.array,fc=F.fg.attributes.color.array,fv=F.fv,fl2=F.fl2;
for(i=0;i<F.FP;i++){if(fp[i*3+1]<-50)continue;fl2[i*2]+=dt;var lf=1-fl2[i*2]/fl2[i*2+1];if(lf<=0){fp[i*3+1]=-999;fc[i*3]=fc[i*3+1]=fc[i*3+2]=0;continue;}
fv[i*3]*=1-dt*1.2;fv[i*3+1]=fv[i*3+1]*(1-dt*1.2)-3.5*dt;fv[i*3+2]*=1-dt*1.2;fp[i*3]+=fv[i*3]*dt;fp[i*3+1]+=fv[i*3+1]*dt;fp[i*3+2]+=fv[i*3+2]*dt;var tw2=lf*(0.75+0.25*Math.sin(fl2[i*2]*40+i));fc[i*3]=F.fc[i*3]*tw2;fc[i*3+1]=F.fc[i*3+1]*tw2;fc[i*3+2]=F.fc[i*3+2]*tw2;}
// のぼる 玉は 1つずつ 光の つぶで
for(i=0;i<F.rk.length&&i<20;i++){var rk=F.rk[i],kk=F.fi;F.fi=(F.fi+1)%F.FP;fp[kk*3]=rk.x;fp[kk*3+1]=rk.y;fp[kk*3+2]=rk.z;fv[kk*3]=fv[kk*3+1]=fv[kk*3+2]=0;fl2[kk*2]=0;fl2[kk*2+1]=0.35;F.fc[kk*3]=1;F.fc[kk*3+1]=0.85;F.fc[kk*3+2]=0.6;}
F.fg.attributes.position.needsUpdate=true;F.fg.attributes.color.needsUpdate=true;
for(i=0;i<J.length;i++){j=J[i];j.spr.material.opacity=Math.min(0.75,j.h*0.9);j.spr.material.color.setRGB(j.c[0],j.c[1],j.c[2]);var ss=1.2+j.h*2.4*(j.g===0?1.6:1);j.spr.scale.set(ss,ss,1);}
F.water.material.color.setRGB(0.04+F.fl*0.2,0.09+F.fl*0.2,0.25+F.fl*0.2);
// カメラ
var cam=F.cam,a,rd,hgt,ly=4.5;
if(F.view===0){a=Math.sin(now*0.12)*0.35;rd=21;hgt=4.5;}else if(F.view===1){a=now*0.18;rd=19;hgt=6;}else if(F.view===2){a=now*0.08+0.6;rd=12.5;hgt=1.2;ly=6;}else{a=now*0.1;rd=8;hgt=26;ly=0;}
var sk=F.shk>0?(R()-0.5)*F.shk*0.6:0;cam.position.set(Math.sin(a)*rd+sk,hgt+sk,Math.cos(a)*rd);cam.lookAt(0,ly,0);
if(F.view===0&&W<H2*0.8){cam.position.multiplyScalar(1.25);cam.lookAt(0,6,0);}
}
function drawFountain(){
var F=FN;if(!F)return;
if(!F.fail&&F.r){F.r.render(F.sc,F.cam);if(F.fl>0.01){g.setTransform(DPR,0,0,DPR,0,0);g.clearRect(0,0,W,H2);g.fillStyle='rgba(255,250,235,'+F.fl*0.6+')';g.fillRect(0,0,W,H2);cv.style.display='block';}else cv.style.display='none';return;}
// 3D が 動かない ときの 代わり(横から 見た 噴水)
var x=g,J=F.J,i,j;x.setTransform(DPR,0,0,DPR,0,0);x.fillStyle=LG(x,0,0,0,H2,[0,'#04020e',1,'#2a1050']);x.fillRect(0,0,W,H2);
x.fillStyle='#fff3c0';x.beginPath();x.arc(W*0.2,H2*0.15,24*u,0,TAU);x.fill();var by=H2*0.78;x.fillStyle='#0a1840';x.fillRect(0,by,W,H2-by);
x.globalCompositeOperation='lighter';for(i=0;i<J.length;i++){j=J[i];var px=W/2+(j.x||0)*W*0.065,hh=j.h*j.H*H2*0.045;if(hh<2)continue;var col='rgb('+Math.round(j.c[0]*255)+','+Math.round(j.c[1]*255)+','+Math.round(j.c[2]*255)+')';
x.fillStyle=LG(x,0,by-hh,0,by,[0,'rgba(255,255,255,0)',0.2,col,1,col]);x.globalAlpha=0.55;x.fillRect(px-3*u,by-hh,6*u,hh);x.globalAlpha=0.25;x.beginPath();x.arc(px,by-hh,7*u,0,TAU);x.fill();}
x.globalAlpha=1;x.globalCompositeOperation='source-over';x.fillStyle='#ffe08a';x.font='700 14px '+SANS;x.textAlign='center';x.fillText('(このスマホでは かんたんな 絵で 見せているよ)',W/2,H2-10);
}
// ================= 部屋の 切りかえ =================
var going=false;
function goRoom(k){
if(k===room||going)return;closeModal();
if(room==='photo'&&P.ph==='count')return;
going=true;cur.className='otk-cur cl';snd('step');
later(0.45,function(){
if(room==='fun'&&FN&&FN.on){FN.on=false;stopSong();cap.style.opacity='0';}
room=k;cap.style.opacity='0';pn.style.display=k==='photo'?'block':'none';
if(k==='fun'){if(!FN)initFountain();glc.style.display=FN.fail?'none':'block';cv.style.display=FN.fail?'block':'none';}else{glc.style.display='none';cv.style.display='block';}
if(k==='photo'){buildPanel();P.dirty=true;}
buildBar();cur.className='otk-cur';later(0.4,function(){going=false;});
});}
var timers=[];function later(s,fn){timers.push({at:now+s,fn:fn});}
// ================= 図鑑・あそびかた =================
function openBook(){
var n=0,i,h='';for(i=0;i<HINTS.length;i++)if(st.got[i])n++;
h+='<h2>📖 運勢カードの 図鑑</h2><p>1日 1まい、その日 さいしょの 占いの カードが ここに しまわれるよ。カードには 島の ひみつが 書いてあるよ。<br>あつめた 種類: <b>'+n+' / '+HINTS.length+'</b>・占った 日: <b>'+st.days.length+'日</b></p><div class="otk-g">';
for(i=0;i<HINTS.length;i++)h+=st.got[i]?'<div>🎴 '+(i+1)+'<br>'+HINTS[i].split(' ').slice(0,2).join('')+'…</div>':'<div class="no">？ '+(i+1)+'</div>';
h+='</div><h3>さいきんの 運勢</h3>';
if(!st.days.length)h+='<p>まだ ないよ。</p>';
for(i=0;i<Math.min(10,st.days.length);i++){var dd=st.days[i];h+='<p>'+dd.d.replace(/-/g,'/')+' … <b>'+RANKS[dd.r]+'</b>(ラッキーカラー '+LCOL[dd.c][0]+')<br><small>'+HINTS[dd.h]+'</small></p>';}
h+='<h3>見た おもしろ場面</h3><p>';for(i=0;i<EVS.length;i++)h+=(st.seenEv[EVS[i]]?'✅ ':'・ ？')+(st.seenEv[EVS[i]]?EVN[EVS[i]]:'')+'　';
h+='</p><p class="otk-note">ぜんぶ そろえても 何も もらえないよ。島の 思い出の アルバムだよ。<br>占いは おまじない。たのしむ ためのものだよ。</p>';openModal(h);}
function openHelp(){
openModal('<h2>月読みの館 あそびかた</h2><p>勝ち負けの ない、のんびり あそぶ 館だよ。上の ボタンで 部屋を えらんでね。</p>'+
'<h3>🔮 からくり占い ミカヅキさん</h3><p>水晶玉の 占い師が、今日の 運勢カードを 出してくれるよ。<b>1日 1回は むりょう</b>。2回目からは 🪙'+COST+'まい。<br>カードには 運勢・ラッキーカラー・ラッキーアイテム・<b>島の ひみつ</b>が 書いてあるよ。島を 歩くときの ヒントにしてね。<br>ときどき おもしろい ことが おきるよ。タップで はやく できるよ。</p>'+
'<h3>📸 記念写真の 機械</h3><p>むりょう。島の 人形の ぼうし・ふく・ポーズ・かお と、はいけい・わく・スタンプ・文字を えらんで <b>パシャ!</b><br>カメラは 使わないよ(人の 顔は 写さない)。<b>💾 保存</b> で 画像を とっておけるよ。</p>'+
'<h3>⛲ 光の噴水ショー</h3><p>むりょう。約1分の 水と 光と 花火の ショー。🎥 で 見る 場所を かえられるよ。</p>'+
'<p class="otk-note">この館では メダルは 増えないよ。本物の お金は 使えません・換金できません。<br>占いは おまじない。たのしむ ためのものだよ。</p>');}
// ================= タッチ =================
function onTap(px,py){
if(dead||modal||going)return;
if(room==='uranai'){if(U.ph==='draw'){U.ff=true;return;}if(U.ph==='card'){closeCard();return;}
var b=BL;if(Math.abs(px-b.bx)<b.br*1.4&&Math.abs(py-b.by)<b.br*1.4){snd('kira');part(12,b.bx,b.by,'#c8a8ff',120*u,0.8,4*u,1);say(['水晶玉は さわると ひんやり するよ','うらなうボタンを おしてね','きらきら〜'][Math.floor(R()*3)],2);}
else if(Math.abs(px-b.hx)<b.hr*1.3&&Math.abs(py-b.hy)<b.hr*1.3){snd('pop');say(['くすぐったいよ','ミカヅキさんは 月から 来た からくり人形だよ','こんばんは'][Math.floor(R()*3)],2);}}
else if(room==='photo'){photoTap(px,py);}
}
function pos(e){var r=cv.getBoundingClientRect(),t=e.touches?e.touches[0]:e;return[t.clientX-r.left,t.clientY-r.top];}
function onTouch(e){if(e.cancelable)e.preventDefault();var p=pos(e);onTap(p[0],p[1]);}
function onMouse(e){var p=pos(e);onTap(p[0],p[1]);}
cv.addEventListener('touchstart',onTouch,false);cv.addEventListener('mousedown',onMouse,false);
function onGl(e){if(e.cancelable)e.preventDefault();if(!dead&&!modal&&FN){FN.view=(FN.view+1)%4;snd('pop');}}
glc.addEventListener('touchstart',onGl,false);glc.addEventListener('mousedown',onGl,false);
// ================= 毎コマ =================
var lastMs=0,qT=0,qN=0;
function tick(dt0){
if(dead)return;var d=Math.min(0.05,dt0||0.016)*SPD;now+=d;
for(var i=0;i<timers.length;i++)if(now>=timers[i].at){var f=timers[i].fn;timers.splice(i,1);i--;f();if(dead)return;}
var t0=performance.now();
if(room==='uranai'){tickFortune(d);drawFortune();}
else if(room==='photo'){tickPhoto(d);drawPhotoRoom();}
else{if(!FN)initFountain();tickFountain(d);drawFountain();}
if(room!=='uranai'&&U.ph==='draw'){U.ff=true;tickFortune(d);}
lastMs=performance.now()-t0;
if(!lowQ){qT+=dt0;qN++;if(qT>3){if(qT/qN>0.027&&DPR>1.2){lowQ=true;resize();}qT=0;qN=0;}}
}
function destroy(){
if(dead)return;dead=true;try{save();}catch(e){}
timers=[];try{if(AU.o)AU.o.disconnect();}catch(e){}
cv.removeEventListener('touchstart',onTouch,false);cv.removeEventListener('mousedown',onMouse,false);glc.removeEventListener('touchstart',onGl,false);glc.removeEventListener('mousedown',onGl,false);
if(FN&&FN.sc){try{FN.sc.traverse(function(o){if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});[FN.dotT,FN.skyT,FN.moonT,FN.flT,FN.colT].forEach(function(t){if(t)t.dispose();});}catch(e){}}
if(FN&&FN.r){try{FN.r.dispose();FN.r.forceContextLoss();}catch(e){}}
FN=null;closeModal();if(wrap.parentNode)wrap.parentNode.removeChild(wrap);
}
resize();buildBar();updBtns();
// さいしょの 1まいが 重くならないように 先に 1度 描いておく
try{var wc=mk(120,195),wx=wc.getContext('2d');cardArt(wx,120,195,decide(R,'plain'),true);cardBack(wx,120,195);}catch(e){}
return{
tick:tick,resize:resize,destroy:destroy,
// 試し用: __G.force('kushami'|'zombie'|'nimai'|'neko'|'boushi'|'all'|'plain'|'daikichi'|'mangetsu'|'suekichi'|'kichi'|'chukichi'|'shokichi')→ 次の 占いだけ
force:function(k){forceK=k||'';},draw:function(){startDraw();},tap:function(x,y){if(x===undefined){onTap(-99,-99);}else onTap(x,y);},
room:function(k){if(k!==room){going=false;goRoom(k);}},speed:function(k){SPD=k||1;},book:openBook,help:openHelp,album:openAlbum,
shot:function(b){forceB=b|0;startShot();},savePhoto:savePhoto,photoURL:photoURL,pick:function(c,i){P.o[c]=i;P.dirty=true;if(room==='photo')buildPanel();},stamp:function(x,y){if(P.cat!=='st'){P.cat='st';buildPanel();}return photoTap(P.rect.x+P.rect.w*x,P.rect.y+P.rect.h*y);},
show:function(){startShow();},showAt:function(t){if(FN&&FN.on){FN.T=t;FN.lb=Math.floor(t/BEAT);}},view:function(v){if(FN)FN.view=v;},
state:function(){return{room:room,going:going,ph:U.ph,t:Math.round(U.t*100)/100,ev:U.o?U.o.ev:[],rank:U.o?RANKS[U.o.r]:'',kus:U.kus,col:U.col,show:U.show,zombie:U.zombie,cat:U.cat,hat:U.hatOn,nimai:U.cardK===2,
free:st.free!==today(),draws:st.draws,spent:st.spent,book:Object.keys(st.got).length,days:st.days.length,photo:P.ph,stamps:P.stamps.length,photos:st.photos,album:st.album.length,
fun:FN?{on:FN.on,T:Math.round(FN.T*10)/10,sec:FN.sec,fail:FN.fail,view:FN.view,rk:FN.rk.length,done:FN.done}:null,ms:Math.round(lastMs*100)/100,lowQ:lowQ,dpr:DPR,bub:U.bubT>0?U.bub:''};}
};
}
tsukuyomi.title='月読みの館(占いと記念写真)';
tsukuyomi.M={decide:decide,check:check,RANKS:RANKS,HINTS:HINTS};
GAMES.tsukuyomi=tsukuyomi;
})();
