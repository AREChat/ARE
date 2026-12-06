#pragma once
#include "../../third_party/json.hpp"
#include <string>
#include <vector>
#include <fstream>
#include <stdexcept>

namespace tp {
struct Config {
    int port = 8787;
    std::vector<std::string> allowedOrigins = {"https://arechat.github.io", "http://127.0.0.1:8765", "http://localhost:8765"};
    std::string qaJson = "../QA.json";
    std::string dataDir = "data";
    std::vector<std::string> allowedFolders;                  // ファイル検索・理解を許す場所（空なら無効）
    std::string ollamaHost = "127.0.0.1"; int ollamaPort = 11434; std::string ollamaModel = "";  // 空＝インストール済みの先頭モデルを使う
    int llmTimeoutSec = 120; int maxBodyBytes = 1024 * 1024; int requestTimeoutSec = 130;
    int maxHistory = 12;
    bool remote = false;                                       // true＝ほかの端末（スマホ・タブレット）から HTTPS の トンネル経由で つなぐ ことを 許す（合いかぎ 必須・自動ペアリングは しない）

    static Config load(const std::string& path){
        Config c; std::ifstream f(path); if(!f) return c;
        auto j = nlohmann::json::parse(f, nullptr, false); if(j.is_discarded()) throw std::runtime_error("config.json が壊れています");
        c.port = j.value("port", c.port);
        if(j.contains("allowedOrigins")) c.allowedOrigins = j["allowedOrigins"].get<std::vector<std::string>>();
        c.qaJson = j.value("qaJson", c.qaJson); c.dataDir = j.value("dataDir", c.dataDir);
        if(j.contains("allowedFolders")) c.allowedFolders = j["allowedFolders"].get<std::vector<std::string>>();
        if(j.contains("ollama")){ auto o = j["ollama"]; c.ollamaHost = o.value("host", c.ollamaHost); c.ollamaPort = o.value("port", c.ollamaPort); c.ollamaModel = o.value("model", c.ollamaModel); }
        c.llmTimeoutSec = j.value("llmTimeoutSec", c.llmTimeoutSec); c.maxBodyBytes = j.value("maxBodyBytes", c.maxBodyBytes);
        c.maxHistory = j.value("maxHistory", c.maxHistory); c.remote = j.value("remote", c.remote);
        if(c.port < 1024 || c.port > 65535) throw std::runtime_error("port は 1024〜65535");
        // 無料・ローカル専用の約束：LLM の接続先はループバックだけ許す
        if(c.ollamaHost != "127.0.0.1" && c.ollamaHost != "localhost" && c.ollamaHost != "::1") throw std::runtime_error("ollama.host はローカル（127.0.0.1）のみ設定できます");
        return c;
    }
};
}
