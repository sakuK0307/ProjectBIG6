# API一覧と実装予定

本体APIのURLは、`main.py` で起動したFlaskアプリを基準にします。`/api/profile`、`/api/enrollments`、`GET /api/subjects`、`GET /api/lectures` は新DBを使います。初回は `python -m flask --app main init-db` で科目・講義を登録できます。[本体API](../main.py)・[新DBのモデル](../back/models/catalog.py)

## 実装済みの本体API

| メソッド | パス | 用途とデータの取得元 |
| --- | --- | --- |
| `GET` | `/api/courses` | `scripts/data/course.json` から時間割年度、判定ルール、科目一覧を取得する。 |
| `GET` | `/api/plan` | `local_plan` から1人分の設定と履修計画を取得する。 |
| `PUT` | `/api/plan` | 1人分の設定と履修計画を `local_plan` に保存する。 |

### `GET /api/courses`

クエリ指定はありません。次の3項目を持つJSONオブジェクトを返します。[元データ](../scripts/data/course.json)

| フィールド | 内容 |
| --- | --- |
| `timetableYear` | 時間割の年度。例は `2026`。 |
| `rules` | コース・プログラム別の必要単位数 `requirements`、集計除外条件 `notCounted`、進級等の判定条件 `judgments`、GP換算 `gp`、成績概況 `status`。 |
| `courses` | 科目の配列。科目IDは `r6` のような文字列で、開講情報は `offers`、各講義の時間枠は `slots` に入ります。 |

`courses` の1件を抜粋した例です。

```json
{
  "id": "r6",
  "name": "英語コミュニケーションⅠ",
  "dept": "総合基礎部門",
  "group": "",
  "kind": "選必",
  "credits": 1,
  "terms": ["1前"],
  "prog": { "PC": "", "DE": "", "HM": "", "NS": "" },
  "req": ["総選", "総計"],
  "hidden": false,
  "dsai": false,
  "major": false,
  "courseType": "both",
  "offers": [
    {
      "code": "641101",
      "label": "A：英語コミュニケーションⅠ①",
      "sem": "前期",
      "day": "水",
      "period": 3,
      "slots": [{ "day": "水", "period": 3 }],
      "cls": "A",
      "retake": false,
      "biweekly": null,
      "room": "S-413",
      "teacher": "松本(望)",
      "note": null
    }
  ]
}
```

### `GET /api/plan`・`PUT /api/plan`

設定と全学期の履修計画を1つのJSONオブジェクトで扱います。`GET` は保存済みの内容を返します。保存前の既定値は `term: "3前"`、`entrance: 2025`、`courseType: "advanced"`、`plan: {}` です。`PUT` は計画全体を置き換え、保存した内容を返します。

```json
{
  "term": "3前",
  "entrance": 2025,
  "courseType": "advanced",
  "plan": {
    "r6": {
      "attempts": [{ "term": "1前", "score": 85 }],
      "code": "641101"
    }
  }
}
```

- 最上位の `term` は履修予定を集計する最終学期です。各 `attempts` の `term` は履修した学期です。どちらも `1前`〜`4後` を使います。
- `entrance` は2023〜2026の整数、`courseType` は `advanced` または `general` です。
- `plan` は科目IDがキーです。科目ごとに1件以上の `attempts` を指定し、点数は0〜100の整数または `null`（予定）にします。科目ごとの `code` は任意の文字列です。
- `PUT` の本文が不正な場合は HTTP `400` を返します。JSONには `error` と、個別の理由を並べた `details` が入ります。[保存処理](../main.py)

## 新DBを使うAPI

履修リストと時間割は、`enrollments` の同じ履修レコードを共有します。1行は「1科目を1学期に履修する記録」です。先進と総合で共通の科目IDを使い、必修・選択や卒業要件の集計枠は、`profile` で選ばれたコースに応じて取得します。卒業判定と成績推移はサーバーで計算する案です。

| メソッド | パス | 用途 | 状態 |
| --- | --- | --- | --- |
| `GET` | `/api/subjects` | 選択中のコースの科目一覧を取得する。 | 実装済み |
| `GET` | `/api/lectures` | 講義一覧を取得する。`year`・`term`・`subject` は任意。 | 実装済み |
| `GET`・`PUT` | `/api/profile` | 入学年度、コース、クラス、予定の集計終了学期を取得・保存する。 | 実装済み |
| `GET` | `/api/enrollments` | 選択中のコースの履修記録を取得する。`term` は任意。 | 実装済み |
| `PUT` | `/api/enrollments/{subjectId}/{term}` | 履修1回分を作成・置き換えする。 | 実装済み |
| `POST` | `/api/enrollments/{subjectId}/{term}/move` | 履修1回分を別の学期へ移す。 | 実装済み |
| `PATCH` | `/api/enrollments/draft/{term}` | 時間割の履修予定をまとめて変更する。 | 実装済み |
| `DELETE` | `/api/enrollments/{subjectId}/{term}` | 履修1回分を取り消す。 | 実装済み |
| `GET` | `/api/judgment` | 進級・卒業・プログラム修了の判定を取得する。`upto` は任意。 | 予定 |
| `GET` | `/api/grades` | 8学期分の成績推移を取得する。 | 予定 |

