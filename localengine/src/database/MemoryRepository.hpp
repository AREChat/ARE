// 長期記憶（SQLite のみ。Supabase には保存しない）
#pragma once
#include "Database.hpp"
#include "../../third_party/json.hpp"
#include <string>
#include <vector>

namespace tp {
struct MemoryRow { long long id; std::string kind, text, tags; long long created, updated; };
class MemoryRepository {
public:
    explicit MemoryRepository(Database& db) : db_(db) {}
    static bool validKind(const std::string& k);                 // short / long / knowledge / work
    long long save(const std::string& kind, const std::string& text, const std::string& tags);
    bool update(long long id, const std::string& text, const std::string& tags, const std::string* kind);
    bool remove(long long id);
    bool get(long long id, MemoryRow& out);
    std::vector<MemoryRow> list(const std::string& kind, int limit, int offset);
    std::vector<std::pair<MemoryRow, double>> search(const std::string& query, int limit, const std::string& kind = "");
    // バックアップ／復元（JSON）
    nlohmann::json exportAll();
    int importAll(const nlohmann::json& j, bool replace);
    static nlohmann::json toJson(const MemoryRow& r);
    long long count();
private:
    Database& db_;
    void ftsPut(long long id, const std::string& norm);
    void ftsDel(long long id);
};
}
