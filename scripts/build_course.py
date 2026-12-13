"""卒業判定 Excel と授業時間割表 PDF から、科目データと判定の決まりを作る

使い方（リポジトリ直下で）:
    python scripts/build_course.py [Excel] [時間割表 PDF] [科目データの出力] [判定の決まりの出力]

    Excel の初期値:              scripts/materials/course_registration_plan.xlsx
    時間割表 PDF の初期値:       scripts/materials/*info_eng01.pdf のうち一番新しい年度のもの
    科目データの出力の初期値:    scripts/data/course.json   … DB に取り込む（flask --app main init-db）
    判定の決まりの出力の初期値:  static/data/rules.json     … 画面が直接読む

    元の資料は git に入れていないので、各自で用意して scripts/materials/ に置く。
    Excel は成績が入っていないもの（個人情報を抜いたもの）でよい。読むのは科目の作りだけ。

手で書くデータ: scripts/data/course_manual.json
    Excel や PDF から分からないことと Excel の誤りは、ここに書いて直す（各項目の意味はファイル先頭の「_説明」にある）。
    course.json と rules.json は自動で作るファイルなので、手で編集しない。直しはすべて course_manual.json に書く。

処理の流れ:
    1. Excel から科目（単位数・区分・プログラム指定など）と、必要単位数・GP 表・成績概況の基準を読む
    2. course_manual.json の科目を足し、Excel の誤りを直し、どちらのコースの科目かを決める
    3. 時間割表 PDF から講義（講義コード・曜日時限・教室・担当）を読み、科目名で科目に結びつける
    4. course.json と rules.json を書く

必要なもの: pip install -r scripts/requirements.txt
"""
import json
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

import openpyxl
import pdfplumber
from openpyxl.utils import column_index_from_string as col_index

HERE = Path(__file__).resolve().parent
MATERIALS = HERE / "materials"                                   # 元の資料
MANUAL_PATH = HERE / "data" / "course_manual.json"               # 手で書くデータ
COURSE_OUT = HERE / "data" / "course.json"
RULES_OUT = HERE.parent / "static" / "data" / "rules.json"

PROGRAMS = ["PC", "DE", "HM", "NS"]
TERMS = ["1前", "1後", "2前", "2後", "3前", "3後", "4前", "4後"]


# =====================================================================
# 1. 卒業判定 Excel を読む
# =====================================================================
# 「成績表」シートの作り（1 行 = 1 科目。6〜148 行目）
#   A 部門 / B 系 / C 科目名 / D〜G 単位数（必修・選必・選択・自由のどれか 1 つに数字）
#   H〜K プログラム指定（PC・DE・HM・NS の ◎ ○ ※ 必修）/ L〜S 毎週授業時間数（1年前期〜4年後期）
#   AG〜BA 集計用の数式（数式がある列の区分に、その科目が数えられる）
FIRST_ROW, LAST_ROW = 6, 148
KIND_COLUMNS = ["必修", "選必", "選択", "自由"]   # D〜G 列
MAJOR_ROWS = range(73, 148)                       # 成績概況の「専門修得単位」に数える行

# 集計列 → course.json の区分（req）
CATEGORY_COLUMNS = {
    "AI": "総選", "AJ": "総計", "AK": "理指", "AL": "理選", "AM": "必", "AN": "専計",
    "AP": "PC◎", "AQ": "PC※", "AR": "PC○",
    "AS": "DE◎", "AT": "DE※", "AU": "DE○",
    "AV": "HM◎", "AW": "HM※", "AX": "HM○",
    "AY": "NS◎", "AZ": "NS※", "BA": "NS○",
}
INFO_BASIC_COLUMN = "AO"   # 情報工学基礎科目（進級条件で数える）→ 区分「基礎」
DSAI_COLUMN = "AG"         # 数理・データサイエンス・AI 教育プログラムの科目

