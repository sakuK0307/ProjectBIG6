"""新しい科目・講義カタログと、利用者の設定・履修記録。"""

from back.db import db
from back.enums import CourseType


TERMS = ("1前", "1後", "2前", "2後", "3前", "3後", "4前", "4後")
COURSE_TYPES = tuple(course.value for course in CourseType)


class CatalogSubject(db.Model):
    __tablename__ = "subjects"
    __table_args__ = (db.CheckConstraint(f"std_term IN {TERMS}"),)

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False, unique=True)
    group_name = db.Column(db.String(200), nullable=False)
    std_term = db.Column(db.String(2), nullable=False)
    std_term_by_entrance = db.Column(db.JSON(none_as_null=True))
    is_major = db.Column(db.Boolean(create_constraint=True), nullable=False)
    is_dsai = db.Column(db.Boolean(create_constraint=True), nullable=False)


class CatalogCredit(db.Model):
    __tablename__ = "credits"
    __table_args__ = (
        db.CheckConstraint(f"course_type IN {COURSE_TYPES}"),
        db.CheckConstraint("program IN ('PC', 'DE', 'HM', 'NS')"),
        db.CheckConstraint("credits >= 0"),
        db.CheckConstraint("kind IN ('必修', '選必', '選択', '自由')"),
        db.CheckConstraint("mark IN ('必', '◎', '※', '○', '')"),
    )

    subject_id = db.Column(db.Integer, db.ForeignKey("subjects.id"), primary_key=True)
    course_type = db.Column(db.String(8), primary_key=True)
    program = db.Column(db.String(2), primary_key=True)
    credits = db.Column(db.Integer, nullable=False)
    kind = db.Column(db.String(2), nullable=False)
    dept = db.Column(db.String(20), nullable=False)
    mark = db.Column(db.String(1), nullable=False)


class SubjectCategory(db.Model):
    __tablename__ = "subject_categories"
    __table_args__ = (db.CheckConstraint(f"course_type IN {COURSE_TYPES}"),)

    subject_id = db.Column(db.Integer, db.ForeignKey("subjects.id"), primary_key=True)
    course_type = db.Column(db.String(8), primary_key=True)
    category = db.Column(db.String(20), primary_key=True)


class CatalogLecture(db.Model):
    __tablename__ = "lectures"
    __table_args__ = (
        db.UniqueConstraint("year", "code"),
        db.UniqueConstraint("id", "subject_id"),
        db.CheckConstraint("grade BETWEEN 1 AND 4"),
        db.CheckConstraint("semester IN ('前期', '後期', '通年')"),
        db.CheckConstraint("class_name IN ('A', 'B', 'AB', '')"),
        db.CheckConstraint("biweekly IN ('A', 'B')"),
        db.CheckConstraint("english_group BETWEEN 1 AND 4"),
    )

    id = db.Column(db.Integer, primary_key=True)
    subject_id = db.Column(db.Integer, db.ForeignKey("subjects.id"), nullable=False)
    year = db.Column(db.Integer, nullable=False)
    code = db.Column(db.String(32), nullable=False)
    grade = db.Column(db.Integer, nullable=False)
    semester = db.Column(db.String(2), nullable=False)
    class_name = db.Column(db.String(2), nullable=False)
    biweekly = db.Column(db.String(1))
    english_group = db.Column(db.Integer)
    room = db.Column(db.Text)
    teacher = db.Column(db.Text)
    is_retake = db.Column(db.Boolean(create_constraint=True), nullable=False)


class CatalogLectureTime(db.Model):
    __tablename__ = "lecture_times"
    __table_args__ = (
        db.CheckConstraint("weekday IN ('月', '火', '水', '木', '金', '土', '日')"),
        db.CheckConstraint("period_from >= 1 AND period_to >= period_from"),
    )

    lecture_id = db.Column(db.Integer, db.ForeignKey("lectures.id"), primary_key=True)
    weekday = db.Column(db.String(1), primary_key=True)
    period_from = db.Column(db.Integer, primary_key=True)
    period_to = db.Column(db.Integer, nullable=False)


class User(db.Model):
    __tablename__ = "users"
    __table_args__ = (db.UniqueConstraint("provider", "provider_subject"),)

    id = db.Column(db.Integer, primary_key=True)
    provider = db.Column(db.String(20), nullable=False)
    provider_subject = db.Column(db.String(255), nullable=False)
    display_name = db.Column(db.String(255))


class Profile(db.Model):
    __tablename__ = "profile"
    __table_args__ = (
        db.CheckConstraint(f"course_type IN {COURSE_TYPES}"),
        db.CheckConstraint("class_name IN ('A', 'B')"),
        db.CheckConstraint("english_group BETWEEN 1 AND 4"),
        db.CheckConstraint(f"plan_until IN {TERMS}"),
    )

    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), primary_key=True)
    entrance = db.Column(db.Integer, nullable=False)
    course_type = db.Column(db.String(8), nullable=False)
    class_name = db.Column(db.String(1))
    english_group = db.Column(db.Integer)
    plan_until = db.Column(db.String(2), nullable=False)
    selected_programs = db.Column(db.JSON(none_as_null=True))


class Enrollment(db.Model):
    __tablename__ = "enrollments"
    __table_args__ = (
        db.ForeignKeyConstraint(["lecture_id", "subject_id"], ["lectures.id", "lectures.subject_id"]),
        db.CheckConstraint(f"term IN {TERMS}"),
        db.CheckConstraint("score IS NULL OR (typeof(score) = 'integer' AND score BETWEEN 0 AND 100)"),
    )

    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), primary_key=True)
    subject_id = db.Column(db.Integer, db.ForeignKey("subjects.id"), primary_key=True)
    term = db.Column(db.String(2), primary_key=True)
    score = db.Column(db.Integer)
    lecture_id = db.Column(db.Integer)


class EnrollmentNotice(db.Model):
    """履修登録確認通知書に記載された、個別の履修記録の時間割。"""
    __tablename__ = "enrollment_notices"
    __table_args__ = (
        db.ForeignKeyConstraint(["user_id", "subject_id", "term"], ["enrollments.user_id", "enrollments.subject_id", "enrollments.term"],
                                ondelete="CASCADE", onupdate="CASCADE"),
    )

    user_id = db.Column(db.Integer, primary_key=True)
    subject_id = db.Column(db.Integer, primary_key=True)
    term = db.Column(db.String(2), primary_key=True)
    schedule = db.Column(db.JSON(none_as_null=True), nullable=False)
