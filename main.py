import json
from pathlib import Path

from flask import Flask, jsonify, render_template, request, send_from_directory
from sqlalchemy.dialects.sqlite import insert

from back.api.catalog_api import catalog_api
from back.api.enrollment_api import enrollment_api
from back.api.profile_api import ENTRANCE_YEAR_ERROR, is_valid_entrance_year, profile_api
from back.db import db, init_db
from back.enums import CourseType
from back.models.model import LocalPlan

app = Flask(__name__)
init_db(app)
app.register_blueprint(catalog_api)
app.register_blueprint(profile_api)
app.register_blueprint(enrollment_api)

LOCAL_PLAN_ID = 1
TERMS = ("1前", "1後", "2前", "2後", "3前", "3後", "4前", "4後")
COURSE_TYPES = tuple(course.value for course in CourseType)




# CSS・JS は static/ に移したので、Flask の /static/... で配信される。templates/css・templates/js はもうない
# @app.get("/css/<path:filename>")
# def page_css(filename):
#     css_dir = Path(__file__).resolve().parent / "templates" / "css"
#     return send_from_directory(css_dir, filename)


# @app.get("/js/<path:filename>")
# def page_js(filename):
#     js_dir = Path(__file__).resolve().parent / "templates" / "js"
#     return send_from_directory(js_dir, filename)

# HOME画面
@app.route("/")
def home():
    return render_template("index.html")


# LIST画面
@app.route("/list")
def list_page():
    return render_template("list.html")

@app.get("/list.html")
def list_page_a():
    return render_template("list.html")


# CHECK画面
@app.route("/check")
def check_page():
    return render_template("check.html")

@app.route("/hello")
def get_hello():
    """疎通確認用API"""
    return "hello!"

@app.route("/api/courses", methods=["GET"])
def get_courses():
    catalog_path = Path(__file__).resolve().parent / "scripts" / "data" / "course.json"
    with catalog_path.open(encoding="utf-8") as source:
        catalog = json.load(source)

    return jsonify(
        timetableYear=catalog["timetableYear"],
        rules=catalog["rules"],
        courses=catalog["courses"],
    )


@app.route("/api/plan", methods=["GET"])
def get_plan():
    saved = db.session.get(LocalPlan, LOCAL_PLAN_ID)
    payload = saved.payload if saved is not None else {
        "term": "3前", "entrance": 2025, "courseType": "advanced", "plan": {},
    }
    response = jsonify(payload)
    response.cache_control.no_store = True
    return response


def plan_errors(body):
    """フロントが送った履修計画で、保存できない項目を返す。"""
    if not isinstance(body, dict):
        return ["JSON のオブジェクトを送ってください"]

    errors = []
    if body.get("term") not in TERMS:
        errors.append("term は 1前〜4後 の学期を指定してください")
    entrance = body.get("entrance")
    if not is_valid_entrance_year(entrance):
        errors.append(ENTRANCE_YEAR_ERROR)
    if body.get("courseType") not in COURSE_TYPES:
        errors.append("courseType は advanced または general を指定してください")

    plan = body.get("plan")
    if not isinstance(plan, dict):
        return errors + ["plan は科目IDをキーとするオブジェクトにしてください"]
    for subject_id, entry in plan.items():
        path = f"plan/{subject_id}"
        if not isinstance(entry, dict):
            errors.append(f"{path} はオブジェクトにしてください")
            continue
        if "code" in entry and not isinstance(entry["code"], str):
            errors.append(f"{path}/code は講義コードの文字列にしてください")
        attempts = entry.get("attempts")
        if not isinstance(attempts, list) or not attempts:
            errors.append(f"{path}/attempts に1回以上の履修を指定してください")
            continue
        for index, attempt in enumerate(attempts):
            where = f"{path}/attempts/{index}"
            if not isinstance(attempt, dict):
                errors.append(f"{where} はオブジェクトにしてください")
                continue
            if attempt.get("term") not in TERMS:
                errors.append(f"{where}/term は 1前〜4後 の学期を指定してください")
            score = attempt.get("score")
            valid_score = score is None or (type(score) is int and 0 <= score <= 100)
            if "score" not in attempt or not valid_score:
                errors.append(f"{where}/score は 0〜100 の整数か null にしてください")
    return errors


@app.route("/api/plan", methods=["PUT"])
def update_plan():
    body = request.get_json(silent=True)
    errors = plan_errors(body)
    if errors:
        return jsonify(error="履修計画の形がおかしいので保存しませんでした", details=errors), 400

    # 初回の作成と2回目以降の上書きを、同じ1回のSQLで行う。
    statement = insert(LocalPlan).values(id=LOCAL_PLAN_ID, payload=body)
    upsert = statement.on_conflict_do_update(
        index_elements=[LocalPlan.id],
        set_={"payload": statement.excluded.payload},
    )
    db.session.execute(upsert)
    db.session.commit()
    return jsonify(body)

if(__name__=="__main__"):
    # ローカルホスト 5000ポートで実行
    app.run(debug=True,host="localhost",port=5000)
