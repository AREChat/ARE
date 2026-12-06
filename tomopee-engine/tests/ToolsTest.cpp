#include "TestUtil.hpp"
#include "core/Tools.hpp"
#include "core/ResponseValidator.hpp"
#include "core/AIManager.hpp"
#include <filesystem>
#include <fstream>
using namespace tp;
int main(){
    CHECK(*tools::calc("1+2*3") == 7); CHECK(*tools::calc("(1+2)*3") == 9); CHECK(*tools::calc("２＋３") == 5); CHECK(*tools::calc("2^10") == 1024); CHECK(*tools::calc("10%3") == 1);
    CHECK(*tools::calc("-3+5") == 2); CHECK(*tools::calc("7/2") == 3.5);
    bool t = false; try{ tools::calc("1/0"); }catch(const std::runtime_error&){ t = true; } CHECK(t);
    CHECK(!tools::calc("こんにちは").has_value());
    auto c = tools::calcFromText("3+4*2は？"); CHECK(c && c->second == 11);
    auto c2 = tools::calcFromText("計算 (1+2)×3"); CHECK(c2 && c2->second == 9);
    CHECK(!tools::calcFromText("ARE の使い方を教えて"));
    CHECK(!tools::calcFromText("2026年12月6日にAREのバージョン1.2を公開する予定です。よろしくお願いします。"));
    CHECK(AIManager::classify("好きな色は青、覚えて") == "memory-save");
    CHECK(AIManager::classify("私のこと覚えてる？") == "memory-recall");
    CHECK(AIManager::classify("12*12は") == "calc");
    CHECK(AIManager::classify("ファイル検索：企画") == "file-search");
    CHECK(AIManager::classify("AREのグループ通話はできる？") == "question");
    auto a = tools::analyzeText("あいう\nabc 123"); CHECK(a["chars"] == 11 && a["lines"] == 2);
    // ResponseValidator
    auto v = ResponseValidator::check("<think>内緒</think>こんにちは！ キーは sk-abcdefghijklmnopqrstu です"); CHECK(v.ok && v.text.find("内緒") == std::string::npos && v.text.find("sk-abc") == std::string::npos, v.text);
    CHECK(!ResponseValidator::check("   ").ok);
    std::string loop; for(int i = 0; i < 10; i++) loop += "同じ行\n"; auto lv = ResponseValidator::check("はじめ\n" + loop); CHECK(lv.ok && lv.note.find("loop") != std::string::npos);
    // ファイル理解
    std::string tmp = std::filesystem::temp_directory_path().string() + "/tp_files_test"; std::filesystem::remove_all(tmp); std::filesystem::create_directories(tmp + "/sub");
    { std::ofstream(tmp + "/a.csv") << "name,age\nたろう,10\nはなこ,12\n"; std::ofstream(tmp + "/b.json") << R"([{"x":1,"y":2},{"x":3}])"; std::ofstream(tmp + "/sub/c.md") << "# 見出し\n本文に企画書という言葉があります\n## 小見出し\n"; std::ofstream(tmp + "/d.exe") << "MZ"; }
    PathGuard g({tmp});
    auto csv = tools::analyzeFile(g, "a.csv"); CHECK(csv["csv"]["rows"] == 2 && csv["csv"]["columns"][1]["numeric"] == true, csv.dump());
    auto js = tools::analyzeFile(g, tmp + "/b.json"); CHECK(js["json"]["length"] == 2 && js["json"]["firstItemKeys"].size() == 2);
    auto md = tools::analyzeFile(g, "sub/c.md"); CHECK(md["markdown"]["headings"].size() == 2);
    auto sr = tools::searchFiles(g, "企画書", "", 5); CHECK(sr["hits"].size() == 1 && sr["hits"][0]["file"] == "sub/c.md", sr.dump());
    t = false; try{ tools::analyzeFile(g, "d.exe"); }catch(const std::runtime_error&){ t = true; } CHECK(t);
    auto rd = tools::readFile(g, "sub/c.md", 5); CHECK(rd["truncated"] == true);
    DONE();
}
