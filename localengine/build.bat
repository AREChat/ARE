@echo off
chcp 65001 >nul
rem Visual Studio は つかいません。 Windows の ターミナル（cmd）だけで ビルドします。
rem 必要なもの：CMake と MinGW-w64（g++・mingw32-make）。 入れ方は 手順書.md の「0. 先に そろえるもの」を 見てください。
cd /d "%~dp0"

where cmake >nul 2>nul || ( echo [!] cmake が 見つかりません。 winget install Kitware.CMake を 実行して、cmd を 開きなおしてください。 & goto :err )
where g++ >nul 2>nul || ( echo [!] g++ が 見つかりません。 winget install BrechtSanders.WinLibs.POSIX.UCRT を 実行して、cmd を 開きなおしてください。 & goto :err )
where mingw32-make >nul 2>nul || ( echo [!] mingw32-make が 見つかりません。 winget install BrechtSanders.WinLibs.POSIX.UCRT を 実行して、cmd を 開きなおしてください。 & goto :err )

rem 前に Visual Studio などで 作った build フォルダが あると 失敗するので、作りかたが ちがう ときは 消して つくりなおす
if exist build\CMakeCache.txt (
  findstr /C:"CMAKE_GENERATOR:INTERNAL=MinGW Makefiles" build\CMakeCache.txt >nul 2>nul || rmdir /s /q build
)

cmake -S . -B build -G "MinGW Makefiles" -DCMAKE_BUILD_TYPE=Release || goto :err
cmake --build build -j 4 || goto :err
ctest --test-dir build --output-on-failure || goto :err
echo.
echo できました： build\localengine.exe
echo 起動：  build\localengine.exe     （スマホ用は  build\localengine.exe --remote ）
goto :eof

:err
echo.
echo ビルドに 失敗しました。 上の メッセージを 見てください（手順書.md の「うまく いかない とき」も どうぞ）。
exit /b 1