# 149 行目：「修得が必要な科目」の一覧の数式（BB 列から右）。ここで参照されている行が、履修リストの一覧に出る科目
LIST_ROW, LIST_FIRST_COLUMN, LIST_COLUMNS = 149, "BB", 6 * 8 + 4 * 4 * 8


def cell_text(value):
    return str(value).strip() if value is not None else ""


def listed_rows(sheet):
    """一覧の数式が参照している行番号の集合"""
    first = col_index(LIST_FIRST_COLUMN)
    rows = set()
    for column in range(first, first + LIST_COLUMNS):
        formula = str(sheet.cell(LIST_ROW, column).value or "")
        rows.update(int(row) for row in re.findall(r"[A-Z]+(\d+)", formula))
    return rows


def read_courses(sheet):
    """成績表シートの科目を、course.json の科目の形（講義とコース区分はまだ無い）で返す"""
    listed = listed_rows(sheet)
    courses = []
    dept = group = ""
    for row in range(FIRST_ROW, LAST_ROW + 1):
        value = lambda column: sheet[f"{column}{row}"].value  # noqa: E731
        # 部門・系は結合セルなので、書いてある行から次に書いてある行まで同じ
        dept = cell_text(value("A")) or dept
        group = cell_text(value("B")) or group
        name = cell_text(value("C"))
        if not name or value("AH") is None:   # 単位数の計算（AH 列）が無い行は見出し
            continue

        credits_by_kind = [(kind, int(value(column) or 0)) for kind, column in zip(KIND_COLUMNS, "DEFG")]
        kind, credits = next(((k, c) for k, c in credits_by_kind if c), ("", 0))
        marks = [cell_text(value(column)) for column in "HIJK"]
        # 標準の学期：毎週授業時間数の欄に値がある最初の学期
        term = next((t for t, column in zip(TERMS, "LMNOPQRS") if value(column) is not None), None)
        req = [label for column, label in CATEGORY_COLUMNS.items() if value(column) is not None]
        if value(INFO_BASIC_COLUMN) is not None:
            req.append("基礎")

        course = {
            "id": f"r{row}",   # Excel の行番号。保存済みの履修計画とつながるので変えない
            "dept": dept, "group": group, "name": name,
            "kind": kind, "credits": credits,
            "terms": [term] if term else [],
            "prog": {p: "必" if m == "必修" else m for p, m in zip(PROGRAMS, marks)},
            "req": req,
            "hidden": bool(sheet.row_dimensions[row].hidden),   # 非表示の行は総合コース用
            "dsai": value(DSAI_COLUMN) is not None,
            "major": row in MAJOR_ROWS,
        }
        if row not in listed:
            course["needList"] = False   # 一覧に出てこない科目（日本語Ⅰ など）は、履修リストの一覧に出さない
        courses.append(course)
    return courses


def read_requirements(book):
    """必要単位数（9 項目）。各プログラムのシートの 19〜27 行目から読む
    先進コースは B 列、総合コースは O 列（「総合コース用」の列。O が空の行は B と同じ値）"""
    def column(program, col):
        sheet = book[program]
        return [sheet.cell(r, col).value if sheet.cell(r, col).value is not None else sheet.cell(r, 2).value
                for r in range(19, 28)]
    return {
        "advanced": {p: column(p, 2) for p in PROGRAMS},
        "general": {p: column(p, 15) for p in PROGRAMS},
    }


def read_gp(sheet):
    """点数 → GP。成績表の R2032:S2132（0〜100 点の表）から、GP が変わる点数だけを残す"""
    steps = []
    for row in range(2032, 2133):
        score, gp = sheet.cell(row, 18).value, sheet.cell(row, 19).value
        if not steps or steps[-1][1] != gp:
            steps.append([score, gp])
    return steps


