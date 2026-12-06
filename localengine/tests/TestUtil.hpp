#pragma once
#include <iostream>
#include <sstream>
#include <string>
static int g_fail = 0, g_n = 0;
inline std::string tnote(const std::string&){ return ""; }
template<class T> std::string tnote(const std::string&, const T& v){ std::ostringstream o; o << v; return o.str(); }
#define CHECK(c, ...) do{ g_n++; if(!(c)){ g_fail++; std::cout << "NG  " << #c << "  " << tnote(std::string("") __VA_OPT__(,) __VA_ARGS__) << "\n"; } else std::cout << "OK  " << #c << "\n"; }while(0)
#define DONE() do{ std::cout << (g_n - g_fail) << " / " << g_n << "\n"; return g_fail ? 1 : 0; }while(0)
