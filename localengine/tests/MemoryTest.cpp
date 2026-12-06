#include "TestUtil.hpp"
#include "database/MemoryRepository.hpp"
#include "core/ContextManager.hpp"
#include <filesystem>
using namespace tp;
int main(){
    std::string tmp = std::filesystem::temp_directory_path().string() + "/tp_mem_test"; std::filesystem::create_directories(tmp);
    std::string dbp = tmp + "/m.db"; std::filesystem::remove(dbp); std::filesystem::remove(dbp + "-wal"); std::filesystem::remove(dbp + "-shm");
    long long id1, id2;
    {
        Database db(dbp); MemoryRepository m(db);
        id1 = m.save("long", "好きな色は青です", "好み"); id2 = m.save("work", "来週の月曜に企画書を出す", "予定");
        CHECK(id1 > 0 && id2 > id1);
        auto s = m.search("好きな色", 5); CHECK(!s.empty() && s[0].first.id == id1, s.empty() ? "none" : s[0].first.text);
        auto s2 = m.search("企画書の提出", 5); CHECK(!s2.empty() && s2[0].first.id == id2);
        CHECK(m.search("まったく関係ない宇宙の話題について", 5).empty() || m.search("まったく関係ない宇宙の話題について", 5)[0].second < 1.0);
        CHECK(m.list("", 10, 0).size() == 2); CHECK(m.list("work", 10, 0).size() == 1);
        std::string k = "long"; CHECK(m.update(id2, "再来週の月曜に企画書を出す", "予定", &k)); MemoryRow r; m.get(id2, r); CHECK(r.text.find("再来週") != std::string::npos && r.kind == "long");
        CHECK(!m.search("再来週の企画書", 3).empty());
        CHECK(m.search("来週の月曜に企画書", 3).size() >= 1);
        bool threw = false; try{ m.save("bad", "x", ""); }catch(const std::invalid_argument&){ threw = true; } CHECK(threw);
        threw = false; try{ m.save("long", "   ", ""); }catch(const std::invalid_argument&){ threw = true; } CHECK(threw);
        // バックアップ→削除→復元
        auto bk = m.exportAll(); CHECK(bk["items"].size() == 2);
        CHECK(m.remove(id1)); CHECK(!m.remove(id1)); CHECK(m.count() == 1);
        CHECK(m.importAll(bk, true) == 2); CHECK(m.count() == 2);
        bool bad = false; try{ m.importAll(nlohmann::json{{"format", "x"}}, false); }catch(const std::invalid_argument&){ bad = true; } CHECK(bad);
        ContextManager c(db, 4); for(int i = 0; i < 6; i++){ c.add("s1", i % 2 ? "assistant" : "user", "m" + std::to_string(i)); }
        auto rc = c.recent("s1"); CHECK(rc.size() == 4 && rc.back().content == "m5" && rc.front().content == "m2");
        c.clear("s1"); CHECK(c.recent("s1").empty());
        CHECK(ContextManager::cleanSession("a b/../c") == "abc");
    }
    { Database db(dbp); MemoryRepository m(db); CHECK(m.count() == 2, "再起動後も保持"); }
    DONE();
}