def read_status(sheet):
    """成績概況の基準。成績表の T〜AC 列・1595〜1597 行目（1〜3 年次）の数式から読む
    列は学期ごとで前期・後期をくり返すので、同じ形がくり返されていることを確かめて 1 組にする
    数式の例: IF(AND(単位>=21, 専門>=8), "A", …, IF(単位<62, "E", …))"""
    def one_term(column):
        out = []
        for row in (1595, 1596, 1597):
            formula = str(sheet.cell(row, column).value)
            numbers = [int(x) for x in re.findall(r">=(\d+)", formula)]
            e_below = re.findall(r"<(\d+),5", formula)
            out.append({"abc": [numbers[i:i + 2] for i in range(0, 6, 2)],
                        "eBelow": int(e_below[0]) if e_below else None})
        return out

    terms = [one_term(column) for column in range(20, 30)]
    if any(t != terms[i % 2] for i, t in enumerate(terms)):
        sys.exit("成績概況の基準が学年・学期によって違います。rules.json の status の形を見直してください")
    return {"前": terms[0], "後": terms[1]}


# =====================================================================
# 2. 手で書くデータ（course_manual.json）で補う・直す
# =====================================================================
def add_courses(courses, additions):
    """Excel に無い科目を足す。同じ部門・系の最後の科目のうしろに入れる（一覧の見出しが分かれないように）"""
    for a in additions:
        course = {
            "id": a["id"], "dept": a["dept"], "group": a["group"], "name": a["name"],
            "kind": a["kind"], "credits": a["credits"], "terms": [a["term"]],
            "prog": {p: "" for p in PROGRAMS}, "req": [],   # 卒業要件に数えない自由科目
            "hidden": False, "dsai": False, "major": False,
            "extra": True,                                  # Excel に無く、手で足した科目の印
        }
        for key in ("termsByYear", "note"):
            if key in a:
                course[key] = a[key]
        same_group = [i for i, c in enumerate(courses) if (c["dept"], c["group"]) == (a["dept"], a["group"])]
        courses.insert(same_group[-1] + 1 if same_group else len(courses), course)


def apply_fixes(courses, fixes):
    """Excel の誤りを上書きで直す。値が dict のもの（prog など）は、書いた項目だけを上書きする"""
    by_id = {c["id"]: c for c in courses}
    for course_id, fix in fixes.items():
        if course_id not in by_id:
            sys.exit(f"course_manual.json の fixes に、無い科目 ID があります: {course_id}")
        for key, value in fix.items():
            if key.startswith("_"):
                continue   # 理由のメモ
            if isinstance(value, dict):
                by_id[course_id][key].update(value)
            else:
                by_id[course_id][key] = value


def course_type(course, hidden_names, advanced_only):
    """どちらのコースの科目か："general"（総合だけ）・"advanced"（先進だけ）・"both"（両方）
    Excel では、コースで扱いが違う科目を 2 行に分け、総合コース用の行を非表示にしている"""
    if course["hidden"]:
        return "general"
    if course["name"] in hidden_names:   # 総合用と同じ名前の表示行は先進用（例：PBL概論は先進で必修）
        return "advanced"
    if course["id"] in advanced_only:    # 総合用の行が無い先進だけの科目は Excel から分からないので手で書く
        return "advanced"
    return "both"


# =====================================================================
# 3. 授業時間割表 PDF を読む
# =====================================================================
# 表の作り:
#   行 = 学年 × 時限（左端の「学年」「時限」列。結合セル）
#   列 = 曜日ごとに「時間割番号・科目・担当者・教室」の 4 列（土曜は右上の別表で、学年・時限列を持つ）
# 文字は単語として取り出せるので、罫線からマスを作り、マスに入る単語を集める。
DAYS = "月火水木金土"
LECTURE_CODE = re.compile(r"64\d{4}")
HEADINGS = [("番号", "code"), ("時間割", "code"), ("科目", "subject"), ("担当者", "teacher"),
            ("教室", "room"), ("学年", "grade"), ("時限", "period")]


