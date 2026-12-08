#include "SearchEngine.hpp"
#include "../util/Text.hpp"
#include <algorithm>
#include <map>
#include <unordered_set>

namespace tp {
void SearchEngine::rebuild(){
    keys_.clear(); const auto& it = qa_.items();
    for(size_t i = 0; i < it.size(); i++) for(size_t k = 0; k < it[i].keysNorm.size(); k++) keys_.push_back({i, k, bigrams(it[i].keysNorm[k])});
}

std::vector<QAHit> SearchEngine::search(const std::string& query, int limit){
    std::vector<QAHit> out; std::string nq = normalize(query); size_t ql = cpLen(nq); if(ql < 2) return out;
    auto qb = bigrams(nq); const auto& items = qa_.items();
    std::map<size_t, QAHit> best;                              // item index → 最良ヒット
    auto offer = [&](size_t ii, size_t ki, double sc, const char* how){
        auto f = best.find(ii); if(f != best.end() && f->second.score >= sc) return;
        best[ii] = QAHit{&items[ii], sc, items[ii].keys[ki], how};
    };
    std::unordered_set<long long> ftsSet; for(long long id : qa_.ftsCandidates(nq, 80)) ftsSet.insert(id);
    for(auto& K : keys_){
        const std::string& nk = items[K.item].keysNorm[K.key]; size_t kl = cpLen(nk); double sc = 0; const char* how = "";
        if(nq == nk){ sc = 2 + kl / 100.0; how = "exact"; }
        else if(kl >= 3 && kl >= ql * 0.4 && nq.find(nk) != std::string::npos){ sc = 1 + kl / 100.0; how = "contains"; }      // 質問の中にキーワードが入っている
        else if(ql >= 3 && kl >= ql && nk.find(nq) != std::string::npos){ sc = 0.9 + ql / (double)kl * 0.1; how = "partial"; }  // キーワードの一部を入力
        else if(kl >= 4 && ql >= 4){
            double d = dice(qb, K.bg); size_t inter = 0; for(auto& x : K.bg) if(qb.count(x)) inter++; double cover = K.bg.empty() ? 0 : (double)inter / K.bg.size();   // キーの断片のうち、質問に含まれる割合
            if(kl >= 5 && cover >= 0.8 && d * 1.6 >= 0.5) sc = std::max(d, cover * 0.8), how = "cover"; else if(d >= 0.5){ sc = d; how = "similar"; } }
        if(sc > 0 && ftsSet.count(items[K.item].id)) sc += 0.02;                 // FTS5 でも当たったものを僅かに優先
        if(sc > 0) offer(K.item, K.key, sc, how);
    }
    for(auto& kv : best) out.push_back(kv.second);
    std::sort(out.begin(), out.end(), [](const QAHit& a, const QAHit& b){ return a.score > b.score; });
    if((int)out.size() > limit) out.resize(limit);
    return out;
}
}
