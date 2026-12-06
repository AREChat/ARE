// ローカルAPIの不正利用対策：ペアリングトークン + Origin 許可リスト
#pragma once
#include <string>
#include <vector>

namespace tp {
class LocalAuth {
public:
    LocalAuth(const std::string& tokenFile, const std::vector<std::string>& origins);
    const std::string& token() const { return token_; }
    bool tokenOk(const std::string& given) const;               // 定数時間比較
    bool originAllowed(const std::string& origin) const;        // 空 Origin（curl等）は false。呼び出し側で扱いを決める
    static std::string randomHex(size_t bytes);
private:
    std::string token_; std::vector<std::string> origins_;
};
}
