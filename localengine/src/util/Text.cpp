#include "Text.hpp"
#include <algorithm>

namespace tp {

std::vector<char32_t> decodeUtf8(const std::string& s){
    std::vector<char32_t> out; size_t i = 0, n = s.size();
    while(i < n){
        unsigned char c = (unsigned char)s[i]; char32_t cp; int len;
        if(c < 0x80){ cp = c; len = 1; }
        else if((c >> 5) == 6){ cp = c & 0x1F; len = 2; }
        else if((c >> 4) == 14){ cp = c & 0x0F; len = 3; }
        else if((c >> 3) == 30){ cp = c & 0x07; len = 4; }
        else { i++; continue; }
        if(i + len > n){ break; }
        bool ok = true;
        for(int k = 1; k < len; k++){ unsigned char d = (unsigned char)s[i + k]; if((d >> 6) != 2){ ok = false; break; } cp = (cp << 6) | (d & 0x3F); }
        if(!ok){ i++; continue; }
        out.push_back(cp); i += len;
    }
    return out;
}

std::string encodeUtf8(const std::vector<char32_t>& v){
    std::string o;
    for(char32_t cp : v){
        if(cp < 0x80) o += (char)cp;
        else if(cp < 0x800){ o += (char)(0xC0 | (cp >> 6)); o += (char)(0x80 | (cp & 0x3F)); }
        else if(cp < 0x10000){ o += (char)(0xE0 | (cp >> 12)); o += (char)(0x80 | ((cp >> 6) & 0x3F)); o += (char)(0x80 | (cp & 0x3F)); }
        else { o += (char)(0xF0 | (cp >> 18)); o += (char)(0x80 | ((cp >> 12) & 0x3F)); o += (char)(0x80 | ((cp >> 6) & 0x3F)); o += (char)(0x80 | (cp & 0x3F)); }
    }
    return o;
}

static bool isPunct(char32_t c){
    if(c < 0x80) return !((c >= '0' && c <= '9') || (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z'));
    if(c >= 0x2000 && c <= 0x206F) return true;          // 一般句読点
    if(c >= 0x3000 && c <= 0x3003) return true;          // 、。〃・空白
    if(c >= 0x3008 && c <= 0x3011) return true;          // 括弧
    if(c == 0x30FB || c == 0x301C || c == 0x3014 || c == 0x3015) return true; // ・ 〜 〔〕
    if(c == 0xFF5E) return true;
    return false;
}

std::string normalize(const std::string& s){
    std::vector<char32_t> out;
    for(char32_t c : decodeUtf8(s)){
        if(c >= 0xFF01 && c <= 0xFF5E) c = c - 0xFEE0;          // 全角ASCII→半角
        else if(c == 0x3000) c = ' ';
        if(c >= 'A' && c <= 'Z') c = c - 'A' + 'a';
        else if(c >= 0x30A1 && c <= 0x30F6) c = c - 0x60;         // カタカナ→ひらがな
        else if(c >= 0xFF66 && c <= 0xFF9D){                      // 半角カナ（濁点は別文字になるが簡易対応）
            static const char32_t H[] = U"をぁぃぅぇぉゃゅょっーあいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわん";
            size_t k = c - 0xFF66; if(k < sizeof(H) / sizeof(H[0]) - 1) c = H[k];
        }
        else if(c == 0xFF9E || c == 0xFF9F) continue;
        if(isPunct(c) || c == ' ' || c == '\t' || c == '\n' || c == '\r') continue;
        out.push_back(c);
    }
    return encodeUtf8(out);
}

std::set<std::string> bigrams(const std::string& n){
    std::set<std::string> r; auto v = decodeUtf8(n);
    if(v.size() == 1){ r.insert(encodeUtf8(v)); return r; }
    for(size_t i = 0; i + 1 < v.size(); i++) r.insert(encodeUtf8({v[i], v[i + 1]}));
    return r;
}

double dice(const std::set<std::string>& a, const std::set<std::string>& b){
    if(a.empty() || b.empty()) return 0;
    size_t inter = 0; for(auto& x : a) if(b.count(x)) inter++;
    return 2.0 * inter / (a.size() + b.size());
}

size_t cpLen(const std::string& s){ return decodeUtf8(s).size(); }

std::string cpSlice(const std::string& s, size_t from, size_t n){
    auto v = decodeUtf8(s); if(from >= v.size()) return "";
    size_t e = std::min(v.size(), from + n); return encodeUtf8(std::vector<char32_t>(v.begin() + from, v.begin() + e));
}

std::string trim(const std::string& s){
    size_t a = 0, b = s.size();
    while(a < b && (s[a] == ' ' || s[a] == '\t' || s[a] == '\n' || s[a] == '\r')) a++;
    while(b > a && (s[b - 1] == ' ' || s[b - 1] == '\t' || s[b - 1] == '\n' || s[b - 1] == '\r')) b--;
    return s.substr(a, b - a);
}

std::vector<std::string> splitWords(const std::string& s){
    std::vector<std::string> r; std::string cur;
    for(char c : s){ if(c == ' ' || c == '\t' || c == '\n'){ if(!cur.empty()){ r.push_back(cur); cur.clear(); } } else cur += c; }
    if(!cur.empty()) r.push_back(cur); return r;
}
}