def distinct(values, tolerance=2.0):
    """近い座標（罫線の太さのぶれ）を 1 つにまとめる"""
    out = []
    for v in sorted(values):
        if not out or v - out[-1] > tolerance:
            out.append(v)
    return out


def text_lines(words):
    """単語を行ごとにつないだ文字列のリスト（上から順）"""
    rows = {}
    for w in words:
        key = next((k for k in rows if abs(k - w["top"]) < 3), w["top"])
        rows.setdefault(key, []).append(w)
    return ["".join(w["text"] for w in sorted(row, key=lambda w: w["x0"])) for _, row in sorted(rows.items())]


class TimetablePage:
    def __init__(self, page):
        self.page = page
        self.words = page.extract_words()
        self.h_lines = [e for e in page.edges if e["orientation"] == "h"]
        self.v_lines = [e for e in page.edges if e["orientation"] == "v"]
        self.head_top = min(w["top"] for w in self.words if w["text"] == "科目")   # 見出し行の高さ
        self.semester = "後期" if "後期" in (page.extract_text() or "")[:400] else "前期"

    def words_in(self, x0, x1, y0, y1):
        return [w for w in self.words
                if x0 <= (w["x0"] + w["x1"]) / 2 <= x1 and y0 <= (w["top"] + w["bottom"]) / 2 <= y1]

    def text(self, column, cell, sep=""):
        if not cell:
            return ""
        return sep.join(text_lines(self.words_in(column["x0"], column["x1"], cell[0], cell[1])))

    def columns(self):
        """見出し行を横切る縦線から列を作り、見出しの文字で列の種類を決める"""
        y = self.head_top + 4
        xs = distinct(e["x0"] for e in self.v_lines if e["top"] <= y <= e["bottom"])
        heading_words = [w for w in self.words if self.head_top - 25 <= w["top"] <= self.head_top + 20]
        columns = []
        for x0, x1 in zip(xs, xs[1:]):
            if x1 - x0 < 8:
                continue
            heading = "".join(w["text"] for w in heading_words if x0 <= (w["x0"] + w["x1"]) / 2 <= x1)
            kind = next((k for word, k in HEADINGS if word in heading), None)
            columns.append({"x0": x0, "x1": x1, "kind": kind})
        # 「時限」は縦書きで単語にならないので、「学年」のすぐ右の見出しの無い列を時限とする
        for left, right in zip(columns, columns[1:]):
            if left["kind"] == "grade" and right["kind"] is None:
                right["kind"] = "period"
        return columns

    def cells(self, column, y0, y1):
        """列を横切る横線で区切ったマス [(上, 下)]"""
        x0, x1 = column["x0"] + 2, column["x1"] - 2
        ys = distinct(e["top"] for e in self.h_lines if e["x0"] <= x0 and e["x1"] >= x1 and y0 - 1 <= e["top"] <= y1 + 1)
        return [(a, b) for a, b in zip(ys, ys[1:]) if b - a > 4]

    def table_bottom(self, x, y):
        """x の位置の縦線を y から下へ、つながっている所までたどった下端（表の外枠の下端）"""
        bottom = y
        for top, bot in sorted((e["top"], e["bottom"]) for e in self.v_lines if abs(e["x0"] - x) < 2):
            if top <= bottom + 3 and bot > bottom:
                bottom = bot
        return bottom if bottom > y else self.page.height

    def period_bands(self, period_column, y0, y1):
        """時限の帯 [(上, 下, 時限, 学年)]。時限の数字が前の帯以下に戻るたびに学年を 1 つ進める
        （縦書きの学年欄は読まない）"""
        labeled = []
        for cell in self.cells(period_column, y0, y1):
            m = re.search(r"[1-7]", self.text(period_column, cell))
            if m:
                labeled.append((cell[0], int(m.group(0))))
        bands, grade, previous = [], 1, 0
        for i, (top, period) in enumerate(labeled):
            if period <= previous:
                grade += 1
            previous = period
            bottom = labeled[i + 1][0] if i + 1 < len(labeled) else y1
            bands.append((top, bottom, period, grade))
        return bands

    def rows(self):
        """科目のマス 1 つを 1 行として、講義の行のリストを返す"""
        columns = self.columns()
        day_words = sorted((w for w in self.words if w["text"] in DAYS and w["top"] < self.head_top),
                           key=lambda w: w["x0"])
        out = []
        for i, subject in enumerate(columns):
            if subject["kind"] != "subject":
                continue
            code_column = columns[i - 1] if i > 0 and columns[i - 1]["kind"] == "code" else None
            if code_column is None:
                continue   # 番号の列が無い表（集中講義などの別表）は読まない
            right = columns[i + 1:i + 3]
            teacher_column = next((c for c in right if c["kind"] == "teacher"), None)
            room_column = next((c for c in right if c["kind"] == "room"), None)
            # 曜日：見出しの曜日の文字が、番号の列〜教室の列の上にある
            block_x1 = (room_column or teacher_column or subject)["x1"]
            day = next((w["text"] for w in day_words
                        if code_column["x0"] - 5 <= (w["x0"] + w["x1"]) / 2 <= block_x1 + 5), "")
            period_column = next(c for c in reversed(columns[:i]) if c["kind"] == "period")

            y_top = self.head_top + 12
            y_bottom = self.table_bottom(period_column["x0"], self.head_top + 4)
            bands = self.period_bands(period_column, y_top, y_bottom)
            code_cells = self.cells(code_column, y_top, y_bottom)
            teacher_cells = self.cells(teacher_column, y_top, y_bottom) if teacher_column else []
            room_cells = self.cells(room_column, y_top, y_bottom) if room_column else []

            for cell in self.cells(subject, y_top, y_bottom):
                lines = text_lines(self.words_in(subject["x0"], subject["x1"], cell[0], cell[1]))
                if not lines:
                    continue
                middle = (cell[0] + cell[1]) / 2
                band = next((b for b in bands if b[0] <= middle < b[1]), None)
                if band is None:
                    continue
                # 「※」から後ろは注記（次の行に続く分もまとめる）
                name, _, rest = "\n".join(lines).partition("※")
                code_cell = next((c for c in code_cells if c[0] <= middle <= c[1]), None)
                code = LECTURE_CODE.search(self.text(code_column, code_cell))
                # 担当者・教室は、科目のマスと高さが重なるマスを全部つなぐ
                overlapping = lambda cells: [c for c in cells if c[0] < cell[1] - 1 and c[1] > cell[0] + 1]  # noqa: E731
                teacher = "・".join(t for t in (self.text(teacher_column, c) for c in overlapping(teacher_cells)) if t)
                room = " ".join(t for t in (self.text(room_column, c, " ") for c in overlapping(room_cells)) if t)
                out.append({
                    "code": code.group(0) if code else "", "semester": self.semester,
                    "grade": band[3], "day": day, "period": band[2],
                    "name": name.replace("\n", ""), "teacher": teacher, "room": room,
                    "note": "※" + rest.replace("\n", "") if rest else "",
                })
        return out


