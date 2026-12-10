import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

// 未読がたまっている人への、強い催促プッシュ。cron（5分ごと）から x-cleanup-secret つきで呼ばれる。
// 未読の件数と古さから「強さ（レベル）2〜5」を決め、レベル2〜4は6時間ごと、レベル5・1週間以上は5分ごと（間隔は push_nag_targets() が管理）。
// 強さが上がるほど、通知の文を強く、バイブを長く強くする（バイブの型は sw.js が level から作る）。
// 送り先は push_nag_targets()（管理者・家庭の人・おやすみ時間中の人は除く。送る直前に もういちど確かめる）。
// ?dry=1 をつけると、送らずに「送る人数」だけ返す（確認用）。
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const envSecret = Deno.env.get("STORY_CLEANUP_SECRET") || "";

const isFcm = (endpoint: unknown) => String(endpoint || "").startsWith("fcm:");
const fcmIds = (endpoint: string) => { const p = String(endpoint).split(":"); return { device: p[1] || "", u8: p[2] || "" }; };
async function hubSend(cfg: Record<string, string>, items: Record<string, unknown>[]) {
  if (!items.length || !cfg.hub_url || !cfg.hub_secret) return 0;
  try {
    const r = await fetch(cfg.hub_url, {
      method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "push", op: "send", secret: cfg.hub_secret, items }), signal: AbortSignal.timeout(9000),
    });
    const j = await r.json().catch(() => ({}));
    return Number(j && j.sent) || 0;
  } catch (e) { console.error("hub push failed", String(e).slice(0, 100)); return 0; }
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return new Response("POST only", { status: 405 });
  const given = req.headers.get("x-cleanup-secret") || "";
  let allowed = !!envSecret && given === envSecret;
  if (!allowed && given) { const m = await sb.rpc("cleanup_secret_matches", { p: given }); allowed = m.data === true; }
  if (!allowed) return new Response("forbidden", { status: 403 });
  const dry = new URL(req.url).searchParams.get("dry") === "1";
  try {
    const cfgRes = await sb.rpc("push_config");
    const cfg = (cfgRes.data || {}) as Record<string, string>;
    if (!cfg.vapid_public || !cfg.vapid_private) return new Response("no vapid", { status: 500 });
    const t = await sb.rpc("push_nag_targets");
    const subs: any[] = Array.isArray(t.data) ? t.data : [];
    if (dry) return new Response("targets " + subs.length + " users " + new Set(subs.map((s) => s.user_id)).size);
    if (!subs.length) return new Response("none");
    webpush.setVapidDetails(cfg.vapid_subject, cfg.vapid_public, cfg.vapid_private);
    const gone: string[] = [];
    let sent = 0;
    const lv = (s: any) => Math.max(2, Math.min(5, Number(s.level) || 2));
    const titleOf = (s: any) => lv(s) >= 5 ? "🚨 至急：未読がたまっています" : lv(s) >= 4 ? "📨 未読が たまっています（強）" : "📨 未読件数があります";
    const bodyOf = (s: any) => `未読件数があります（${Number(s.unread) || 1}件）。今すぐ確認しましょう！`;
    const ttlOf = (s: any) => lv(s) >= 4 ? 240 : 1800;   // 5分ごと（レベル4以上）は 4分、6時間ごと（レベル2・3）は 30分で 期限切れ
    await Promise.all(subs.filter((s) => !isFcm(s.endpoint)).map(async (s) => {
      const payload = JSON.stringify({ type: "nag", level: lv(s), title: titleOf(s), body: bodyOf(s), tag: "are-nag" });
      try {
        // TTL：届かなかった古い催促が、あとから まとめて鳴らないように
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: ttlOf(s), urgency: "high" });
        sent++;
      } catch (e: any) {
        if (e && (e.statusCode === 404 || e.statusCode === 410)) gone.push(s.endpoint);
      }
    }));
    sent += await hubSend(cfg, subs.filter((s) => isFcm(s.endpoint)).map((s) => ({
      ...fcmIds(s.endpoint), type: "nag", level: lv(s), title: titleOf(s), body: bodyOf(s), tag: "are-nag", silent: false,
    })));
    if (gone.length) await sb.from("push_subscriptions").delete().in("endpoint", gone);
    return new Response("sent " + sent);
  } catch (_e) {
    return new Response("error", { status: 500 });
  }
});
