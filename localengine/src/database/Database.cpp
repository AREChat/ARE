#include "Database.hpp"

namespace tp {
Database::Database(const std::string& path){
    if(sqlite3_open(path.c_str(), &db_) != SQLITE_OK){ std::string e = db_ ? sqlite3_errmsg(db_) : "open failed"; throw std::runtime_error("DBを開けません: " + e); }
    sqlite3_busy_timeout(db_, 3000);
    exec("PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA foreign_keys=ON;");
    migrate();
}
Database::~Database(){ if(db_) sqlite3_close(db_); }

void Database::exec(const std::string& sql){
    std::lock_guard<std::recursive_mutex> g(m_);
    char* err = nullptr;
    if(sqlite3_exec(db_, sql.c_str(), nullptr, nullptr, &err) != SQLITE_OK){ std::string e = err ? err : "sql error"; sqlite3_free(err); throw std::runtime_error(e); }
}

void Database::migrate(){
    exec("CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);"
         "CREATE TABLE IF NOT EXISTS qa(id INTEGER PRIMARY KEY, src_index INTEGER, keys TEXT NOT NULL, keys_norm TEXT NOT NULL, answer TEXT NOT NULL);"
         "CREATE TABLE IF NOT EXISTS memory(id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, text TEXT NOT NULL, text_norm TEXT NOT NULL, tags TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);"
         "CREATE TABLE IF NOT EXISTS history(id INTEGER PRIMARY KEY AUTOINCREMENT, session TEXT NOT NULL, role TEXT NOT NULL, content TEXT NOT NULL, at INTEGER NOT NULL);"
         "CREATE INDEX IF NOT EXISTS idx_history_session ON history(session, id);");
    // FTS5 の trigram トークナイザ（日本語の部分一致向け）。無い環境では LIKE 検索に自動で切り替える。
    try{
        exec("CREATE VIRTUAL TABLE IF NOT EXISTS qa_fts USING fts5(keys_norm, tokenize='trigram');"
             "CREATE VIRTUAL TABLE IF NOT EXISTS memory_fts USING fts5(text_norm, tokenize='trigram');");
        trigram_ = true;
    }catch(...){ trigram_ = false; }
}

Stmt::Stmt(Database& d, const std::string& sql) : d_(d){
    if(sqlite3_prepare_v2(d.raw(), sql.c_str(), -1, &s_, nullptr) != SQLITE_OK) throw std::runtime_error(std::string("prepare: ") + sqlite3_errmsg(d.raw()));
}
Stmt::~Stmt(){ if(s_) sqlite3_finalize(s_); }
Stmt& Stmt::bind(int i, const std::string& v){ sqlite3_bind_text(s_, i, v.c_str(), (int)v.size(), SQLITE_TRANSIENT); return *this; }
Stmt& Stmt::bind(int i, long long v){ sqlite3_bind_int64(s_, i, v); return *this; }
Stmt& Stmt::bind(int i, double v){ sqlite3_bind_double(s_, i, v); return *this; }
bool Stmt::step(){ int r = sqlite3_step(s_); if(r == SQLITE_ROW) return true; if(r == SQLITE_DONE) return false; throw std::runtime_error(std::string("step: ") + sqlite3_errmsg(d_.raw())); }
void Stmt::run(){ while(step()){} }
void Stmt::reset(){ sqlite3_reset(s_); sqlite3_clear_bindings(s_); }
std::string Stmt::text(int c){ const unsigned char* t = sqlite3_column_text(s_, c); return t ? std::string((const char*)t, sqlite3_column_bytes(s_, c)) : std::string(); }
long long Stmt::i64(int c){ return sqlite3_column_int64(s_, c); }
double Stmt::f64(int c){ return sqlite3_column_double(s_, c); }
}
