"""現行の履修計画を保存するテーブル定義。"""

from back.db import db


class LocalPlan(db.Model):
    """この端末で使う1人分の履修計画。"""

    __tablename__ = "local_plan"
    __table_args__ = (db.CheckConstraint("id = 1", name="only_one_local_plan"),)

    id = db.Column(db.Integer, primary_key=True)
    payload = db.Column(db.JSON, nullable=False)
