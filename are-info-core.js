/* 天気・電車の「お知らせ」の判定（チャットの画面と、サービスワーカーの どちらからも つかう）
 *  ・データは、すでにある Googleドライブ側の GAS（?action=info）から 読む。Supabase は つかわない
 *  ・天気：きょうの降水確率が 60% 以上（または 雪の予報）の日に、1日1回（決めた時刻から）
 *  ・電車（都営）：遅れ・運転見合わせなどの 文が 出ている路線が あるとき。同じ内容では くり返さない
 *  st = {weather:bool, transit:bool, pref:"13", hour:7, ads:"https://…/exec", last:{w:"2026-12-05", t:"…"}}
 */
(function(root){
  "use strict";
  var SNOW = [71, 73, 75, 77, 85, 86];
  // 「ふつうに 走っている・遅れの 情報は ない」という 意味の 文（これらは 通知しない）
  var NORMAL = /平常|通常どおり|通常通り|ありません|ございません|情報なし|情報は\s*(ない|なし)|特になし|特に\s*ありません|見られません|正常|問題なし|支障なし/;
  function ymd(d){ return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function sig(s){ var h = 2166136261; for(var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36) + "." + s.length; }
  function ok(st){ return !!(st && typeof st === "object" && /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(String(st.ads || ""))); }
  async function run(st, fetchJson, now){
    now = now || new Date();
    var out = {notes: [], st: st};
    if(!ok(st)) return out;
    var last = st.last && typeof st.last === "object" ? st.last : {}; st.last = last;
    if(st.weather && /^\d{1,2}$/.test(String(st.pref || "")) && now.getHours() >= (Number(st.hour) || 0) && last.w !== ymd(now)){
      try{
        var j = await fetchJson(st.ads + "?action=info&kind=weather&key=" + encodeURIComponent(String(st.pref)));
        var d = j && j.ok && j.payload && j.payload.daily;
        if(d && d.time && d.time[0] === ymd(now)){
          var p = Number(d.precipitation_probability_max && d.precipitation_probability_max[0]) || 0, c = Number(d.weather_code && d.weather_code[0]);
          var name = String(j.payload.name || "").slice(0, 12);
          if(SNOW.indexOf(c) >= 0) out.notes.push({tag: "are-info-weather", title: "⛄ きょうは 雪の予報です", body: (name ? name + "：" : "") + "傘や 防寒を わすれずに。" + (p ? "（降水確率 " + p + "%）" : "")});
          else if(p >= 60) out.notes.push({tag: "are-info-weather", title: "☔ きょうは 雨が ふりそうです", body: (name ? name + "：" : "") + "降水確率 " + p + "%。傘を もっていきましょう。"});
          last.w = ymd(now);       // 判定ができた日は、そのまま 1日1回とする（雨でない日も 調べなおさない）
        }
      }catch(_e){ /* つながらないときは あとで もう一度 */ }
    }
    if(st.transit){
      try{
        var t = await fetchJson(st.ads + "?action=info&kind=transit&key=toei");
        var lines = t && t.ok && t.payload && Array.isArray(t.payload.lines) ? t.payload.lines : null;
        if(lines){
          var bad = lines.filter(function(l){ return l && l.text && !NORMAL.test(String(l.text)); });   // 「遅れは ありません」「特になし」なども 通知しない（2026-12-09）
          if(!bad.length) last.t = "";
          else{
            var s = sig(bad.map(function(l){ return String(l.name || "") + ":" + String(l.text || ""); }).join("|"));
            if(s !== last.t){
              out.notes.push({tag: "are-info-transit", title: "🚃 電車に 遅れ・乱れが あります（都営）", body: bad.map(function(l){ return String(l.name || ""); }).filter(Boolean).slice(0, 4).join("・").slice(0, 60) + "：" + String(bad[0].text || "").slice(0, 70)});
              last.t = s;
            }
          }
        }
      }catch(_e){ /* あとで もう一度 */ }
    }
    return out;
  }
  root.AREInfoCore = {run: run, ymd: ymd, ok: ok};
})(typeof self !== "undefined" ? self : this);
