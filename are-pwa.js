/* ARE アプリ化（PWA）の追加機能 ― チャット・ゲーム・学習アプリで 同じファイルを つかいます
 *
 *  ① おしらせ板 …… Google ドライブの 1ファイルを（GAS 経由で）読んで、帯で おしらせを出す。サーバー（Supabase）は つかわない
 *  ② 「新しい版があります」ボタン …… おしらせ板の版の番号が かわったとき／あたらしい サービスワーカーが 入ったとき
 *  ③ ゲームパッドを つないだら「🎮 パッド接続」を 出す・アプリとして ひらいたゲームは 横向きに する（game だけ）
 *  ④ ゲームの入口に「☁ セーブのバックアップ（合言葉）」「📥 ゲームごとの ダウンロード」を 足す（game だけ）
 *
 *  GAS の URL は ARE の pwa-config.json（{"url":"https://script.google.com/macros/s/…/exec"}）から 読みます。
 *  空のあいだは ①②④の「合言葉」だけが 止まり、ほかは そのまま 動きます。
 *  つかい方：<script src="…/are-pwa.js" data-app="chat|game|learn" data-show="1" defer></script>
 *    data-show="1" … 帯と ボタンを 出してよいページ（ホーム）。data-hub="1" … ゲームの入口ページ。
 */
