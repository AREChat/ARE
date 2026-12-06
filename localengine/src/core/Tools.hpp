// 読み取り専用ツール：計算・テキスト解析・許可フォルダ内のファイル検索／理解
#pragma once
#include "../security/PathGuard.hpp"
#include "../../third_party/json.hpp"
#include <string>
#include <optional>

namespace tp {
namespace tools {
// 数式の評価（+ - * / % ^ と括弧、全角可）。式でなければ nullopt。エラーは例外 std::runtime_error。
std::optional<double> calc(const std::string& expr);
// 文章の中から計算式を取り出して評価する（「3+4*2は？」「計算 (1+2)*3」）
std::optional<std::pair<std::string, double>> calcFromText(const std::string& text);
std::string formatNumber(double v);
nlohmann::json analyzeText(const std::string& text);
// ファイル（txt/md/json/csv）の理解
nlohmann::json analyzeFile(const PathGuard& g, const std::string& path);
nlohmann::json searchFiles(const PathGuard& g, const std::string& query, const std::string& folder, int limit);
nlohmann::json readFile(const PathGuard& g, const std::string& path, size_t maxChars);
}
}
