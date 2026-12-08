#include "PromptBuilder.hpp"
#include "../util/Text.hpp"

namespace tp {
std::vector<ChatMsg> PromptBuilder::build(const std::string& persona, const std::vector<ChatMsg>& history, const std::string& question,
        const std::vector<QAHit>& qa, const std::vector<std::pair<MemoryRow, double>>& mem, const std::vector<Attachment>& att){
    std::string sys = persona.empty() ? "あなたは「カスタマイズAI」です。やさしく、わかりやすい日本語で答えます。" : cpSlice(persona, 0, 1500);
    sys += "\n\n【ルール】\n・下の「参考情報」に答えがあるときは、それをもとに答える。\n・参考情報にも自分の知識にも確信がないときは、知ったかぶりをせず「わかりません」と正直に言い、確認の質問をする。\n"
           "・ユーザーが保存を許可していない個人情報を、勝手に記憶したと言わない。\n・短く、やさしく。";
    std::string ref;
    if(!qa.empty()){ ref += "\n【QA参考情報（AREのよくある質問）】\n"; int n = 0; for(auto& h : qa){ if(n++ >= 3) break; ref += "・Q: " + h.key + "\n  A: " + cpSlice(h.item->answer, 0, 600) + "\n"; } }
    if(!mem.empty()){ ref += "\n【ユーザーが保存を許した記憶】\n"; int n = 0; for(auto& m : mem){ if(n++ >= 3) break; ref += "・" + cpSlice(m.first.text, 0, 300) + "\n"; } }
    for(auto& a : att){ ref += "\n【添付ファイル: " + cpSlice(a.name, 0, 80) + "】\n" + cpSlice(a.text, 0, 6000) + "\n"; }
    if(!ref.empty()) sys += "\n\n===== 参考情報 =====" + ref;
    std::vector<ChatMsg> m; m.push_back({"system", sys});
    for(auto& h : history){ if(h.role != "user" && h.role != "assistant") continue; m.push_back({h.role, cpSlice(h.content, 0, 1500)}); }
    m.push_back({"user", cpSlice(question, 0, 2000)});
    return m;
}
}
