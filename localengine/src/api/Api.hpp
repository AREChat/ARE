#pragma once
#include "../core/AIManager.hpp"
#include "../security/LocalAuth.hpp"
#include "../../third_party/httplib.h"

namespace tp {
struct App {
    Config cfg; Database* db; QARepository* qa; SearchEngine* se; MemoryRepository* mem; ContextManager* ctx; LocalLLMProvider* llm; PathGuard* pg; AIManager* ai; LocalAuth* auth;
};
inline constexpr const char* VERSION = "1.0.0";
// 共通ユーティリティ
void sendJson(httplib::Response& res, int status, const nlohmann::json& j);
void sendError(httplib::Response& res, int status, const std::string& msg);
bool parseBody(const httplib::Request& req, httplib::Response& res, nlohmann::json& out);
// 認証・Origin・CORS（pre-routing）
void installSecurity(httplib::Server& svr, App& app);
// 各コントローラ
void registerHealth(httplib::Server& svr, App& app);
void registerChat(httplib::Server& svr, App& app);
void registerQA(httplib::Server& svr, App& app);
void registerMemory(httplib::Server& svr, App& app);
void registerFiles(httplib::Server& svr, App& app);
}
