# 物件動画の作り方（2026-12-07 確定・土屋さん指定「次回から絶対に変えないで同じようにして」）

この型を変えない。作れない場面・使えない道具が出たら、置き換える前に土屋さんに伝える（勝手に差し替えない）。
見本：寒川町一之宮（bk/20261208/0800_samukawa_v5.mp4）・平塚市上平塚2号棟（bk/20261208/1900_kamihiratsuka2_v4.mp4）。品質の基準は藤沢市亀井野（bk/20261201/2000_kameino3ki_2_v4.mp4）。

## 道具（kit/ にあるもの）
- compose_bukken_template.py … 動画本体（6場面）。物件ごとにコピーして文言と数字だけ差し替える
- mkclips_bukken.py … 昼→夜の映像（yoru.mp4）と夜に寄る映像（kaeru.mp4）。1080x1920 で書き出す
- aer_gen_aer.py / aer_tiles.py … 上空から現地へ寄る映像（国土地理院の空中写真。cyberjapandata.gsi.go.jp は許可済み）
- thumb4.py（＋thumb4_sign.py）… サムネイル。住所は白地に紺文字、月々は価格の横の黄色の札、上下ののばしはなめらかな空・地面
- wipe（bukken6/wipe）… 右上のワイプ（本人のポーズ画像）

## 場面（変えない）
0. 冒頭：昼→夜の外観＋「今回は、こちらの物件をご紹介します」→地名の看板文字＋「新築／中古 販売中」の札（12/2以降の形。紺・赤のまま）
1. 価格：実際の外観写真のカード＋価格＋月々（金利1％・35年・頭金なし、注記に月額）
2. 間取り：図面の間取り（横並び）＋交通・土地・LDK・建物・駐車・その他のチップ。ゆっくり寄る
3. 上空：地球側から現地へ寄り、現地ピン＋駅・学校・病院などのピン（徒歩分数は図面の記載）。駅（交通）の文からこの場面
4. 夜：AIの夕景に寄る映像＋特長の看板文字2行
5. 締め：TERASSロゴ・「図面」とコメント・押し売りしません・会社情報
- ナレーション：JVNV M1 Happy 3.0・0.92。台詞は 今回は／地名・種別・駐車／価格・月々／今の家賃と比べて／間取り・土地／LDK／交通／施設／特長／ほかにも…／見逃さないように…／図面がほしい方は…／無理な営業はしません
- 字幕：ナレーション全文の字幕は出さない（物件が見にくくなるため。2026-12-07 土屋さん指定）。各文のポイントだけ（例：月々8万円台／寒川駅 徒歩11分／角地で開放感）を、右上ワイプの左横に白い吹き出しで出す。冒頭の一言と締めの2文は吹き出しなし
- 配色：亀井野の明るい緑 TEAL=(0,144,135)、赤 (214,48,49)。字幕の箱は黒の半透明（冒頭だけ紺）
- 止まった映像を作らない（PAD は短く、GAP 0.08）
- TikTok の安全な範囲：上 y≥262・下 y≤1600・左右 100〜980・右のボタン列 x≤880

## 外観と夕景の画像（重要）
- 送られた外観写真は、空を晴れた青空に差し替え、他社の旗・看板はぼかす
- 写真の上下だけを広げた縦長（9:16）の高画質版と、同じ構図の夕景（窓の灯り・玄関灯）を **Google Flow** で作る（土屋さんの指定。Flow の無料枠は物件動画に使う）。建物の形・色・窓は変えない
- Flow を開くには土屋さんのパソコンのブラウザ（Claude in Chrome か内蔵ブラウザ）が必要。届かないとき・Flow で作れないときは、Creative Claw などに勝手に切り替えず、先に土屋さんに伝えて指示を待つ
- ぼかしの帯で上下を埋める作り方・プログラムで窓に四角い光を置く夜景は使わない

## 歩く映像・上空へ上がる映像（2026-12-07 追加・土屋さん指定。毎回入れる）
- Flow（flow.google.com、内蔵ブラウザ）で、縦長の昼の外観（day.jpg 1080x1920）を開始フレームにして動画を2本作る。設定：動画・フレーム・9:16・Veo 3.1 Lite・x1（1本10クレジット。無料枠は1日50）
  - walk.mp4：「Smooth handheld walking shot at eye level: the camera slowly walks along the street around this house … The house, its windows and colors, the neighboring houses and the road stay exactly the same. No people, no text, no new objects.」
  - rise.mp4：「Smooth aerial drone shot: starting at street level in front of this house, the camera slowly rises straight up high into the sky while tilting down …」
- 画像の入れ方：GitHub（tmp_p2v/）に置き、ページ内で fetch→File にして、input[type=file] の click を横取りして渡す（「メディアをアップロード」を押す）
- 動画の取り出し方：編集画面で再生し video の src（flow-content.google の署名つきURL）を Creative Claw の upload_asset（無料）に渡し、cdn.creativeclaw.co から curl で落とす
- 使い方：場面1（価格）は walk.mp4 を全面に（価格の札は空の位置）。場面3は rise.mp4 の前半（建物が実物のまま見える約3.5秒まで）を1.9秒で流し、地理院の空中写真へつなぐ（上昇の後半は周辺が作り物になるので使わない）
- 注記：場面1「外観の映像は、写真をもとにAIで動きをつけたイメージ」、場面3「冒頭の上昇する映像はAIで作成したイメージ」、投稿文にも同じ趣旨

## 現地の位置
- 住所検索が使えないときは、販売図面の案内図を地理院の地図に重ね（目印3点以上）、区画の形（道路の幅・向き）と照らして決める
- 注記と投稿文に「現地の位置は販売図面の案内図から割り出したもの」と書く

## 投稿
- 8:00＝物件、12:00＝教育、19:00＝物件。教育動画は前後に物件がある日だけ（ledger/edu_slots.json に日付と ["1200"] を書く）
- Metricool ブランド 8223411。Instagram REEL（isAiGenerated）、TikTok（isAigc・PUBLIC_TO_EVERYONE）。表紙は先頭0.1秒に焼き込み
- 投稿文の注記：月々の試算条件、徒歩分数は図面の記載、地理院の出典、夜の様子と照明・人物はAI、空は差し替え・写真の上下はAIで補い・旗/看板はぼかし、音声の表記
- ledger/bukken_posted.json に points・edu_hints・thumb_pose（直前2本と違うポーズ）・video・metricool を残す
