# 共通部分の説明

どのページ（履修リスト・これから作るページ）でも使う、上部バー・卒業判定サイドバー・PDF読込・保存のしくみの説明です。
新しいページを作る人は、まず「1. 新しいページの作り方」と「4. 守ってほしい決まり」を読んでください。

---

## 1. 新しいページの作り方

1. `templates/common.html` をコピーして `templates/ページ名.html` にする
2. `templates/js/common.js` をコピーして `templates/js/ページ名.js` にする
3. `ページ名.html` で、
   - `<script src="js/ページ名.js" defer></script>` を足す（ほかの `<script>` より後ろ）
   - `<main>` の中に、ページの中身の要素（例：`<div id="page"></div>`）を置く
   - ページだけの見た目があれば `css/ページ名.css` を作り、`<link rel="stylesheet" href="css/ページ名.css">` を足す
4. `js/ページ名.js` の `render()` に、ページの描き方を書く
5. ほかのページから移れるようにするなら、全ページの上部バー（`<nav class="page-nav">`）に `<a class="page-link" href="ページ名.html">名前</a>` を足す

`ページ名.html` をダブルクリックすれば、サーバーなしで動作を確かめられます。
見本：**`sample.html`（上部バーの「サンプル」）を開くと、`Store`・`Utils` の使い方を、コードとその場で動かした結果で見られます**（中身は `js/sample.js`）。本物のページの見本は `list.html`・`js/list.js`。

### ページの JS の基本の形（`js/common.js` の中身）

```js
(async () => {
  const { $, esc, TERM_LABEL, showToast } = Utils;   // 使う道具だけ取り出す

  await Store.init(render);   // 保存した計画を読み込む。入学年度・コース・範囲が変わると render() が呼ばれる
  Header.init();              // 上部バー（ページ移動・PDF読込・入学年度・コース・サイドバーのボタン）
  Sidebar.init();             // 卒業判定サイドバー
  const state = Store.state;  // 入学年度・コース・予定を含める範囲・履修計画

  function render() {
    $("page").innerHTML = …;  // state を見てページを描く
    Sidebar.refresh();        // 最後に呼ぶ（サイドバーが開いていれば描き直す）
  }

  render();
})();
```

`render()` が呼ばれるのは、ページを開いたとき、上部バーで入学年度・コースを変えたとき、サイドバーで範囲を変えたとき、PDF を取り込んだとき、ほかのタブで計画が保存されたとき、自分で計画を変えたあと（自分で呼ぶ）です。

### 計画を変えるとき

```js
state.plan["r6"] = { attempts: [{ term: "1前", score: null }] };   // ① state を変える
Store.save();                                                      // ② 保存する
render();                                                          // ③ 描き直す
```

入学年度・コース・範囲を変えるときは `Store.change({ courseType: "general" })` を使います（保存・上部バーの選択欄・描き直しまで自動）。
計画を変えたあと、上部バー・サイドバー・ページを全部描き直したいときは `Store.change({})` でもかまいません（サイドバーの「＋予定」と PDF の取り込みはこれを使っています）。

---

## 2. ファイル

