// 統合制御：質問分類 → ツール／QA検索／記憶検索 → ローカルLLM → 回答検証
#pragma once
#include "Config.hpp"
#include "SearchEngine.hpp"
#include "ContextManager.hpp"
#include "PromptBuilder.hpp"
#include "ResponseValidator.hpp"
#include "Tools.hpp"
#include "../providers/LocalLLMProvider.hpp"
#include "../database/MemoryRepository.hpp"

namespace tp {
class AIManager {
public:
    AIManager(const Config& c, Database& db, QARepository& qa, SearchEngine& se, MemoryRepository& mem, ContextManager& ctx, LocalLLMProvider& llm, PathGuard& pg)
        : cfg_(c), db_(db), qa_(qa), se_(se), mem_(mem), ctx_(ctx), llm_(llm), pg_(pg) {}
    nlohmann::json chat(const nlohmann::json& req);
    static std::string classify(const std::string& msg);          // calc / memory-save / memory-recall / file-search / text-analyze / question
private:
    const Config& cfg_; Database& db_; QARepository& qa_; SearchEngine& se_; MemoryRepository& mem_; ContextManager& ctx_; LocalLLMProvider& llm_; PathGuard& pg_;
    nlohmann::json reply(const std::string& text, const std::string& via, const std::string& intent, nlohmann::json extra = nlohmann::json::object());
};
}