(function(){
  "use strict";
  if(window.AREPWA) return;
  if(location.protocol === "file:") return;
  var cs = document.currentScript, DS = (cs && cs.dataset) || {};
  var SRC = cs && cs.src ? cs.src : location.href;
  var APP = /^(chat|game|learn)$/.test(DS.app || "") ? DS.app : "game";
  var SHOW = DS.show === "1", HUBPAGE = DS.hub === "1";
  var ROOT = new URL("../", SRC).href;                       // game: …/shared/ の ひとつ上（サイトの いちばん上）
  // GAS の URL を 書いた ARE の pwa-config.json。ゲーム・学習は arechat.github.io の上でだけ 読む（開発用の別ドメインでは 読まない＝何も 出さない）
  var CONFIG = DS.config || window.ARE_PWA_CONFIG_URL || (APP === "chat" ? new URL("pwa-config.json", SRC).href : (location.hostname === "arechat.github.io" ? "https://arechat.github.io/ARE/pwa-config.json" : ""));
  var LANG = "ja"; try{ var lg = localStorage.getItem("are_lang"); if(/^(ja|en|zh|ko)$/.test(lg)) LANG = lg; }catch(_e){}
  // しゃべることば（ja / en / zh / ko）。{0} {1} は あとで 数字や名前に かわる
  var TX = {
    upd: {ja: "🔄 新しい版があります", en: "🔄 A new version is available", zh: "🔄 有新版本", ko: "🔄 새 버전이 있어요"},
    updNew: {ja: "🔄 新しい版が 入りました", en: "🔄 A new version was installed", zh: "🔄 已安装新版本", ko: "🔄 새 버전이 설치됐어요"},
    go: {ja: "更新する", en: "Update", zh: "更新", ko: "업데이트"},
    updHint: {ja: "🔄 更新データがあります。右上の「更新」ボタンを押してください", en: "🔄 An update is ready. Please press the \"Update\" button at the top right.", zh: "🔄 有可用更新。请点击右上角的「更新」按钮", ko: "🔄 업데이트가 있어요. 오른쪽 위의 「업데이트」 버튼을 눌러 주세요"},
    later: {ja: "あとで", en: "Later", zh: "稍后", ko: "나중에"},
    open: {ja: "ひらく", en: "Open", zh: "打开", ko: "열기"},
    close: {ja: "とじる", en: "Close", zh: "关闭", ko: "닫기"},
    xclose: {ja: "✕ とじる", en: "✕ Close", zh: "✕ 关闭", ko: "✕ 닫기"},
    pad: {ja: "🎮 パッド接続", en: "🎮 Gamepad connected", zh: "🎮 手柄已连接", ko: "🎮 게임패드 연결됨"},
    padOff: {ja: "🎮 パッドが 切れました", en: "🎮 Gamepad disconnected", zh: "🎮 手柄已断开", ko: "🎮 게임패드 연결 끊김"},
    bkBtn: {ja: "☁ セーブのバックアップ", en: "☁ Save backup", zh: "☁ 存档备份", ko: "☁ 세이브 백업"},
    dlBtn: {ja: "📥 ゲームごとのダウンロード", en: "📥 Download per game", zh: "📥 按游戏下载", ko: "📥 게임별 다운로드"},
    bkTitle: {ja: "☁ セーブの バックアップ", en: "☁ Save backup", zh: "☁ 存档备份", ko: "☁ 세이브 백업"},
    bkIntro: {ja: "合言葉だけで、この端末のセーブを Google ドライブ（運営の保管場所）に しまえます。登録は いりません。機種変更のときは、新しい端末で 同じ合言葉を 入れると もどせます。",
      en: "Save this device's game data to Google Drive (the operator's storage) with just a passphrase. No sign-up needed. On a new device, enter the same passphrase to restore it.",
      zh: "只需一个口令，就能把本设备的存档保存到 Google 云端硬盘（运营方的存储）。无需注册。换新设备时输入相同口令即可恢复。",
      ko: "암호 하나만으로 이 기기의 세이브를 Google 드라이브(운영자 보관소)에 저장할 수 있어요. 가입은 필요 없어요. 기기를 바꿀 때 같은 암호를 입력하면 복원돼요."},
    passPh: {ja: "合言葉（10文字以上）", en: "Passphrase (10+ characters)", zh: "口令（10个字符以上）", ko: "암호(10자 이상)"},
    mkPass: {ja: "🎲 合言葉を つくる", en: "🎲 Make a passphrase", zh: "🎲 生成口令", ko: "🎲 암호 만들기"},
    passMemo: {ja: "この合言葉を、メモか 写真に のこしてください。わすれると とりだせません。", en: "Write this passphrase down or take a photo. If you forget it, the data cannot be restored.", zh: "请把口令记下来或拍照保存。忘记就无法恢复。", ko: "이 암호를 메모하거나 사진으로 남겨 두세요. 잊으면 복원할 수 없어요."},
    passShort: {ja: "合言葉は 10文字以上に してください。「🎲 合言葉を つくる」が かんたんです。", en: "The passphrase must be at least 10 characters. “🎲 Make a passphrase” is the easy way.", zh: "口令至少需要10个字符。点“🎲 生成口令”最方便。", ko: "암호는 10자 이상이어야 해요. “🎲 암호 만들기”가 편해요."},
    put: {ja: "⬆ いまのセーブを しまう", en: "⬆ Back up my saves now", zh: "⬆ 备份当前存档", ko: "⬆ 지금 세이브 백업"},
    get: {ja: "⬇ 合言葉で とりだす", en: "⬇ Restore with passphrase", zh: "⬇ 用口令恢复", ko: "⬇ 암호로 복원"},
    noSave: {ja: "しまう セーブが まだ ありません。", en: "There are no saves to back up yet.", zh: "还没有可备份的存档。", ko: "백업할 세이브가 아직 없어요."},
    putting: {ja: "しまっています…", en: "Saving…", zh: "正在备份…", ko: "백업하는 중…"},
    putOk: {ja: "✅ しまいました（{0} 項目・{1}）。\n合言葉を わすれないでください。", en: "✅ Backed up ({0} items · {1}).\nDon't forget your passphrase.", zh: "✅ 已备份（{0} 项・{1}）。\n请记住口令。", ko: "✅ 백업했어요({0}개 항목・{1}).\n암호를 잊지 마세요."},
    putFail: {ja: "しまえませんでした。", en: "Could not back up.", zh: "备份失败。", ko: "백업하지 못했어요."},
    finding: {ja: "さがしています…", en: "Searching…", zh: "正在查找…", ko: "찾는 중…"},
    getFail: {ja: "とりだせませんでした。", en: "Could not restore.", zh: "恢复失败。", ko: "복원하지 못했어요."},
    notFound: {ja: "その合言葉の セーブは 見つかりませんでした。合言葉を 確かめてください。", en: "No backup was found for that passphrase. Please check it.", zh: "没有找到该口令的备份。请核对口令。", ko: "그 암호의 백업을 찾지 못했어요. 암호를 확인해 주세요."},
    broken: {ja: "セーブが こわれていました。", en: "The backup is damaged.", zh: "备份已损坏。", ko: "백업이 손상됐어요."},
    found: {ja: "見つかりました（{0}・{1} 項目）。\nいまの この端末の セーブは、これで 上書きされます。", en: "Found it ({0} · {1} items).\nThe saves on this device will be overwritten.", zh: "已找到（{0}・{1} 项）。\n本设备现有存档将被覆盖。", ko: "찾았어요({0}・{1}개 항목).\n이 기기의 세이브가 덮어써져요."},
    overwrite: {ja: "✅ 上書きして もどす", en: "✅ Overwrite and restore", zh: "✅ 覆盖并恢复", ko: "✅ 덮어쓰고 복원"},
    restored: {ja: "✅ もどしました。ページを 読みこみなおします…", en: "✅ Restored. Reloading the page…", zh: "✅ 已恢复。正在重新加载页面…", ko: "✅ 복원했어요. 페이지를 새로 불러와요…"},
    restoreFail: {ja: "もどせませんでした（この端末の 空きが たりないかも しれません）。", en: "Could not restore (this device may be out of space).", zh: "无法恢复（设备空间可能不足）。", ko: "복원하지 못했어요(기기 저장 공간이 부족할 수 있어요)."},
    noUrl: {ja: "いまは まだ つかえません（準備中です）。", en: "Not available yet (being prepared).", zh: "暂时还不能使用（准备中）。", ko: "아직 사용할 수 없어요(준비 중)."},
    netFail: {ja: "つながりませんでした。ネットを 確認してください。", en: "Could not connect. Please check your network.", zh: "连接失败。请检查网络。", ko: "연결하지 못했어요. 네트워크를 확인해 주세요."},
    lastBk: {ja: "この端末から 最後に しまった日時：{0}", en: "Last backed up from this device: {0}", zh: "本设备上次备份时间：{0}", ko: "이 기기에서 마지막으로 백업한 때: {0}"},
    dlTitle: {ja: "📥 ゲームごとの ダウンロード", en: "📥 Download per game", zh: "📥 按游戏下载", ko: "📥 게임별 다운로드"},
    dlIntro: {ja: "Wi-Fi の あるところで 選んだゲームの 画像・音楽を 保存すると、ネットが なくても あそべます。（ゲーム本体の画面は、さいしょに じどうで 保存されています。チャットは ネットが 必要です）",
      en: "Save a game's images and music on Wi-Fi to play it without internet. (The game screens themselves are saved automatically at first. Chat needs internet.)",
      zh: "在有 Wi-Fi 的地方保存所选游戏的图片和音乐，之后没有网络也能玩。（游戏本体页面会先自动保存。聊天需要联网。）",
      ko: "Wi-Fi가 있는 곳에서 고른 게임의 이미지와 음악을 저장하면 인터넷 없이도 즐길 수 있어요. (게임 화면은 처음에 자동으로 저장돼요. 채팅은 인터넷이 필요해요.)"},
    hubImg: {ja: "ゲーム一覧の 画像", en: "Game list images", zh: "游戏列表图片", ko: "게임 목록 이미지"},
    loading: {ja: "読みこみ中…", en: "Loading…", zh: "加载中…", ko: "불러오는 중…"},
    files: {ja: "ファイル {0} 個", en: "{0} files", zh: "{0} 个文件", ko: "파일 {0}개"},
    remain: {ja: "（のこり {0}）", en: " ({0} left)", zh: "（剩余 {0}）", ko: "(남음 {0})"},
    done: {ja: "✅ ダウンロード済み", en: "✅ Downloaded", zh: "✅ 已下载", ko: "✅ 다운로드됨"},
    save: {ja: "📥 保存", en: "📥 Save", zh: "📥 保存", ko: "📥 저장"},
    cont: {ja: "📥 つづき", en: "📥 Resume", zh: "📥 继续", ko: "📥 이어서"},
    saving: {ja: "保存中… {0} / {1}", en: "Saving… {0} / {1}", zh: "保存中… {0} / {1}", ko: "저장 중… {0} / {1}"},
    quota: {ja: "端末の 空きが たりません。", en: "Not enough free space on this device.", zh: "设备空间不足。", ko: "기기 저장 공간이 부족해요."},
    failN: {ja: "保存できなかったものが {0} 件。もう一度 押してください。", en: "{0} files could not be saved. Tap again to retry.", zh: "有 {0} 个文件未能保存。请再点一次。", ko: "{0}개를 저장하지 못했어요. 다시 눌러 주세요."},
    noFiles: {ja: "保存できる ファイルが 見つかりませんでした。", en: "No files to save were found.", zh: "没有可保存的文件。", ko: "저장할 파일이 없어요."},
    listFail: {ja: "いま 一覧を 読めません（ネットを 確認してください）。", en: "Cannot load the list now (check your network).", zh: "暂时无法读取列表（请检查网络）。", ko: "지금은 목록을 불러올 수 없어요(네트워크를 확인해 주세요)."},
    notice: {ja: "おしらせ", en: "Notice", zh: "通知", ko: "공지"},
    notReady: {ja: "いまは つかえません（ページを 読みこみなおしてください）。", en: "Not available now (please reload the page).", zh: "暂时无法使用（请重新加载页面）。", ko: "지금은 사용할 수 없어요(페이지를 새로 불러와 주세요)."},
    cardDl: {ja: "✅ ダウンロード済み", en: "✅ Downloaded", zh: "✅ 已下载", ko: "✅ 다운로드됨"}
  };
  function tx(k){
    var o = TX[k], s = o ? (o[LANG] || o.en || o.ja) : k, a = arguments;
    for(var i = 1; i < a.length; i++) s = s.split("{" + (i - 1) + "}").join(String(a[i]));
    return s;
  }
  var T = {
    get upd(){ return tx("upd"); }, get updGo(){ return tx("go"); }, get open(){ return tx("open"); }, get later(){ return tx("later"); }, get updHint(){ return tx("updHint"); },
    get pad(){ return tx("pad"); }, get padOff(){ return tx("padOff"); }
  };

  function ls(k, v){ try{ if(v === undefined) return localStorage.getItem(k); if(v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(_e){} return null; }
  function jget(k, d){ try{ var o = JSON.parse(ls(k) || "null"); return o == null ? d : o; }catch(_e){ return d; } }
  function el(tag, css, text){ var e = document.createElement(tag); if(css) e.style.cssText = css; if(text != null) e.textContent = text; return e; }
  function ready(fn){ if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn, {once: true}); else fn(); }

  // ---------- GAS の つなぎ ----------
  var cfgP = null;
  function config(){
    if(cfgP) return cfgP;
    var c = jget("arepwa.cfg", null);
    if(c && c.t && Date.now() - c.t < 6 * 3600 * 1000 && typeof c.url === "string") return (cfgP = Promise.resolve(c));
    cfgP = fetch(CONFIG, {cache: "no-cache"}).then(function(r){ if(!r.ok) throw new Error("cfg"); return r.json(); }).then(function(j){
      var u = j && typeof j.url === "string" && /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(j.url) ? j.url : "";
      var o = {url: u, t: Date.now()}; ls("arepwa.cfg", JSON.stringify(o)); return o;
    }).catch(function(){ return c && typeof c.url === "string" ? c : {url: "", t: 0}; });
    return cfgP;
  }
  function url(){ return config().then(function(c){ return c.url || ""; }); }
  function gas(body){
    return url().then(function(u){
      if(!u) throw new Error("nourl");
      return fetch(u, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify(Object.assign({action: "pwa"}, body))});
    }).then(function(r){ return r.json(); });
  }
  function notice(force){
    var c = jget("arepwa.notice", null);
    if(!force && c && c.t && Date.now() - c.t < 30 * 60 * 1000 && c.d) return Promise.resolve(c.d);
    return url().then(function(u){
      if(!u) return null;
      return fetch(u + "?action=pwa&op=notice", {cache: "no-store"}).then(function(r){ return r.json(); }).then(function(j){
        if(j && j.ok){ ls("arepwa.notice", JSON.stringify({t: Date.now(), d: j})); return j; }
        return c && c.d ? c.d : null;
      });
    }).catch(function(){ return c && c.d ? c.d : null; });
  }

  // ---------- 帯・ボタン ----------
  var BASE = "position:fixed;left:50%;transform:translateX(-50%);z-index:2147483000;max-width:min(94vw,520px);box-sizing:border-box;font:600 13px/1.45 system-ui,-apple-system,'Hiragino Kaku Gothic ProN',Meiryo,sans-serif;border-radius:14px;box-shadow:0 4px 18px rgba(0,0,0,.35);";
  function bar(id){ var o = document.getElementById(id); if(o) o.remove(); var b = el("div", BASE); b.id = id; b.setAttribute("role", "status"); document.body.appendChild(b); return b; }
  function mkbtn(t, fn, bg){ var b = el("button", "border:0;border-radius:999px;padding:6px 12px;margin-left:6px;font:700 12px system-ui,sans-serif;cursor:pointer;color:#fff;background:" + (bg || "#3d5afe"), t); b.type = "button"; b.addEventListener("click", fn); return b; }

  function showNotice(n){
    if(!SHOW || !n || !document.body) return;
    var seen = jget("arepwa.seen", []), list = (n.items || []).filter(function(x){ return (x.app === "all" || x.app === APP) && seen.indexOf(x.id) < 0; });
    if(!list.length) return;
    var x = list[0], b = bar("arePwaNotice");
    b.style.cssText += "bottom:max(14px,env(safe-area-inset-bottom));background:#fff8e1;color:#3b2a00;border:1px solid #ffc107;padding:10px 12px;";
    var t = el("div", "font-weight:800;margin-bottom:2px", "📢 " + (x.title || tx("notice"))); b.appendChild(t);
    if(x.body) b.appendChild(el("div", "font-weight:500;white-space:pre-wrap;word-break:break-word", x.body));
    var row = el("div", "text-align:right;margin-top:6px");
    function done(){ seen.push(x.id); ls("arepwa.seen", JSON.stringify(seen.slice(-100))); b.remove(); }
    if(x.url) row.appendChild(mkbtn(T.open, function(){ try{ window.open(x.url, "_blank", "noopener"); }catch(_e){} done(); }));
    row.appendChild(mkbtn(tx("close"), done, "#6d4c41"));
    b.appendChild(row);
  }

  // チャット用：更新データが あるとき。「更新する／あとで」の 帯は 出さず、右上の 更新ボタンを 押すように 知らせる（ボタンも 光らせる）
  function updateHint(){
    if(!document.body) return;
    var ids = ["refreshRoomsButton", "refreshUsersButton", "postsRefresh"];
    if(!document.getElementById("arePwaHintCss")){
      var st = document.createElement("style"); st.id = "arePwaHintCss";
      st.textContent = "@keyframes arePwaHint{0%,100%{box-shadow:0 0 0 0 rgba(255,213,74,.9)}50%{box-shadow:0 0 0 6px rgba(255,213,74,0)}}.are-upd-hint{outline:2px solid #ffd54a !important;outline-offset:2px;animation:arePwaHint 1.4s ease-in-out infinite}@media (prefers-reduced-motion:reduce){.are-upd-hint{animation:none}}";
      document.head.appendChild(st);
    }
    ids.forEach(function(id){ var e = document.getElementById(id); if(e) e.classList.add("are-upd-hint"); });
    var b = bar("arePwaUpd");
    b.style.cssText += "top:max(10px,env(safe-area-inset-top));background:#10162e;color:#fff;border:1px solid #ffd54a;padding:9px 14px;max-width:min(92vw,520px);text-align:center;line-height:1.5;font:700 13px system-ui,-apple-system,'Hiragino Sans','Noto Sans JP',sans-serif;";
    b.textContent = T.updHint;
    b.style.cursor = "pointer"; b.addEventListener("click", function(){ b.remove(); });   // さわると きえる（更新ボタンの 光は のこる）
  }
  if(APP === "chat") window.arePwaHint = updateHint;
  function updatePill(msg){
    if(!SHOW || !document.body) return;
    var old2 = document.getElementById("swUpdBar"); if(old2) old2.remove();
    if(APP === "chat"){ updateHint(); return; }      // チャット：ボタンつきの 帯は 出さず、「右上の 更新ボタンを 押してください」と 知らせるだけ（2026-12-07）
    var b = bar("arePwaUpd");
    b.style.cssText += "top:max(10px,env(safe-area-inset-top));background:#10162e;color:#fff;border:1px solid #6b7cff;padding:8px 10px;display:flex;align-items:center;gap:4px;";
    b.appendChild(el("span", "", msg || T.upd));
    b.appendChild(mkbtn(T.updGo, doUpdate));
    b.appendChild(mkbtn(T.later, function(){ b.remove(); }, "#37405f"));
  }
  // sw-update.js（「新しい版があります」の下の帯）は、この上の帯が ある ページでは 出さず、こちらに まとめる（2つ出ないように）
  if(SHOW) window.arePwaUpdate = function(){ updatePill(T.upd); };
  // 「更新する」を押した瞬間（＝利用者の操作）に、音が マナーモード・消音でも 鳴るように 準備する（2026-12-06）
  //  ・iPhone／iPad（Safari）：音を「再生」あつかいに（navigator.audioSession）→ 消音スイッチでも アプリの音が 出る（OSの設定そのものは かえられません）
  //  ・パソコン／スマホ：音の出口を ひらく（操作のあとでないと 鳴らせないため）
  //  ・Android アプリ：「おやすみモード」の許可が あれば、鳴る間だけ マナーモードを 解除して 最大音量に／許可が まだなら 許可の画面を ひらく
  window.areSoundGrant = function(){
    try{ if(navigator.audioSession) navigator.audioSession.type = "playback"; }catch(_e){}
    try{ var A = window.AudioContext || window.webkitAudioContext; if(A){ var c = new A(); if(c.resume) c.resume(); var o = c.createOscillator(), g = c.createGain(); g.gain.value = 0.0001; o.connect(g); g.connect(c.destination); o.start(); setTimeout(function(){ try{ o.stop(); c.close(); }catch(_e){} }, 300); } }catch(_e){}
    try{ var a = window.AREAndroid; if(a){ if(a.canForceUnmute && a.canForceUnmute()) a.forceUnmuteNow(); else if(a.requestDndAccess) a.requestDndAccess(); } }catch(_e){}
  };
  // 更新ボタン＝パソコンの Shift+Ctrl+R と同じ（2026-12-09）
  //  ① 控え（キャッシュ）を ぜんぶ消す　② サービスワーカーを やめる　③ ブラウザの保管分（HTTPキャッシュ）も 使わず、ページと 固定名の JS・CSS を 取り直す　④ 読みこみなおす
  //  ※ ?v=（ハッシュ）つきの ファイルは 中身が かわれば 名前が かわるので、取り直さなくても 古いものは 使われない
  window.areHardReload = function(){
    if(window.__areHardGo) return window.__areHardGo;
    var done = false, finish = function(){ if(done) return; done = true; try{ location.reload(); }catch(_e){} };
    window.__areHardGo = (async function(){
      try{ if(window.caches){ var ks = await caches.keys(); await Promise.all(ks.map(function(k){ return caches.delete(k); })); } }catch(_e){}
      try{ if(navigator.serviceWorker){ var rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map(function(r){ return r.unregister(); })); } }catch(_e){}
      try{
        var urls = [location.href];
        document.querySelectorAll('script[src],link[rel="stylesheet"][href]').forEach(function(n){
          var u = n.src || n.href; try{ var x = new URL(u, location.href); if(x.origin === location.origin && !/[?&]v=/.test(x.search) && urls.indexOf(x.href) < 0) urls.push(x.href); }catch(_e){}
        });
        await Promise.race([Promise.all(urls.map(function(u){ return fetch(u, {cache: "reload"}).catch(function(){ return 0; }); })), new Promise(function(r){ setTimeout(r, 8000); })]);
      }catch(_e){}
      finish();
    })();
    setTimeout(finish, 12000);
    return window.__areHardGo;
  };
  function doUpdate(){
    try{ if(window.areSoundGrant) window.areSoundGrant(); }catch(_e){}
    try{ var w = window.__swWaitingReg && window.__swWaitingReg.waiting; if(w) w.postMessage({type: "SKIP_WAITING"}); }catch(_e){}
    // いまの版の番号をおぼえてから（最大1.5秒）、強制の読みこみなおし（Shift+Ctrl+R と同じ）
    var mem = notice(true).then(function(n){ if(n && n.ver) ls("arepwa.ver." + APP, String(n.ver[APP] || "")); }).catch(function(){});
    Promise.race([mem, new Promise(function(r){ setTimeout(r, 1500); })]).then(function(){ window.areHardReload(); });
  }
  function checkVersion(n){
    if(!n || !n.ver) return;
    var cur = String(n.ver[APP] || ""), mine = ls("arepwa.ver." + APP);
    if(mine === null){ ls("arepwa.ver." + APP, cur); return; }       // はじめて：しずかに 覚えるだけ
    if(cur && cur !== mine) updatePill(T.upd);
  }
  // あたらしい サービスワーカーが 入ったとき（ページを 開いたまま 新しい版に かわったとき）
  if("serviceWorker" in navigator){
    var had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", function(){ if(had) ready(function(){ updatePill(tx("updNew")); }); had = true; });
  }

  // ---------- ゲームパッド・横向き（game）----------
  function padToast(msg){
    if(APP !== "game" || !document.body) return;
    var b = document.getElementById("arePwaPad"); if(b) b.remove();
    b = el("div", BASE + "top:max(8px,env(safe-area-inset-top));background:rgba(16,22,46,.92);color:#fff;border:1px solid #6b7cff;padding:6px 12px;pointer-events:none;", msg);
    b.id = "arePwaPad"; b.setAttribute("role", "status"); document.body.appendChild(b);
    clearTimeout(padToast.t); padToast.t = setTimeout(function(){ try{ b.remove(); }catch(_e){} }, 3200);
  }
  function padCount(){ try{ var g = navigator.getGamepads ? navigator.getGamepads() : []; var n = 0; for(var i = 0; i < g.length; i++) if(g[i] && g[i].connected) n++; return n; }catch(_e){ return 0; } }
  if(APP === "game"){
    window.addEventListener("gamepadconnected", function(e){ ready(function(){ padToast(T.pad + (e && e.gamepad && e.gamepad.id ? "（" + String(e.gamepad.id).replace(/\s*\(.*$/, "").slice(0, 28) + "）" : "")); }); });
    window.addEventListener("gamepaddisconnected", function(){ ready(function(){ padToast(T.padOff); }); });
    ready(function(){ if(padCount()) padToast(T.pad); });
    // アプリ（全画面・ホーム画面）として ひらいた ゲーム本体は 横向きに。入口・ヘルプは そのまま
    var inApp = false; try{ inApp = matchMedia("(display-mode: fullscreen)").matches || matchMedia("(display-mode: standalone)").matches; }catch(_e){}
    if(inApp && /\/(game\d*|dream-frontier|daifugo)\//.test(location.pathname) && !/(help|guide)/.test(location.pathname) && screen.orientation && screen.orientation.lock){
      var lock = function(){ try{ screen.orientation.lock("landscape").catch(function(){}); }catch(_e){} };
      window.addEventListener("pointerdown", lock, {once: true}); window.addEventListener("keydown", lock, {once: true});
    }
  }

  // ---------- ゲーム入口の 道具（game・入口ページだけ）----------
  function sheet(title){
    var old = document.getElementById("arePwaSheet"); if(old) old.remove();
    var bg = el("div", "position:fixed;inset:0;z-index:2147483002;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box");
    bg.id = "arePwaSheet";
    var box = el("div", "background:#10162e;color:#fff;border:1px solid #6b7cff;border-radius:16px;width:min(96vw,480px);max-height:88vh;overflow:auto;padding:14px 14px 16px;box-sizing:border-box;font:500 14px/1.55 system-ui,-apple-system,'Hiragino Kaku Gothic ProN',Meiryo,sans-serif");
    box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
    var h = el("div", "font-weight:800;font-size:16px;margin-bottom:8px", title);
    var x = mkbtn(tx("xclose"), function(){ bg.remove(); }, "#37405f"); x.style.cssText += ";float:right;margin:0";
    box.appendChild(x); box.appendChild(h); bg.appendChild(box);
    bg.addEventListener("click", function(e){ if(e.target === bg) bg.remove(); });
    document.body.appendChild(bg);
    return box;
  }
  function bigbtn(t, fn, bg){ var b = mkbtn(t, fn, bg); b.style.cssText += ";display:block;width:100%;margin:8px 0 0;padding:11px;border-radius:12px;font-size:14px"; return b; }

  // ---- ☁ セーブの バックアップ（合言葉）----
  var ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";           // まぎらわしい文字（0 O 1 I）を ぬいた 32文字
  function newPass(){
    var a = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(a);
    var s = ""; for(var i = 0; i < 16; i++){ s += ALPHA.charAt(a[i] & 31); if(i % 4 === 3 && i < 15) s += "-"; }
    return s;
  }
  function collect(){
    var S = window.AREDataSync; if(!S || !S.inScope) throw new Error(tx("notReady"));
    var o = {}, n = 0;
    for(var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); if(S.inScope(k)){ var v = ls(k); if(v !== null){ o[k] = v; n++; } } }
    return {obj: o, n: n};
  }
  function fmt(t){ var d = new Date(t); return d.getFullYear() + "/" + (d.getMonth() + 1) + "/" + d.getDate() + " " + d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0"); }
  function openBackup(){
    var box = sheet(tx("bkTitle"));
    box.appendChild(el("div", "font-size:12.5px;opacity:.9", tx("bkIntro")));
    var inp = el("input", "width:100%;box-sizing:border-box;margin-top:10px;padding:11px;border-radius:10px;border:1px solid #6b7cff;background:#0a1030;color:#fff;font:700 16px ui-monospace,monospace;letter-spacing:1px");
    inp.type = "text"; inp.id = "arePwaPass"; inp.placeholder = tx("passPh"); inp.autocomplete = "off"; inp.spellcheck = false; inp.setAttribute("autocapitalize", "characters");
    var out = el("div", "margin-top:10px;min-height:1.5em;font-size:13px;white-space:pre-wrap;word-break:break-word"); out.id = "arePwaOut"; out.setAttribute("role", "status");
    function pass(){ var p = inp.value.trim(); if(p.length < 10){ out.textContent = tx("passShort"); return null; } return p; }
    box.appendChild(inp);
    box.appendChild(bigbtn(tx("mkPass"), function(){ inp.value = newPass(); out.textContent = tx("passMemo"); }, "#37405f"));
    box.appendChild(bigbtn(tx("put"), function(){
      var p = pass(); if(!p) return; var c;
      try{ c = collect(); }catch(e){ out.textContent = e.message; return; }
      if(!c.n){ out.textContent = tx("noSave"); return; }
      out.textContent = tx("putting");
      gas({op: "save_put", app: "game", pass: p, v: JSON.stringify(c.obj)}).then(function(j){
        if(j && j.ok){ ls("arepwa.bk", String(j.t)); out.textContent = tx("putOk", c.n, fmt(j.t)); }
        else out.textContent = (j && j.message) || tx("putFail");
      }).catch(function(e){ out.textContent = e && e.message === "nourl" ? tx("noUrl") : tx("netFail"); });
    }));
    box.appendChild(bigbtn(tx("get"), function(){
      var p = pass(); if(!p) return;
      out.textContent = tx("finding");
      gas({op: "save_get", app: "game", pass: p}).then(function(j){
        if(!j || !j.ok){ out.textContent = (j && j.message) || tx("getFail"); return; }
        if(!j.found){ out.textContent = tx("notFound"); return; }
        var data; try{ data = JSON.parse(j.v); }catch(_e){ out.textContent = tx("broken"); return; }
        var keys = Object.keys(data).filter(function(k){ return window.AREDataSync && AREDataSync.inScope(k) && typeof data[k] === "string"; });
        out.textContent = tx("found", fmt(j.t), keys.length);
        var go = bigbtn(tx("overwrite"), function(){
          go.disabled = true;
          try{ keys.forEach(function(k){ localStorage.setItem(k, data[k]); }); out.textContent = tx("restored"); setTimeout(function(){ location.reload(); }, 900); }
          catch(_e){ out.textContent = tx("restoreFail"); go.disabled = false; }
        }, "#c62828");
        go.id = "arePwaRestoreGo"; box.appendChild(go);
      }).catch(function(e){ out.textContent = e && e.message === "nourl" ? tx("noUrl") : tx("netFail"); });
    }, "#00897b"));
    var last = ls("arepwa.bk"); if(last) box.appendChild(el("div", "margin-top:8px;font-size:12px;opacity:.8", tx("lastBk", fmt(Number(last)))));
    box.appendChild(out);
    url().then(function(u){ if(!u) out.textContent = tx("noUrl"); });
  }

  // ---- 📥 ゲームごとの ダウンロード（オフライン）----
  var off = {data: null, set: null};
  function loadOff(){
    return fetch(ROOT + "precache.json", {cache: "no-cache"}).then(function(r){ if(!r.ok) throw new Error("list"); return r.json(); }).then(function(d){ off.data = d; return refreshSet(); });
  }
  function refreshSet(){
    if(!("caches" in window)) return Promise.resolve();
    return caches.open("are-media").then(function(c){ return c.keys(); }).then(function(ks){ off.set = {}; ks.forEach(function(r){ off.set[r.url] = 1; }); });
  }
  function folderFiles(folder){
    var d = off.data, files = [];
    ["image", "audio"].forEach(function(k){ (d[k] || []).forEach(function(p){ if(folder === "" ? p.indexOf("/") < 0 || /^thumbs\//.test(p) : p.lastIndexOf(folder + "/", 0) === 0) files.push(new URL(p, ROOT).href); }); });
    return files;
  }
  function folderState(folder){
    var fs = folderFiles(folder), have = 0; if(off.set) fs.forEach(function(u){ if(off.set[u]) have++; });
    return {total: fs.length, have: have, files: fs};
  }
  function games(){
    var d = window.AREGamesData && AREGamesData.games || [], map = {}, order = [];
    d.forEach(function(g){ if(g.ext || !g.folder) return; if(!map[g.folder]){ map[g.folder] = []; order.push(g.folder); } map[g.folder].push((g.name && (g.name[LANG] || g.name.ja || g.name.en)) || g.folder); });
    return {map: map, order: order};
  }
  function markCards(){
    if(!off.data || !window.AREGamesData) return;
    var byId = {}; (AREGamesData.games || []).forEach(function(g){ byId[g.id] = g; });
    [].forEach.call(document.querySelectorAll("#grid .card[data-id]"), function(c){
      var g = byId[c.getAttribute("data-id")], cover = c.querySelector(".cover"); if(!g || !cover || !g.folder) return;
      var st = folderState(g.folder), m = cover.querySelector(".arepwa-dl");
      if(!st.total || st.have < st.total){ if(m) m.remove(); return; }
      if(!m){ m = el("span", "position:absolute;left:6px;bottom:6px;z-index:3;background:rgba(0,150,100,.92);color:#fff;border-radius:999px;padding:2px 9px;font:700 11px system-ui,sans-serif;pointer-events:none", tx("cardDl")); m.className = "arepwa-dl"; if(getComputedStyle(cover).position === "static") cover.style.position = "relative"; cover.appendChild(m); }
    });
  }
  function dlFolder(folder, row, label){
    var st = folderState(folder), todo = st.files.filter(function(u){ return !(off.set && off.set[u]); });
    var btn = row.querySelector("button"), msg = row.querySelector(".st");
    if(!todo.length){ msg.textContent = tx("done"); return Promise.resolve(); }
    try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persist(); }catch(_e){}
    btn.disabled = true; var done = 0, fail = 0, k = 0, quota = false;
    return caches.open("are-media").then(function(c){
      function worker(){
        if(k >= todo.length || quota) return Promise.resolve();
        var u = todo[k++];
        return fetch(u).then(function(r){ if(r && r.status === 200) return c.put(u, r).then(function(){ off.set[u] = 1; }); fail++; }).catch(function(e){ fail++; if(e && e.name === "QuotaExceededError") quota = true; })
          .then(function(){ done++; msg.textContent = tx("saving", done, todo.length); return worker(); });
      }
      return Promise.all([worker(), worker(), worker()]);
    }).then(function(){
      btn.disabled = false;
      var s2 = folderState(folder);
      msg.textContent = quota ? tx("quota") : s2.have >= s2.total ? tx("done") : tx("failN", s2.total - s2.have);
      btn.textContent = s2.have >= s2.total ? "✓" : tx("cont");
      markCards();
    });
  }
  function openDownloads(){
    var box = sheet(tx("dlTitle"));
    box.appendChild(el("div", "font-size:12.5px;opacity:.9", tx("dlIntro")));
    var list = el("div", "margin-top:8px"); box.appendChild(list); list.textContent = tx("loading");
    loadOff().then(function(){
      list.textContent = "";
      var g = games(), rows = [{folder: "", name: tx("hubImg")}].concat(g.order.map(function(f){ return {folder: f, name: g.map[f].join(" / ")}; }));
      rows.forEach(function(r){
        var st = folderState(r.folder); if(!st.total) return;
        var row = el("div", "border-top:1px solid #2b3560;padding:9px 0;display:flex;align-items:center;gap:8px");
        var left = el("div", "flex:1;min-width:0"); left.appendChild(el("div", "font-weight:700;word-break:break-word", r.name));
        var s = el("div", "font-size:12px;opacity:.85"); s.className = "st"; s.textContent = st.have >= st.total ? tx("done") : tx("files", st.total) + (st.have ? tx("remain", st.total - st.have) : "");
        left.appendChild(s); row.appendChild(left);
        var b = mkbtn(st.have >= st.total ? "✓" : tx("save"), function(){ dlFolder(r.folder, row, r.name); }); b.style.margin = "0"; if(st.have >= st.total) b.style.background = "#00897b";
        row.appendChild(b); list.appendChild(row);
      });
      if(!list.children.length) list.textContent = tx("noFiles");
    }).catch(function(){ list.textContent = tx("listFail"); });
  }

  function hubTools(){
    var rec = document.getElementById("recBtn"); if(!rec || document.getElementById("arePwaBk")) return;
    var row = rec.parentNode;
    var a = rec.cloneNode(false); a.id = "arePwaBk"; a.textContent = tx("bkBtn"); a.removeAttribute("aria-haspopup"); a.addEventListener("click", openBackup);
    var b = rec.cloneNode(false); b.id = "arePwaDl"; b.textContent = tx("dlBtn"); b.removeAttribute("aria-haspopup"); b.addEventListener("click", openDownloads);
    row.appendChild(a); row.appendChild(b); row.style.flexWrap = "wrap"; row.style.gap = row.style.gap || "8px";
    // 入口の カードに「ダウンロード済み」の しるし（ひらいた とき だけ しらべる。通信は しない）
    if("caches" in window && window.AREGamesData){
      loadOff().then(markCards).catch(function(){});
      var g = document.getElementById("grid");
      if(g && window.MutationObserver) new MutationObserver(function(){ clearTimeout(hubTools.t); hubTools.t = setTimeout(markCards, 120); }).observe(g, {childList: true});
    }
  }

  window.AREPWA = {
    app: APP, url: url, notice: notice, gas: gas, config: config,
    openBackup: openBackup, openDownloads: openDownloads, newPass: newPass, collect: collect, folderState: folderState, loadOff: loadOff, markCards: markCards,
    padCount: padCount, checkVersion: checkVersion, showNotice: showNotice, updatePill: updatePill
  };

  ready(function(){
    if(APP === "game" && (HUBPAGE || document.getElementById("recBtn"))) hubTools();
    if(SHOW){ notice(false).then(function(n){ showNotice(n); checkVersion(n); }).catch(function(){}); }
  });
})();
