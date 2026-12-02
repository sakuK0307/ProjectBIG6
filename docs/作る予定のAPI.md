# API一覧（実装状況）

以下はコード上で確認できた本体APIと、別プロセスで動く講義情報APIです。
本体APIのURLは Flask アプリ（`main.py`）を起動したホストを基準にします。
講義情報API（`back/get_lecture_information/app.py`）は独立したアプリで、本体には組み込まれていません。

## 時間割取得（実装済み・履修計画として）

- **URL:** `/api/plan`
- **メソッド:** `GET`
- **クエリ:** なし
- **レスポンス形式:** 保存済みの履修計画を表す JSON オブジェクト。例:
```json
{
  "term": "3前",
  "entrance": 2025,
  "courseType": "advanced",
  "plan": {
    "r6": {
      "attempts": [
        { "term": "1前", "score": 85 }
      ],
      "code": "641101"
    }
  }
}
```
保存データがない場合は `plan` が空のオブジェクトになります（例: `"plan": {}`）。`plan` の各キーは科目ID、値の `attempts` は履修記録の配列です。各記録の `score` は点数または `null`（履修予定）です。`code` は任意です。
- **補足:** 時間割の講義枠一覧ではなく、個人の履修計画を返します。時間割そのものを返す専用APIは未実装です。

## 個人データ取得（専用APIは未実装・履修計画に含まれる）

- **URL:** 専用URLなし（履修計画は `/api/plan`）
- **メソッド:** 専用メソッドなし（履修計画の取得は `GET`）
- **クエリ:** なし
- **レスポンス形式:** `/api/plan` と同じ JSON オブジェクトです。`term`、`entrance`、`courseType` と、科目IDをキーに `attempts`（`term`・`score`）および任意の `code` を持つ `plan` が含まれます。例:
```json
{
  "term": "3前",
  "entrance": 2025,
  "courseType": "advanced",
  "plan": {
    "r6": {
      "attempts": [
        { "term": "1前", "score": 85 }
      ],
      "code": "641101"
    }
  }
}
```
- **補足:** コース・入学年度・履修記録は履修計画のフィールドとして取得できます。独立した個人データAPIはありません。

## 講義一覧の取得（仮実装）

- **URL:** `/lectures`
- **メソッド:** `GET`
- **クエリ:** 全て必須
  - `grade`（学年・整数）
  - `class_group`（クラス区分）
  - `semester`（`前期` または `後期`）
  - `day`（曜日・月=1〜金=5）
  - `period`（時限・整数）
- **レスポンス形式:** 条件に一致した講義の JSON 配列。
```json
[
	{
		"id": number,
		"course_code": string,
		"name": string,
		"teacher": string|null,
		"room": string|null,
		"grade": number,
		"class_group": string,
		"semester": string,
		"day": number,
		"period": number,
		"description": string|null
	}
]
```
一致なしは空配列です。
- **エラー形式:** 必須クエリ不足・不正値の場合は HTTP `400` と `{"error": string}`。
- **補足:** キーワード検索ではなく、指定した時間割枠で絞り込むAPIです。別途 `GET /lectures/<lecture_id>` でID指定の1件取得もあり、レスポンスは上記配列の要素と同じ形の講義 JSON オブジェクトです。存在しない場合は HTTP `404` と `{"error":"Lecture not found"}`。独立アプリのため、本体と同時に使うには起動ポートの調整が必要です。

## 時間割保存（履修計画として実装済み）

