"use strict";
// ===== 区分「その他」専用の厳重対策（画面側） =====
// ・サーバー側（sql/other_privacy_v1.sql）が「その他」の人の不正を見つけると my_ui_flags().virus が true になる
//   → すぐに「ウイルス画面」（virus.html?other=1）へ飛ぶ（送信もサーバー側で止まっている）。管理者が解除するまで、その画面のまま。
// ・画面から見つけた禁止操作（権限エラー・管理者用の操作・隔離されている相手への操作）も、自分の分だけサーバーに報告する。
//   誤検知が出た場合の非常口：  update private.other_guard_cfg set client_reports = false;
// ・管理者に送れる残り回数の案内、回数制限・保護モードのエラー文（4言語）
// ・ほかの区分（家庭・社員・友人）の人には、何も出ません（flags.other が null）。

const OTHER_TXT = {
    ja: { left: "管理者に送れるメッセージは、あと{n}通です", leftZero: "管理者に送れるメッセージは、上限に達しました",
        eAdmin: "管理者に送れるメッセージは5通までです。上限に達しました。", eUser: "ほかの相手には、1通までしか送れません。", eVirus: "保護モード中のため、送信できません。管理者にお問い合わせください。" },
    en: { left: "You can send {n} more message(s) to the administrator", leftZero: "You have reached the limit of messages to the administrator",
        eAdmin: "You can send up to 5 messages to the administrator. The limit has been reached.", eUser: "You can only send 1 message to other people.", eVirus: "You cannot send messages while in protected mode. Please contact the administrator." },
    zh: { left: "您还可以向管理员发送 {n} 条消息", leftZero: "向管理员发送消息的次数已达上限",
        eAdmin: "最多只能向管理员发送 5 条消息，已达上限。", eUser: "对其他人最多只能发送 1 条消息。", eVirus: "保护模式中无法发送消息。请联系管理员。" },
    ko: { left: "관리자에게 보낼 수 있는 메시지가 {n}개 남았습니다", leftZero: "관리자에게 보낼 수 있는 메시지 한도에 도달했습니다",
        eAdmin: "관리자에게는 최대 5개까지 보낼 수 있습니다. 한도에 도달했습니다.", eUser: "다른 사람에게는 1개까지만 보낼 수 있습니다.", eVirus: "보호 모드 중에는 메시지를 보낼 수 없습니다. 관리자에게 문의해 주세요." },
};
const otherSt = { hooked:false, soonT:0, reporting:false, shown:false };

function otherLang(){
    let l = "ja";
    try{ l = (typeof prefGet === "function" ? prefGet("are_lang", "ja") : "ja") || "ja"; }catch(_e){}
    return OTHER_TXT[l] ? l : "ja";
}
function otherT(){ return OTHER_TXT[otherLang()]; }

/** 「その他」の人か（管理者・システムは含まない。サーバーが flags.other を返した人だけ） */
function otherActive(){
    const f = typeof segSt === "object" && segSt ? segSt.flags : null;
    return !!(f && f.other && !f.is_admin && typeof state === "object" && state && state.user);
}

function otherErrText(message){
    const t = otherT(), m = String(message || "");
    if(/other_limit_admin/.test(m)) return t.eAdmin;
    if(/other_limit_user/.test(m)) return t.eUser;
    if(/virus_locked/.test(m)) return t.eVirus;
    return "";
}

function otherCss(){
    if(document.getElementById("otherCss")) return;
    const s = document.createElement("style"); s.id = "otherCss";
    s.textContent = "#otherLimitNote{margin:8px 0;padding:8px 12px;border-radius:12px;font-size:13px;font-weight:700;text-align:center;background:rgba(120,120,120,.14)}";
    document.head.appendChild(s);
}

function otherMk(tag, cls, text){
    const n = document.createElement(tag); if(cls) n.className = cls; if(text != null) n.textContent = text; return n;
}

/** ウイルス画面（virus.html）へ飛ぶ。画面そのものは virus.html / virus.js / virus.css（NGワードのおしおき画面と共通） */
function otherGoVirus(){
    if(otherSt.shown) return;
    if(typeof virusNeverFor === "function" && virusNeverFor()) return;   // 管理者・家族は、ぜったいに ウイルス画面へ行かない
    otherSt.shown = true;
    try{ location.replace("./virus.html?other=1"); }catch(_e){ location.href = "./virus.html?other=1"; }
}

