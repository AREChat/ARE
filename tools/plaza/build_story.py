#!/usr/bin/env python3
"""story_data.py から  chat-passby-story.js（ものがたりの データ）を つくる。  使い方: python3 tools/plaza/build_story.py"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
sys.path.insert(0, HERE)
from story_data import CH, MILES, VOICE, IMG, STYLE, CAST
assert len(CH) == len(MILES) == 12
for c in CH: assert len(c["t"]) == 4 and len(c["b"]) == 4
js = '"use strict";\n// ===== すれちがいタウン ひろば「ランタンの ものがたり」の 文章（自動生成。 元は tools/plaza/story_data.py。 直接は 直さない）=====\n(function(){\n    const PBG = window.PBG = window.PBG || {games: []};\n'
js += "    PBG.STORY = {miles: %s, ch: %s, img: %s, style: %s};\n" % (json.dumps(MILES), json.dumps([[c["t"], c["b"]] for c in CH], ensure_ascii=False), json.dumps(IMG), json.dumps(STYLE + " " + CAST))
js += "})();\n"
open(os.path.join(ROOT, "chat-passby-story.js"), "w", encoding="utf8").write(js)
md = "# すれちがいタウン ひろば「ランタンの ものがたり」 画像プロンプト（ChatGPT 用）\n\n自動生成（元: tools/plaza/story_data.py）。 英語の ままで ChatGPT（画像生成）に はってください。 キャラクターも せかいも この アプリの オリジナルです。\n\n## 共通（まず これを 送る）\n\n```\n" + STYLE + "\n" + CAST + "\n```\n\n"
for n, c in enumerate(CH):
    md += "## 第%d章 %s（%d人）\n\n```\n%s\n```\n\n" % (n + 1, c["t"][0], MILES[n], IMG[n])
md += "## つかいかた\n\n1. 共通の ぶんを ChatGPT に おくり、つづけて 各章の ぶんを おくります。\n2. できた 絵を `chNN.webp`（例 `ch01.webp`）に して `vendor/lazy/plaza-img/` に おくと、アプリの ものがたり画面に 自動で 出ます（なければ 文字だけ）。\n3. 画像は 1280x720 くらい・300KB 以下が おすすめ。\n"
os.makedirs(os.path.join(ROOT, "docs"), exist_ok=True); open(os.path.join(ROOT, "docs", "PLAZA_IMAGE_PROMPTS.md"), "w", encoding="utf8").write(md)
print("chat-passby-story.js を つくりました:", len(js), "文字")
