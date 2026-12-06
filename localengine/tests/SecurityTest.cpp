#include "TestUtil.hpp"
#include "security/PathGuard.hpp"
#include "security/LocalAuth.hpp"
#include "core/Config.hpp"
#include <filesystem>
#include <fstream>
namespace fs = std::filesystem; using namespace tp;
int main(){
    std::string tmp = fs::temp_directory_path().string() + "/tp_sec_test"; fs::remove_all(tmp); fs::create_directories(tmp + "/ok"); fs::create_directories(tmp + "/out");
    std::ofstream(tmp + "/ok/a.txt") << "a"; std::ofstream(tmp + "/out/secret.txt") << "s";
    std::error_code ec; fs::create_symlink(tmp + "/out", tmp + "/ok/link", ec);
    PathGuard g({tmp + "/ok"}); fs::path p; std::string why;
    CHECK(g.resolve("a.txt", p, &why)); CHECK(g.resolve(tmp + "/ok/a.txt", p));
    CHECK(!g.resolve("../out/secret.txt", p, &why), why); CHECK(!g.resolve(tmp + "/out/secret.txt", p)); CHECK(!g.resolve("/etc/passwd", p));
    if(!ec) CHECK(!g.resolve("link/secret.txt", p, &why), "symlink escape: " + why);
    CHECK(!g.resolve("", p)); CHECK(!g.resolve("nothing.txt", p));
    CHECK(g.allowedExt("x.MD") && g.allowedExt("y.csv") && !g.allowedExt("z.exe") && !g.allowedExt("z"));
    PathGuard none({}); CHECK(!none.resolve("a.txt", p, &why));
    // 兄弟フォルダ（接頭辞だけ同じ）は許可しない
    fs::create_directories(tmp + "/ok2"); std::ofstream(tmp + "/ok2/b.txt") << "b"; CHECK(!g.resolve(tmp + "/ok2/b.txt", p));
    // LocalAuth
    std::string tf = tmp + "/token.txt"; LocalAuth a(tf, {"https://arechat.github.io", "http://127.0.0.1:8765"});
    CHECK(a.token().rfind("tpk_", 0) == 0 && a.token().size() >= 32); CHECK(a.tokenOk(a.token())); CHECK(!a.tokenOk("")); CHECK(!a.tokenOk(a.token() + "x")); CHECK(!a.tokenOk("tpk_" + std::string(a.token().size() - 4, '0')));
    LocalAuth b(tf, {}); CHECK(b.token() == a.token(), "再起動でも同じトークン");
    CHECK(a.originAllowed("https://arechat.github.io")); CHECK(!a.originAllowed("https://evil.example")); CHECK(!a.originAllowed("")); CHECK(!a.originAllowed("https://arechat.github.io.evil.example"));
    // Config：クラウド接続先は拒否
    std::ofstream(tmp + "/c.json") << R"({"ollama":{"host":"api.example.com"}})"; bool thrown = false; try{ Config::load(tmp + "/c.json"); }catch(const std::exception&){ thrown = true; } CHECK(thrown);
    std::ofstream(tmp + "/c2.json") << R"({"port":80})"; thrown = false; try{ Config::load(tmp + "/c2.json"); }catch(const std::exception&){ thrown = true; } CHECK(thrown);
    DONE();
}
