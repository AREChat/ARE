#include "Api.hpp"
#include "../util/Text.hpp"
namespace tp {
void registerQA(httplib::Server& svr, App& app){
    svr.Post("/api/qa/search", [&app](const httplib::Request& req, httplib::Response& res){
        nlohmann::json b; if(!parseBody(req, res, b)) return;
        std::string q = b.value("query", ""); if(trim(q).empty()) throw std::invalid_argument("query が空です"); if(cpLen(q) > 500) throw std::invalid_argument("query が長すぎます");
        int limit = std::max(1, std::min(b.value("limit", 5), 20));
        nlohmann::json out = nlohmann::json::array();
        for(auto& h : app.se->search(q, limit)) out.push_back({{"id", h.item->id}, {"score", h.score}, {"matchedKey", h.key}, {"how", h.how}, {"keywords", h.item->keys}, {"answer", h.item->answer}, {"strict", h.score >= SearchEngine::STRICT_SCORE}});
        sendJson(res, 200, {{"ok", true}, {"hits", out}});
    });
    svr.Get("/api/qa/report", [&app](const httplib::Request&, httplib::Response& res){ auto j = app.qa->report().toJson(); j["ok"] = true; sendJson(res, 200, j); });
    svr.Post("/api/qa/reload", [&app](const httplib::Request& req, httplib::Response& res){
        nlohmann::json b; if(!parseBody(req, res, b)) return;
        auto r = app.qa->load(app.cfg.qaJson, b.value("force", false)); app.se->rebuild(); auto j = r.toJson(); j["ok"] = true; sendJson(res, 200, j);
    });
}
}
