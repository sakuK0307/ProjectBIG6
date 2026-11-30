# 履修リスト画面

科目ごとに履修する学期と点数を入れると、単位の合計と、進級・卒業などの判定をその場で表示する画面です。

## 開き方

`templates/list.html` をダブルクリックして開きます。サーバーはいりません。

- 科目データは `templates/src/course.js` から読みます。
- 履修計画はブラウザの中（`localStorage`）に保存します。同じパソコン・同じブラウザでだけ残ります。
- PDF読込は、初めて使うときに pdf.js をネットから読み込みます（ネット接続が必要）。

## ファイル

| ファイル | 役割 |
|---|---|
| `templates/list.html` | 画面の骨組み。JS は書いた順に読み込む |
| `templates/list.css` | 見た目 |
| `templates/src/course.js` | 科目データ（`window.COURSE_DATA`） |
| `templates/src/list-rules.js` | 判定の計算（`ListRules`。画面に触らない関数だけ） |
| `templates/src/list-api.js` | データの出入り（`ListApi`） |
| `templates/src/list.js` | 表示と操作 |
| `templates/src/pdf-import.js` | 成績通知書・履修登録の PDF の読み取り（`PdfImport`） |

## バックエンドに移るとき

`list-api.js` の 3 つを、下の API を呼ぶ形（`fetch`）に置き換えます。`list.js` は直しません。

| ListApi | API | 内容 |
|---|---|---|
| `getCourses()` | `GET /api/courses` | 科目データ `{ timetableYear, rules, courses }`（`course.js` の中身と同じ形） |
| `getPlan()` | `GET /api/plan` | 保存してある履修計画 `{ term, entrance, courseType, plan }`。なければ `plan` が空 |
| `savePlan(state)` | `PUT /api/plan` | 履修計画を丸ごと保存して、同じものを返す。形がおかしければ `400 { error, details }` |

値の範囲：`term` は `1前`〜`4後`、`entrance` は 2023〜2026、`courseType` は `advanced`（先進）か `general`（総合）、`score` は 0〜100 の整数か `null`（予定）。

`plan` は、科目 ID ごとの履修した回の一覧です。

```js
plan: {
  r6: { attempts: [{ term: "1前", score: 85 }] },
  r7: { attempts: [{ term: "1後", score: 45 }, { term: "2後", score: null }], code: "641201" },
}
```

## 判定の決まり

- 60 点以上で修得。再履修した科目は最高点で判定し、予定は 60 点として数える
- 必要単位数・進級などの条件・数えない科目は、科目データの `rules` から読む（JS には書かない）
- 計算は卒業判定 Excel と学生便覧に合わせている

## 直すとき

| やりたいこと | 直す場所 |
|---|---|
| 必要単位数・進級などの条件を変える | `course.js` の `rules` |
| 科目を足す・直す | `course.js` の `courses` |
| 判定の式を変える | `list-rules.js` |
| データの保存先を変える | `list-api.js` |
| 表示や操作を変える | `list.js`・`list.css` |
