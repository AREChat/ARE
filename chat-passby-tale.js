"use strict";
// ===== すれ違いタウン：ミニゲームの 物語「あかりの町」（2026-12-23）=====
// ・町の まんなかの 大ランタンが 消えた → 14人の お店の人と 仲良くなって、ゲームで お店の あかりを ともしていく お話。
// ・人物・せりふ・話は ぜんぶ このアプリの オリジナル。 虫は 出ません。 お話は 日本語のみ（ほかの言語では お話を 出さず、ゲームは そのまま 遊べます）。
// ・声は Kokoro で 前もって 作った 音声（vendor/lazy/tale/*.mp3、必要な ときだけ 読みこむ）。 作り直し： tools/tale/make_voice.py
(function(){
    const PBG = window.PBG = window.PBG || {games: []};
    // ---------- 台本 ----------
    // acts の 1つ ＝ [あいさつ1, あいさつ2, 返事A, Aへの言葉, 返事B, Bへの言葉, クリアした時]（章 ＝ ステージ 1〜5 / 6〜10 / 11〜15 / 16〜20）
    const GUIDE = {n: "ともり", v: "jf_alpha", sp: 1.05, c: "#ffd86b", h: "#ff8a5c"};
    const PRO = ["はじめまして。わたしは ともり。この町の 大ランタンを 守っている者です。", "ゆうべ、強い北風が吹いて、大ランタンの火が 消えてしまいました。", "火を戻すには、町の14軒の お店に、もう一度 明かりを灯す必要があるの。", "お店の人の困りごとを、ゲームで手伝ってあげてください。", "あなたなら、きっとできます。さあ、行きましょう！"];
    const EPI = ["……見て。大ランタンが、こんなに明るく燃えています。", "14軒のお店、ぜんぶの明かりが戻りました。町のみんなが、あなたの名前を呼んでいます。", "最初は ひとりだったのに、いつのまにか、仲間がこんなに増えましたね。", "本当にありがとう。この明かりは、あなたが灯した物語です。"];
    const HOSTS = {
        shooting: {n: "ミハリ", job: "星の見張り番", v: "jm_kumo", sp: 1.05, c: "#5a7dff", h: "#22336a", acts: [
            ["おう、新入りか。おれは ミハリ。この塔の上で、町の空を見張ってる。", "ランタンが消えてから、空に見慣れない影が増えた。撃ち落とすのを手伝ってくれ。", "まかせて！", "いい返事だ。船の操縦席は、もう温めてある。", "ちょっと怖いな……", "怖くていい。怖さを知ってるやつは、よく避けるからな。", "やるじゃないか。塔の明かりが、ひとつ戻ったぞ。"],
            ["影の動きが変わってきた。今度は弾を三つに分けて撃てる。", "うまく使えば、まとめて片づけられるぞ。", "試してみる！", "狙いは真ん中だ。焦るなよ。", "コツはある？", "敵が下に来る前に、下の方から順に片づけるんだ。", "二つ目の明かりがついた。町の人が、塔を見上げてる。"],
            ["正直に言うとな。昔、おれは一度だけ、見張りを居眠りしたことがある。", "それ以来、空から目を離すのが怖いんだ。", "今は二人で見張ろう", "……そうか。二人なら、交代で眠れるな。ありがとよ。", "誰にでもあるよ", "そう言ってもらえると、肩が軽くなる。", "見ろ、塔の窓が全部光ってる。あと少しだ。"],
            ["最後の大物が来る。これまでで一番速くて、一番しつこい。", "だが今のおまえなら、やれる。おれが保証する。", "いくよ！", "おう！背中は任せろ。", "緊張してきた", "深呼吸しろ。空は、いつだって逃げない。", "勝ったな。おれの見張り台は、もう二度と暗くしない。"]],
            fin: ["今夜の星は、やけにきれいだ。", "また来いよ。次は、のんびり星の名前でも教えてやる。"]},
        ikebana: {n: "ツボミ", job: "花屋さん", v: "jf_nezumi", sp: 1.0, c: "#ff7aa8", h: "#57c46a", acts: [
            ["いらっしゃい。花屋のツボミです。お店が暗くて、並べ方を忘れてしまって……。", "わたしが一度だけ見せるから、同じように生けてくれませんか。", "覚えるのは得意だよ", "わあ、頼もしい！じゃあ、よく見ててくださいね。", "自信はないけど", "大丈夫。花の名前を心の中で唱えると、覚えやすいんですよ。", "きれい……！お店の明かりが、ひとつ戻りました。"],
            ["今日は注文が多いんです。花の数も増やしますね。", "色のまとまりで覚えると、楽ですよ。", "がんばる", "無理しないで。間違えても、花は怒りません。", "もっと増やしてもいいよ", "ふふ、言いましたね。覚悟してください。", "お客さんが、笑顔で帰っていきました。あなたのおかげです。"],
            ["実は、この店は祖母から継いだんです。", "祖母の生け方を、わたしはまだ半分も覚えていなくて。", "一緒に思い出そう", "……はい。二人なら、思い出せる気がします。", "ツボミさんの形でいいよ", "わたしの形……。そんなこと、考えたこともなかったです。", "祖母の花瓶に、久しぶりに花が並びました。"],
            ["最後は、逆の順番で生けてください。祖母が得意だった遊びです。", "難しいけれど、あなたならできると信じています。", "やってみる！", "はい！終わったら、お茶にしましょう。", "逆は混乱しそう", "右から左へ、指でなぞると分かりやすいですよ。", "完璧です。祖母も、きっと喜んでいます。"]],
            fin: ["わたし、自分の生け方を作ってみようと思います。", "最初の一束は、あなたに贈らせてください。"]},
        kabunushi: {n: "ソロバン", job: "市場の番頭", v: "jm_kumo", sp: 0.95, c: "#8a6a40", h: "#333a55", acts: [
            ["ふむ、市場へようこそ。番頭のソロバンだ。", "明かりが消えて、取引が止まってしまった。町のお金を回してくれ。もちろん、ゲームのお金だがね。", "増やしてみせるよ", "威勢がいい。だが欲張りは禁物じゃ。", "株はよく分からない", "なに、ニュースを読んで、安く買って高く売る。それだけじゃ。", "市場の看板に、明かりがともったぞ。"],
            ["ニュースというものは、時々はずれる。", "はずれた時に、どうするかで腕が分かる。", "すぐ売って様子を見る", "うむ、守りを知る者は、長く続く。", "また取り返す", "その意気じゃ。ただし、熱くなりすぎるな。", "帳簿が黒字になった。数字が笑っておる。"],
            ["若い頃な、わしは一晩で店の金を失くしたことがある。", "調子に乗って、全部を一つの会社につぎ込んだのじゃ。", "大変だったね", "大変じゃった。だが、あれで人の話を聞くようになった。", "今は慎重なんだね", "慎重というより、臆病かの。それも悪くはない。", "市場の通りに、行列ができておる。"],
            ["最後の相場じゃ。目標は、これまでで一番高い。", "運も要る。何度でも挑めばよい。", "勝負だ！", "よし、鐘を鳴らそう。取引開始じゃ！", "落ち着いてやる", "その一言が言えれば、もう半分勝っておる。", "見事。町の金庫が、久しぶりに重くなった。"]],
            fin: ["おぬし、番頭の素質があるぞ。", "まあ、まずは帳簿の付け方から教えてやろう。"]},
        fishing: {n: "ナギ", job: "湖の釣り師", v: "jf_gongitsune", sp: 0.95, c: "#2fa6a0", h: "#d9a441", acts: [
            ["……こんにちは。ナギです。静かにしてくれると、助かる。", "湖の灯台が消えて、魚がどこにいるか分からないの。一緒に釣ってくれる？", "静かに手伝うよ", "……うん。いい人だね。", "大物を狙おう！", "声が大きい。……でも、嫌いじゃない。", "灯台が、少しだけ光った。魚も喜んでる。"],
            ["緑の所で引く。早くても遅くても、逃げられる。", "水の音を聞いて。", "やってみる", "焦らないで。魚は、待ってる人のところに来る。", "難しいね", "難しいから、釣れた時がうれしいの。", "バケツがにぎやかになった。"],
            ["わたし、人と話すのが苦手で。魚とばかり話してた。", "でも、あなたとは、なぜか話しやすい。", "いつでも話してね", "……ありがとう。また来て。", "魚は何て言うの？", "だいたい、『もう少し大きい餌がいい』って言う。", "灯台の光が、向こう岸まで届いた。"],
            ["大会の日。今日は波があって、緑の場所が動く。", "でも、あなたのリズムなら大丈夫。", "優勝を目指す", "うん。一緒に。", "楽しんでやる", "それが、一番強い。", "すごい。湖の新記録かもしれない。"]],
            fin: ["今度は、夜釣りに来て。", "灯台の下の、とっておきの場所を教える。"]},
        runner: {n: "カケル", job: "町の飛脚", v: "jf_alpha", sp: 1.15, c: "#ff8a3c", h: "#ffffff", acts: [
            ["やあやあ！ぼくはカケル！町でいちばん足の速い飛脚さ！", "道の明かりが消えて、荷物がたまって山になってるんだ。一緒に走ろう！", "競走だ！", "望むところ！でも道は、ぼくの方が詳しいよ！", "走るの苦手……", "大丈夫！跳ぶタイミングさえ分かれば、誰でも風になれる！", "道の街灯がついた！いい走りだ！"],
            ["今度は背の高い箱があるよ。空中でもう一回押すと、二段ジャンプ！", "忘れないでね！", "覚えた！", "よし！空は君のものだ！", "高い所は少し怖い", "下は見ないこと！前だけ見よう！", "速い、速い！町の端まで手紙が届いたよ！"],
            ["ねえ、ぼくさ、本当は一度も勝ったことがないんだ。", "速いだけじゃ、だめなのかなって。", "速いのはすごいことだよ", "そ、そうかな。へへ、もう一周いける気がしてきた！", "一緒に練習しよう", "仲間と走るのって、いいね。風があったかい。", "街道の明かりが、一直線につながった！"],
            ["最後は長距離だ！ハートを大事にね！", "ゴールで待ってる……じゃなくて、一緒に走るんだった！", "行くよ！", "せーの、どん！", "最後まで走る", "その言葉、ぼくの宝物にする！", "ゴール！！君は、町でいちばんの走者だ！"]],
            fin: ["ぼく、勝ち負けより楽しいことを見つけたよ。", "また一緒に走ってね！約束だよ！"]},
        cooking: {n: "オコゲ", job: "食堂の料理長", v: "jf_gongitsune", sp: 1.08, c: "#f4f4ff", h: "#e0605a", acts: [
            ["あら、いらっしゃい！食堂のオコゲよ。名前は、昔よく焦がしたから。", "暗くて注文票が読みにくいの。順番どおりに重ねて、手伝ってちょうだい！", "お任せください！", "いい声！厨房は元気が一番よ。", "料理は初めて", "平気平気。パンを置くところから始めましょう。", "かまどに火が入ったわ。いい匂い！"],
            ["お客さんが増えてきたわよ。具も増やすからね。", "一枚ずつ、ていねいに。速さは後からついてくるわ。", "ていねいにやる", "そうそう。お客さんは、ちゃんと見てるのよ。", "速さも負けない", "言ったわね！勝負よ！", "『おいしい』の声が、表まで聞こえるわ。"],
            ["この店ね、娘が遠くの町に行ってから、少し静かだったの。", "あの子の好きな料理を、また作りたいわ。", "きっと帰ってくるよ", "そうね。帰る場所を、明るくしておかなくちゃ。", "手紙を出したら？", "手紙……そうね。書いてみようかしら。", "食堂の窓が、金色に光ってるわ。"],
            ["今夜は大宴会。注文は長いわよ、覚悟して！", "終わったら、まかないをごちそうするわ。", "がんばります！", "頼んだわよ、相棒！", "まかないが楽しみ", "ふふ、特盛りにしてあげる！", "全部出し切った！最高の夜よ！"]],
            fin: ["娘から返事が来たの。春に帰ってくるって！", "その時は、あなたも食べに来てね。"]},
        treasure: {n: "コンパス", job: "地図屋", v: "jm_kumo", sp: 1.1, c: "#b5663e", h: "#2f8a45", acts: [
            ["おや、お客さん。わしは地図屋のコンパス。", "町の古いランプが、地面の下に埋もれてしまってな。数字を頼りに掘り出してくれ。", "冒険だね！", "そうとも！地図は冒険の扉じゃ。", "どこから掘るの？", "まずは真ん中あたり。数字が道を教えてくれる。", "ランプが一つ出てきた！まだ光るぞ。"],
            ["数字は、一番近い宝までの歩数じゃ。斜めは数えんぞ。", "二つの数字を見比べると、場所がしぼれる。", "なるほど", "理屈が分かれば、あとは度胸じゃ。", "勘で掘ってみる", "勘も大事じゃが、掘れる数には限りがあるぞ。", "またひとつ！地図に印を付けておこう。"],
            ["わしはな、若い頃、一枚だけ描き間違えた地図を売ってしまった。", "その客は、今も帰ってこんのじゃ。", "きっと元気だよ", "そうだとよいな。……今度の地図は、念入りに描こう。", "探しに行こう", "はは、いつか二人で行くか。長い旅になるぞ。", "古いランプが、通りに並んだ。"],
            ["最後の島は広い。宝も多い。", "一手一手、考えて掘るのじゃ。", "全部見つける！", "よう言うた。行こう！", "慎重に掘るよ", "急がば回れ、じゃな。", "全部そろった！これは町の宝じゃ。"]],
            fin: ["昨日、例の客から絵はがきが届いた。迷った先で、いい町を見つけたそうじゃ。", "地図の間違いも、時には悪くないのう。"]},
        rhythm: {n: "トントン", job: "太鼓の名人", v: "jf_nezumi", sp: 1.12, c: "#d6283c", h: "#ffd23a", acts: [
            ["ドン！ぼく、トントン！お祭りの太鼓係！", "明かりがないと、お祭りができないんだ。音で町を起こそう！", "叩くの大好き！", "やった！じゃあ、手をあたためて！", "リズム感ないかも", "大丈夫！光る線に重なったら、ポンってするだけ！", "ちょうちんが一つ、ついたよ！ドドン！"],
            ["テンポが上がるよ！指を四つのレーンに置いてね。", "体を揺らすと、合わせやすいよ！", "揺れながらやる", "いいねえ！ノってるね！", "目で追うので精一杯", "最初はみんなそう！だんだん耳で叩けるようになるよ。", "町の子どもたちが踊りだしたよ！"],
            ["ぼくの太鼓、前は『うるさい』って言われてたんだ。", "だから、ちょっとだけ小さく叩いてた。", "思いきり叩いて！", "……いいの？じゃあ、いくよ！ドーン！", "ぼくは好きだよ", "えへへ。一人でも好きって言ってくれたら、百人力だ！", "お祭りの通りが、まぶしいくらい明るい！"],
            ["大詰めの大演奏！音の数が、ものすごいよ！", "最後まで、笑って叩こう！", "いくぞー！", "せーの、ドドドン！", "深呼吸してから", "すー、はー。……よし、始め！", "大成功！！町中が、拍手してる！"]],
            fin: ["来年のお祭りも、一緒に叩いてくれる？", "その時は、新しい曲を作っておくね！"]},
        farm: {n: "タネばあ", job: "畑のおばあちゃん", v: "jf_tebukuro", sp: 0.92, c: "#57a0ff", h: "#d9a441", acts: [
            ["よう来たねえ。タネばあだよ。", "夜が長くなって、畑の手入れが追いつかんのさ。収穫を手伝っておくれ。", "手伝うよ！", "ありがたいねえ。いい子だ。", "畑は初めて", "種をまいて、待って、採る。人付き合いと同じさね。", "いいとうもろこしだ。納屋に明かりがついたよ。"],
            ["放っておくと枯れてしまうからね。", "よく見て、順番に採るんだよ。", "見逃さないよ", "その目は、百姓の目だ。", "忙しいね", "忙しいのは、実りがある証さね。", "荷車がいっぱいになった。町に届けようかね。"],
            ["この畑はね、じいさんと二人で開いたんだ。", "じいさんが植えた木だけが、今年は実らなくてねえ。", "来年はきっと実るよ", "そうさね。待つのは、得意だから。", "一緒に世話をしよう", "おやまあ。じいさんも喜ぶよ。", "見てごらん、あの木に小さな実がついた。"],
            ["大収穫の日だよ。雑草も元気だから、気をつけて。", "終わったら、焼きとうもろこしだ。", "やるぞ！", "腰を痛めないようにね。", "焼きとうもろこし！", "ははは、正直でよろしい。", "やれやれ、蔵が足りないくらいの大豊作だ！"]],
            fin: ["あんたが来てから、畑がよく笑うようになった。", "いつでも帰っておいで。ごはんはあるからね。"]},
        reversi: {n: "シロクロ", job: "碁盤の番人", v: "jm_kumo", sp: 0.9, c: "#333a55", h: "#f4f6ff", acts: [
            ["わたしはシロクロ。盤の番人です。", "町の集会所の明かりは、勝負の熱で灯ります。一局、お願いできますか。", "勝つよ", "その自信、受けて立ちましょう。", "お手柔らかに", "手は抜きませんが、急かしもしません。", "お見事。集会所に、明かりがひとつ。"],
            ["少しずつ、わたしも本気を出します。", "角を取ると、ひっくり返されません。覚えておくとよいでしょう。", "角を狙う", "狙っていると、顔に出ますよ。", "教えてくれるの？", "強い相手と打ちたいのです。だから教えます。", "集会所に、人が集まってきました。"],
            ["正直、負けるのは久しぶりです。", "悔しいという気持ちを、忘れていました。", "楽しかったよ", "……ええ。わたしも、楽しかった。", "もう一局やろう", "望むところです。何度でも。", "盤の上が、朝の光のようです。"],
            ["ここからは、何手も先を読みます。", "あなたも、三手先まで考えてみてください。", "読み合いだ", "よい目です。では、始めましょう。", "一手ずつ大事に", "それこそが、極意です。", "参りました。あなたの勝ちです。"]],
            fin: ["勝ち負けの先に、また打ちたいと思える相手がいる。", "それが、番人のいちばんの幸せです。"]},
        mole: {n: "ハム村長", job: "地下の村の村長", v: "jf_gongitsune", sp: 1.18, c: "#e8a85a", h: "#3d7bff", acts: [
            ["ようこそ！わしはハム村長！地下の村の代表じゃ！", "若いもんが暗がりで大はしゃぎしておる。タッチして、家に帰してやってくれ！爆弾は触るなよ！", "捕まえるぞ！", "やさしくな！ふわっと、ふわっと！", "爆弾があるの？", "祭りの花火の残りじゃ。触ると、ちと痛い目を見る。", "若いもんが三匹、ちゃんと寝床に戻ったわい。"],
            ["今日は出てくるのが速いぞ。", "金色の子は、村一番のいたずら者じゃ。捕まえれば三匹分！", "金色を狙う", "欲をかいて爆弾を叩くなよ！", "落ち着いて叩く", "それがいちばん。さすがじゃ。", "地下の村にも、ランプがともったぞ。"],
            ["実は、あの子らがはしゃぐのは、寂しいからなんじゃ。", "大ランタンの光が、穴の中まで届いておったからのう。", "早く灯そうね", "うむ！おぬしは、村の恩人じゃ。", "遊んであげるよ", "それは一番の薬じゃな！", "子どもらが、安心して眠っておる。"],
            ["いよいよ村の大運動会じゃ！", "全力で出てくるから、全力でタッチしてくれ！", "負けないよ！", "よう言うた！始め！", "手が疲れそう", "村長特製の、どんぐり湿布を用意しておくぞ！", "大運動会、大成功じゃ！"]],
            fin: ["村のみんなで、おぬしの像を作ることにした。", "どんぐりでな！楽しみにしておれ！"]},
        breakout: {n: "カナヅチ親方", job: "石工の親方", v: "jm_kumo", sp: 1.0, c: "#e08a3c", h: "#8b90a0", acts: [
            ["おう！石工のカナヅチだ！", "北風で積み石が崩れて、道をふさいじまった。玉をぶつけて、片っ端から砕いてくれ！", "全部壊すよ！", "気持ちいい返事だ！頼んだぜ！", "壊していいの？", "いいんだ。壊さなきゃ、直せねえもんもある。", "道が一本、通ったぞ！"],
            ["銀色の石は固い。二回当てねえと割れねえ。", "緑の玉が落ちたら拾え。板が長くなる。", "分かった", "よし、腰を入れていけ！", "固いのは苦手", "固い石ほど、割れた時は気持ちいいもんだ。", "荷車が通れるようになった。助かるぜ。"],
            ["弟子がな、この前やめちまった。", "おれが怒鳴ってばかりだったからだ。", "謝ったら伝わるよ", "……そうだな。頭を下げるのは、石を割るより難しいがな。", "親方は優しいよ", "ばっ、ばか言うな！……ありがとよ。", "弟子が戻ってきた。二人で石を積んでる。"],
            ["最後は一番でかい壁だ。並び方も、ひねくれてる。", "角から崩すと、玉が上で暴れてくれるぜ。", "上に回すぞ", "分かってるじゃねえか！", "一個ずつ壊す", "それも立派なやり方だ。", "どうだ、この広い道！おれたちの勝ちだ！"]],
            fin: ["今度は、壊すんじゃなく、積む方を教えてやる。", "一番上の石は、おまえが置いてくれ。"]},
        deliver: {n: "トドケ", job: "倉庫の配達員", v: "jf_alpha", sp: 1.0, c: "#57c46a", h: "#8a5a34", acts: [
            ["こんにちは、配達のトドケです。", "暗くて荷物の置き場所がめちゃくちゃに。星の印まで、押して運んでもらえますか。", "力仕事なら任せて", "助かります！ただし、引っぱれないので気をつけて。", "頭を使いそうだね", "そうなんです。壁ぎわに寄せると、戻せなくなりますよ。", "最初の便、出発できました！"],
            ["荷物が増えてきました。順番が大事です。", "詰まったら、一手戻してくださいね。", "先に考えてから動く", "名案です。地図を頭に描いて。", "とにかくやってみる", "失敗しても大丈夫。最初からやり直せます。", "待っていた人に、荷物が届きました。"],
            ["この箱の中に、宛名のない手紙が一通ありました。", "『いつもありがとう』とだけ、書いてあるんです。", "トドケさん宛てだよ", "わ、わたしに？……そうだといいな。", "町の明かりへの手紙かも", "素敵ですね。大ランタンに届けましょう。", "手紙を、大ランタンの下に置いてきました。"],
            ["最後の大口配送です。倉庫は迷路みたいになっています。", "何度でも付き合います。一緒に解きましょう。", "絶対に届ける", "はい！それが配達員の誇りです。", "じっくりいこう", "ええ。急ぐより、確かに。", "全部、届きました！本当に、ありがとうございます！"]],
            fin: ["手紙の主が分かりました。町の子どもたちでした。", "あなたの分も、預かっていますよ。"]},
        word: {n: "コトハ", job: "本屋の店主", v: "jf_tebukuro", sp: 1.0, c: "#8a5ac0", h: "#ffc93c", acts: [
            ["いらっしゃいませ。本屋のコトハと申します。", "北風で、看板の文字がばらばらに飛んでしまって。並べ直していただけますか。", "言葉は得意です", "心強いです。お題を手がかりにしてくださいね。", "難しい言葉は苦手", "大丈夫。短い言葉から始まりますから。", "看板がひとつ、読めるようになりました。"],
            ["言葉が少し長くなってきます。", "声に出して読むと、つながりが見えますよ。", "声に出してみる", "いい響きです。言葉も喜びます。", "ひらめきで勝負", "ひらめきも、たくさん読んだ人の贈り物です。", "子どもたちが、看板を読んで笑っています。"],
            ["実は、わたし、自分の物語を書いているんです。", "でも、最後の一行が、どうしても決まらなくて。", "読ませてほしいな", "……はい。書き上がったら、いちばん最初に。", "最後は明るいのがいい", "明るい結末。そうですね、今の町みたいに。", "本棚に、明かりがともりました。"],
            ["いよいよ長い言葉です。最初の一文字は、わたしが置いておきます。", "焦らず、一文字ずつ。", "やってみます", "応援しています。", "全部そろえるよ", "はい。最後のページまで、ご一緒します。", "見事です。これで町中の看板が戻りました。"]],
            fin: ["物語の最後の一行が、決まりました。", "『そして町は、あなたのおかげで、明るくなりました』"]}
    };
    const ORDER = ["shooting", "ikebana", "kabunushi", "fishing", "runner", "cooking", "treasure", "rhythm", "farm", "reversi", "mole", "breakout", "deliver", "word"];

    // ---------- 育成ゲームの 節目の お話（はじめて そこに 着いた ときに 1回だけ）----------
    const KASHIWA = {n: "カシワ", job: "軍師", v: "jm_kumo", sp: 1.0, c: "#3f8f6a", h: "#2a3a2a"};
    const TSUZURI = {n: "ツヅリ", job: "旅の記録係", v: "jf_tebukuro", sp: 1.02, c: "#7a6ad8", h: "#4a2f5a"};
    const KANENARI = {n: "カネナリ", job: "闘技場の司会", v: "jm_kumo", sp: 1.2, c: "#e0605a", h: "#ffd23a"};
    const MS = {
        sengoku: {title: "合戦の記録", who: KASHIWA, at: {
            10: ["お見事。十の陣を越えましたな。", "初めは足軽ばかりだった軍も、今では隊列がそろっております。", "この先は敵も策を使います。兵の組み合わせを、よくお考えくだされ。"],
            20: ["二十の陣、突破にございます。", "正直に申せば、ここで引き返すと思っておりました。", "あなたを見くびっていたこと、お詫びいたします。"],
            30: ["三十。兵たちが、あなたの旗を見て声を上げております。", "強さだけでは、ここまで来られません。負けた日にも、立て直したからです。", "残る十の陣、この軍師、知恵のすべてを出しましょう。"],
            40: ["四十の陣、すべて制しました！", "この戦の記録は、わたくしが末代まで語り継ぎます。", "大将。どうか今夜は、ゆっくりお休みくだされ。"]}},
        legend: {title: "旅の記録", who: TSUZURI, at: {
            10: ["十番目の土地まで、記録できました。", "あなたの仲間は、歩くたびに少しずつ息が合ってきています。", "次の十か所は、敵の守りが固いですよ。"],
            20: ["二十。地図の、知られていた部分はここまでです。", "この先は、わたしも見たことがありません。", "だから、ぜんぶ書き留めます。一緒に行かせてください。"],
            30: ["三十の土地を越えました。", "ときどき不安になります。この旅に、終わりはあるのかなって。", "でも、あなたの背中を見ると、もう一歩だけ、と思えるんです。"],
            40: ["四十番目。地図の白いところが、なくなりました。", "記録の最後の行は、こう書きます。『ここに、あなたと仲間たちが立った』", "本当におつかれさまでした。"]}},
        mbattle: {title: "闘技場の実況", who: KANENARI, at: {
            20: ["出ました、二十連勝の扉が開いたあ！", "新人だと思っていた皆さん、認識を改めてください！", "配合の工夫が光ってますよ！"],
            40: ["四十の闘技場、突破！客席は総立ちです！", "ここからは、ただ強いだけでは勝てません。", "属性の相性、そして守りの一手。忘れずに！"],
            60: ["六十！わたくし、声がかれてきました！", "あなたのチーム、登場するだけで歓声が上がるんです。", "さあ、まだ見ぬ強敵が待っています！"],
            80: ["八十の壁、粉砕！", "ここまで来た挑戦者は、片手で数えるほどです。", "最後の二十戦、まばたき禁止でお願いします！"],
            100: ["百の闘技場、完全制覇ああっ！", "歴史が動きました。この瞬間の司会ができて、幸せです！", "チャンピオンの名を、盛大に呼ばせてください！"]}},
        tower: {title: "ランタンの塔", who: GUIDE, at: {
            6: ["六階まで来ましたね。", "この塔の火は、町の大ランタンの、いちばん古い火なんです。", "消えないうちに、上を目指しましょう。"],
            12: ["半分です。窓の外に、町の明かりが小さく見えます。", "下で待っている人たちの分まで、のぼりましょう。", "ここで少し、息を整えてくださいね。"],
            18: ["十八階。風の音が変わりました。", "この上には、塔の主がいます。", "怖くなったら、わたしの明かりを見てください。"],
            24: ["……てっぺんです。", "あなたが運んだ火が、いちばん高いところで燃えています。", "この町の夜は、もう暗くありません。ありがとう。"]}}
    };
    function milestone(id, n, el){
        const m = MS[id]; if(!el || !m || !m.at[n] || !ja() || ts().off) return false;
        const seen = ts().seen, k = "ms_" + id + "_" + n; if(seen[k]) return false;
        seen[k] = 1; PBG.save();
        const who = m.who, texts = m.at[n], box = document.createElement("div"), E = PBG.esc;
        box.className = "pbg-msg";
        box.innerHTML = "<b>📖 " + E(m.title) + "　" + E(who.n) + "（" + E(who.job || "案内人") + "）</b>" + texts.map((t) => "<div>" + E(t) + "</div>").join("");
        let at = -1;
        const play = (i) => { if(i >= texts.length || !box.isConnected || !ts().vo) return; at = i; say(k + "_" + i); if(aud) aud.onended = () => { if(at === i) play(i + 1); }; };
        const row = document.createElement("div"); row.className = "row";
        const add = (label, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = "button-secondary"; b.textContent = label; b.addEventListener("click", fn); row.appendChild(b); };
        add("🔊 声で聞く", () => { ts().vo = 1; PBG.save(); play(0); });
        add("🎬 3Dで見る", () => talk({title: m.title, who, lit: .7, last: "町へ ▶", lines: texts.map((t, i) => line(who, t, k + "_" + i)), done: () => PBG.openMenu()}));
        box.appendChild(row); el.appendChild(box); play(0);
        return true;
    }

    // ---------- 声 ----------
    const VB = "vendor/lazy/tale/";
    let aud = null, player = null;
    // iPhone は「指で触ったときに 使い始めた 音の部品」しか 自動で 鳴らせないので、1つを 使い回す
    const unlock = () => { if(!player){ player = new Audio(); try{ player.load(); }catch(_e){} } };
    document.addEventListener("click", unlock, {once: true, capture: true});
    const sv = () => PBG.sv();
    const ts = () => { const s = sv(); return s.tale || (s.tale = {seen: {}, vo: 1, off: 0}); };
    const hush = () => { try{ if(aud){ aud.onended = null; aud.pause(); aud = null; } }catch(_e){} };
    const say = (id) => { hush(); if(!ts().vo) return; try{ unlock(); aud = player; aud.src = VB + id + ".mp3"; aud.play().catch(() => {}); }catch(_e){} };
    const ja = () => PBG.LI() === 0;

    // ---------- 会話の 画面（3D の 人物が しゃべる）----------
    // lines = [{who, text, voice}] / choice = {a:[label, line], b:[label, line]} / done = つづき
    function talk(o){
        const lines = o.lines.slice(); let i = 0, choice = o.choice, shown = 0, full = "", cur = null, raf = 0, last = 0, t = 0, v = null, alive = true;
        const E = PBG.esc;
        PBG.sheet(PBG.head("📖 " + E(o.title), E(o.sub || "")) + '<div class="pbg-play"><div id="pbgTaleHost"></div></div><div class="pbg-msg" id="pbgTaleBox" style="min-height:5.6em;cursor:pointer"><b id="pbgTaleName"></b><div id="pbgTaleText"></div></div><div class="pbg-row" id="pbgTaleBtns"></div>' +
            '<div class="row"><button type="button" class="button-secondary" id="pbgTaleVo"></button><button type="button" class="button-secondary" id="pbgTaleSkip">⏭ とばす</button></div>');
        const $ = (id) => document.getElementById(id), host = $("pbgTaleHost"), btns = $("pbgTaleBtns"), text = $("pbgTaleText"), name = $("pbgTaleName"), vo = $("pbgTaleVo");
        try{ v = PBG.d3.view(host, {w: 360, h: 230, sky: o.sky || ["#141a40", "#4a3a78"], eye: [0, 2.6, 7], at: [0, 1.25, 0], fov: 36}); }catch(_e){ v = null; }
        const end = () => { if(!alive) return; alive = false; cancelAnimationFrame(raf); hush(); PBG.setCleanup(null); o.done(); };
        const paintVo = () => { vo.textContent = ts().vo ? "🔊 声：あり" : "🔇 声：なし"; };
        vo.addEventListener("click", () => { ts().vo = ts().vo ? 0 : 1; PBG.save(); paintVo(); if(!ts().vo) hush(); else if(cur) say(cur.voice); }); paintVo();
        $("pbgTaleSkip").addEventListener("click", end);
        const button = (label, fn) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.addEventListener("click", fn); btns.appendChild(b); };
        const show = (line) => {
            cur = line; name.textContent = line.who.n + (line.who.job ? "（" + line.who.job + "）" : ""); full = line.text; shown = 0; text.textContent = ""; say(line.voice); btns.innerHTML = "";
            if(choice && i === lines.length - 1){ ["a", "b"].forEach((k) => button(choice[k][0], () => { const reply = choice[k][1]; choice = null; if(PBG.fx && PBG.fx.sfx) PBG.fx.sfx("sel"); if(v) v.burst(0, 2, 0, ["#ffd86b", "#ff8fa3", "#8fd6ff"], 18); lines.push(reply); i++; show(reply); })); }
            else button(i >= lines.length - 1 ? (o.last || "はじめる ▶") : "次へ ▶", next);
        };
        const next = () => { if(shown < full.length){ shown = full.length; text.textContent = full; return; } if(i >= lines.length - 1){ if(!choice) end(); return; } i++; show(lines[i]); };
        $("pbgTaleBox").addEventListener("click", next);
        const frame = (now) => {
            if(!alive) return; const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; t += dt;
            if(shown < full.length){ shown = Math.min(full.length, shown + dt * 26); text.textContent = full.slice(0, Math.floor(shown)); }
            if(v){
                const who = cur && cur.who || o.who, talking = shown < full.length || (aud && !aud.paused && !aud.ended), lit = o.lit === undefined ? 0 : Math.min(1, o.lit + (o.kindle ? t * .3 : 0));
                v.begin();
                v.box(0, -.3, 0, 9, .5, 4.4, "#8a6a48"); v.box(0, -.04, 0, 8.6, .04, 4, "#a9845c");
                PBG.d3.M.house(v, -2.4, 0, -1.8, 1.2, lit > .3 ? "#ffe4c0" : "#6a6488", lit > .3 ? "#e0605a" : "#4a4468"); PBG.d3.M.tree(v, 3.2, 0, -1.2, 1.1);
                if(who.n === "ハム村長") PBG.d3.M.hamster(v, -.1, talking ? Math.abs(Math.sin(t * 9)) * .14 : 0, .3, {s: 1.5});
                else PBG.d3.M.hero(v, -.1, talking ? Math.abs(Math.sin(t * 9)) * .1 : 0, .3, {s: 1.25, color: who.c, hat: who.h, floor: 0, ry: Math.sin(t * .8) * .18});
                if(who === GUIDE){ const fy = 2.35 + Math.sin(t * 2) * .12; v.ball(.95, fy, .3, .34, .42, .34, "#ffb03a", {e: 1}); v.ball(.95, fy + .28, .3, .16, .3, .16, "#ffe27a", {e: 1}); }
                v.cyl(2, .9, .2, .12, 1.8, .12, "#5a4632"); const glow = .15 + lit * .85;
                v.box(2, 2.02, .2, .5, .55, .5, lit > .05 ? "#ffd86b" : "#5a5a70", {e: glow * (lit > .05 ? 1 : 0)}); v.cone(2, 2.45, .2, .8, .3, .8, "#3a2a20", {ry: .78});
                if(lit > .05){ const r = 1 + Math.sin(t * 3) * .06; v.ball(2, 2.02, .2, 1.1 * r, 1.1 * r, 1.1 * r, "#ffd86b", {a: .18 * lit, e: 1}); if(Math.random() < dt * 8 * lit) v.burst(2, 2.3, .2, "#ffe27a", 1, .35); }
                PBG.d3.M.hero(v, -1.9, 0, .9, {s: .8, ry: 1.1, color: "#ff8a5c", floor: 0});
                v.end(dt);
            }
            raf = requestAnimationFrame(frame);
        };
        PBG.setCleanup(() => { alive = false; cancelAnimationFrame(raf); hush(); });
        show(lines[0]); raf = requestAnimationFrame(frame);
    }
    const line = (who, text, voice) => ({who, text, voice});
    const actOf = (st) => Math.floor((st - 1) / 5);
    const litOf = (id) => Math.min(1, (sv().clear[id] || 0) / 20);
    function intro(g, act, done){
        const h = HOSTS[g.id], a = h.acts[act], k = g.id + "_" + act;
        talk({title: PBG.T(g.n), sub: "第" + (act + 1) + "章", who: h, lit: litOf(g.id), lines: [line(h, a[0], k + "0"), line(h, a[1], k + "1")], choice: {a: [a[2], line(h, a[3], k + "3")], b: [a[4], line(h, a[5], k + "5")]}, done});
    }
    function prologue(done){ talk({title: "あかりの町の物語", sub: "はじまり", who: GUIDE, lit: 0, last: "はじめる ▶", lines: PRO.map((t, i) => line(GUIDE, t, "pro_" + i)), done}); }
    const allDone = () => ORDER.every((id) => (sv().clear[id] || 0) >= 20);
    function epilogue(done){ talk({title: "あかりの町の物語", sub: "おしまい", who: GUIDE, lit: 1, sky: ["#2a2a6a", "#ffb07a"], last: "町へ ▶", lines: EPI.map((t, i) => line(GUIDE, t, "epi_" + i)), done}); }

    // ステージの はじまる 前：まだ 聞いて いない 話が あれば 出す（true ＝ いま 話して いる）
    function before(g, st, go){
        if(!ja() || !HOSTS[g.id] || ts().off) return false;
        const s = ts().seen, act = actOf(st), k = g.id + "_" + act;
        if(!s.pro){ prologue(() => { s.pro = 1; PBG.save(); go(); }); return true; }
        if(!s[k]){ intro(g, act, () => { s[k] = 1; PBG.save(); go(); }); return true; }
        return false;
    }
    // ステージを クリアした 後：章の おわり（5・10・15・20）
    function after(g, st, win, show){
        if(!win || st % 5 !== 0 || !ja() || !HOSTS[g.id] || ts().off) return false;
        const s = ts().seen, act = actOf(st), k = g.id + "_end" + act; if(s[k]) return false;
        const h = HOSTS[g.id], lines = [line(h, h.acts[act][6], g.id + "_" + act + "6")]; if(act === 3) h.fin.forEach((t, i) => lines.push(line(h, t, g.id + "_fin" + i)));
        talk({title: PBG.T(g.n), sub: act === 3 ? "最終章クリア" : "第" + (act + 1) + "章クリア", who: h, lit: act * .25 + .1, kindle: 1, last: "結果を見る ▶", lines, done: () => { s[k] = 1; PBG.save(); if(act === 3 && allDone() && !s.epi) epilogue(() => { s.epi = 1; PBG.save(); show(); }); else show(); }});
        return true;
    }
    // ステージ選びの 画面に 足す ボタン
    function buttons(g){
        if(!ja() || !HOSTS[g.id]) return "";
        const h = HOSTS[g.id], s = ts().seen; let a = "";
        for(let k = 0; k < 4; k++) if(s[g.id + "_" + k]) a += '<button type="button" class="button-secondary" data-t="pbg:tale" data-i="' + g.id + '" data-k="' + k + '">📖 第' + (k + 1) + '章</button>';
        return '<div class="meta">お店の人：<b>' + h.n + "</b>（" + h.job + "）　🏮 " + Math.round(litOf(g.id) * 100) + "%</div>" + '<div class="pbg-row">' + a + '<button type="button" class="button-secondary" data-t="pbg:taleoff">' + (ts().off ? "💬 お話：出さない" : "💬 お話：出す") + "</button></div>";
    }
    PBG.acts.tale = (node, d) => { const i = PBG.games.findIndex((g) => g.id === d.i), g = PBG.games[i]; if(g) intro(g, +d.k, () => PBG.openGame(i)); };
    PBG.acts.taleoff = () => { ts().off = ts().off ? 0 : 1; PBG.save(); PBG.openMenu(); };
    PBG.acts.talepro = () => { if(allDone()) epilogue(() => PBG.openMenu()); else prologue(() => { ts().seen.pro = 1; PBG.save(); PBG.openMenu(); }); };

    // ---------- メニューの 3D の 町（ゲームを クリアすると お店に あかりが ともる）----------
    function town(el){
        if(!el || !PBG.d3) return;
        let v; try{ v = PBG.d3.view(el, {w: 360, h: 250, sky: ["#0d1236", "#3a2f6e"], eye: [0, 11.5, 13.5], at: [0, .3, .4], fov: 36, fogr: [24, 44]}); }catch(_e){ return; }
        const spots = ORDER.map((id, i) => { const a = i / ORDER.length * Math.PI * 2 + .22; return {id, x: Math.sin(a) * 5.6, z: Math.cos(a) * 4.1}; });
        const stars = Array.from({length: 24}, (_, i) => [((i * 37) % 17) - 8, 2 + (i * 13 % 7) * .6, -6 - (i % 3)]);
        let raf = 0, last = 0, alive = true;
        const total = () => ORDER.reduce((a, id) => a + litOf(id), 0) / ORDER.length;
        const frame = (now) => {
            if(!alive) return; if(!el.isConnected){ alive = false; if(town.ac) town.ac.abort(); return; }
            const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; const t = v.time, all = total();
            v.begin();
            stars.forEach((s, i) => v.ball(s[0], s[1], s[2], .08, .08, .08, "#fff6c8", {e: .6 + Math.sin(t * 2 + i) * .4}));
            v.cyl(0, -.3, 0, 14.6, .4, 11.4, "#2c5a4a"); v.cyl(0, -.07, 0, 5, .08, 4, "#8a7a68");
            spots.forEach((p) => {
                const l = litOf(p.id), h = HOSTS[p.id], on = l > 0;
                v.box(p.x, .42, p.z, 1.05, .85, .9, on ? "#ffe4c0" : "#56547a"); v.cone(p.x, 1.12, p.z, 1.5, .6, 1.4, on ? h.c : "#3a3860", {ry: .78});
                [-.27, .27].forEach((k) => v.box(p.x + k, .48, p.z + .46, .22, .22, .04, on ? "#ffd86b" : "#22224a", {e: on ? .9 : 0}));
                const g = PBG.games.find((q) => q.id === p.id); if(g) v.label(p.x, 1.75, p.z, g.icon, {size: 15});
                for(let k = 0; k < Math.floor(l * 4 + .001); k++) v.ball(p.x - .45 + k * .3, .98, p.z + .55, .17, .2, .17, "#ff9a3c", {e: 1});
            });
            v.cyl(0, .5, 0, .5, 1.1, .5, "#6a5238"); const s = 1 + Math.sin(t * 2.5) * .04;
            v.box(0, 1.55, 0, 1.15, 1.15, 1.15, all > 0 ? "#ffd86b" : "#4a4a66", {ry: t * .4, e: all > 0 ? .35 + all * .65 : 0}); v.cone(0, 2.45, 0, 1.9, .65, 1.9, "#5a2a20", {ry: t * .4 + .78});
            if(all > 0) v.ball(0, 1.55, 0, (1.8 + all * 2.4) * s, (1.8 + all * 2.4) * s, (1.8 + all * 2.4) * s, "#ffd86b", {a: .08 + all * .14, e: 1});
            const a = t * .45; PBG.d3.M.hero(v, Math.sin(a) * 3.3, 0, Math.cos(a) * 2.5, {s: .7, walk: true, ry: a + 1.57, floor: 0});
            const b = -t * .3 + 2; PBG.d3.M.hamster(v, Math.sin(b) * 2.3, 0, Math.cos(b) * 1.8, {s: .6});
            PBG.d3.M.hero(v, 1.3, 0, 1.2, {s: .6, color: GUIDE.c, hat: GUIDE.h, floor: 0, ry: -.4});
            v.label(0, 3.3, 0, "🏮 " + Math.round(all * 100) + "%", {size: 14, color: "#ffe27a"});
            v.end(dt); raf = requestAnimationFrame(frame);
        };
        // 建物を タップすると その ゲームへ
        if(town.ac) town.ac.abort();
        v.canvas.addEventListener("pointerdown", (e) => {
            if(!el.isConnected) return;
            const r = v.canvas.getBoundingClientRect(), x = (e.clientX - r.left) * v.W / r.width, y = (e.clientY - r.top) * v.H / r.height; let best = null, bd = 30;
            spots.forEach((p) => { const q = v.project(p.x, .7, p.z); if(q){ const d = Math.hypot(q[0] - x, q[1] - y); if(d < bd){ bd = d; best = p; } } });
            const c = v.project(0, 1.6, 0); if(c && Math.hypot(c[0] - x, c[1] - y) < 34){ if(ja()){ alive = false; cancelAnimationFrame(raf); PBG.acts.talepro(); } return; }
            if(best){ const i = PBG.games.findIndex((g) => g.id === best.id); if(i >= 0){ alive = false; cancelAnimationFrame(raf); PBG.openGame(i); } }
        }, {signal: (town.ac = new AbortController()).signal});
        PBG.setCleanup(() => { alive = false; cancelAnimationFrame(raf); if(town.ac) town.ac.abort(); });
        raf = requestAnimationFrame(frame);
    }

    // ---------- クリアの お祝い（けっか画面の 3D）----------
    function party(el, win, id){
        if(!el || !PBG.d3) return;
        let v; try{ v = PBG.d3.view(el, {w: 360, h: 170, sky: win ? ["#2a2a6a", "#c86a8a"] : ["#1a1f3a", "#3a4060"], eye: [0, 2.6, 7], at: [0, 1.1, 0], fov: 34}); }catch(_e){ return; }
        const h = HOSTS[id] || GUIDE; let raf = 0, last = 0, alive = true, next = 0;
        const frame = (now) => {
            if(!alive || !el.isConnected){ alive = false; return; }
            const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; const t = v.time;
            v.begin(); v.box(0, -.25, 0, 8, .4, 3.6, "#8a6a48");
            const jump = (p) => win ? Math.abs(Math.sin(t * 6 + p)) * .55 : 0;
            PBG.d3.M.hero(v, -1, jump(0), 0, {s: 1.2, floor: 0, ry: win ? Math.sin(t * 3) * .4 : .2});
            if(h.n === "ハム村長") PBG.d3.M.hamster(v, 1, jump(1.4), 0, {s: 1.3}); else PBG.d3.M.hero(v, 1, jump(1.4), 0, {s: 1.15, color: h.c, hat: h.h, floor: 0, ry: -.2});
            if(win){ [-2.7, 2.7].forEach((x, i) => v.star(x, 1.9 + Math.sin(t * 3 + i * 2) * .25, 0, .8, "#ffe27a", {ry: t * 3, e: .8})); next -= dt; if(next <= 0){ next = .35; v.burst((Math.random() - .5) * 5, 2.2, -.5, ["#ffd86b", "#ff7ab0", "#8fd6ff", "#9be58a"], 16); } }
            else for(let i = 0; i < 14; i++){ const y = 3 - ((t * 2.4 + i * .37) % 3); v.box(((i * 53) % 60) / 10 - 3, y, -.6 + (i % 3) * .3, .03, .24, .03, "#8fb8ff", {a: .7, e: .5}); }
            v.end(dt); raf = requestAnimationFrame(frame);
        };
        PBG.setCleanup(() => { alive = false; cancelAnimationFrame(raf); });
        raf = requestAnimationFrame(frame);
    }
    // 台本の 一覧（声を 作る 道具が 使う）
    function voiceList(){
        const out = [], add = (id, who, text) => out.push({id, voice: who.v, speed: who.sp, text});
        PRO.forEach((t, i) => add("pro_" + i, GUIDE, t)); EPI.forEach((t, i) => add("epi_" + i, GUIDE, t));
        Object.keys(MS).forEach((id) => { const m = MS[id]; Object.keys(m.at).forEach((n) => m.at[n].forEach((t, i) => add("ms_" + id + "_" + n + "_" + i, m.who, t))); });
        ORDER.forEach((id) => { const h = HOSTS[id]; h.acts.forEach((a, k) => [0, 1, 3, 5, 6].forEach((n) => add(id + "_" + k + n, h, a[n]))); h.fin.forEach((t, i) => add(id + "_fin" + i, h, t)); });
        return out;
    }
    PBG.tale = {before, after, buttons, town, party, milestone, voiceList, HOSTS, ORDER};
})();
