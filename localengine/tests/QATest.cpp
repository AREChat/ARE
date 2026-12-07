#include "TestUtil.hpp"
#include "util/Text.hpp"
#include "database/QARepository.hpp"
#include "core/SearchEngine.hpp"
#include <filesystem>
#include <fstream>
using namespace tp;
int main(int argc, char** argv){
    std::string root = argc > 1 ? argv[1] : "..";
    // --- 正規化 ---
    CHECK(normalize("ＡＲＥ　チャット！") == "arえちゃっと" || normalize("ＡＲＥ　チャット！") == normalize("are ちゃっと"), normalize("ＡＲＥ　チャット！"));
    CHECK(normalize("カタカナ") == "かたかな");
    CHECK(normalize("グループ通話は、できる？") == "ぐるーぷ通話はできる");
    CHECK(normalize("ＡＢＣ１２３") == "abc123");
    CHECK(cpLen("あいう") == 3);
    CHECK(dice(bigrams("ぐるーぷつうわ"), bigrams("ぐるーぷつうわ")) > 0.99);
    // --- 小さなQAで動作 ---
    std::string tmp = std::filesystem::temp_directory_path().string() + "/tp_qa_test"; std::filesystem::create_directories(tmp);
    { std::ofstream f(tmp + "/qa.json"); f << R"([
      {"keywords":["AREのグループ通話","グループ通話はできる"],"answer":"グループ通話は未対応です。"},
      {"keywords":["画面が真っ白","AREが読み込めない"],"answer":"コンソールを確認してください。"},
      {"keywords":["x"],"answer":"キーワードが短すぎ"},
      {"keywords":["重複キーワード"],"answer":"A1"},
      {"keywords":["重複キーワード"],"answer":"A2"},
      {"keywords":["答えなし"]},
      "bad"
    ])"; }
    std::filesystem::remove(tmp + "/t.db"); Database db(tmp + "/t.db"); QARepository qa(db); auto rep = qa.load(tmp + "/qa.json"); SearchEngine se(qa); se.rebuild();
    CHECK(rep.total == 7 && rep.valid == 4 && rep.invalid == 3, rep.toJson().dump());
    CHECK(rep.duplicateKeys == 1);
    auto h = se.search("グループ通話はできる？", 3);
    CHECK(!h.empty() && h[0].item->answer.find("未対応") != std::string::npos && h[0].score >= SearchEngine::STRICT_SCORE, h.empty() ? "none" : std::to_string(h[0].score));
    h = se.search("ＡＲＥが読み込めない", 3);
    CHECK(!h.empty() && h[0].item->answer.find("コンソール") != std::string::npos);
    h = se.search("今日の天気は？", 3);
    CHECK(h.empty() || h[0].score < SearchEngine::STRICT_SCORE);
    // 2回目の読込はスキップ（ハッシュ同じ）でも件数が同じ
    QARepository qa2(db); auto rep2 = qa2.load(tmp + "/qa.json"); CHECK(rep2.valid == 4);
    // --- 本物の QA.json ---
    std::string real = root + "/QA.json";
    if(std::filesystem::exists(real)){
        std::filesystem::remove(tmp + "/real.db"); Database d2(tmp + "/real.db"); QARepository q(d2); auto r = q.load(real); SearchEngine s(q); s.rebuild();
        std::cout << "real QA: " << r.toJson().dump().substr(0, 160) << "\n";
        CHECK(r.valid > 1000, r.valid);
        CHECK(q.ftsCandidates(normalize("グループ通話はできますか"), 20).size() > 0 || !d2.hasFts5Trigram());
        auto a = s.search("AREのグループ通話はできる？", 3);
        CHECK(!a.empty() && a[0].item->answer.find("グループ通話") != std::string::npos && a[0].score >= SearchEngine::STRICT_SCORE, a.empty() ? "none" : a[0].item->answer.substr(0, 60));
        auto b = s.search("AREが真っ白になった", 3); CHECK(!b.empty() && b[0].score >= SearchEngine::WEAK);
    } else std::cout << "(QA.json なし：本物のQAテストはスキップ)\n";
    DONE();
}
