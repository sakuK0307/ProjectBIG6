# JORoute（城√）開発ガイド

## リポジトリ

- 開発対象は `tokimeki-marinosuke/JORoute`。元の `sakuK0307/ProjectBIG6` は参照用の upstream として扱う。作業前に `git status --short --branch` と `git remote -v` を確認する。
- 新しい機能や修正は既存の作業ブランチが適切か確認し、必要なら main からブランチを切る。コミット・プッシュ・PRはユーザーの指示に沿って行う。コミットの作者名は `tokimeki-marinosuke` を使用する。プッシュ先・PRの対象は JORoute のリポジトリを確認する。
- ローカルの絶対パスや特定のOS、特定のCodexセッションに依存しない実装にする。作業中の変更は維持し、コードとテストから現在の仕様を確認する。

## 開発方針

- Python / Flask / Flask-SQLAlchemy と HTML / CSS / Vanilla JavaScript を使用する。軽量性と読みやすさを優先し、必要な範囲を変更する。依存の追加は必要性を確認する。
- コメントは日本語で、人間が読んで判断しにくい意図や制約に絞る。
- 既存の共通ヘッダー、設定、講義選択UIを活用し、PC・タブレット・スマートフォンに対応する。角丸や基本の間隔は4pxを基準とする。
- 時間割は月〜土・1〜6限。実際の連続コマなどの開講情報に従い、2限と3限の間は昼休み。曜日・時限の異なる候補を同一講義として勝手に登録しない。
- 将来的なOpenStack上での運用を想定している。公開・デプロイやDBエンジン変更は明示的な作業として扱う。ライセンスの変更もユーザーの指示に沿う。

## コードの構成

| 場所 | 役割 |
| --- | --- |
| `main.py`, `back/auth.py`, `back/db.py` | Flask起動、Google認証・ゲスト、SQLite初期化と移行 |
| `back/models/catalog.py` | 共通科目・講義カタログ、ユーザー、個人設定、履修記録と通知書の時間割 |
| `back/api/` | 科目・講義、個人設定、履修記録のAPI |
| `templates/base.html` | 共通ヘッダー・設定・サイドバー |
| `templates/index.html`, `static/src/main.js` | 履修下書き・時間割 |
| `templates/list.html`, `static/js/list.js` | 履修リスト、検索、成績編集 |
| `templates/check.html`, `static/js/check.js` | 卒業判定・成績推移・プログラム別詳細 |
| `templates/requirements-card.html`, `static/js/requirements-card.js` | 共通の卒業要件カード |
| `static/js/judge.js`, `static/data/rules.json` | 卒業要件・成績の計算と判定基準 |
| `static/js/api.js`, `static/js/program-selection.js` | API呼び出し、プログラムの選択保存 |
| `static/js/pdf-import*.js` | 成績PDF・履修登録確認通知書の読み込み |
| `scripts/build_course.py`, `scripts/data/` | Excel・時間割PDFから科目を生成。詳細は `scripts/README.md` |
| `test/test_enrollments.py` | API、履修記録の整合性、認証、アカウント分離のテスト |

## データの整合性

- 科目と講義は区別する。科目IDで修得単位を集計し、講義ID・年度・コード・時間割で実際の開講枠を識別する。複数講義候補、クラスA/B、英語①〜④、隔週、再履修を考慮する。
- 履修記録はユーザー・科目・学期単位で保存する。点数未入力は履修予定、60点以上は合格、60点未満は不合格。不合格科目を単位に加算せず、再履修しても以前の記録を保持する。
- 時間割と履修リストは同じ履修記録を参照する。履修予定の変更・削除・Undo/Redo、複数枠登録は整合性を保つ。時限未確定の科目は履修リストに記録できる。
- 通知書から読み取った過年度の時間割は個別の履修記録として保持する。全学生向けカタログとは別の情報であり、過年度の資料がない場合は年度を明示して最新年度の候補を利用する。実際の日時や機能を推測で埋めない。
- PC・DE・HM・NSは複数選択できる。選択はプロフィールに保存し、卒業要件カードは選択中で修了までの残り科目数が最少のプログラムを表示する。卒業判定ページは個別の要件を表示する。各プログラムの修了判定を独立して計算し、共通科目の単位を重複加算しない。
- 既存のDBやAPIを変更するときは旧データ・呼び出し元との互換性、外部キー、トランザクション、ユーザー間分離を考慮する。

## 起動と検証

Python 3.12 / 3.13 の仮想環境で、リポジトリのルートから実行する。環境ごとの詳しい設定は `README.md`。

```sh
python -m pip install -r requirements.txt
python -m flask --app main init-db
python main.py
python -m unittest discover -s test -v
```

開発用URLは `http://localhost:5000/`。初めての環境ではローカルモードでも開発できる。画面を変更したら対象操作をPC・スマートフォン幅で確認し、APIやDB変更時は回帰テストを実行する。既存のデータを検証する場合はコピーやテスト用DBを使う。

## 認証・環境設定

- ローカル専用モードは `JOROUTE_AUTH_MODE=local`（既定値）。Googleモードではゲスト利用と設定画面からのログインを提供し、ユーザーごとの記録を分離する。
- Googleモードには `GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET`、`GOOGLE_REDIRECT_URI`、`JOROUTE_SECRET_KEY` が必要。 `.env.example` を参照する。秘密鍵は固定のランダム値を安全な場所に保持する。
- 認証はGoogle OIDC（Authlib）、セッションとCSRF対策はFlask。ユーザーIDの判定はサーバー側のセッションに従い、クライアント指定のIDを認可に使用しない。認証コード・秘密情報・個人の成績をログやコミットへ含めない。
- `.env`、`instance/myclassplan.db`、通知書や成績PDF、個人の設定はGitに含めない。別環境で同じ履修記録を利用する場合は、必要に応じて安全にDBを移行し、Googleクライアント情報と秘密鍵も別途設定する。
