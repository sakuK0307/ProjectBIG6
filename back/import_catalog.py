"""course.json を新しいカタログのテーブルへ取り込む。"""

import json
from pathlib import Path

import click
from flask.cli import with_appcontext
from sqlalchemy import delete, func, select
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy.exc import IntegrityError

from back.db import db
from back.enums import Program
from back.models.catalog import (
    COURSE_TYPES,
    TERMS,
    CatalogCredit,
    CatalogLecture,
    CatalogLectureTime,
    CatalogSubject,
    SubjectCategory,
)


CATALOG_PATH = Path(__file__).resolve().parents[1] / "scripts" / "data" / "course.json"


def standard_term(terms, subject_name):
    if len(terms) != 1 or terms[0] not in TERMS:
        raise ValueError(f"「{subject_name}」の標準学期は 1前〜4後 のいずれか1つを指定してください")
    return terms[0]


def time_ranges(slots):
    """同じ曜日の連続コマを、開始時限と終了時限にまとめる。"""
    ranges = []
    for weekday, period in sorted({(slot["day"], slot["period"]) for slot in slots}):
        previous = ranges[-1] if ranges else None
        if previous and previous["weekday"] == weekday and previous["period_to"] + 1 == period:
            previous["period_to"] = period
        else:
            ranges.append({"weekday": weekday, "period_from": period, "period_to": period})
    return ranges


def catalog_rows(courses, year):
    subjects = {}
    credits = {}
    categories = {}
    lectures = {}
    seen_course_types = set()

    for course in courses:
        name = course["name"]
        term = standard_term(course["terms"], name)
        exceptions = {
            entrance: standard_term(terms, name)
            for entrance, terms in course.get("termsByYear", {}).items()
        }
        subject = {
            "name": name,
            "group_name": course["group"],
            "std_term": term,
            "std_term_by_entrance": exceptions or None,
            "is_major": course["major"],
            "is_dsai": course["dsai"],
        }
        if subjects.setdefault(name, subject) != subject:
            raise ValueError(f"同名科目「{name}」に異なる科目情報があります")

        course_type = course["courseType"]
        if course_type != "both" and course_type not in COURSE_TYPES:
            raise ValueError(f"「{name}」のコース区分が不正です: {course_type}")
        applicable_courses = COURSE_TYPES if course_type == "both" else (course_type,)
        for applicable_course in applicable_courses:
            key = (name, applicable_course)
            if key in seen_course_types:
                raise ValueError(f"「{name}」の {applicable_course} 向けの行が複数あります")
            seen_course_types.add(key)
            credits.setdefault(name, []).extend(
                {
                    "course_type": applicable_course,
                    "program": program.name,
                    "credits": course["credits"],
                    "kind": course["kind"],
                    "dept": course["dept"],
                    "mark": course["prog"][program.name],
                }
                for program in Program
            )
            categories.setdefault(name, []).extend(
                {"course_type": applicable_course, "category": category}
                for category in dict.fromkeys(course["req"])
            )

        for offer in course["offers"]:
            code = offer["code"]
            english_group = None
            if name.startswith("英語コミュニケーション"):
                english_group = next((i for i, marker in enumerate("①②③④", 1) if marker in offer.get("label", "")), None)
            lecture = {
                "year": year,
                "code": code,
                "grade": int(term[0]),
                "semester": offer["sem"],
                "class_name": offer["cls"],
                "english_group": english_group,
                "biweekly": offer["biweekly"],
                "room": offer["room"],
                "teacher": offer["teacher"],
                "is_retake": offer["retake"],
            }
            entry = (name, lecture, time_ranges(offer["slots"]))
            if lectures.setdefault(code, entry) != entry:
                raise ValueError(f"講義コード {code} に異なる講義情報があります")

    return subjects, credits, categories, lectures


def upsert_rows(connection, table, rows, key_columns):
    if rows:
        statement = insert(table)
        statement = statement.on_conflict_do_update(
            index_elements=key_columns,
            set_={key: statement.excluded[key] for key in rows[0] if key not in key_columns},
        )
        connection.execute(statement, rows)


def replace_child_rows(connection, table, parent_key, parent_ids, rows):
    connection.execute(delete(table).where(parent_key.in_(parent_ids)))
    if rows:
        connection.execute(insert(table), rows)


def import_catalog(data):
    year = data["timetableYear"]
    courses = data["courses"]
    if type(year) is not int or year <= 0 or not isinstance(courses, list) or not courses:
        raise ValueError("timetableYear に年度、courses に科目の配列を指定してください")
    subjects, credits, categories, lectures = catalog_rows(courses, year)

    with db.engine.begin() as connection:
        # 過年度の時間割を追加しても、最新カタログの科目・単位情報を上書きしない。
        latest = connection.scalar(select(func.max(CatalogLecture.year)))
        existing_names = set(connection.scalars(select(CatalogSubject.name)))
        metadata_names = [name for name in subjects if latest is None or year >= latest or name not in existing_names]
        upsert_rows(connection, CatalogSubject.__table__, [subjects[name] for name in metadata_names], ("name",))
        subject_ids = dict(connection.execute(select(CatalogSubject.name, CatalogSubject.id)).all())
        imported_subject_ids = [subject_ids[name] for name in metadata_names]
        credit_rows = [
            dict(row, subject_id=subject_ids[name])
            for name in metadata_names
            for row in credits[name]
        ]
        category_rows = [
            dict(row, subject_id=subject_ids[name])
            for name in metadata_names
            for row in categories[name]
        ]
        replace_child_rows(
            connection, CatalogCredit.__table__, CatalogCredit.subject_id, imported_subject_ids, credit_rows,
        )
        replace_child_rows(
            connection, SubjectCategory.__table__, SubjectCategory.subject_id, imported_subject_ids, category_rows,
        )

        lecture_rows = [dict(row, subject_id=subject_ids[name]) for name, row, _ in lectures.values()]
        upsert_rows(connection, CatalogLecture.__table__, lecture_rows, ("year", "code"))
        lecture_ids = dict(connection.execute(
            select(CatalogLecture.code, CatalogLecture.id).where(CatalogLecture.year == year)
        ).all())
        time_rows = [
            dict(row, lecture_id=lecture_ids[code])
            for code, (_, _, rows) in lectures.items()
            for row in rows
        ]
        replace_child_rows(
            connection, CatalogLectureTime.__table__, CatalogLectureTime.lecture_id,
            [lecture_ids[code] for code in lectures], time_rows,
        )

    return year, len(subjects), len(credit_rows), len(category_rows), len(lectures), len(time_rows)


@click.command("init-db")
@click.option("--catalog", type=click.Path(path_type=Path, dir_okay=False), default=CATALOG_PATH)
@with_appcontext
def init_db_command(catalog):
    """course.json の科目・講義をSQLiteに登録します。"""
    try:
        data = json.loads(catalog.read_text(encoding="utf-8"))
        year, subjects, credits, categories, lectures, times = import_catalog(data)
    except (OSError, KeyError, TypeError, ValueError) as error:
        raise click.ClickException(f"{catalog.name} を取り込めませんでした。{error}") from error
    except IntegrityError as error:
        raise click.ClickException(f"DBの制約に合わないデータがあります。{error.orig}") from error

    click.echo(
        f"{year}年度のカタログを取り込みました。科目 {subjects} 件、単位情報 {credits} 件、"
        f"集計枠 {categories} 件、講義 {lectures} 件、時間枠 {times} 件。"
    )
