/* 居酒屋ノブのミニゲームの一覧(dougu/izakaya_utsusu.py が 居酒屋の config.js から 写した。ここは 直さない) */
window.SHOP = window.SHOP || {};
SHOP.GAMES = [
    { id: 'jokki', name: 'ジョッキ キャッチ', icon: '🍺', sec: 30, file: 'games/jokki.js', note: '落ちてくる料理を お盆で受け止める。焦げは よける' },
    { id: 'tataki', name: '大将をたたくな!', icon: '🔨', sec: 30, file: 'games/tataki.js', note: '大将そっくりの にせものを たたく。本物の大将は たたかない' },
    { id: 'bowling', name: 'ハンドレッド ボウリング', icon: '🎳', sec: 60, file: 'games/bowling.js', note: 'でたらめに ならんだ 100本のピンを、1投で 何本 倒せるか' },
    { id: 'golf', name: 'ナイスショット ゴルフ', icon: '⛳', sec: 150, unit: 'ヤード', noTimer: true, file: 'games/golf.js', note: '動く目もりの まん中で 打つ!を10回。飛んだヤードが点数(最高390)' },
    { id: 'shirahadori', name: '真剣白刃取り', icon: '🗡️', sec: 120, unit: '本', noTimer: true, file: 'games/shirahadori.js', note: '刀が手にとどく瞬間にタップ。20本で 何本 受け止められるか' },   // 11-23 単独のゲームから移した(roguepink/shirahadori)
    { id: 'darts', name: 'ダーツ 10投勝負', icon: '🎯', sec: 120, noTimer: true, file: 'games/darts.js', note: '左右に動く的に、押した瞬間ダーツが飛ぶ。10投の合計点(最後は2倍)' },   // 11-23 単独のゲームから移した(roguepink/darts)
    { id: 'pk', name: 'PK チャレンジ', icon: '⚽', sec: 150, unit: 'ゴール', noTimer: true, file: 'games/pk.js', note: '矢印で ねらい・縦のゲージで 強さ。キーパーの すきまに 10本(MAX なら 必ず入る)' },   // 11-24 ノブさん
];