- **URL:** `/api/plan`
- **メソッド:** `PUT`
- **クエリ:** なし
- **リクエスト形式:** 履修計画を表す JSON オブジェクト。例:
```json
{
  "term": "3前",
  "entrance": 2025,
  "courseType": "advanced",
  "plan": {
    "r6": {
      "attempts": [
        { "term": "1前", "score": 85 }
      ],
      "code": "641101"
    }
  }
}
```
- `term` は `1前`〜`4後`、`entrance` は `2023`〜`2026`、`courseType` は `advanced` または `general` を指定します。
- `plan` は科目IDをキーとするオブジェクトで、各科目に1件以上の `attempts` を指定します。各 `attempts` 要素は学期 `term` と点数 `score` を持ち、`score` は0〜100の整数または `null` です。`code` は任意です。
- **レスポンス形式:** 保存したリクエストと同じ JSON オブジェクト。
- **エラー形式:** 不正なJSONや値の場合は HTTP `400` と `{"error":"履修計画の形がおかしいので保存しませんでした","details":["エラー内容"]}`。
- **補足:** 個別の時間割保存APIではなく、履修計画を丸ごと保存します。

## 個人データ保存（専用APIは未実装・履修計画に含まれる）

- **URL:** 専用URLなし（履修計画は `/api/plan`）
- **メソッド:** 専用メソッドなし（履修計画の保存は `PUT`）
- **クエリ:** なし
- **リクエスト形式:** 専用APIはありません。個人データに相当する `entrance`・`courseType` は、`PUT /api/plan` のリクエストに含めて送信します。履修計画も含めたリクエスト例:
```json
{
  "term": "3前",
  "entrance": 2025,
  "courseType": "advanced",
  "plan": {
    "r6": {
      "attempts": [
        { "term": "1前", "score": 85 }
      ],
      "code": "641101"
    }
  }
}
```
- **レスポンス形式:** `PUT /api/plan` と同じ履修計画の JSON オブジェクトです。`term`、`entrance`、`courseType`、科目IDをキーとする `plan`（`attempts` 配列と任意の `code`）を含みます。
- **補足:** 個人データだけを保存するAPIはありません。

## コース一覧取得（実装済み）

- **URL:** `/api/courses`
- **メソッド:** `GET`
- **クエリ:** なし
- **レスポンス形式:** 時間割年度、判定ルール、科目一覧を含む JSON オブジェクト。レスポンス例:
```json
{
  "timetableYear": 2026,
  "rules": {
    "requirements": {
      "advanced": { "PC": [10, 20, 8, 12, 21, 14, 9, 15, 104], "DE": [10, 20, 8, 12, 21, 14, 9, 15, 104], "HM": [10, 20, 8, 12, 21, 14, 9, 15, 104], "NS": [10, 20, 8, 12, 21, 14, 9, 15, 104] },
      "general": { "PC": [10, 20, 8, 12, 10, 16, 9, 20, 104], "DE": [10, 20, 8, 12, 10, 16, 9, 20, 104], "HM": [10, 20, 8, 12, 10, 16, 9, 20, 104], "NS": [10, 20, 8, 12, 10, 16, 9, 20, 104] }
    },
    "notCounted": [
      { "entrance": [2023], "courseType": "advanced", "name": "情報技術の応用と職業" }
    ],
    "judgments": {
      "advance": { "upto": "2後", "infoBasic": 3, "units": 62 },
      "seminar": { "upto": "3前", "units": 85, "thesisBlockedFrom": 2024 },
      "thesis": { "upto": "3後", "maxRemaining": 10 },
      "dsai": { "courses": 7 }
    }
  },
  "courses": [
    {
      "id": "r6",
      "dept": "総合基礎部門",
      "group": "",
      "name": "英語コミュニケーションⅠ",
      "kind": "選必",
      "credits": 1,
      "terms": ["1前"],
      "prog": { "PC": "", "DE": "", "HM": "", "NS": "" },
      "req": ["総選", "総計"],
      "hidden": false,
      "dsai": false,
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
      ],
      "courseType": "both"
    }
  ]
}
```
`rules.requirements` はコース別・プログラム別の必要単位数、`notCounted` は条件により集計しない科目、`judgments` は進級等の判定条件です。`courses` は科目オブジェクトの配列で、各科目は開講枠 `offers` と時間枠 `slots` を含みます。レスポンスには元ファイルの `meta` は含まれません。データ元は `scripts/data/course.json` です。
