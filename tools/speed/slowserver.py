# 節約モード（UQモバイル：約300kbps）を再現する静的サーバー。GitHub Pages と同じく gzip で返し、全体で 1つの回線を分け合う。
#   python3 tools/speed/slowserver.py <フォルダ> <ポート> [kbps=300] [rtt_ms=150]
import sys, os, gzip, time, threading, mimetypes, http.server, socketserver
ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8301
KBPS = float(sys.argv[3]) if len(sys.argv) > 3 else 300.0
RTT = float(sys.argv[4]) / 1000.0 if len(sys.argv) > 4 else 0.15
BPS = KBPS * 1000.0 / 8.0
LOGF = os.environ.get("SLOW_LOG"); T0 = time.time()   # SLOW_LOG=ファイル名 で、取ったファイルの記録を残す
GZ = {}
TEXT = (".html", ".js", ".css", ".json", ".svg", ".txt", ".webmanifest", ".wasm", ".xml")
class Link:   # 1本の回線：全部の通信が この速さを 分け合う
    def __init__(self): self.t = time.time(); self.lock = threading.Lock(); self.bytes = 0; self.log = []
    def send(self, n):
        with self.lock:
            now = time.time()
            if self.t < now: self.t = now
            self.t += n / BPS; wait = self.t - now; self.bytes += n
        if wait > 0: time.sleep(wait)
LINK = Link()
class H(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    def log_message(self, *a): pass
    def do_HEAD(self): self.do_GET(True)
    def do_GET(self, head=False):
        if self.path == "/__stats": 
            b = ("%d" % LINK.bytes).encode(); self.send_response(200); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b); return
        if self.path == "/__reset": LINK.bytes = 0; self.send_response(204); self.send_header("Content-Length", "0"); self.end_headers(); return
        p = self.path.split("?")[0].split("#")[0]
        if p.endswith("/"): p += "index.html"
        f = os.path.normpath(os.path.join(ROOT, p.lstrip("/")))
        if not f.startswith(ROOT) or not os.path.isfile(f):
            self.send_response(404); self.send_header("Content-Length", "0"); self.end_headers(); return
        time.sleep(RTT)   # 往復の待ち
        data = open(f, "rb").read(); enc = None
        if f.endswith(TEXT) and "gzip" in (self.headers.get("Accept-Encoding") or ""):
            k = (f, os.path.getmtime(f))
            if k not in GZ: GZ[k] = gzip.compress(data, 6)
            data = GZ[k]; enc = "gzip"
        ctype = mimetypes.guess_type(f)[0] or "application/octet-stream"
        if f.endswith(".js"): ctype = "text/javascript"
        etag = '"%x-%x"' % (int(os.path.getmtime(f)), os.path.getsize(f))   # GitHub Pages と同じく ETag を付け、If-None-Match が合えば 304（本文なし）
        if LOGF:
            with open(LOGF, "a") as lf: lf.write("%.1f %s %s %d\n" % (time.time() - T0, "304" if self.headers.get("If-None-Match") == etag else "200", self.path.split("?")[0], len(data)))
        if self.headers.get("If-None-Match") == etag:
            self.send_response(304); self.send_header("ETag", etag); self.send_header("Cache-Control", "max-age=600"); self.send_header("Content-Length", "0"); self.end_headers(); LINK.send(300); return
        self.send_response(200); self.send_header("Content-Type", ctype); self.send_header("Content-Length", str(len(data))); self.send_header("ETag", etag)
        self.send_header("Cache-Control", "max-age=600")   # GitHub Pages と同じ
        if enc: self.send_header("Content-Encoding", enc)
        self.end_headers()
        if head: return
        LINK.send(300)   # ヘッダぶん
        try:
            for i in range(0, len(data), 4096):
                chunk = data[i:i+4096]; LINK.send(len(chunk)); self.wfile.write(chunk)
        except Exception: pass
class S(socketserver.ThreadingMixIn, http.server.HTTPServer): daemon_threads = True; allow_reuse_address = True
S(("127.0.0.1", PORT), H).serve_forever()