| ファイル | 中の名前 | 役割 |
|---|---|---|
| `templates/common.html` | — | **ひな形（コピー用）**。共通の HTML（上部バー・サイドバー・知らせ・PDF の取り込みの窓）と、読み込む JS・CSS。どのページからも使わない |
| `templates/js/common.js` | — | **ひな形（コピー用）**。ページの JS の書き始め。どのページからも使わない |
| `templates/css/common.css` | — | どのページでも使う見た目（色の変数・上部バー・サイドバー・知らせ・PDF の取り込みの窓） |
| Material Symbols（Google Fonts） | — | アイコン。各ページの `<head>` で読み込む（今はサイドバーのボタンの `right_panel_open` だけ）。Apache License 2.0。ネットにつながっていないと、アイコンの代わりに名前の文字が出る |
| `templates/data/course.js` | `window.COURSE_DATA` | 科目データ（1 科目 1 行）。形は「5. データの形」 |
| `templates/js/api.js` | `Api` | データの出入り。今は科目データを `course.js` から、計画をブラウザの `localStorage` から読み書きする |
| `templates/js/utils.js` | `Utils` | 小さな道具と履修の決まり（学期・合格点・標準の学期・科目ごとのまとめ・知らせ） |
| `templates/js/store.js` | `Store` | ページの間で共有する状態（入学年度・コース・予定を含める範囲・計画）と、読み込み（保存データの確かめ）・保存・変わったときの知らせ・判定の材料 |
| `templates/js/header.js` | `Header` | 上部バーの動き（今のページのリンクを青くする・入学年度・コース・サイドバーのボタン・PDF読込の準備） |
| `templates/js/sidebar.js` | `Sidebar` | 卒業判定サイドバーと、判定の計算（進級・研究ゼミ・卒研着手・卒業・DS・AI、プログラムごとの 9 項目と修得が必要な科目、GPA・成績概況） |
| `templates/js/pdf-import.js` | `PdfImport` | 成績通知書・履修登録科目確認通知書の PDF の読み取りと、確かめてから取り込む画面 |

### 読み込む順番

上のファイルを先に作ったものを使うので、HTML ではこの順番に書きます（`common.html` に書いてある通り）。

```html
<script src="data/course.js" defer></script>     <!-- 科目データ -->
<script src="js/api.js" defer></script>          <!-- Api -->
<script src="js/utils.js" defer></script>        <!-- Utils -->
<script src="js/store.js" defer></script>        <!-- Store（Api・Utils を使う） -->
<script src="js/header.js" defer></script>       <!-- Header（Store・Utils を使う） -->
<script src="js/sidebar.js" defer></script>      <!-- Sidebar（Store・Utils を使う） -->
<script src="js/pdf-import.js" defer></script>   <!-- PdfImport（Store・Utils を使う） -->
<script src="js/ページ名.js" defer></script>      <!-- ページの JS（最後） -->
```

---

## 3. それぞれの使い方

### Store（`js/store.js`）

| 書き方 | 中身 |
|---|---|
| `await Store.init(render)` | 科目データと保存した計画を読み込む。`render` を「変わったときに呼ぶ関数」として登録する。最初に 1 回 |
| `Store.state` | 今の状態 `{ planUntil, entrance, courseType, plan }`（形は「5. データの形」の履修計画と同じ） |
| `Store.save()` | 計画を丸ごと保存する |
| `Store.change({ … })` | 入学年度・コース・範囲などを変えて保存し、登録された関数を全部呼ぶ |
| `Store.onChange(f)` | 変わったときに呼ぶ関数を足す（`Header` などが使う） |
| `Store.context()` | 今のコース・入学年度で判定するための材料。`.courses` が今のコースの科目の一覧（形は「5. データの形」）。`Store.context(計画)` と渡すと、その計画で作る |
| `Store.data` | 科目データ全体 `{ timetableYear, rules, courses }` |
| `Store.byId.get("r6")` | 科目 ID から科目データを取り出す |
| `Store.inCourseType(科目, コース)` | そのコースで使う科目か |
| `Store.notCounted(科目)` | 今の入学年度・コースの決まりで卒業要件に数えない科目か |

### Header（`js/header.js`）

| 書き方 | 中身 |
|---|---|
| `Header.init()` | 上部バーを動かす。`Store.init()` のあとに 1 回。PDF読込（`pdf-import.js` を読み込んでいれば）の準備もここで行う |
| `Header.sync()` | 入学年度・コースの選択欄を今の値に合わせる（ふつうは自動なので呼ばなくてよい） |

### Sidebar（`js/sidebar.js`）

| 書き方 | 中身 |
|---|---|
| `Sidebar.init()` | サイドバーを動かす。`Store.init()` のあとに 1 回 |
| `Sidebar.refresh()` | サイドバーが開いていれば描き直す。ページの `render()` の最後に呼ぶ |
| `Sidebar.toggle()` | 開け閉め（上部バーのボタンが呼ぶ） |

サイドバーに出るもの（上から）：