def fill_missing_codes(rows, codes_in_notes):
    """表のマスに時間割番号が無い行に、番号を補う
    * 欄外に「科目名（時間割番号：NNNNNN）」と書いてあるもの（卒業研究など）
    * 2 コマ続きの授業の 2 コマ目：同じ曜日・学年・科目名の、隣のコマの番号"""
    for row in rows:
        if not row["code"] and row["name"] in codes_in_notes:
            row["code"] = codes_in_notes[row["name"]]
    for row in rows:
        if row["code"]:
            continue
        for distance in (1, -1, 2, -2):
            neighbor = next((r for r in rows if r["code"] and (r["day"], r["grade"], r["name"]) == (row["day"], row["grade"], row["name"])
                             and r["period"] == row["period"] - distance), None)
            if neighbor:
                row["code"] = neighbor["code"]
                row["note"] = (row["note"] + " " if row["note"] else "") + f"（{neighbor['period']}限からの続き）"
                break


def read_timetable(path):
    """時間割表 PDF の全ページを読み、(年度, 講義の行のリスト) を返す"""
    rows, codes_in_notes, year = [], {}, None
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            text = page.extract_text() or ""
            if year is None and (m := re.search(r"(20\d\d)\s*年度", text)):
                year = int(m.group(1))
            rows += TimetablePage(page).rows()
            for name, code in re.findall(r"([^\s　（(]+)（時間割番号：(64\d{4})）", text):
                codes_in_notes[name] = code
    fill_missing_codes(rows, codes_in_notes)
    return year, rows


