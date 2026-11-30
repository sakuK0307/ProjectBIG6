# 履修リスト画面

科目ごとに履修する学期と点数を入れると、単位の合計と、進級・卒業などの判定をその場で表示する画面です。

## 開き方

```
python test/mock_api/list_mock.py
```

`http://localhost:5002/` を開きます。データは API から受け取るので、HTML を直接開いても動きません。

## ファイル

| ファイル | 役割 |
|---|---|
| `templates/list.html` | 画面の骨組み |
| `templates/list.css` | 見た目 |
| `templates/src/list.js` | 表示と操作（ES モジュール） |
| `templates/src/list-rules.js` | 判定の計算（画面に触らない関数だけ） |
| `templates/src/list-api.js` | サーバーとのやり取り（URL と fetch はここだけ） |
| `templates/src/pdf-import.js` | 成績通知書・履修登録の PDF の読み取り |
| `test/mock_api/list_mock.py` | モックのサーバー（画面の配信と API） |
| `test/mock_data/course.json` | 科目データ |

## API

| API | 内容 |
|---|---|
| `GET /api/courses` | 科目データ `{ timetableYear, rules, courses }`（`test/mock_data/course.json`） |
| `GET /api/plan` | 保存してある履修計画 `{ term, entrance, courseType, plan }` |
| `PUT /api/plan` | 履修計画を丸ごと保存して、同じものを返す。形がおかしければ `400 { error, details }` |

詳しい約束は `list_mock.py` の先頭にあります。本物のサーバーも同じ形で作れば、HTML・JS は変えずに使えます。

履修計画の `plan` は、科目 ID ごとの履修した回の一覧です。`score` が `null` の回は「予定」です。

```js
plan: {
  r6: { attempts: [{ term: "1前", score: 85 }] },
  r7: { attempts: [{ term: "1後", score: 45 }, { term: "2後", score: null }], code: "641201" },
}
```

## 判定の決まり

- 60 点以上で修得。再履修した科目は最高点で判定し、予定は 60 点として数える
- 必要単位数・進級などの条件・数えない科目は、`course.json` の `rules` から読む（JS には書かない）
- 計算は卒業判定 Excel と学生便覧に合わせている

## 直すとき

| やりたいこと | 直す場所 |
|---|---|
| 必要単位数・進級などの条件を変える | `test/mock_data/course.json` の `rules` |
| 科目を足す・直す | `test/mock_data/course.json` の `courses` |
| 判定の式を変える | `list-rules.js` |
| サーバーの URL や送り方を変える | `list-api.js` |
| 表示や操作を変える | `list.js`・`list.css` |
