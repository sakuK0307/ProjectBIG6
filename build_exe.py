"""desktop.py を、ダブルクリックで起動できるアプリにまとめる。

    python -m pip install -r requirements-desktop.txt pyinstaller
    python build_exe.py

できあがり（ビルドしたOS用のものだけができる。Windows で Mac 用は作れない）
    Windows: dist/ProjectBIG6.exe
    Mac:     dist/ProjectBIG6.app

build/ と dist/ は .gitignore 済み。
DB の保存先は desktop.py の user_data_dir() を参照。
"""

import os
import sys
from pathlib import Path

import PyInstaller.__main__

ROOT = Path(__file__).resolve().parent
APP_NAME = "ProjectBIG6"

# アプリに同梱するフォルダ（コピー元 → アプリ内での置き場所）
DATA = [
    ("templates", "templates"),
    ("static", "static"),
    ("scripts/data", "scripts/data"),
]

args = [
    str(ROOT / "desktop.py"),
    f"--name={APP_NAME}",
    "--windowed",    # Windows: コンソール画面を出さない / Mac: .app を作る
    "--noconfirm",   # 前回の dist/ を確認なしで上書き
    f"--distpath={ROOT / 'dist'}",
    f"--workpath={ROOT / 'build'}",
    f"--specpath={ROOT / 'build'}",
]

if sys.platform == "darwin":
    # Mac は .app（中身はフォルダ）にする。.app と --onefile の組み合わせは PyInstaller が非推奨
    args += ["--onedir", "--osx-bundle-identifier=com.big6.projectbig6"]
else:
    # Windows は exe 1つにまとめる
    args.append("--onefile")

for source, dest in DATA:
    # 区切り文字は Windows が「;」、Mac が「:」なので os.pathsep を使う
    args.append(f"--add-data={ROOT / source}{os.pathsep}{dest}")

PyInstaller.__main__.run(args)