// ---------- 区分「その他」：言葉づかい・管理者をあおる・下ネタ（超きびしい判定。1回でも ウイルス画面）----------
// ・「その他」の人が送ろうとした文字（入力欄の Enter／ボタン／フォーム送信の直前。chat-ng.js の ngGuardEvent から呼ばれる）に、
//   ①乱暴な言葉づかい ②管理者をあおる言い方 ③下ネタ が 1つでも 入っていたら、送信を止めて、入力を消し、
//   サーバーに「tamper:lang_◯◯」と報告（→ サーバーが保護モードのフラグを立てる）し、すぐ ウイルス画面（virus.html?other=1）へ。
//   解除は管理者だけ。管理者・家族・社員・友達には ぜったいに はたらかない（otherActive() が true の人だけ）。
// ・ふつうの文（「〜ばかり」「ですしね」「考えろ」など）を まちがって止めないよう、ことばの形で見ている。
const OTHER_BAD = {
    // 乱暴な言葉づかい（ひらがなにそろえて、記号・空白を取って調べる。「ばかり」「ください」などを まちがえないよう、ことばの形で）
    rude: ["ばか","ばーか","ばあか","馬鹿","あほ","アホ","まぬけ","間抜け","ぼけなす","ボケ老人","くそが","くそやろう","くそ野郎","くそっ","くそー","くそみたい","くそばか","くそったれ","くそがき","くそぼけ","くそだ","くそじじい","くそばばあ","くそくらえ","糞","くたばれ","死ね","しねよ","しねや","しねぇ","しねー","しねばいい","しんでしまえ","死んでしまえ","ころす","殺す","ころしてやる","殺してやる","ぶっころ","ぶっ殺","うざい","うざっ","うぜえ","うぜー","うぜぇ","きもい","きもっ","きしょい","きしょっ","きめえ","きめぇ","むかつく","ムカつく","むかっ","だまれ","黙れ","だまっとけ","うるさい","うるせえ","うるせー","うるせぇ","やかましい","ふざけるな","ふざけんな","ふざけてる","ふざけやがって","ちくしょう","畜生","てめえ","てめぇ","てめー","きさま","貴様","お前","おまえ","野郎","消えろ","きえろ","失せろ","うせろ","でていけ","出ていけ","出てけ","かすやろう","くずやろう","くずにんげん","人間のくず","ごみくず","ゴミ人間","ごみにんげん","ぶすが","ぶすやろう","ブス","でぶ","デブ","はげやろう","はげおやじ","ハゲ親父","無能","やくたたず","役立たず","ぽんこつ","ポンコツ","雑魚","ざーこ","最低","大嫌い","だいきらい","あっちいけ","あっち行け","どっかいけ","ばかやろう","あたまおかしい","頭おかしい","いかれてる","ぶっとばす","ぶっ飛ばす","しばく","どついたる","ぶんなぐ","殴る","なぐる","はらたつ","腹立つ"],
    // 管理者をあおる・けんかを売る言い方
    admin: ["かかってこい","かかってきな","やれるもんなら","やれるものなら","やってみろ","どうせ見てる","どうせみてる","見てるんでしょ","みてるんでしょ","見てんだろ","みてんだろ","びびってる","ビビってる","にげるな","逃げるな","逃げんな","にげんな","ざまあ","ざまぁ","ざまみろ","ざまーみろ","けんかうって","喧嘩売","けんか売","権力を振りかざ","けんりょくをふりかざ","独裁","どくさい","管理者のくせに","管理者ごとき","管理者なんて","管理者って無能","管理人のくせに","管理人ごとき","運営のくせに","運営ごとき","運営なんて","坂井のくせに","主人公のくせに","主人公なんて","主人公ごとき","しょせん管理者","どうせ管理者","所詮管理者","やめちまえ","辞めちまえ","辞めろ","くびにしろ","クビにしろ","くびだ","クビだ","煽り","煽る","煽って","挑発","ちょうはつ","つぶしてやる","潰してやる","さらしてやる","晒してやる","訴えてやる","通報してやる","つうほうしてやる","ばらしてやる","バラしてやる","ぶっこわ","ぶっ壊","こわしてやる","壊してやる","ハッキングしてやる","のっとってやる","乗っ取ってやる","ddos","banしてみろ","BANしてみろ","BANできる","banできる","けせるもんなら","消せるもんなら","消せるものなら","アカウント消せ","できるもんなら","できるものなら","できるならやってみ","やってみせろ","見せてみろ"],
    // 下ネタ
    sexual: ["ちんこ","ちんちん","おちんちん","ちんぽ","ちんぽこ","おちんぽ","まんこ","おまんこ","まんまん","おっぱい","ぱいぱい","ぱいおつ","ちくび","乳首","乳房","巨乳","貧乳","うんこ","うんち","おしっこ","おなら","ぷりけつ","けつあな","ケツ穴","けつげ","おなにー","おなにぃ","おなぬー","しこしこ","せっくす","えっち","えろい","えろどうが","えろ動画","えろほん","えろ本","えろがぞう","えろ画像","えろまんが","えろ漫画","えろげ","スケベ","すけべ","むらむら","ぼっき","勃起","射精","ふぇらちお","いんらん","淫乱","陰茎","陰部","陰毛","処女喪失","しょじょそうしつ","童貞","早漏","包茎","ぱんつみせ","パンツ見せ","ぱんちら","パンチラ","ぶらじゃー見せ","ブラジャー見せ","全裸","ぜんら","ヌード写真","ヌード画像","ぬーど写真","風俗店","痴漢","痴女","援交","援助交際","いやらしい","いやらしー","変態","ふぇちずむ","フェチ","ぱふぱふ","パフパフ","おしりぺんぺん","お尻ぺんぺん","ひとばんいっしょ","一晩一緒","ちゅーしよ","キスしよ","きすしよ","だきしめたい","抱きしめたい","だかせて","抱かせて","裸見せ","はだかみせ","おふろいっしょ","お風呂一緒","おふろはいろ","お風呂入ろ","下着見せ","しもねた","下ネタ"],
    // 英語（まえうしろが 文字でない形だけ）。中国語・韓国語は 文字のまま
    en: ["fuck","fucking","fucker","shit","bitch","asshole","bastard","idiot","stupid","dumb","moron","loser","crap","damn","wtf","stfu","shut up","kill you","go die","die","suck","sucks","hate you","sex","porn","dick","pussy","boob","boobs","nude","naked","horny","slut","whore","cum","cock","ass","jerk","hell"],
    zhko: ["傻逼","傻b","操你","他妈","他媽","妈的","媽的","滚蛋","滾蛋","去死","白痴","混蛋","王八蛋","色情","鸡巴","雞巴","小穴","做爱","做愛","奶子","씨발","시발","병신","개새끼","꺼져","죽어","미친놈","미친","섹스","좆","야동","꼴려","바보","닥쳐"]
};
// まちがって止めない ことば（先に取りのぞいてから調べる）
const OTHER_ALLOW = ["ばかり","ばかげ","ばかす","ばかされ","ばかんす","ばかうけ","ぼかし","ぼけっと","ぼけて","ぼけた","おくそく","しねま","ですしね","ますしね","でしょしね","だしね","最低限","さいていげん","最低気温","最低価格","最低賃金","さいていきおん","さいていちんぎん","処女作","しょじょさく","処女航海","処女地","おなかいっぱい","えろーる","ごみばこ","ごみ箱","うるさいほど"];
const OTHER_HIRA = (s) => String(s || "").replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
function otherNorm(s){ return OTHER_HIRA(String(s || "").normalize("NFKC").toLowerCase()).replace(/[^\p{L}\p{N}]/gu, ""); }
const otherRx = {ready:false, jp:[], en:[], raw:[]};
function otherPrepare(){
    if(otherRx.ready) return; otherRx.ready = true;
    const seen = new Set();
    ["rude","admin","sexual"].forEach((cat) => OTHER_BAD[cat].forEach((w) => { const n = otherNorm(w); if(n && !seen.has(cat + n)){ seen.add(cat + n); otherRx.jp.push({cat, w:n}); } }));
    otherRx.allow = OTHER_ALLOW.map(otherNorm).filter(Boolean).sort((a, b) => b.length - a.length);
    OTHER_BAD.en.forEach((w) => {
        const sexual = /^(sex|porn|dick|pussy|boobs?|nude|naked|horny|slut|whore|cum|cock)$/.test(w);
        const body = w.split(" ").map((word) => word.split("").map((ch) => ch.replace(/[^a-z]/g, "\\$&")).join("[ _\\-.*]*")).join("[ _\\-.]+");
        otherRx.en.push({cat: sexual ? "sexual" : "rude", rx: new RegExp("(^|[^a-z])" + body + "($|[^a-z])")});
    });
    OTHER_BAD.zhko.forEach((w) => { const n = String(w).normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""); if(n) otherRx.jp.push({cat:"rude", w:n}); });
}
/** 文字に、ひっかかる言葉があるか。あれば カテゴリ（rude / admin / sexual）を返す。なければ null */
function otherStrictCheck(text){
    if(!text) return null;
    otherPrepare();
    let n = otherNorm(text);
    otherRx.allow.forEach((a) => { if(n.includes(a)) n = n.split(a).join(""); });
    for(const x of otherRx.jp){ if(n.includes(x.w)) return x.cat; }
    const lower = String(text).normalize("NFKC").toLowerCase();
    for(const x of otherRx.en){ if(x.rx.test(lower)) return x.cat; }
    if(/エロ(い|画像|動画|本|漫画|ゲ|サイト|話|ネタ|トーク|いこと)|^エロ$|エロ[!！?？。.、 ]*$/.test(String(text).normalize("NFKC"))) return "sexual";   // カタカナの「エロ」（「考えろ」を まちがえないよう、ひらがなには しない）
    return null;
}
function otherStrictFind(fields){
    for(const f of fields){
        const v = String(f.value || "");
        let cat = otherStrictCheck(v);
        if(!cat){ try{ if(typeof ngCheck === "function" && ngCheck(v)) cat = "ng"; }catch(_e){} }   // NGワードも「その他」の人は 1回で ウイルス画面
        if(cat) return {field:f, cat, text:v};
    }
    return null;
}
/** ひっかかった：入力を消す → サーバーに報告 → ウイルス画面へ（管理者が解除するまで） */
async function otherStrictPenalty(hit){
    try{ hit.field.value = ""; hit.field.dispatchEvent(new Event("input", {bubbles:true})); }catch(_e){}
    try{ await otherReport("tamper:lang_" + String(hit.cat).replace(/[^a-z]/g, "").slice(0, 12)); }catch(_e){}
    otherGoVirus();   // 報告が通らなくても 画面は すぐ ウイルス画面へ（サーバーのフラグが立っていなければ、画面がチャットへ もどす）
}

