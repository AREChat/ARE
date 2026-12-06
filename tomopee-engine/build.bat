@echo off
rem Visual Studio 2019 用：ソリューションを作って Release ビルドします
cmake -S . -B build -G "Visual Studio 16 2019" -A x64 || goto :err
cmake --build build --config Release || goto :err
echo.
echo できました： build\Release\tomopee_engine.exe
echo 起動すると「合いかぎ」が表示されます。
goto :eof
:err
echo ビルドに失敗しました。 CMake と「C++ によるデスクトップ開発」が入っているか確認してください。
exit /b 1
