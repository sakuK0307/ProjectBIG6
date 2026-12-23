# scripts：科目データを作る

卒業判定 Excel と授業時間割表 PDF から、アプリが使う 2 つのファイルを作る。

| できるファイル | 中身 | 使うところ |
|---|---|---|
| `scripts/data/course.json` | 科目と講義（講義コード・曜日時限・教室・担当） | DB への取り込み（`flask --app main init-db`） |
| `static/data/rules.json` | 必要単位数・進級などの条件・GP 表・成績概況の基準 | 画面が直接読む |

どちらも自動で作るファイルなので、手で編集しない。

## 作り直す

1. 元の資料を `scripts/materials/` に置く（git には入れていない）
   - `course_registration_plan.xlsx`：卒業判定 Excel。成績の入っていないものでよい
   - `<年度>info_eng01.pdf`：授業時間割表
2. 実行する（リポジトリ直下で）
   ```powershell
   pip install -r scripts/requirements.txt
   python scripts/build_course.py
   ```
3. DB に取り込み直す
   ```powershell
   uv run flask --app main init-db
   ```

過年度の時間割を追加する場合は、出力先を変えて科目カタログを生成し、`--catalog` でファイルを指定して取り込みます。

```powershell
python scripts/build_course.py scripts/materials/course_registration_plan.xlsx scripts/materials/2024info_eng01.pdf scripts/data/course-2024.json scripts/data/rules-2024.json
python -m flask --app main init-db --catalog scripts/data/course-2024.json
```

既存の年度の講義は保持されます。過年度のカタログを追加しても、最新の科目・単位数・集計区分は維持します。卒業要件ルールは現行年度の `static/data/rules.json` を使用します。

時間割表に無かった科目が表示される。日本語Ⅰ〜Ⅴ・基礎ゼミナールなど、もともと時間割に載らない科目なら問題ない。

## 手で直す：`data/course_manual.json`

Excel や PDF から分からないことと、Excel の誤りは、すべてここに書いてから作り直す。
`course.json` を直接直すと、次に作り直したときに消える。

| 項目 | 書くこと |
|---|---|
| `addCourses` | Excel に無い科目（学生便覧の自由科目）。`id` は保存済みの履修計画とつながるので変えない |
| `addLectures` | 時間割表 PDF から読み取れない講義。シラバスで講義コードを確かめて書く |
| `advancedOnly` | 先進コースだけの科目のうち、Excel から分からないものの ID |
| `judgments` | 進級・研究ゼミナール・卒業研究の条件（便覧の本文から） |
| `fixes` | Excel の誤りを科目 ID ごとに上書きする。`_理由` に便覧のどこで確かめたかを書く |

新しい年度の Excel が来たら、便覧の教育課程一覧表と見比べて、違いがあれば `fixes` に書く。
