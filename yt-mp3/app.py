"""Small private YouTube-to-MP3 downloader with a local web page.

Runs only on this computer (127.0.0.1). Needs: pip install yt-dlp imageio-ffmpeg
"""
import html
import os
import re
import shutil
import tempfile
import threading
import urllib.parse
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import imageio_ffmpeg
import yt_dlp

HOST, PORT = "127.0.0.1", 8765
SAVE_DIR = os.path.join(os.path.expanduser("~"), "Music", "YT-MP3")
QUALITIES = ("128", "192", "320")

PAGE = """<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>YT → MP3</title>
<style>
 body{font-family:system-ui,Tahoma,sans-serif;background:#111;color:#eee;
      display:flex;justify-content:center;padding:40px 16px;margin:0}
 .box{width:100%;max-width:520px}
 h1{font-size:22px;margin:0 0 20px}
 input,select,button{font:inherit;padding:12px;border-radius:10px;border:1px solid #333;
      background:#1c1c1c;color:#eee;box-sizing:border-box}
 input{width:100%;direction:ltr;margin-bottom:10px}
 .row{display:flex;gap:10px}
 select{flex:0 0 auto}
 button{flex:1;background:#e53935;border:none;font-weight:bold;cursor:pointer}
 button:disabled{opacity:.6;cursor:wait}
 .msg{margin-top:18px;padding:12px;border-radius:10px;background:#1c1c1c;white-space:pre-wrap}
 .err{background:#3a1414}
 small{color:#888;display:block;margin-top:24px}
</style></head><body><div class="box">
<h1>🎵 تحويل يوتيوب لـ MP3</h1>
<form method="post" action="/download" onsubmit="b.disabled=true;b.textContent='بيحمّل... استنى';">
 <input name="url" placeholder="الصق لينك الفيديو هنا" required autofocus value="{url}">
 <div class="row">
  <select name="q">{options}</select>
  <button id="b">تحميل MP3</button>
 </div>
</form>
{msg}
<small>الملفات بتتحفظ في: {save_dir}</small>
</div></body></html>"""


def render(url="", msg="", error=False, q="192"):
    options = "".join(
        f'<option value="{v}"{" selected" if v == q else ""}>{v} kbps</option>' for v in QUALITIES
    )
    box = f'<div class="msg{" err" if error else ""}">{html.escape(msg)}</div>' if msg else ""
    return (
        PAGE.replace("{url}", html.escape(url))
        .replace("{options}", options)
        .replace("{msg}", box)
        .replace("{save_dir}", html.escape(SAVE_DIR))
    )


def download_mp3(url, quality):
    """Download the audio of one video as MP3 into a temp folder; return the file path."""
    tmp = tempfile.mkdtemp(prefix="ytmp3_")
    opts = {
        "format": "bestaudio/best",
        "outtmpl": os.path.join(tmp, "%(title)s.%(ext)s"),
        "noplaylist": True,
        "quiet": True,
        "noprogress": True,
        "no_warnings": True,
        "ffmpeg_location": imageio_ffmpeg.get_ffmpeg_exe(),
        "postprocessors": [
            {"key": "FFmpegExtractAudio", "preferredcodec": "mp3", "preferredquality": quality},
            {"key": "FFmpegMetadata"},
        ],
    }
    with yt_dlp.YoutubeDL(opts) as ydl:
        ydl.download([url])
    files = [f for f in os.listdir(tmp) if f.lower().endswith(".mp3")]
    if not files:
        raise RuntimeError("التحويل ما طلّعش ملف MP3")
    return os.path.join(tmp, files[0])


class Handler(BaseHTTPRequestHandler):
    def _send_html(self, body, status=200):
        data = body.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path in ("/", "/index.html"):
            self._send_html(render())
        else:
            self.send_error(404)

    def do_POST(self):
        if self.path != "/download":
            return self.send_error(404)
        length = int(self.headers.get("Content-Length", 0))
        form = urllib.parse.parse_qs(self.rfile.read(length).decode("utf-8"))
        url = form.get("url", [""])[0].strip()
        q = form.get("q", ["192"])[0]
        q = q if q in QUALITIES else "192"
        if not re.match(r"^https?://", url):
            return self._send_html(render(url, "اللينك مش صحيح", True, q))
        try:
            path = download_mp3(url, q)
        except Exception as e:  # show any yt-dlp / ffmpeg error on the page
            return self._send_html(render(url, f"حصلت مشكلة:\n{e}", True, q))

        # keep a copy in the Music folder, then send the file to the browser
        os.makedirs(SAVE_DIR, exist_ok=True)
        name = os.path.basename(path)
        shutil.copy2(path, os.path.join(SAVE_DIR, name))
        with open(path, "rb") as f:
            data = f.read()
        shutil.rmtree(os.path.dirname(path), ignore_errors=True)

        self.send_response(200)
        self.send_header("Content-Type", "audio/mpeg")
        self.send_header("Content-Length", str(len(data)))
        self.send_header(
            "Content-Disposition",
            "attachment; filename=\"audio.mp3\"; filename*=UTF-8''" + urllib.parse.quote(name),
        )
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        pass


def main():
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    link = f"http://{HOST}:{PORT}"
    print(f"شغال على {link}  (اقفل الشباك ده عشان توقفه)")
    threading.Timer(1, lambda: webbrowser.open(link)).start()
    server.serve_forever()


if __name__ == "__main__":
    main()