APIの `id`、`subjectId`、パスの `{subjectId}` には `subjects.id` の整数を使います。講義コード `code` と `lectureCode` は文字列です。保存時に、対象の時間割年度（`lectureYear`）と講義コードから `lectures.id` を引き、`enrollments.lecture_id` に保存します。以下の科目IDは説明用です。

### `GET /api/subjects`

選択中のコースで履修できる科目を1科目1件で返します。`kind`、`credits`、`dept`、`marks` は `credits` から、`categories` は `subject_categories` から取得します。選択中のコースと入学年度は `profile` から取得し、未登録の場合は先進コース・2025年度入学として扱います。入学年度による標準学期の例外がある場合は、その値を `stdTerm` に使います。

`group` は履修リストの見出しに使う科目のグループ名です。`subjects.group_name` から取得します。たとえば、研究開発リテラシーの `group` は `"情報工学専門科目"` です。

```json
[
  {
    "id": 1,
    "name": "英語コミュニケーションⅠ",
    "credits": 1,
    "kind": "選必",
    "dept": "総合基礎部門",
    "group": "",
    "stdTerm": "1前",
    "categories": ["総計", "総選"],
    "marks": { "PC": "", "DE": "", "HM": "", "NS": "" },
    "isMajor": false,
    "isDsai": false
  }
]
```

### `GET /api/lectures?term=1前&subject=1`

英語コミュニケーションの講義は `englishGroup`（1〜4、対象外や不明なら `null`）を含みます。`GET /api/profile`・`PUT /api/profile` でも `englishGroup` を取得・設定できます。設定値は `className` と合わせて履修予定の候補を絞り込むために使います。

選択中のコースの科目に紐づく講義を返します。`year=2024` のように年度を指定でき、`year=all` なら全年度を取得できます。省略時は最新年度です。各講義は `year` を含みます。`term=1前` は対象学年が1年で、開講期が前期または通年の講義を指定します。`subject=1` は科目ID `1` に絞ります。`term` と `subject` は省略できます。不正な学期や科目IDの形式を指定すると `400` を返します。たとえば科目が分かっている再履修の候補を学年を問わず探す場合、`subject` だけを指定し、画面で開講期を絞れます。

`terms` は、その講義が対象とする学期の配列です。講義 `641101` は `["1前"]`、通年の卒業研究 `644801` は `["4前", "4後"]` を返します。クエリの `term` は取得時の絞り込み条件で、応答の `terms` は講義ごとの対象学期です。たとえば通年講義を `?term=4前` で取得した場合も、`terms` には `["4前", "4後"]` が入ります。

```json
[
  {
    "code": "641101",
    "subjectId": 1,
    "subjectName": "英語コミュニケーションⅠ",
    "credits": 1,
    "semester": "前期",
    "terms": ["1前"],
    "weekday": "水",
    "periods": [3],
    "className": "A",
    "room": "S-413",
    "teacher": "松本(望)",
    "biweekly": null,
    "isRetake": false
  }
]
```

月曜3・4限なら、`lecture_times` の開始 `3` と終了 `4` から `weekday: "月"`、`periods: [3, 4]` を返します。日時未定なら `weekday: null`、`periods: []` です。隔週講義は `biweekly` が `"A"` または `"B"`、毎週の講義は `null` になります。該当する講義がなければ空配列を返します。

複数の曜日に時間枠がある講義は `weekday: null`、`periods: []` とし、曜日別の時間枠を `slots` に返します。たとえば月曜3・4限と木曜2限なら、`slots` は `[{"weekday":"月","periods":[3,4]},{"weekday":"木","periods":[2]}]` です。

### `GET /api/profile`・`PUT /api/profile`

