"""入学年度・コース・クラス・集計する学期の取得と保存。"""

from flask import Blueprint, jsonify, request
from sqlalchemy import text
from sqlalchemy.dialects.sqlite import insert

from back.db import db
from back.auth import current_user_id, ensure_active_user
from back.enums import CourseType, Program
from back.models.catalog import COURSE_TYPES, Profile


MIN_ENTRANCE_YEAR = 2023
MAX_ENTRANCE_YEAR = 2026
ENTRANCE_YEAR_ERROR = (
    f"entrance は {MIN_ENTRANCE_YEAR}〜{MAX_ENTRANCE_YEAR} の入学年度を指定してください"
)

profile_api = Blueprint("profile_api", __name__, url_prefix="/api")


def is_valid_entrance_year(entrance):
    return type(entrance) is int and MIN_ENTRANCE_YEAR <= entrance <= MAX_ENTRANCE_YEAR


def current_profile():
    profile = db.session.get(Profile, current_user_id())
    if profile is not None:
        return profile
    return Profile(
        user_id=current_user_id(),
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
        selectedPrograms=profile.selected_programs,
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

    db.session.execute(text("BEGIN IMMEDIATE"))
    ensure_active_user()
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
    statement = insert(Profile).values(user_id=current_user_id(), plan_until="3前", **values)
    statement = statement.on_conflict_do_update(index_elements=[Profile.user_id], set_=values)
    db.session.execute(statement)
    db.session.commit()
    return jsonify(
        entrance=entrance,
        courseType=body["courseType"],
        className=body["className"],
        englishGroup=english_group,
        selectedPrograms=current_profile().selected_programs,
    )


@profile_api.put("/profile/programs")
def put_programs():
    body = request.get_json(silent=True)
    programs = body.get("selectedPrograms") if isinstance(body, dict) else None
    allowed = {program.name for program in Program}
    if (not isinstance(programs, list) or
            any(not isinstance(program, str) or program not in allowed for program in programs) or
            len(programs) != len(set(programs))):
        return jsonify(error="PC・DE・HM・NSからプログラムを選択してください"), 400

    db.session.execute(text("BEGIN IMMEDIATE"))
    ensure_active_user()
    profile = current_profile()
    values = {"selected_programs": programs}
    statement = insert(Profile).values(user_id=current_user_id(), entrance=profile.entrance,
                                       course_type=profile.course_type, class_name=profile.class_name,
                                       english_group=profile.english_group, plan_until=profile.plan_until, **values)
    db.session.execute(statement.on_conflict_do_update(index_elements=[Profile.user_id], set_=values))
    db.session.commit()
    return get_profile()