# ---- 講義を科目に結びつける ----
ROMAN = {"IV": "4", "III": "3", "II": "2", "I": "1", "V": "5"}


def normalize_name(name):
    """時間割表と Excel で書き方が違う科目名をそろえる"""
    s = re.sub(r"[①-⑳]", "", name)                  # ①② は NFKC で数字になるので先に消す
    s = unicodedata.normalize("NFKC", s)
    s = re.sub(r"^[A-Z]{1,2}\s*:\s*", "", s)          # 「A：」「AB：」などのクラス
    s = re.sub(r"[<(\[].*?[>)\]]", "", s)             # <抽選> (隔週A) (再) などの注記
    s = re.sub(r"[\s・]", "", s)                       # 「プラクティカル・イングリッシュ」の中黒
    return re.sub(r"(IV|III|II|I|V)$", lambda m: ROMAN[m.group(1)], s)   # 末尾の「Ⅱ」と「2」


def make_offer(row):
    """講義の最初の行から、course.json の講義（offers の 1 件）を作る"""
    label = row["name"]
    cls = re.match(r"^(AB|A|B)：", label)
    biweekly = re.search(r"隔週\s*([AB])", unicodedata.normalize("NFKC", label))
    return {
        "code": row["code"], "label": label, "sem": row["semester"],
        "day": row["day"] or None, "period": row["period"] or None, "slots": [],
        "cls": cls.group(1) if cls else "",
        "retake": "再" in label,
        "biweekly": biweekly.group(1) if biweekly else None,
        "room": row["room"] or None, "teacher": row.get("teacher") or None,
        "note": row.get("note", "").split("（")[0].strip() or None,   # 「（3限からの続き）」は除く
    }


def attach_offers(courses, rows):
    """科目名が同じ講義を科目の offers に入れる。時間割表に無かった科目名のリストを返す"""
    rows_by_name = defaultdict(list)
    for row in rows:
        rows_by_name[normalize_name(row["name"])].append(row)

    missing = []
    for course in courses:
        found = rows_by_name.get(normalize_name(course["name"]), [])
        if not found:
            missing.append(course["name"])
        # 前期を先に。手で足した講義は時間割表の行より後に（隔週・教室などの情報が無いので）
        found.sort(key=lambda r: (r["semester"] != "前期", r.get("manual", False), r["name"], r["code"], str(r["period"])))
        offers = {}
        for row in found:
            offer = offers.setdefault(row["code"], make_offer(row))   # 同じ講義コードの行（2 コマ続きなど）は 1 つに
            if row["semester"] != offer["sem"]:
                offer["sem"] = "通年"   # 前期・後期の両方の表にある（卒業研究など）
            slot = {"day": row["day"], "period": row["period"]}
            if row["day"] and row["period"] and slot not in offer["slots"]:
                offer["slots"].append(slot)
        for offer in offers.values():
            if len(offer["slots"]) > 12:   # 表の全コマに書いてあるもの（卒業研究）は決まったコマの授業ではない
                offer.update(slots=[], day=None, period=None, note="研究室ごとに実施（時間割表の全コマに記載）")
        # course.json の項目の順：offers は needList の後、手で足した科目の項目の前
        keys = list(course)
        at = next((i for i, k in enumerate(keys) if k in ("extra", "termsByYear", "note")), len(keys))
        rest = {k: course.pop(k) for k in keys[at:]}
        course.update(offers=list(offers.values()), **rest)
    return missing


