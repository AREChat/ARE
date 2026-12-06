#include "Tools.hpp"
#include "../util/Text.hpp"
#include <cmath>
#include <fstream>
#include <sstream>
#include <map>
#include <algorithm>
#include <cstdio>
#include <cstring>
namespace fs = std::filesystem;

namespace tp { namespace tools {

// ---- 計算（再帰下降）----
namespace {
struct P {
    std::string s; size_t i = 0;
    void ws(){ while(i < s.size() && s[i] == ' ') i++; }
    double num(){
        ws(); size_t st = i; while(i < s.size() && ((s[i] >= '0' && s[i] <= '9') || s[i] == '.')) i++;
        if(st == i) throw std::runtime_error("数字が必要です"); return std::stod(s.substr(st, i - st));
    }
    double prim(){
        ws(); if(i < s.size() && s[i] == '('){ i++; double v = expr(); ws(); if(i >= s.size() || s[i] != ')') throw std::runtime_error("カッコが閉じていません"); i++; return v; }
        if(i < s.size() && s[i] == '-'){ i++; return -pow_(); } if(i < s.size() && s[i] == '+'){ i++; return pow_(); }
        return num();
    }
    double pow_(){ double b = prim(); ws(); if(i < s.size() && s[i] == '^'){ i++; double e = pow_(); return std::pow(b, e); } return b; }
    double term(){
        double v = pow_();
        for(;;){ ws(); if(i >= s.size()) break; char c = s[i];
            if(c == '*'){ i++; v *= pow_(); } else if(c == '/'){ i++; double d = pow_(); if(d == 0) throw std::runtime_error("0では割れません"); v /= d; }
            else if(c == '%'){ i++; double d = pow_(); if(d == 0) throw std::runtime_error("0では割れません"); v = std::fmod(v, d); } else break; }
        return v;
    }
    double expr(){ double v = term(); for(;;){ ws(); if(i >= s.size()) break; char c = s[i]; if(c == '+'){ i++; v += term(); } else if(c == '-'){ i++; v -= term(); } else break; } return v; }
};
std::string asciiExpr(const std::string& text){
    std::string o;
    for(char32_t c : decodeUtf8(text)){
        if(c >= 0xFF01 && c <= 0xFF5E) c -= 0xFEE0;
        if(c == 0x00D7 || c == 'x' || c == 'X') c = '*'; else if(c == 0x00F7) c = '/'; else if(c == 0x2212 || c == 0x30FC) c = '-';
        if(c < 0x80) o += (char)c;
    }
    return o;
}
}

std::string formatNumber(double v){
    if(std::isnan(v) || std::isinf(v)) return "計算できません";
    if(std::fabs(v - std::round(v)) < 1e-9 && std::fabs(v) < 1e15){ char b[64]; snprintf(b, sizeof b, "%.0f", v); return b; }
    char b[64]; snprintf(b, sizeof b, "%.10g", v); return b;
}

std::optional<double> calc(const std::string& e){
    std::string a = asciiExpr(e); std::string t; for(char c : a) if(c != ' ' && c != ',') t += c;
    if(t.empty()) return std::nullopt;
    for(char c : t) if(!((c >= '0' && c <= '9') || strchr("+-*/%^().", c))) return std::nullopt;
    P p; p.s = t; double v = p.expr(); p.ws(); if(p.i != p.s.size()) throw std::runtime_error("式が読めません"); return v;
}

std::optional<std::pair<std::string, double>> calcFromText(const std::string& text){
    // 文字種：日本語の言い回しを落として、数式の文字だけが残る場合に計算する
    std::string a = asciiExpr(text), core;
    bool hasOp = false, hasDigit = false;
    for(char c : a){ if((c >= '0' && c <= '9')){ hasDigit = true; core += c; } else if(strchr("+-*/%^().", c)){ core += c; if(strchr("+-*/%^", c)) hasOp = true; } else if(c == ' ' || c == ',' ) core += ' '; else if(c == '=' || c == '?') {} else core += '\x01'; }
    if(!hasDigit || !hasOp) return std::nullopt;
    // 余計な英字が混ざる（URL・バージョン等）場合は計算しない。日本語（非ASCII）は asciiExpr で除去済み。
    if(core.find('\x01') != std::string::npos) return std::nullopt;
    // 日本語の文が長い場合（式が主体でない）は計算しない
    size_t jp = 0; for(char32_t c : decodeUtf8(text)) if(c >= 0x3040) jp++;
    if(jp > 20) return std::nullopt;
    try{ auto v = calc(core); if(!v) return std::nullopt; std::string shown; for(char c : core) if(c != ' ') shown += c; return std::make_pair(shown, *v); }
    catch(const std::exception&){ return std::nullopt; }
}

nlohmann::json analyzeText(const std::string& text){
    auto cps = decodeUtf8(text); size_t lines = 1, spaces = 0, jp = 0, ascii = 0, digits = 0;
    for(char32_t c : cps){ if(c == '\n') lines++; if(c == ' ' || c == 0x3000 || c == '\t') spaces++; if(c >= 0x3040) jp++; else if(c >= '0' && c <= '9') digits++; else if(c < 0x80) ascii++; }
    std::string n = normalize(text); std::map<std::string, int> freq; auto v = decodeUtf8(n);
    for(size_t i = 0; i + 1 < v.size(); i++) freq[encodeUtf8({v[i], v[i + 1]})]++;
    std::vector<std::pair<std::string, int>> top(freq.begin(), freq.end()); std::sort(top.begin(), top.end(), [](auto& a, auto& b){ return a.second > b.second; });
    nlohmann::json tb = nlohmann::json::array(); for(size_t i = 0; i < top.size() && i < 5; i++) tb.push_back({{"text", top[i].first}, {"count", top[i].second}});
    return {{"chars", cps.size()}, {"charsNoSpace", cps.size() - spaces}, {"lines", lines}, {"japanese", jp}, {"ascii", ascii}, {"digits", digits}, {"topBigrams", tb}};
}

static std::string slurp(const fs::path& p, size_t maxBytes, bool* truncated = nullptr){
    std::ifstream f(p, std::ios::binary); std::string s(maxBytes + 1, '\0'); f.read(&s[0], maxBytes + 1); size_t n = (size_t)f.gcount();
    bool tr = n > maxBytes; if(tr) n = maxBytes; s.resize(n); if(truncated) *truncated = tr; return s;
}

static std::vector<std::string> csvRow(const std::string& line, char sep){
    std::vector<std::string> r; std::string cur; bool q = false;
    for(size_t i = 0; i < line.size(); i++){ char c = line[i];
        if(q){ if(c == '"'){ if(i + 1 < line.size() && line[i + 1] == '"'){ cur += '"'; i++; } else q = false; } else cur += c; }
        else if(c == '"') q = true; else if(c == sep){ r.push_back(cur); cur.clear(); } else if(c != '\r') cur += c; }
    r.push_back(cur); return r;
}

nlohmann::json analyzeFile(const PathGuard& g, const std::string& path){
    fs::path p; std::string why; if(!g.resolve(path, p, &why)) throw std::runtime_error(why);
    if(!fs::is_regular_file(p)) throw std::runtime_error("通常のファイルではありません");
    if(!g.allowedExt(p)) throw std::runtime_error("対応形式は txt / md / json / csv / tsv です");
    auto size = fs::file_size(p); if(size > PathGuard::MAX_BYTES) throw std::runtime_error("ファイルが大きすぎます（2MBまで）");
    bool tr = false; std::string body = slurp(p, PathGuard::MAX_BYTES, &tr);
    std::string ext = p.extension().string(); std::transform(ext.begin(), ext.end(), ext.begin(), [](unsigned char c){ return std::tolower(c); });
    nlohmann::json out = {{"name", p.filename().string()}, {"bytes", size}, {"type", ext.substr(1)}, {"text", analyzeText(body)}};
    if(ext == ".json"){
        auto j = nlohmann::json::parse(body, nullptr, false);
        if(j.is_discarded()) out["json"] = {{"valid", false}};
        else{ nlohmann::json s = {{"valid", true}, {"kind", j.type_name()}}; if(j.is_array()){ s["length"] = j.size(); if(!j.empty() && j[0].is_object()){ nlohmann::json ks = nlohmann::json::array(); for(auto it = j[0].begin(); it != j[0].end(); ++it) ks.push_back(it.key()); s["firstItemKeys"] = ks; } }
            else if(j.is_object()){ nlohmann::json ks = nlohmann::json::array(); for(auto it = j.begin(); it != j.end() && ks.size() < 30; ++it) ks.push_back(it.key()); s["keys"] = ks; } out["json"] = s; }
    } else if(ext == ".csv" || ext == ".tsv"){
        char sep = ext == ".tsv" ? '\t' : ','; std::istringstream is(body); std::string line; std::vector<std::string> head; size_t rows = 0; std::vector<int> numeric; nlohmann::json sample = nlohmann::json::array();
        while(std::getline(is, line)){ if(trim(line).empty()) continue; auto r = csvRow(line, sep);
            if(head.empty()){ head = r; numeric.assign(r.size(), 0); continue; }
            rows++; if(sample.size() < 3) sample.push_back(r);
            for(size_t i = 0; i < r.size() && i < numeric.size(); i++){ try{ size_t pos; std::stod(r[i], &pos); if(pos == r[i].size()) numeric[i]++; }catch(...){} } }
        nlohmann::json cols = nlohmann::json::array(); for(size_t i = 0; i < head.size(); i++) cols.push_back({{"name", head[i]}, {"numeric", rows > 0 && numeric[i] * 10 >= (int)rows * 9}});
        out["csv"] = {{"rows", rows}, {"columns", cols}, {"sample", sample}};
    } else if(ext == ".md" || ext == ".markdown"){
        std::istringstream is(body); std::string line; nlohmann::json heads = nlohmann::json::array();
        while(std::getline(is, line)) if(!line.empty() && line[0] == '#' && heads.size() < 50) heads.push_back(trim(line));
        out["markdown"] = {{"headings", heads}};
    }
    out["truncated"] = tr; return out;
}

nlohmann::json readFile(const PathGuard& g, const std::string& path, size_t maxChars){
    fs::path p; std::string why; if(!g.resolve(path, p, &why)) throw std::runtime_error(why);
    if(!fs::is_regular_file(p) || !g.allowedExt(p)) throw std::runtime_error("対応形式は txt / md / json / csv / tsv です");
    if(fs::file_size(p) > PathGuard::MAX_BYTES) throw std::runtime_error("ファイルが大きすぎます（2MBまで）");
    std::string body = slurp(p, PathGuard::MAX_BYTES); bool cut = cpLen(body) > maxChars; if(cut) body = cpSlice(body, 0, maxChars);
    return {{"name", p.filename().string()}, {"text", body}, {"truncated", cut}};
}

nlohmann::json searchFiles(const PathGuard& g, const std::string& query, const std::string& folder, int limit){
    std::string nq = normalize(query); if(cpLen(nq) < 2) throw std::runtime_error("検索語は2文字以上にしてください");
    std::vector<fs::path> roots;
    if(folder.empty()) roots = g.roots(); else { fs::path p; std::string why; if(!g.resolve(folder, p, &why)) throw std::runtime_error(why); if(!fs::is_directory(p)) throw std::runtime_error("フォルダではありません"); roots.push_back(p); }
    nlohmann::json hits = nlohmann::json::array(); int scanned = 0; std::error_code ec;
    for(auto& root : roots){
        fs::recursive_directory_iterator it(root, fs::directory_options::skip_permission_denied, ec), end;
        for(; it != end && scanned < 3000 && (int)hits.size() < limit; it.increment(ec)){
            if(ec) break; if(it.depth() > 6){ it.disable_recursion_pending(); continue; }
            if(it->is_symlink(ec)) continue;                                   // シンボリックリンクは辿らない
            if(!it->is_regular_file(ec) || !g.allowedExt(it->path())) continue;
            if(fs::file_size(it->path(), ec) > PathGuard::MAX_BYTES) continue; scanned++;
            std::string body = slurp(it->path(), PathGuard::MAX_BYTES); std::string nb = normalize(body); size_t pos = nb.find(nq);
            std::string nameN = normalize(it->path().filename().string());
            if(pos == std::string::npos && nameN.find(nq) == std::string::npos) continue;
            // 抜粋：元の文章の中から検索語に近い場所（正規化で位置がずれるため、先頭一致を試して無ければ冒頭）
            std::string snippet; size_t o = body.find(query); snippet = o != std::string::npos ? cpSlice(body, cpLen(body.substr(0, o)) > 20 ? cpLen(body.substr(0, o)) - 20 : 0, 80) : cpSlice(body, 0, 80);
            for(auto& c : snippet) if(c == '\n' || c == '\r') c = ' ';
            hits.push_back({{"file", fs::relative(it->path(), root, ec).string()}, {"root", root.filename().string()}, {"snippet", snippet}});
        }
    }
    return {{"hits", hits}, {"scanned", scanned}};
}
}}
