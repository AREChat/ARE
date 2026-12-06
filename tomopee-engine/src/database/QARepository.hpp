// QA.json（正本）→ SQLite 索引。QA.json は読み取り専用で、上書きしない。
#pragma once
#include "Database.hpp"
#include "../../third_party/json.hpp"
#include <string>
#include <vector>

namespace tp {
struct QAItem { long long id; int srcIndex; std::vector<std::string> keys; std::vector<std::string> keysNorm; std::string answer; };
struct QAReport {
    int total = 0, valid = 0, invalid = 0, duplicateKeys = 0, duplicateAnswers = 0;
    nlohmann::json invalidItems = nlohmann::json::array();   // [{index, reason}]
    nlohmann::json duplicates = nlohmann::json::array();     // [{key, indexes}]
    nlohmann::json toJson() const;
};
class QARepository {
public:
    explicit QARepository(Database& db) : db_(db) {}
    // QA.json を読み込んで索引を作り直す。ファイルのハッシュが前回と同じならスキップ。
    QAReport load(const std::string& path, bool force = false);
    const std::vector<QAItem>& items() const { return items_; }
    const QAReport& report() const { return report_; }
    std::vector<long long> ftsCandidates(const std::string& normQuery, int limit);
    std::string sourcePath() const { return path_; }
private:
    Database& db_; std::vector<QAItem> items_; QAReport report_; std::string path_;
    QAReport analyze(const nlohmann::json& j);
};
}
