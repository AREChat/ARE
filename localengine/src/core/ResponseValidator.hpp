// 回答検証：空・暴走・秘密情報らしき文字列・思考タグを取り除く
#pragma once
#include <string>
namespace tp {
struct Validated { bool ok; std::string text; std::string note; };
class ResponseValidator {
public:
    static Validated check(const std::string& raw);
};
}
