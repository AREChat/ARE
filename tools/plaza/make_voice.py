#!/usr/bin/env python3
"""ひろばの 声（Kokoro・オフライン合成）を つくる。 出力: vendor/lazy/plaza-voice/<lang>_<id>.mp3 と index.json
使い方（dream-frontier/tools の make-voice.py を つかう）:
  cd /home/claude/game/dream-frontier/tools && KOKORO_MODEL=/tmp/kk/kokoro-v1.0.onnx KOKORO_VOICES=/tmp/kk/voices-v1.0.bin python3 /home/claude/are/tools/plaza/make_voice.py /home/claude/are/vendor/lazy/plaza-voice
ja は pyopenjtalk の読み、en は espeak（en-us）、zh は espeak（cmn）。 ko は Kokoro が 未対応なので 声なし（文字のみ）。"""
import os, sys, re, json, subprocess, importlib.util
import soundfile as sf
from kokoro_onnx import Kokoro
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.getcwd())
from story_data import CH, VOICE
spec = importlib.util.spec_from_file_location("mv", os.path.join(os.getcwd(), "make-voice.py")); mv = importlib.util.module_from_spec(spec); spec.loader.exec_module(mv)
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
k = Kokoro(os.environ["KOKORO_MODEL"], os.environ["KOKORO_VOICES"])
LANG = {"ja": ("jf_tebukuro", 1.0), "en": ("af_heart", 1.0), "zh": ("zf_xiaoxiao", 1.0)}
items = {}
for i, (key, v) in enumerate(VOICE.items()): items[key] = v
for n, c in enumerate(CH): items["ch%02d" % (n + 1)] = [re.sub(r"[「」]", "", c.get("v", c["b"][0])), re.sub(r"[\"“”]", "", c["b"][1]), re.sub(r"[“”]", "", c["b"][2])]
man = {}
for key, texts in items.items():
    for li, lg in enumerate(["ja", "en", "zh"]):
        t = texts[li]; v, sp = LANG[lg]
        if lg == "ja": s, sr = k.create(mv.phon(t), voice=v, speed=sp, lang="ja", is_phonemes=True)
        elif lg == "en": s, sr = k.create(t, voice=v, speed=sp, lang="en-us")
        else: s, sr = k.create(t, voice=v, speed=sp, lang="cmn")
        wav = "/tmp/pz_%s_%s.wav" % (lg, key); sf.write(wav, s, sr)
        af = "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,loudnorm=I=-18:TP=-2,afade=t=in:d=0.02"
        fn = "%s_%s.mp3" % (lg, key)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-af", af, "-ac", "1", "-b:a", "48k", "-ar", "24000", os.path.join(OUT, fn)], check=True)
        d = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", os.path.join(OUT, fn)]))
        man[lg + "_" + key] = round(d, 2); print(fn, round(d, 2)); os.remove(wav)
json.dump(man, open(os.path.join(OUT, "index.json"), "w"), indent=0)