/** 管理者へ送れる残り回数の案内（「その他」の人だけ） */
function otherPaintLimit(){
    const f = segSt && segSt.flags;
    let note = document.getElementById("otherLimitNote");
    if(!otherActive() || !f.other || typeof f.other.admin_left !== "number"){ if(note) note.remove(); return; }
    const pane = document.querySelector(".pane-chats"); if(!pane) return;
    otherCss();
    const t = otherT();
    if(!note){ note = otherMk("div"); note.id = "otherLimitNote"; const head = pane.querySelector(".section-heading"); if(head) head.insertAdjacentElement("afterend", note); else pane.prepend(note); }
    note.textContent = f.other.admin_left > 0 ? t.left.replace("{n}", String(f.other.admin_left)) : t.leftZero;
}

/** サーバーの答え（my_ui_flags）が分かるたびに呼ぶ */
function otherAfterFlags(){
    const f = segSt && segSt.flags;
    if(f && f.virus === true && f.other){ otherGoVirus(); return; }
    otherPaintLimit();
}

function otherSoon(){
    clearTimeout(otherSt.soonT);
    otherSt.soonT = setTimeout(async () => {
        if(!otherActive()) return;
        try{ await segLoadFlags(); otherAfterFlags(); }catch(_e){}
    }, 700);
}

