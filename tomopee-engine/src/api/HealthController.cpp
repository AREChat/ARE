#include "Api.hpp"
#include <chrono>

namespace tp {
void sendJson(httplib::Response& res, int status, const nlohmann::json& j){ res.status = status; res.set_content(j.dump(), "application/json; charset=utf-8"); }
void sendError(httplib::Response& res, int status, const std::string& msg){ sendJson(res, status, {{"ok", false}, {"error", msg}}); }
bool parseBody(const httplib::Request& req, httplib::Response& res, nlohmann::json& out){
    out = nlohmann::json::parse(req.body.empty() ? "{}" : req.body, nullptr, false);
    if(out.is_discarded() || !out.is_object()){ sendError(res, 400, "JSON の形が正しくありません"); return false; }
    return true;
}

void installSecurity(httplib::Server& svr, App& app){
    svr.set_pre_routing_handler([&app](const httplib::Request& req, httplib::Response& res){
        std::string origin = req.get_header_value("Origin");
        if(!origin.empty()){
            if(!app.auth->originAllowed(origin)){ sendError(res, 403, "このサイト（Origin）は許可されていません"); return httplib::Server::HandlerResponse::Handled; }
            res.set_header("Access-Control-Allow-Origin", origin); res.set_header("Vary", "Origin");
            res.set_header("Access-Control-Allow-Headers", "Content-Type, X-Tomopee-Token");
            res.set_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
            res.set_header("Access-Control-Allow-Private-Network", "true"); res.set_header("Access-Control-Max-Age", "600");
        }
        if(req.method == "OPTIONS"){ res.status = 204; return httplib::Server::HandlerResponse::Handled; }
        res.set_header("Cache-Control", "no-store"); res.set_header("X-Content-Type-Options", "nosniff");
        if(req.method == "GET" && req.path == "/api/health") return httplib::Server::HandlerResponse::Unhandled;   // 稼働確認だけは合いかぎ不要（中身は最小）
        if(req.method == "GET" && req.path == "/api/pair") return httplib::Server::HandlerResponse::Unhandled;   // 自動ペアリング：許可ずみの サイト（Origin）の ブラウザにだけ 合いかぎを わたす（下の handler で Origin を かならず 確認）
        if(!app.auth->tokenOk(req.get_header_value("X-Tomopee-Token"))){ sendError(res, 401, "合いかぎ（トークン）が違います"); return httplib::Server::HandlerResponse::Handled; }
        return httplib::Server::HandlerResponse::Unhandled;
    });
    svr.set_exception_handler([](const httplib::Request&, httplib::Response& res, std::exception_ptr ep){
        try{ if(ep) std::rethrow_exception(ep); }
        catch(const std::invalid_argument& e){ sendError(res, 400, e.what()); return; }
        catch(const std::exception& e){ sendError(res, 500, std::string("内部エラー：") + e.what()); return; }
        catch(...){}
        sendError(res, 500, "内部エラー");
    });
    svr.set_error_handler([](const httplib::Request&, httplib::Response& res){ if(res.body.empty()) sendError(res, res.status, res.status == 404 ? "そのAPIはありません" : "エラー"); });
}

void registerHealth(httplib::Server& svr, App& app){
    svr.Get("/api/health", [](const httplib::Request&, httplib::Response& res){ sendJson(res, 200, {{"ok", true}, {"name", "ARE_Tomopee_Engine"}, {"version", VERSION}}); });
    // 自動ペアリング（合いかぎを ARE に 貼らなくて よい）。 Origin が ある（＝ブラウザ）＋ allowedOrigins に ある サイト だけ。 ほかの サイトは pre-routing で 403、 Origin なし（curl など）も 403
    svr.Get("/api/pair", [&app](const httplib::Request& req, httplib::Response& res){
        std::string origin = req.get_header_value("Origin");
        if(origin.empty() || !app.auth->originAllowed(origin)){ sendError(res, 403, "ブラウザ（許可ずみの サイト）からだけ つかえます"); return; }
        sendJson(res, 200, {{"ok", true}, {"token", app.auth->token()}});
    });
    svr.Get("/api/engine/status", [&app](const httplib::Request&, httplib::Response& res){
        std::string model; bool av = app.llm->available(&model); auto rep = app.qa->report();
        sendJson(res, 200, {{"ok", true}, {"version", VERSION},
            {"qa", {{"total", rep.total}, {"valid", rep.valid}, {"invalid", rep.invalid}, {"duplicateKeys", rep.duplicateKeys}, {"indexed", app.qa->items().size()}, {"source", app.qa->sourcePath()}}},
            {"memory", {{"count", app.mem->count()}}}, {"fts5Trigram", app.db->hasFts5Trigram()},
            {"llm", {{"available", av}, {"model", model}, {"models", app.llm->models()}}},
            {"files", {{"allowedFolders", app.pg->roots().size()}}},
            {"network", {{"supabase", "unused"}, {"paidApi", "unused"}, {"bind", "127.0.0.1"}}}});
    });
}
}
