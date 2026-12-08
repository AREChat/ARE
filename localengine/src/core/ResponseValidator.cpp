#include "ResponseValidator.hpp"
#include "../util/Text.hpp"
#include <regex>

namespace tp {
Validated ResponseValidator::check(const std::string& raw){
    std::string t = raw;
    // <think>…</think> を除去（一部のモデルが出す）
    for(;;){ auto a = t.find("<think>"); if(a == std::string::npos) break; auto b = t.find("</think>", a); if(b == std::string::npos){ t.erase(a); break; } t.erase(a, b + 8 - a); }
    std::string note;
    // APIキー風の文字列は伏せる
    static const std::regex key("(sk-[A-Za-z0-9_-]{16,}|gsk_[A-Za-z0-9]{16,}|AIza[0-9A-Za-z_-]{20,}|pbk_[0-9a-f]{20,}|tpk_[0-9a-f]{20,})");
    std::string r = std::regex_replace(t, key, "［伏せ字］"); if(r != t){ note = "redacted"; t = r; }
    t = trim(t);
    if(cpLen(t) > 4000){ t = cpSlice(t, 0, 4000) + "…"; note += note.empty() ? "truncated" : ",truncated"; }
    // 同じ行のくり返し（暴走）を検出して打ち切る
    {
        std::string out, prev; int rep = 0; size_t i = 0; std::string line;
        while(i <= t.size()){ size_t e = t.find('\n', i); if(e == std::string::npos) e = t.size(); line = t.substr(i, e - i);
            if(!line.empty() && line == prev){ if(++rep >= 3){ note += note.empty() ? "loop" : ",loop"; break; } } else rep = 0;
            out += line + "\n"; prev = line; i = e + 1; }
        t = trim(out);
    }
    if(cpLen(t) < 1) return {false, "", "empty"};
    return {true, t, note};
}
}
