"""CSVデータをFlask-SQLAlchemyのデータベースへ登録します。

実行例:
    py register_db_from_csv.py
"""

from __future__ import annotations

import csv
import re
import sys
from enum import IntEnum
from pathlib import Path

from flask import Flask
from sqlalchemy import MetaData


SCRIPT_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = SCRIPT_DIR.parent.parent

if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))


def read_rows(path: Path):
    with path.open(encoding="utf-8-sig", newline="") as handle:
        yield from csv.DictReader(handle)


def as_enum(enum_class, value: str):
    try:
        if issubclass(enum_class, IntEnum):
            return enum_class(int(value.strip()))
        return enum_class(value)
    except ValueError as error:
        raise ValueError(f"Invalid {enum_class.__name__} value: {value!r}") from error


def upgrade_sqlite_enum_constraints(db) -> list[str]:
    """SQLiteの既存テーブル制約に追加Enum値を反映します。"""
    if db.engine.dialect.name != "sqlite":
        return []

    required_values = {
        "credit": ("curriculum_area", ("other_faculty",)),
        "lecture_time": ("parity", ("3", "4")),
    }
    migrated = []

    with db.engine.begin() as connection:
        for table_name, (column_name, values) in required_values.items():
            row = connection.exec_driver_sql(
                "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?",
                (table_name,),
            ).first()
            if row is None:
                continue

            create_sql = row[0] or ""
            constraint = re.search(
                rf"CONSTRAINT\s+{re.escape(column_name)}\s+"
                rf"CHECK\s*\(\s*{re.escape(column_name)}\s+IN\s*\(([^)]*)\)\s*\)",
                create_sql,
                re.IGNORECASE,
            )
            if constraint and all(
                f"'{value}'" in constraint.group(1) for value in values
            ):
                continue

            model_table = db.metadata.tables[table_name]
            metadata = MetaData()
            for foreign_key in model_table.foreign_keys:
                referenced_table = db.metadata.tables[
                    foreign_key.column.table.key
                ]
                referenced_table.to_metadata(metadata)

            temporary_name = f"_enum_upgrade_{table_name}"
            temporary_table = model_table.to_metadata(
                metadata,
                name=temporary_name,
            )
            temporary_table.create(connection)

            columns = ", ".join(f'"{column.name}"' for column in model_table.columns)
            connection.exec_driver_sql(
                f'INSERT INTO "{temporary_name}" ({columns}) '
                f'SELECT {columns} FROM "{table_name}"'
            )
            connection.exec_driver_sql(f'DROP TABLE "{table_name}"')
            connection.exec_driver_sql(
                f'ALTER TABLE "{temporary_name}" RENAME TO "{table_name}"'
            )
            migrated.append(table_name)

    return migrated


