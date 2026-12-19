# すれちがいタウン ひろば「ランタンの ものがたり」の 元データ（日本語・English・中文・한국어）と、声のセリフ。
# ここから  chat-passby-story.js  と  声の mp3  を つくる:  python3 tools/plaza/build_story.py
# 登場するのは ぜんぶ オリジナル（ランタンこびとの ルミ・パンやの ポポばあさん・ふんすいの ちびすい・ほしよみの ミオ）。
MILES = [10, 25, 50, 100, 200, 300, 500, 1000, 2000, 3000, 5000, 10000]
CH = [
 {"t": ["ルミの目覚め", "Lumi Wakes Up", "鲁米醒来了", "루미가 깨어나요"],
  "b": ["静かな広場で、ランタンこびとのルミがぱちっと目を開けました。「10人めの足音だ！誰かが通ってくれたんだね」",
        "In the quiet square, Lumi, a tiny lantern sprite, blinked awake. \"That's the tenth set of footsteps! Someone really is passing through.\"",
        "安静的广场上，小灯笼精灵鲁米啪地睁开了眼睛。“这是第10个脚步声！真的有人路过了呢。”",
        "조용한 광장에서 작은 랜턴 요정 루미가 번쩍 눈을 떴어요. \"열 번째 발소리야! 누가 지나가 주었구나.\""]},
 {"t": ["初めての光", "The First Light", "第一盏灯", "첫 번째 빛"],
  "b": ["25人めの人があいさつをしてくれたので、ルミのおなかにぽっと明かりが灯りました。広場の隅がほんのり暖かくなります。",
        "The 25th visitor said hello, and a small light glowed in Lumi's belly. A corner of the square grew gently warm.",
        "第25位路人打了招呼，鲁米的肚子里亮起了一盏小灯。广场的一角变得暖洋洋的。",
        "스물다섯 번째 손님이 인사하자 루미의 배 속에 작은 불빛이 켜졌어요. 광장 한쪽이 따뜻해졌어요."]},
 {"t": ["パンのいいにおい", "The Smell of Fresh Bread", "面包的香味", "빵 굽는 냄새"],
  "b": ["50人を超えたころ、パンやのポポばあさんがワゴンを押してやって来ました。「みんなで食べるとおいしいよ」と、笑います。",
        "Around the 50th visitor, Grandma Popo the baker rolled in her cart. \"Bread tastes best when we share it,\" she laughed.",
        "路人超过50位的时候，面包师波波奶奶推着小车来了。“大家一起吃，面包才最香呀。”她笑着说。",
        "쉰 명이 지나갈 무렵, 빵집 포포 할머니가 수레를 끌고 왔어요. \"같이 먹으면 더 맛있단다.\" 하고 웃었어요."]},
 {"t": ["百人の広場", "A Hundred Faces", "一百张笑脸", "백 명의 광장"],
  "b": ["100人がすれ違ったお祝いに、噴水のちびすいが初めて歌いました。水のしぶきが星のようにきらきら。",
        "To celebrate a hundred passers-by, Chibisui the fountain sang for the first time. The spray sparkled like little stars.",
        "为庆祝一百位路人，喷泉小水第一次唱起了歌。水花像星星一样闪闪发亮。",
        "백 명이 지나간 기념으로 분수 치비스이가 처음 노래했어요. 물방울이 별처럼 반짝였어요."]},
 {"t": ["不思議な地図", "The Curious Map", "神奇的地图", "신기한 지도"],
  "b": ["広場のベンチの下から、古い地図がひらひら。ほかの町の印がぽつぽつ光っています。「いつか行ってみよう」",
        "An old map fluttered out from under a bench. Marks for faraway towns glimmered on it. \"Someday we'll go there.\"",
        "长椅下面飘出一张旧地图，上面有远方小镇的标记在闪光。“总有一天去看看吧。”",
        "벤치 아래에서 낡은 지도가 팔랑 나왔어요. 먼 마을의 표시가 반짝였어요. \"언젠가 가 보자.\""]},
 {"t": ["ゲートの向こう", "Beyond the Gate", "大门的另一边", "문 너머로"],
  "b": ["300人めの旅人がゲートをくぐると、広場に不思議なハミングが響きました。遠くの町の歌が届いたのです。",
        "When the 300th traveler stepped through the gate, a strange humming filled the square. A song from a far-off town had arrived.",
        "第300位旅人走进大门时，广场上响起了奇妙的哼唱。那是远方小镇传来的歌声。",
        "삼백 번째 여행자가 문을 지나자 광장에 신기한 콧노래가 울렸어요. 먼 마을의 노래가 도착한 거예요."]},
 {"t": ["星の降る夜", "A Night of Falling Stars", "流星之夜", "별이 내리는 밤"],
  "b": ["星読みのミオが広場にやって来て、「500人の願いが星になるよ」とつぶやきました。空から光が降ってきます。",
        "Mio the stargazer came to the square and whispered, \"Five hundred wishes become stars.\" Light began to fall from the sky.",
        "观星少女米奥来到广场，轻声说：“五百个心愿会变成星星。”天空洒下了光。",
        "별지기 미오가 광장에 와서 속삭였어요. \"오백 명의 소원이 별이 된단다.\" 하늘에서 빛이 내렸어요."]},
 {"t": ["千のランタン", "A Thousand Lanterns", "一千盏灯笼", "천 개의 랜턴"],
  "b": ["1000人がすれ違った広場には、ずらりとランタンが並びました。ルミは胸を張って、「全部みんなのおかげ！」",
        "With a thousand passers-by, lanterns lined the whole square. Lumi puffed out its chest. \"It's all thanks to you!\"",
        "一千位路人经过后，广场上排满了灯笼。鲁米高兴地说：“全是大家的功劳！”",
        "천 명이 지나간 광장에 랜턴이 쭉 늘어섰어요. 루미는 가슴을 펴고 말했어요. \"모두 여러분 덕분이야!\""]},
 {"t": ["森のささやき", "Whispers from the Forest", "森林的低语", "숲의 속삭임"],
  "b": ["2000人を超えると、広場の周りの木々がさわさわと歌い、森の守り人がそっと顔を出しました。",
        "Past two thousand visitors, the trees around the square began to hum, and the forest guardian peeked out shyly.",
        "超过两千位路人后，广场四周的树木沙沙作响，像在唱歌，森林守护者悄悄探出了头。",
        "이천 명을 넘기자 광장 둘레의 나무들이 사각사각 노래하고 숲지기가 살짝 얼굴을 내밀었어요."]},
 {"t": ["海からの手紙", "A Letter from the Sea", "来自海边的信", "바다에서 온 편지"],
  "b": ["3000人めの日、海の町から瓶の手紙が届きました。「そちらのランタンが遠くからも見えるよ！」",
        "On the day of the 3000th visitor, a bottle with a letter arrived from the seaside town. \"We can see your lanterns from far away!\"",
        "第3000位路人到来那天，海边小镇漂来了一封瓶中信：“从很远的地方就能看到你们的灯笼！”",
        "삼천 번째 손님이 온 날, 바닷가 마을에서 병 편지가 도착했어요. \"멀리서도 랜턴이 보여요!\""]},
 {"t": ["お祭りの準備", "Getting Ready for the Festival", "筹备庆典", "축제 준비"],
  "b": ["5000人を超えて、広場は大忙し。ポポばあさんはパンを焼き、ミオは星を磨き、ちびすいは熱心に練習。",
        "Past five thousand, the square got busy. Popo baked bread, Mio polished the stars, and Chibisui practiced hard.",
        "超过五千位路人，广场忙了起来。波波奶奶烤面包，米奥擦亮星星，小水认真练习唱歌。",
        "오천 명을 넘기자 광장이 바빠졌어요. 포포 할머니는 빵을 굽고 미오는 별을 닦고 치비스이는 열심히 연습했어요."]},
 {"t": ["広場の大まつり", "The Grand Square Festival", "广场大庆典", "광장의 대축제"],
  "b": ["とうとう10000人！広場じゅうのランタンが一斉に灯り、みんなで踊りました。ルミはにっこり、「また明日、ここで会おうね」",
        "At last, ten thousand! Every lantern lit at once and everyone danced. Lumi smiled. \"See you here again tomorrow.\"",
        "终于一万人了！广场上所有灯笼同时点亮，大家一起跳起舞。鲁米笑着说：“明天也在这里见吧。”",
        "드디어 만 명! 광장의 모든 랜턴이 한꺼번에 켜지고 모두 함께 춤을 췄어요. 루미가 웃으며 말했어요. \"내일 또 여기서 만나자.\""]},
]
# 声（ja / en / zh）。 ko は 声なし（Kokoro が 韓国語に 対応していないため）。  ch01〜ch12 は 章の 題 ＋ 1文めを 読む。
VOICE = {
 "welcome": ["ひろばへ ようこそ！ きょうも たくさんの 人が とおるよ。", "Welcome to the square! Lots of people will pass by today.", "欢迎来到广场！今天也会有很多人路过哦。"],
 "arrive1": ["あっ、だれか きたよ！", "Oh, someone's here!", "咦，有人来了！"],
 "arrive2": ["あたらしい 人だ！ こんにちは！", "A new face! Hello!", "新朋友来了！你好！"],
 "arrive3": ["いらっしゃい！ ゆっくりして いってね。", "Welcome! Take your time.", "欢迎光临！慢慢逛哦。"],
 "greet": ["こんにちは！ あいさつ ありがとう！", "Hello! Thanks for saying hi!", "你好！谢谢你打招呼！"],
 "mile": ["すごい！ ランタンが また ひとつ ともったよ！", "Wow! Another lantern is lit!", "太棒了！又点亮了一盏灯笼！"],
 "go": ["さあ、いっしょに あそびに いこう！", "Come on, let's go play together!", "来吧，我们一起去玩！"],
 "photo": ["はい、チーズ！", "Say cheese!", "茄子！"],
 "night": ["もう よるだね。 ランタンが きれい。", "It's night already. The lanterns look lovely.", "已经是晚上了呢，灯笼好漂亮。"],
}

