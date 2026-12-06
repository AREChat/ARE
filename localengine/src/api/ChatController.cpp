#include "Api.hpp"
namespace tp {
void registerChat(httplib::Server& svr, App& app){
    svr.Post("/api/chat", [&app](const httplib::Request& req, httplib::Response& res){
        nlohmann::json b; if(!parseBody(req, res, b)) return;
        sendJson(res, 200, app.ai->chat(b));
    });
    svr.Post("/api/chat/clear", [&app](const httplib::Request& req, httplib::Response& res){
        nlohmann::json b; if(!parseBody(req, res, b)) return;
        app.ctx->clear(ContextManager::cleanSession(b.value("session", "default"))); sendJson(res, 200, {{"ok", true}});
    });
}
}
