"""db初期化など"""

from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import event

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
    from back.models import model as _models

    with app.app_context():
        if db.engine.dialect.name == "sqlite":
            event.listen(db.engine, "connect", enable_sqlite_foreign_keys)
        db.create_all()

    app.cli.add_command(init_db_command)
