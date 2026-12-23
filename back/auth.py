"""ログイン中のユーザーを特定し、個人データへのアクセスを制御する。"""

import os
from datetime import timedelta
from secrets import compare_digest, token_urlsafe
from urllib.parse import urlsplit

import click
from flask import abort, g, jsonify, redirect, render_template, request, session, url_for
from sqlalchemy import select, text, update
from sqlalchemy.dialects.sqlite import insert

from back.db import db
from back.models.catalog import Enrollment, Profile, User


def current_user_id():
    return g.user_id


def ensure_active_user():
    # ログインへの引き継ぎと同時に開始された書き込みを、旧ゲストIDで確定させない。
    provider = db.session.scalar(select(User.provider).where(User.id == current_user_id()))
    if provider not in ("local", "guest", "google"):
        abort(409, description="画面を再読み込みしてください")


def has_personal_data(user_id):
    return (db.session.get(Profile, user_id) is not None or
            db.session.scalar(select(Enrollment.user_id).where(Enrollment.user_id == user_id).limit(1)) is not None)


def transfer_personal_data(source_id, target_id):
    # 呼び出し元で書き込みをロックし、引き継ぎ先が空であることを確認する。
    db.session.execute(update(Enrollment).where(Enrollment.user_id == source_id).values(user_id=target_id))
    db.session.execute(update(Profile).where(Profile.user_id == source_id).values(user_id=target_id))


def set_session_user(user_id, *, guest_id=None, transferred_guest_id=None):
    session.clear()
    session.permanent = True
    session["user_id"] = user_id
    session["csrf"] = token_urlsafe(32)
    if guest_id is not None:
        session["guest_id"] = guest_id
    if transferred_guest_id is not None:
        session["transferred_guest_id"] = transferred_guest_id


def finish_guest_login(guest_id, account_id, *, keep_guest=False):
    # 同時に別端末から操作されても、保存済みの記録を上書きしない。
    guest = db.session.get(User, guest_id, populate_existing=True)
    account = db.session.get(User, account_id, populate_existing=True)
    if guest is None or guest.provider != "guest" or account is None or account.provider != "google":
        abort(400)
    guest_has_data = has_personal_data(guest_id)
    account_has_data = has_personal_data(account_id)
    if guest_has_data and account_has_data and not keep_guest:
        return False
    if not keep_guest:
        if guest_has_data:
            transfer_personal_data(guest_id, account_id)
        # 古いゲストのCookieが別の利用者に結び付かないようIDは再利用しない。
        guest.provider = "claimed"
    db.session.commit()
    set_session_user(account_id, guest_id=guest_id if keep_guest else None,
                     transferred_guest_id=None if keep_guest else guest_id)
    return True


