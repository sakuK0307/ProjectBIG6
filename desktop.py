"""pywebview でアプリをデスクトップウィンドウとして起動する。

main.py の Flask アプリを裏のスレッドで動かし、そのURLを pywebview のウィンドウで開く。
ウィンドウを閉じるとサーバーも止まる。

    python desktop.py
"""

import os
import sys
import threading
from pathlib import Path

import flask
import webview
from werkzeug.serving import make_server

if getattr(sys, "frozen", False):
    # exe 化したときは、アプリ本体が毎回一時フォルダに展開される。
    # DB がそこに作られると終了時に消えるので、%LOCALAPPDATA%\ProjectBIG6 に置く。
    # main.py は書き換えずに、Flask が instance フォルダを決める処理だけ差し替える。
    DATA_DIR = Path(os.environ.get("LOCALAPPDATA", Path.home())) / "ProjectBIG6"
    flask.Flask.auto_find_instance_path = lambda self: str(DATA_DIR)

from main import app  # noqa: E402  (上の差し替えより後に読み込む必要がある)

HOST = "127.0.0.1"


def main():
    # ポート0にするとOSが空いているポートを選ぶので、5000番が使用中でも起動できる
    server = make_server(HOST, 0, app, threaded=True)
    port = server.socket.getsockname()[1]
    threading.Thread(target=server.serve_forever, daemon=True).start()

    webview.create_window(
        "ProjectBIG6",
        f"http://{HOST}:{port}/",
        width=1280,
        height=800,
        min_size=(800, 600),
    )
    try:
        webview.start()  # ウィンドウが閉じられるまでここで待つ
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
