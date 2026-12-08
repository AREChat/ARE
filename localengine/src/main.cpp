// ARE_LocalEngine ―― カスタマイズAI の ローカルエンジン。127.0.0.1 だけで待ち受け、Supabase・有料APIへはつながない。
#include "api/Api.hpp"
#include <iostream>
#include <csignal>
#include <filesystem>
#include <vector>
#include <cstdlib>
#ifdef _WIN32
#include <windows.h>
#endif
namespace fs = std::filesystem;
static httplib::Server* g_srv = nullptr;
static void onSig(int){ if(g_srv) g_srv->stop(); }

#ifdef _WIN32
// Windows の コンソールは ふつう 日本語（CP932）。 このプログラムは UTF-8 で 書くので、そのままだと 文字化けする。
// 起動中だけ コンソールを UTF-8（65001）に して、おわったら もとに もどす。
static UINT g_oldOutCP = 0, g_oldInCP = 0;
static void restoreConsole(){ if(g_oldOutCP) SetConsoleOutputCP(g_oldOutCP); if(g_oldInCP) SetConsoleCP(g_oldInCP); }
static BOOL WINAPI onConsoleCtrl(DWORD t){ if(t == CTRL_C_EVENT || t == CTRL_BREAK_EVENT || t == CTRL_CLOSE_EVENT){ if(g_srv) g_srv->stop(); restoreConsole(); return t == CTRL_CLOSE_EVENT ? FALSE : TRUE; } return FALSE; }
static void setupConsole(){
    g_oldOutCP = GetConsoleOutputCP(); g_oldInCP = GetConsoleCP();
    SetConsoleOutputCP(CP_UTF8); SetConsoleCP(CP_UTF8);
    std::atexit(restoreConsole); SetConsoleCtrlHandler(onConsoleCtrl, TRUE);
}
#else
static void setupConsole(){}
#endif

int main(int argc, char** argv){
    setupConsole();
    std::string cfgPath = "config/config.json"; bool analyzeOnly = false, remoteFlag = false;
    for(int i = 1; i < argc; i++){ std::string a = argv[i]; if(a == "--config" && i + 1 < argc) cfgPath = argv[++i]; else if(a == "--analyze") analyzeOnly = true; else if(a == "--remote") remoteFlag = true;
        else if(a == "--help"){ std::cout << "使い方: localengine [--config config.json] [--analyze] [--remote]\n  --analyze  QA.json を検査して結果を出して終了\n  --remote   スマホ・タブレットから HTTPS トンネル経由で つなぐことを 許す（合いかぎ 必須）\n"; return 0; } }
    try{
        if(!fs::exists(cfgPath) && fs::exists("config/config.example.json")) cfgPath = "config/config.example.json";
        tp::App app; app.cfg = tp::Config::load(cfgPath); if(remoteFlag) app.cfg.remote = true;
        fs::create_directories(fs::path(app.cfg.dataDir) / "backups");
        // 記憶の ファイル：engine.db。 以前の 版の ファイル（data の 中の ただ 1つの .db）が あれば 名前を かえて そのまま つかう
        fs::path dbPath = fs::path(app.cfg.dataDir) / "engine.db";
        if(!fs::exists(dbPath)){
            std::vector<fs::path> olds; for(auto& e : fs::directory_iterator(app.cfg.dataDir)){ if(e.is_regular_file() && e.path().extension() == ".db") olds.push_back(e.path()); }
            if(olds.size() == 1){ std::error_code ec; fs::rename(olds[0], dbPath, ec); for(const char* sx : {"-wal", "-shm"}){ fs::path o = olds[0]; o += sx; if(fs::exists(o)){ fs::path n = dbPath; n += sx; fs::rename(o, n, ec); } } }
        }
        tp::Database db(dbPath.string());
        tp::QARepository qa(db); tp::SearchEngine se(qa);
        auto rep = qa.load(app.cfg.qaJson); se.rebuild();
        std::cout << "[QA] " << rep.total << "件（使える " << rep.valid << " / 不正 " << rep.invalid << " / キー重複 " << rep.duplicateKeys << "）\n";
        if(analyzeOnly){ std::cout << rep.toJson().dump(2) << "\n"; return 0; }
        tp::MemoryRepository mem(db); tp::ContextManager ctx(db, app.cfg.maxHistory); tp::LocalLLMProvider llm(app.cfg); tp::PathGuard pg(app.cfg.allowedFolders);
        tp::LocalAuth auth((fs::path(app.cfg.dataDir) / "token.txt").string(), app.cfg.allowedOrigins);
        tp::AIManager ai(app.cfg, db, qa, se, mem, ctx, llm, pg);
        app.db = &db; app.qa = &qa; app.se = &se; app.mem = &mem; app.ctx = &ctx; app.llm = &llm; app.pg = &pg; app.ai = &ai; app.auth = &auth;

        httplib::Server svr; g_srv = &svr; std::signal(SIGINT, onSig); std::signal(SIGTERM, onSig);
        svr.set_payload_max_length((size_t)app.cfg.maxBodyBytes); svr.set_read_timeout(15, 0); svr.set_write_timeout(15, 0);
        svr.new_task_queue = []{ return new httplib::ThreadPool(8); };
        tp::installSecurity(svr, app); tp::registerHealth(svr, app); tp::registerChat(svr, app); tp::registerQA(svr, app); tp::registerMemory(svr, app); tp::registerFiles(svr, app);

        std::string model; bool av = llm.available(&model);
        std::cout << "[LLM] " << (av ? "ローカルLLM: " + model : "ローカルLLMは見つかりません（Ollama未起動でもQA・記憶は使えます）") << "\n";
        std::cout << "[API] http://127.0.0.1:" << app.cfg.port << "   （このPCの中だけで待ち受けています）\n";
        std::cout << "[合いかぎ] 自動で AREに わたされます（はりつけ不要）。 手動で 使う ときは token.txt（人に見せないでください）\n";
        if(app.cfg.remote){
            std::cout << "[スマホ・タブレット] リモート接続: オン。 HTTPS の トンネル（例: cloudflared tunnel --url http://127.0.0.1:" << app.cfg.port << " ／ tailscale serve）の URL と、つぎの 接続コードを、スマホの ARE の ローカルエンジン せっていに 入れます\n";
            std::cout << "[接続コード] LE1." << auth.token() << "   （人に 見せないでください）\n";
        }
        std::cout << "[停止] Ctrl+C\n" << std::flush;
        if(!svr.bind_to_port("127.0.0.1", app.cfg.port)){ std::cerr << "ポート " << app.cfg.port << " を使えません（すでに起動していませんか？）\n"; return 2; }
        svr.listen_after_bind();
    }catch(const std::exception& e){ std::cerr << "起動に失敗：" << e.what() << "\n"; return 1; }
    return 0;
}
