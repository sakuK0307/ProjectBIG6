"""desktop.py を、ダブルクリックで起動できる exe にまとめる。

    python -m pip install -r requirements-desktop.txt pyinstaller
    python build_exe.py

できあがり: dist/ProjectBIG6.exe
（build/ と dist/ は .gitignore 済み。DB は %LOCALAPPDATA%\\ProjectBIG6 に保存される）
"""

import os
from pathlib import Path

import PyInstaller.__main__

ROOT = Path(__file__).resolve().parent

# exe に同梱するフォルダ（コピー元 → exe 内での置き場所）
DATA = [
    ("templates", "templates"),
    ("static", "static"),
    ("scripts/data", "scripts/data"),
]

args = [
    str(ROOT / "desktop.py"),
    "--name=ProjectBIG6",
    "--onefile",     # exe 1つにまとめる
    "--windowed",    # 黒いコンソール画面を出さない
    "--noconfirm",   # 前回の dist/ を確認なしで上書き
    f"--distpath={ROOT / 'dist'}",
    f"--workpath={ROOT / 'build'}",
    f"--specpath={ROOT / 'build'}",
]
for source, dest in DATA:
    args.append(f"--add-data={ROOT / source}{os.pathsep}{dest}")

PyInstaller.__main__.run(args)
