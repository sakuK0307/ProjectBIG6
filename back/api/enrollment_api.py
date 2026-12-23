"""科目・学期ごとの履修記録の取得と更新。"""

from sqlite3 import SQLITE_BUSY, SQLITE_CONSTRAINT_PRIMARYKEY, SQLITE_LOCKED

from flask import Blueprint, jsonify, request
from sqlalchemy import delete, or_, select, text, update
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.exc import IntegrityError, OperationalError
from sqlalchemy.orm import aliased

from back.db import db
from back.auth import current_user_id, ensure_active_user
from back.models.catalog import TERMS, CatalogCredit, CatalogLecture, CatalogLectureTime, CatalogSubject, Enrollment, EnrollmentNotice

from .catalog_api import latest_lecture_year
from .profile_api import current_profile


enrollment_api = Blueprint("enrollment_api", __name__, url_prefix="/api")


def begin_enrollment_write():
    # SQLiteでは保存前の確認からコミットまで他の書き込みを待たせる。
    db.session.execute(text("BEGIN IMMEDIATE"))
    ensure_active_user()


@enrollment_api.errorhandler(OperationalError)
def handle_database_error(error):
    db.session.rollback()
    code = getattr(error.orig, "sqlite_errorcode", 0) or 0
    if (code & 0xff) in (SQLITE_BUSY, SQLITE_LOCKED):
        return jsonify(error="履修記録を保存中です。少し待ってから再度操作してください"), 503
    raise error


def course_subject_ids():
    return select(CatalogCredit.subject_id).where(
        CatalogCredit.course_type == current_profile().course_type
    )


