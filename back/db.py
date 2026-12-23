"""db初期化など"""

from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import event, inspect, text

db = SQLAlchemy()


def enable_sqlite_foreign_keys(connection, _connection_record):
    connection.execute("PRAGMA foreign_keys = ON").close()


def init_db(app):
    """データベースをセットアップします。"""
    if "sqlalchemy" in app.extensions:
        return

    app.config.setdefault("SQLALCHEMY_DATABASE_URI", "sqlite:///myclassplan.db")
    app.config.setdefault("SQLALCHEMY_TRACK_MODIFICATIONS", False)
    db.init_app(app)

    from back.import_catalog import init_db_command

    with app.app_context():
        if db.engine.dialect.name == "sqlite":
            event.listen(db.engine, "connect", enable_sqlite_foreign_keys)
        if db.engine.dialect.name == "sqlite":
            with db.engine.begin() as connection:
                connection.execute(text("BEGIN IMMEDIATE"))
                tables = set(inspect(connection).get_table_names())
                legacy = []
                for table in ("enrollment_notices", "enrollments", "profile"):
                    if table in tables and "user_id" not in {c["name"] for c in inspect(connection).get_columns(table)}:
                        connection.execute(text(f"ALTER TABLE {table} RENAME TO {table}_legacy"))
                        legacy.append(table)
                db.metadata.create_all(connection)
                profile_columns = {c["name"] for c in inspect(connection).get_columns("profile")}
                if "selected_programs" not in profile_columns:
                    connection.execute(text("ALTER TABLE profile ADD COLUMN selected_programs JSON"))
                connection.execute(text("INSERT OR IGNORE INTO users (id, provider, provider_subject) VALUES (1, 'local', 'legacy')"))
                for table in ("lectures", "profile_legacy"):
                    if table in set(inspect(connection).get_table_names()):
                        columns = {c["name"] for c in inspect(connection).get_columns(table)}
                        if "english_group" not in columns:
                            connection.execute(text(f"ALTER TABLE {table} ADD COLUMN english_group INTEGER CHECK (english_group BETWEEN 1 AND 4)"))
                # 外部キーの参照先から順にコピーし、旧テーブルは逆順に削除する。
                fields = {
                    "profile": "entrance, course_type, class_name, english_group, plan_until",
                    "enrollments": "subject_id, term, score, lecture_id",
                    "enrollment_notices": "subject_id, term, schedule",
                }
                for table in reversed(legacy):
                    columns = fields[table]
                    connection.execute(text(f"INSERT INTO {table} (user_id, {columns}) SELECT 1, {columns} FROM {table}_legacy"))
                for table in legacy:
                    connection.execute(text(f"DROP TABLE {table}_legacy"))
                if connection.execute(text("PRAGMA foreign_key_check")).first():
                    raise RuntimeError("Database migration failed foreign key validation")
        else:
            db.create_all()

    app.cli.add_command(init_db_command)
