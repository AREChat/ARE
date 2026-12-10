/**
 * ARE 未読の催促メール（AIbot の GAS の中に、あとから つけたすファイル）
 *
 * ・6時間ごと（日本時間 1時・7時・13時・19時）、Supabase の定期実行（cron）が この GAS へ「未読がある人の一覧」を送ってきます。
 *   （いつ・だれに送るかの記録と「同じ6時間に2通送らない」判断は、Supabase 側でします。この GAS は、メールを送る係だけです）
 *   この GAS は、その人たちへ メールを送るだけです（Supabase を、こちらから読みにいくことはありません）。
 * ・未読がたまるほど、日がたつほど、メールの文面を 強くします（5だんかい）。
 * ・1人に 6時間の枠ごとに 1通ずつ、1日 4通まで。全体で 1日 30通まで（Google の決まりの範囲内。無料）。
 * ・合言葉は、AIbot の APP_TOKEN をそのまま使います（新しく入れるものは ありません）。
 *
 * 入れかた（くわしくは gas/README-unread.md）
 *   1) AIbot の GAS で「＋」→「スクリプト」→ 名前を unread-mail にして、このコード全部を貼る → 保存
 *   2) pwa-extra.gs も、新しい版に貼りかえる（unread-mail を呼ぶ数行が ふえています）
 *   3) 「デプロイ」→「デプロイを管理」→ えんぴつ → 新バージョン → デプロイ
 *      （「メールを送る許可」の確認が出たら「許可」。ご自分のメールから送られます）
 *   4) 動作確認：関数 unrmPreview を選んで「実行」→ ご自分のメールに、見本が 届きます
 */
var UNRM = {
  TZ: 'Asia/Tokyo',
  SITE_URL: 'https://arechat.github.io/ARE/chat.html',
  ADMIN_NAME: 'ともひこ',
  MAX_ITEMS: 40,
  DAILY_MAX: 30,
  PREFIX_SENT: 'UNRM_SENT_'      // スクリプト プロパティ：送った日の記録（同じ時間帯に 2通 送らないため）
};

// ============================================================
//  入口（pwa-extra.gs の pwaxHandle_ から呼ばれます）
// ============================================================
function unrmHandle_(body) {
  try {
    var token = PropertiesService.getScriptProperties().getProperty('APP_TOKEN') || '';
    if (token.length < 6 || !unrmSame_(String(body.token || ''), token)) return unrmOut_({ ok: false, code: 'auth' });
    var op = String(body.op || 'send');
    if (op === 'ping') return unrmOut_({ ok: true, name: 'unread-mail', version: '2026-12-09b' });
    if (op === 'send') return unrmOut_(unrmSend_(body.items, body.dry === true, body.slot, body.win, body.force === true));
    return unrmOut_({ ok: false, message: '不明な操作です。' });
  } catch (err) {
    return unrmOut_({ ok: false, message: String(err && err.message ? err.message : err).slice(0, 200) });
  }
}

function unrmOut_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

