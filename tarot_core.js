/* オブラ・エテルナ タロットの部品「OBRA_TAROT」(2026-12-06)
   ノブさん「タロットカードの仕組みを完全に作り上げて、その仕組みを使った何かしらのものを作りたい」
   ・78枚(大アルカナ22枚+小アルカナ56枚)の意味・キーワード・元素・数の意味
   ・まぜる・カット・山から引く・正位置/逆位置(割合を選べる)
   ・並べ方(ワンオラクル・スリーカード・ヘキサグラム・ケルト十字)と、全体の読み
   ・カードの絵は すべて オリジナル(コードで描く。有名なデッキの絵・構図は まねない)。三つの色: 紫・紺・金
   three.js に頼らない(canvas 2D)。ほかの台や 島の どこからでも 使える。
   使い方: var T = window.OBRA_TAROT; var r = T.read('three', T.rng(), {rev:0.5}); T.drawCard(g, r.items[0].card, 140, 238, {rev:r.items[0].rev});
   意味は 一般に 知られている タロットの 意味に そって、こわがらせない やさしい言葉に しています。 */
(function(){
'use strict';
if(window.OBRA_TAROT)return;
var TAU=Math.PI*2,PI=Math.PI;
// ================= 元素・数・スート =================
var EL={
'火':{k:'fire',n:'火',c:'#ff8a3a',m:'情熱・行動・やる気',kokoro:'あつい思いが 力に なります。',shigoto:'まず 動いてみると 道が ひらけます。',deai:'明るく 元気な ふんいきが 人を よびます。'},
'水':{k:'water',n:'水',c:'#5ac8ff',m:'気持ち・愛情・感じる力',kokoro:'気持ちを すなおに 感じて あげて。',shigoto:'まわりの 気持ちに よりそうと うまくいきます。',deai:'やさしい 心の つながりが 生まれやすい とき。'},
'風':{k:'air',n:'風',c:'#cfe2ff',m:'考え・ことば・知恵',kokoro:'頭の中を ことばに すると すっきりします。',shigoto:'考えを 整理して、はっきり 伝えるのが カギ。',deai:'会話から ご縁が 広がりそう。'},
'地':{k:'earth',n:'地',c:'#8fd07a',m:'くらし・からだ・形に すること',kokoro:'足もとを 見つめると 心が 落ちつきます。',shigoto:'コツコツ 続けたことが 形に なります。',deai:'ゆっくり 育つ 信頼の ご縁。'}};
var SUITS=[
{k:'wand',ja:'ワンド',en:'WANDS',el:'火',c:'#ff9a4a',c2:'#7a2a10',d:'情熱・しごと・行動'},
{k:'cup',ja:'カップ',en:'CUPS',el:'水',c:'#5ac8ff',c2:'#0a3a6a',d:'気持ち・愛情・人との心'},
{k:'sword',ja:'ソード',en:'SWORDS',el:'風',c:'#d8e6ff',c2:'#3a4a7a',d:'考え・ことば・決断'},
{k:'pent',ja:'ペンタクル',en:'PENTACLES',el:'地',c:'#ffd76a',c2:'#3a5a1a',d:'くらし・もの・からだ'}];
// 数の意味(数秘のならわし)。11〜14 は 人物札
var NUM_MEAN=['','はじまり・たね','バランス・えらぶこと','広がり・育つこと','安定・土台','変化・ゆらぎ','調和・助け合い','見直し・ためされる','力・動き','実り・まもなく完成','しめくくり・つぎへの 準備','学び・知らせ','行動・すすむ力','うけとめる力・育てる','おさめる力・責任'];
var RANK_JA=['','エース','2','3','4','5','6','7','8','9','10','ペイジ','ナイト','クイーン','キング'];
var RANK_EN=['','ACE','TWO','THREE','FOUR','FIVE','SIX','SEVEN','EIGHT','NINE','TEN','PAGE','KNIGHT','QUEEN','KING'];
var ROMAN=['0','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI'];
// ================= 大アルカナ 22枚 =================
// 名前|よみ|英語|元素|キーワード|正(短)|正(説明)|逆(短)|逆(説明)|ひとこと
var MAJ=[
'愚者|ぐしゃ|THE FOOL|風|自由・はじまり・ぼうけん|まっさらな はじまり|こわがらずに 一歩を ふみだす とき。荷物は 少なくて いい。まだ 知らない 世界が まっています。|むこうみず|勢いだけで 進むと 足もとを 見落としそう。ひと呼吸 おいて、行き先を たしかめて。|身軽に いこう',
'魔術師|まじゅつし|THE MAGICIAN|風|才能・つくりだす・スタート|やってみる力|必要な 道具は もう 手の中に あります。思いついたことを 形に するのに ぴったりの とき。|準備不足|まだ 道具が そろって いないかも。あせらず 準備を ととのえれば、力は ちゃんと 出せます。|今日 はじめよう',
'女教皇|じょきょうこう|THE HIGH PRIESTESS|水|直感・知恵・しずけさ|しずかな ひらめき|さわがしさから はなれて、心の 声に 耳を すませて。答えは もう あなたの 中に あります。|思いこみ|考えすぎて 心が かたく なって いそう。少し 肩の 力を ぬいて、人の 話も 聞いてみて。|心の声を 聞こう',
'女帝|じょてい|THE EMPRESS|地|ゆたかさ・愛情・実り|あふれる めぐみ|愛情と ゆたかさに つつまれる とき。育ててきた ものが 花を ひらき、実りを むかえます。|あまえすぎ|ゆたかさに 甘えて、だらりと しやすい とき。自分も 人も ほどよく 大切に。|自分を いたわろう',
'皇帝|こうてい|THE EMPEROR|火|安定・責任・リーダー|しっかりした 土台|ぶれない 心で 物事を まとめる とき。計画を 立てて 引っぱって いけば、まわりも ついて きます。|がんこ|自分の やり方に こだわりすぎて いそう。人の 意見にも 耳を かたむけると 楽に なります。|しっかり 決めよう',
'教皇|きょうこう|THE HIEROPHANT|地|教え・信頼・ならわし|信頼と 教え|信頼できる 人の 助言や、昔からの ならわしが 助けに なります。まじめさが 実を むすぶ とき。|かたくるしさ|決まりに しばられて 窮屈そう。ときには 自分らしい やり方を えらんでも だいじょうぶ。|人に 相談しよう',
'恋人|こいびと|THE LOVERS|風|えらぶ・調和・きずな|心が かよう|心から えらんだ 道が 正解に なる とき。人との きずなや 楽しい 出会いにも めぐまれます。|まよい|あれも これもと 心が ゆれて いそう。本当に 大切な ものは どれか、ゆっくり 考えて。|好きを えらぼう',
'戦車|せんしゃ|THE CHARIOT|水|前進・勝利・意志|まっすぐ 進む|強い 気持ちで 前へ 進めば、勝利が 見えて きます。迷わず ハンドルを にぎって。|空まわり|気持ちが 先走って、ちぐはぐに なりやすい。進む 方向を もう一度 決め直そう。|前へ 進もう',
'力|ちから|STRENGTH|火|やさしい強さ・勇気・がまん|やさしい 強さ|力ずくでは なく、やさしさと 根気で 物事を うごかせる とき。あなたの 心は 思うより 強い。|自信が ゆらぐ|「どうせ むり」と 思いがち。小さな できた ことを 数えて、少しずつ 自信を 取りもどそう。|あわてず じっくり',
'隠者|いんじゃ|THE HERMIT|地|ふりかえり・さがす・ひとりの時間|ひとりで 見つめる|ひとりの 時間で、本当に 大切な ものが 見えて きます。小さな あかりで 足もとを てらそう。|とじこもり|ひとりで かかえこみすぎて いそう。たまには 外の 光や 人の あたたかさに ふれて。|しずかな時間を',
'運命の輪|うんめいのわ|WHEEL OF FORTUNE|火|めぐり合わせ・転機・チャンス|めぐってくる チャンス|流れが 大きく 動く とき。めぐって きた チャンスに、すなおに 乗って みよう。|タイミングの ずれ|今は 少し 歯車が かみあわない とき。でも 輪は まわりつづけます。あせらず 次の 波を まとう。|流れに 乗ろう',
'正義|せいぎ|JUSTICE|風|公平・バランス・正しい判断|公平な 判断|気持ちに 流されず、まっすぐ 判断できる とき。正直な 行いが 正しい 結果を よびます。|かたより|どちらかに かたよって いそう。相手の 立場からも 見て、つりあいを 取りもどそう。|まっすぐ 決めよう',
'吊るされた男|つるされたおとこ|THE HANGED MAN|水|見方を変える・まつ・ゆずる|見方を かえる|動けない ときは、見方を かえる チャンス。さかさまに 見ると、新しい 答えが 見えて きます。|むだな がまん|がまんが ただの 足ぶみに なって いそう。つらいなら 手放しても いいのです。|ちがう角度から',
'死神|しにがみ|DEATH|水|おわりと はじまり・区切り・生まれかわり|おわりと はじまり|ひとつの 区切りが つき、新しい ステージが はじまる とき。手放すと、そこに 新しい 芽が 出ます。|手放せない|おわった ことを なかなか 手放せない とき。ゆっくりで いいので、新しい 風を 入れて みて。|区切りを つけよう',
'節制|せっせい|TEMPERANCE|火|ほどよさ・調和・まぜあわせる|ほどよい 調和|ちがう ものを 上手に まぜあわせる とき。ちょうど いい ペースで 続けると、すべてが なめらかに。|かたより|やりすぎ、または やらなさすぎ。生活の リズムを ととのえると 調子が もどります。|ほどほどに',
'悪魔|あくま|THE DEVIL|地|ゆうわく・しばられる・やめられない|しばりつける もの|ついつい やめられない ことや、気持ちを しばる ものが ありそう。それに 気づく ことが 自由への 一歩。|ときはなつ|しばられて いたものから ぬけだせる とき。くさりは 思ったより 軽く はずれます。|気づいて 手放そう',
'塔|とう|THE TOWER|火|突然の変化・くずれる・目がさめる|思いがけない 変化|思いがけない 出来事で、古い かたちが くずれる とき。おどろいても、そのあとに 本当の 土台が 見えます。|小さな ゆらぎ|変化を こわがって いそう。小さな ゆれの うちに 見直せば、大きく くずれずに すみます。|変化を うけいれよう',
'星|ほし|THE STAR|風|希望・ねがい・ひらめき|希望の 光|ねがいが 星の ように 光る とき。すなおな 心で 夢を えがけば、少しずつ 近づいて いきます。|理想が 高すぎる|夢と 今との ちがいに がっかり しがち。小さな 星から ひとつずつ ねがって みて。|ねがいを 口に しよう',
'月|つき|THE MOON|水|ゆらぎ・まぼろし・感じる力|ゆらめく 心|はっきり しない 不安が ある とき。でも それは 心が 敏感な しるし。あわてず、夜明けを まって。|霧が はれる|もやもやが うすれて、本当の ことが 見えて くる とき。こわかった ものの 正体が わかります。|ゆっくり 見きわめて',
'太陽|たいよう|THE SUN|火|よろこび・成功・元気|かがやく よろこび|すべてが 明るく てらされる とき。すなおに 楽しめば、うれしい 結果が ついて きます。|少し くもり空|元気が 少し 出にくい とき。でも 太陽は 雲の 上で ちゃんと かがやいて います。|思いきり 楽しもう',
'審判|しんぱん|JUDGEMENT|火|めざめ・ふっかつ・よい知らせ|ふたたび めざめる|あきらめて いたことが よみがえる とき。よい 知らせや、もう一度の チャンスが とどきます。|ためらい|あと一歩を ためらって いそう。過去を 責めず、今の 自分を みとめて あげて。|もう一度 やってみよう',
'世界|せかい|THE WORLD|地|完成・達成・ひとつの輪|ひとつの 完成|がんばってきた ことが ひとつの 輪に なる とき。達成の よろこびと、次の 旅への はじまり。|もう少しで 完成|完成まで あと少しの ところ。最後の ひと仕上げを ていねいに すれば 輪が とじます。|しあげを ていねいに'];
// ================= 小アルカナ 56枚(エース〜10・ペイジ・ナイト・クイーン・キング)=================
// キーワード|正(短)|正(説明)|逆(短)|逆(説明)|ひとこと
var MIN={
wand:[
'情熱・はじまり・ひらめき|情熱の たね|新しい やる気が 火の ように わいて くる とき。思いついたら すぐ 始めよう。|やる気の 空まわり|気持ちは あるのに なかなか 火が つかない。小さな ことから 始めて みて。|まず 動こう',
'計画・展望・決断|遠くを 見わたす|次の 目標を 決める とき。地図を 広げて、行きたい 場所を えらぼう。|計画どまり|考えて ばかりで 動けて いないかも。一つだけ 実行して みよう。|行き先を 決めよう',
'発展・協力・先を見る|広がる 見通し|始めた ことが 広がって いく とき。なかまの 助けも あり、遠くに 船が 見えて きます。|見込み ちがい|思ったより 時間が かかりそう。予定を ゆとりを もって 立て直そう。|先を 見すえて',
'安定・お祝い・くつろぎ|うれしい お祝い|ひと区切りが ついて、みんなで 喜べる とき。家や なかまと の 時間が あたたかい。|ささやかな 幸せ|大きな 祝いでは なくても、小さな 幸せは ちゃんと あります。|みんなで 喜ぼう',
'競争・ぶつかり合い・活気|にぎやかな 競争|意見が ぶつかり合う とき。でも それは おたがいを 高めあう 元気な 競争です。|もめごとの おさまり|ぶつかり合いが おさまって いく とき。ゆずり合いが カギ。|ゆずりあおう',
'勝利・ほめられる・自信|勝利の パレード|がんばりが みとめられ、ほめられる とき。胸を はって いい。|自信の 出しすぎ|うまく いっても 調子に 乗りすぎ ないで。まわりへの 感謝を わすれずに。|胸を はろう',
'立ち向かう・守りぬく・勇気|ゆずらない 勇気|大切な ものを 守るため、堂々と 立ち向かう とき。あなたの 方が 有利です。|弱気に なる|おされ気味で 弱気に なりそう。全部 ではなく、大事な 一つを 守ろう。|自分を 信じて',
'すばやい展開・知らせ・動き|一気に 進む|物事が 一気に 動きだす とき。うれしい 知らせが 飛んで きそう。|あせり・足ぶみ|急ぎすぎて ちぐはぐに なりそう。少し まつと 流れが 整います。|波に 乗ろう',
'用心・ねばり・最後のひとふんばり|ねばり強さ|つかれても あと少し ふんばれる とき。用心深く 守れば だいじょうぶ。|つかれ|がんばりすぎて つかれて いそう。休む ことも 前に 進む ための 一歩です。|休みも 大事',
'重荷・がんばりすぎ・責任|かかえすぎた 荷物|引きうけすぎて 重たい とき。ゴールは 近いけれど、だれかに 分けても いい。|荷物を おろす|かかえて いた ものを おろせる とき。肩が 軽く なります。|人に たよろう',
'好奇心・よい知らせ・わくわく|わくわくの 知らせ|楽しい 知らせや、新しい 興味が やってくる とき。まずは 気軽に ためして みよう。|気まぐれ|あきっぽく なりがち。一つの ことを もう少し 続けて みて。|気になったら 調べよう',
'行動力・ぼうけん・情熱|まっすぐな 行動力|思い立ったら すぐ 出発する とき。勢いが 追い風に なります。|せっかち|急ぎすぎて 空まわり しそう。出発の 前に 持ち物 チェックを。|思いきって 出発',
'明るさ・自信・人気|ひまわりの ような 明るさ|あなたの 明るさが まわりを 元気に する とき。自信を もって 前に 出よう。|やきもち|人と くらべて もやもや しがち。自分の 良さを 思い出して。|笑顔で いこう',
'リーダー・決断力・情熱|情熱の リーダー|先頭に 立って みんなを 引っぱる とき。大きな 夢を 語ると 人が 集まります。|強引|自分の 考えを おしつけ がち。みんなの 気持ちを 聞いて から 決めよう。|夢を 語ろう'],
cup:[
'愛のはじまり・満ちる心・よろこび|あふれる 気持ち|心が あたたかい もので 満たされる とき。愛や やさしさが あふれだします。|気持ちが 伝わらない|思いが うまく 伝わらない とき。まずは 自分の 心を みたして あげて。|気持ちを 伝えよう',
'心がかよう・パートナー・約束|心が かよい合う|だれかと 気持ちが ぴったり 合う とき。よい パートナーシップが 生まれます。|すれちがい|ちょっとした すれちがいが ありそう。素直な ひとことで もどせます。|ありがとうを 言おう',
'友情・お祝い・わかち合い|わかち合う よろこび|なかまと 楽しさを わかち合う とき。集まりや お祝いに いい 流れ。|はしゃぎすぎ|楽しすぎて やりすぎ そう。ほどよい ところで 切り上げて。|なかまと 笑おう',
'たいくつ・物足りなさ・見落とし|物足りない 気持ち|何か 足りない 気が して、さし出された ものに 気づかない とき。まわりを よく 見て。|新しい 興味|たいくつから ぬけだし、新しい ことに 目が 向く とき。|足もとの 宝に 気づこう',
'かなしみ・後悔・のこっているもの|こぼれた 気持ち|うまく いかなかった ことに 心が しずむ とき。でも ふりむけば、まだ のこって いる ものが あります。|立ち直り|かなしみが うすれて、前を 向ける ように なる とき。|のこった ものを 大切に',
'なつかしさ・思い出・すなおさ|なつかしい 思い出|昔の 思い出や、子どもの ような すなおな 心が よみがえる とき。古い 友との ご縁も。|前を 向く とき|思い出に ひたるのは ほどほどに。今と これからに 目を 向けよう。|すなおな 心で',
'夢・空想・まよう選択|いくつもの 夢|ゆめが ふくらんで、どれを えらぶか まよう とき。一つに しぼると 動けます。|夢から さめる|空想から さめて、現実的な 答えが 見えて くる とき。|一つに しぼろう',
'旅立ち・新しい道・手放す|新しい 道へ|今の 場所を はなれ、もっと 大切な ものを さがしに 行く とき。|まよい|行くか とどまるか まよう とき。あせらず 心の 声を 聞いて。|心が 向く方へ',
'ねがいがかなう・満足・ごほうび|ねがいが かなう|ねがいごとが かなう、とても うれしい カード。満ちたりた 気持ちを 味わって。|満たされない|あれも これもと ほしく なりがち。もう 持って いる ものを 数えて みて。|よろこびを 味わおう',
'家族のしあわせ・調和・平和|みんなの しあわせ|家族や なかまと 心が つながり、おだやかな しあわせが ひろがる とき。|小さな すれちがい|身近な 人との 小さな ずれが ありそう。話す 時間を つくろう。|身近な人を 大切に',
'やさしい知らせ・感じやすさ・想像|やさしい 知らせ|心が ほっこりする 知らせや 気持ちが とどく とき。想像力も ゆたか。|あまえ|気分に 流されやすい とき。小さな 約束を 守る ことから。|心の 動きを 楽しもう',
'ロマン・申し出・やさしい行動|やさしい 申し出|すてきな 申し出や さそいが ある とき。ロマンチックな 流れ。|口だけ に なりそう|いい ことを 言っても 行動が ともなわない かも。一つ 実行しよう。|思いやりを 形に',
'思いやり・やさしさ・感じる力|やさしい 思いやり|人の 気持ちを 深く 感じとれる とき。あなたの やさしさが 人を いやします。|気持ちに 流される|人の 気持ちに 引っぱられすぎ そう。自分の 心も 守って。|話を 聞いて あげよう',
'心の大きさ・おだやか・包容力|大きな 心|どんな 気持ちも おだやかに うけとめられる とき。たよられる 存在に。|気分屋|気持ちを おさえこんで、あとで 波が 出やすい。正直に 話して。|おおらかに'],
sword:[
'決断・真実・はっきりする|はっきり 決める|もやもやが 切りひらかれ、真実が 見える とき。決断に ぴったり。|判断の まよい|考えが まとまらない とき。情報を そろえて から 決めよう。|はっきり 言おう',
'まよい・決められない・つりあい|決められない 心|目を とじて どちらも えらべない とき。でも 心の おくでは もう 答えが 出て いるかも。|決断の とき|まよいが とけて、動きだせる とき。|心の目で 見よう',
'心のいたみ・かなしみ・きずつく|ちくりと する 心|心が ちくりと いたむ ことが ありそう。でも 雨のあと には 空が 晴れます。|回復に 向かう|いたみが 少しずつ やわらぐ とき。ゆっくり 自分を いたわって。|ゆっくり 休もう',
'休む・回復・しずかな時間|ひと休み|立ち止まって 体と 心を 休める とき。休む ことが 次の 力に なります。|動きだす|しっかり 休めて、そろそろ 動き出せる とき。|ちゃんと 休もう',
'勝ち負け・あらそい・ずるさ|勝ち負けに こだわる|勝つことに こだわりすぎて、大切な ものを なくし そう。勝っても 心は 晴れない かも。|あらそいの あと|あらそいの あと始末を する とき。あやまる ゆうきが カギ。|勝ち負けより 仲良く',
'旅・移動・つらさからはなれる|しずかな 船出|つらい ことから はなれ、おだやかな 場所へ 向かう とき。少しずつ 良く なります。|足ぶみ|はなれたいのに なかなか 動けない とき。小さな 一歩から。|新しい 場所へ',
'作戦・こっそり・ぬけ道|かしこい 作戦|まともに ぶつからず、知恵で のりきる とき。でも ずるは しないでね。|正直に なる|かくしごとが ばれそう。早めに 正直に 話すと 楽に なります。|ずるは しない',
'動けない・思いこみ・不自由|動けない 思いこみ|まわりを かこまれて 動けない 気が する とき。でも 目かくしを とれば、出口は すぐ そこ。|ときはなたれる|思いこみが とけて、自由に なれる とき。|思いこみを はずそう',
'心配・不安・ねむれない夜|ねむれない 夜|心配ごとで 頭が いっぱいに なる とき。だれかに 話すだけで 軽く なります。|不安が やわらぐ|心配が うすれて、朝が 来る とき。|だれかに 話そう',
'いちばん下・おわり・ここからのぼる|いちばん 下まで 来た|もう これ以上 下は ない ところまで 来た とき。あとは のぼる だけ。夜明けは 近い。|回復の きざし|いちばん つらい 時期を こえて、回復が はじまる とき。|あとは のぼるだけ',
'注意深さ・情報・見守る|注意深い 目|まわりを よく 見て、情報を 集める とき。好奇心が 役に 立ちます。|口が すぎる|うわさ話や 言いすぎに 注意。ことばを えらんで。|よく 見て 聞こう',
'すばやさ・まっすぐ・決行|風の ような 行動|思い立ったら まっすぐ つきすすむ とき。スピードが 武器に なります。|いそぎすぎ|あわてて 失敗 しそう。止まって 確認を。|すばやく 動こう',
'頭のよさ・自立・はっきり|すっきり した 知恵|気持ちに 流されず、はっきり 判断できる とき。自立した 強さが かがやきます。|きびしすぎ|人にも 自分にも きびしく なりがち。やさしい ことばも そえて。|はっきり 伝えよう',
'冷静な判断・公正・知恵|冷静な 判断|感情を おさえ、公平に 決められる とき。知恵と 経験が 力に なります。|つめたく 見える|正しくても つめたく 見えそう。気持ちにも 気を くばって。|落ちついて 考えよう'],
pent:[
'実りのはじまり・ゆたかさ・チャンス|実りの たね|形に なる チャンスが 手の中に ある とき。大切に 育てれば 大きく 実ります。|チャンスを のがす|せっかくの チャンスを 見のがし そう。手の中を よく 見て。|たねを まこう',
'やりくり・変化に合わせる・軽やか|じょうずな やりくり|二つの ことを 楽しく やりくり できる とき。変化にも 軽やかに 合わせて。|手いっぱい|やる ことが 多すぎて あたふた しそう。一つずつ 片づけよう。|かろやかに',
'技術・協力・みとめられる|力を あわせる|それぞれの 得意を あわせて、良い ものを つくる とき。腕が みとめられます。|ちぐはぐ|なかまとの 息が 合わない とき。役割を 話し合って。|得意を 生かそう',
'守る・たくわえ・安定|しっかり 守る|大切な ものを しっかり 守れる とき。安定して 落ちつきます。|しがみつく|守ることに こだわりすぎ そう。少し 手を ひらくと 流れが 生まれます。|大切な ものを 守ろう',
'くるしい時・心ぼそさ・助けをもとめる|さむい 夜道|心ぼそく 感じる とき。でも すぐ そばに あかりの ついた 窓が あります。助けを もとめて いい。|助けが とどく|くるしい 時期が おわり、助けや あたたかさが とどく とき。|助けを もとめよう',
'わかち合う・助け合い・やさしさ|わかち合う 心|あげたり もらったり、助け合いが うまく まわる とき。やさしさが めぐります。|かたより|あげすぎ・もらいすぎに なりそう。つりあいを 大切に。|わけあおう',
'育つのをまつ・見直し・ひと休み|実りを まつ|がんばりが 育つのを まつ とき。手を とめて これまでを 見直すと いい。|あせり|なかなか 実らず あせりそう。根っこは ちゃんと 育って います。|気長に まとう',
'こつこつ・修行・ていねい|こつこつ 仕上げる|一つ一つ ていねいに 仕上げる とき。続ける ことで 腕が 上がります。|あきてくる|同じ ことの くり返しに あきて きそう。やり方を 少し 変えて みて。|ていねいに 続けよう',
'ゆとり・自立・実りを楽しむ|ゆとりの 庭|努力が 実り、ゆったり 楽しめる とき。自分の 力で 手に入れた ゆたかさ。|見かけだおし|見た目だけ 整えて いないかな。中身を 大切に。|自分に ごほうびを',
'家のしあわせ・受けつぐもの・長くつづく|受けつがれる ゆたかさ|家族や なかまと 長く つづく しあわせが ある とき。昔から の ものを 大切に。|家の 小さな もめごと|身近な ところで 意見が 分かれそう。みんなで 話し合おう。|長い目で 見よう',
'まじめな学び・計画・目標|まじめな 学び|新しい ことを こつこつ 学ぶ とき。小さな 目標から 始めよう。|なまけ ぐせ|やる気が 続かない とき。5分 だけ やって みよう。|学んで みよう',
'着実・誠実・ゆっくり確実|ゆっくり 確実に|速くは ないけれど、確実に 進める とき。まじめさが 信頼に なります。|足ぶみ|慎重すぎて 進まない とき。少しだけ 冒険して みて。|一歩ずつ',
'ゆたかさ・面倒見・くつろぎ|あたたかい おもてなし|人を あたたかく もてなし、くらしを 心地よく ととのえる とき。|心配しすぎ|人の 世話を やきすぎて つかれ そう。自分の 時間も 大切に。|くらしを 楽しもう',
'成功・たのもしさ・ゆたかさ|たのもしい 実り|しっかりした 実力で 成功を おさめる とき。まわりを ゆたかに する 力が あります。|ものに こだわる|ものや 結果に こだわりすぎ そう。気持ちの ゆたかさも 大切に。|どっしり かまえよう']};
// ================= 78枚を つくる =================
var CARDS=[],i,j,a,s;
function mkMeaning(sh,lg){return{s:sh,l:lg};}
for(i=0;i<22;i++){a=MAJ[i].split('|');
CARDS.push({id:i,key:'m'+(i<10?'0':'')+i,arcana:'major',suit:null,num:i,roman:ROMAN[i],ja:a[0],yomi:a[1],en:a[2],el:a[3],kw:a[4].split('・'),up:mkMeaning(a[5],a[6]),rv:mkMeaning(a[7],a[8]),advice:a[9],court:false,numMean:''});}
for(j=0;j<4;j++){s=SUITS[j];for(i=1;i<=14;i++){a=MIN[s.k][i-1].split('|');
CARDS.push({id:CARDS.length,key:s.k+(i<10?'0':'')+i,arcana:'minor',suit:s.k,suitIdx:j,num:i,roman:i<=10?String(i):'',ja:s.ja+'の '+RANK_JA[i],yomi:'',en:RANK_EN[i]+' OF '+s.en,el:s.el,kw:a[0].split('・'),up:mkMeaning(a[1],a[2]),rv:mkMeaning(a[3],a[4]),advice:a[5],court:i>10,numMean:NUM_MEAN[i]});}}
// ================= 並べ方 =================
// x,y は 0〜1(並べる場所の 中で)。rot: 90 = 横向きに 重ねる
var SPREADS={
one:{id:'one',ja:'ワンオラクル',n:1,d:'1枚だけ 引く。きょうの メッセージや、かんたんな 質問に。',pos:[{ja:'メッセージ',d:'いまの あなたへの メッセージ',x:0.5,y:0.5}]},
three:{id:'three',ja:'スリーカード',n:3,d:'過去・現在・未来の 3枚で、流れを 見る。',pos:[{ja:'過去',d:'これまでの 流れ',x:0.02,y:0.5},{ja:'現在',d:'いまの ようす',x:0.5,y:0.5},{ja:'未来',d:'この先の 流れ',x:0.98,y:0.5}]},
hexa:{id:'hexa',ja:'ヘキサグラム',n:7,d:'星の 形に 7枚。まわりや 本心も 見て、くわしく。',pos:[
{ja:'過去',d:'これまでの 流れ',x:0.5,y:0.1},{ja:'現在',d:'いまの ようす',x:0.82,y:0.64},{ja:'未来',d:'近い 未来',x:0.18,y:0.64},
{ja:'アドバイス',d:'どうすると よいか',x:0.5,y:0.9},{ja:'まわり',d:'まわりの 人や 環境',x:0.82,y:0.36},{ja:'本心',d:'あなたの 本当の 気持ち',x:0.18,y:0.36},{ja:'結果',d:'このまま 進んだ ときの 答え',x:0.5,y:0.5}]},
celtic:{id:'celtic',ja:'ケルト十字',n:10,d:'十字と 柱の 10枚。いちばん くわしい 並べ方。',pos:[
{ja:'いまの ようす',d:'問題の 中心',x:0.33,y:0.5},{ja:'さまたげ',d:'じゃまを しているもの・のりこえる こと',x:0.33,y:0.5,rot:90},
{ja:'目標',d:'めざしていること・頭で 考えていること',x:0.33,y:0.17},{ja:'心の おく',d:'気づいていない 気持ち・土台',x:0.33,y:0.83},
{ja:'過去',d:'すぎてきた 流れ',x:0.03,y:0.5},{ja:'近い 未来',d:'これから 起こりそうな こと',x:0.63,y:0.5},
{ja:'あなたの 立場',d:'いまの あなたの 姿勢',x:0.97,y:0.875},{ja:'まわり',d:'まわりの 人や 環境',x:0.97,y:0.625},
{ja:'ねがいと 不安',d:'のぞんでいること・心配していること',x:0.97,y:0.375},{ja:'結果',d:'このまま 進んだ ときの 答え',x:0.97,y:0.125}]}};
var SPREAD_ORDER=['one','three','hexa','celtic'];
var TOPICS={kokoro:'こころ',shigoto:'しごと',deai:'であい',kyou:'きょうの ひとこと'};
// ================= くじ(まぜる・カット・引く)=================
function rng(seed){
if(seed===undefined||seed===null){var c=window.crypto||window.msCrypto;if(c&&c.getRandomValues){var u=new Uint32Array(1);c.getRandomValues(u);seed=u[0];}else seed=Math.floor(Math.random()*4294967296);}
var t=seed>>>0;return function(){t=(t+0x6D2B79F5)>>>0;var r=Math.imul(t^(t>>>15),1|t);r=(r+Math.imul(r^(r>>>7),61|r))^r;return((r^(r>>>14))>>>0)/4294967296;};}
if(!Math.imul)Math.imul=function(a,b){var ah=(a>>>16)&0xffff,al=a&0xffff,bh=(b>>>16)&0xffff,bl=b&0xffff;return((al*bl)+(((ah*bl+al*bh)<<16)>>>0)|0);};
function deck(){var d=[];for(var k=0;k<78;k++)d.push(k);return d;}
// フィッシャー・イェーツ(かたよらない まぜ方)
function shuffle(R,arr){R=R||Math.random;var d=arr?arr.slice():deck(),k,m,t;for(k=d.length-1;k>0;k--){m=Math.floor(R()*(k+1));t=d[k];d[k]=d[m];d[m]=t;}return d;}
// カット: at 枚目で 2つに分けて 下を 上に
function cut(d,at){at=Math.max(1,Math.min(d.length-1,at|0));return d.slice(at).concat(d.slice(0,at));}
// 3つの山に 分けて、えらんだ山を 上に のせる(pick 0,1,2)
function cut3(d,pick,R){R=R||Math.random;var n=d.length,a1=Math.floor(n/3+(R()-0.5)*8),a2=Math.floor(2*n/3+(R()-0.5)*8),P=[d.slice(0,a1),d.slice(a1,a2),d.slice(a2)],o=P[pick%3],k;for(k=0;k<3;k++)if(k!==pick%3)o=o.concat(P[k]);return o;}
// 山から n 枚。opts.rev = 逆位置の 出る割合(0〜1。ふつう 0.5)
function draw(R,n,opts){R=R||Math.random;opts=opts||{};var rv=opts.rev===undefined?0.5:opts.rev,d=opts.deck||shuffle(R),o=[],k;for(k=0;k<n&&k<d.length;k++)o.push({card:CARDS[d[k]],rev:R()<rv});return o;}
function card(x){return typeof x==='number'?CARDS[x]:x;}
function meaning(c,rev){c=card(c);return rev?c.rv:c.up;}
// テーマごとの ひとこと(元素の 性格 × カードの 意味)
function topicText(c,rev,topic){c=card(c);var e=EL[c.el],m=rev?c.rv.s:c.up.s;
if(topic==='kokoro')return '気持ちの 面では「'+m+'」。'+(rev?'すこし 立ち止まって、自分の 心を ととのえて。':e.kokoro);
if(topic==='shigoto')return 'しごと・勉強では「'+m+'」。'+(rev?'あせらず 一つずつ 見直すと いい ときです。':e.shigoto);
if(topic==='deai')return '人との ご縁では「'+m+'」。'+(rev?'無理に 近づかず、自然な 流れを 大切に。':e.deai);
return rev?'「'+c.rv.s+'」に 気をつけて。'+c.advice+'。':c.advice+'。';}
// ================= 全体の読み =================
function elName(k){return EL[k].n;}
function summarize(items,opts){
opts=opts||{};var n=items.length,maj=0,rev=0,crt=0,ec={'火':0,'水':0,'風':0,'地':0},nc={},lines=[],k,it,c,best,miss=[],top='';
for(k=0;k<n;k++){it=items[k];c=it.card;if(c.arcana==='major')maj++;else{if(c.court)crt++;else nc[c.num]=(nc[c.num]||0)+1;}if(it.rev)rev++;ec[c.el]++;}
var st={n:n,major:maj,reversed:rev,court:crt,el:ec,nums:nc};
if(n===1){it=items[0];c=it.card;
lines.push((c.arcana==='major'?'大アルカナの「'+c.ja+'」が 出ました。いまは 大きな テーマを 考える とき。':'小アルカナの「'+c.ja+'」。ふだんの くらしの 中に ヒントが あります。'));
lines.push((it.rev?'ぎゃくいち: ':'')+meaning(c,it.rev).l);
lines.push('元素は「'+c.el+'」('+EL[c.el].m+')。'+EL[c.el].kokoro);
if(c.numMean)lines.push('数の '+c.num+' は「'+c.numMean+'」の しるしです。');
lines.push('きょうの ひとこと:「'+c.advice+'」');
return{title:'きょうの メッセージ',lines:lines,stats:st};}
// 大アルカナの 多さ
var mr=maj/n;
if(mr>=0.5)lines.push('大アルカナが '+maj+'枚と 多めです。人生の 節目や 大きな 流れが 動いている とき。めぐり合わせを 大切に。');
else if(maj===0)lines.push('大アルカナは 出ませんでした。大きな 運命より、毎日の 小さな 工夫で 変えて いける ことです。');
else lines.push('大アルカナは '+maj+'枚。大きな 流れと、日々の 工夫の 両方が かかわって います。');
// 元素の かたより
best='';for(k in ec)if(!best||ec[k]>ec[best])best=k;
if(n>=3&&ec[best]>=Math.max(2,Math.ceil(n*0.4)))lines.push('「'+best+'」の カードが 多めです('+EL[best].m+')。'+EL[best].kokoro);
if(n>=6){for(k in ec)if(!ec[k])miss.push(k);if(miss.length===1)lines.push('「'+miss[0]+'」の 元素が ありません。'+EL[miss[0]].m+'を 少し 意識すると バランスが 良く なります。');}
// 人物札
if(crt>=2)lines.push('人物の カードが '+crt+'枚。まわりの 人が カギを にぎって います。話して みると 道が 開けそう。');
// 数の かさなり
for(k in nc)if(nc[k]>=2)lines.push('「'+k+'」の 数が '+nc[k]+'枚 そろいました。「'+NUM_MEAN[k]+'」が 大事な テーマです。');
if(nc[1]>=1&&n>=3&&nc[1]+maj===n)lines.push('はじまりの 力が 強い ならびです。');
// 逆位置
if(rev===0&&n>=3)lines.push('ぎゃくいちが 一枚も ありません。流れは すなおで、進みやすい とき。');
else if(rev/n>0.5)lines.push('ぎゃくいちが 多めです。流れが ゆっくりの とき。外より 自分の 内側を ととのえると いい ですよ。');
// 並べ方ごとの 物語
var sp=opts.spread||'';
function pc(i){var t=items[i];return '「'+t.card.ja+(t.rev?'(ぎゃく)':'')+'」';}
function ps(i){var t=items[i];return meaning(t.card,t.rev).s;}
if(sp==='three'&&n===3){lines.push('流れ: 過去の'+pc(0)+'('+ps(0)+')から、いまは'+pc(1)+'('+ps(1)+')。この先は'+pc(2)+'('+ps(2)+')へ 向かいます。');top=items[2].card.advice;}
else if(sp==='hexa'&&n===7){lines.push('流れ: 過去'+pc(0)+' → 現在'+pc(1)+' → 未来'+pc(2)+'。');lines.push('あなたの 本心は'+pc(5)+'、まわりは'+pc(4)+'。');lines.push('アドバイスは'+pc(3)+':「'+ps(3)+'」。');lines.push('結果は'+pc(6)+'。'+meaning(items[6].card,items[6].rev).l);top=items[3].card.advice;}
else if(sp==='celtic'&&n===10){lines.push('いまの 中心は'+pc(0)+'('+ps(0)+')。さまたげは'+pc(1)+'('+ps(1)+')。');lines.push('目標は'+pc(2)+'、心の おくには'+pc(3)+'。過去'+pc(4)+'から、近い 未来は'+pc(5)+'へ。');lines.push('あなたの 立場は'+pc(6)+'、まわりは'+pc(7)+'。ねがいと 不安は'+pc(8)+'。');lines.push('結果は'+pc(9)+'。'+meaning(items[9].card,items[9].rev).l);top=items[9].card.advice;}
else{top=items[n-1].card.advice;}
if(opts.topic&&TOPICS[opts.topic]&&opts.topic!=='kyou'){var key=items[n-1];lines.push(TOPICS[opts.topic]+'について: '+topicText(key.card,key.rev,opts.topic));}
lines.push('ひとこと:「'+top+'」');
var ttl=mr>=0.5?'大きな 流れの とき':rev/n>0.5?'ととのえる とき':ec[best]>=Math.ceil(n*0.4)?EL[best].n+'の 力が 強い とき':'すなおに 進める とき';
return{title:ttl,lines:lines,stats:st};}
// 並べ方で 占う(全部 まとめて)。opts: {rev:割合, topic:'kokoro'|..., deck:まぜた山}
function read(spreadId,R,opts){opts=opts||{};var sp=SPREADS[spreadId]||SPREADS.three,cards=draw(R,sp.n,opts),items=[],k;
for(k=0;k<cards.length;k++)items.push({pos:sp.pos[k],card:cards[k].card,rev:cards[k].rev,text:meaning(cards[k].card,cards[k].rev),topic:opts.topic?topicText(cards[k].card,cards[k].rev,opts.topic):''});
return{spread:sp,items:items,summary:summarize(items,{spread:sp.id,topic:opts.topic})};}
// ================= カードの絵(すべて オリジナル。200x340 の 中に 描いて 縮める)=================
var CW=200,CH=340,AX=14,AY=44,AW=172,AH=218;
var GOLD='#e8c56a',GOLD2='#a8792a',CREAM='#f6e7c1',NAVY='#0b1236',PURP='#2a1650',SILV='#dfe6ff';
var MINC='"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif',SANS='"Hiragino Sans","Noto Sans JP",system-ui,sans-serif';
function LG(g,x0,y0,x1,y1,a){var r=g.createLinearGradient(x0,y0,x1,y1);for(var k=0;k<a.length;k+=2)r.addColorStop(a[k],a[k+1]);return r;}
function RG(g,x,y,r0,r1,a){var r=g.createRadialGradient(x,y,r0,x,y,r1);for(var k=0;k<a.length;k+=2)r.addColorStop(a[k],a[k+1]);return r;}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function circ(g,x,y,r){g.beginPath();g.arc(x,y,r,0,TAU);}
function ell(g,x,y,rx,ry){g.beginPath();g.save();g.translate(x,y);g.scale(rx,ry);g.arc(0,0,1,0,TAU);g.restore();}
function poly(g,p){g.beginPath();g.moveTo(p[0],p[1]);for(var k=2;k<p.length;k+=2)g.lineTo(p[k],p[k+1]);g.closePath();}
function fill(g,c){g.fillStyle=c;g.fill();}
function strk(g,c,w){g.strokeStyle=c;g.lineWidth=w;g.stroke();}
function star(g,x,y,n,r,ri,rot){g.beginPath();for(var k=0;k<n*2;k++){var a=(rot||-PI/2)+k*PI/n,q=k%2?ri:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}g.closePath();}
function glow(g,x,y,r,c){g.fillStyle=RG(g,x,y,0,r,[0,c,1,'rgba(0,0,0,0)']);g.fillRect(x-r,y-r,r*2,r*2);}
function crescent(g,x,y,r,c,off){g.save();circ(g,x,y,r);g.clip();g.beginPath();g.arc(x,y,r,0,TAU);g.moveTo(x+(off||r*0.45)+r*0.86,y-r*0.12);g.arc(x+(off||r*0.45),y-r*0.12,r*0.86,0,TAU);g.fillStyle=c;g.fill('evenodd');g.restore();}
function dust(g,R,n,x,y,w,h,c){g.fillStyle=c;for(var k=0;k<n;k++){var s=R()*1.6+0.3;g.globalAlpha=0.3+R()*0.7;g.fillRect(x+R()*w,y+R()*h,s,s);}g.globalAlpha=1;}
function waves(g,y0,y1,c1,c2,n){g.fillStyle=LG(g,0,y0,0,y1,[0,c1,1,c2]);g.fillRect(AX,y0,AW,y1-y0);g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=1.2;for(var k=0;k<n;k++){var y=y0+6+k*(y1-y0-6)/n;g.beginPath();for(var x=AX;x<=AX+AW;x+=6)g.lineTo(x,y+Math.sin(x*0.12+k*1.7)*2);g.stroke();}}
function hill(g,y,amp,c,ph){g.beginPath();g.moveTo(AX,AY+AH);for(var x=AX;x<=AX+AW;x+=4)g.lineTo(x,y-Math.sin((x-AX)/AW*PI*1.3+ph)*amp);g.lineTo(AX+AW,AY+AH);g.closePath();fill(g,c);}
function cypress(g,x,y,h,c){g.beginPath();g.moveTo(x,y-h);g.quadraticCurveTo(x+h*0.18,y-h*0.5,x+h*0.1,y);g.lineTo(x-h*0.1,y);g.quadraticCurveTo(x-h*0.18,y-h*0.5,x,y-h);fill(g,c);}
// 色を 明るく(k>0)・暗く(k<0)
function shade(h,k){var n=parseInt(h.slice(1),16),r=n>>16&255,gg=n>>8&255,b=n&255;function f(v){v=k>0?v+(255-v)*k:v*(1+k);return Math.max(0,Math.min(255,Math.round(v)));}return 'rgb('+f(r)+','+f(gg)+','+f(b)+')';}
function figure(g,x,y,s,robe,face,hood,o){// 足もと(x,y)・高さ 60*s の人。頭の中心は (0,-46)・半径 9。o: {hair,cape,trim,long}
o=o||{};face=face||'#f3d9b8';var tr=o.trim||GOLD,dk=shade(robe,-0.4),lt=shade(robe,0.28),sd;
g.save();g.translate(x,y);g.scale(s,s);
if(o.cape){g.beginPath();g.moveTo(-8,-38);g.quadraticCurveTo(-21,-18,-20,0);g.quadraticCurveTo(0,4,20,0);g.quadraticCurveTo(21,-18,8,-38);g.closePath();fill(g,LG(g,-20,0,20,0,[0,shade(o.cape,-0.35),0.5,o.cape,1,shade(o.cape,-0.35)]));}
if(o.long&&o.hair&&!hood){g.beginPath();g.moveTo(-9,-50);g.quadraticCurveTo(-13,-40,-11,-31);g.lineTo(11,-31);g.quadraticCurveTo(13,-40,9,-50);g.closePath();fill(g,o.hair);}
// ローブ(すそが 広がる)
g.beginPath();g.moveTo(-6.5,-38);g.quadraticCurveTo(-10,-20,-16,0);g.quadraticCurveTo(0,3,16,0);g.quadraticCurveTo(10,-20,6.5,-38);g.closePath();fill(g,LG(g,-16,0,16,0,[0,dk,0.42,lt,0.6,robe,1,dk]));
g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=0.8;g.beginPath();g.moveTo(-2.5,-23);g.quadraticCurveTo(-4.5,-11,-7,0.5);g.moveTo(2.5,-23);g.quadraticCurveTo(4.5,-11,7,0.5);g.moveTo(0,-22);g.lineTo(0,1.5);g.stroke();
g.strokeStyle=tr;g.lineWidth=1.5;g.beginPath();g.moveTo(-15.6,-0.6);g.quadraticCurveTo(0,2.6,15.6,-0.6);g.stroke();
g.fillStyle=tr;g.fillRect(-7.6,-25,15.2,2.2);circ(g,0,-23.9,1.7);fill(g,'#fff3c0');
// そで と 手
for(sd=-1;sd<=1;sd+=2){g.beginPath();g.moveTo(sd*5.5,-38.5);g.quadraticCurveTo(sd*12.5,-34,sd*12.6,-20.5);g.lineTo(sd*8.2,-19.6);g.quadraticCurveTo(sd*8.4,-29,sd*4.5,-33);g.closePath();fill(g,LG(g,sd*4,0,sd*13,0,[0,robe,1,dk]));
g.strokeStyle=tr;g.lineWidth=1;g.beginPath();g.moveTo(sd*12.6,-20.5);g.lineTo(sd*8.2,-19.6);g.stroke();circ(g,sd*10.4,-18.2,2.3);fill(g,face);}
// えり・くび
g.fillStyle=face;g.fillRect(-2.3,-41,4.6,3.4);
g.beginPath();g.moveTo(-6.5,-38.4);g.quadraticCurveTo(0,-32.5,6.5,-38.4);g.lineTo(4.4,-39.6);g.quadraticCurveTo(0,-35.6,-4.4,-39.6);g.closePath();fill(g,tr);
// かみ(うしろ)
if(o.hair&&!hood){g.beginPath();g.arc(0,-46.6,10.2,PI*0.86,PI*2.14);g.closePath();fill(g,o.hair);}
// あたま
circ(g,0,-46,9);fill(g,RG(g,-2.6,-48.6,1,10.5,[0,'#fff6ea',0.45,face,1,shade(face,-0.12)]));
if(o.hair&&!hood){g.beginPath();g.moveTo(-9.3,-45);g.quadraticCurveTo(-9,-56,0,-56);g.quadraticCurveTo(9,-56,9.3,-45);g.quadraticCurveTo(6,-51.5,1.5,-50.6);g.quadraticCurveTo(-3.5,-52.6,-9.3,-45);g.closePath();fill(g,o.hair);g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=0.9;g.beginPath();g.arc(-1,-49,6.5,PI*1.15,PI*1.55);g.stroke();}
g.fillStyle='rgba(255,130,150,.35)';ell(g,-5.2,-42.6,2,1.2);g.fill();ell(g,5.2,-42.6,2,1.2);g.fill();
if(hood){g.beginPath();g.moveTo(-11.5,-37.5);g.quadraticCurveTo(-13.5,-57,-1,-59);g.lineTo(3,-62);g.lineTo(3.2,-58.2);g.quadraticCurveTo(13.5,-55,11.5,-37.5);g.quadraticCurveTo(9,-51,0,-52);g.quadraticCurveTo(-9,-51,-11.5,-37.5);g.closePath();fill(g,LG(g,-12,0,12,0,[0,shade(hood,-0.3),0.5,shade(hood,0.2),1,shade(hood,-0.3)]));
g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=1;g.beginPath();g.moveTo(-10,-40);g.quadraticCurveTo(-8,-50,0,-51);g.quadraticCurveTo(8,-50,10,-40);g.stroke();}
g.restore();}
function eyes(g,x,y,s,smile){// figure の 顔(頭の中心 x,y・大きさ s)
g.fillStyle='#2a1a2a';ell(g,x-3.3*s,y+0.2*s,1.15*s,1.45*s);g.fill();ell(g,x+3.3*s,y+0.2*s,1.15*s,1.45*s);g.fill();g.fillStyle='#fff';circ(g,x-2.9*s,y-0.3*s,0.45*s);g.fill();circ(g,x+3.7*s,y-0.3*s,0.45*s);g.fill();
if(smile){g.strokeStyle='#8a3a3a';g.lineWidth=0.9*s;g.lineCap='round';g.beginPath();g.arc(x,y+3*s,2*s,0.3,PI-0.3);g.stroke();}}
function heart(g,x,y,s){g.beginPath();g.moveTo(x,y+s*0.9);g.bezierCurveTo(x-s*1.4,y-s*0.1,x-s*0.6,y-s*1.1,x,y-s*0.35);g.bezierCurveTo(x+s*0.6,y-s*1.1,x+s*1.4,y-s*0.1,x,y+s*0.9);g.closePath();}
function bird(g,x,y,s,flip){g.save();g.translate(x,y);g.scale(flip?-s:s,s);g.beginPath();g.ellipse?g.ellipse(0,0,12,7,-0.2,0,TAU):g.arc(0,0,9,0,TAU);fill(g,'#f6f0ff');poly(g,[10,-3,18,-1,10,2]);fill(g,GOLD);g.beginPath();g.moveTo(-4,-2);g.quadraticCurveTo(-2,-16,8,-14);g.quadraticCurveTo(2,-8,4,-1);fill(g,'#d8d0f0');circ(g,6,-2,1.4);fill(g,'#1a1030');poly(g,[-11,0,-20,-5,-18,3]);fill(g,'#d8d0f0');g.restore();}
function elSym(g,el,x,y,s){g.save();g.translate(x,y);g.scale(s,s);
if(el==='火'){g.beginPath();g.moveTo(0,-10);g.quadraticCurveTo(9,-1,6,6);g.quadraticCurveTo(0,11,-6,6);g.quadraticCurveTo(-9,-1,0,-10);fill(g,'#ff8a3a');circ(g,0,4,3.5);fill(g,'#ffe08a');}
else if(el==='水'){g.beginPath();g.moveTo(0,-10);g.quadraticCurveTo(8,1,7,4);g.arc(0,4,7,0,PI);g.quadraticCurveTo(-8,1,0,-10);fill(g,'#5ac8ff');circ(g,-2,4,2);fill(g,'#e0f6ff');}
else if(el==='風'){g.strokeStyle='#dfe6ff';g.lineWidth=2.2;g.lineCap='round';g.beginPath();g.moveTo(-9,-4);g.lineTo(4,-4);g.arc(4,-7,3,PI/2,-PI*0.9,true);g.stroke();g.beginPath();g.moveTo(-9,2);g.lineTo(7,2);g.arc(7,5.5,3.5,-PI/2,PI*0.8);g.stroke();g.beginPath();g.moveTo(-6,8);g.lineTo(2,8);g.stroke();}
else{g.beginPath();g.moveTo(0,-10);g.quadraticCurveTo(10,-6,8,4);g.quadraticCurveTo(4,10,0,10);g.quadraticCurveTo(-4,10,-8,4);g.quadraticCurveTo(-10,-6,0,-10);fill(g,'#7ac86a');g.strokeStyle='#2a5a1a';g.lineWidth=1.2;g.beginPath();g.moveTo(0,-8);g.lineTo(0,9);g.stroke();}
g.restore();}
// スートの 印
function wand(g,x,y,s,a){g.save();g.translate(x,y);g.rotate(a||0);g.scale(s,s);glow(g,0,-24,12,'rgba(255,150,60,.55)');rr(g,-2.6,-22,5.2,44,2.6);fill(g,LG(g,-3,0,3,0,[0,'#c08040',0.5,'#f0c070',1,'#7a4a1a']));
poly(g,[2,-8,10,-13,4,-5]);fill(g,'#6ac85a');poly(g,[-2,4,-10,0,-4,7]);fill(g,'#6ac85a');star(g,0,-24,4,6,2,0);fill(g,'#ffe08a');g.restore();}
function cup(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.beginPath();g.moveTo(-12,-14);g.quadraticCurveTo(-12,4,-2,6);g.lineTo(-2,12);g.lineTo(-8,15);g.lineTo(8,15);g.lineTo(2,12);g.lineTo(2,6);g.quadraticCurveTo(12,4,12,-14);g.closePath();fill(g,LG(g,-12,0,12,0,[0,'#a8792a',0.45,'#ffe39a',1,'#8a5a1a']));ell(g,0,-14,12,3.4);fill(g,'#3ab0f0');ell(g,-3,-14.6,5,1.2);fill(g,'#d6f4ff');g.restore();}
function sword(g,x,y,s,a){g.save();g.translate(x,y);g.rotate(a||0);g.scale(s,s);poly(g,[0,-28,3.4,-22,3.4,10,-3.4,10,-3.4,-22]);fill(g,LG(g,-4,0,4,0,[0,'#9aa8c8',0.5,'#ffffff',1,'#7a88b0']));rr(g,-10,10,20,3.6,1.8);fill(g,GOLD);rr(g,-1.8,13,3.6,10,1.5);fill(g,'#6a4a8a');circ(g,0,24.5,2.6);fill(g,GOLD);g.restore();}
function pent(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);circ(g,0,0,13);fill(g,LG(g,-13,-13,13,13,[0,'#ffe9a0',0.5,'#d8a83a',1,'#8a6018']));circ(g,0,0,10.2);strk(g,'#7a5212',1.2);star(g,0,0,5,8.6,3.4);fill(g,'#7a5212');star(g,0,0,5,6.6,2.6);fill(g,'#fff0b8');g.restore();}
function suitIcon(g,k,x,y,s,a){if(k==='wand')wand(g,x,y,s,a);else if(k==='cup')cup(g,x,y,s);else if(k==='sword')sword(g,x,y,s,a);else pent(g,x,y,s);}
function key(g,x,y,s,a){g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);circ(g,0,-18,7);strk(g,GOLD,3);rr(g,-1.6,-11,3.2,28,1.5);fill(g,GOLD);g.fillRect(1,10,6,3);g.fillRect(1,15,4,3);g.restore();}
function crown(g,x,y,s,c){g.save();g.translate(x,y);g.scale(s,s);poly(g,[-16,6,-16,-6,-9,1,-4,-11,0,-2,4,-11,9,1,16,-6,16,6]);fill(g,c||GOLD);circ(g,-4,-11,2);fill(g,'#ff7a9a');circ(g,4,-11,2);fill(g,'#7ac8ff');g.fillStyle='rgba(0,0,0,.25)';g.fillRect(-16,3,32,3);g.restore();}
// ---------- 大アルカナ 22枚の絵(1枚ずつ ちがう 象徴) ----------
var CX=AX+AW/2,CY=AY+AH/2,BOT=AY+AH;
function sky(g,c1,c2){g.fillStyle=LG(g,0,AY,0,BOT,[0,c1,1,c2]);g.fillRect(AX,AY,AW,AH);}
var MART=[
function(g,R){// 0 愚者: 紙の舟で まだ知らない海へ。風にのる 一枚の羽
sky(g,'#2a2a7a','#7a5aa8');dust(g,R,40,AX,AY,AW,120,'#fff');crescent(g,AX+40,AY+40,16,'#fff4c8');waves(g,AY+150,BOT,'#2a5aa8','#0e2050',5);
g.fillStyle='rgba(255,240,200,.25)';poly(g,[CX+10,AY+150,CX+46,AY+150,CX+70,BOT,CX-14,BOT]);g.fill();
poly(g,[CX-30,AY+156,CX+24,AY+156,CX+12,AY+170,CX-20,AY+170]);fill(g,'#f6f0e6');poly(g,[CX-4,AY+154,CX-4,AY+110,CX+20,AY+150]);fill(g,'#ffffff');poly(g,[CX-6,AY+154,CX-6,AY+118,CX-26,AY+150]);fill(g,'#e6defa');
g.save();g.translate(CX+40,AY+70);g.rotate(0.6);g.beginPath();g.moveTo(0,-22);g.quadraticCurveTo(10,-6,2,22);g.quadraticCurveTo(-8,-4,0,-22);fill(g,'#ffffff');g.strokeStyle='#b8b0d8';g.lineWidth=1;g.beginPath();g.moveTo(0,-20);g.lineTo(1,22);g.stroke();g.restore();
for(var k=0;k<3;k++){g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=1.3;g.beginPath();g.moveTo(AX+20+k*30,AY+92+k*8);g.quadraticCurveTo(AX+50+k*30,AY+84+k*8,AX+80+k*30,AY+92+k*8);g.stroke();}},
function(g,R){// 1 魔術師: 光の杖のまわりを 4つの印が めぐる
sky(g,'#1a1050','#4a1a6a');dust(g,R,50,AX,AY,AW,AH,'#fff');glow(g,CX,CY-10,80,'rgba(255,220,140,.35)');
circ(g,CX,CY-10,58);strk(g,'rgba(232,197,106,.6)',1.5);circ(g,CX,CY-10,44);strk(g,'rgba(232,197,106,.3)',1);
rr(g,CX-3,CY-50,6,100,3);fill(g,LG(g,CX-3,0,CX+3,0,[0,'#c8a050',0.5,'#fff6d0',1,'#a07a30']));glow(g,CX,CY-56,30,'rgba(255,255,220,.9)');star(g,CX,CY-56,8,14,4);fill(g,'#fffbe8');
wand(g,CX,CY-68,0.8,0);cup(g,CX+58,CY-10,0.9);sword(g,CX,CY+48,0.8,PI);pent(g,CX-58,CY-10,0.9);
g.fillStyle='#3a1a5a';rr(g,AX+10,BOT-26,AW-20,14,4);g.fill();g.fillStyle=GOLD;g.fillRect(AX+14,BOT-24,AW-28,2);},
function(g,R){// 2 女教皇: 月の光と しずかな水、とじた本
sky(g,'#0e1a4a','#1a2a6a');dust(g,R,40,AX,AY,AW,110,'#fff');glow(g,CX,AY+56,70,'rgba(200,220,255,.4)');circ(g,CX,AY+56,30);fill(g,'#eef2ff');circ(g,CX-8,AY+50,6);fill(g,'rgba(180,190,230,.5)');circ(g,CX+10,AY+64,4);fill(g,'rgba(180,190,230,.5)');
for(var k=0;k<9;k++){g.fillStyle='rgba(160,180,255,'+(0.06+0.05*(k%2))+')';g.fillRect(AX+k*AW/9,AY,AW/18,AH*0.62);}
waves(g,AY+136,BOT,'#1a3a7a','#081236',4);g.fillStyle='rgba(238,242,255,.35)';ell(g,CX,AY+150,24,4);g.fill();
rr(g,CX-30,BOT-56,60,40,4);fill(g,'#3a1a6a');rr(g,CX-27,BOT-53,54,34,3);fill(g,'#5a2a8a');g.fillStyle=GOLD;g.fillRect(CX-1,BOT-53,2,34);crescent(g,CX-12,BOT-36,7,GOLD);star(g,CX+13,BOT-36,4,7,2.4,0);fill(g,GOLD);},
function(g,R){// 3 女帝: 実りの木と 麦畑、あたたかな ひかり
sky(g,'#5a2a6a','#e09a6a');glow(g,CX,AY+40,90,'rgba(255,220,150,.5)');hill(g,AY+160,8,'#c89a3a',0);
for(var k=0;k<26;k++){var x=AX+6+k*6.4,h=24+R()*14;g.strokeStyle='#8a6a1a';g.lineWidth=1;g.beginPath();g.moveTo(x,BOT);g.lineTo(x,BOT-h);g.stroke();ell(g,x,BOT-h,2,5);fill(g,'#f0c860');}
rr(g,CX-5,AY+92,10,70,4);fill(g,'#6a3a1a');circ(g,CX,AY+82,46);fill(g,'#3a8a4a');circ(g,CX-24,AY+92,26);fill(g,'#4a9a5a');circ(g,CX+26,AY+90,26);fill(g,'#2f7a3e');
for(k=0;k<9;k++){var a=k*0.7,rx=CX+Math.cos(a*2.3)*34,ry=AY+82+Math.sin(a*3.1)*28;heart(g,rx,ry,5.5);fill(g,'#ff7a9a');}
star(g,CX,AY+28,5,9,4);fill(g,'#fff0b0');},
function(g,R){// 4 皇帝: 山の上の 四角い城と 王冠
sky(g,'#6a1a2a','#e07a3a');glow(g,CX,AY+60,80,'rgba(255,200,120,.35)');poly(g,[AX,BOT,AX+40,AY+120,AX+80,BOT]);fill(g,'#5a2a3a');poly(g,[AX+AW,BOT,AX+AW-50,AY+110,AX+AW-100,BOT]);fill(g,'#4a2030');
poly(g,[CX-60,BOT,CX,AY+100,CX+60,BOT]);fill(g,'#7a3a3a');poly(g,[CX-14,AY+116,CX,AY+100,CX+14,AY+116]);fill(g,'#f0e0e0');
rr(g,CX-26,AY+70,52,40,2);fill(g,'#8a6a5a');for(var k=0;k<5;k++){g.fillStyle='#8a6a5a';g.fillRect(CX-26+k*11,AY+64,7,7);}g.fillStyle='#2a1020';rr(g,CX-7,AY+88,14,22,7);g.fill();
crown(g,CX,AY+44,1.6);glow(g,CX,AY+40,26,'rgba(255,230,150,.5)');},
function(g,R){// 5 教皇: 鐘の塔と 交差した 二本の鍵
sky(g,'#1a1a4a','#3a2a6a');dust(g,R,30,AX,AY,AW,AH,'#fff');rr(g,CX-40,AY+20,80,140,40);fill(g,'#4a3a7a');rr(g,CX-30,AY+34,60,110,30);fill(g,'#1a1236');
glow(g,CX,AY+80,40,'rgba(255,220,140,.5)');g.beginPath();g.moveTo(CX-20,AY+100);g.quadraticCurveTo(CX-20,AY+58,CX,AY+56);g.quadraticCurveTo(CX+20,AY+58,CX+20,AY+100);g.closePath();fill(g,LG(g,CX-20,0,CX+20,0,[0,'#a8792a',0.5,'#ffe9a0',1,'#8a5a1a']));circ(g,CX,AY+104,5);fill(g,GOLD);
for(var k=0;k<3;k++){g.beginPath();g.arc(CX,AY+80,30+k*10,-0.6,0.6);strk(g,'rgba(255,230,160,'+(0.5-k*0.14)+')',1.6);g.beginPath();g.arc(CX,AY+80,30+k*10,PI-0.6,PI+0.6);g.stroke();}
key(g,CX-14,BOT-34,1.1,-0.6);key(g,CX+14,BOT-34,1.1,0.6);g.fillStyle='#2a1a4a';g.fillRect(AX,BOT-10,AW,10);},
function(g,R){// 6 恋人: 向かいあう二羽の鳥が つくる ハートと、二つに 分かれた 道
sky(g,'#3a1a5a','#c87aa8');glow(g,CX,AY+40,70,'rgba(255,230,200,.5)');circ(g,CX,AY+40,18);fill(g,'#fff0d0');
hill(g,AY+170,6,'#3a6a4a',1);g.fillStyle='#e8d8b0';g.beginPath();g.moveTo(CX-8,BOT);g.lineTo(CX+8,BOT);g.lineTo(CX+4,AY+186);g.lineTo(CX+40,AY+164);g.lineTo(CX+34,AY+162);g.lineTo(CX,AY+180);g.lineTo(CX-34,AY+162);g.lineTo(CX-40,AY+164);g.lineTo(CX-4,AY+186);g.closePath();g.fill();
heart(g,CX,AY+104,36);strk(g,'rgba(255,170,200,.8)',3);bird(g,CX-30,AY+100,1.3,false);bird(g,CX+30,AY+100,1.3,true);heart(g,CX,AY+92,7);fill(g,'#ff6a9a');},
function(g,R){// 7 戦車: 星の帆の 船が 波を こえて 進む
sky(g,'#0e1a4a','#3a5a9a');dust(g,R,30,AX,AY,AW,90,'#fff');waves(g,AY+150,BOT,'#1a4a8a','#0a1a40',5);
for(var k=0;k<5;k++){g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=1.5;g.beginPath();g.moveTo(AX+8,AY+120+k*9);g.lineTo(AX+40+k*6,AY+120+k*9);g.stroke();}
g.beginPath();g.moveTo(CX-50,AY+150);g.lineTo(CX+56,AY+150);g.lineTo(CX+40,AY+170);g.lineTo(CX-40,AY+170);g.closePath();fill(g,'#7a3a2a');g.fillStyle=GOLD;g.fillRect(CX-44,AY+154,92,3);
rr(g,CX-2,AY+50,4,100,2);fill(g,'#5a3a2a');poly(g,[CX+4,AY+56,CX+50,AY+100,CX+4,AY+142]);fill(g,'#f6f0e6');poly(g,[CX-4,AY+64,CX-40,AY+110,CX-4,AY+140]);fill(g,'#e0d8f8');star(g,CX+20,AY+100,8,13,5);fill(g,GOLD);
poly(g,[CX,AY+50,CX+20,AY+56,CX,AY+62]);fill(g,'#d83a5a');g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=2;g.beginPath();g.moveTo(CX+56,AY+152);g.quadraticCurveTo(CX+66,AY+160,CX+76,AY+150);g.stroke();},
function(g,R){// 8 力: 花のかんむりを のせた、目をとじた やさしい獅子
sky(g,'#5a1a3a','#e09a4a');glow(g,CX,CY,90,'rgba(255,210,120,.4)');
for(var k=0;k<16;k++){var a=k/16*TAU;g.save();g.translate(CX,CY);g.rotate(a);ell(g,0,-46,13,22);fill(g,k%2?'#d8862a':'#e8a03a');g.restore();}
circ(g,CX,CY,36);fill(g,'#f6c860');ell(g,CX,CY+14,18,13);fill(g,'#fde0a0');
g.strokeStyle='#5a3010';g.lineWidth=2.4;g.lineCap='round';g.beginPath();g.arc(CX-13,CY-4,6,0.2,PI-0.2);g.stroke();g.beginPath();g.arc(CX+13,CY-4,6,0.2,PI-0.2);g.stroke();
poly(g,[CX-6,CY+6,CX+6,CY+6,CX,CY+13]);fill(g,'#7a3a1a');g.beginPath();g.moveTo(CX,CY+13);g.quadraticCurveTo(CX-6,CY+20,CX-11,CY+16);g.moveTo(CX,CY+13);g.quadraticCurveTo(CX+6,CY+20,CX+11,CY+16);g.stroke();
for(k=0;k<7;k++){var fx=CX-36+k*12,fy=CY-34-Math.sin(k/6*PI)*8;for(var p=0;p<5;p++){circ(g,fx+Math.cos(p*TAU/5)*4,fy+Math.sin(p*TAU/5)*4,3);fill(g,k%2?'#ff8aaa':'#fff0f6');}circ(g,fx,fy,2.4);fill(g,'#ffd040');}},
function(g,R){// 9 隠者: 夜の山道、星の入った ランタンを 持つ 旅人
sky(g,'#060a26','#1a1a4a');dust(g,R,70,AX,AY,AW,AH*0.7,'#fff');poly(g,[AX,BOT,AX,AY+130,CX-10,AY+90,AX+AW,AY+150,AX+AW,BOT]);fill(g,'#1a1a3a');poly(g,[CX-10,AY+90,CX+4,AY+102,CX-22,AY+104]);fill(g,'#d8e0ff');
for(var k=0;k<6;k++){circ(g,AX+30+k*20,BOT-20-k*8,1.6);fill(g,'rgba(255,230,160,.6)');}
g.fillStyle='rgba(255,230,170,.25)';ell(g,CX+12,AY+180,30,6);g.fill();figure(g,CX+6,AY+180,1.55,'#3a3a6a','#e8d0b0','#2a2a5a');g.fillStyle='#e8e4f0';g.beginPath();g.moveTo(CX-1,AY+113);g.quadraticCurveTo(CX+6,AY+134,CX+13,AY+113);g.quadraticCurveTo(CX+6,AY+118,CX-1,AY+113);g.fill();g.fillStyle='#2a1a2a';ell(g,CX+2.6,AY+108.5,1.3,0.7);g.fill();ell(g,CX+9.4,AY+108.5,1.3,0.7);g.fill();
var hx=CX+22.2;rr(g,hx-1.3,AY+84,2.6,96,1);fill(g,'#8a6a3a');circ(g,hx,AY+152,3.6);fill(g,'#e8d0b0');glow(g,hx,AY+78,50,'rgba(255,220,140,.7)');g.strokeStyle='#8a6a3a';g.lineWidth=1.2;g.beginPath();g.moveTo(hx,AY+84);g.lineTo(hx,AY+76);g.stroke();rr(g,hx-7.5,AY+68,15,18,3);fill(g,'#c89a3a');rr(g,hx-5.5,AY+70,11,14,2);fill(g,'#fff6c8');star(g,hx,AY+77,6,5.4,2.2);fill(g,GOLD);poly(g,[hx-8.5,AY+68,hx+8.5,AY+68,hx,AY+61]);fill(g,'#a8792a');},
function(g,R){// 10 運命の輪: 4つの元素を のせて まわる 大きな輪
sky(g,'#2a1a6a','#5a3a9a');dust(g,R,30,AX,AY,AW,AH,'#fff');
for(var k=0;k<4;k++){var qx=k%2?AX+AW-20:AX+20,qy=k<2?AY+22:BOT-22;ell(g,qx,qy,22,12);fill(g,'rgba(230,220,255,.4)');ell(g,qx+8,qy-4,14,9);fill(g,'rgba(230,220,255,.35)');}
glow(g,CX,CY,90,'rgba(255,220,150,.3)');circ(g,CX,CY,62);fill(g,'#4a2a7a');circ(g,CX,CY,62);strk(g,GOLD,5);circ(g,CX,CY,48);strk(g,'rgba(232,197,106,.6)',2);
for(k=0;k<8;k++){var a=k*PI/4;g.strokeStyle=GOLD;g.lineWidth=3;g.beginPath();g.moveTo(CX+Math.cos(a)*12,CY+Math.sin(a)*12);g.lineTo(CX+Math.cos(a)*48,CY+Math.sin(a)*48);g.stroke();}
circ(g,CX,CY,13);fill(g,GOLD);star(g,CX,CY,8,10,4);fill(g,'#fff6d0');var E=['火','水','風','地'];for(k=0;k<4;k++){var b=-PI/2+k*PI/2;elSym(g,E[k],CX+Math.cos(b)*55,CY+Math.sin(b)*55,0.9);}},
function(g,R){// 11 正義: まっすぐな 剣と つりあった 天びん
sky(g,'#1a1240','#3a2a6a');dust(g,R,30,AX,AY,AW,AH,'#fff');glow(g,CX,CY,80,'rgba(220,220,255,.3)');
sword(g,CX,CY+6,2.6,0);g.fillStyle=GOLD;g.fillRect(CX-58,CY-30,116,4);circ(g,CX,CY-28,6);fill(g,GOLD);
for(var k=-1;k<=1;k+=2){var px=CX+k*54;g.strokeStyle=GOLD;g.lineWidth=1.2;g.beginPath();g.moveTo(px,CY-28);g.lineTo(px-14,CY+10);g.moveTo(px,CY-28);g.lineTo(px+14,CY+10);g.stroke();g.beginPath();g.arc(px,CY+10,15,0,PI);g.closePath();fill(g,LG(g,px-15,0,px+15,0,[0,'#a8792a',0.5,'#ffe9a0',1,'#8a5a1a']));}
g.fillStyle='#2a1a4a';g.fillRect(AX,BOT-12,AW,12);g.fillStyle=GOLD;g.fillRect(AX,BOT-12,AW,1.5);},
function(g,R){// 12 吊るされた男: 木の枝から さかさまに。頭のまわりに 光の輪
sky(g,'#0e2a4a','#2a5a7a');dust(g,R,20,AX,AY,AW,AH,'#fff');rr(g,AX+10,AY+26,AW-20,10,5);fill(g,'#5a3a2a');for(var k=0;k<5;k++){ell(g,AX+24+k*32,AY+24,9,5);fill(g,'#3a8a5a');}
g.strokeStyle='#c8b08a';g.lineWidth=2;g.beginPath();g.moveTo(CX,AY+36);g.lineTo(CX,AY+70);g.stroke();
glow(g,CX,AY+144,44,'rgba(255,230,150,.55)');g.save();g.translate(CX,AY+70);g.rotate(PI);figure(g,0,0,1.6,'#3a4a9a','#f3d9b8');g.restore();
g.strokeStyle='#2a1640';g.lineWidth=2;g.lineCap='round';g.beginPath();g.arc(CX-6,AY+146,3,PI+0.4,-0.4);g.stroke();g.beginPath();g.arc(CX+6,AY+146,3,PI+0.4,-0.4);g.stroke();g.beginPath();g.arc(CX,AY+136,4,PI+0.3,-0.3);g.stroke();
circ(g,CX,AY+144,20);strk(g,GOLD,2.2);
waves(g,AY+184,BOT,'#1a4a6a','#0a2036',2);},
function(g,R){// 13 死神(おわりと はじまり): 落ちる葉と、さなぎから 生まれる ちょう。新しい芽
sky(g,'#1a1236','#5a3a6a');g.fillStyle=LG(g,0,AY+140,0,AY+170,[0,'rgba(255,170,120,0)',1,'rgba(255,190,140,.6)']);g.fillRect(AX,AY+140,AW,30);
hill(g,AY+176,4,'#2a2440',0);g.save();g.translate(AX+40,AY+60);g.rotate(0.7);g.beginPath();g.moveTo(0,-12);g.quadraticCurveTo(10,0,0,12);g.quadraticCurveTo(-10,0,0,-12);fill(g,'#c8803a');g.restore();
ell(g,AX+44,AY+120,6,12);fill(g,'#6a5a4a');g.strokeStyle='#4a3a2a';g.lineWidth=1.4;g.beginPath();g.moveTo(AX+44,AY+108);g.lineTo(AX+44,AY+96);g.stroke();
var bx=CX+14,by=AY+96;for(var s=-1;s<=1;s+=2){g.beginPath();g.moveTo(bx,by);g.bezierCurveTo(bx+s*44,by-46,bx+s*58,by+4,bx,by+4);fill(g,LG(g,bx,by-40,bx+s*50,by,[0,'#ffe9a0',1,'#b47aff']));g.beginPath();g.moveTo(bx,by+2);g.bezierCurveTo(bx+s*36,by+10,bx+s*30,by+40,bx,by+12);fill(g,'#d8a0ff');circ(g,bx+s*26,by-12,4);fill(g,'#fff6d0');}
rr(g,bx-2,by-14,4,30,2);fill(g,'#2a1a3a');
g.strokeStyle='#5ac85a';g.lineWidth=2.4;g.beginPath();g.moveTo(CX,BOT-6);g.lineTo(CX,BOT-30);g.stroke();ell(g,CX-8,BOT-32,9,4);fill(g,'#6ad86a');ell(g,CX+8,BOT-34,9,4);fill(g,'#6ad86a');},
function(g,R){// 14 節制: 二つの杯の あいだを 水が 行き来する
sky(g,'#1a2a5a','#6a8ac8');glow(g,CX,AY+170,70,'rgba(255,220,160,.5)');hill(g,AY+176,10,'#3a5a6a',0.4);
var Lx=CX-40,Ly=AY+80,Rx=CX+40,Ry=AY+130;g.save();g.translate(Lx,Ly);g.rotate(0.5);cup(g,0,0,1.5);g.restore();g.save();g.translate(Rx,Ry);g.rotate(-0.2);cup(g,0,0,1.5);g.restore();
for(var k=0;k<14;k++){var t=k/13,x=Lx+14+(Rx-Lx-14)*t,y=Ly-6+(Ry-Ly-14)*t-Math.sin(t*PI)*30;circ(g,x,y,3.4-t);fill(g,'rgba(140,220,255,'+(0.9-t*0.3)+')');}
star(g,CX,AY+30,6,9,3);fill(g,'#fff6d0');circ(g,CX,BOT-14,6);fill(g,'#ffe08a');},
function(g,R){// 15 悪魔: 角の かげと くさりの錠前。くさりは ゆるく、はずせる
sky(g,'#1a0a1a','#4a1a3a');glow(g,CX,AY+60,80,'rgba(200,60,120,.35)');
g.beginPath();g.moveTo(CX-44,AY+70);g.quadraticCurveTo(CX-60,AY+30,CX-34,AY+16);g.quadraticCurveTo(CX-42,AY+40,CX-24,AY+56);g.closePath();fill(g,'#7a2a4a');g.beginPath();g.moveTo(CX+44,AY+70);g.quadraticCurveTo(CX+60,AY+30,CX+34,AY+16);g.quadraticCurveTo(CX+42,AY+40,CX+24,AY+56);g.closePath();fill(g,'#7a2a4a');
ell(g,CX,AY+82,40,30);fill(g,'#3a0e2a');ell(g,CX-14,AY+80,7,4);fill(g,'#ff6a9a');ell(g,CX+14,AY+80,7,4);fill(g,'#ff6a9a');
for(var k=0;k<7;k++){ell(g,CX-48+k*8,AY+150+Math.sin(k)*4,5,3.4);strk(g,'#9a8aa8',2);ell(g,CX+48-k*8,AY+150+Math.sin(k)*4,5,3.4);g.stroke();}
rr(g,CX-18,AY+142,36,30,5);fill(g,LG(g,CX-18,0,CX+18,0,[0,'#8a6a2a',0.5,'#e8c56a',1,'#6a4a1a']));g.beginPath();g.arc(CX,AY+142,11,PI,0);strk(g,'#9a8aa8',4);circ(g,CX,AY+154,3);fill(g,'#2a0e1a');g.fillStyle='#2a0e1a';g.fillRect(CX-1.4,AY+154,2.8,8);
g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=1;g.beginPath();g.moveTo(CX+52,AY+170);g.lineTo(CX+66,AY+190);g.stroke();ell(g,CX+70,AY+196,5,3.4);strk(g,'#9a8aa8',2);},
function(g,R){// 16 塔: 岩の島の 高い塔に いなずま。王冠が はじけとぶ
sky(g,'#0a0a26','#3a1a4a');dust(g,R,20,AX,AY,AW,AH,'#fff');waves(g,AY+186,BOT,'#1a2a5a','#0a0e26',2);poly(g,[CX-40,BOT-26,CX+40,BOT-26,CX+30,AY+176,CX-34,AY+178]);fill(g,'#3a3040');
rr(g,CX-18,AY+70,36,108,3);fill(g,'#6a5a6a');for(var k=0;k<4;k++){g.fillStyle='#1a1026';g.fillRect(CX-5,AY+86+k*22,10,12);g.fillStyle='rgba(255,200,120,.8)';g.fillRect(CX-4,AY+87+k*22,8,10);}
poly(g,[CX-22,AY+70,CX+22,AY+70,CX+16,AY+60,CX-16,AY+60]);fill(g,'#7a6a7a');
g.save();g.translate(CX+30,AY+40);g.rotate(0.6);crown(g,0,0,1);g.restore();
glow(g,CX+20,AY+56,40,'rgba(255,255,200,.6)');poly(g,[CX+40,AY,CX+18,AY+30,CX+28,AY+32,CX+10,AY+62,CX+40,AY+26,CX+30,AY+24]);fill(g,'#fff6a0');
for(k=0;k<8;k++){var a=-PI/2+(k-3.5)*0.4;circ(g,CX+Math.cos(a)*(30+R()*16),AY+60+Math.sin(a)*(20+R()*14),1.8);fill(g,'#ffd060');}},
function(g,R){// 17 星: 大きな 八つの光の星と、七つの 小さな星。ねがいの 泉
sky(g,'#0a1440','#2a3a7a');dust(g,R,60,AX,AY,AW,AH*0.6,'#fff');glow(g,CX,AY+64,60,'rgba(255,250,220,.6)');star(g,CX,AY+64,8,30,10);fill(g,'#fff8d8');star(g,CX,AY+64,8,16,6,-PI/2+PI/8);fill(g,'#ffe08a');
for(var k=0;k<7;k++){var a=PI*0.15+k*PI*0.7/6,x=CX+Math.cos(a+PI)*70,y=AY+64+Math.sin(a+PI)*-22+30;star(g,x,y-30,8,6,2);fill(g,'#ffffff');}
waves(g,AY+160,BOT,'#2a5aa8','#0a1a50',4);g.save();g.translate(CX-30,AY+130);g.rotate(0.8);g.beginPath();g.moveTo(-8,-14);g.lineTo(8,-14);g.quadraticCurveTo(14,4,4,12);g.lineTo(-4,12);g.quadraticCurveTo(-14,4,-8,-14);fill(g,'#c8a050');g.restore();
for(k=0;k<8;k++){circ(g,CX-18+k*2,AY+140+k*3.2,2.4);fill(g,'rgba(160,220,255,.9)');}ell(g,CX-4,AY+168,14,3);fill(g,'rgba(200,240,255,.6)');},
function(g,R){// 18 月: 霧の夜、二本の糸杉の あいだを 遠くへ つづく 道
sky(g,'#0a0e30','#2a2a5a');dust(g,R,30,AX,AY,AW,AH*0.5,'#fff');glow(g,CX,AY+56,70,'rgba(220,220,255,.45)');crescent(g,CX,AY+56,32,'#f4f0ff',14);
for(var k=0;k<7;k++){var a=PI*0.2+k*PI*0.1;g.beginPath();g.moveTo(CX-8+Math.cos(a)*44,AY+56+Math.sin(a)*44);g.lineTo(CX-8+Math.cos(a)*50,AY+56+Math.sin(a)*50+4);strk(g,'rgba(255,240,200,.6)',2);}
hill(g,AY+150,6,'#1a2a3a',0.8);cypress(g,AX+30,AY+176,70,'#0e1a26');cypress(g,AX+AW-30,AY+176,70,'#0e1a26');
g.fillStyle='rgba(230,220,200,.75)';g.beginPath();g.moveTo(CX-20,BOT);g.quadraticCurveTo(CX+30,AY+190,CX-6,AY+166);g.quadraticCurveTo(CX-24,AY+150,CX,AY+146);g.lineTo(CX+3,AY+147);g.quadraticCurveTo(CX-14,AY+156,CX+4,AY+168);g.quadraticCurveTo(CX+46,AY+192,CX+16,BOT);g.closePath();g.fill();
for(k=0;k<3;k++){g.fillStyle='rgba(200,200,255,'+(0.12+k*0.05)+')';g.fillRect(AX,AY+120+k*22,AW,8);}},
function(g,R){// 19 太陽: 笑顔の 太陽と ならんで さく ひまわり
sky(g,'#ff9a3a','#ffe0a0');glow(g,CX,AY+70,100,'rgba(255,255,220,.7)');
for(var k=0;k<16;k++){var a=k/16*TAU;g.save();g.translate(CX,AY+70);g.rotate(a);if(k%2)poly(g,[-5,-40,5,-40,0,-62]);else{g.beginPath();g.moveTo(-4,-40);g.quadraticCurveTo(6,-50,-2,-58);g.quadraticCurveTo(8,-62,2,-68);g.lineTo(8,-40);g.closePath();}fill(g,'#ffcf3a');g.restore();}
circ(g,CX,AY+70,38);fill(g,RG(g,CX,AY+64,4,40,[0,'#fff6c0',1,'#ffb020']));g.strokeStyle='#a85a10';g.lineWidth=2.4;g.lineCap='round';g.beginPath();g.arc(CX-12,AY+66,5,PI+0.3,-0.3);g.stroke();g.beginPath();g.arc(CX+12,AY+66,5,PI+0.3,-0.3);g.stroke();g.beginPath();g.arc(CX,AY+76,12,0.3,PI-0.3);g.stroke();
hill(g,AY+186,4,'#5a9a3a',0);for(k=0;k<3;k++){var fx=CX-52+k*52,fy=AY+150+(k===1?-10:0);g.strokeStyle='#3a7a2a';g.lineWidth=3;g.beginPath();g.moveTo(fx,BOT);g.lineTo(fx,fy);g.stroke();for(var p=0;p<12;p++){g.save();g.translate(fx,fy);g.rotate(p/12*TAU);ell(g,0,-12,4,7);fill(g,'#ffd020');g.restore();}circ(g,fx,fy,8);fill(g,'#7a4a1a');}},
function(g,R){// 20 審判: 雲間から ひびく つのぶえ、目をさまして のびる 三つの 光
sky(g,'#3a4a8a','#c8b0e0');for(var k=0;k<4;k++){ell(g,AX+20+k*44,AY+46+(k%2)*8,30,16);fill(g,'rgba(255,255,255,.55)');}glow(g,CX,AY+50,60,'rgba(255,240,200,.7)');
g.save();g.translate(CX-10,AY+58);g.rotate(0.5);g.beginPath();g.moveTo(-34,-3);g.lineTo(10,-4);g.lineTo(26,-14);g.lineTo(26,14);g.lineTo(10,4);g.lineTo(-34,3);g.closePath();fill(g,LG(g,-34,0,26,0,[0,'#a8792a',0.6,'#ffe9a0',1,'#c89a3a']));g.restore();
for(k=0;k<4;k++){g.beginPath();g.arc(CX+12,AY+72,14+k*10,0.2,1.3);strk(g,'rgba(255,240,200,'+(0.8-k*0.18)+')',2);}
hill(g,AY+180,6,'#3a3a6a',0.3);for(k=0;k<3;k++){var x=CX-46+k*46;g.fillStyle=LG(g,0,AY+110,0,AY+186,[0,'rgba(255,240,200,0)',1,'rgba(255,240,200,.55)']);g.fillRect(x-8,AY+110,16,76);g.strokeStyle='#7ae07a';g.lineWidth=2.4;g.beginPath();g.moveTo(x,AY+188);g.lineTo(x,AY+168);g.stroke();ell(g,x-6,AY+168,7,3.4);fill(g,'#8af08a');ell(g,x+6,AY+166,7,3.4);fill(g,'#8af08a');}},
function(g,R){// 21 世界: 月桂樹の わの中に 青い島の星。四すみに 四つの元素
sky(g,'#1a1240','#3a2a7a');dust(g,R,50,AX,AY,AW,AH,'#fff');glow(g,CX,CY,90,'rgba(255,230,160,.3)');
for(var k=0;k<28;k++){var a=k/28*TAU,x=CX+Math.cos(a)*56,y=CY+Math.sin(a)*72;g.save();g.translate(x,y);g.rotate(a+PI/2);ell(g,0,0,4,9);fill(g,k%2?'#4aa86a':'#6ac88a');g.restore();}
g.save();g.translate(CX,CY-74);g.fillStyle='#d83a5a';poly(g,[-10,-4,0,0,-10,6]);g.fill();poly(g,[10,-4,0,0,10,6]);g.fill();g.restore();
circ(g,CX,CY,36);fill(g,RG(g,CX-10,CY-10,4,40,[0,'#7ad0ff',1,'#1a5aa8']));g.save();circ(g,CX,CY,36);g.clip();ell(g,CX-8,CY+4,16,10);fill(g,'#6ac86a');ell(g,CX+16,CY-14,9,6);fill(g,'#7ad87a');ell(g,CX+6,CY+22,6,4);fill(g,'#6ac86a');g.restore();circ(g,CX,CY,36);strk(g,'rgba(255,255,255,.4)',1.5);
elSym(g,'火',AX+20,AY+22,1.1);elSym(g,'水',AX+AW-20,AY+22,1.1);elSym(g,'風',AX+20,BOT-22,1.1);elSym(g,'地',AX+AW-20,BOT-22,1.1);}];
// ---------- 小アルカナの 絵 ----------
var BGS={wand:['#5a1a2a','#e0803a'],cup:['#0e2a5a','#3a8ac8'],sword:['#1a1a4a','#7a8ab8'],pent:['#1a3a2a','#8ab05a']};
function minorBg(g,c,R){var b=BGS[c.suit];sky(g,b[0],b[1]);
if(c.suit==='wand'){glow(g,CX,BOT-30,90,'rgba(255,190,100,.35)');hill(g,BOT-30,10,'rgba(120,40,30,.8)',0.5);hill(g,BOT-14,6,'rgba(80,20,20,.9)',2);}
else if(c.suit==='cup'){dust(g,R,20,AX,AY,AW,AH*0.4,'#fff');waves(g,BOT-50,BOT,'rgba(30,90,170,.9)','#0a2050',4);}
else if(c.suit==='sword'){for(var k=0;k<4;k++){ell(g,AX+20+R()*AW*0.8,AY+30+R()*AH*0.7,26+R()*16,8);fill(g,'rgba(220,230,255,.18)');}g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=1.2;for(k=0;k<5;k++){var y=AY+40+k*36;g.beginPath();g.moveTo(AX+10,y);g.quadraticCurveTo(CX,y-8,AX+AW-10,y+4);g.stroke();}}
else{hill(g,BOT-40,8,'rgba(60,110,50,.9)',0.2);hill(g,BOT-18,5,'rgba(40,80,30,.95)',1.6);for(k=0;k<8;k++){circ(g,AX+12+R()*(AW-24),BOT-10-R()*30,2.4);fill(g,k%2?'#ffe0f0':'#fff6a0');}}}
// 2〜10 の ならび(art の中 0〜1)
var PIPS={1:[[0.5,0.5]],2:[[0.5,0.25],[0.5,0.75]],3:[[0.5,0.2],[0.5,0.5],[0.5,0.8]],4:[[0.3,0.25],[0.7,0.25],[0.3,0.75],[0.7,0.75]],5:[[0.3,0.22],[0.7,0.22],[0.5,0.5],[0.3,0.78],[0.7,0.78]],
6:[[0.3,0.2],[0.7,0.2],[0.3,0.5],[0.7,0.5],[0.3,0.8],[0.7,0.8]],7:[[0.3,0.18],[0.7,0.18],[0.5,0.34],[0.3,0.52],[0.7,0.52],[0.3,0.82],[0.7,0.82]],
8:[[0.3,0.16],[0.7,0.16],[0.5,0.32],[0.3,0.48],[0.7,0.48],[0.5,0.66],[0.3,0.84],[0.7,0.84]],9:[[0.27,0.16],[0.73,0.16],[0.27,0.38],[0.73,0.38],[0.5,0.5],[0.27,0.62],[0.73,0.62],[0.27,0.84],[0.73,0.84]],
10:[[0.27,0.14],[0.73,0.14],[0.5,0.26],[0.27,0.38],[0.73,0.38],[0.27,0.62],[0.73,0.62],[0.5,0.74],[0.27,0.86],[0.73,0.86]]};
function minorArt(g,c,R){minorBg(g,c,R);var s=SUITS[c.suitIdx],k;
if(c.num===1){glow(g,CX,CY,80,'rgba(255,240,200,.55)');for(k=0;k<12;k++){var a=k/12*TAU;g.strokeStyle='rgba(255,240,200,.35)';g.lineWidth=2;g.beginPath();g.moveTo(CX+Math.cos(a)*30,CY+Math.sin(a)*30);g.lineTo(CX+Math.cos(a)*76,CY+Math.sin(a)*76);g.stroke();}
suitIcon(g,c.suit,CX,CY,2.6,0);ell(g,CX,CY+66,26,6);fill(g,'rgba(255,255,255,.12)');return;}
if(c.num<=10){var P=PIPS[c.num],sz=c.num<=3?1.45:c.num<=6?1.2:1.02;
for(k=0;k<P.length;k++){var x=AX+14+P[k][0]*(AW-28),y=AY+10+P[k][1]*(AH-20);glow(g,x,y,20*sz,'rgba(255,240,200,.18)');suitIcon(g,c.suit,x,y,sz,c.suit==='sword'||c.suit==='wand'?(P[k][0]<0.5?-0.25:P[k][0]>0.5?0.25:0):0);}return;}
// 人物札(ペイジ・ナイト・クイーン・キング)。玉座・馬・持ち物まで 描く
var robe=s.c2,face='#f6dcbe',HAIR=['#6a3a1a','#e0b860','#3a2a3a','#b8602a'],hair=HAIR[(c.suitIdx+c.num)%4],n=c.num,hold=c.suit==='sword'||c.suit==='wand';
glow(g,CX,CY-14,78,'rgba(255,240,200,.28)');
if(n>=13){var tw=n===14?76:66,th=n===14?160:146,tb=BOT-4,ttop=tb-th;// 玉座
rr(g,CX-tw/2,ttop,tw,th,12);fill(g,LG(g,CX-tw/2,0,CX+tw/2,0,[0,'#5a3a14',0.5,'#c89a3a',1,'#5a3a14']));
rr(g,CX-tw/2+6,ttop+6,tw-12,th-40,9);fill(g,LG(g,0,ttop,0,tb,[0,shade(s.c2,0.15),1,shade(s.c2,-0.45)]));
g.strokeStyle='rgba(255,230,160,.35)';g.lineWidth=1;for(k=0;k<4;k++){g.beginPath();g.moveTo(CX-tw/2+12+k*(tw-24)/3,ttop+12);g.lineTo(CX-tw/2+12+k*(tw-24)/3,tb-40);g.stroke();}
circ(g,CX-tw/2+4,ttop+4,5);fill(g,GOLD);circ(g,CX+tw/2-4,ttop+4,5);fill(g,GOLD);circ(g,CX,ttop-2,7);fill(g,GOLD);star(g,CX,ttop-2,4,5,1.8,0);fill(g,'#fff6c8');
suitIcon(g,c.suit,CX,ttop+22,0.75,0);
rr(g,CX-tw/2-6,tb-34,tw+12,10,4);fill(g,'#8a5a1a');}
else{g.fillStyle='rgba(0,0,0,.25)';ell(g,CX,BOT-6,42,7);g.fill();}
if(n===12){g.save();g.translate(CX-6,BOT-38);var hc='#ece4f4',hd='#b8acd0',L=[[-30,0.25],[-20,-0.2],[22,-0.3],[32,0.2]];
g.strokeStyle=hd;g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(-37,-4);g.quadraticCurveTo(-56,2,-52,24);g.stroke();
for(k=0;k<4;k++){g.save();g.translate(L[k][0],6);g.rotate(L[k][1]);rr(g,-3.4,0,6.8,25,3);fill(g,k%2?hd:hc);rr(g,-4,22,8,5,2);fill(g,'#5a4a6a');g.restore();}
ell(g,0,0,40,15.5);fill(g,LG(g,0,-15,0,16,[0,'#ffffff',0.5,hc,1,hd]));
g.beginPath();g.moveTo(24,-7);g.quadraticCurveTo(32,-30,43,-44);g.lineTo(55,-37);g.quadraticCurveTo(47,-18,38,8);g.closePath();fill(g,hc);
g.beginPath();g.moveTo(42,-46);g.quadraticCurveTo(60,-49,67,-35);g.quadraticCurveTo(66,-28,59,-29);g.quadraticCurveTo(53,-31,49,-28);g.closePath();fill(g,hc);poly(g,[44,-45,46,-55,50,-45]);fill(g,hc);
circ(g,55,-40,1.8);fill(g,'#2a1a3a');circ(g,64,-32,1);fill(g,'#8a7aa0');
g.strokeStyle=s.c;g.lineWidth=3.4;for(k=0;k<6;k++){var mt=k/5,mx=42-mt*16,my=-46+mt*34;g.beginPath();g.moveTo(mx,my);g.quadraticCurveTo(mx-7,my+2,mx-6,my+8);g.stroke();}
rr(g,-15,-15,30,22,5);fill(g,s.c2);g.strokeStyle=GOLD;g.lineWidth=1.6;rr(g,-15,-15,30,22,5);g.stroke();star(g,0,-4,5,5,2);fill(g,GOLD);
g.restore();}
var fy=n===12?BOT-50:n>=13?BOT-12:BOT-8,sc=n===11?1.95:n===12?1.6:n===13?2.05:2.15;
figure(g,CX,fy,sc,robe,face,false,{hair:hair,cape:n===14?'#8a1a3a':n===13?'#5a2a7a':null,long:n===13||n===11&&c.suitIdx%2===1});
var hy=fy-46*sc;
if(n===11){g.beginPath();g.ellipse?g.ellipse(CX+1*sc,hy-7*sc,10.5*sc,4.2*sc,-0.12,PI,TAU):g.arc(CX,hy-7*sc,10*sc,PI,TAU);fill(g,s.c);rr(g,CX-9.6*sc,hy-8*sc,19.2*sc,2.6*sc,1.3*sc);fill(g,shade(s.c,-0.3));
g.beginPath();g.moveTo(CX+6*sc,hy-9*sc);g.quadraticCurveTo(CX+16*sc,hy-24*sc,CX+22*sc,hy-22*sc);g.quadraticCurveTo(CX+15*sc,hy-16*sc,CX+8*sc,hy-8*sc);g.closePath();fill(g,'#fff');}
else if(n===12){g.beginPath();g.arc(CX,hy-1.5*sc,10.4*sc,PI*1.05,TAU-PI*0.05);g.closePath();fill(g,LG(g,CX-10*sc,0,CX+10*sc,0,[0,'#9aa4c0',0.5,'#f0f4ff',1,'#9aa4c0']));
g.fillStyle='rgba(20,20,40,.55)';g.fillRect(CX-8*sc,hy-3*sc,16*sc,1.4*sc);g.beginPath();g.moveTo(CX,hy-11*sc);g.quadraticCurveTo(CX+8*sc,hy-24*sc,CX+16*sc,hy-20*sc);g.quadraticCurveTo(CX+9*sc,hy-16*sc,CX+3*sc,hy-10*sc);g.closePath();fill(g,s.c);}
else if(n===13){crown(g,CX,hy-10.5*sc,0.62,GOLD);circ(g,CX,hy-15.8*sc,1.3*sc);fill(g,'#ff7aa8');}
else{crown(g,CX,hy-11*sc,0.85,GOLD);g.fillStyle='#f4f0f8';g.beginPath();g.moveTo(CX-7*sc,hy+1.5*sc);g.quadraticCurveTo(CX-6.5*sc,hy+12*sc,CX,hy+13.5*sc);g.quadraticCurveTo(CX+6.5*sc,hy+12*sc,CX+7*sc,hy+1.5*sc);g.quadraticCurveTo(CX,hy+6*sc,CX-7*sc,hy+1.5*sc);g.fill();
g.strokeStyle='rgba(150,140,170,.6)';g.lineWidth=0.6*sc;g.beginPath();g.moveTo(CX-4*sc,hy+4*sc);g.lineTo(CX-2.5*sc,hy+10*sc);g.moveTo(CX+4*sc,hy+4*sc);g.lineTo(CX+2.5*sc,hy+10*sc);g.stroke();}
eyes(g,CX,hy,sc*0.85,n!==14);
var hx=CX+10.4*sc,hhy=fy-18.2*sc;
if(hold)suitIcon(g,c.suit,hx,hhy-13*sc*0.55,1.05+sc*0.05,0.12);else suitIcon(g,c.suit,hx+2,hhy-9,0.95+sc*0.05,0);
circ(g,hx,hhy,2.4*sc);fill(g,face);g.strokeStyle='rgba(120,70,40,.35)';g.lineWidth=0.8;g.stroke();}
// ---------- わく・名前 ----------
function frame(g,c){
g.fillStyle=LG(g,0,0,CW,CH,[0,'#2a1a5a',0.5,NAVY,1,'#1a0e3a']);rr(g,0,0,CW,CH,14);g.fill();
rr(g,4,4,CW-8,CH-8,11);strk(g,GOLD,2.4);rr(g,9,9,CW-18,CH-18,8);strk(g,'rgba(232,197,106,.55)',1);
var k;for(k=0;k<4;k++){var x=k%2?CW-16:16,y=k<2?16:CH-16;star(g,x,y,4,5,1.6,0);fill(g,GOLD);}
}
function labels(g,c){
var maj=c.arcana==='major',el=EL[c.el];
// 上の番号
rr(g,CW/2-30,14,60,24,12);fill(g,'rgba(20,10,46,.9)');rr(g,CW/2-30,14,60,24,12);strk(g,GOLD,1.2);
var lb=maj?c.roman:c.court?RANK_EN[c.num]:(c.num===1?'ACE':c.roman);g.fillStyle=CREAM;g.textAlign='center';g.textBaseline='middle';g.font='700 '+(lb.length>5?11:lb.length>4?12.5:15)+'px '+MINC;
g.fillText(lb,CW/2,26.5);
elSym(g,c.el,CW/2-42,26,0.62);elSym(g,c.el,CW/2+42,26,0.62);
// 名前の 帯
var y=AY+AH+6;rr(g,14,y,CW-28,CH-y-14,8);fill(g,LG(g,0,y,0,CH-14,[0,'#3a2066',1,'#160c30']));rr(g,14,y,CW-28,CH-y-14,8);strk(g,GOLD,1.2);
g.fillStyle='#ffe6a0';var nm=c.ja,fs=nm.length>10?15:nm.length>8?17:nm.length>6?20:24;g.font='700 '+fs+'px '+MINC;g.fillText(nm,CW/2,y+25);
g.fillStyle='rgba(246,231,193,.8)';g.font='600 '+(c.en.length>16?9:10.5)+'px '+MINC;g.fillText(c.en,CW/2,y+49);
// art の ふち
g.strokeStyle=GOLD;g.lineWidth=1.6;g.strokeRect(AX,AY,AW,AH);}
function paintFace(g,c){var R=rng(1000+c.id*7);frame(g,c);g.save();g.beginPath();g.rect(AX,AY,AW,AH);g.clip();
if(c.arcana==='major')MART[c.num](g,R);else minorArt(g,c,R);
g.fillStyle=LG(g,0,AY,0,AY+AH,[0,'rgba(255,255,255,.06)',0.4,'rgba(255,255,255,0)',1,'rgba(0,0,20,.22)']);g.fillRect(AX,AY,AW,AH);g.restore();labels(g,c);}
// 裏面: 上下が 同じ(さかさでも わからない)模様
function paintBack(g){
g.fillStyle=LG(g,0,0,0,CH,[0,'#1a0e3a',0.5,'#2a1660',1,'#1a0e3a']);rr(g,0,0,CW,CH,14);g.fill();rr(g,4,4,CW-8,CH-8,11);strk(g,GOLD,2.4);rr(g,10,10,CW-20,CH-20,8);strk(g,'rgba(232,197,106,.6)',1.2);
var R=rng(77),k,cx=CW/2,cy=CH/2;g.save();rr(g,10,10,CW-20,CH-20,8);g.clip();
for(k=0;k<70;k++){var x=12+R()*(CW-24),y=12+R()*(CH/2-12);g.fillStyle='rgba(255,240,200,'+(0.2+R()*0.5)+')';var sz=R()*1.6+0.4;g.fillRect(x,y,sz,sz);g.fillRect(CW-x,CH-y,sz,sz);}
g.strokeStyle='rgba(232,197,106,.25)';g.lineWidth=1;for(k=0;k<12;k++){g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(k*PI/6)*200,cy+Math.sin(k*PI/6)*200);g.stroke();}g.restore();
glow(g,cx,cy,90,'rgba(255,220,150,.3)');circ(g,cx,cy,62);strk(g,GOLD,2);circ(g,cx,cy,54);strk(g,'rgba(232,197,106,.5)',1);
for(k=0;k<16;k++){var a=k/16*TAU;circ(g,cx+Math.cos(a)*58,cy+Math.sin(a)*58,1.8);fill(g,GOLD);}
star(g,cx,cy,8,46,16,-PI/2);fill(g,'rgba(232,197,106,.22)');star(g,cx,cy,8,46,16,-PI/2);strk(g,GOLD,1.4);
star(g,cx,cy,4,30,8,-PI/2);fill(g,LG(g,cx,cy-30,cx,cy+30,[0,'#fff0b8',0.5,'#e8c56a',1,'#fff0b8']));circ(g,cx,cy,10);fill(g,'#1a0e3a');circ(g,cx,cy,7);fill(g,'#f4f0ff');
for(k=0;k<2;k++){var yy=k?CH-50:50;star(g,cx,yy,8,14,5,-PI/2);fill(g,GOLD);g.save();g.translate(cx,yy);g.rotate(PI/8);star(g,0,0,8,8,3,-PI/2);fill(g,'#fff6d0');g.restore();
for(var s=-1;s<=1;s+=2){circ(g,cx+s*30,yy,3);fill(g,'rgba(232,197,106,.8)');circ(g,cx+s*52,yy,2);fill(g,'rgba(232,197,106,.6)');}}
for(k=0;k<4;k++){var qx=k%2?CW-26:26,qy=k<2?26:CH-26;circ(g,qx,qy,8);strk(g,GOLD,1.2);star(g,qx,qy,4,6,1.8,0);fill(g,GOLD);}}
// ---------- 絵の 取っておき(同じ大きさは 描き直さない) ----------
var CACHE={},CN=0;
function mkc(w,h){var c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;}
function cardCanvas(c,w,h,dpr){var id=c==='back'?'b':card(c).id;dpr=dpr||Math.min(2,window.devicePixelRatio||1);var pw0=Math.max(8,w*dpr),st=pw0<64?8:pw0<160?16:pw0<320?32:48,pw=Math.ceil(pw0/st)*st,ph=Math.max(12,Math.round(pw*h/Math.max(1,w))),k=id+'_'+pw+'x'+ph;// 大きさは 少し まるめて 取っておく(動く間 毎コマ 描き直さない)
if(CACHE[k])return CACHE[k];if(CN>160){CACHE={};CN=0;}
var cv=mkc(pw,ph),g=cv.getContext('2d');g.scale(pw/CW,ph/CH);if(id==='b')paintBack(g);else paintFace(g,card(c));CACHE[k]=cv;CN++;return cv;}
function backCanvas(w,h,dpr){return cardCanvas('back',w,h,dpr);}
// g に カードを 描く。opts: {x,y,rev(さかさ),back(裏),dpr}。(x,y)= 左上
function drawCard(g,c,w,h,opts){opts=opts||{};var x=opts.x||0,y=opts.y||0,img=opts.back?backCanvas(w,h,opts.dpr):cardCanvas(c,w,h,opts.dpr);
if(opts.rev&&!opts.back){g.save();g.translate(x+w/2,y+h/2);g.rotate(PI);g.drawImage(img,-w/2,-h/2,w,h);g.restore();}else g.drawImage(img,x,y,w,h);}
function clearCache(){CACHE={};CN=0;}
// ================= 自分で たしかめる =================
function selfTest(n){n=n||40000;var rep={ok:true,msgs:[]},ids={},keys={},k,c,f;
function bad(m){rep.ok=false;rep.msgs.push('× '+m);}
if(CARDS.length!==78)bad('枚数 '+CARDS.length);
var maj=0,sc={wand:0,cup:0,sword:0,pent:0};
for(k=0;k<CARDS.length;k++){c=CARDS[k];if(ids[c.id])bad('番号の かさなり '+c.id);ids[c.id]=1;if(keys[c.ja])bad('名前の かさなり '+c.ja);keys[c.ja]=1;if(c.arcana==='major')maj++;else sc[c.suit]++;
var need=[c.ja,c.en,c.el,c.up.s,c.up.l,c.rv.s,c.rv.l,c.advice];for(f=0;f<need.length;f++)if(!need[f]||!String(need[f]).length)bad('意味が ない '+c.ja);if(!EL[c.el])bad('元素 '+c.ja);if(c.kw.length<2)bad('キーワード '+c.ja);}
if(maj!==22)bad('大アルカナ '+maj);for(k in sc)if(sc[k]!==14)bad(k+' '+sc[k]);
// まぜ方の かたより: 1枚目に 出る回数(78種)と、0番の カードの 位置(78か所)
var R=rng(12345),first=[],pos=[],rv=0,d;for(k=0;k<78;k++){first.push(0);pos.push(0);}
for(k=0;k<n;k++){d=shuffle(R);first[d[0]]++;pos[d.indexOf(0)]++;if(R()<0.5)rv++;}
function chi(a){var e=n/78,s=0;for(var i=0;i<a.length;i++)s+=(a[i]-e)*(a[i]-e)/e;return s;}
var c1=chi(first),c2=chi(pos);rep.chiFirst=Math.round(c1*10)/10;rep.chiPos=Math.round(c2*10)/10;rep.revRate=Math.round(rv/n*1000)/1000;
// 自由度 77 の カイ二乗: 99.9% の 線は およそ 122
if(c1>122)bad('1枚目の かたより '+c1);if(c2>122)bad('位置の かたより '+c2);
var sp;for(sp in SPREADS){var r=read(sp,rng(7),{rev:0.5,topic:'kokoro'});if(r.items.length!==SPREADS[sp].n||!r.summary.lines.length)bad('並べ方 '+sp);}
rep.cards=CARDS.length;rep.major=maj;rep.suits=sc;rep.n=n;if(rep.ok)rep.msgs.push('○ 78枚 そろい、かさなりなし、全部に 意味あり、まぜ方の かたよりなし');return rep;}
window.OBRA_TAROT={version:'2026-12-06',CARDS:CARDS,SUITS:SUITS,EL:EL,NUM_MEAN:NUM_MEAN,SPREADS:SPREADS,SPREAD_ORDER:SPREAD_ORDER,TOPICS:TOPICS,ROMAN:ROMAN,
rng:rng,deck:deck,shuffle:shuffle,cut:cut,cut3:cut3,draw:draw,read:read,summarize:summarize,meaning:meaning,topicText:topicText,card:card,
drawCard:drawCard,cardCanvas:cardCanvas,backCanvas:backCanvas,clearCache:clearCache,elSym:elSym,suitIcon:suitIcon,selfTest:selfTest,W:CW,H:CH};
})();