function otherKind(type, path){
    const p = String(path || "").toLowerCase().replace(/[^a-z0-9_./-]/g, "").slice(0, 40);
    return type + (p ? ":" + p : "");
}

async function otherReport(kind){
    if(otherSt.reporting || !otherActive() || (segSt.flags && segSt.flags.virus)) return;
    otherSt.reporting = true;
    try{
        await requireClient().rpc("report_violation_v1", { p_kind:kind });
        await segLoadFlags(); otherAfterFlags();
    }catch(_e){ /* 報告できなくても、サーバー側の制限は効いている */ }
    otherSt.reporting = false;
}

/** 通信を見張る：①書きこみのあとはフラグを確かめ直す ②権限エラー・管理者用の操作・隔離中の相手への操作は報告する */
function otherHookFetch(){
    if(otherSt.hooked) return; otherSt.hooked = true;
    const of = window.fetch; if(typeof of !== "function") return;
    window.fetch = function(input, init){
        const p = of.apply(this, arguments);
        try{
            if(!otherActive()) return p;
            const url = String(typeof input === "string" ? input : (input && input.url) || "");
            const at = url.indexOf("/rest/v1/"); if(at < 0) return p;
            const path = url.slice(at + 9).split("?")[0];
            if(/^rpc\/(my_ui_flags|report_violation_v1)$/.test(path)) return p;
            const method = String((init && init.method) || (typeof input === "object" && input && input.method) || "GET").toUpperCase();
            p.then((res) => {
                try{
                    if(!res) return;
                    if(method !== "GET" && method !== "HEAD") otherSoon();
                    if(res.ok || res.status === 401 || res.status >= 500) return;
                    res.clone().json().then((j) => {
                        const code = String(j && j.code || ""), msg = String(j && j.message || "");
                        const isRpc = path.indexOf("rpc/") === 0;
                        if(isRpc && /admin_required|forbidden|not_allowed/.test(msg) && /^rpc\/admin_/.test(path)) otherReport(otherKind("admin_rpc", path));
                        else if(code === "42501" && method !== "GET" && method !== "HEAD") otherReport(otherKind("rls", path));
                        else if(/segment_blocked/.test(msg)) otherReport(otherKind("blocked", path));
                    }).catch(() => {});
                }catch(_e){}
            }, () => {});
        }catch(_e){}
        return p;
    };
}

