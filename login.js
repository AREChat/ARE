// 朝・昼・晩 × 四季 で、あいさつと背景（軽量webp・1枚だけ読み込み）を変える
(function seasonalGreeting() {
    try {
        const now = new Date();
        const month = now.getMonth() + 1, hour = now.getHours();
        const season = month >= 3 && month <= 5 ? "haru" : month >= 6 && month <= 8 ? "natsu" : month >= 9 && month <= 11 ? "aki" : "fuyu";
        const tod = hour >= 5 && hour < 10 ? "asa" : hour >= 10 && hour < 17 ? "hiru" : "yoru";
        document.documentElement.style.setProperty("--bg-photo", 'url("./img/bg/' + season + "-" + tod + '.webp")');
        const greet = document.getElementById("loginGreeting");
        if (greet) greet.textContent = tod === "asa" ? "おはようございます" : tod === "yoru" ? "こんばんは" : "おかえりなさい";
    } catch (_e) { /* 背景・あいさつが変わらなくても、ログインは普通にできます */ }
})();

document.addEventListener("DOMContentLoaded", () => {
    const elements = {
        form: document.getElementById("loginForm"),
        button: document.getElementById("loginButton"),
        status: document.getElementById("loginStatus"),
        loginId: document.getElementById("loginId"),
        password: document.getElementById("loginPassword")
    };
    const invite = new URLSearchParams(window.location.search).get("invite");
    const chatUrl = "./chat.html" + (invite ? "?invite=" + encodeURIComponent(invite) : "");
    const registerUrl = "./register.html" + (invite ? "?invite=" + encodeURIComponent(invite) : "");

    function showStatus(message, isError = false) {
        elements.status.textContent = message;
        elements.status.dataset.state = isError ? "error" : "success";
    }

    document.getElementById("showRegister").addEventListener("click", () => {
        window.location.href = registerUrl;
    });
    document.getElementById("showRecovery").addEventListener("click", () => {
        window.location.href = "./recovery.html";
    });

    // お試しをはじめる前に、注意の画面を出す（「はじめる」を押したときだけ、お試しを作る）
    function askGuestNotice() {
        return new Promise((resolve) => {
            if (document.getElementById("guestNotice")) { resolve(false); return; }
            const opener = document.activeElement;
            const wrap = document.createElement("div");
            wrap.id = "guestNotice";
            wrap.setAttribute("role", "dialog");
            wrap.setAttribute("aria-modal", "true");
            wrap.setAttribute("aria-labelledby", "guestNoticeTitle");
            wrap.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box";
            const box = document.createElement("div");
            box.style.cssText = "background:#fff;color:#1b2540;border-radius:14px;max-width:420px;width:100%;max-height:calc(100dvh - 32px);overflow:auto;padding:18px 16px;box-sizing:border-box;font-size:14px;line-height:1.7;box-shadow:0 10px 40px rgba(0,0,0,.4)";
            box.innerHTML =
                '<h2 id="guestNoticeTitle" style="font-size:17px;margin:0 0 10px">お試しをはじめる前に</h2>' +
                '<p style="margin:0 0 10px"><strong>① 管理者に、自分の名前を伝えてください。</strong><br>お試しでは、名前が自動で「ゲスト＋数字」になります。はじめたら、チャット画面で自分の名前を確かめて、管理者に伝えてください。</p>' +
                '<p style="margin:0 0 14px"><strong>② ログアウトに注意してください。</strong><br>ログアウトすると、このお試しアカウントは削除されます（送ったメッセージも消えます）。もう一度「お試し」を押すと、新しいアカウント（別の名前）が作られます。</p>' +
                '<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">' +
                '<button type="button" id="guestNoticeNo" style="min-width:104px;min-height:44px;padding:8px 14px;border-radius:10px;border:1px solid #9aa3bd;background:#eef0f7;color:#1b2540;font-size:15px;font-weight:700;cursor:pointer">やめる</button>' +
                '<button type="button" id="guestNoticeYes" style="min-width:104px;min-height:44px;padding:8px 14px;border-radius:10px;border:1px solid #2b3fb5;background:#2f45c8;color:#fff;font-size:15px;font-weight:700;cursor:pointer">はじめる</button></div>';
            wrap.appendChild(box);
            document.body.appendChild(wrap);
            const yes = box.querySelector("#guestNoticeYes");
            const no = box.querySelector("#guestNoticeNo");
            let done = false;
            function finish(ok) {
                if (done) return;
                done = true;
                document.removeEventListener("keydown", onKey, true);
                wrap.remove();
                try { if (opener && opener.focus) opener.focus(); } catch (_e) {}
                resolve(ok);
            }
            function onKey(event) {
                if (event.key === "Escape") { event.preventDefault(); finish(false); return; }
                if (event.key === "Tab") {
                    const items = [no, yes];
                    const i = items.indexOf(document.activeElement);
                    event.preventDefault();
                    items[(i + (event.shiftKey ? items.length - 1 : 1)) % items.length].focus();
                }
            }
            yes.addEventListener("click", () => finish(true));
            no.addEventListener("click", () => finish(false));
            wrap.addEventListener("click", (event) => { if (event.target === wrap) finish(false); });
            document.addEventListener("keydown", onKey, true);
            yes.focus();
        });
    }

    const guestButton = document.getElementById("startGuest");
    if (guestButton) {
        guestButton.addEventListener("click", async () => {
            if (guestButton.disabled) return;
            if (!(await askGuestNotice())) return;
            if (guestButton.disabled) return;
            if (!window.AREAuth || typeof window.AREAuth.guestStart !== "function") {
                showStatus("お試しの機能を読み込めませんでした。ページを再読み込みしてください。", true);
                return;
            }
            guestButton.disabled = true;
            showStatus("お試しを用意しています...");
            try {
                const result = await window.AREAuth.guestStart();
                const user = result?.user || result?.session?.user;
                if (!user?.id) throw new Error("お試しの開始に失敗しました。もう一度お試しください。");
                window.location.replace(chatUrl);
            } catch (error) {
                showStatus(error?.message || "お試しを始められませんでした。時間をおいてもう一度お試しください。", true);
                guestButton.disabled = false;
            }
        });
    }

    // ---- ログインに3回以上 失敗したら、「なぜ まちがえたか」を1つ えらんでから もう一度ログインする（この端末の 連続失敗の数で 数える）----
    const MISS_KEY = "are_login_miss", MISS_LOG = "are_login_miss_log";
    const missGet = () => { try { return parseInt(localStorage.getItem(MISS_KEY) || "0", 10) || 0; } catch (_e) { return 0; } };
    const missSet = (n) => { try { if (n > 0) localStorage.setItem(MISS_KEY, String(n)); else localStorage.removeItem(MISS_KEY); } catch (_e) {} };
    const missLog = (n, why) => { try { const a = JSON.parse(localStorage.getItem(MISS_LOG) || "[]"); a.push({t: Date.now(), n: n, why: why}); localStorage.setItem(MISS_LOG, JSON.stringify(a.slice(-20))); } catch (_e) {} };
    const MISS_CHOICES = [
        {id: "forgot", label: "パスワードを忘れた", hint: "「復旧コード」で、パスワードを つくりなおせます。下の「アカウント復旧」から どうぞ。"},
        {id: "paste", label: "コピペ違い", hint: "貼りつけた文字の 前後に、空白や 改行が 入っていないか 確かめてください。見えるように、パスワードを 表示します。"},
        {id: "random", label: "適当に入力した", hint: "ID と パスワードを、1文字ずつ ゆっくり 確かめて 入れてください。"},
        {id: "other", label: "そのほか（自由に書く）", hint: "どんな理由か、下の欄に 自由に 書いてください（200文字まで）。"}
    ];
    function askMissReason(count) {
        return new Promise((resolve) => {
            const opener = document.activeElement;
            const wrap = document.createElement("div");
            wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true"); wrap.setAttribute("aria-label", "ログインに失敗した理由");
            wrap.style.cssText = "position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(6,10,22,.88)";
            const box = document.createElement("div");
            box.style.cssText = "max-width:400px;width:100%;box-sizing:border-box;padding:22px 20px;border-radius:18px;background:var(--panel,#fff);color:var(--text,#111);border:1px solid var(--line,#ccd);text-align:left";
            box.innerHTML = '<h2 style="margin:0 0 8px;font-size:18px">ログインに ' + count + '回 失敗しました</h2>' +
                '<p style="margin:0 0 10px;line-height:1.6;font-size:14px">もう一度ログインする前に、あてはまる ものを <b>1つ えらんで</b>ください。</p>' +
                MISS_CHOICES.map((c) => '<label style="display:flex;align-items:center;gap:10px;min-height:48px;padding:8px 12px;margin:6px 0;border:1px solid var(--line,#ccd);border-radius:12px;font-size:16px;cursor:pointer"><input type="radio" name="missWhy" value="' + c.id + '" style="width:20px;height:20px"><span>' + c.label + '</span></label>').join("") +
                '<textarea id="missFree" rows="3" maxlength="200" hidden placeholder="例：パスワードを 変えたことを 忘れていた など" style="width:100%;box-sizing:border-box;margin-top:6px;padding:10px;border-radius:10px;border:1px solid var(--line,#ccd);background:var(--panel,#fff);color:inherit;font-size:16px"></textarea>' +
                '<p id="missHint" style="margin:8px 0 0;min-height:44px;font-size:13px;line-height:1.6" aria-live="polite"></p>' +
                '<div style="display:flex;gap:8px;margin-top:12px"><button type="button" id="missGo" class="button" disabled style="flex:1;min-height:48px">えらんで、もう一度ログイン</button><button type="button" id="missNo" class="button-secondary" style="min-height:48px">やめる</button></div>';
            wrap.appendChild(box); document.body.appendChild(wrap);
            const go = box.querySelector("#missGo"), no = box.querySelector("#missNo"), hint = box.querySelector("#missHint");
            const free = box.querySelector("#missFree");
            let picked = "", done = false;
            const ready = () => { go.disabled = !picked || (picked === "other" && !free.value.trim()); };
            free.addEventListener("input", ready);
            function finish(v) { if (done) return; done = true; document.removeEventListener("keydown", onKey, true); wrap.remove(); try { opener && opener.focus && opener.focus(); } catch (_e) {} resolve(v); }
            function onKey(event) { if (event.key === "Escape") { event.preventDefault(); finish(""); } }
            box.querySelectorAll('input[name="missWhy"]').forEach((r) => r.addEventListener("change", () => {
                picked = r.value; free.hidden = picked !== "other"; ready();
                const c = MISS_CHOICES.find((x) => x.id === picked); hint.textContent = c ? c.hint : "";
                if (picked === "other") free.focus();
            }));
            go.addEventListener("click", () => { if (!picked) return; if (picked === "other") { const t = free.value.trim(); if (!t) return; finish("other:" + t.slice(0, 200)); } else finish(picked); });
            no.addEventListener("click", () => finish(""));
            document.addEventListener("keydown", onKey, true);
            const first = box.querySelector('input[name="missWhy"]'); if (first) first.focus();
        });
    }

    elements.form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (elements.button.disabled) return;

        if (!window.AREAuth || typeof window.AREAuth.login !== "function") {
            showStatus("system.js の読み込み、またはログイン機能の初期化に失敗しました。", true);
            return;
        }

        const missBefore = missGet();
        if (missBefore >= 3) {
            const why = await askMissReason(missBefore);
            if (!why) { showStatus("ログインに失敗した理由を えらぶと、もう一度ログインできます。", true); return; }
            missLog(missBefore, why);
            if (why.indexOf("other:") === 0) { /* 自由回答は この端末に記録（直近20件） */ }
            if (why === "paste") { try { elements.password.type = "text"; } catch (_e) {} }
            if (why === "forgot") { showStatus("パスワードを忘れたときは、下の「アカウント復旧」から つくりなおせます。このまま もう一度 ためすことも できます。", true); }
        }

        elements.button.disabled = true;
        showStatus("ログインしています...");

        try {
            const result = await window.AREAuth.login(elements.loginId.value.trim(), elements.password.value);
            const user = result?.user || result?.session?.user;
            if (!user?.id) {
                throw new Error("ログイン結果からユーザー情報を取得できませんでした。");
            }
            elements.password.value = ""; missSet(0);
            try { window.areIntruder && window.areIntruder.ok("login"); } catch (_e) {}
            window.location.replace(chatUrl);
        } catch (error) {
            const netErr = /つながりませんでした|時間がかかりすぎ|通信/.test(String(error?.message || "")) || error instanceof TypeError;
            if (!netErr) {
                const mn = missGet() + 1; missSet(mn);
                // 失敗の数が多いほど、「ウイルス画面」へ とびやすくなる（3回=15%・4回=29%・5回=43%・6回=57%・7回=71%・8回=85%・9回以上=97%）
                const pv = mn < 3 ? 0 : Math.min(0.97, 0.15 + (mn - 3) * 0.14);
                if (pv > 0 && Math.random() < pv) { location.href = "./virus.html?login=1&n=" + mn; return; }
            }
            try { window.areIntruder && window.areIntruder.miss("login"); } catch (_e) {}
            showStatus(error?.message || "ログインに失敗しました。", true);
            elements.button.disabled = false;
        }
    });

    // 保存済みセッションがあればチャット画面へ移動する
    (async () => {
        try {
            const session = window.AREAuth ? await window.AREAuth.getSession() : null;
            if (session?.user?.id) window.location.replace(chatUrl);
        } catch (error) {
            showStatus("保存済みのログイン状態を確認できませんでした。再度ログインしてください。", true);
        }
    })();
});
