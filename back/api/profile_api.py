"""入学年度・コース・クラス・集計する学期の取得と保存。"""

from flask import Blueprint, jsonify, request
from sqlalchemy.dialects.sqlite import insert

from back.db import db
from back.enums import CourseType
from back.models.catalog import COURSE_TYPES, Profile


PROFILE_ID = 1
MIN_ENTRANCE_YEAR = 2023
MAX_ENTRANCE_YEAR = 2026
ENTRANCE_YEAR_ERROR = (
    f"entrance は {MIN_ENTRANCE_YEAR}〜{MAX_ENTRANCE_YEAR} の入学年度を指定してください"
)

profile_api = Blueprint("profile_api", __name__, url_prefix="/api")


def is_valid_entrance_year(entrance):
    return type(entrance) is int and MIN_ENTRANCE_YEAR <= entrance <= MAX_ENTRANCE_YEAR


def current_profile():
    profile = db.session.get(Profile, PROFILE_ID)
    if profile is not None:
        return profile
    return Profile(
        id=PROFILE_ID,
        entrance=2025,
        course_type=CourseType.ADVANCED.value,
        class_name=None,
        plan_until="3前",
    )


@profile_api.get("/profile")
def get_profile():
    profile = current_profile()
    response = jsonify(
        entrance=profile.entrance,
        courseType=profile.course_type,
        className=profile.class_name,
        englishGroup=profile.english_group,
    )
    response.cache_control.no_store = True
    return response


@profile_api.put("/profile")
def put_profile():
    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        return jsonify(error="JSON のオブジェクトを送ってください"), 400

    entrance = body.get("entrance")
    if not is_valid_entrance_year(entrance):
        return jsonify(error=ENTRANCE_YEAR_ERROR), 400
    if body.get("courseType") not in COURSE_TYPES:
        return jsonify(error="courseType は advanced または general を指定してください"), 400
    if "className" not in body or body["className"] not in ("A", "B", None):
        return jsonify(error="className は A、B、null のいずれかを指定してください"), 400

    english_group = body.get("englishGroup", current_profile().english_group)
    if english_group is not None and (type(english_group) is not int or not 1 <= english_group <= 4):
        return jsonify(error="英語クラスは①〜④または未定を指定してください"), 400

    values = {
        "entrance": entrance,
        "course_type": body["courseType"],
        "class_name": body["className"],
        "english_group": english_group,
    }
    # plan_until 列は画面で使わないが NOT NULL なので、初めて作るときだけ初期値を入れる
    statement = insert(Profile).values(id=PROFILE_ID, plan_until="3前", **values)
    statement = statement.on_conflict_do_update(index_elements=[Profile.id], set_=values)
    db.session.execute(statement)
    db.session.commit()
    return jsonify(
        entrance=entrance,
        courseType=body["courseType"],
        className=body["className"],
        englishGroup=english_group,
    )
