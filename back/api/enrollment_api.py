"""科目・学期ごとの履修記録の取得と更新。"""

from sqlite3 import SQLITE_CONSTRAINT_PRIMARYKEY

from flask import Blueprint, jsonify, request
from sqlalchemy import delete, select, update
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.exc import IntegrityError

from back.db import db
from back.models.catalog import TERMS, CatalogCredit, CatalogLecture, Enrollment

from .catalog_api import latest_lecture_year
from .profile_api import current_profile


enrollment_api = Blueprint("enrollment_api", __name__, url_prefix="/api")


def course_subject_ids():
    return select(CatalogCredit.subject_id).where(
        CatalogCredit.course_type == current_profile().course_type
    )


def enrollment_data(subject_id, term, score, lecture_code):
    if score is None:
        status = "planned"
    else:
        status = "passed" if score >= 60 else "failed"
    return {
        "subjectId": subject_id,
        "term": term,
        "score": score,
        "lectureCode": lecture_code,
        "status": status,
    }


def parse_enrollment_key(subject_id_text, term):
    try:
        subject_id = int(subject_id_text)
    except ValueError:
        subject_id = 0
    if not subject_id_text.isdecimal() or not 1 <= subject_id < 2**63:
        return None, (jsonify(error="subjectId は正の整数の科目IDを指定してください"), 400)
    if term not in TERMS:
        return None, (jsonify(error="term は 1前〜4後 の学期を指定してください"), 400)
    return subject_id, None


def registration_subject(subject_id_text, term):
    subject_id, error = parse_enrollment_key(subject_id_text, term)
    if error is not None:
        return None, error
    subject_query = course_subject_ids().where(CatalogCredit.subject_id == subject_id)
    if not db.session.scalar(select(subject_query.exists())):
        return None, (jsonify(error="選択中のコースに指定された科目がありません"), 404)
    return subject_id, None


def resolve_lecture(body, subject_id, term):
    code = body.get("lectureCode")
    valid_code = code is None or (isinstance(code, str) and bool(code))
    if "lectureCode" not in body or not valid_code:
        return None, (jsonify(error="lectureCode は講義コードの文字列または null を指定してください"), 400)
    if code is None:
        return None, None

    lecture = db.session.scalar(
        select(CatalogLecture).where(
            CatalogLecture.code == code,
            CatalogLecture.year == latest_lecture_year(),
        )
    )
    if lecture is None:
        return None, (jsonify(error="最新の時間割年度に指定された講義がありません"), 400)
    if lecture.subject_id != subject_id:
        return None, (jsonify(error="指定された講義はこの科目の講義ではありません"), 400)
    # 再履修では、講義の対象学年と異なる年次に履修できる。
    if lecture.semester not in (f"{term[1]}期", "通年"):
        return None, (jsonify(error="指定された講義の開講期と履修学期が一致しません"), 400)
    return lecture.id, None


@enrollment_api.get("/enrollments")
def get_enrollments():
    term = request.args.get("term")
    if term is not None and term not in TERMS:
        return jsonify(error="term は 1前〜4後 の学期を指定してください"), 400

    query = (
        select(Enrollment, CatalogLecture.code)
        .outerjoin(CatalogLecture, CatalogLecture.id == Enrollment.lecture_id)
        .where(Enrollment.subject_id.in_(course_subject_ids()))
        .order_by(Enrollment.subject_id, Enrollment.term)
    )
    if term is not None:
        query = query.where(Enrollment.term == term)
    response = jsonify([
        enrollment_data(record.subject_id, record.term, record.score, code)
        for record, code in db.session.execute(query)
    ])
    response.cache_control.no_store = True
    return response


@enrollment_api.put("/enrollments/<subject_id_text>/<term>")
def put_enrollment(subject_id_text, term):
    subject_id, error = registration_subject(subject_id_text, term)
    if error is not None:
        return error

    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        return jsonify(error="JSON のオブジェクトを送ってください"), 400
    score = body.get("score")
    valid_score = score is None or (type(score) is int and 0 <= score <= 100)
    if "score" not in body or not valid_score:
        return jsonify(error="score は 0〜100 の整数または null を指定してください"), 400
    lecture_id, error = resolve_lecture(body, subject_id, term)
    if error is not None:
        return error

    values = {"score": score, "lecture_id": lecture_id}
    statement = insert(Enrollment).values(subject_id=subject_id, term=term, **values)
    statement = statement.on_conflict_do_update(
        index_elements=[Enrollment.subject_id, Enrollment.term], set_=values
    )
    db.session.execute(statement)
    db.session.commit()
    return jsonify(enrollment_data(subject_id, term, score, body["lectureCode"]))


@enrollment_api.post("/enrollments/<subject_id_text>/<term>/move")
def move_enrollment(subject_id_text, term):
    subject_id, error = registration_subject(subject_id_text, term)
    if error is not None:
        return error

    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        return jsonify(error="JSON のオブジェクトを送ってください"), 400
    target = body.get("to")
    if target not in TERMS or target == term:
        return jsonify(error="to は現在と異なる 1前〜4後 の学期を指定してください"), 400
    lecture_id, error = resolve_lecture(body, subject_id, target)
    if error is not None:
        return error

    try:
        # 学期は主キーの一部なので、移動先の重複はDBの制約で防げる。
        result = db.session.execute(
            update(Enrollment)
            .where(Enrollment.subject_id == subject_id, Enrollment.term == term)
            .values(term=target, lecture_id=lecture_id)
        )
        if result.rowcount == 0:
            db.session.rollback()
            return jsonify(error="移動元の履修記録がありません"), 404

        score = db.session.execute(
            select(Enrollment.score).where(Enrollment.subject_id == subject_id, Enrollment.term == target)
        ).scalar_one()
        db.session.commit()
    except IntegrityError as error:
        db.session.rollback()
        if getattr(error.orig, "sqlite_errorcode", None) == SQLITE_CONSTRAINT_PRIMARYKEY:
            return jsonify(error="移動先に同じ科目の履修記録があります"), 409
        raise
    return jsonify(enrollment_data(subject_id, target, score, body["lectureCode"]))


@enrollment_api.delete("/enrollments")
def delete_all_enrollments():
    # 設定のコースの履修記録を、1 回のトランザクションでまとめて消す。
    db.session.execute(delete(Enrollment).where(Enrollment.subject_id.in_(course_subject_ids())))
    db.session.commit()
    return "", 204


@enrollment_api.delete("/enrollments/<subject_id_text>/<term>")
def delete_enrollment(subject_id_text, term):
    subject_id, error = parse_enrollment_key(subject_id_text, term)
    if error is not None:
        return error
    statement = delete(Enrollment).where(
        Enrollment.subject_id == subject_id,
        Enrollment.term == term,
        Enrollment.subject_id.in_(course_subject_ids()),
    )
    draft_code = request.args.get("draftLectureCode")
    if draft_code is not None:
        matching_lecture = (
            Enrollment.lecture_id.in_(select(CatalogLecture.id).where(CatalogLecture.code == draft_code))
            if draft_code else Enrollment.lecture_id.is_(None)
        )
        statement = statement.where(Enrollment.score.is_(None), matching_lecture)

    result = db.session.execute(statement)
    if draft_code is not None and result.rowcount == 0:
        db.session.rollback()
        return jsonify(error="履修予定が更新されています。画面を再読み込みしてから操作してください。"), 409
    db.session.commit()
    return "", 204
