# Hello World!!
## we are team【BiG 6】

## 開発環境とDBのセットアップ

Python 3.13で、リポジトリのルートから実行します。SQLiteはPythonに含まれます。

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

起動後はブラウザで [http://127.0.0.1:5000/](http://127.0.0.1:5000/) を開きます。

`init-db` は `scripts/data/course.json` の科目・講義を各自のSQLite DB（`instance/myclassplan.db`）に登録します。
