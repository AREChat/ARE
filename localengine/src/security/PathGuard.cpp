#include "PathGuard.hpp"
#include <algorithm>
namespace fs = std::filesystem;

namespace tp {
PathGuard::PathGuard(const std::vector<std::string>& roots){
    for(auto& r : roots){ std::error_code ec; fs::path c = fs::weakly_canonical(fs::path(r), ec); if(!ec && fs::is_directory(c, ec)) roots_.push_back(c); }
}

bool PathGuard::inside(const fs::path& root, const fs::path& p){
    auto r = root.begin(), re = root.end(), q = p.begin(), qe = p.end();
    for(; r != re; ++r, ++q){ if(q == qe || *r != *q) return false; }
    return true;
}

bool PathGuard::resolve(const std::string& userPath, fs::path& out, std::string* why) const {
    auto no = [&](const char* m){ if(why) *why = m; return false; };
    if(userPath.empty() || userPath.size() > 1024 || userPath.find('\0') != std::string::npos) return no("パスが不正です");
    if(roots_.empty()) return no("許可フォルダが設定されていません（config の allowedFolders）");
    std::error_code ec; fs::path cand = fs::path(userPath);
    if(cand.is_relative()) cand = roots_.front() / cand;
    fs::path c = fs::canonical(cand, ec);                      // シンボリックリンクを解決（存在しないパスはここで弾く）
    if(ec) return no("ファイルが見つかりません");
    bool ok = false; for(auto& r : roots_) if(inside(r, c)){ ok = true; break; }
    if(!ok) return no("許可フォルダの外です");
    out = c; return true;
}

bool PathGuard::allowedExt(const fs::path& p) const {
    std::string e = p.extension().string(); std::transform(e.begin(), e.end(), e.begin(), [](unsigned char c){ return std::tolower(c); });
    return e == ".txt" || e == ".md" || e == ".markdown" || e == ".json" || e == ".csv" || e == ".tsv";
}
}