- 履修予定を含める範囲（全ページ共通）。点数のある回はいつも数え、予定（点数なし）の回は選んだ学期までだけ数える
- 修得＋予定の単位、学期ごとの GPA・通算 GPA・成績概況の表（点数のある学期だけ）、学年ごとの単位
- 判定（3 年次への進級・研究ゼミナール・卒業研究の着手・卒業・DS・AI）
- プログラムごとの 9 項目。行を押すと、まだ取っていない科目が出る。「＋予定」で予定に入れられる（標準の学期。不可だった回があれば、その次の学期）

開いている行・プログラムは、描き直しても開いたままです。

### PdfImport（`js/pdf-import.js`）

| 書き方 | 中身 |
|---|---|
| `PdfImport.init()` | 上部バーの「PDF読込」を動かす（`Header.init()` が呼ぶので、ページで呼ばなくてよい） |
| `PdfImport.read(file, { courses, inCourseType: Store.inCourseType, fallbackType })` | PDF を読み取って結果を返す（形は「5. データの形」の PDF の読み取り結果） |

PDF はブラウザの中だけで読み、どこにも送りません。読み取りに使う pdf.js は、初めて使うときにネットから読み込みます。

### Utils（`js/utils.js`）

ページの JS の最初で `const { … } = Utils;` として、使うものだけ取り出します。

| 名前 | 中身 |
|---|---|
| `$("id")` | `document.getElementById("id")` の短縮 |
| `esc(文字)` | HTML に入れる文字を安全にする。**データの文字（科目名など）を `innerHTML` に入れるときは必ず使う** |
| `TERMS` | `["1前", "1後", …, "4後"]` |
| `PASS` | 合格点（60） |
| `COURSE_TYPES` | `{ advanced: "先進プロジェクトコース", general: "総合コース" }` |
| `ENTRANCE_YEARS` | 選べる入学年度 `[2023, 2024, 2025, 2026]` |
| `TERM_LABEL("1前")` | `"1年前期"` |
| `termIndex("1前")` | 学期の並び順（`"1前"` = 0 … `"4後"` = 7） |
| `termsOf(科目, 入学年度)` | 科目の標準の学期（入学年度で違う科目は `termsByYear` を使う） |
| `sortAttempts(回の一覧)` | 回を学期の早い順に並べる |
| `summaryOf(計画1件)` | 科目ごとのまとめ：修得・不可・予定（`status`）、最高点、数える学期、再履修できるか（形は「5. データの形」） |
| `showToast("文")` | 画面の下に短い知らせを出す |

保存データの読み込み・確かめと、判定の材料づくりは `store.js` の中にあります（ページからは `Store.context()` などを使う）。

---

## 4. 守ってほしい決まり

- **「共通ここから〜ここまで」の HTML は変えない**。全ページで同じにしています。直すときはチームに伝えて、`common.html` と全ページを同じように直す
- **ページだけのボタンや選択欄は `<main>` の中に置く**。上部バーには入れない（例：ページだけの学期の選択）
- **次の `id` は共通部分で使っているので、ページでは使わない**：`app`・`sidebar`・`sidebarToggle`・`sidebarClose`・`sidebarCourse`・`sidebarTerm`・`sidebarTotal`・`gpaBox`・`yearTable`・`progList`・`judgeList`・`entranceYear`・`courseType`・`pdfImportBtn`・`pdfInput`・`toast`・`importDialog`・`importBody`・`importTitle`・`importMeta`・`importApply`
- **保存は `Store.save()`（または `Store.change()`）を通す**。`localStorage` に直接書かない（バックエンドに移ったとき、`api.js` だけ直せばよいように）
- **データの文字を `innerHTML` に入れるときは `esc()` を使う**
- **アイコンは Material Symbols を使う**。使うアイコンの名前を `<head>` の URL の `icon_names=` に足す（アルファベット順・カンマ区切り。全ページ同じに）
- **CSS はページごとに `css/ページ名.css`**。色は `var(--accent)` などの共通の変数（`common.css` の最初）を使うと、ほかのページとそろう
- `common.html`・`js/common.js` は**ひな形なので、どのページからも読み込まない**

---

## 5. データの形

