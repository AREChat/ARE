"use strict";
// ===== すれ違いタウン ミニゲーム 16〜20：AREスライド／AREもぐら／AREブロック／ARE配達／AREことば =====
(function(){
    const PBG = window.PBG = window.PBG || {games: []}, G = PBG.games;
    const el = (tag, css, html) => { const e = document.createElement(tag); if(css) e.style.cssText = css; if(html !== undefined) e.innerHTML = html; return e; };
    const btn = (label, fn, css) => { const b = el("button", css || ""); b.type = "button"; b.innerHTML = label; b.addEventListener("click", fn); return b; };

    G.push({id: "mbattle", icon: "⏳", n: "mbattle", d: "", how: "", ph: 1});
    // ===== 17. AREもぐら：でてくる ぬいぐるみを たたく =====
    G.push({id: "mole", icon: "🐹", n: ["AREもぐら 〜ぽこぽこたたき〜", "ARE Whack-a-Hamster", "ARE打地鼠 〜啪啪啪〜", "ARE 두더지 〜콩콩 잡기〜"],
        d: ["出てきたハムスターをタップ。爆弾💣は触っちゃダメ！", "Tap the hamsters as they pop up. Never touch the bombs 💣!", "点击冒出来的仓鼠。不要碰炸弹💣！", "튀어나온 햄스터를 탭! 폭탄💣은 건드리면 안 돼요."],
        how: ["30秒以内にノルマを叩く。 💣を叩くと減点。", "Hit the quota within 30s. Hitting 💣 costs points.", "30秒内达成目标数量。打到💣会扣分。", "30초 안에 목표 수를 채우세요. 💣을 치면 감점."],
        start(c){
            const need = 10 + c.stage * 2, up = Math.max(.55, 1.2 - c.stage * .07); let tl = 30, got = 0, bad = 0; const H = Array.from({length: 9}, () => ({s: 0, t: 0, b: 0}));
            const grid = el("div", "display:grid;grid-template-columns:repeat(3,92px);gap:8px;justify-content:center;margin:8px auto"); c.host.appendChild(grid); const B = [];
            H.forEach((h, i) => { const b = btn("", () => { if(!h.s) return; if(h.b){ bad++; got = Math.max(0, got - 2); } else got++; h.s = 0; if(got >= need) c.end(true, got * 20 + Math.round(tl) * 5 - bad * 20); }, "height:92px;font-size:2.4em;border-radius:50%;background:#5a4630;padding:0"); B.push(b); grid.appendChild(b); });
            c.timer(() => { tl--; if(tl <= 0) c.end(false); }, 1000);
            c.loop((dt) => { H.forEach((h, i) => { if(h.s){ h.t -= dt; if(h.t <= 0) h.s = 0; } B[i].textContent = h.s ? (h.b ? "💣" : "🐹") : "🕳️"; }); const act = H.filter((h) => h.s).length; if(act < 1 + Math.floor(c.stage / 4) && c.rng() < dt * 3){ const e = H.filter((h) => !h.s); if(e.length){ const h = e[Math.floor(c.rng() * e.length)]; h.s = 1; h.t = up; h.b = c.rng() < Math.min(.3, .06 + c.stage * .025) ? 1 : 0; } } c.hud("⏱ " + tl, "🐹 " + got + "/" + need); });
        }});

    // ===== 18. AREブロック：ブロックくずし =====
    G.push({id: "breakout", icon: "🧱", n: ["AREブロック 〜全部崩せ〜", "ARE Block Smash", "ARE打砖块 〜全部击碎〜", "ARE 블록 〜모두 부숴라〜"],
        d: ["ボールを打ち返して、ブロックを全部崩そう。", "Bounce the ball and smash every block.", "反弹小球，击碎所有砖块。", "공을 튕겨 모든 블록을 부수세요."],
        how: ["指を横に動かす（◀▶ボタン／←→キーもOK）。ボールを落とすとライフが減る（3つ）。", "Slide your finger sideways (◀▶ or arrow keys). Missing the ball costs a life (3).", "左右滑动手指（也可用◀▶或方向键）。漏球扣一条命（共3条）。", "손가락을 좌우로 (◀▶ 또는 방향키). 공을 놓치면 생명 감소(3개)."],
        start(c){
            c.pad(); const W = 360, H = 460, cv = c.canvas(W, H), g = cv.getContext("2d"), rows = Math.min(7, 3 + Math.ceil(c.stage / 2)), cols = 8, bw = W / cols, bh = 22; let px = W / 2, pw = Math.max(54, 96 - c.stage * 4), lives = 3, sp = 230 + c.stage * 14, ball = {x: W / 2, y: H - 60, vx: 0, vy: 0, on: 1};
            const blocks = []; for(let r = 0; r < rows; r++) for(let k = 0; k < cols; k++) if(c.rng() > .06 * c.stage / 2) blocks.push({x: k * bw, y: 50 + r * (bh + 3), r, a: 1});
            if(!blocks.length) blocks.push({x: 0, y: 50, r: 0, a: 1});
            const launch = () => { if(ball.on){ ball.on = 0; const a = -Math.PI / 2 + (c.rng() - .5) * .8; ball.vx = Math.cos(a) * sp; ball.vy = Math.sin(a) * sp; } };
            c.on(cv, "pointerdown", launch); c.press = (k) => { if(k === " " || k === "ArrowUp") launch(); };
            c.loop((dt) => {
                if(c.ptr.down) px += (c.ptr.x - px) * Math.min(1, dt * 14); if(c.keys.ArrowLeft) px -= 340 * dt; if(c.keys.ArrowRight) px += 340 * dt; px = Math.max(pw / 2, Math.min(W - pw / 2, px));
                if(c.keys.ArrowLeft || c.keys.ArrowRight) launch();
                if(ball.on){ ball.x = px; ball.y = H - 60; } else {
                    ball.x += ball.vx * dt; ball.y += ball.vy * dt; if(ball.x < 6){ ball.x = 6; ball.vx = Math.abs(ball.vx); } if(ball.x > W - 6){ ball.x = W - 6; ball.vx = -Math.abs(ball.vx); } if(ball.y < 6){ ball.y = 6; ball.vy = Math.abs(ball.vy); }
                    if(ball.vy > 0 && ball.y > H - 48 && ball.y < H - 34 && Math.abs(ball.x - px) < pw / 2 + 6){ const o = (ball.x - px) / (pw / 2); const a = -Math.PI / 2 + o * 1.0; const s2 = Math.hypot(ball.vx, ball.vy); ball.vx = Math.cos(a) * s2; ball.vy = Math.sin(a) * s2; ball.y = H - 49; }
                    for(const b of blocks){ if(!b.a) continue; if(ball.x > b.x - 5 && ball.x < b.x + bw + 5 && ball.y > b.y - 5 && ball.y < b.y + bh + 5){ b.a = 0; const dx = Math.min(Math.abs(ball.x - b.x), Math.abs(ball.x - b.x - bw)), dy = Math.min(Math.abs(ball.y - b.y), Math.abs(ball.y - b.y - bh)); if(dx < dy) ball.vx = -ball.vx; else ball.vy = -ball.vy; break; } }
                    if(ball.y > H + 10){ lives--; ball.on = 1; if(lives <= 0) return c.end(false); }
                }
                const left = blocks.filter((b) => b.a).length; if(!left) return c.end(true, lives * 200 + blocks.length * 10);
                g.fillStyle = "#101a30"; g.fillRect(0, 0, W, H); for(const b of blocks){ if(!b.a) continue; g.fillStyle = ["#ff6b9d", "#ffd166", "#06d6a0", "#4cc9f0", "#a78bfa", "#fb923c", "#94a3b8"][b.r % 7]; g.fillRect(b.x + 1, b.y, bw - 2, bh); }
                g.fillStyle = "#fff"; g.fillRect(px - pw / 2, H - 40, pw, 10); g.beginPath(); g.arc(ball.x, ball.y, 6, 0, 7); g.fill();
                if(ball.on){ g.font = "14px sans-serif"; g.textAlign = "center"; g.fillText(c.T(["タップで発射", "Tap to launch", "点击发射", "탭하여 발사"]), W / 2, H / 2 + 80); }
                c.hud("❤ " + lives, "🧱 " + left);
            });
        }});

    // ===== 19. ARE配達：にもつを はこぶ=====
    G.push({id: "deliver", max: 20, icon: "📦", n: ["ARE配達 〜荷物運び〜", "ARE Delivery: Box Push", "ARE配送 〜搬运包裹〜", "ARE 배달 〜짐 옮기기〜"],
        d: ["荷物を押して⭐の場所へ。引っぱることはできないよ。", "Push every box onto a ⭐ spot. You cannot pull.", "把所有箱子推到⭐位置，不能拉。", "상자를 밀어 ⭐ 자리에 놓으세요. 당길 수는 없어요."],
        how: ["十字キー（画面の ▲▼◀▶）で移動。荷物にぶつかると押す。リセットボタンでやり直し。", "Move with arrows. Walk into a box to push it. Use Reset to retry.", "用方向键移动，撞上箱子即推动。可点重置重来。", "방향키로 이동. 상자에 부딪히면 밀어요. 리셋으로 다시 시작."],
        start(c){
            c.pad();
            // 20 ステージ（# かべ / . ばしょ / $ にもつ / @ じぶん / * にもつ+ばしょ / + じぶん+ばしょ）。 ゴール状態から 逆向きに たどって 作った ので、ぜんぶ かならず 解ける。 右の数字が さいたん の 押す回数
            const M = [
                ["######", "# @ .#", "##$  #", "#    #", "#    #", "######"],  // 5
                ["######", "# #  #", "# $@$#", "#    #", "#.  .#", "######"],  // 7
                ["######", "# #  #", "# $  #", "#. $ #", "#. @##", "######"],  // 9
                ["#######", "##    #", "# #   #", "#  $@ #", "# .$. #", "#######"],  // 11
                ["#######", "#.    #", "# # ###", "#  $  #", "#@.$  #", "#######"],  // 13
                ["#######", "#. .  #", "# $#@ #", "##  $##", "#     #", "#   # #", "#######"],  // 13
                ["#######", "# #   #", "# $   #", "#  # $#", "#. $ .#", "#+ #  #", "#######"],  // 15
                ["#######", "# #   #", "#. .$ #", "#    .#", "####$$#", "#    @#", "#######"],  // 17
                ["#######", "#   . #", "#  ##$#", "#  .  #", "#@ $$.#", "# ##  #", "#######"],  // 18
                ["########", "#  .@  #", "#  $#  #", "# # #$##", "#.$  . #", "#  #   #", "########"],  // 21
                ["########", "#.     #", "# $  $##", "# ###  #", "# .  $@#", "#.   # #", "########"],  // 22
                ["########", "# $ .  #", "# # # ##", "# $$   #", "# #  . #", "#@#  #.#", "########"],  // 25
                ["########", "#   #  #", "#    $ #", "#.     #", "#  # ###", "#.# $$@#", "###   .#", "########"],  // 26
                ["########", "#      #", "#   $  #", "###  ###", "#@ # # #", "## $ $ #", "#  .. .#", "########"],  // 29
                ["########", "# .  $@#", "#.$   ##", "# # $$ #", "# ## # #", "#.    .#", "########"],  // 30
                ["########", "# .   .#", "# $ #. #", "#  $@$$#", "##### .#", "##     #", "########"],  // 30
                ["########", "#..   ##", "# #    #", "# # .  #", "# $  $.#", "# # #$$#", "#  ##@ #", "########"],  // 34
                ["########", "#   #  #", "##$    #", "##@$.$ #", "#  ##.##", "#    $.#", "#  #.  #", "########"],  // 37
                ["########", "#.. ####", "#   .  #", "## # * #", "#@$ $$##", "# #    #", "#  #   #", "########"],  // 40
                ["########", "## ##  #", "##  $ .#", "#   #  #", "#  .$ @#", "##.#$$ #", "# .  # #", "########"],  // 45
            ];
            const map = M[Math.min(M.length, c.stage) - 1]; let W0 = 0; map.forEach((r) => W0 = Math.max(W0, r.length)); const Hh = map.length;
            let wall = [], goal = [], box = [], me = {x: 0, y: 0}, steps = 0, hist = [];
            const reset = () => { wall = []; goal = []; box = []; steps = 0; hist = []; map.forEach((r, y) => { wall[y] = []; goal[y] = []; box[y] = []; for(let x = 0; x < W0; x++){ const ch = r[x] || " "; wall[y][x] = ch === "#"; goal[y][x] = ch === "." || ch === "*" || ch === "+"; box[y][x] = ch === "$" || ch === "*"; if(ch === "@" || ch === "+") me = {x, y}; } }); };
            reset();
            const cell = Math.min(52, Math.floor(340 / W0)), cv = c.canvas(W0 * cell, Hh * cell), g = cv.getContext("2d");
            const draw = () => { g.fillStyle = "#10182c"; g.fillRect(0, 0, cv.width, cv.height); g.font = (cell * .7) + "px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; let ok = 0, tot = 0;
                for(let y = 0; y < Hh; y++) for(let x = 0; x < W0; x++){ const px = x * cell + cell / 2, py = y * cell + cell / 2; if(wall[y][x]){ g.fillStyle = "#44506e"; g.fillRect(x * cell, y * cell, cell, cell); continue; } g.fillStyle = "#1d2846"; g.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2); if(goal[y][x]){ tot++; g.fillStyle = "#fff"; g.fillText("⭐", px, py); } if(box[y][x]){ if(goal[y][x]) ok++; g.fillText("📦", px, py); } }
                g.fillText("🧑‍🚀", me.x * cell + cell / 2, me.y * cell + cell / 2); c.hud("👣 " + steps, "⭐ " + ok + "/" + tot); return ok === tot; };
            const mv = (dx, dy) => { const nx = me.x + dx, ny = me.y + dy; if(wall[ny] === undefined || wall[ny][nx] === undefined || wall[ny][nx]) return; let pushed = null; if(box[ny][nx]){ const bx = nx + dx, by = ny + dy; if(wall[by] === undefined || wall[by][bx] === undefined || wall[by][bx] || box[by][bx]) return; box[ny][nx] = false; box[by][bx] = true; pushed = [nx, ny, bx, by]; } hist.push({x: me.x, y: me.y, p: pushed}); me = {x: nx, y: ny}; steps++; if(draw()) c.end(true, Math.max(50, 1000 - steps * 5)); };
            c.press = (k) => { if(k === "ArrowUp") mv(0, -1); else if(k === "ArrowDown") mv(0, 1); else if(k === "ArrowLeft") mv(-1, 0); else if(k === "ArrowRight") mv(1, 0); };
            const undo = () => { const h = hist.pop(); if(!h) return; if(h.p){ box[h.p[3]][h.p[2]] = false; box[h.p[1]][h.p[0]] = true; } me = {x: h.x, y: h.y}; steps++; draw(); };
            const ctl = el("div", "display:flex;gap:8px;justify-content:center;margin:4px 0"); ctl.append(btn("↶ " + c.T(["1手もどす", "Undo", "撤销一步", "한 수 무르기"]), undo), btn("↺ " + c.T(["最初から", "Reset", "重置", "리셋"]), () => { reset(); draw(); })); c.host.appendChild(ctl); draw();
        }});

    // ===== 20. AREことば：ひらがな ならべかえ =====
    G.push({id: "word", max: 20, icon: "🔤", n: ["ARE言葉 〜並べかえクイズ〜", "ARE Word Scramble", "ARE词语 〜字母重排〜", "ARE 단어 〜글자 맞추기〜"],
        d: ["ばらばらの文字を並べかえて、言葉を作ろう。", "Rearrange the scrambled letters into the right word.", "把打乱的字母重新排成正确的词。", "흩어진 글자를 다시 배열해 단어를 만드세요."],
        how: ["上の「お題」をヒントに、文字を順番にタップ。全20ステージで、同じ言葉は二度と出ないよ。先に進むほど長くなる（17からは1文字目が置いてある）。", "Use the theme as a hint and tap letters in order. 20 stages, no word repeats, and they get longer (from 17 the first letter is placed).", "参考主题，按顺序点击文字。共20关，词语不重复，越来越长（17关起第一个字已放好）。", "주제를 힌트로 글자를 순서대로 탭. 20단계, 같은 단어는 안 나오고 점점 길어져요(17단계부터 첫 글자 제시)."],
        start(c){
            // 20 ステージ。 1行＝1ステージ（日本語・English・中文・한국어）。「お題|ことば ことば …」。 どの ことばも 1つの ステージにしか 出ない
            const WORDS = [
                ["空と天気|ゆうやけ かみなり そよかぜ あまぐも こがらし", "Sky & weather|RAIN SNOW WIND MIST HAIL", "天气|暴风雨 彩虹天 毛毛雨 大晴天", "하늘과 날씨|소나기 무지개 산들바람 뭉게구름"],
                ["食べもの|おにぎり やきいも たこやき うめぼし かまぼこ", "Food|RICE MILK SOUP CAKE PLUM", "食物|小笼包 糖葫芦 豆腐脑 葱油饼", "음식|떡볶이 주먹밥 군고구마 붕어빵"],
                ["町のお店|くだものや ぶんぐてん ぱんやさん ほんやさん とこやさん", "At the shop|BREAD TOAST SPICE CANDY FRUIT", "小店|水果摊 文具店 面包房 理发店", "가게|빵가게 꽃가게 문구점 과일가게"],
                ["子どもの遊び|かくれんぼ なつまつり すなあそび みずあそび えかきうた", "Play time|MUSIC DANCE SWING SLIDE CHESS", "游戏|捉迷藏 堆雪人 放风筝 荡秋千", "놀이|숨바꼭질 연날리기 눈사람 그네타기"],
                ["動物園の仲間|カンガルー ハリネズミ フラミンゴ アルマジロ アライグマ オットセイ", "At the zoo|MONKEY TURTLE JAGUAR BEAVER ALPACA WALRUS", "动物园|长颈鹿朋友 小熊猫散步 企鹅排排队 大象喷喷水 猴子爬高高", "동물원|캥거루 고슴도치 플라밍고 아르마딜로 오랑우탄"],
                ["台所にあるもの|フライパン すいはんき れいぞうこ トースター あわだてき でんしレンジ", "In the kitchen|KETTLE SPOONS GRATER TEAPOT LADLES PANTRY", "厨房|平底不粘锅 电动打蛋器 保温大水壶 自动电饭煲 木头长汤勺", "부엌|프라이팬 전기밥솥 냉장고 토스터기 전자레인지"],
                ["乗りもの|しんかんせん ヘリコプター ロープウェイ ゆうらんせん いちりんしゃ さんりんしゃ", "Vehicles|BICYCLE TRACTOR AIRSHIP SCOOTER TRAMCAR SHUTTLE", "交通工具|高速列车 直升飞机 观光游船 独轮车 空中缆车", "탈것|고속열차 헬리콥터 케이블카 유람선여행 외발자전거"],
                ["花と草木|きんもくせい チューリップ ハイビスカス マーガレット ポインセチア ねこじゃらし", "Flowers|JASMINE FREESIA PETUNIA DAYLILY BEGONIA VERBENA", "花草|郁金香花园 向日葵花田 桂花飘香 蒲公英种子 玫瑰花束", "꽃과 나무|튤립꽃밭 해바라기 민들레씨앗 장미꽃다발 코스모스길"],
                ["楽器と音楽|アコーディオン トランペット カスタネット トロンボーン グランドピアノ オーケストラ", "Instruments|TRUMPET UKULELE CLARINET TROMBONE MARACAS CYMBALS", "乐器|手风琴演奏 小号独奏 木琴叮咚响 三角大钢琴 口琴合奏曲", "악기|아코디언 트럼펫연주 캐스터네츠 그랜드피아노 하모니카합주"],
                ["行事|にゅうがくしき そつぎょうしき かぞくりょこう はるのえんそく おたんじょうかい うんどうかい ぼんおどり", "Special days|BIRTHDAY FESTIVAL HOLIDAYS VACATION CARNIVAL CEREMONY PARADING", "节日|生日蛋糕会 春游野餐日 元宵看花灯 中秋赏圆月 开学第一天 毕业纪念册", "행사|생일파티 봄소풍날 운동회날 졸업기념사진 가족여행 달맞이구경"],
                ["星と宇宙|ぎんがてつどう まんげつのよる りゅうせいぐん まんてんのほし うちゅうりょこう ほくとしちせい じんこうえいせい", "Space|UNIVERSE ASTEROID STARSHIP MOONBEAM GALAXIES STARDUST ECLIPSES", "星空|满天的星星 流星划过夜空 银河列车之旅 圆圆的大月亮 宇宙飞船出发 北斗七颗明星", "별과 우주|밤하늘별빛 별똥별소원 은하철도여행 보름달토끼 우주선발사 북두칠성"],
                ["仕事|ゆうびんやさん てんきよほうし しんぶんきしゃ けんちくデザイナー すいぞくかんいん じどうしゃせいびし バスのうんてんし", "Jobs|ASTRONAUT CARPENTER PROFESSOR DETECTIVE LIBRARIAN ARCHITECT BALLERINA", "职业|邮局投递员 天气预报员 图书馆管理员 水族馆饲养员 面包烘焙大师 宇宙飞行员哦", "직업|우체부아저씨 일기예보관 도서관사서 수족관사육사 제빵기술자 우주비행사"],
                ["遊園地|メリーゴーラウンド ジェットコースター コーヒーカップ ゆうえんちのきっぷ ポップコーンうりば きゅうりゅうすべり にゅうじょうもん", "Amusement park|FIREWORKS CAROUSELS ADVENTURE SWINGBOAT POPSICLES SOUVENIRS TREASURES", "游乐园|旋转木马转圈圈 过山车冲下来 摩天轮看风景 入口处买门票 爆米花香喷喷 气球飞上天空了", "놀이공원|회전목마타기 청룡열차탑승 대관람차구경 입장권사기 팝콘판매대 풍선아저씨"],
                ["ごちそう|ハンバーグステーキ ミートスパゲッティ たまごサンドイッチ フルーツヨーグルト かぼちゃコロッケ チョコレートケーキ とうもろこしごはん", "Tasty things|STRAWBERRY WATERMELON SANDWICHES CHOCOLATES BLACKBERRY PEPPERMINT CHEESECAKE", "美味|草莓奶油大蛋糕 番茄鸡蛋盖浇饭 热腾腾的牛肉面 香喷喷的炒米饭 冰凉西瓜切一切 巧克力夹心饼干", "맛있는것|딸기생크림케이크 토마토달걀덮밥 따끈한우동한그릇 달콤한초콜릿과자 시원한수박화채 고소한참기름밥"],
                ["自然の景色|もりのなかのいずみ はるかなちへいせん あさもやのみずうみ ゆうひがしずむうみ さんごしょうのうみ かれはのじゅうたん たんぽぽのわたげ ひまわりのはたけ", "Nature|WATERFALLS RAINFOREST SUNFLOWERS SNOWFLAKES RIVERBANKS WILDERNESS EVERGREENS SANDCASTLE", "自然|森林里的清泉水 清晨薄雾的湖面 夕阳落进大海里 铺满落叶的小路 雪后安静的山村 珊瑚礁的蓝色海 一望无际的草原", "자연|숲속의맑은샘물 아침안개낀호수 바다로지는노을 낙엽깔린오솔길 눈덮인조용한마을 산호초의푸른바다 끝없는푸른초원"],
                ["町の風景|としょかんのまどぐち ふみきりのけいほうき あさいちのにぎわい ばんごはんのにおい ゆうびんポストのまえ じてんしゃおきば なかよしこうえんまえ まちかどのけいじばん", "Around town|SUPERMARKET PLAYGROUNDS COFFEEHOUSE MARKETPLACE LIGHTHOUSES NOTICEBOARD TOWNSPEOPLE GREENGROCER", "街景|车站前的商业街 喷水池旁的公园 红屋顶的面包店 铁道口叮当响了 早市上热闹非凡 街角的布告栏前 图书馆的借书台", "거리|기차역앞상점가 분수대옆공원 빨간지붕빵가게 건널목경고음소리 아침시장의북적임 길모퉁이게시판앞 도서관대출창구"],
                ["学校の一日|ほうかごのとしょしつ きゅうしょくのじかん りかしつのけんびきょう がっしょうコンクール そうじとうばんのひ なつやすみのしゅくだい うんどうじょうのてつぼう こうないほうそうぶ", "School days|MATHEMATICS ENCYCLOPEDIA GRADUATIONS CALLIGRAPHY BLACKBOARDS EXPERIMENTS GYMNASTICS DICTIONARY", "学校|放学后的图书室 午饭时间到了哦 理科教室显微镜 全班合唱比赛日 暑假作业写完啦 操场上的单杠区 广播站里放音乐", "학교|방과후의도서실 즐거운점심시간 과학실현미경관찰 반별합창대회날 여름방학숙제끝 운동장철봉연습 교내방송음악시간"],
                ["旅の思い出|はじめてのひとりたび きしゃのまどのけしき おんせんやどのゆかた りょこうかばんのなかみ みなとまちのとうだい えきべんとうのたのしみ ちずにないしまのうわさ よあけまえのしゅっぱつ", "Travel|DESTINATIONS PHOTOGRAPHER ACCOMMODATION SIGHTSEEING COUNTRYSIDE TRAVELLERS RESERVATIONS EXPLORATIONS", "旅行|第一次独自去旅行 火车窗外的好风景 温泉旅馆穿浴衣 港口小镇的大灯塔 地图上没有的小岛 天还没亮就出发啦 旅行箱里装满期待", "여행|처음떠난혼자여행 기차창밖의풍경 온천여관의유카타 항구마을의큰등대 지도에없는작은섬 해뜨기전의출발 가방속가득한설렘"],
                ["空想の世界|そらとぶじゅうたんのたび まほうつかいのでしいり ほしぞらをはしるでんしゃ こだいいせきのちていこ とけいとうのひみつのへや うみのそこのとしょかん ゆめのなかのゆうえんち くもでできたすべりだい", "Fantasy|CONSTELLATION ENCHANTMENT TIMETRAVELLER TREASUREHUNTER IMAGINATION STORYTELLERS SHOOTINGSTARS MAGICCARPETS", "幻想|乘着飞毯去冒险记 魔法师收了新徒弟 星空中行驶的电车 钟楼顶上的秘密房间 海底深处的图书馆 梦里出现的游乐园 用云朵做成的滑梯", "상상|하늘나는양탄자모험 마법사의새제자 별하늘을달리는전차 시계탑꼭대기비밀방 바닷속깊은도서관 꿈속의신기한놀이공원 구름으로만든미끄럼틀"],
                ["すれ違いタウン|ゆうやけいろのらんたんまつり まちじゅうにひがともるよる すれちがいタウンのなかまたち てのひらいっぱいのほしのかけら あしたもいっしょにあそぼうね みんなでつくったおおきなはなび ともだちからとどいたてがみ はるをしらせるやさしいかぜ せかいでひとつのたからもの", "Our town|CELEBRATIONS NEIGHBOURHOODS THOUGHTFULNESS ENCOURAGEMENT CHEERFULNESS UNFORGETTABLE EXTRAORDINARY COMPANIONSHIP CONGRATULATIONS", "擦肩小镇|夕阳色的灯笼节开始了 整个小镇都亮起灯火 擦肩小镇的好伙伴们 手心里满满的星星碎片 明天也要一起玩耍哦 大家一起放的大烟花 朋友寄来的一封信 带来春天消息的微风", "스쳐가는마을|노을빛등불축제의시작 온마을에불이켜지는밤 스쳐가는마을의친구들 손안가득한별조각 내일도함께놀자약속 모두함께쏘아올린불꽃 친구에게서온편지 봄을알리는부드러운바람"]
            ];
            const li = c.T([0, 1, 2, 3]), row0 = WORDS[c.stage - 1][li].split("|"), theme = row0[0], pool = row0[1].split(" ");
            const need = c.stage <= 4 ? 3 : c.stage <= 9 ? 4 : c.stage <= 14 ? 5 : c.stage <= 19 ? 6 : 7;
            const shuffle = (a) => { const b = a.slice(); for(let i = b.length - 1; i > 0; i--){ const j = Math.floor(c.rng() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
            const order = shuffle(pool); let done = 0, w = "", pick = [], st = [], lock = 0;
            let tl = 30 + order.slice(0, need).reduce((a, q) => a + Math.ceil(Array.from(q).length * (3.6 - c.stage * .07)), 0);
            const th = el("div", "text-align:center;font-size:.9em;opacity:.85", "💡 " + c.esc(theme)); const msg = el("div", "font-size:1.5em;text-align:center;letter-spacing:2px;min-height:2.6em;margin:8px 0;word-break:break-all"); const row = el("div", "display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:8px 0"); const ctl = el("div", "display:flex;gap:8px;justify-content:center"); c.host.append(th, msg, row, ctl);
            const paint = () => { const chars = Array.from(w); msg.textContent = chars.map((_, i) => i < st.length ? pick[st[i]] : "＿").join(""); c.hud("⏱ " + tl, "✏ " + done + "/" + need);
                row.innerHTML = ""; pick.forEach((ch, i) => { const b = btn(ch, () => { if(lock || st.indexOf(i) >= 0) return; st.push(i); if(st.length === pick.length){ const cur = st.map((q) => pick[q]).join(""); if(cur === w){ done++; if(done >= need) return c.end(true, tl * 10 + done * 100); next(); return; } lock = 1; paint(); msg.style.color = "#ff8080"; c.wait(() => { lock = 0; st = st.slice(0, c.stage >= 17 ? 1 : 0); msg.style.color = ""; paint(); }, 600); return; } paint(); }, "min-width:40px;height:48px;font-size:1.3em;font-weight:800;border-radius:10px;padding:0 6px;opacity:" + (st.indexOf(i) >= 0 ? .25 : 1)); row.appendChild(b); }); };
            const next = () => { w = order[done % order.length]; const chars = Array.from(w); let tries = 0; do{ pick = shuffle(chars); }while(pick.join("") === w && ++tries < 20); st = []; if(c.stage >= 17) st = [pick.indexOf(chars[0])]; paint(); };
            ctl.append(btn("⌫ " + c.T(["1字もどす", "Back", "退一字", "한 글자 지우기"]), () => { if(lock || st.length <= (c.stage >= 17 ? 1 : 0)) return; st.pop(); paint(); }), btn(c.T(["ぜんぶ消す", "Clear", "清除", "모두 지우기"]), () => { if(lock) return; st = st.slice(0, c.stage >= 17 ? 1 : 0); paint(); }));
            c.timer(() => { tl--; c.hud("⏱ " + tl, "✏ " + done + "/" + need); if(tl <= 0) c.end(false); }, 1000); next();
        }});
})();
