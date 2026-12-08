// QA 検索：完全一致／部分一致／表記ゆれ正規化／キーワード／FTS5／類似度の順位付け
#pragma once
#include "../database/QARepository.hpp"
#include <set>

namespace tp {
struct QAHit { const QAItem* item; double score; std::string key; std::string how; };
class SearchEngine {
public:
    explicit SearchEngine(QARepository& qa) : qa_(qa) {}
    void rebuild();                                            // QA 読込後に呼ぶ（キーの bigram を前計算）
    std::vector<QAHit> search(const std::string& query, int limit = 5);
    static constexpr double STRICT_SCORE = 1.0;                      // この点数以上＝ほぼ確実
    static constexpr double WEAK = 0.55;                       // この点数以上＝候補として LLM に渡す
private:
    QARepository& qa_;
    struct K { size_t item; size_t key; std::set<std::string> bg; };
    std::vector<K> keys_;
};
}