# ChatGPT などの 画像づくりに そのまま はれる プロンプト（英語・オリジナル。 既存の 作品・キャラ・作風の 名前は 入れない）。
STYLE = ("Soft hand-painted storybook illustration, warm lantern glow, gentle pastel colors, cozy small-town square at dusk, "
         "rounded friendly shapes, original characters, no text, no letters, no logos, 16:9 landscape.")
CAST = ("Characters (keep them consistent): Lumi = a tiny round lantern-shaped sprite with a softly glowing belly, a little leaf-green cap and stubby arms; "
        "Grandma Popo = a cheerful round elderly baker in a flour-dusted apron with a wooden bread cart; "
        "Chibisui = a small fountain spirit made of blue water drops with a star-shaped crest; "
        "Mio = a young stargazer girl in a deep navy cloak sprinkled with tiny stars, carrying a brass telescope; "
        "the Forest Guardian = a tall gentle moss-covered figure with branch-like antlers.")
IMG = [
 "Lumi the lantern sprite opens its eyes for the first time in a quiet empty cobblestone square, one tiny footprint trail leading in from a stone gate.",
 "Lumi smiles as a small warm light glows inside its belly; a visitor waves hello at the gate and a corner of the square turns golden.",
 "Grandma Popo pushes her bread cart into the square, steam and warm light rising from fresh loaves, Lumi sniffing happily.",
 "Chibisui the fountain spirit sings for the first time, water spray sparkling like little stars while a crowd of friendly townsfolk looks on.",
 "An old parchment map flutters out from under a wooden bench, tiny glowing marks of faraway towns shimmering on it, Lumi and Chibisui peering at it.",
 "A traveler steps through the stone gate as musical notes made of light drift into the square from far away, everyone listening.",
 "Mio the stargazer points her brass telescope upward as glowing wish-stars fall gently over the square, Lumi holding out both hands.",
 "A thousand paper lanterns hang in rows across the entire square, Lumi proudly puffing out its chest in the middle, golden evening light.",
 "Trees around the square lean in and hum; the shy Forest Guardian peeks out between the trunks, leaves swirling softly.",
 "A glass bottle with a rolled letter washes up beside the fountain, a distant seaside town with lantern lights visible on the horizon.",
 "The whole square is busy with festival preparations: Popo baking bread, Mio polishing little stars, Chibisui rehearsing, banners and bunting everywhere.",
 "Grand festival night, every lantern lit at once, everyone dancing in a circle around the fountain, Lumi smiling in the center, confetti of light.",
]


