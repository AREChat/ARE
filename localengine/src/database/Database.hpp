// SQLite の薄いラッパー（ローカルDBのみ。ネットワークへは一切つながない）
#pragma once
#include <sqlite3.h>
#include <string>
#include <vector>
#include <functional>
#include <mutex>
#include <stdexcept>

namespace tp {
class Stmt;
class Database {
public:
    explicit Database(const std::string& path);
    ~Database();
    Database(const Database&) = delete; Database& operator=(const Database&) = delete;
    void exec(const std::string& sql);
    sqlite3* raw() { return db_; }
    std::recursive_mutex& mutex() { return m_; }
    long long lastId() const { return sqlite3_last_insert_rowid(db_); }
    int changes() const { return sqlite3_changes(db_); }
    bool hasFts5Trigram() const { return trigram_; }
private:
    sqlite3* db_ = nullptr; std::recursive_mutex m_; bool trigram_ = false;
    void migrate();
};

class Stmt {
public:
    Stmt(Database& d, const std::string& sql);
    ~Stmt();
    Stmt& bind(int i, const std::string& v);
    Stmt& bind(int i, long long v);
    Stmt& bind(int i, double v);
    bool step();                 // 行があれば true
    void run();                  // 実行（行は読まない）
    void reset();
    std::string text(int c);
    long long i64(int c);
    double f64(int c);
private:
    sqlite3_stmt* s_ = nullptr; Database& d_;
};
}
