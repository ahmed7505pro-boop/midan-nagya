@echo off
chcp 65001 >nul
cd /d "%~dp0"
where python >nul 2>nul || (
  echo Python mish mitsatab. Nazzelo min python.org w ikhtar "Add python.exe to PATH".
  pause
  exit /b
)
python -m pip install -q -U "yt-dlp[default]" imageio-ffmpeg deno
python app.py
pause
