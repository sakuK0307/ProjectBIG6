CSVをDBへ登録するには、このフォルダのCSVを使用します。

`templates/data/course.js`からCSVを生成する場合は、プロジェクトルートで次を実行してください。

```powershell
py back\csv_data\course_js_to_csv.py
py back\csv_data\register_db_from_csv.py
```

生成対象は`subjects.csv`、`credits.csv`、`lectures.csv`、`lecture_times.csv`です。
生成時に科目名が同じでコース区分が異なるデータは同一科目にまとめます。
既存DBに同名科目が1件だけある場合はそのIDを再利用し、複数ある場合は誤結合を避けるため登録を中止します。
講義コードは`lecture_id`に使います。通年講義の2件目には別IDを割り当てます。

`dept`は`CurriculumArea`へ、`group`は理工学基礎フラグへ変換しますが、元の区分名や
`hidden`・`major`・`dsai`・`termsByYear`などの属性はモデルに保存先がないため取り込みません。
course.js側の科目ID、講義名、教員、教室、備考等もDBに取り込みません。
講義枠のない科目は科目・単位情報だけを登録し、講義レコードは作りません。
通年講義は前期・後期の2件として登録し、「他学部」は`CurriculumArea.OTHER_FACULTY`として保存します。
隔週A/Bは`Parity.A`/`Parity.B`として保存します。既存SQLite DBのEnum制約は取込時に更新します。

このフォルダ内のcsvファイルはgitに含まれません。
講義情報が公開可能か判断するのが面倒だったのでとりあえずgithubから見られないように隠しておきます。

