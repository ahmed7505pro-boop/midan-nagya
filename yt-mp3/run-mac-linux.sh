#!/bin/sh
cd "$(dirname "$0")"
python3 -m pip install -q -U "yt-dlp[default]" imageio-ffmpeg deno
python3 app.py
