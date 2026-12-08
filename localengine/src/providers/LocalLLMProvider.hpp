// ローカルLLM（Ollama の HTTP API）。接続先は 127.0.0.1 固定。クラウドのAPIは使わない。
#pragma once
#include "../core/Config.hpp"
#include <string>
#include <vector>
#include <mutex>

namespace tp {
struct ChatMsg { std::string role, content; };
struct LLMResult { bool ok = false; std::string text, error; };
class LocalLLMProvider {
public:
    explicit LocalLLMProvider(const Config& c) : cfg_(c) {}
    bool available(std::string* modelOut = nullptr);              // 起動していて、モデルが1つ以上ある
    LLMResult chat(const std::vector<ChatMsg>& msgs);
    std::string model();
    std::vector<std::string> models();
private:
    const Config& cfg_; std::mutex m_; std::string chosen_;
};
}
