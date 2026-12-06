#pragma once
#include "SearchEngine.hpp"
#include "../database/MemoryRepository.hpp"
#include "../providers/LocalLLMProvider.hpp"

namespace tp {
struct Attachment { std::string name, text; };
class PromptBuilder {
public:
    static std::vector<ChatMsg> build(const std::string& persona, const std::vector<ChatMsg>& history, const std::string& question,
                                       const std::vector<QAHit>& qa, const std::vector<std::pair<MemoryRow, double>>& mem, const std::vector<Attachment>& att);
};
}
