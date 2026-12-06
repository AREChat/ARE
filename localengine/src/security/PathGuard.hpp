// ファイルアクセスを「許可フォルダ内」に限定する（.. やシンボリックリンク経由の脱出を防ぐ）
#pragma once
#include <filesystem>
#include <string>
#include <vector>

namespace tp {
class PathGuard {
public:
    explicit PathGuard(const std::vector<std::string>& roots);
    // 許可内なら true と正規化パスを返す。許可外・存在しない・特殊ファイルは false。
    bool resolve(const std::string& userPath, std::filesystem::path& out, std::string* why = nullptr) const;
    bool allowedExt(const std::filesystem::path& p) const;     // txt md json csv
    const std::vector<std::filesystem::path>& roots() const { return roots_; }
    static constexpr size_t MAX_BYTES = 2 * 1024 * 1024;
private:
    std::vector<std::filesystem::path> roots_;
    static bool inside(const std::filesystem::path& root, const std::filesystem::path& p);
};
}