### 科目データ（`data/course.js` の `window.COURSE_DATA`。バックエンドでは `GET /api/courses`）

```js
{
  timetableYear: 2026,             // 時間割表の年度（開講クラス・シラバスのリンクの年度。入学年度とは別）
  rules: {
    requirements: {                // 必要単位数。コース → プログラム → 9 項目（下の順）
      advanced: { PC: [10, 20, 8, 12, 21, 14, 9, 15, 104], DE: [...], HM: [...], NS: [...] },
      general:  { PC: [...], DE: [...], HM: [...], NS: [...] },
    },
    notCounted: [                  // 入学年度・コースによって卒業要件に数えない科目
      { entrance: [2023], courseType: "advanced", name: "情報技術の応用と職業" },
    ],
    judgments: {                   // 進級などの条件（upto は「この学期までの分で数える」）
      advance: { upto: "2後", infoBasic: 3, units: 62 },               // 3 年次への進級
      seminar: { upto: "3前", units: 85, thesisBlockedFrom: 2024 },    // 研究ゼミナール
      thesis:  { upto: "3後", maxRemaining: 10 },                      // 卒業研究着手
      dsai:    { courses: 7 },                                         // DS・AI 教育プログラム
    },
    gp: [[0, 0], [60, 1], [63, 1.3], /* … */ [95, 4.3]], // GPA の換算（[この点数以上, GP]）。サイドバーの GPA で使う
    status: {                      // 成績概況 A〜C の基準（[学年-1] ごと。abc は [累積修得単位, うち major の単位] の A・B・C の順）
      "前": [{ abc: [[21, 8], [17, 6], [13, 4]], eBelow: null }, /* 2年・3年 */],
      "後": [/* … eBelow：この単位数未満は E */],
    },
  },
  courses: [ /* 科目（下） */ ],
}
```

必要単位数の 9 項目の順：総合基礎 選択必修・総合基礎 合計・理工基礎 指定・理工基礎 選択必修・専門 必修・プログラム指定 ◎・※・○（※含む）・専門 合計

**科目 1 件**

```js
{
  id: "r6",                        // 科目 ID（plan のキー）
  name: "英語コミュニケーションⅠ",
  dept: "総合基礎部門",             // 部門（一覧の見出し）
  group: "",                       // 科目群（なければ空）
  kind: "選必",                    // 必修・選必・選択・自由
  credits: 1,                      // 単位数
  terms: ["1前"],                  // 標準の学期
  prog: { PC: "", DE: "", HM: "", NS: "" },  // プログラム指定："必"・"◎"・"※"・"○"・""
  req: ["総選", "総計"],            // 数える集計区分（総選・総計・理指・理選・必・専計・基礎・"PC◎" など）
  hidden: false,                   // 卒業判定 Excel で非表示の行か
  courseType: "both",              // 使うコース："both"・"advanced"（先進だけ）・"general"（総合だけ）
  dsai: false,                     // DS・AI 教育プログラムの科目か
  major: true,                     // 成績概況で「専門の単位」として数えるか（卒業判定 Excel の基準）
  offers: [ /* 開講クラス（下） */ ],
  // あるときだけ
  needList: false,                 // サイドバーの「修得が必要な科目」に出さない（Excel で出していない科目）
  termsByYear: { "2023": ["2後"] }, // 入学年度で標準の学期が違うとき
  note: "夏期集中",                // 補足
  extra: true,                     // 卒業判定 Excel に無い科目（学生便覧の自由科目）
}
```

**開講クラス 1 件**

```js
{
  code: "641209",                  // 講義コード（シラバスの URL に使う）
  label: "A：物理学実験Ⅰ(隔週A)",
  sem: "前期",                     // 前期・後期・通年
  day: "火", period: 3,            // 曜日・時限（1 コマ目）
  slots: [{ day: "火", period: 3 }, { day: "火", period: 4 }],  // 全部のコマ
  cls: "A",                        // クラス："A"・"B"・"AB"・""
  retake: false,                   // 再履修クラスか
  biweekly: "A",                   // 隔週："A"・"B"・null
  room: "R2-043", teacher: "田中(崇)・土屋",
  note: "※初回4/14：12-304",       // 補足（なければ null）
}
```