def enrollment_data(subject_id, term, score, lecture_code, lecture_year, notice_schedule=None):
    if score is None:
        status = "planned"
    else:
        status = "passed" if score >= 60 else "failed"
    return {
        "subjectId": subject_id,
        "term": term,
        "score": score,
        "lectureCode": lecture_code,
        "lectureYear": lecture_year,
        "noticeSchedule": notice_schedule,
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


def resolve_lecture(body, subject_id, term, current_lecture_id=None):
    code = body.get("lectureCode")
    valid_code = code is None or (isinstance(code, str) and bool(code))
    if "lectureCode" not in body or not valid_code:
        return None, (jsonify(error="lectureCode は講義コードの文字列または null を指定してください"), 400)
    year = body.get("lectureYear")
    if code is None:
        if year is not None:
            return None, (jsonify(error="講義未定の場合は lectureYear も null を指定してください"), 400)
        return None, None
    if "lectureYear" in body and (type(year) is not int or not 1 <= year <= 9999):
        return None, (jsonify(error="lectureYear は時間割の年度を指定してください"), 400)

    # 年度を指定しない従来の点数訂正では、保存済みの講義を維持する。
    current = db.session.get(CatalogLecture, current_lecture_id) if current_lecture_id is not None else None
    if year is None and current is not None and current.code == code:
        year = current.year
    lecture = db.session.scalar(
        select(CatalogLecture).where(
            CatalogLecture.code == code,
            CatalogLecture.year == (year if year is not None else latest_lecture_year()),
        )
    )
    if lecture is None:
        return None, (jsonify(error="指定された時間割年度に講義がありません"), 400)
    if lecture.subject_id != subject_id:
        return None, (jsonify(error="指定された講義はこの科目の講義ではありません"), 400)
    # 再履修では、講義の対象学年と異なる年次に履修できる。
    if lecture.semester not in (f"{term[1]}期", "通年"):
        return None, (jsonify(error="指定された講義の開講期と履修学期が一致しません"), 400)
    return lecture, None


def notice_schedule(body, lecture_id, existing=None):
    value = body.get("noticeSchedule", existing if lecture_id is None else None)
    if value is None:
        return None, None
    if lecture_id is not None or not isinstance(value, dict) or set(value) != {"code", "year", "slots"}:
        return None, (jsonify(error="通知書の時間割情報が不正です"), 400)
    code, year, slots = value["code"], value["year"], value["slots"]
    if not isinstance(code, str) or not code.isascii() or not code.isdecimal() or len(code) != 6:
        return None, (jsonify(error="通知書の講義番号は6桁の数字を指定してください"), 400)
    if type(year) is not int or not 1 <= year <= 9999 or not isinstance(slots, list) or len(slots) > 49:
        return None, (jsonify(error="通知書の年度または時間枠が不正です"), 400)
    seen = set()
    validated = []
    for slot in slots:
        if not isinstance(slot, dict) or set(slot) != {"day", "period"}:
            return None, (jsonify(error="曜日と時限を指定してください"), 400)
        day, period = slot["day"], slot["period"]
        if day not in ("月", "火", "水", "木", "金", "土", "日") or type(period) is not int or not 1 <= period <= 7:
            return None, (jsonify(error="通知書の曜日または時限が不正です"), 400)
        if (day, period) not in seen:
            validated.append({"day": day, "period": period})
            seen.add((day, period))
    return {"code": code, "year": year, "slots": validated}, None


def save_notice(subject_id, term, schedule):
    if schedule is None:
        db.session.execute(delete(EnrollmentNotice).where(EnrollmentNotice.user_id == current_user_id(), EnrollmentNotice.subject_id == subject_id, EnrollmentNotice.term == term))
    else:
        statement = insert(EnrollmentNotice).values(user_id=current_user_id(), subject_id=subject_id, term=term, schedule=schedule)
        db.session.execute(statement.on_conflict_do_update(index_elements=[EnrollmentNotice.user_id, EnrollmentNotice.subject_id, EnrollmentNotice.term],
                                                            set_={"schedule": schedule}))


def valid_draft_snapshot(value):
    if value is None:
        return True
    if not isinstance(value, dict) or not {"score", "lectureCode"} <= value.keys() or set(value) - {"score", "lectureCode", "lectureYear"}:
        return False
    score, code = value["score"], value["lectureCode"]
    valid_score = score is None or (type(score) is int and 0 <= score <= 100)
    valid_code = code is None or (isinstance(code, str) and bool(code))
    year = value.get("lectureYear")
    valid_year = "lectureYear" not in value or (year is None if code is None else type(year) is int and 1 <= year <= 9999)
    return valid_score and valid_code and valid_year


def schedule_conflict(subject_id, term, lecture_id):
    if lecture_id is None:
        return None
    candidate = aliased(CatalogLecture)
    candidate_time = aliased(CatalogLectureTime)
    # 連続コマの一部だけが重なる場合も衝突。隔週A・Bが異なる場合は同時履修できる。
    conflict = db.session.execute(
        select(CatalogSubject.name, CatalogLecture.code, CatalogLectureTime.weekday,
               CatalogLectureTime.period_from, candidate_time.period_from)
        .select_from(Enrollment)
        .join(CatalogLecture, CatalogLecture.id == Enrollment.lecture_id)
        .join(CatalogSubject, CatalogSubject.id == Enrollment.subject_id)
        .join(CatalogLectureTime, CatalogLectureTime.lecture_id == CatalogLecture.id)
        .join(candidate_time, (candidate_time.weekday == CatalogLectureTime.weekday)
              & (candidate_time.period_from <= CatalogLectureTime.period_to)
              & (candidate_time.period_to >= CatalogLectureTime.period_from))
        .join(candidate, candidate.id == candidate_time.lecture_id)
        .where(
            Enrollment.user_id == current_user_id(),
            Enrollment.term == term,
            Enrollment.subject_id != subject_id,
            Enrollment.subject_id.in_(course_subject_ids()),
            candidate.id == lecture_id,
            or_(candidate.biweekly.is_(None), CatalogLecture.biweekly.is_(None),
                candidate.biweekly == CatalogLecture.biweekly),
        )
        .limit(1)
    ).first()
    if conflict is not None:
        name, code, day, existing_start, candidate_start = conflict
        period = max(existing_start, candidate_start)
        db.session.rollback()
        return jsonify(error=f"{name}（{code}）と{day}曜{period}限が重複しています"), 409

    # 通知書由来の実際の時間割とも、新しい講義候補の重複を確認する。
    times = db.session.scalars(select(CatalogLectureTime).where(CatalogLectureTime.lecture_id == lecture_id)).all()
    notices = db.session.execute(
        select(EnrollmentNotice.schedule, CatalogSubject.name)
        .join(CatalogSubject, CatalogSubject.id == EnrollmentNotice.subject_id)
        .where(EnrollmentNotice.user_id == current_user_id(), EnrollmentNotice.term == term, EnrollmentNotice.subject_id != subject_id,
               EnrollmentNotice.subject_id.in_(course_subject_ids()))
    )
    for schedule, name in notices:
        for slot in schedule["slots"]:
            if any(t.weekday == slot["day"] and t.period_from <= slot["period"] <= t.period_to for t in times):
                db.session.rollback()
                return jsonify(error=f"{name}（通知書）と{slot['day']}曜{slot['period']}限が重複しています"), 409
    return None


@enrollment_api.get("/enrollments")
def get_enrollments():
    term = request.args.get("term")
    if term is not None and term not in TERMS:
        return jsonify(error="term は 1前〜4後 の学期を指定してください"), 400

    query = (
        select(Enrollment, CatalogLecture.code, CatalogLecture.year, EnrollmentNotice.schedule)
        .outerjoin(CatalogLecture, CatalogLecture.id == Enrollment.lecture_id)
        .outerjoin(EnrollmentNotice, (EnrollmentNotice.user_id == Enrollment.user_id) & (EnrollmentNotice.subject_id == Enrollment.subject_id) & (EnrollmentNotice.term == Enrollment.term))
        .where(Enrollment.user_id == current_user_id(), Enrollment.subject_id.in_(course_subject_ids()))
        .order_by(Enrollment.subject_id, Enrollment.term)
    )
    if term is not None:
        query = query.where(Enrollment.term == term)
    response = jsonify([
        enrollment_data(record.subject_id, record.term, record.score, code, year, notice)
        for record, code, year, notice in db.session.execute(query)
    ])
    response.cache_control.no_store = True
    return response


@enrollment_api.put("/enrollments/<subject_id_text>/<term>")
def put_enrollment(subject_id_text, term):
    begin_enrollment_write()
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
    current = db.session.get(Enrollment, (current_user_id(), subject_id, term))
    lecture, error = resolve_lecture(body, subject_id, term, current.lecture_id if current is not None else None)
    if error is not None:
        return error
    lecture_id = lecture.id if lecture is not None else None
    current_notice = db.session.get(EnrollmentNotice, (current_user_id(), subject_id, term))
    notice, error = notice_schedule(body, lecture_id, current_notice.schedule if current_notice is not None else None)
    if error is not None:
        return error
    if current is None or current.lecture_id != lecture_id:
        error = schedule_conflict(subject_id, term, lecture_id)
        if error is not None:
            return error

    values = {"score": score, "lecture_id": lecture_id}
    statement = insert(Enrollment).values(user_id=current_user_id(), subject_id=subject_id, term=term, **values)
    statement = statement.on_conflict_do_update(
        index_elements=[Enrollment.user_id, Enrollment.subject_id, Enrollment.term], set_=values
    )
    db.session.execute(statement)
    save_notice(subject_id, term, notice)
    result = enrollment_data(subject_id, term, score, body["lectureCode"], lecture.year if lecture is not None else None, notice)
    db.session.commit()
    return jsonify(result)


@enrollment_api.post("/enrollments/<subject_id_text>/<term>/move")
def move_enrollment(subject_id_text, term):
    begin_enrollment_write()
    subject_id, error = registration_subject(subject_id_text, term)
    if error is not None:
        return error

    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        return jsonify(error="JSON のオブジェクトを送ってください"), 400
    target = body.get("to")
    if target not in TERMS or target == term:
        return jsonify(error="to は現在と異なる 1前〜4後 の学期を指定してください"), 400
    lecture, error = resolve_lecture(body, subject_id, target)
    if error is not None:
        return error
    lecture_id = lecture.id if lecture is not None else None

    if db.session.get(Enrollment, (current_user_id(), subject_id, term)) is None:
        return jsonify(error="移動元の履修記録がありません"), 404
    notice, error = notice_schedule(body, lecture_id)
    if error is not None:
        return error
    error = schedule_conflict(subject_id, target, lecture_id)
    if error is not None:
        return error

    try:
        # 学期は主キーの一部なので、移動先の重複はDBの制約で防げる。
        result = db.session.execute(
            update(Enrollment)
            .where(Enrollment.user_id == current_user_id(), Enrollment.subject_id == subject_id, Enrollment.term == term)
            .values(term=target, lecture_id=lecture_id)
        )
        if result.rowcount == 0:
            db.session.rollback()
            return jsonify(error="移動元の履修記録がありません"), 404

        score = db.session.execute(
            select(Enrollment.score).where(Enrollment.user_id == current_user_id(), Enrollment.subject_id == subject_id, Enrollment.term == target)
        ).scalar_one()
        save_notice(subject_id, target, notice)
        result = enrollment_data(subject_id, target, score, body["lectureCode"], lecture.year if lecture is not None else None, notice)
        db.session.commit()
    except IntegrityError as error:
        db.session.rollback()
        if getattr(error.orig, "sqlite_errorcode", None) == SQLITE_CONSTRAINT_PRIMARYKEY:
            return jsonify(error="移動先に同じ科目の履修記録があります"), 409
        raise
    return jsonify(result)


@enrollment_api.patch("/enrollments/draft/<term>")
def change_draft(term):
    """時間割の変更をまとめて保存し、途中で失敗した場合は全件取り消す。"""
    body = request.get_json(silent=True)
    changes = body.get("changes") if isinstance(body, dict) else None
    if term not in TERMS or not isinstance(changes, list) or not changes:
        return jsonify(error="学期と変更する履修記録を指定してください"), 400

    begin_enrollment_write()
    seen = set()
    results = []
    changed_lectures = []
    for change in changes:
        if not isinstance(change, dict) or not {"subjectId", "before", "after"} <= change.keys():
            db.session.rollback()
            return jsonify(error="変更前と変更後の履修記録を指定してください"), 400
        subject_id, error = registration_subject(str(change["subjectId"]), term)
        if error is not None:
            db.session.rollback()
            return error
        before, after = change["before"], change["after"]
        if subject_id in seen or not valid_draft_snapshot(before) or not valid_draft_snapshot(after):
            db.session.rollback()
            return jsonify(error="変更する履修記録が不正です"), 400
        seen.add(subject_id)

        # 時間割の変更では点数の登録・変更・削除を行わない。
        previous_score = before["score"] if before is not None else None
        next_score = after["score"] if after is not None else None
        if previous_score != next_score:
            db.session.rollback()
            return jsonify(error="時間割から成績を変更することはできません"), 400

        key = (Enrollment.user_id == current_user_id(), Enrollment.subject_id == subject_id, Enrollment.term == term)
        current = db.session.execute(
            select(Enrollment, CatalogLecture.code, CatalogLecture.year)
            .outerjoin(CatalogLecture, CatalogLecture.id == Enrollment.lecture_id)
            .where(*key)
        ).one_or_none()
        if db.session.get(EnrollmentNotice, (current_user_id(), subject_id, term)) is not None:
            db.session.rollback()
            return jsonify(error="通知書から取り込んだ時間割は履修リストから変更してください"), 409
        actual = None if current is None else {"score": current[0].score, "lectureCode": current[1], "lectureYear": current[2]}
        expected = actual if before is None or "lectureYear" in before or actual is None else {key: actual[key] for key in ("score", "lectureCode")}
        if expected != before:
            db.session.rollback()
            return jsonify(error="履修記録が更新されています。時間割を確認してください。"), 409

        if after == before:
            if after is not None:
                results.append(enrollment_data(subject_id, term, after["score"], after["lectureCode"], current[2]))
            continue
        if after is None:
            statement = delete(Enrollment).where(*key)
        else:
            lecture, error = resolve_lecture(after, subject_id, term, current[0].lecture_id if current is not None else None)
            if error is not None:
                db.session.rollback()
                return error
            lecture_id = lecture.id if lecture is not None else None
            if lecture_id is not None and (current is None or current[0].lecture_id != lecture_id):
                changed_lectures.append((subject_id, lecture_id))
            values = {"score": after["score"], "lecture_id": lecture_id}
            if current is None:
                statement = insert(Enrollment).values(user_id=current_user_id(), subject_id=subject_id, term=term, **values).on_conflict_do_nothing()
            else:
                statement = update(Enrollment).where(*key).values(**values)
        if current is not None:
            record = current[0]
            statement = statement.where(Enrollment.score == record.score, Enrollment.lecture_id == record.lecture_id)
        if db.session.execute(statement).rowcount != 1:
            db.session.rollback()
            return jsonify(error="履修記録が更新されています。時間割を確認してください。"), 409
        if after is not None:
            results.append(enrollment_data(subject_id, term, after["score"], after["lectureCode"], lecture.year if lecture is not None else None))

    # 置き換えやUndoは全件を反映した状態で重複を確認する。
    for subject_id, lecture_id in changed_lectures:
        error = schedule_conflict(subject_id, term, lecture_id)
        if error is not None:
            return error
    db.session.commit()
    return jsonify(results)


@enrollment_api.delete("/enrollments")
def delete_all_enrollments():
    # 設定のコースの履修記録を、1 回のトランザクションでまとめて消す。
    begin_enrollment_write()
    db.session.execute(delete(Enrollment).where(Enrollment.user_id == current_user_id(), Enrollment.subject_id.in_(course_subject_ids())))
    db.session.commit()
    return "", 204


@enrollment_api.delete("/enrollments/<subject_id_text>/<term>")
def delete_enrollment(subject_id_text, term):
    begin_enrollment_write()
    subject_id, error = parse_enrollment_key(subject_id_text, term)
    if error is not None:
        return error
    statement = delete(Enrollment).where(
        Enrollment.user_id == current_user_id(),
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
        statement = statement.where(Enrollment.score.is_(None), matching_lecture,
            ~select(EnrollmentNotice.subject_id).where(EnrollmentNotice.user_id == Enrollment.user_id, EnrollmentNotice.subject_id == Enrollment.subject_id,
                                                      EnrollmentNotice.term == Enrollment.term).exists())

    result = db.session.execute(statement)
    if draft_code is not None and result.rowcount == 0:
        db.session.rollback()
        return jsonify(error="履修予定が更新されています。画面を再読み込みしてから操作してください。"), 409
    db.session.commit()
    return "", 204
