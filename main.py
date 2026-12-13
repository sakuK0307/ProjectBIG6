from flask import Flask, render_template

from back.api.catalog_api import catalog_api
from back.api.enrollment_api import enrollment_api
from back.api.profile_api import profile_api
from back.db import init_db

app = Flask(__name__)
init_db(app)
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

if(__name__=="__main__"):
    # ローカルホスト 5000ポートで実行
    app.run(debug=True,host="localhost",port=5000)