1人分の設定を、`profile` テーブルの `id = 1` に保存します。 [実装](../back/api/profile_api.py)・[テーブル定義](../back/models/catalog.py#L89)

#### `GET /api/profile`

保存済みの設定を `200 OK` とJSONで返します。保存前に取得したときは、次の初期値を返します。DBへの保存は `PUT` で行います。

```json
{
  "entrance": 2025,
  "courseType": "advanced",
  "className": null,
  "planUntil": "3前"
}
```

#### `PUT /api/profile`

4項目すべてをJSONで送ります。初回は行を作成し、以降は同じ行の設定全体を更新します。成功すると `200 OK` と保存した設定を返します。

| フィールド | 指定できる値 | 意味 |
| --- | --- | --- |
| `entrance` | 2023〜2026の整数 | 入学年度 |
| `courseType` | `"advanced"` または `"general"` | 先進プロジェクトコースまたは総合コース |
| `className` | `"A"`、`"B"`、`null` | クラス。未定なら `null` を送る。 |
| `planUntil` | `"1前"`〜`"4後"` | 履修予定を何学期まで集計するか。 |

次の例では、2026年度入学・総合コース・Bクラス・4年後期までの設定を保存します。リクエストと成功時の応答は同じ形です。

```json
{
  "entrance": 2026,
  "courseType": "general",
  "className": "B",
  "planUntil": "4後"
}
```

必須項目の不足や入力値の誤りがあれば `400 Bad Request` を返し、前回の設定が残ります。次は `entrance` に `2027` を送った場合の応答です。

```json
{ "error": "entrance は 2023〜2026 の入学年度を指定してください" }
```

`GET /api/subjects` は保存したコースで科目を絞り込み、入学年度に応じて標準の学期を決めます。`GET /api/lectures` は保存したコースで講義を絞り込みます。

履修下書きの学期プルダウンは、時間割で見る学期を切り替え、選択値をブラウザに保存します。表示学期の保存がなければ1年前期を開きます。卒業判定で履修予定を何学期まで数えるかは、ヘッダーの設定画面にある「予定を含める範囲」で `planUntil` として設定します。

履修下書きでクラスを変更すると、最新の設定を取得し、`className` を書き換えて `PUT /api/profile` に4項目を送ります。取得した `planUntil` はそのまま送ります。クラスで「未定」を選ぶと `className: null` を保存し、全クラスの講義を候補にします。保存に失敗した場合は直前のクラスに戻し、理由を画面に表示します。 [時間割の設定](../static/src/main.js)

### `GET /api/enrollments`・`PUT /api/enrollments/{subjectId}/{term}`

`GET` は選択中のコースの履修記録を `200 OK` と配列で返します。`?term=1前` を指定すると1年前期の記録に絞ります。該当なしは空配列です。コースを変えて一覧から外れた記録は保持され、元のコースに戻すと再び取得できます。 [実装](../back/api/enrollment_api.py)

`PUT` は指定した科目・学期の履修を作成するか、既存の1回分を置き換えます。科目IDは `GET /api/subjects`、講義コードは `GET /api/lectures` で取得できます。たとえば `PUT /api/enrollments/1/1前` に次のJSONを送ります。

```json
{ "score": 85, "lectureCode": "641105" }
```

成功時は `200 OK` と保存した1回分を返します。`GET` でも配列の各要素は同じ形式です。

```json
{ "subjectId": 1, "term": "1前", "score": 85, "lectureCode": "641105", "status": "passed" }
```

- `score` と `lectureCode` は両方を送ります。未入力の点数や未選択の講義は `null` で保存します。
- `score` は0〜100の整数、または `null` です。`status` は `null` なら `planned`、60点以上なら `passed`、60点未満なら `failed` です。
- 講義を指定するときは、科目IDと開講期が履修記録と合うものを選び、`lectureCode` と `lectureYear` を送ります。年度を省略した場合は従来どおり最新年度を使用しますが、保存済みと同じ講義コードで点数を訂正する場合は元の年度を維持します。通年講義は前期・後期のどちらにも紐づけられます。開講未定の場合は両方を `null` にします。取得結果には `lectureYear` が含まれます。
- 時間割で講義だけを変える場合も現在の `score` を送り、履修リストで点数だけを変える場合も現在の `lectureCode` を送ります。

履修下書きで講義を選ぶと、対象の科目・学期に対して `PUT` で保存します。リストで講義未選択のまま登録した科目も、時間割の候補から講義を選べます。選択済みの講義をもう一度押して外すときは、点数が未入力なら `DELETE` で履修記録を取り消します。点数が入力済みなら、`PUT` で現在の点数と `lectureCode: null` を保存します。

「元に戻す」で講義をマスから外すときは、点数が未入力の履修記録を `DELETE` で取り消します。リストで先に登録した履修予定も対象です。0点を含め、点数が入力済みの場合は、`PUT` で `lectureCode: null` と現在の点数を保存します。講義を復元するときは、履修記録と講義を `PUT` で保存します。

「この学期の下書きをクリア」では、対象の下書きのうち点数が未入力の履修予定を `DELETE` で取り消します。点数がある科目は、講義の紐づけだけを解除します。「元に戻す」でクリアした予定と講義を復元でき、「やり直す」で再度クリアできます。複数科目の操作で途中の保存に失敗した場合は、成功した分を表示し、エラーを知らせます。

時間割を開くと、保存済みの講義コードから曜日・時限を復元します。以前ブラウザだけに保存した下書きは、そのブラウザで引き続き表示し、講義を選ぶ操作からDBに反映します。 [時間割の保存処理](../static/src/main.js)

### `POST /api/enrollments/{subjectId}/{term}/move`

点数を保ったまま別の学期へ移します。たとえば、科目ID `1` の1年前期の履修を後期に移すには `POST /api/enrollments/1/1前/move` に次のJSONを送ります。`to` と `lectureCode` はどちらも必須です。画面で移動先の講義を選び、未選択の場合は `null` を送ります。

```json
{ "to": "1後", "lectureCode": null }
```

サーバーは記録の学期と講義を1回の更新で変更し、`200 OK` と移動後の履修レコードを返します。移動先に同じ科目の履修があれば `409 Conflict` を返し、両方の履修記録がそのまま残ります。移動元と移動先が同じ学期なら `400 Bad Request` を返します。

履修登録確認通知書に記載された講義がカタログと一致しない場合は、`lectureCode` と `lectureYear` を `null` にして、`noticeSchedule` に実際の講義番号・年度・曜日時限を保存できます。例：`{"code":"641101","year":2024,"slots":[{"day":"水","period":3}]}`。開講時間がない科目は `slots` が空配列です。通知書情報は履修記録に紐づき、一般の講義一覧には追加されません。点数訂正時は保持し、履修リストから学期を移す場合は解除します。

### `PATCH /api/enrollments/draft/{term}`

時間割の登録・変更・削除・Undo・Redoで使用します。変更する科目ごとに、変更前と変更後の履修記録を送ります。`null` は履修記録なし、`{"score": null, "lectureCode": null, "lectureYear": null}` は開講未定の履修予定を表します。開講確定済みの記録は `lectureYear` を含めて変更前後を照合します。

```json
{
  "changes": [
    {"subjectId": 1, "before": {"score": null, "lectureCode": "641101", "lectureYear": 2026}, "after": null},
    {"subjectId": 2, "before": null, "after": {"score": null, "lectureCode": "641208", "lectureYear": 2026}}
  ]
}
```

全件を1回のトランザクションで保存し、成功時は変更後の履修記録の配列を `200 OK` で返します（削除した記録は配列に含みません）。変更前の記録がDBと一致しない場合は `409 Conflict`、点数の変更や不正な講義コードなどは `400 Bad Request` を返し、全件の変更を取り消します。

講義の新規登録・変更・学期移動では、DB上の曜日・時限を確認します。同じ学期で時間が重なる場合は `409 Conflict` を返します。連続コマの一部が重なる場合も対象です。隔週のAとBは別の週として扱い、毎週の講義は両方の週と重複します。開講未定の科目は時間割の重複判定から外れます。現在の開講情報を維持した点数訂正は、既存の時間割に重複があっても行えます。一括変更は全件反映後の状態で判定します。

履修記録の書き込みが集中し、DBのロック待ちがタイムアウトした場合は `503 Service Unavailable` を返します。時間を置いて再度操作できます。

### `DELETE /api/enrollments/{subjectId}/{term}`

選択中のコースの履修1回分を取り消し、`204 No Content` を返します。対象の記録がすでに消えている場合や、そのコースの一覧に表示されない場合も `204` です。講義との紐づけだけを外す場合は、現在の点数と `lectureCode: null` を `PUT` で送ります。

点数未入力の履修予定だけを取り消す場合は、たとえば `DELETE /api/enrollments/1/1前?draftLectureCode=641101` を送ります。`draftLectureCode` を指定すると、点数が未入力で、保存済みの講義コードがその値と一致する場合にだけ取り消します。講義が未選択の場合は `draftLectureCode=` を指定します。条件に合う履修予定がなければ `409 Conflict` と `{"error":"理由"}` を返します。現在の履修下書き画面は、まとめて変更する `PATCH /api/enrollments/draft/{term}` を使用します。

### `GET /api/judgment?upto=2後`

選択中のコースの卒業要件と履修記録を使って判定します。`upto` を指定するとその学期まで、指定を省くと全学期が対象です。

| フィールド | 内容 |
| --- | --- |
| `summary` | 修得単位、予定単位、卒業までの最少残り科目数。 |
| `judgments` | 進級 `advance`、研究ゼミ `seminar`、卒業研究 `thesis`、卒業 `graduation`、DS・AI `dsai` の判定。 |
| `programs` | PC・DE・HM・NSそれぞれの修了判定と9項目の卒業要件。 |

1つの判定と1つのプログラムを抜粋した例です。

```json
{
  "summary": { "earnedUnits": 1, "plannedUnits": 0, "minRemaining": 66 },
  "judgments": [
    {
      "id": "advance",
      "title": "3年次への進級",
      "ok": false,
      "note": "2年後期までの分で判定",
      "metrics": [{ "label": "単位数", "got": 1, "need": 62, "unit": "単位" }]
    }
  ],
  "programs": [
    {
      "id": "PC",
      "name": "フィジカルコンピューティング",
      "done": false,
      "remainingCourses": 66,
      "items": [{ "label": "総合基礎 選択必修", "got": 1, "need": 10, "remainingCourses": 9 }]
    }
  ]
}
```

### `GET /api/grades`

`1前`〜`4後` の8学期分を順に返します。点数がある学期は登録科目数、登録・修得単位、平均点、GPA、合格率、累積状況を返します。点数がない学期は `term` だけを返します。次の例は最初の2学期を抜粋したものです。

```json
[
  { "term": "1前" },
  {
    "term": "1後",
    "grade": 1,
    "registeredCourses": 1,
    "registeredUnits": 1,
    "earnedUnits": 1,
    "average": 85.0,
    "gpa": 3.3,
    "passRate": 100.0,
    "cumulative": { "earnedUnits": 1, "average": 85.0, "gpa": 3.3, "passRate": 100.0, "status": "D" }
  }
]
```

### エラーと画面での扱い

| HTTP | 条件 | 応答 |
| --- | --- | --- |
| `400` | 科目ID・学期・点数・設定の値が不正、必須フィールドの不足、指定した講義コードが最新年度にない、講義の科目や開講期が合わない。 | `{"error":"理由"}` |
| `404` | 登録先の科目が選択中のコースにない、または学期を移す元の履修がない。 | `{"error":"理由"}` |
| `409` | 学期を移す先に同じ科目の履修がある。または、下書きの取り消し条件と現在の記録が一致しない。 | `{"error":"理由"}` |

入力や移動の検証が失敗した場合は、保存処理を取り消します。初期表示で講義を選ぶ場合は、画面で通常講義の候補を絞り、1件だけならそれを使います。複数候補から選ぶ場合は、本人のクラスと一致する講義が1件ならそれを使い、決まらなければ未選択とします。過去の講義選択はクラスの設定変更後も保持します。

時間割の重複は画面で知らせ、履修記録は保存できます。講義を選択済みで点数が未入力の履修を対象に、同じ学期・曜日で時限が重なるか調べます。通年は同じ学年の前期・後期に分けて判定し、隔週AとBは別の週として扱います。[フロントエンドのデータ要求](FrontendDataRequirements.md)

### 実装時に詰める点

- 複数年度の時間割を扱う場合の年度の指定方法と、過年度に履修した講義の参照方法。
- 既存画面を切り替えるときの `/api/plan` の扱いと、保存済みの履修計画を引き継ぐかどうか。引き継ぐ場合は、文字列の旧科目IDと新しい整数IDを対応づけます。
- 卒業判定に必要な `rules` を新しい画面へ渡す方法。

## 独立した講義情報API（仮実装）

`back/get_lecture_information/app.py` が専用SQLiteを使って提供するAPIです。本体と別のアプリとして起動します。同時に使う場合はポートを分けます。[独立アプリの実装](../back/get_lecture_information/app.py)

- `GET /lectures` は `grade`（学年）、`class_group`（クラス）、`semester`（前期または後期）、`day`（月曜 `1`〜金曜 `5`）、`period`（時限）の5条件が必須です。条件に一致する講義の配列を返し、一致なしは空配列です。必須条件不足や不正値の場合は `400` と `{"error":"理由"}` を返します。
- `GET /lectures/{lecture_id}` は整数IDで講義1件を返します。見つからない場合は `404` と `{"error":"Lecture not found"}` を返します。
- 講義データの項目は `id`、`course_code`、`name`、`teacher`、`room`、`grade`、`class_group`、`semester`、`day`、`period`、`description` です。