# =====================================================================
# 4. 書き出す（1 科目 1 行・1 講義 1 行にして、git の差分を見やすくする）
# =====================================================================
def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def format_course(course, last):
    comma = "" if last else ","
    if not course["offers"]:
        return ["  " + compact(course) + comma]
    keys = list(course)
    before = {k: course[k] for k in keys[:keys.index("offers")]}
    after = {k: course[k] for k in keys[keys.index("offers") + 1:]}
    lines = ["  " + compact(before)[:-1] + ',"offers":[']
    lines += ["    " + compact(o) + ("" if j == len(course["offers"]) - 1 else ",") for j, o in enumerate(course["offers"])]
    lines.append("  ]" + ("," + compact(after)[1:] if after else "}") + comma)
    return lines


def format_course_json(year, courses):
    lines = ["{", f'"timetableYear": {year},', '"courses": [']
    for i, course in enumerate(courses):
        lines += format_course(course, i == len(courses) - 1)
    return "\n".join(lines + ["]", "}"]) + "\n"


def format_rules(rules):
    items = [f"  {compact(k)}: {compact(v)}" for k, v in rules.items()]
    return "{\n" + ",\n".join(items) + "\n}\n"


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8", newline="\n")


# =====================================================================
def newest_timetable():
    found = sorted(MATERIALS.glob("*info_eng01.pdf"))
    if not found:
        sys.exit("scripts/materials に時間割表の PDF（<年度>info_eng01.pdf）を置くか、引数で渡してください")
    return found[-1]


def main():
    args = sys.argv[1:]
    excel_path = Path(args[0]) if len(args) > 0 else MATERIALS / "course_registration_plan.xlsx"
    timetable_path = Path(args[1]) if len(args) > 1 else newest_timetable()
    course_out = Path(args[2]) if len(args) > 2 else COURSE_OUT
    rules_out = Path(args[3]) if len(args) > 3 else RULES_OUT
    if not excel_path.exists():
        sys.exit(f"{excel_path} がありません")
    manual = json.loads(MANUAL_PATH.read_text(encoding="utf-8"))

    # 1. Excel（数式のまま読む。計算結果は使わないので、成績が入っていなくてよい）
    book = openpyxl.load_workbook(excel_path)
    sheet = book["成績表"]
    courses = read_courses(sheet)

    # 2. 手で書くデータで補う・直す
    add_courses(courses, manual["addCourses"])
    apply_fixes(courses, manual["fixes"])

    # 3. 時間割表
    year, rows = read_timetable(timetable_path)
    rows += [{**lecture, "day": "", "period": "", "room": "", "manual": True} for lecture in manual["addLectures"]]
    missing = attach_offers(courses, rows)

    advanced_only = set(manual["advancedOnly"])
    if unknown := advanced_only - {c["id"] for c in courses}:
        sys.exit(f"course_manual.json の advancedOnly に、無い科目 ID があります: {sorted(unknown)}")
    hidden_names = {c["name"] for c in courses if c["hidden"]}
    for course in courses:
        course["courseType"] = course_type(course, hidden_names, advanced_only)

    # 4. 書き出す
    rules = {
        "requirements": read_requirements(book),
        "judgments": manual["judgments"],
        "gp": read_gp(sheet),
        "status": read_status(sheet),
    }
    write(course_out, format_course_json(year, courses))
    write(rules_out, format_rules(rules))

    print(f"{len(courses)} 科目、講義 {sum(len(c['offers']) for c in courses)} 件 -> {course_out}")
    print(f"判定の決まり -> {rules_out}")
    print(f"時間割表に無かった科目 {len(missing)} 件: {'、'.join(missing)}")


if __name__ == "__main__":
    main()
