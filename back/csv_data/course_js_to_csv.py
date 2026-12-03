"""templates/data/course.jsをDB登録用CSVへ変換します。"""

from __future__ import annotations

import csv
import json
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = SCRIPT_DIR.parent.parent
SOURCE_PATH = PROJECT_ROOT / "templates" / "data" / "course.js"

COURSE_TYPES = {
    "general": ("general",),
    "advanced": ("advanced",),
    "both": ("general", "advanced"),
}
PROGRAMS = ("PC", "DE", "HM", "NS")
CREDIT_TYPES = {
    "必修": "required",
    "選必": "required_elective",
    "選択": "elective",
    "自由": "free",
}
PROGRAM_DESIGNATIONS = {
    "": "none",
    "必": "required",
    "◎": "double_circle",
    "※": "reference",
    "○": "circle",
}
CURRICULUM_AREAS = {
    "総合基礎部門": "general_foundation",
    "専門教育部門": "professional_education",
    "他学部": "other_faculty",
}
SEMESTERS = {"前期": 0, "後期": 1}
WEEKDAYS = {
    "月": 0,
    "火": 1,
    "水": 2,
    "木": 3,
    "金": 4,
    "土": 5,
    "日": 6,
}
PARITIES = {None: 0, "A": 3, "B": 4}


def read_course_data(path: Path = SOURCE_PATH) -> dict:
    source = path.read_text(encoding="utf-8-sig")
    marker = "window.COURSE_DATA ="
    marker_index = source.find(marker)
    if marker_index < 0:
        raise ValueError(f"{path} does not contain {marker!r}")

    payload = source[marker_index + len(marker):].strip()
    if not payload.endswith(";"):
        raise ValueError(f"{path} is missing the terminating semicolon")
    return json.loads(payload[:-1].strip())


def mapped(mapping: dict, value, field: str, course_id: str):
    try:
        return mapping[value]
    except KeyError as error:
        raise ValueError(
            f"Unsupported {field} value {value!r} in course {course_id}"
        ) from error


