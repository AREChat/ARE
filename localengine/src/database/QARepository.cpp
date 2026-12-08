#include "QARepository.hpp"
#include "../util/Text.hpp"
#include <fstream>
#include <sstream>
#include <map>
#include <set>
#include <functional>

namespace tp {
nlohmann::json QAReport::toJson() const {
    return {{"total", total}, {"valid", valid}, {"invalid", invalid}, {"duplicateKeys", duplicateKeys}, {"duplicateAnswers", duplicateAnswers},
            {"invalidItems", invalidItems}, {"duplicates", duplicates}};
}

static std::string readFile(const std::string& p){ std::ifstream f(p, std::ios::binary); if(!f) throw std::runtime_error("QA.json を読めません: " + p); std::stringstream ss; ss << f.rdbuf(); return ss.str(); }

QAReport QARepository::analyze(const nlohmann::json& j){
    QAReport r; items_.clear();
    if(!j.is_array()) throw std::runtime_error("QA.json は配列である必要があります");
    r.total = (int)j.size();
    std::map<std::string, std::vector<int>> keyIdx; std::map<std::string, std::vector<int>> ansIdx;
    for(int i = 0; i < (int)j.size(); i++){
        const auto& x = j[i];
        auto bad = [&](const char* why){ r.invalid++; r.invalidItems.push_back({{"index", i}, {"reason", why}}); };
        if(!x.is_object()){ bad("オブジェクトではありません"); continue; }
        if(!x.contains("answer") || !x["answer"].is_string() || trim(x["answer"].get<std::string>()).empty()){ bad("answer がありません"); continue; }
        if(!x.contains("keywords") || !x["keywords"].is_array()){ bad("keywords がありません"); continue; }
        QAItem it; it.id = i + 1; it.srcIndex = i; it.answer = x["answer"].get<std::string>();
        for(const auto& k : x["keywords"]){ if(!k.is_string()) continue; std::string ks = k.get<std::string>(); std::string kn = normalize(ks); if(cpLen(kn) < 2) continue; it.keys.push_back(ks); it.keysNorm.push_back(kn); }
        if(it.keys.empty()){ bad("使えるキーワードがありません（2文字以上）"); continue; }
        r.valid++;
        std::set<std::string> seen;
        for(auto& kn : it.keysNorm) if(seen.insert(kn).second) keyIdx[kn].push_back(i);
        ansIdx[normalize(it.answer)].push_back(i);
        items_.push_back(std::move(it));
    }
    for(auto& kv : keyIdx) if(kv.second.size() > 1){ r.duplicateKeys++; if(r.duplicates.size() < 200) r.duplicates.push_back({{"key", kv.first}, {"indexes", kv.second}}); }
    for(auto& kv : ansIdx) if(kv.second.size() > 1) r.duplicateAnswers++;
    return r;
}

QAReport QARepository::load(const std::string& path, bool force){
    path_ = path;
    std::string raw = readFile(path);
    nlohmann::json j = nlohmann::json::parse(raw, nullptr, false);
    if(j.is_discarded()) throw std::runtime_error("QA.json の JSON が壊れています");
    report_ = analyze(j);
    std::string h = std::to_string(std::hash<std::string>{}(raw)) + ":" + std::to_string(raw.size());
    std::lock_guard<std::recursive_mutex> g(db_.mutex());
    bool same = false;
    { Stmt s(db_, "SELECT v FROM meta WHERE k='qa_hash'"); if(s.step()) same = (s.text(0) == h); }
    { Stmt s(db_, "SELECT count(*) FROM qa"); if(s.step() && (size_t)s.i64(0) != items_.size()) same = false; }
    if(same && !force) return report_;
    db_.exec("BEGIN");
    try{
        db_.exec("DELETE FROM qa; DELETE FROM qa_fts;");
        Stmt a(db_, "INSERT INTO qa(id, src_index, keys, keys_norm, answer) VALUES(?,?,?,?,?)");
        Stmt f(db_, "INSERT INTO qa_fts(rowid, keys_norm) VALUES(?,?)");
        for(auto& it : items_){
            std::string keys, norm;
            for(size_t i = 0; i < it.keys.size(); i++){ if(i){ keys += "\n"; norm += "\n"; } keys += it.keys[i]; norm += it.keysNorm[i]; }
            a.reset(); a.bind(1, it.id).bind(2, (long long)it.srcIndex).bind(3, keys).bind(4, norm).bind(5, it.answer); a.run();
            if(db_.hasFts5Trigram()){ f.reset(); f.bind(1, it.id).bind(2, norm); f.run(); }
        }
        Stmt m(db_, "INSERT OR REPLACE INTO meta(k,v) VALUES('qa_hash',?)"); m.bind(1, h); m.run();
        db_.exec("COMMIT");
    }catch(...){ db_.exec("ROLLBACK"); throw; }
    return report_;
}

std::vector<long long> QARepository::ftsCandidates(const std::string& nq, int limit){
    std::vector<long long> out; if(!db_.hasFts5Trigram() || cpLen(nq) < 3) return out;
    // 質問の3文字ずつの断片を OR で検索（trigram は3文字未満を引けないため）
    auto v = decodeUtf8(nq); std::set<std::string> tri; std::string q;
    for(size_t i = 0; i + 3 <= v.size() && tri.size() < 40; i++){ std::string t = encodeUtf8({v[i], v[i + 1], v[i + 2]}); if(tri.insert(t).second){ if(!q.empty()) q += " OR "; q += "\"" + t + "\""; } }
    if(q.empty()) return out;
    std::lock_guard<std::recursive_mutex> g(db_.mutex());
    try{ Stmt s(db_, "SELECT rowid FROM qa_fts WHERE qa_fts MATCH ? ORDER BY bm25(qa_fts) LIMIT ?"); s.bind(1, q).bind(2, (long long)limit); while(s.step()) out.push_back(s.i64(0)); }catch(...){}
    return out;
}
}
