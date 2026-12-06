"""SQLiteに取り込んだ科目・講義の一覧API。"""

from collections import defaultdict
from itertools import groupby

from flask import Blueprint, jsonify, request
from sqlalchemy import func, select

from back.db import db
from back.enums import CourseType
from back.models.catalog import (
    TERMS,
    CatalogCredit,
    CatalogLecture,
    CatalogLectureTime,
    CatalogSubject,
    Profile,
    SubjectCategory,
)


catalog_api = Blueprint("catalog_api", __name__, url_prefix="/api")


def course_and_entrance():
    profile = db.session.get(Profile, 1)
    if profile is None:
        return CourseType.ADVANCED.value, 2025
    return profile.course_type, profile.entrance


@catalog_api.get("/subjects")
def get_subjects():
    course_type, entrance = course_and_entrance()
    category_query = (
        select(SubjectCategory.subject_id, SubjectCategory.category)
        .where(SubjectCategory.course_type == course_type)
        .order_by(SubjectCategory.category)
    )
    categories = defaultdict(list)
    for subject_id, category in db.session.execute(category_query):
        categories[subject_id].append(category)

    subject_query = (
        select(CatalogSubject, CatalogCredit)
        .join(CatalogCredit, CatalogCredit.subject_id == CatalogSubject.id)
        .where(CatalogCredit.course_type == course_type)
        .order_by(CatalogSubject.id, CatalogCredit.program)
    )
    subjects = {}
    for subject, credit in db.session.execute(subject_query):
        if subject.id not in subjects:
            terms_by_entrance = subject.std_term_by_entrance or {}
            subjects[subject.id] = {
                "id": subject.id,
                "name": subject.name,
                "credits": credit.credits,
                "kind": credit.kind,
                "dept": credit.dept,
                "group": subject.group_name,
                "stdTerm": terms_by_entrance.get(str(entrance), subject.std_term),
                "categories": categories[subject.id],
                "marks": {},
                "isMajor": subject.is_major,
                "isDsai": subject.is_dsai,
            }
        subjects[subject.id]["marks"][credit.program] = credit.mark

    return jsonify(list(subjects.values()))


@catalog_api.get("/lectures")
def get_lectures():
    term = request.args.get("term")
    if term is not None and term not in TERMS:
        return jsonify(error="term は 1前〜4後 の学期を指定してください"), 400

    subject_id = request.args.get("subject", type=int)
    if "subject" in request.args and (subject_id is None or not 1 <= subject_id < 2**63):
        return jsonify(error="subject は正の整数の科目IDを指定してください"), 400

    course_type, _ = course_and_entrance()
    # 単位数は同じ科目・コースで共通。プログラム別の行を科目ごとに集約する。
    course_credits = (
        select(CatalogCredit.subject_id, func.min(CatalogCredit.credits).label("credits"))
        .where(CatalogCredit.course_type == course_type)
        .group_by(CatalogCredit.subject_id)
        .subquery()
    )
    latest_year = select(func.max(CatalogLecture.year)).correlate(None).scalar_subquery()
    query = (
        select(CatalogLecture, CatalogSubject.name, course_credits.c.credits, CatalogLectureTime)
        .join(CatalogSubject, CatalogSubject.id == CatalogLecture.subject_id)
        .join(course_credits, course_credits.c.subject_id == CatalogLecture.subject_id)
        .outerjoin(CatalogLectureTime, CatalogLectureTime.lecture_id == CatalogLecture.id)
        .where(CatalogLecture.year == latest_year)
        .order_by(CatalogLecture.id)
    )
    if term is not None:
        grade, half = term
        query = query.where(
            CatalogLecture.grade == int(grade),
            CatalogLecture.semester.in_((f"{half}期", "通年")),
        )
    if subject_id is not None:
        query = query.where(CatalogLecture.subject_id == subject_id)

    lectures = []
    for _, matches in groupby(db.session.execute(query), key=lambda row: row[0].id):
        rows = list(matches)
        lecture, subject_name, credits, _ = rows[0]
        periods_by_day = defaultdict(set)
        for _, _, _, slot in rows:
            if slot is not None:
                periods_by_day[slot.weekday].update(range(slot.period_from, slot.period_to + 1))

        halves = ("前", "後") if lecture.semester == "通年" else (lecture.semester[0],)
        result = {
            "code": lecture.code,
            "subjectId": lecture.subject_id,
            "subjectName": subject_name,
            "credits": credits,
            "semester": lecture.semester,
            "terms": [f"{lecture.grade}{half}" for half in halves],
            "weekday": None,
            "periods": [],
            "className": lecture.class_name,
            "room": lecture.room,
            "teacher": lecture.teacher,
            "biweekly": lecture.biweekly,
            "isRetake": lecture.is_retake,
        }
        if len(periods_by_day) == 1:
            weekday, periods = next(iter(periods_by_day.items()))
            result.update(weekday=weekday, periods=sorted(periods))
        elif periods_by_day:
            result["slots"] = [
                {"weekday": weekday, "periods": sorted(periods_by_day[weekday])}
                for weekday in sorted(periods_by_day, key="月火水木金土日".index)
            ]
        lectures.append(result)

    return jsonify(lectures)
