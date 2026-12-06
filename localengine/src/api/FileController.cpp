#include "Api.hpp"
namespace tp {
// 読み取り専用。許可フォルダ（config の allowedFolders）の外には出ない。外部へは送らない。
void registerFiles(httplib::Server& svr, App& app){
    auto wrap = [](httplib::Response& res, auto fn){ try{ sendJson(res, 200, [&]{ auto j = fn(); j["ok"] = true; return j; }()); }catch(const std::runtime_error& e){ sendError(res, 400, e.what()); } };
    svr.Post("/api/file/analyze", [&app, wrap](const httplib::Request& req, httplib::Response& res){ nlohmann::json b; if(!parseBody(req, res, b)) return; wrap(res, [&]{ return tools::analyzeFile(*app.pg, b.value("path", "")); }); });
    svr.Post("/api/file/read", [&app, wrap](const httplib::Request& req, httplib::Response& res){ nlohmann::json b; if(!parseBody(req, res, b)) return; wrap(res, [&]{ return tools::readFile(*app.pg, b.value("path", ""), 20000); }); });
    svr.Post("/api/files/search", [&app, wrap](const httplib::Request& req, httplib::Response& res){ nlohmann::json b; if(!parseBody(req, res, b)) return; wrap(res, [&]{ return tools::searchFiles(*app.pg, b.value("query", ""), b.value("folder", ""), std::max(1, std::min(b.value("limit", 10), 50))); }); });
    svr.Post("/api/text/analyze", [](const httplib::Request& req, httplib::Response& res){ nlohmann::json b; if(!parseBody(req, res, b)) return; auto j = tools::analyzeText(b.value("text", "")); j["ok"] = true; sendJson(res, 200, j); });
    svr.Post("/api/calc", [](const httplib::Request& req, httplib::Response& res){
        nlohmann::json b; if(!parseBody(req, res, b)) return;
        try{ auto v = tools::calc(b.value("expr", "")); if(!v){ sendError(res, 400, "式ではありません"); return; } sendJson(res, 200, {{"ok", true}, {"result", *v}, {"text", tools::formatNumber(*v)}}); }
        catch(const std::exception& e){ sendError(res, 400, e.what()); }
    });
}
}
