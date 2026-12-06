#include "ContextManager.hpp"
#include "../util/Text.hpp"
#include <chrono>
#include <algorithm>

namespace tp {
std::string ContextManager::cleanSession(const std::string& s){
    std::string o; for(char c : s){ if(isalnum((unsigned char)c) || c == '-' || c == '_') o += c; if(o.size() >= 40) break; }
    return o.empty() ? "default" : o;
}
void ContextManager::add(const std::string& session, const std::string& role, const std::string& content){
    std::lock_guard<std::recursive_mutex> g(db_.mutex());
    long long now = std::chrono::duration_cast<std::chrono::seconds>(std::chrono::system_clock::now().time_since_epoch()).count();
    Stmt s(db_, "INSERT INTO history(session,role,content,at) VALUES(?,?,?,?)"); s.bind(1, session).bind(2, role).bind(3, cpSlice(content, 0, 4000)).bind(4, now); s.run();
    Stmt d(db_, "DELETE FROM history WHERE session=? AND id NOT IN (SELECT id FROM history WHERE session=? ORDER BY id DESC LIMIT 200)"); d.bind(1, session).bind(2, session); d.run();
}
std::vector<ChatMsg> ContextManager::recent(const std::string& session, int n){
    std::lock_guard<std::recursive_mutex> g(db_.mutex()); std::vector<ChatMsg> r; if(n < 0) n = max_;
    Stmt s(db_, "SELECT role,content FROM history WHERE session=? ORDER BY id DESC LIMIT ?"); s.bind(1, session).bind(2, (long long)n);
    while(s.step()) r.push_back({s.text(0), s.text(1)}); std::reverse(r.begin(), r.end()); return r;
}
void ContextManager::clear(const std::string& session){ std::lock_guard<std::recursive_mutex> g(db_.mutex()); Stmt s(db_, "DELETE FROM history WHERE session=?"); s.bind(1, session); s.run(); }
}