# 声（Kokoro）に わたす 日本語は、漢字の 誤読を さけるため、 ひらがな中心の 元の 文を つかう（画面の 文字は 漢字まじり）。 make_voice.py が c['v'] を 先に つかう
VOICE_JA_KANA = ['しずかな ひろばで、ランタンこびとの ルミが ぱちっと めを あけました。「10人めの 足音だ！ だれかが とおってくれたんだね」', '25人めの 人が あいさつを してくれたので、ルミの おなかに ぽっと あかりが ともりました。ひろばの すみが ほんのり あたたかく なります。', '50人を こえた ころ、パンやの ポポばあさんが ワゴンを おして やって来ました。「みんなで たべると おいしいよ」と、わらいます。', '100人が すれちがった おいわいに、ふんすいの ちびすいが はじめて うたいました。みずの しぶきが ほしの ように きらきら。', 'ひろばの ベンチの したから、ふるい ちずが ひらひら。ほかの 町の しるしが ぽつぽつ ひかっています。「いつか いってみよう」', '300人めの たびびとが ゲートを くぐると、ひろばに ふしぎな ハミングが ひびきました。とおくの 町の うたが とどいたのです。', 'ほしよみの ミオが ひろばに やって来て、「500人の ねがいが ほしに なるよ」と つぶやきました。そらから ひかりが ふってきます。', '1000人が すれちがった ひろばには、ずらりと ランタンが ならびました。ルミは むねを はって、「ぜんぶ みんなの おかげ！」', '2000人を こえると、ひろばの まわりの 木々が さわさわと うたい、もりの まもりびとが そっと 顔を 出しました。', '3000人めの ひ、うみの 町から びんの てがみが とどきました。「そちらの ランタンが とおくからも 見えるよ！」', '5000人を こえて、ひろばは おおいそがし。ポポばあさんは パンを やき、ミオは ほしを みがき、ちびすいは ねっしんに れんしゅう。', 'とうとう 10000人！ ひろばじゅうの ランタンが いっせいに ともり、みんなで おどりました。ルミは にっこり、「また あした、ここで あおうね」']
for _c, _v in zip(CH, VOICE_JA_KANA): _c['v'] = _v
