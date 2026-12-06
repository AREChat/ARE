#include "LocalLLMProvider.hpp"
#include "../../third_party/httplib.h"

namespace tp {
std::vector<std::string> LocalLLMProvider::models(){
    std::vector<std::string> r;
    try{
        httplib::Client cli(cfg_.ollamaHost, cfg_.ollamaPort); cli.set_connection_timeout(1, 0); cli.set_read_timeout(3, 0);
        auto res = cli.Get("/api/tags"); if(!res || res->status != 200) return r;
        auto j = nlohmann::json::parse(res->body, nullptr, false); if(j.is_discarded() || !j.contains("models")) return r;
        for(auto& m : j["models"]) if(m.contains("name")) r.push_back(m["name"].get<std::string>());
    }catch(...){}
    return r;
}

std::string LocalLLMProvider::model(){
    if(!cfg_.ollamaModel.empty()) return cfg_.ollamaModel;
    std::lock_guard<std::mutex> g(m_); if(!chosen_.empty()) return chosen_;
    auto ms = models(); if(!ms.empty()) chosen_ = ms[0]; return chosen_;
}

bool LocalLLMProvider::available(std::string* modelOut){
    auto ms = models(); if(ms.empty()) return false;
    std::string m = cfg_.ollamaModel;
    if(!m.empty()){ bool found = false; for(auto& x : ms) if(x == m || x.rfind(m + ":", 0) == 0) found = true; if(!found) return false; }
    else m = ms[0];
    if(modelOut) *modelOut = m; return true;
}

LLMResult LocalLLMProvider::chat(const std::vector<ChatMsg>& msgs){
    LLMResult out; std::string m; if(!available(&m)){ out.error = "ローカルLLM（Ollama）が起動していないか、モデルがありません"; return out; }
    try{
        httplib::Client cli(cfg_.ollamaHost, cfg_.ollamaPort); cli.set_connection_timeout(2, 0); cli.set_read_timeout(cfg_.llmTimeoutSec, 0); cli.set_write_timeout(10, 0);
        nlohmann::json body = {{"model", m}, {"stream", false}, {"messages", nlohmann::json::array()}, {"options", {{"temperature", 0.4}, {"num_predict", 700}}}};
        for(auto& x : msgs) body["messages"].push_back({{"role", x.role}, {"content", x.content}});
        auto res = cli.Post("/api/chat", body.dump(), "application/json");
        if(!res){ out.error = "ローカルLLMに つながりませんでした（時間切れかも）"; return out; }
        if(res->status != 200){ out.error = "ローカルLLMの エラー（" + std::to_string(res->status) + "）"; return out; }
        auto j = nlohmann::json::parse(res->body, nullptr, false);
        if(j.is_discarded() || !j.contains("message") || !j["message"].contains("content")){ out.error = "ローカルLLMの返事が読めません"; return out; }
        out.ok = true; out.text = j["message"]["content"].get<std::string>(); return out;
    }catch(const std::exception& e){ out.error = std::string("ローカルLLM: ") + e.what(); return out; }
}
}
