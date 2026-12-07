#include "AIManager.hpp"
#include "../util/Text.hpp"
#include <chrono>
#include <regex>

namespace tp {
static bool has(const std::string& s, const char* w){ return s.find(w) != std::string::npos; }

std::string AIManager::classify(const std::string& m){
    std::string n = trim(m);
    if(has(n, "覚えてる") || has(n, "おぼえてる") || has(n, "記憶を見せ") || has(n, "記憶一覧") || has(n, "何を覚え") || has(n, "なにを覚え") || has(n, "覚えていること")) return "memory-recall";
    if(has(n, "覚えて") || has(n, "おぼえて") || has(n, "記憶して") || has(n, "メモして") || has(n, "メモしておいて")) return "memory-save";
    if(n.rfind("ファイル検索", 0) == 0 || n.rfind("ファイルを探", 0) == 0 || n.rfind("ファイルをさが", 0) == 0) return "file-search";
    if(n.rfind("文字数", 0) == 0 || n.rfind("テキスト解析", 0) == 0 || n.rfind("文章を分析", 0) == 0) return "text-analyze";
    if(tools::calcFromText(n)) return "calc";
    return "question";
}

nlohmann::json AIManager::reply(const std::string& text, const std::string& via, const std::string& intent, nlohmann::json extra){
    nlohmann::json j = {{"ok", true}, {"reply", text}, {"via", via}, {"intent", intent}};
    for(auto it = extra.begin(); it != extra.end(); ++it) j[it.key()] = it.value();
    return j;
}

static std::string stripAfterColon(const std::string& s){
    for(const char* c : {"：", ":"}){ auto p = s.find(c); if(p != std::string::npos) return trim(s.substr(p + strlen(c))); }
    return "";
}

nlohmann::json AIManager::chat(const nlohmann::json& req){
    auto t0 = std::chrono::steady_clock::now();
    std::string msg = trim(req.value("message", "")); if(msg.empty()) throw std::invalid_argument("message が空です");
    if(cpLen(msg) > 2000) throw std::invalid_argument("message が長すぎます（2000文字まで）");
    std::string session = ContextManager::cleanSession(req.value("session", "default"));
    std::string persona = req.value("persona", ""); bool qaFirst = req.value("qaFirst", true); bool useLLM = req.value("useLLM", true);
    std::vector<Attachment> att;
    if(req.contains("attachments") && req["attachments"].is_array()) for(auto& a : req["attachments"]){ if(att.size() >= 3) break; if(a.is_object() && a.contains("text") && a["text"].is_string()) att.push_back({a.value("name", "file"), a["text"].get<std::string>()}); }
    auto done = [&](nlohmann::json j, bool remember = true){
        if(remember){ ctx_.add(session, "user", msg); ctx_.add(session, "assistant", j.value("reply", "")); }
        j["ms"] = (int)std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::steady_clock::now() - t0).count(); return j;
    };

    std::string intent = classify(msg);

