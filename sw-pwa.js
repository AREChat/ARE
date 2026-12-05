"use strict";
// ===== アプリ化（PWA）の追加：共有で受けとる／天気・電車のお知らせ（sw.js から importScripts で読みこむ）=====
importScripts("are-info-core.js");

// ---- ほかのアプリの「共有」メニューから 受けとる（share_target）----
// スマホの共有で ARE を えらぶと、share-receive へ POST が 届く。写真・文章・リンクを 端末の保存庫（Cache）に 一時的に 置き、
// チャットの画面へ 移して「投稿に入れる／チャットに入れる」を 選んでもらう。サーバーには 何も 送らない（えらんだあとに はじめて 今までと同じ 送り方になる）
const SHARE_CACHE = "are-share";
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if(request.method !== "POST") return;
  let url; try{ url = new URL(request.url); }catch(_e){ return; }
  if(url.origin !== self.location.origin || !/\/share-receive$/.test(url.pathname)) return;
  event.respondWith((async () => {
    const dest = new URL("chat.html?share=1", self.registration.scope).href;
    try{
      const form = await request.formData();
      const c = await caches.open(SHARE_CACHE);
      for(const k of await c.keys()) await c.delete(k);                     // 前のが 残っていたら 捨てる
      const files = [];
      let n = 0, total = 0;
      for(const f of form.getAll("files")){
        if(!f || typeof f === "string" || !f.size) continue;
        if(n >= 10 || total + f.size > 200 * 1024 * 1024) break;            // 10個・合計200MBまで
        const key = "file-" + n;
        await c.put(new URL(key, self.registration.scope).href, new Response(f, {headers: {"Content-Type": f.type || "application/octet-stream", "X-Name": encodeURIComponent(f.name || ("file" + n))}}));
        files.push({key, name: String(f.name || ("file" + n)).slice(0, 120), type: String(f.type || ""), size: f.size}); n++; total += f.size;
      }
      const meta = {t: Date.now(), title: String(form.get("title") || "").slice(0, 200), text: String(form.get("text") || "").slice(0, 4000), url: String(form.get("url") || "").slice(0, 1000), files};
      await c.put(new URL("meta", self.registration.scope).href, new Response(JSON.stringify(meta), {headers: {"Content-Type": "application/json"}}));
    }catch(_e){ /* うけとれなくても 画面は ひらく */ }
    return Response.redirect(dest, 303);
  })());
});

// ---- 天気・電車のお知らせ（アプリを 閉じていても 1日に 何回か 見に行く。Chrome・Edge の インストールずみアプリ）----
async function infoRead(){
  try{ const c = await caches.open("are-prefs"), r = await c.match(new URL("are-info.json", self.registration.scope).href); if(r){ const j = await r.json(); if(j && typeof j === "object") return j; } }catch(_e){}
  return null;
}
async function infoWrite(st){
  try{ const c = await caches.open("are-prefs"); await c.put(new URL("are-info.json", self.registration.scope).href, new Response(JSON.stringify(st), {headers: {"Content-Type": "application/json"}})); }catch(_e){}
}
async function infoTick(){
  const st = await infoRead();
  if(!st || (!st.weather && !st.transit) || !self.Notification || Notification.permission !== "granted") return;
  const r = await self.AREInfoCore.run(st, async (u) => { const res = await fetch(u, {cache: "no-store"}); return res.json(); }, new Date());
  let quiet = false;
  try{ const c = await caches.open("are-prefs"), p = await c.match(new URL("are-prefs.json", self.registration.scope).href); if(p){ const j = await p.json(); quiet = quietNow(j && j.quiet); } }catch(_e){}
  for(const n of r.notes){
    await self.registration.showNotification(n.title, {body: n.body, tag: n.tag, icon: "icon-192.png", badge: "icon-192.png", silent: quiet, data: {room: ""}});
  }
  await infoWrite(r.st);
}
self.addEventListener("periodicsync", (event) => { if(event.tag === "are-info") event.waitUntil(infoTick().catch(() => {})); });
