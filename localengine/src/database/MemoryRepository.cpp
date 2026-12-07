#include "MemoryRepository.hpp"
#include "../util/Text.hpp"
#include <chrono>
#include <algorithm>
#include <set>

namespace tp {
static long long nowSec(){ return std::chrono::duration_cast<std::chrono::seconds>(std::chrono::system_clock::now().time_since_epoch()).count(); }
bool MemoryRepository::validKind(const std::string& k){ return k == "short" || k == "long" || k == "knowledge" || k == "work"; }

void MemoryRepository::ftsPut(long long id, const std::string& norm){
    if(!db_.hasFts5Trigram()) return;
    Stmt d(db_, "DELETE FROM memory_fts WHERE rowid=?"); d.bind(1, id); d.run();
    Stmt s(db_, "INSERT INTO memory_fts(rowid, text_norm) VALUES(?,?)"); s.bind(1, id).bind(2, norm); s.run();
}
void MemoryRepository::ftsDel(long long id){ if(!db_.hasFts5Trigram()) return; Stmt d(db_, "DELETE FROM memory_fts WHERE rowid=?"); d.bind(1, id); d.run(); }

long long MemoryRepository::save(const std::string& kind, const std::string& text, const std::string& tags){
    if(!validKind(kind)) throw std::invalid_argument("kind が不正です");
    std::string t = trim(text); if(t.empty()) throw std::invalid_argument("text が空です"); if(cpLen(t) > 2000) throw std::invalid_argument("text が長すぎます（2000文字まで）");
    std::lock_guard<std::recursive_mutex> g(db_.mutex());
    long long now = nowSec(), id;
    Stmt s(db_, "INSERT INTO memory(kind,text,text_norm,tags,created_at,updated_at) VALUES(?,?,?,?,?,?)");
    s.bind(1, kind).bind(2, t).bind(3, normalize(t)).bind(4, tags).bind(5, now).bind(6, now); s.run(); id = db_.lastId();
    ftsPut(id, normalize(t + " " + tags)); return id;
}

bool MemoryRepository::update(long long id, const std::string& text, const std::string& tags, const std::string* kind){
    std::string t = trim(text); if(t.empty()) throw std::invalid_argument("text が空です"); if(cpLen(t) > 2000) throw std::invalid_argument("text が長すぎます（2000文字まで）");
    if(kind && !validKind(*kind)) throw std::invalid_argument("kind が不正です");
    std::lock_guard<std::recursive_mutex> g(db_.mutex());
    MemoryRow cur; if(!get(id, cur)) return false;
    Stmt s(db_, "UPDATE memory SET text=?, text_norm=?, tags=?, kind=?, updated_at=? WHERE id=?");
    s.bind(1, t).bind(2, normalize(t)).bind(3, tags).bind(4, kind ? *kind : cur.kind).bind(5, nowSec()).bind(6, id); s.run();
    ftsPut(id, normalize(t + " " + tags)); return true;
}

bool MemoryRepository::remove(long long id){
    std::lock_guard<std::recursive_mutex> g(db_.mutex());
    Stmt s(db_, "DELETE FROM memory WHERE id=?"); s.bind(1, id); s.run(); bool ok = db_.changes() > 0; if(ok) ftsDel(id); return ok;
}

bool MemoryRepository::get(long long id, MemoryRow& o){
    std::lock_guard<std::recursive_mutex> g(db_.mutex());
    Stmt s(db_, "SELECT id,kind,text,tags,created_at,updated_at FROM memory WHERE id=?"); s.bind(1, id);
    if(!s.step()) return false; o = {s.i64(0), s.text(1), s.text(2), s.text(3), s.i64(4), s.i64(5)}; return true;
}

std::vector<MemoryRow> MemoryRepository::list(const std::string& kind, int limit, int offset){
    std::lock_guard<std::recursive_mutex> g(db_.mutex());
    std::vector<MemoryRow> r; limit = std::max(1, std::min(limit, 500));
    Stmt s(db_, kind.empty() ? "SELECT id,kind,text,tags,created_at,updated_at FROM memory ORDER BY id DESC LIMIT ? OFFSET ?"
                              : "SELECT id,kind,text,tags,created_at,updated_at FROM memory WHERE kind=? ORDER BY id DESC LIMIT ? OFFSET ?");
    int i = 1; if(!kind.empty()) s.bind(i++, kind); s.bind(i++, (long long)limit); s.bind(i, (long long)std::max(0, offset));
    while(s.step()) r.push_back({s.i64(0), s.text(1), s.text(2), s.text(3), s.i64(4), s.i64(5)});
    return r;
}

std::vector<std::pair<MemoryRow, double>> MemoryRepository::search(const std::string& query, int limit, const std::string& kind){
    std::string nq = normalize(query); std::vector<std::pair<MemoryRow, double>> out; if(cpLen(nq) < 1) return out;
    auto qb = bigrams(nq);
    std::lock_guard<std::recursive_mutex> g(db_.mutex());
    std::set<long long> cand;
    if(db_.hasFts5Trigram() && cpLen(nq) >= 3){
        auto v = decodeUtf8(nq); std::string q; std::set<std::string> tri;
        for(size_t i = 0; i + 3 <= v.size() && tri.size() < 40; i++){ std::string t = encodeUtf8({v[i], v[i + 1], v[i + 2]}); if(tri.insert(t).second){ if(!q.empty()) q += " OR "; q += "\"" + t + "\""; } }
        try{ Stmt s(db_, "SELECT rowid FROM memory_fts WHERE memory_fts MATCH ? ORDER BY bm25(memory_fts) LIMIT 60"); s.bind(1, q); while(s.step()) cand.insert(s.i64(0)); }catch(...){}
    }
    // 短い語・FTS が無い環境用：全件を軽く走査（個人の記憶は少量の想定）
    { Stmt s(db_, "SELECT id FROM memory ORDER BY id DESC LIMIT 2000"); while(s.step()) cand.insert(s.i64(0)); }
    for(long long id : cand){
        MemoryRow r; if(!get(id, r)) continue; if(!kind.empty() && r.kind != kind) continue;
        std::string tn = normalize(r.text + " " + r.tags); double sc = 0;
        if(tn.find(nq) != std::string::npos) sc = 1.0 + std::min(1.0, cpLen(nq) / 20.0);
        else{ auto mb = bigrams(normalize(r.text)); size_t inter = 0; for(auto& x : mb) if(qb.count(x)) inter++;
            double cover = mb.empty() ? 0 : (double)inter / mb.size();                 // 記憶の言葉のうち、質問に出てくる割合（長い質問でも拾える）
            sc = std::max(dice(qb, mb) * 1.5, cover >= 0.6 && cpLen(tn) >= 4 ? cover : 0.0); }
        if(sc >= 0.3) out.push_back({r, sc});
    }
    std::sort(out.begin(), out.end(), [](auto& a, auto& b){ return a.second > b.second; });
    if((int)out.size() > limit) out.resize(limit);
    return out;
}

nlohmann::json MemoryRepository::toJson(const MemoryRow& r){ return {{"id", r.id}, {"kind", r.kind}, {"text", r.text}, {"tags", r.tags}, {"created_at", r.created}, {"updated_at", r.updated}}; }
long long MemoryRepository::count(){ std::lock_guard<std::recursive_mutex> g(db_.mutex()); Stmt s(db_, "SELECT count(*) FROM memory"); return s.step() ? s.i64(0) : 0; }

nlohmann::json MemoryRepository::exportAll(){
    nlohmann::json a = nlohmann::json::array(); for(auto& r : list("", 500, 0)) a.push_back(toJson(r));
    long long total = count(); int off = 500; while(off < total){ for(auto& r : list("", 500, off)) a.push_back(toJson(r)); off += 500; }
    return {{"format", "le-memory-v1"}, {"exported_at", nowSec()}, {"items", a}};
}

// バックアップの形式名：「…-memory-v1」の ものを うけつける（以前の 版で 書き出した 控えも 読める）
static bool isMemoryFormat(const std::string& f){ const std::string suf = "-memory-v1"; return f.size() > suf.size() && f.compare(f.size() - suf.size(), suf.size(), suf) == 0; }

int MemoryRepository::importAll(const nlohmann::json& j, bool replace){
    if(!j.is_object() || !isMemoryFormat(j.value("format", "")) || !j.contains("items") || !j["items"].is_array()) throw std::invalid_argument("バックアップの形式が違います");
    std::lock_guard<std::recursive_mutex> g(db_.mutex()); int n = 0;
    db_.exec("BEGIN");
    try{
        if(replace){ db_.exec("DELETE FROM memory"); if(db_.hasFts5Trigram()) db_.exec("DELETE FROM memory_fts"); }
        for(auto& x : j["items"]){ if(!x.is_object() || !x.contains("text") || !x["text"].is_string()) continue; std::string k = x.value("kind", "long"); if(!validKind(k)) k = "long"; save(k, x["text"].get<std::string>(), x.value("tags", "")); n++; }
        db_.exec("COMMIT");
    }catch(...){ db_.exec("ROLLBACK"); throw; }
    return n;
}
}