    if(intent == "memory-save"){
        std::string text = msg;
        static const std::regex trig("(を|って|こと)?(覚えておいて|おぼえておいて|覚えて|おぼえて|記憶して|メモしておいて|メモして)(ね|ください|下さい|ほしい|欲しい)?[。！!、,]*");
        text = trim(std::regex_replace(text, trig, "")); if(text.empty()) text = stripAfterColon(msg);
        if(text.empty()) return done(reply("何を覚えればいいか、いっしょに書いてね。（例：「好きな色は青、覚えて」）", "memory-proposal", intent), false);
        return done(reply("「" + text + "」を、このPCの中だけの記憶に保存しますか？ 保存するときは「保存」ボタンを押してね。（まだ保存していません）", "memory-proposal", intent,
                          {{"memoryProposal", {{"kind", "long"}, {"text", text}}}}));
    }
    if(intent == "memory-recall"){
        auto rows = mem_.list("", 8, 0);
        if(rows.empty()) return done(reply("まだ、覚えていることはありません。「〇〇って覚えて」と話しかけてね。", "memory", intent));
        std::string r = "覚えていることは、これだよ。\n"; for(auto& x : rows) r += "・" + x.text + "\n";
        nlohmann::json src = nlohmann::json::array(); for(auto& x : rows) src.push_back({{"type", "memory"}, {"id", x.id}});
        return done(reply(trim(r), "memory", intent, {{"sources", src}}));
    }
    if(intent == "calc"){
        auto c = tools::calcFromText(msg);
        return done(reply(c->first + " = " + tools::formatNumber(c->second), "calc", intent));
    }
    if(intent == "file-search"){
        std::string q = stripAfterColon(msg); if(q.empty()){ q = msg; for(const char* w : {"ファイル検索", "ファイルを探して", "ファイルをさがして", "ファイルを探す"}){ auto p = q.find(w); if(p != std::string::npos) q.erase(p, strlen(w)); } q = trim(q); }
        try{
            auto r = tools::searchFiles(pg_, q, "", 5); std::string t;
            if(r["hits"].empty()) t = "「" + q + "」は、許可フォルダの中に見つかりませんでした。"; else{ t = "「" + q + "」が見つかったファイル：\n"; for(auto& h : r["hits"]) t += "・" + h["file"].get<std::string>() + "　" + h["snippet"].get<std::string>() + "\n"; }
            return done(reply(trim(t), "file", intent, {{"files", r["hits"]}}));
        }catch(const std::exception& e){ return done(reply(std::string("ファイル検索は使えません：") + e.what(), "file", intent)); }
    }
    if(intent == "text-analyze"){
        std::string body = stripAfterColon(msg); if(body.empty() && !att.empty()) body = att[0].text;
        if(body.empty()) return done(reply("調べたい文章を「文字数：ここに文章」の形で書いてね。", "tool", intent), false);
        auto a = tools::analyzeText(body);
        return done(reply("文字数 " + std::to_string(a["chars"].get<size_t>()) + "（空白をのぞく " + std::to_string(a["charsNoSpace"].get<size_t>()) + "）、行数 " + std::to_string(a["lines"].get<size_t>()) + "、日本語 " + std::to_string(a["japanese"].get<size_t>()) + " 文字。", "tool", intent, {{"analysis", a}}));
    }

    // ---- 質問：QA検索 → 記憶検索 → ローカルLLM ----
    auto hits = se_.search(msg, 5);
    nlohmann::json srcs = nlohmann::json::array();
    for(auto& h : hits) srcs.push_back({{"type", "qa"}, {"id", h.item->id}, {"score", h.score}, {"key", h.key}, {"how", h.how}});
    if(qaFirst && att.empty() && !hits.empty() && hits[0].score >= SearchEngine::STRICT_SCORE && cpLen(msg) <= 120)
        return done(reply(hits[0].item->answer, "qa", intent, {{"sources", srcs}, {"confidence", hits[0].score}}));

    std::vector<QAHit> cand; for(auto& h : hits) if(h.score >= SearchEngine::WEAK) cand.push_back(h);
    auto mems = mem_.search(msg, 3); std::vector<std::pair<MemoryRow, double>> memUse; for(auto& m : mems) if(m.second >= 0.6) memUse.push_back(m);
    for(auto& m : memUse) srcs.push_back({{"type", "memory"}, {"id", m.first.id}, {"score", m.second}});

    std::string model; bool avail = useLLM && llm_.available(&model);
    if(avail){
        auto msgs = PromptBuilder::build(persona, ctx_.recent(session), msg, cand, memUse, att);
        auto r = llm_.chat(msgs);
        if(r.ok){
            auto v = ResponseValidator::check(r.text);
            if(v.ok) return done(reply(v.text, "llm", intent, {{"sources", srcs}, {"model", model}, {"validator", v.note}}));
        }
    }
    // ローカルLLMが使えない／失敗：QA・記憶だけで答える（勝手にクラウドへ切り替えない）
    if(!cand.empty()){
        std::string t = (cand[0].score >= SearchEngine::STRICT_SCORE ? "" : "ぴったりではないけれど、近い質問の答えだよ。\n") + cand[0].item->answer;
        return done(reply(t, "qa-weak", intent, {{"sources", srcs}, {"confidence", cand[0].score}, {"llmAvailable", false}}));
    }
    if(!memUse.empty()) return done(reply("覚えていることの中に、関係しそうなものがあったよ。\n・" + memUse[0].first.text, "memory", intent, {{"sources", srcs}, {"llmAvailable", false}}));
    return done(reply(useLLM ? "いまはローカルAI（Ollama）が動いていないので、QAと記憶にあることだけ答えられます。AIを動かすには、Ollamaを起動してモデルを入れてください。（クラウドのAIには、勝手につなぎません）"
                             : "QAの中に、答えが見つかりませんでした。", "fallback", intent, {{"sources", srcs}, {"llmAvailable", false}}));
}
}
