// テキスト正規化・類似度（UTF-8）。外部ライブラリなし。
#pragma once
#include <string>
#include <vector>
#include <set>
#include <cstdint>

namespace tp {
std::vector<char32_t> decodeUtf8(const std::string& s);
std::string encodeUtf8(const std::vector<char32_t>& v);
// 表記ゆれの正規化：全角英数→半角、カタカナ→ひらがな、小文字化、空白・記号の除去
std::string normalize(const std::string& s);
std::set<std::string> bigrams(const std::string& normalized);
double dice(const std::set<std::string>& a, const std::set<std::string>& b);
size_t cpLen(const std::string& s);               // コードポイント数
std::string cpSlice(const std::string& s, size_t from, size_t n);
std::string trim(const std::string& s);
std::vector<std::string> splitWords(const std::string& s); // 空白区切り（計算用など）
}