def init_auth(app):
    mode = app.config.get("AUTH_MODE", os.environ.get("JOROUTE_AUTH_MODE", "local"))
    if mode not in ("local", "google"):
        raise RuntimeError("Invalid JOROUTE_AUTH_MODE")
    app.config["AUTH_MODE"] = mode
    if mode == "local":
        app.config["TRUSTED_HOSTS"] = ["localhost", "127.0.0.1", "[::1]"]
    if mode == "google":
        from authlib.integrations.flask_client import OAuth
        from authlib.integrations.base_client.errors import OAuthError
        from joserfc.errors import JoseError
        from requests.exceptions import RequestException

        secret = os.environ.get("JOROUTE_SECRET_KEY", "")
        client_id = os.environ.get("GOOGLE_CLIENT_ID", "").strip()
        client_secret = os.environ.get("GOOGLE_CLIENT_SECRET", "").strip()
        redirect_uri = os.environ.get("GOOGLE_REDIRECT_URI", "")
        parsed = urlsplit(redirect_uri)
        if len(secret) < 32 or not client_id or not client_secret:
            raise RuntimeError("Google OAuth credentials and JOROUTE_SECRET_KEY are required")
        if parsed.scheme != "https" and not (parsed.scheme == "http" and parsed.hostname in ("localhost", "127.0.0.1")):
            raise RuntimeError("GOOGLE_REDIRECT_URI must use HTTPS or localhost")
        app.config.update(SECRET_KEY=secret, SESSION_COOKIE_HTTPONLY=True,
                          SESSION_COOKIE_SAMESITE="Lax", SESSION_COOKIE_SECURE=parsed.scheme == "https",
                          PERMANENT_SESSION_LIFETIME=timedelta(days=365))
        oauth = OAuth(app)
        google = oauth.register(
            name="google",
            client_id=client_id,
            client_secret=client_secret,
            server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
            client_kwargs={"scope": "openid profile", "token_endpoint_auth_method": "client_secret_post"},
        )

        def login_error(reason):
            # 認証コードやトークンをログ・画面に出さず、失敗した段階だけを伝える。
            messages = {
                "invalid_client": "クライアントIDとクライアントシークレットの設定を確認してください。",
                "invalid_grant": "認証コードの交換に失敗しました。設定を確認し、再度ログインしてください。",
                "mismatching_state": "ログインを開始したときと同じURL・ブラウザで、もう一度お試しください。",
                "redirect_uri_mismatch": "Google CloudのリダイレクトURIとサーバーの設定を確認してください。",
                "origin_mismatch": "ブラウザのURLとサーバーのリダイレクトURIのホスト名・ポートを一致させてください。",
                "access_denied": "Googleログインが取り消されました。",
                "identity_missing": "Googleから本人確認情報を取得できませんでした。",
                "invalid_identity": "Googleの本人確認情報を検証できませんでした。",
                "network_error": "Googleへの接続に失敗しました。時間をおいて再度お試しください。",
                "oauth_error": "Googleログインに失敗しました。もう一度お試しください。",
            }
            if reason not in messages:
                reason = "oauth_error"
            app.logger.warning("Google login failed: %s", reason)
            session.pop("pending_google_id", None)
            return render_template("login.html", error=messages[reason], error_code=reason), 400

        @app.post("/auth/google")
        def google_login():
            if g.provider != "guest":
                return redirect(url_for("home"))
            session.pop("pending_google_id", None)
            if parsed.hostname in ("localhost", "127.0.0.1") and request.host != parsed.netloc:
                return login_error("origin_mismatch")
            try:
                return google.authorize_redirect(redirect_uri, prompt="select_account")
            except RequestException:
                return login_error("network_error")

        @app.get("/auth/google/callback")
        def google_callback():
            if g.provider != "guest":
                return redirect(url_for("home"))
            try:
                token = google.authorize_access_token()
                identity = token["userinfo"]
                subject = identity["sub"]
                if not isinstance(subject, str) or not subject:
                    return login_error("identity_missing")
            except OAuthError as error:
                return login_error(error.error)
            except (KeyError, TypeError, ValueError):
                return login_error("identity_missing")
            except JoseError:
                return login_error("invalid_identity")
            except RequestException:
                return login_error("network_error")
            db.session.execute(text("BEGIN IMMEDIATE"))
            statement = insert(User).values(provider="google", provider_subject=subject,
                                            display_name=identity.get("name"))
            db.session.execute(statement.on_conflict_do_update(
                index_elements=[User.provider, User.provider_subject],
                set_={"display_name": identity.get("name")}))
            user = db.session.scalar(select(User).where(User.provider == "google", User.provider_subject == subject))
            user_id = user.id
            guest_id = g.user_id
            if finish_guest_login(guest_id, user_id):
                return redirect(url_for("home"))
            db.session.commit()
            session["pending_google_id"] = user_id
            return render_template("login.html", conflict=True)

        @app.post("/auth/continue")
        def continue_login():
            account_id = session.pop("pending_google_id", None)
            if g.provider != "guest" or type(account_id) is not int:
                return redirect(url_for("home"))
            if request.form.get("choice") == "account":
                db.session.execute(text("BEGIN IMMEDIATE"))
                finish_guest_login(g.user_id, account_id, keep_guest=True)
            return redirect(url_for("home"))

        @app.post("/logout")
        def logout():
            if g.provider == "google":
                guest_id = session.get("guest_id")
                guest = db.session.get(User, guest_id) if type(guest_id) is int else None
                if guest is not None and guest.provider == "guest":
                    set_session_user(guest.id)
                else:
                    session.clear()
            return redirect(url_for("home"))

    register_user_context(app, mode)

    @app.cli.command("list-users")
    def list_users():
        for user in db.session.scalars(select(User).order_by(User.id)):
            click.echo(f"{user.id}: {user.provider} {user.display_name or ''}")

    @app.cli.command("claim-local-data")
    @click.argument("user_id", type=int)
    def claim_local_data(user_id):
        # 既存の個人データを、管理者が明示的に指定したログイン済みアカウントへ移す。
        db.session.execute(text("BEGIN IMMEDIATE"))
        user = db.session.get(User, user_id)
        if user is None or user.provider != "google":
            raise click.ClickException("Google account not found")
        if has_personal_data(user_id):
            raise click.ClickException("Target account already contains personal data")
        transfer_personal_data(1, user_id)
        db.session.commit()
        click.echo("Local data transferred.")


def register_user_context(app, mode):
    @app.before_request
    def identify_user():
        if request.endpoint == "static":
            return
        if mode == "local":
            if request.remote_addr not in ("127.0.0.1", "::1"):
                abort(403)
            g.user_id = 1
            return
        if request.endpoint is None:
            return
        user_id = session.get("user_id")
        user = db.session.get(User, user_id) if type(user_id) is int else None
        if user is None or user.provider not in ("guest", "google"):
            session.clear()
            if request.path.startswith("/api/"):
                return jsonify(error="画面を再読み込みしてください"), 401
            if request.endpoint not in ("home", "list_page", "check_page") or request.method != "GET":
                return redirect(url_for("home"))
            user = User(provider="guest", provider_subject=token_urlsafe(32))
            db.session.add(user)
            db.session.flush()
            user_id = user.id
            db.session.commit()
            set_session_user(user_id)
        g.user_id = user.id
        g.provider = user.provider
        g.display_name = user.display_name
        if request.endpoint in ("home", "list_page", "check_page"):
            g.transferred_guest_id = session.pop("transferred_guest_id", None)
        if request.path.startswith("/api/") and request.headers.get("X-User-ID") != str(user.id):
            return jsonify(error="ログイン中のユーザーが変更されました。画面を再読み込みしてください"), 409
        if request.method not in ("GET", "HEAD", "OPTIONS"):
            expected = session.get("csrf", "")
            actual = request.headers.get("X-CSRF-Token", "") or request.form.get("csrf", "")
            if not expected or not compare_digest(expected.encode(), actual.encode()):
                return jsonify(error="無効なリクエストです"), 403

    @app.after_request
    def prevent_private_cache(response):
        if request.endpoint != "static":
            response.cache_control.no_store = True
        if request.endpoint == "google_callback":
            response.headers["Referrer-Policy"] = "no-referrer"
        return response
