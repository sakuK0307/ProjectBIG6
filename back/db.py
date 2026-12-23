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
        db.create_all()
        # 既存のSQLite DBにも英語の班設定を追加する。
        if db.engine.dialect.name == "sqlite":
            with db.engine.begin() as connection:
                connection.execute(text("BEGIN IMMEDIATE"))
                for table in ("lectures", "profile"):
                    columns = {column["name"] for column in inspect(connection).get_columns(table)}
                    if "english_group" not in columns:
                        connection.execute(text(f"ALTER TABLE {table} ADD COLUMN english_group INTEGER CHECK (english_group BETWEEN 1 AND 4)"))

    app.cli.add_command(init_db_command)
