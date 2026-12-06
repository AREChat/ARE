#include "LocalAuth.hpp"
#include <fstream>
#include <random>
#include <filesystem>
#include <algorithm>

namespace tp {
std::string LocalAuth::randomHex(size_t bytes){
    std::random_device rd; static const char* H = "0123456789abcdef"; std::string s;
    for(size_t i = 0; i < bytes; i++){ unsigned v = rd() & 0xFF; s += H[v >> 4]; s += H[v & 15]; }
    return s;
}

LocalAuth::LocalAuth(const std::string& tokenFile, const std::vector<std::string>& origins) : origins_(origins){
    std::ifstream f(tokenFile); std::string t; if(f) std::getline(f, t);
    while(!t.empty() && (t.back() == '\r' || t.back() == ' ')) t.pop_back();
    if(t.size() < 32){
        t = "tpk_" + randomHex(24);
        std::filesystem::create_directories(std::filesystem::path(tokenFile).parent_path());
        std::ofstream o(tokenFile, std::ios::trunc); o << t << "\n";
        try{ std::filesystem::permissions(tokenFile, std::filesystem::perms::owner_read | std::filesystem::perms::owner_write, std::filesystem::perm_options::replace); }catch(...){}
    }
    token_ = t;
}

bool LocalAuth::tokenOk(const std::string& g) const {
    if(g.size() != token_.size()) return false; unsigned char d = 0;
    for(size_t i = 0; i < g.size(); i++) d |= (unsigned char)(g[i] ^ token_[i]);
    return d == 0;
}

bool LocalAuth::originAllowed(const std::string& o) const { return !o.empty() && std::find(origins_.begin(), origins_.end(), o) != origins_.end(); }
}
