import json
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Barrier

from flask import Flask
from sqlalchemy import select, update

from back.api.catalog_api import catalog_api
from back.api.enrollment_api import enrollment_api
from back.api.profile_api import profile_api
from back.db import db, init_db
from back.import_catalog import CATALOG_PATH, import_catalog
from back.models.catalog import CatalogLecture, CatalogLectureTime, Enrollment


class EnrollmentApiTest(unittest.TestCase):
    def setUp(self):
        app = Flask(__name__)
        app.config.update(TESTING=True, SQLALCHEMY_DATABASE_URI="sqlite://")
        init_db(app)
        app.register_blueprint(catalog_api)
        app.register_blueprint(profile_api)
        app.register_blueprint(enrollment_api)

        result = app.test_cli_runner().invoke(args=["init-db"])
        self.assertEqual(result.exit_code, 0, result.output)
        self.client = app.test_client()
        self.advanced = self.client.get("/api/subjects").json
        self.subject_id = next(
            row["id"] for row in self.advanced if row["name"] == "英語コミュニケーションⅠ"
        )
        lectures = self.client.get(
            "/api/lectures", query_string={"subject": self.subject_id, "term": "1前"}
        ).json
        self.lecture_code = lectures[0]["code"]

    def save(self, subject_id, term, score, lecture_code=None):
        response = self.client.put(
            f"/api/enrollments/{subject_id}/{term}",
            json={"score": score, "lectureCode": lecture_code},
        )
        self.assertEqual(response.status_code, 200, response.json)
        return response.json

    def select_course(self, course):
        profile = self.client.get("/api/profile").json
        response = self.client.put("/api/profile", json={**profile, "courseType": course})
        self.assertEqual(response.status_code, 200, response.json)

    def test_saving_one_record_preserves_other_subjects_and_terms(self):
        other_id = next(row["id"] for row in self.advanced if row["id"] != self.subject_id)
        self.assertEqual(self.client.get("/api/enrollments").json, [])
        self.assertEqual(self.save(self.subject_id, "1前", None, self.lecture_code)["status"], "planned")
        retake = self.save(self.subject_id, "2前", 59, self.lecture_code)
        other = self.save(other_id, "1前", 90)
        edited = self.save(self.subject_id, "1前", 60, self.lecture_code)

        self.assertEqual(retake["status"], "failed")
        self.assertEqual(edited["status"], "passed")
        records = self.client.get("/api/enrollments").json
        self.assertCountEqual(records, [edited, retake, other])
        filtered = self.client.get("/api/enrollments", query_string={"term": "2前"}).json
        self.assertEqual(filtered, [retake])

    def test_move_conflict_keeps_both_records_and_success_keeps_score(self):
        source = self.save(self.subject_id, "1前", 85, self.lecture_code)
        destination = self.save(self.subject_id, "1後", 71)
        target_url = f"/api/enrollments/{self.subject_id}/1後"
        move_url = f"/api/enrollments/{self.subject_id}/1前/move"
        move = {"to": "1後", "lectureCode": None}

        self.assertEqual(self.client.post(move_url, json=move).status_code, 409)
        self.assertCountEqual(self.client.get("/api/enrollments").json, [source, destination])
        for _ in range(2):
            deleted = self.client.delete(target_url)
            self.assertEqual((deleted.status_code, deleted.data), (204, b""))

        response = self.client.post(move_url, json=move)
        expected = {**source, "term": "1後", "lectureCode": None, "lectureYear": None}
        self.assertEqual((response.status_code, response.json), (200, expected))
        self.assertEqual(self.client.get("/api/enrollments").json, [expected])
        self.assertEqual(self.client.post(move_url, json=move).status_code, 404)

    def test_course_switch_hides_records_without_deleting_them(self):
        self.select_course("general")
        general_ids = {row["id"] for row in self.client.get("/api/subjects").json}
        advanced_only_id = next(row["id"] for row in self.advanced if row["id"] not in general_ids)
        self.select_course("advanced")
        saved = self.save(advanced_only_id, "1前", 85)

        self.select_course("general")
        url = f"/api/enrollments/{advanced_only_id}/1前"
        self.assertEqual(self.client.get("/api/enrollments").json, [])
        self.assertEqual(self.client.put(url, json={"score": 99, "lectureCode": None}).status_code, 404)
        self.assertEqual(self.client.delete(url).status_code, 204)
        self.select_course("advanced")
        self.assertEqual(self.client.get("/api/enrollments").json, [saved])

    def test_draft_delete_requires_an_ungraded_record_with_the_expected_lecture(self):
        url = f"/api/enrollments/{self.subject_id}/1前"
        query = {"draftLectureCode": self.lecture_code}
        other_term = self.save(self.subject_id, "2前", None, self.lecture_code)
        self.save(self.subject_id, "1前", None, self.lecture_code)
        graded = self.save(self.subject_id, "1前", 85, self.lecture_code)

        self.assertEqual(self.client.delete(url, query_string=query).status_code, 409)
        self.assertCountEqual(self.client.get("/api/enrollments").json, [graded, other_term])

        planned = self.save(self.subject_id, "1前", None, self.lecture_code)
        wrong_lecture = self.client.delete(url, query_string={"draftLectureCode": "old-code"})
        self.assertEqual(wrong_lecture.status_code, 409)
        self.assertIn("error", wrong_lecture.json)
        self.assertCountEqual(self.client.get("/api/enrollments").json, [planned, other_term])

        deleted = self.client.delete(url, query_string=query)
        self.assertEqual((deleted.status_code, deleted.data), (204, b""))
        self.assertEqual(self.client.get("/api/enrollments").json, [other_term])

    def test_draft_delete_with_an_empty_code_requires_an_unassigned_lecture(self):
        url = f"/api/enrollments/{self.subject_id}/1前"
        query = {"draftLectureCode": ""}
        linked = self.save(self.subject_id, "1前", None, self.lecture_code)
        self.assertEqual(self.client.delete(url, query_string=query).status_code, 409)
        self.assertEqual(self.client.get("/api/enrollments").json, [linked])

        self.save(self.subject_id, "1前", None)
        self.assertEqual(self.client.delete(url, query_string=query).status_code, 204)
        self.assertEqual(self.client.get("/api/enrollments").json, [])

    def test_invalid_inputs_keep_the_current_record(self):
        saved = self.save(self.subject_id, "1前", 85, self.lecture_code)
        url = f"/api/enrollments/{self.subject_id}/1前"
        invalid_bodies = (
            {"score": True, "lectureCode": None},
            {"score": 101, "lectureCode": None},
            {"score": 90},
            {"score": 90, "lectureCode": "invalid"},
        )
        for body in invalid_bodies:
            with self.subTest(body=body):
                response = self.client.put(url, json=body)
                self.assertEqual(response.status_code, 400)
                self.assertIn("error", response.json)

        wrong_semester = self.client.put(
            f"/api/enrollments/{self.subject_id}/1後", json={"score": None, "lectureCode": self.lecture_code}
        )
        self.assertEqual(wrong_semester.status_code, 400)
        invalid_id = self.client.put(
            "/api/enrollments/r6/1前", json={"score": 85, "lectureCode": None}
        )
        self.assertEqual(invalid_id.status_code, 400)
        self.assertEqual(self.client.get("/api/enrollments", query_string={"term": "5前"}).status_code, 400)
        self.assertEqual(self.client.get("/api/enrollments").json, [saved])

    def test_draft_replacement_undo_redo_preserves_unassigned_plan(self):
        other = next(row for row in self.client.get("/api/lectures", query_string={"term": "1前"}).json
                     if row["subjectId"] != self.subject_id)
        other_id = other["subjectId"]
        original = self.save(self.subject_id, "1前", None, self.lecture_code)
        unassigned = self.save(other_id, "1前", None)
        old_grade = self.save(self.subject_id, "2前", 45)
        changes = [
            {"subjectId": self.subject_id, "before": {"score": None, "lectureCode": self.lecture_code}, "after": None},
            {"subjectId": other_id, "before": {"score": None, "lectureCode": None},
             "after": {"score": None, "lectureCode": other["code"]}},
        ]
        url = "/api/enrollments/draft/1前"
        response = self.client.patch(url, json={"changes": changes})
        self.assertEqual(response.status_code, 200, response.json)
        replacement = {**unassigned, "lectureCode": other["code"], "lectureYear": other["year"]}
        self.assertCountEqual(self.client.get("/api/enrollments").json, [replacement, old_grade])

        undo = [{**change, "before": change["after"], "after": change["before"]} for change in changes]
        self.assertEqual(self.client.patch(url, json={"changes": undo}).status_code, 200)
        self.assertCountEqual(self.client.get("/api/enrollments").json, [original, unassigned, old_grade])
        self.assertEqual(self.client.patch(url, json={"changes": changes}).status_code, 200)
        self.assertCountEqual(self.client.get("/api/enrollments").json, [replacement, old_grade])

    def test_draft_replacement_rolls_back_when_second_change_fails(self):
        other_id = next(row["id"] for row in self.advanced if row["id"] != self.subject_id)
        original = self.save(self.subject_id, "1前", None, self.lecture_code)
        changes = [
            {"subjectId": self.subject_id, "before": {"score": None, "lectureCode": self.lecture_code}, "after": None},
            {"subjectId": other_id, "before": None, "after": {"score": None, "lectureCode": "invalid"}},
        ]
        url = "/api/enrollments/draft/1前"
        self.assertEqual(self.client.patch(url, json={"changes": changes}).status_code, 400)
        self.assertEqual(self.client.get("/api/enrollments").json, [original])

        graded = self.save(other_id, "1前", 0)
        self.assertEqual(self.client.patch(url, json={"changes": changes}).status_code, 409)
        self.assertCountEqual(self.client.get("/api/enrollments").json, [original, graded])
        changes[1]["before"] = {"score": 0, "lectureCode": None}
        changes[1]["after"] = None
        self.assertEqual(self.client.patch(url, json={"changes": changes}).status_code, 400)
        self.assertCountEqual(self.client.get("/api/enrollments").json, [original, graded])

    def test_schedule_conflict_in_put_move_and_draft(self):
        lectures = {row["code"]: row for row in self.client.get("/api/lectures").json}
        other_id = lectures["641208"]["subjectId"]
        first = self.save(self.subject_id, "1前", None, self.lecture_code)
        other = self.save(other_id, "2前", None, "641208")
        body = {"score": None, "lectureCode": "641208"}
        self.assertEqual(self.client.put(f"/api/enrollments/{other_id}/1前", json=body).status_code, 409)
        self.assertEqual(self.client.post(f"/api/enrollments/{other_id}/2前/move",
                                         json={"to": "1前", "lectureCode": "641208"}).status_code, 409)
        change = {"subjectId": other_id, "before": None, "after": body}
        self.assertEqual(self.client.patch("/api/enrollments/draft/1前", json={"changes": [change]}).status_code, 409)
        self.assertCountEqual(self.client.get("/api/enrollments").json, [first, other])

        # 新しい講義が先に指定されても、元の予定を削除した最終状態で判定する。
        remove = {"subjectId": self.subject_id, "before": {"score": None, "lectureCode": self.lecture_code}, "after": None}
        self.assertEqual(self.client.patch("/api/enrollments/draft/1前", json={"changes": [change, remove]}).status_code, 200)
        self.assertCountEqual(self.client.get("/api/enrollments").json, [other, {**other, "term": "1前"}])

    def test_biweekly_lectures_allow_alternate_weeks(self):
        lectures = {row["code"]: row for row in self.client.get("/api/lectures").json}
        physics = lectures["641209"]["subjectId"]
        chemistry = lectures["641212"]["subjectId"]
        first = self.save(physics, "1前", None, "641209")
        second = self.save(chemistry, "1前", None, "641212")
        response = self.client.put(f"/api/enrollments/{chemistry}/1前", json={"score": None, "lectureCode": "641213"})
        self.assertEqual(response.status_code, 409)
        self.assertCountEqual(self.client.get("/api/enrollments").json, [first, second])

        # 毎週授業が連続コマの後半だけと重なる場合も登録できない。
        with self.client.application.app_context():
            lecture_id = db.session.scalar(select(CatalogLecture.id).where(CatalogLecture.code == self.lecture_code))
            db.session.execute(update(CatalogLectureTime).where(CatalogLectureTime.lecture_id == lecture_id)
                               .values(weekday="火", period_from=4, period_to=4))
            db.session.commit()
        response = self.client.put(f"/api/enrollments/{self.subject_id}/1前",
                                   json={"score": None, "lectureCode": self.lecture_code})
        self.assertEqual(response.status_code, 409)
        self.assertCountEqual(self.client.get("/api/enrollments").json, [first, second])

    def test_existing_conflict_does_not_prevent_score_correction(self):
        self.save(self.subject_id, "1前", None, self.lecture_code)
        # 旧版で保存されていた重複記録を再現する。
        with self.client.application.app_context():
            lecture = db.session.scalar(select(CatalogLecture).where(CatalogLecture.code == "641208"))
            other_id = lecture.subject_id
            db.session.add(Enrollment(subject_id=other_id, term="1前", score=45, lecture_id=lecture.id))
            db.session.commit()
        corrected = self.save(other_id, "1前", 55, "641208")
        self.assertEqual(corrected["score"], 55)
        self.assertEqual(len(self.client.get("/api/enrollments").json), 2)

    def test_historical_catalog_preserves_year_and_latest_subject_metadata(self):
        data = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
        latest_year = data["timetableYear"]
        historical_year = latest_year - 2
        data["timetableYear"] = historical_year
        course = next(row for row in data["courses"] if any(o["code"] == self.lecture_code for o in row["offers"]))
        offer = next(o for o in course["offers"] if o["code"] == self.lecture_code)
        offer["slots"] = [{"day": "月", "period": 1}]
        course["credits"] += 1
        original = next(row for row in self.advanced if row["id"] == self.subject_id)
        with self.client.application.app_context():
            import_catalog(data)
        self.assertEqual(self.client.get("/api/subjects").json, self.advanced)
        latest = next(row for row in self.client.get("/api/lectures").json if row["code"] == self.lecture_code)
        older = next(row for row in self.client.get("/api/lectures", query_string={"year": historical_year}).json if row["code"] == self.lecture_code)
        self.assertEqual(latest["year"], latest_year)
        self.assertEqual((older["year"], older["weekday"], older["periods"]), (historical_year, "月", [1]))
        self.assertEqual(older["credits"], original["credits"])
        all_versions = [row["year"] for row in self.client.get("/api/lectures", query_string={"year": "all"}).json if row["code"] == self.lecture_code]
        self.assertCountEqual(all_versions, [historical_year, latest_year])
        self.assertEqual(self.client.get("/api/lectures", query_string={"year": "bad"}).status_code, 400)
        self.assertEqual(self.client.get("/api/lectures", query_string={"year": historical_year - 1}).json, [])

        url = f"/api/enrollments/{self.subject_id}/1前"
        response = self.client.put(url, json={"score": 80, "lectureCode": self.lecture_code, "lectureYear": historical_year})
        self.assertEqual(response.status_code, 200, response.json)
        self.assertEqual(response.json["lectureYear"], historical_year)
        updated = self.save(self.subject_id, "1前", 85, self.lecture_code)
        self.assertEqual(updated["lectureYear"], historical_year)
        self.assertEqual(self.client.get("/api/enrollments").json, [updated])

        before = {"score": 85, "lectureCode": self.lecture_code, "lectureYear": historical_year}
        after = {**before, "lectureYear": latest_year}
        changes = [{"subjectId": self.subject_id, "before": before, "after": after}]
        url = "/api/enrollments/draft/1前"
        self.assertEqual(self.client.patch(url, json={"changes": changes}).json[0]["lectureYear"], latest_year)
        self.assertEqual(self.client.patch(url, json={"changes": changes}).status_code, 409)
        undo = [{**changes[0], "before": after, "after": before}]
        self.assertEqual(self.client.patch(url, json={"changes": undo}).json[0]["lectureYear"], historical_year)

    def test_notice_schedule_is_retained_without_official_catalog(self):
        notice = {"code": "641101", "year": 2024, "slots": [{"day": "水", "period": 3}]}
        url = f"/api/enrollments/{self.subject_id}/1前"
        response = self.client.put(url, json={"score": 80, "lectureCode": None, "lectureYear": None, "noticeSchedule": notice})
        self.assertEqual(response.status_code, 200, response.json)
        self.assertEqual(response.json["noticeSchedule"], notice)
        self.assertEqual(self.client.get("/api/enrollments").json, [response.json])
        corrected = self.save(self.subject_id, "1前", 85)
        self.assertEqual(corrected["noticeSchedule"], notice)
        self.assertEqual(self.client.get("/api/lectures", query_string={"year": 2024}).json, [])

        # 通知書の実績は保持するが、新規の講義候補との重複は防ぐ。
        other = next(row for row in self.client.get("/api/lectures").json if row["code"] == "641208")
        other_url = f"/api/enrollments/{other['subjectId']}/1前"
        self.assertEqual(self.client.put(other_url, json={"score": None, "lectureCode": other["code"]}).status_code, 409)
        second = {**notice, "code": other["code"]}
        self.assertEqual(self.client.put(other_url, json={"score": None, "lectureCode": None, "noticeSchedule": second}).status_code, 200)
        self.assertEqual(len(self.client.get("/api/enrollments").json), 2)
        self.assertEqual(self.client.delete(other_url).status_code, 204)
        moved = self.client.post(url + "/move", json={"to": "1後", "lectureCode": None, "noticeSchedule": None})
        self.assertEqual(moved.status_code, 200, moved.json)
        self.assertIsNone(moved.json["noticeSchedule"])
        restored = self.client.post(f"/api/enrollments/{self.subject_id}/1後/move", json={"to": "1前", "lectureCode": None, "noticeSchedule": notice})
        self.assertEqual(restored.json["noticeSchedule"], notice)
        self.assertEqual(self.client.delete(url).status_code, 204)
        self.assertEqual(self.client.get("/api/enrollments").json, [])

    def test_english_group_is_saved_and_available_in_catalog(self):
        profile = self.client.get("/api/profile").json
        self.assertIsNone(profile["englishGroup"])
        response = self.client.put("/api/profile", json={**profile, "className": "A", "englishGroup": 3})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get("/api/profile").json["englishGroup"], 3)
        self.assertEqual(self.client.put("/api/profile", json={**profile, "englishGroup": 5}).status_code, 400)
        self.assertEqual(self.client.put("/api/profile", json={key: value for key, value in response.json.items() if key != "englishGroup"}).json["englishGroup"], 3)
        lectures = {row["code"]: row for row in self.client.get("/api/lectures").json}
        self.assertEqual(lectures["641103"]["englishGroup"], 3)
        self.assertEqual(lectures["641107"]["englishGroup"], 3)
        self.assertIsNone(lectures["641191"]["englishGroup"])
        self.assertIsNone(lectures["643101"]["englishGroup"])

    def test_concurrent_conflicting_registrations(self):
        with TemporaryDirectory() as directory:
            app = Flask(__name__)
            path = (Path(directory) / "test.db").as_posix()
            app.config.update(TESTING=True, SQLALCHEMY_DATABASE_URI=f"sqlite:///{path}")
            init_db(app)
            app.register_blueprint(catalog_api)
            app.register_blueprint(enrollment_api)
            try:
                result = app.test_cli_runner().invoke(args=["init-db"])
                self.assertEqual(result.exit_code, 0, result.output)
                client = app.test_client()
                lectures = {row["code"]: row for row in client.get("/api/lectures").json}
                barrier = Barrier(2)

                def register(code):
                    subject_id = lectures[code]["subjectId"]
                    barrier.wait(timeout=5)
                    return app.test_client().put(f"/api/enrollments/{subject_id}/1前",
                                                 json={"score": None, "lectureCode": code}).status_code

                with ThreadPoolExecutor(max_workers=2) as executor:
                    statuses = list(executor.map(register, ("641101", "641208")))
                self.assertCountEqual(statuses, [200, 409])
                self.assertEqual(len(client.get("/api/enrollments").json), 1)
            finally:
                with app.app_context():
                    db.engine.dispose()
