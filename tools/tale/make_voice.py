#!/usr/bin/env python3
"""ミニゲームの物語の声（Kokoro・オフライン合成、日本語）。出力: vendor/lazy/tale/<id>.mp3
使い方（リポジトリの一番上で）:
  KOKORO_MODEL=/path/kokoro.onnx KOKORO_VOICES=/path/voices.bin MAKE_VOICE=/path/game/dream-frontier/tools/make-voice.py python3 tools/tale/make_voice.py
台本は chat-passby-tale.js の中にあるものをそのまま読みます（作り直すのは、まだ無いか、文が変わったものだけ）。"""
import os, sys, json, subprocess, hashlib, importlib.util
import soundfile as sf
from kokoro_onnx import Kokoro
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "vendor/lazy/tale"); os.makedirs(OUT, exist_ok=True)
spec = importlib.util.spec_from_file_location("mv", os.environ["MAKE_VOICE"]); mv = importlib.util.module_from_spec(spec)
sys.path.insert(0, os.path.dirname(os.environ["MAKE_VOICE"])); spec.loader.exec_module(mv)
js = "global.window={};window.PBG={games:[],acts:{}};require(process.argv[1]);process.stdout.write(JSON.stringify(window.PBG.tale.voiceList()))"
lines = json.loads(subprocess.check_output(["node", "-e", js, os.path.join(ROOT, "chat-passby-tale.js")]))
man_path = os.path.join(OUT, "index.json")
man = json.load(open(man_path)) if os.path.exists(man_path) else {}
k = Kokoro(os.environ["KOKORO_MODEL"], os.environ["KOKORO_VOICES"])
for n, it in enumerate(lines):
    h = hashlib.sha1((it["voice"] + str(it["speed"]) + it["text"]).encode()).hexdigest()[:10]
    mp3 = os.path.join(OUT, it["id"] + ".mp3")
    if man.get(it["id"]) == h and os.path.exists(mp3):
        continue
    text = it["text"].replace("『", "").replace("』", "").replace("「", "").replace("」", "")
    s, sr = k.create(mv.phon(text), voice=it["voice"], speed=it["speed"], lang="ja", is_phonemes=True)
    wav = "/tmp/tale_%s.wav" % it["id"]; sf.write(wav, s, sr)
    af = "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,loudnorm=I=-18:TP=-2,afade=t=in:d=0.02"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-af", af, "-ac", "1", "-b:a", "32k", "-ar", "24000", mp3], check=True)
    os.remove(wav); man[it["id"]] = h
    if n % 20 == 0:
        print(n, "/", len(lines), flush=True); json.dump(man, open(man_path, "w"), indent=0)
json.dump(man, open(man_path, "w"), indent=0)
print("done", len(lines))
