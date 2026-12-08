// 会話コンテキスト（短期記憶）。SQLite のローカル履歴。Supabase には保存しない。
#pragma once
#include "../database/Database.hpp"
#include "../providers/LocalLLMProvider.hpp"
#include <vector>
#include <string>

namespace tp {
class ContextManager {
public:
    ContextManager(Database& db, int maxHistory) : db_(db), max_(maxHistory) {}
    void add(const std::string& session, const std::string& role, const std::string& content);
    std::vector<ChatMsg> recent(const std::string& session, int n = -1);
    void clear(const std::string& session);
    static std::string cleanSession(const std::string& s);       // 英数字・-_ のみ・40文字まで
private:
    Database& db_; int max_;
};
}
