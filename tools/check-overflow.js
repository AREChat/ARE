// スマホ幅で「画面の よこはみだし」が ないか 確かめる（はみだしは 絶対に NG）
//   BASE=http://localhost:8080 node tools/check-overflow.js [幅=320]
// 各ページを 開き、ページ全体が よこに 広がっていないか／画面の外に 出ている 部品が ないか を調べる。1つでもあれば 失敗(1)。
const { chromium } = require("playwright"); const fs = require("fs"), path = require("path");
const base = process.env.BASE || "http://localhost:8080", W = +(process.argv[2] || 320), root = path.resolve(__dirname, "..");
const skip = /^(google|404|htmlframe|fileview|virus-dev|chat-phone-pc|chat\.html)/;
const pages = fs.readdirSync(root).filter((f) => /\.html$/.test(f) && !skip.test(f));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: W, height: 640 }, isMobile: true, hasTouch: true }); let bad = 0;
  for (const u of pages) {
    const p = await ctx.newPage();
    try {
      await p.goto(base + "/" + u, { waitUntil: "domcontentloaded" }); await p.waitForTimeout(1200);
      const r = await p.evaluate(() => { const vw = document.documentElement.clientWidth, off = [];
        for (const e of document.body.querySelectorAll("*")) { const cs = getComputedStyle(e); if (cs.display === "none" || cs.visibility === "hidden") continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height || (r.right <= vw + 1.5 && r.left >= -1.5)) continue;
          let clip = false; for (let q = e.parentElement; q && q !== document.body; q = q.parentElement) { const o = getComputedStyle(q); if (o.display === "none" || o.position === "fixed" || (o.overflowX !== "visible" && q.getBoundingClientRect().right <= vw + 1)) { clip = true; break; } }
          if (!clip) off.push(e.tagName + (e.id ? "#" + e.id : "." + String(e.className).split(" ")[0]) + "@" + Math.round(r.left) + "-" + Math.round(r.right)); }
        return { sw: document.documentElement.scrollWidth, vw, off: off.slice(0, 4) }; });
      if (r.sw > r.vw + 1 || r.off.length) { bad++; console.log("NG", u, r.sw + "/" + r.vw, r.off); } else console.log("OK", u);
    } catch (e) { bad++; console.log("ERR", u, String(e.message).slice(0, 80)); }
    await p.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
