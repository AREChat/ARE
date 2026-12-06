#include "Api.hpp"
#include <chrono>
#include <atomic>
#include <mutex>

namespace tp {
void sendJson(httplib::Response& res, int status, const nlohmann::json& j){ res.status = status; res.set_content(j.dump(), "application/json; charset=utf-8"); }
void sendError(httplib::Response& res, int status, const std::string& msg){ sendJson(res, status, {{"ok", false}, {"error", msg}}); }
bool parseBody(const httplib::Request& req, httplib::Response& res, nlohmann::json& out){
    out = nlohmann::json::parse(req.body.empty() ? "{}" : req.body, nullptr, false);
    if(out.is_discarded() || !out.is_object()){ sendError(res, 400, "JSON の形が正しくありません"); return false; }
    return true;
}

// Host が 127.0.0.1 / localhost / [::1]（ポートつき可）か。 トンネル（別の住所）や DNS リバインディングを ここで 見分ける
static bool hostIsLoopback(const httplib::Request& req){
    std::string h = req.get_header_value("Host"); if(h.empty()) return true;
    for(auto& c : h) c = (char)std::tolower((unsigned char)c);
    auto cut = h.find(':'); std::string name = h.rfind("[", 0) == 0 ? h.substr(0, h.find(']') + 1) : (cut == std::string::npos ? h : h.substr(0, cut));
    return name == "127.0.0.1" || name == "localhost" || name == "[::1]";
}
// トンネルや プロキシが つける ヘッダー（ひとつでも あれば「このPCの ブラウザ」ではない）
static bool viaProxy(const httplib::Request& req){
    static const char* K[] = {"X-Forwarded-For", "X-Forwarded-Host", "Forwarded", "X-Real-IP", "CF-Connecting-IP", "CF-Ray", "Tailscale-User-Login", "Tailscale-User-Name", "Via", "X-Forwarded-Proto"};
    for(auto k : K) if(req.has_header(k)) return true;
    return false;
}
// 合いかぎの まちがいが 多すぎる とき（総当たり）の いっせい 停止：1分に 30回を こえたら 60秒 ことわる
static std::mutex g_failMx; static long long g_failWin = 0; static int g_fails = 0; static long long g_lockUntil = 0;
static long long nowSec(){ return std::chrono::duration_cast<std::chrono::seconds>(std::chrono::steady_clock::now().time_since_epoch()).count(); }

void installSecurity(httplib::Server& svr, App& app){
    svr.set_pre_routing_handler([&app](const httplib::Request& req, httplib::Response& res){
        if(!app.cfg.remote && !hostIsLoopback(req)){ sendError(res, 403, "このPCの 中（127.0.0.1）からだけ つかえます。 スマホ・タブレットから つなぐ ときは --remote で 起動します"); return httplib::Server::HandlerResponse::Handled; }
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
        {   std::lock_guard<std::mutex> lk(g_failMx); long long t = nowSec();
            if(t < g_lockUntil){ sendError(res, 429, "しばらく まってください"); return httplib::Server::HandlerResponse::Handled; } }
        if(!app.auth->tokenOk(req.get_header_value("X-Tomopee-Token"))){
            { std::lock_guard<std::mutex> lk(g_failMx); long long t = nowSec(); if(t - g_failWin > 60){ g_failWin = t; g_fails = 0; } if(++g_fails > 30) g_lockUntil = t + 60; }
            sendError(res, 401, "合いかぎ（トークン）が違います"); return httplib::Server::HandlerResponse::Handled; }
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
    svr.Get("/api/health", [&app](const httplib::Request&, httplib::Response& res){ sendJson(res, 200, {{"ok", true}, {"name", "ARE_LocalEngine"}, {"version", VERSION}, {"remote", app.cfg.remote}}); });
    // 自動ペアリング（合いかぎを ARE に 貼らなくて よい）。 Origin が ある（＝ブラウザ）＋ allowedOrigins に ある サイト だけ。 ほかの サイトは pre-routing で 403、 Origin なし（curl など）も 403
    svr.Get("/api/pair", [&app](const httplib::Request& req, httplib::Response& res){
        std::string origin = req.get_header_value("Origin");
        if(origin.empty() || !app.auth->originAllowed(origin)){ sendError(res, 403, "ブラウザ（許可ずみの サイト）からだけ つかえます"); return; }
        if(!hostIsLoopback(req) || viaProxy(req)){ sendError(res, 403, "このPCの ブラウザからだけ じどうで つながります。 ほかの端末は 合いかぎ（接続コード）を 使います"); return; }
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
