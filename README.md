# 城√（JORoute）

大学生向けの履修下書き・成績管理・卒業要件確認アプリです。元のProjectBIG6から派生しています。

Codexなどの開発エージェント向けの構成・開発方針は [AGENTS.md](AGENTS.md) を参照してください。

## 開発環境とDBのセットアップ

Python 3.12 / 3.13で、リポジトリのルートから実行します。SQLiteはPythonに含まれます。

### macOS・Linux

```sh
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m flask --app main init-db
python main.py
```

### Windows（PowerShell）

```powershell
py -3.13 -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m flask --app main init-db
.venv\Scripts\python.exe main.py
```

起動後はブラウザで [http://localhost:5000/](http://localhost:5000/) を開きます。

回帰テストは `python -m unittest discover -s test -v` で実行します。

`init-db` は `scripts/data/course.json` の科目・講義を各自のSQLite DB（`instance/myclassplan.db`）に登録します。

## 複数ユーザー・Googleログイン

通常起動はローカル専用モードです。既存のDBは起動時にユーザーID 1 の記録として移行されます。

Google Cloud Consoleでウェブアプリケーション用のOAuthクライアントを作成し、承認済みリダイレクトURIに `http://localhost:5000/auth/google/callback` を登録します。

毎回環境変数を入力する必要がないように、`.env.example` を `.env` にコピーして、`JOROUTE_AUTH_MODE=google` とGoogleの認証情報、固定の秘密鍵を設定できます。秘密鍵は `python -c "import secrets; print(secrets.token_urlsafe(48))"` で最初に1回生成し、安全な場所に保管してください。起動時に `.env` が読み込まれます。すでに設定した環境変数が優先されます。

PowerShellから直接設定して起動することもできます。

```powershell
$env:JOROUTE_AUTH_MODE = 'google'
$env:GOOGLE_CLIENT_ID = '<クライアントID>'
$env:GOOGLE_CLIENT_SECRET = '<クライアントシークレット>'
$env:GOOGLE_REDIRECT_URI = 'http://localhost:5000/auth/google/callback'
$env:JOROUTE_SECRET_KEY = '<32文字以上のランダムな固定の秘密鍵>'
python -m pip install -r requirements.txt
python main.py
```

ブラウザで `http://localhost:5000/` を開くとゲストとして利用できます。ゲストの履修記録・設定もブラウザごとに分離してDBへ保存されます。設定画面からGoogleログインすると、初回はゲストの記録をアカウントへ引き継ぎます。双方に保存済みの記録・設定がある場合は選択画面が表示され、ゲストの記録はログアウト後に再利用できます。ゲストの識別には有効期限365日のCookieを使うため、Cookieを削除すると元のゲスト記録にはアクセスできなくなります。サーバーに公開するときはHTTPSのリダイレクトURIを設定します。

既存のローカル記録をGoogleアカウントへ引き継ぐ場合は、先にログインしてアカウントを作成してから、管理者が次のコマンドを実行します。引き継ぎ先に履修記録・設定が存在する場合は処理を中止します。

```powershell
python -m flask --app main list-users
python -m flask --app main claim-local-data 2
```

`2` は実際に引き継ぐユーザーIDに置き換えてください。秘密鍵とクライアントシークレットはGitに保存しないでください。

## 別のPC・環境で開発を続ける

1. JORouteをcloneし、作業対象のブランチをcheckoutする。Codexではリポジトリのルートを開くと `AGENTS.md` の開発指示を参照できます。
2. 上記の開発環境をセットアップする。ローカルモードならGoogleの認証情報なしで画面とAPIを動かせます。
3. Googleログインを試す場合は `.env.example` をコピーし、同じOAuthクライアントの情報と固定の秘密鍵を個別に設定する。
4. 以前の履修・成績記録を引き継ぐ場合は、サーバーを停止した状態で `instance/myclassplan.db` を安全にバックアップ・移行する。別環境で既存のDBを置き換える際はその環境の記録もバックアップする。新しいアプリの起動時に必要なスキーマ移行が実行される。

`.env` と個人用DBはGit管理外です。クローンだけでアプリを開発できますが、個人の履修記録とGoogleの秘密情報は別途移行が必要です。将来的にOpenStackへサーバーを配置した場合は、同じサーバーにログインすることで履修記録を共有できます。