### 履修計画（`Store.state`。保存先は今は `localStorage` の `"projectbig6.plan"`、バックエンドでは `GET`・`PUT /api/plan`）

```js
{
  planUntil: "4後",                // 履修予定をどの学期まで判定に含めるか（1前〜4後）。点数のある回はいつも含める
  entrance: 2025,                  // 入学年度（2023〜2026）
  courseType: "advanced",          // advanced（先進）か general（総合）
  plan: {                          // 科目 ID → 履修した回の一覧（学期順）
    r6: { attempts: [{ term: "1前", score: 85 }] },                      // 1年前期 85 点
    r7: { attempts: [{ term: "1後", score: 45 }, { term: "2後", score: null }],  // 不可 → 2年後期に再履修の予定
          code: "641201" },                                              // 講義コード（あれば）
  },
}
```

- `term` は `"1前"`〜`"4後"`、`score` は 0〜100 の整数か `null`（予定。まだ点数がない）
- `code` は、PDF から取り込んだときの講義コード（なくてもよい）。時間割を作るときは、これでどのクラスの曜日・時限に出すかを決める
- 前の保存（`planUntil` の代わりに `term` という名前だったころ）も、読み込むときに `planUntil` として読む

### `Store.context()` が返すもの

```js
{
  courses: [ /* 今のコースで使う科目 */ ],
  isCounted: (科目) => true / false,   // 卒業要件に数える科目か（今のコース・自由科目でない・入学年度の決まりで数えない科目でない）
  requirements: { PC: [9 個], DE: [...], HM: [...], NS: [...] },   // 今のコースの必要単位数
  plan, byId, courseType, entrance, rules,
}
```

### `summaryOf(計画1件)` が返すもの

```js
{
  attempts: [ … ],                       // 回の一覧
  best: 85,                              // 最高点（点数がなければ null）
  earned: true,                          // 修得したか（最高点が 60 点以上）
  planned: false,                        // 予定の回があるか
  countTerm: "1前",                      // 単位を数える学期（修得：初めて 60 点以上の学期、予定：予定の学期、不可：null）
  status: { key: "is-pass", label: "修得" },   // is-pass 修得・is-plan 予定・is-fail 不可（回がなければ空）
  canRetake: false,                      // 再履修を足せるか（最後の回が不可のとき）
}
```

### PDF の読み取り結果（`PdfImport.read()` が返すもの）

```js
{
  kind: "grades",                        // "grades"（試験成績一覧表）か "registration"（履修登録科目確認通知書）。分からなければ null
  title: "試験成績一覧表",
  issued: "2026-04-01", entrance: 2025, courseType: "advanced", grade: 2,   // 書類の上の方から読めたものだけ
  rows: [
    { pdfName: "英語コミュニケーションⅠ", course: { …科目… }, term: "1前",
      year: 2025, period: "前期", units: 1, score: 85, result: "85", problem: null },
  ],
}
```

`problem` がある行（科目表にない、学期を決められない、点数を読めない）は、確認の窓でチェックが外れ、取り込まれません。

---

## 6. バックエンドに移るとき

`js/api.js` の 3 つを、`fetch` で API を呼ぶ形に置き換えます。返す形を上の「科目データ」「履修計画」と同じにすれば、ほかのファイル（`store.js` から先とページの JS）は直さずに使えます。

| Api | API | 内容 |
|---|---|---|
| `Api.getCourses()` | `GET /api/courses` | 科目データ `{ timetableYear, rules, courses }` |
| `Api.getPlan()` | `GET /api/plan` | 保存してある履修計画 `{ planUntil, entrance, courseType, plan }`。なければ空 |
| `Api.savePlan(state)` | `PUT /api/plan` | 履修計画を丸ごと保存して、同じものを返す。形がおかしければ `400 { error, details }` |

あわせて、各ページから `<script src="data/course.js">` の 1 行を消します。保存に失敗したときは、今と同じく `window` に `api:save-error` の知らせを出せば、画面の下に「保存できませんでした」と出ます。