def write_csv(path: Path, fieldnames: list[str], rows: list[dict]) -> None:
    with path.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def main() -> None:
    data = read_course_data()
    courses = data.get("courses")
    if not isinstance(courses, list):
        raise ValueError("course.js must contain a courses array")

    grouped_subjects: dict[str, dict] = {}
    source_subject_ids = set()
    for course in courses:
        course_id = str(course["id"])
        if course_id in source_subject_ids:
            raise ValueError(f"Duplicate course id: {course_id}")
        source_subject_ids.add(course_id)

        name = course["name"]
        subject = grouped_subjects.get(name)
        if subject is None:
            subject = {
                "subject_id": len(grouped_subjects) + 1,
                "subject_name": name,
                "source_course_ids": [],
                "source_entries": [],
            }
            grouped_subjects[name] = subject
        subject["source_course_ids"].append(course_id)
        subject["source_entries"].append(course)

    subject_id_by_course_id = {}
    subjects = []
    for subject in grouped_subjects.values():
        ids = subject["source_course_ids"]
        entries = subject["source_entries"]
        course_types = []
        for course in entries:
            course_id = str(course["id"])
            for course_type in mapped(
                COURSE_TYPES, course["courseType"], "courseType", course_id
            ):
                if course_type in course_types:
                    raise ValueError(
                        f"Duplicate course type for subject {subject['subject_name']!r}"
                    )
                course_types.append(course_type)
            subject_id_by_course_id[course_id] = subject["subject_id"]

        subjects.append(
            {
                "subject_id": subject["subject_id"],
                "subject_name": subject["subject_name"],
                "source_course_ids": "|".join(ids),
            }
        )

    credits_by_key = {}
    for course in courses:
        course_id = str(course["id"])
        subject_id = subject_id_by_course_id[course_id]
        area = mapped(CURRICULUM_AREAS, course["dept"], "dept", course_id)
        credit_type = mapped(CREDIT_TYPES, course["kind"], "kind", course_id)
        course_types = mapped(
            COURSE_TYPES, course["courseType"], "courseType", course_id
        )
        for course_type in course_types:
            for program in PROGRAMS:
                row = {
                    "subject_id": subject_id,
                    "course": course_type,
                    "program": program.lower(),
                    "credit_type": credit_type,
                    "program_designation": mapped(
                        PROGRAM_DESIGNATIONS,
                        course["prog"][program],
                        f"prog.{program}",
                        course_id,
                    ),
                    "curriculum_area": area,
                    "is_science_engineering_foundation": str(
                        course["group"] == "理工学基礎科目"
                    ).lower(),
                    "credits": course["credits"],
                }
                key = (subject_id, course_type, program)
                previous = credits_by_key.get(key)
                if previous is not None and previous != row:
                    raise ValueError(
                        f"Conflicting credit data for subject/course/program: {key}"
                    )
                credits_by_key[key] = row

    offers_by_code = {}
    for course in courses:
        course_id = str(course["id"])
        subject_id = subject_id_by_course_id[course_id]
        for offer in course["offers"]:
            code = str(offer["code"])
            if not code.isdigit():
                raise ValueError(f"Non-numeric offer code: {code!r}")
            previous = offers_by_code.get(code)
            if previous is not None:
                _, previous_offer, previous_subject_id = previous
                if (
                    previous_offer != offer
                    or previous_subject_id != subject_id
                ):
                    raise ValueError(f"Conflicting duplicate offer code: {code}")
                continue
            offers_by_code[code] = (course, offer, subject_id)

    timetable_year = data["timetableYear"]
    lecture_drafts = []
    time_drafts = []
    synthetic_id = max(int(code) for code in offers_by_code) + 1
    used_ids = {int(code) for code in offers_by_code}
    for code, (course, offer, subject_id) in offers_by_code.items():
        course_id = str(course["id"])
        terms = course.get("terms", [])
        if not terms or any(not term or not term[0].isdigit() for term in terms):
            raise ValueError(f"Cannot determine a single grade for course {course_id}")
        grades = {int(term[0]) for term in terms}
        if len(grades) != 1:
            raise ValueError(f"Cannot determine a single grade for course {course_id}")
        grade = grades.pop()

        semester_name = offer["sem"]
        if semester_name == "通年":
            semesters = (0, 1)
        else:
            semesters = (mapped(SEMESTERS, semester_name, "semester", course_id),)

        slots = offer["slots"]
        parity = mapped(PARITIES, offer["biweekly"], "biweekly", course_id)
        if slots:
            days = {slot["day"] for slot in slots}
            periods = sorted(slot["period"] for slot in slots)
            if (
                len(days) != 1
                or periods != list(range(periods[0], periods[-1] + 1))
                or offer["day"] not in days
                or offer["period"] != periods[0]
            ):
                raise ValueError(f"Unrepresentable time slots for offer {code}")
            weekday = mapped(WEEKDAYS, slots[0]["day"], "weekday", course_id)
            time_range = {
                "weekday": weekday,
                "start_period": periods[0],
                "end_period": periods[-1],
                "parity": parity,
                "class_group": offer["cls"],
            }
        else:
            if offer["day"] is not None or offer["period"] is not None:
                raise ValueError(f"Offer {code} has day/period but no time slots")
            time_range = None

        for semester_index, semester in enumerate(semesters):
            if semester_index == 0:
                lecture_id = int(code)
            else:
                while synthetic_id in used_ids:
                    synthetic_id += 1
                lecture_id = synthetic_id
                used_ids.add(lecture_id)
                synthetic_id += 1

            lecture_drafts.append(
                {
                    "lecture_id": lecture_id,
                    "subject_id": subject_id,
                    "year": timetable_year,
                    "semester": semester,
                    "grade": grade,
                    "source_offer_code": code,
                }
            )
            if time_range is not None:
                time_drafts.append(
                    {
                        "lecture_id": lecture_id,
                        **time_range,
                    }
                )

    lecture_rows = [
        {
            key: row[key]
            for key in (
                "lecture_id",
                "subject_id",
                "year",
                "semester",
                "grade",
                "source_offer_code",
            )
        }
        for row in lecture_drafts
    ]

    write_csv(
        SCRIPT_DIR / "subjects.csv",
        ["subject_id", "subject_name", "source_course_ids"],
        subjects,
    )
    write_csv(
        SCRIPT_DIR / "credits.csv",
        [
            "subject_id",
            "course",
            "program",
            "credit_type",
            "program_designation",
            "curriculum_area",
            "is_science_engineering_foundation",
            "credits",
        ],
        list(credits_by_key.values()),
    )
    write_csv(
        SCRIPT_DIR / "lectures.csv",
        [
            "lecture_id",
            "subject_id",
            "year",
            "semester",
            "grade",
            "source_offer_code",
        ],
        lecture_rows,
    )
    write_csv(
        SCRIPT_DIR / "lecture_times.csv",
        [
            "lecture_id",
            "weekday",
            "start_period",
            "end_period",
            "parity",
            "class_group",
        ],
        time_drafts,
    )

    print(
        "CSVを生成しました: "
        f"subjects={len(subjects)}, credits={len(credits_by_key)}, "
        f"lectures={len(lecture_rows)}, lecture_times={len(time_drafts)}"
    )


if __name__ == "__main__":
    main()
