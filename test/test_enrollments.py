import unittest

from flask import Flask

from back.api.catalog_api import catalog_api
from back.api.enrollment_api import enrollment_api
from back.api.profile_api import profile_api
from back.db import init_db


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
        expected = {**source, "term": "1後", "lectureCode": None}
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
