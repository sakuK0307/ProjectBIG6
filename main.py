from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, render_template
from werkzeug.serving import WSGIRequestHandler

from back.api.catalog_api import catalog_api
from back.api.enrollment_api import enrollment_api
from back.api.profile_api import profile_api
from back.db import init_db
from back.auth import init_auth

load_dotenv(Path(__file__).with_name(".env"))
app = Flask(__name__)
init_db(app)
init_auth(app)
app.register_blueprint(catalog_api)
app.register_blueprint(profile_api)
app.register_blueprint(enrollment_api)


# HOME画面
@app.route("/")
def home():
    return render_template("index.html")


# LIST画面
@app.route("/list")
def list_page():
    return render_template("list.html")


# CHECK画面
@app.route("/check")
def check_page():
    return render_template("check.html")

class LocalRequestHandler(WSGIRequestHandler):
    def log_request(self, code="-", size="-"):
        # Googleのコールバックに含まれる認証コードをアクセスログから除く。
        if getattr(self, "path", "").split("?", 1)[0] == "/auth/google/callback":
            self.log("info", '"%s /auth/google/callback %s" %s %s', self.command, self.request_version, code, size)
        else:
            super().log_request(code, size)


if(__name__=="__main__"):
    # ローカルホスト 5000ポートで実行
    app.run(debug=app.config['AUTH_MODE'] == 'local', host="localhost", port=5000,
            request_handler=LocalRequestHandler)