def register_csv_data(db, csv_dir: Path = SCRIPT_DIR) -> None:
    from back.models.model import Credit, Lecture, LectureTime, Subject
    from back.enums import (
        CreditType,
        CourseType,
        CurriculumArea,
        Parity,
        Program,
        ProgramDesignation,
        Semester,
        Weekday,
    )

    try:
        subject_rows = list(read_rows(csv_dir / "subjects.csv"))
        merge_by_name = bool(subject_rows) and "source_course_ids" in subject_rows[0]
        subject_id_map = {}

        if merge_by_name:
            max_csv_id = max(int(row["subject_id"]) for row in subject_rows)
            next_subject_id = max(
                db.session.query(db.func.max(Subject.subject_id)).scalar() or 0,
                max_csv_id,
            ) + 1

            for row in subject_rows:
                source_subject_id = int(row["subject_id"])
                subject_name = row["subject_name"]
                matches = Subject.query.filter_by(subject_name=subject_name).all()
                if len(matches) > 1:
                    raise ValueError(
                        f"Multiple existing subjects named {subject_name!r}; "
                        "cannot safely merge course.js data"
                    )

                if matches:
                    subject = matches[0]
                else:
                    subject = Subject(
                        subject_id=next_subject_id,  # type: ignore[reportCallIssue]
                    )
                    next_subject_id += 1
                    db.session.add(subject)

                subject.subject_name = subject_name
                subject_id_map[source_subject_id] = subject.subject_id
        else:
            for row in subject_rows:
                subject_id = int(row["subject_id"])
                subject = db.session.get(Subject, subject_id)
                if subject is None:
                    subject = Subject(
                        subject_id=subject_id,  # type: ignore[reportCallIssue]
                    )
                    db.session.add(subject)
                subject.subject_name = row["subject_name"]
                subject_id_map[subject_id] = subject_id

        for row in read_rows(csv_dir / "credits.csv"):
            source_subject_id = int(row["subject_id"])
            if source_subject_id not in subject_id_map:
                raise ValueError(
                    f"Credit references unknown subject_id: {source_subject_id}"
                )
            subject_id = subject_id_map[source_subject_id]
            course = as_enum(CourseType, row["course"])
            program = as_enum(Program, row["program"])
            credit = db.session.get(Credit, (subject_id, course, program))
            if credit is None:
                credit = Credit(
                    subject_id=subject_id,  # type: ignore[reportCallIssue]
                    course=course,  # type: ignore[reportCallIssue]
                    program=program,  # type: ignore[reportCallIssue]
                )
                db.session.add(credit)
            credit.credit_type = as_enum(CreditType, row["credit_type"])
            credit.program_designation = as_enum(
                ProgramDesignation, row["program_designation"]
            )
            credit.credits = int(row["credits"])
            credit.curriculum_area = as_enum(
                CurriculumArea, row["curriculum_area"]
            )
            credit.is_science_engineering_foundation = (
                row["is_science_engineering_foundation"].strip().lower() == "true"
            )

        lecture_rows = list(read_rows(csv_dir / "lectures.csv"))
        lecture_ids = []
        for row in lecture_rows:
            if not row["lecture_id"]:
                continue
            source_subject_id = int(row["subject_id"])
            if source_subject_id not in subject_id_map:
                raise ValueError(
                    f"Lecture references unknown subject_id: {source_subject_id}"
                )
            lecture_id = int(row["lecture_id"])
            lecture_ids.append(lecture_id)
            lecture = db.session.get(Lecture, lecture_id)
            subject_id = subject_id_map[source_subject_id]
            if lecture is not None and lecture.subject_id != subject_id:
                raise ValueError(
                    f"lecture_id {lecture_id} already belongs to subject "
                    f"{lecture.subject_id}, not {subject_id}"
                )
            if lecture is None:
                lecture = Lecture(
                    lecture_id=lecture_id,  # type: ignore[reportCallIssue]
                )
                db.session.add(lecture)
            lecture.subject_id = subject_id
            lecture.year = int(row["year"])
            lecture.semester = as_enum(Semester, row["semester"])
            lecture.grade = int(row["grade"])

        lecture_times_path = csv_dir / "lecture_times.csv"
        if lecture_times_path.exists():
            if lecture_ids:
                db.session.query(LectureTime).filter(
                    LectureTime.lecture_id.in_(lecture_ids)
                ).delete(synchronize_session=False)

            for row in read_rows(lecture_times_path):
                if not row["lecture_id"]:
                    continue
                key = (
                    int(row["lecture_id"]),
                    as_enum(Weekday, row["weekday"]),
                    int(row["start_period"]),
                    as_enum(Parity, row["parity"]),
                    row["class_group"],
                )
                lecture_time = db.session.get(LectureTime, key)
                if lecture_time is None:
                    lecture_time = LectureTime(
                        lecture_id=key[0],  # type: ignore[reportCallIssue]
                        weekday=key[1],  # type: ignore[reportCallIssue]
                        start_period=key[2],  # type: ignore[reportCallIssue]
                        parity=key[3],  # type: ignore[reportCallIssue]
                        class_group=key[4],  # type: ignore[reportCallIssue]
                    )
                    db.session.add(lecture_time)
                lecture_time.end_period = int(row["end_period"])

        db.session.commit()
    except Exception:
        db.session.rollback()
        raise


def main() -> None:
    app = Flask(
        "project_big6_csv_import",
        instance_path=str(PROJECT_ROOT / "instance"),
    )
    app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///myclassplan.db"
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    from back.db import db, init_db

    init_db(app)

    with app.app_context():
        migrated_tables = upgrade_sqlite_enum_constraints(db)
        if migrated_tables:
            print(
                "既存DBのEnum制約を更新しました: "
                + ", ".join(migrated_tables)
            )
        register_csv_data(db)
        print(f"CSVをDBに登録しました: {app.instance_path}")


if __name__ == "__main__":
    main()