function unrmSame_(a, b) {   // 合言葉の比べ方：長さがちがっても、いつも同じ手間で比べる
  var diff = a.length ^ b.length, n = Math.max(a.length, b.length);
  for (var i = 0; i < n; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

// ============================================================
//  文面づくり（強さは 1〜5）
// ============================================================
// n＝未読の件数 ／ days＝いちばん古い未読から何日 ／ adminN・adminDays＝ともひこさんから来た分
function unrmLevel_(n, days) {
  n = Math.max(0, Number(n) || 0); days = Math.max(0, Number(days) || 0);
  var byCount = n >= 20 ? 5 : n >= 10 ? 4 : n >= 6 ? 3 : n >= 3 ? 2 : 1;
  var byDays = days >= 14 ? 5 : days >= 7 ? 4 : days >= 4 ? 3 : days >= 2 ? 2 : 1;
  return Math.max(byCount, byDays);
}

// 時間帯：朝（〜9:59）／昼（10:00〜16:59）／夜（17:00〜）。cron から slot が来ればそれを使い、なければ 今の時刻で決める
function unrmSlot_(slot) {
  if (slot === 'morning' || slot === 'noon' || slot === 'night') return slot;
  var h = Number(Utilities.formatDate(new Date(), UNRM.TZ, 'H'));
  return h < 10 ? 'morning' : h < 17 ? 'noon' : 'night';
}
function unrmGreet_(slot) { return slot === 'morning' ? 'おはようございます' : slot === 'noon' ? 'こんにちは' : 'こんばんは'; }

function unrmDaysText_(d) { return d <= 0 ? 'きょう' : d + '日前に'; }

function unrmCompose_(it, slot) {
  var n = Math.max(1, Math.floor(Number(it.n) || 1));
  var days = Math.max(0, Math.floor(Number(it.days) || 0));
  var adminN = Math.max(0, Math.floor(Number(it.adminN) || 0));
  var adminDays = it.adminDays === null || it.adminDays === undefined ? null : Math.max(0, Math.floor(Number(it.adminDays) || 0));
  var level = unrmLevel_(n, days);
  var name = String(it.name || '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 30);
  var who = name ? name + 'さん' : 'みなさん';
  var admin = UNRM.ADMIN_NAME + 'さん';
  // 「ともひこさんから 3日前に メッセージが来てます」（ともひこさんからが なければ、いちばん古い未読の日数で）
  var phrase;
  if (adminN > 0 && adminDays !== null) {
    phrase = adminDays <= 0 ? admin + 'から、きょう メッセージが来ています' : admin + 'から ' + adminDays + '日前に メッセージが来ています';
  } else {
    phrase = days <= 0 ? '未読のメッセージが来ています' : days + '日前から 未読のメッセージがあります';
  }
  var count = '未読：' + n + '件' + (adminN > 0 && adminN !== n ? '（うち ' + admin + 'から ' + adminN + '件）' : '');
  var subject, lines = [];
  lines.push(who + '、' + unrmGreet_(unrmSlot_(slot)) + '。');
  lines.push('');
  if (level === 1) {
    subject = '【ARE】' + (adminN > 0 ? admin + 'から' : '') + 'メッセージが来ています（未読' + n + '件）';
    lines.push(phrase + '。');
    lines.push('今すぐ確認しましょう。');
  } else if (level === 2) {
    subject = '【ARE】' + phrase.replace(/\s/g, '') + '（未読' + n + '件）';
    lines.push(phrase + '。');
    lines.push('まだ 読まれていないようです。今すぐ確認しましょう。');
  } else if (level === 3) {
    subject = '【ARE・お願い】' + phrase.replace(/\s/g, '') + '（未読' + n + '件）';
    lines.push(phrase + '。');
    lines.push('未読が たまってきています。そろそろ ARE を開いて、見てください。');
    lines.push('今すぐ確認しましょう。');
  } else if (level === 4) {
    subject = '【ARE・1週間以上 未読です】' + phrase.replace(/\s/g, '') + '（未読' + n + '件）';
    lines.push(phrase + '。');
    lines.push('1週間以上、読まれていないメッセージがあります。');
    lines.push('大事な連絡かもしれません。今すぐ ARE を開いて、確認してください。');
  } else {
    subject = '【ARE・至急】まだ読んでいません！' + phrase.replace(/\s/g, '') + '（未読' + n + '件）';
    lines.push(phrase + '。');
    lines.push('2週間近く、あるいはそれ以上、読まれていないメッセージがあります。何度も お知らせしています。');
    lines.push('お願いです。いますぐ ARE を開いて、メッセージを読んでください。');
    lines.push('読むまで、6時間ごとに このメールが届きます。');
  }
  lines.push('');
  lines.push(count);
  lines.push('');
  lines.push('▼ いますぐ ひらく');
  lines.push(UNRM.SITE_URL);
  lines.push('');
  lines.push('※ メッセージを読むと、このメールは届かなくなります。');
  lines.push('※ このメールは ARE が 6時間ごと（1時・7時・13時・19時）に自動で送っています（返信は不要です）。');
  return { level: level, subject: subject, text: lines.join('\n') };
}

// ============================================================
//  送る
// ============================================================
// winIn＝Supabase が決めた「6時間の枠」（例 2026-12-09T19）。あれば、それを 重複の目印にする（なければ 朝・昼・夜の 3つ）。force＝手動の送りなおし（重複を 見ない）
function unrmSend_(items, dry, slotIn, winIn, force) {
  if (!items || !items.length) return { ok: true, sent: 0, skipped: 0 };
  if (items.length > UNRM.MAX_ITEMS) items = items.slice(0, UNRM.MAX_ITEMS);
  var props = PropertiesService.getScriptProperties();
  var winOk = /^\d{4}-\d{2}-\d{2}T\d{2}$/.test(String(winIn || ''));
  var day = winOk ? String(winIn).slice(0, 10).replace(/-/g, '') : Utilities.formatDate(new Date(), UNRM.TZ, 'yyyyMMdd');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var slot = unrmSlot_(slotIn), sent = 0, skipped = 0, failed = 0, preview = [];
  try {
    var key = UNRM.PREFIX_SENT + day;
    var done = {};
    try { done = JSON.parse(props.getProperty(key) || '{}') || {}; } catch (e) { done = {}; }
    unrmCleanOld_(props, key);
    for (var i = 0; i < items.length; i++) {
      var it = items[i] || {};
      var email = String(it.email || '').trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) { skipped++; continue; }
      var id = unrmHash_(email.toLowerCase()) + (winOk ? String(winIn) : slot);   // 同じ人に、同じ枠（6時間）は 1通まで
      var msg = unrmCompose_(it, slot);
      if (dry) { preview.push({ to: email.replace(/^(.).*(@.*)$/, '$1***$2'), level: msg.level, subject: msg.subject, text: msg.text }); continue; }
      if (done[id] && !force) { skipped++; continue; }              // この枠は もう送った
      if (Object.keys(done).length >= UNRM.DAILY_MAX) { skipped++; continue; }   // 1日の上限
      try {
        MailApp.sendEmail({ to: email, subject: msg.subject, body: msg.text, name: 'ARE（自動のお知らせ）' });
        done[id] = msg.level; sent++;
      } catch (err) { failed++; console.error('unread mail: ' + err); }
    }
    if (!dry) props.setProperty(key, JSON.stringify(done));
  } finally { lock.releaseLock(); }
  var out = { ok: true, sent: sent, skipped: skipped, failed: failed };
  if (dry) out.preview = preview;
  return out;
}

function unrmHash_(s) {
  var d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8), h = '';
  for (var i = 0; i < 6; i++) h += ('0' + (d[i] & 255).toString(16)).slice(-2);
  return h;
}

function unrmCleanOld_(props, keepKey) {   // きのうより前の記録は 消す（記録が ふえつづけないように）
  var all = props.getKeys();
  for (var i = 0; i < all.length; i++) {
    if (all[i].indexOf(UNRM.PREFIX_SENT) === 0 && all[i] !== keepKey) props.deleteProperty(all[i]);
  }
}

// ============================================================
//  見本（ご自分あてに 送る）。スクリプトエディタで「unrmPreview」を選んで「実行」
// ============================================================
function unrmPreview() {
  var me = Session.getEffectiveUser().getEmail();
  var samples = [
    { name: 'ためし', n: 1, days: 0, adminN: 1, adminDays: 0 },
    { name: 'ためし', n: 4, days: 3, adminN: 4, adminDays: 3 },
    { name: 'ためし', n: 8, days: 5, adminN: 8, adminDays: 5 },
    { name: 'ためし', n: 12, days: 9, adminN: 12, adminDays: 9 },
    { name: 'ためし', n: 25, days: 20, adminN: 25, adminDays: 20 }
  ];
  samples.forEach(function (s) {
    var m = unrmCompose_(s);
    MailApp.sendEmail({ to: me, subject: '（見本・強さ' + m.level + '）' + m.subject, body: m.text, name: 'ARE（見本）' });
  });
  return me + ' に 見本を ' + samples.length + '通 送りました。';
}