function initOther(){
    otherHookFetch();
    // 言語を切りかえたら、残り回数の案内も その言語で 書きなおす
    try{ if(window.AREI18N) AREI18N.onChange(() => { try{ otherPaintLimit(); }catch(_e){} }); }catch(_e){}
    // 起動直後：前回の答え（キャッシュ）でも ウイルスフラグが立っていれば、すぐに出す
    try{ if(otherActive()) otherAfterFlags(); }catch(_e){}
}

// ---------- 管理者：ウイルス画面になっている人の一覧と解除 ----------
async function otherDecorateAdmin(client){
    let rows = [];
    try{
        const r = await client.rpc("admin_list_virus_v1");
        if(r.error) throw r.error;
        rows = r.data || [];
    }catch(_e){ return; }          // SQL 未実行なら 何も足さない
    if(document.getElementById("otherVirusBox")) return;
    const box = otherMk("div", "admin-card"); box.id = "otherVirusBox";
    box.appendChild(otherMk("b", "", "☣ ウイルス画面になっている人（区分「その他」）"));
    if(!rows.length){ box.appendChild(otherMk("div", "meta", "いまはいません。")); }
    if(rows.some((x) => !x.virus)){
        const rb = otherMk("button", "button-secondary", "解除ずみの記録をぜんぶ消す"); rb.type = "button";
        rb.addEventListener("click", async () => {
            if(!confirm("解除ずみの記録を ぜんぶ消しますか？（ウイルス画面中の人は そのままです。元にもどせません）")) return;
            rb.disabled = true;
            try{
                const r = await client.rpc("admin_other_flags_delete_v1", { p_released_only:true });
                if(r.error) throw r.error;
                showToast((r.data || 0) + "件 消しました。");
                if(typeof renderAdmin === "function") renderAdmin();
            }catch(error){
                const m = String((error && error.message) || error);
                showToast(/does not exist|PGRST202|schema cache|Could not find the function/i.test(m) ? "履歴の削除は、先に sql/admin_history_delete_v1.sql を Supabase で実行してください。" : (typeof featError === "function" ? featError(error) : m));
                rb.disabled = false;
            }
        });
        box.appendChild(rb);
    }
    rows.forEach((x) => {
        const card = otherMk("div", "admin-card"); card.style.marginTop = "8px";
        card.appendChild(otherMk("div", "", String(x.display_name || "ユーザー")));
        card.appendChild(otherMk("div", "meta", (x.virus ? "ウイルス画面中" : "解除済み") + " ・ " + (x.strikes || 0) + "回 ・ 理由：" + String(x.reason || "-") + " ・ " + (typeof formatDate === "function" ? formatDate(x.last_at) : String(x.last_at || ""))));
        const row = otherMk("div", "row");
        const b = otherMk("button", "button-secondary", "解除する（送れる回数もリセット）"); b.type = "button";
        b.addEventListener("click", async () => {
            b.disabled = true;
            try{
                const r = await client.rpc("admin_clear_virus_v1", { p_user:x.user_id, p_reset_counts:true });
                if(r.error) throw r.error;
                showToast("解除しました。");
                if(typeof renderAdmin === "function") renderAdmin();
            }catch(error){ showToast(typeof featError === "function" ? featError(error) : String(error && error.message || error)); b.disabled = false; }
        });
        row.appendChild(b); card.appendChild(row); box.appendChild(card);
    });
    el.adminBody.prepend(box);
}

// Supabase のクライアントは、作られた時点の fetch を使い続ける。だから見張りは「ファイルを読みこんだ時点」で入れておく
// （中で「その他」の人かどうかを毎回確かめるので、ほかの区分の人には何も起きない）
try{ otherHookFetch(); }catch(_e){}
