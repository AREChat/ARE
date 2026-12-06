#include "Api.hpp"
#include "../util/Text.hpp"
#include <chrono>
#include <fstream>
#include <filesystem>
namespace tp {
void registerMemory(httplib::Server& svr, App& app){
    // 保存前の確認：confirm:true が無ければ保存しない（ユーザーが許可した情報だけ保存）
    svr.Post("/api/memory/save", [&app](const httplib::Request& req, httplib::Response& res){
        nlohmann::json b; if(!parseBody(req, res, b)) return;
        std::string kind = b.value("kind", "long"), text = b.value("text", ""), tags = b.value("tags", "");
        if(!MemoryRepository::validKind(kind)) throw std::invalid_argument("kind は short / long / knowledge / work");
        if(!b.value("confirm", false)){ sendJson(res, 200, {{"ok", false}, {"needConfirm", true}, {"preview", {{"kind", kind}, {"text", text}, {"tags", tags}}}, {"message", "保存してよいか確認してください（confirm:true で保存）"}}); return; }
        long long id = app.mem->save(kind, text, tags); MemoryRow r; app.mem->get(id, r); sendJson(res, 200, {{"ok", true}, {"item", MemoryRepository::toJson(r)}});
    });
    svr.Put(R"(/api/memory/(\d+))", [&app](const httplib::Request& req, httplib::Response& res){
        nlohmann::json b; if(!parseBody(req, res, b)) return; long long id = std::stoll(req.matches[1]);
        std::string kind = b.value("kind", ""); bool ok = app.mem->update(id, b.value("text", ""), b.value("tags", ""), kind.empty() ? nullptr : &kind);
        if(!ok){ sendError(res, 404, "その記憶はありません"); return; } MemoryRow r; app.mem->get(id, r); sendJson(res, 200, {{"ok", true}, {"item", MemoryRepository::toJson(r)}});
    });
    svr.Delete(R"(/api/memory/(\d+))", [&app](const httplib::Request& req, httplib::Response& res){
        if(!app.mem->remove(std::stoll(req.matches[1]))){ sendError(res, 404, "その記憶はありません"); return; } sendJson(res, 200, {{"ok", true}});
    });
    svr.Post("/api/memory/search", [&app](const httplib::Request& req, httplib::Response& res){
        nlohmann::json b; if(!parseBody(req, res, b)) return; std::string q = b.value("query", ""); if(trim(q).empty()) throw std::invalid_argument("query が空です");
        nlohmann::json out = nlohmann::json::array(); for(auto& h : app.mem->search(q, std::max(1, std::min(b.value("limit", 5), 50)), b.value("kind", ""))){ auto j = MemoryRepository::toJson(h.first); j["score"] = h.second; out.push_back(j); }
        sendJson(res, 200, {{"ok", true}, {"items", out}});
    });
    svr.Get("/api/memory/list", [&app](const httplib::Request& req, httplib::Response& res){
        std::string kind = req.has_param("kind") ? req.get_param_value("kind") : ""; if(!kind.empty() && !MemoryRepository::validKind(kind)) throw std::invalid_argument("kind が不正です");
        int limit = req.has_param("limit") ? std::atoi(req.get_param_value("limit").c_str()) : 50, off = req.has_param("offset") ? std::atoi(req.get_param_value("offset").c_str()) : 0;
        nlohmann::json out = nlohmann::json::array(); for(auto& r : app.mem->list(kind, limit <= 0 ? 50 : limit, off)) out.push_back(MemoryRepository::toJson(r));
        sendJson(res, 200, {{"ok", true}, {"items", out}, {"total", app.mem->count()}});
    });
    svr.Get("/api/memory/export", [&app](const httplib::Request&, httplib::Response& res){ auto j = app.mem->exportAll(); j["ok"] = true; sendJson(res, 200, j); });
    // data/backups にファイルとして保存（Git管理対象外）
    svr.Post("/api/memory/backup", [&app](const httplib::Request&, httplib::Response& res){
        auto j = app.mem->exportAll(); long long t = std::chrono::duration_cast<std::chrono::seconds>(std::chrono::system_clock::now().time_since_epoch()).count();
        std::filesystem::path dir = std::filesystem::path(app.cfg.dataDir) / "backups"; std::filesystem::create_directories(dir);
        std::string name = "memory-" + std::to_string(t) + ".json"; std::ofstream(dir / name) << j.dump(1);
        sendJson(res, 200, {{"ok", true}, {"file", name}, {"count", j["items"].size()}});
    });
    svr.Post("/api/memory/restore", [&app](const httplib::Request& req, httplib::Response& res){
        nlohmann::json b; if(!parseBody(req, res, b)) return; if(!b.contains("backup")) throw std::invalid_argument("backup がありません");
        int n = app.mem->importAll(b["backup"], b.value("replace", false)); sendJson(res, 200, {{"ok", true}, {"restored", n}});
    });
}
}
