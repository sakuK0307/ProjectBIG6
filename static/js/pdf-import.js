// 名城大学の試験成績一覧表と履修登録科目確認通知書を読み取る。
// PDF はブラウザの中だけで読み、どこにも送らない。pdf.js は初めて使うときに static/vendor/pdfjs/ から読み込む
// （pdfjs-dist 3.11.174 のファイルをそのまま置いたもの。ネットにつながっていなくても動く）。
// 入学年度は呼ぶ側（pdf-import-ui.js）から受け取る。科目は GET /api/subjects の科目（今のコースの科目だけ）。

import { lectureSlots } from "./utils.js";

// ==== PDF を読み取る（画面には触らない） ====
const PDFJS_BASE = "/static/vendor/pdfjs/";
const PDFJS_URL = PDFJS_BASE + "pdf.min.js";
const WORKER_URL = PDFJS_BASE + "pdf.worker.min.js";
const CMAP_URL = PDFJS_BASE + "cmaps/";
const FONT_URL = PDFJS_BASE + "standard_fonts/";
const PERIOD = "(前期|後期|通年)";
// 成績一覧表の開講期。「後期集中」のように後ろに「集中」が付くこともある
const PERIOD_WITH_INTENSIVE = "((?:前期|後期|通年)(?:集中)?)";
const KIND = "(必修|選必|選択|自由)";

// 読み取りに使う正規表現
// 試験成績一覧表の 1 科目：「単位 年度 区分 開講期 成績」（g 付きなので使うたびに作る）
const gradeRowPattern = () => new RegExp(`(\\d+\\.\\d) (20\\d\\d) ${KIND} ${PERIOD_WITH_INTENSIVE} (\\S+)`, "g");
// 不合格授業科目の欄の 1 科目の終わり：「開講期 区分 点数」
const failedEndingPattern = () => new RegExp(` ${PERIOD_WITH_INTENSIVE} ${KIND} (\\d{1,2})(?= |$)`, "g");
// 履修登録確認通知書の 1 行：「[曜日 時限 限] 講義番号 開講期 区分 単位 科目名…」
// 集中講義は曜日・時限の欄が「集中」や「その他」（PDF では「他 その」と割れることがある）になる
const REGISTRATION_ROW = new RegExp(
  `^(?:([月火水木金土日])\\s*([1-7])\\s*限\\s*|(?:集中|その\\s*他|他\\s*その)\\s*)?(\\d{6})\\s*(前期(?:集中)?|後期(?:集中)?|通年)\\s*${KIND}\\s*\\d+(?:\\.\\d+)?(?:\\s|$)(.*)`,
);
// 2 コマ続きの授業の 2 コマ目の行：「曜日 時限 限 開講期 区分」
const REGISTRATION_CONTINUATION = new RegExp(
  `^([月火水木金土日])\\s*([1-7])\\s*限\\s*(前期|後期|通年)\\s*${KIND}(?=\\s|$)`,
);

let loading = null;

// pdf.js を初めて使うときだけ読み込む
function loadPdfjs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  loading ||= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = PDFJS_URL;
    s.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = WORKER_URL;
      resolve(window.pdfjsLib);
    };
    s.onerror = () => {
      loading = null;
      reject(new Error("PDF を読むための部品（pdf.js）を読み込めませんでした"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

// ページごとに、同じ高さの文字を 1 行にまとめてテキストにする
async function extractText(file) {
  const lib = await loadPdfjs();
  const task = lib.getDocument({
    data: await file.arrayBuffer(),
    cMapUrl: CMAP_URL,
    cMapPacked: true,
    standardFontDataUrl: FONT_URL,
    isEvalSupported: false,
  });
  try {
    const doc = await task.promise;
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const content = await (await doc.getPage(i)).getTextContent();
      const items = content.items
        .filter((it) => it.str && it.str.trim())
        .map((it) => ({ s: it.str, x: it.transform[4], y: it.transform[5] }));
      const lines = [];
      for (const it of items) {
        const line = lines.find((l) => Math.abs(l.y - it.y) < 2.5);
        if (line) line.items.push(it);
        else lines.push({ y: it.y, items: [it] });
      }
      lines.sort((a, b) => b.y - a.y);
      pages.push(
        lines
          .map((l) =>
            l.items
              .sort((a, b) => a.x - b.x)
              .map((it) => it.s)
              .join(" "),
          )
          .join("\n"),
      );
    }
    return pages.join("\n");
  } finally {
    await task.destroy();
  }
}

// 全角・半角をそろえ、空白を 1 つにする
const flatten = (t) => t.normalize("NFKC").replace(/\s+/g, " ");

const ROMAN = [
  ["IV", "4"],
  ["III", "3"],
  ["II", "2"],
  ["I", "1"],
  ["V", "5"],
];

// 科目名の書き方の違い（Ⅰ と １ など）をそろえて照合に使う
function normName(s) {
  let t = String(s)
    .normalize("NFKC")
    .replace(/^\[遠\]/, "")
    .replace(/\*+$/, "")
    .replace(/[<([].*?[>)\]]/g, "")
    .replace(/[\s・･]/g, "");
  for (const [r, a] of ROMAN) {
    if (t.endsWith(r)) {
      t = t.slice(0, -r.length) + a;
      break;
    }
  }
  return t;
}

// 学年と開講期から学期（"2前" など）を決める。通年は標準の学期に合わせる
function toTerm(grade, period, course) {
  if (!(grade >= 1 && grade <= 4)) return null;
  let half = period.startsWith("前") ? "前" : period.startsWith("後") ? "後" : null;
  if (!half) half = course?.stdTerm?.[1] || "前";
  return `${grade}${half}`;
}

// 発行日（"2026-04-01" の形）。書いてなければ null
function issuedOf(text) {
  const m = text.match(/(20\d\d)\/ ?(\d{1,2})\/ ?(\d{1,2})(?!\d)/);
  return m ? `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}` : null;
}

// 成績の欄から点数を読む（「履修中」は予定 = null）
function scoreOf(token) {
  if (/^\d{1,3}$/.test(token)) return { score: Math.min(100, Number(token)), result: token };
  if (token === "履修") return { score: null, result: "履修中" };
  if (/^[NＮ]$/.test(token)) return { score: 60, result: "認定", note: "認定科目（60点として取り込み）" };
  return { score: null, result: token, problem: `点数「${token}」を読み取れませんでした` };
}

// 試験成績一覧表の行を読む
function parseGrades(text, find, entrance) {
  const re = gradeRowPattern();
  const rows = [];
  let m;
  while ((m = re.exec(text))) {
    const before = text
      .slice(Math.max(0, m.index - 120), m.index)
      .trim()
      .split(" ")
      .slice(-6);
    let course = null,
      pdfName = before.slice(-3, -2)[0] || before[0] || "";
    for (let k = before.length - 1; k >= 0; k--) {
      const hit = find(before[k]);
      if (hit) {
        course = hit;
        pdfName = before[k];
        break;
      }
    }
    const year = Number(m[2]);
    const s = scoreOf(m[5]);
    const term = course ? toTerm(year - entrance + 1, m[4], course) : null;
    rows.push({
      pdfName: pdfName.replace(/^\[遠\]/, "").replace(/\*+$/, ""),
      course,
      term,
      year,
      ...s,
      problem: !course ? "科目表にない科目です" : !term ? "学期を決められませんでした" : s.problem,
    });
  }
  return rows;
}

// 別枠の不合格科目は「科目名・担当教員・期間・区分・点数」の順で載る。
function parseFailedGrades(rawText, find, grade, year) {
  const lines = rawText.split("\n").map((line) => flatten(line).trim());
  const section = lines.findIndex((line) => line.replace(/ /g, "").includes("不合格授業科目"));
  if (section < 0) return [];

  const ending = failedEndingPattern();
  const rows = [];
  for (const line of lines.slice(section + 1)) {
    let start = 0;
    for (const match of line.matchAll(ending)) {
      const words = line.slice(start, match.index).trim().split(" ");
      start = match.index + match[0].length;
      const score = Number(match[3]);
      if (score >= 60 || !words[0]) continue;

      let course = null;
      let pdfName = words[0];
      // 同じ横の行に複数列があっても、各列の先頭から科目名を照合する。
      for (let length = words.length; length > 0; length--) {
        const name = words.slice(0, length).join(" ");
        course = find(name);
        if (course) {
          pdfName = name;
          break;
        }
      }
      const term = course ? toTerm(grade, match[1], course) : null;
      rows.push({
        pdfName, course, term, score, year,
        problem: !course ? "科目表にない不合格科目です" : !term ? "不合格科目の学期を決められませんでした" : undefined,
      });
    }
  }
  return rows;
}

// 履修登録確認通知書の行を読む。講義番号で /api/lectures の講義を探し、
// 科目名・開講期・曜日と時限が一致する行は講義ごと、合わなくても科目名で科目が決まる行は講義未定で取り込む
function parseRegistration(rawText, courses, year, grade, { lectures, timetableYear }) {
  const subjects = new Map(courses.map((course) => [course.id, course]));
  const byCode = new Map(lectures.map((lecture) => [String(lecture.code), lecture]));
  const names = new Map();
  for (const course of courses) {
    const name = normName(course.name);
    if (!names.has(name)) names.set(name, []);
    names.get(name).push(course);
  }
  const pattern = REGISTRATION_ROW;
  const continuation = REGISTRATION_CONTINUATION;
  const seen = new Map();
  const rows = [];
  let lastRow;
  for (const rawLine of rawText.split("\n")) {
    const line = flatten(rawLine).trim();
    const match = line.match(pattern);
    if (!match) {
      const extra = line.match(continuation);
      const lastSlot = lastRow?.slots.at(-1);
      if (extra && lastSlot?.day === extra[1] && lastSlot.period + 1 === Number(extra[2])
        && lastRow.semester === extra[3] && lastRow.kind === extra[4]) {
        lastRow.slots.push({ day: extra[1], period: Number(extra[2]) });
      } else if (line) {
        lastRow = undefined;
      }
      continue;
    }
    const [, weekday, slot, code, period, kind, tail] = match;
    const semester = period.slice(0, 2);
    const key = `${code}/${semester}`;
    const previous = seen.get(key);
    if (previous) {
      if (weekday && !previous.slots.some(
        (time) => time.day === weekday && time.period === Number(slot),
      )) previous.slots.push({ day: weekday, period: Number(slot) });
      lastRow = previous;
      continue;
    }
    const lecture = byCode.get(code);
    let pdfName = code;
    let namedCourses;
    const words = tail.split(" ").slice(0, 12);
    for (let length = words.length; length > 0; length--) {
      const name = words.slice(0, length).join(" ");
      namedCourses = names.get(normName(name));
      if (!namedCourses) continue;
      pdfName = `${name.replace(/\*+$/, "")}（${code}）`;
      break;
    }
    const row = {
      pdfName, lecture, namedCourses, course: null, term: null, lectureCode: code, semester, kind,
      slots: weekday ? [{ day: weekday, period: Number(slot) }] : [],
      lectureYear: timetableYear,
    };
    seen.set(key, row);
    rows.push(row);
    lastRow = row;
  }

  // 曜日・時限がそろってから判定する。時間割と一致すれば講義ごと、
  // 一致しなくても科目名が 1 科目に決まれば科目と学期だけ（講義未定）で取り込む
  const byAttempt = new Map();
  for (const row of rows) {
    const { lecture, namedCourses } = row;
    delete row.lecture;
    delete row.namedCourses;
    if (row.problem) continue;
    const course = subjects.get(lecture?.subjectId);
    const expected = lectureSlots(lecture);
    const matches = course && namedCourses?.includes(course) && lecture.semester === row.semester
      && expected.length === row.slots.length && expected.every(({ day, period }) =>
        row.slots.some((slot) => slot.day === day && slot.period === period));
    if (matches) {
      row.course = course;
    } else if (namedCourses?.length === 1) {
      row.course = namedCourses[0];
      row.noLecture = true;
    } else {
      row.problem = namedCourses ? "同じ名前の科目が複数あります" : "選択中のコースに同じ名前の科目がありません";
      continue;
    }
    row.isRetakeLecture = course === row.course && lecture.isRetake && (matches || year === timetableYear);
    row.term = toTerm(grade, row.semester, row.course);
    if (!row.term) {
      row.problem = "通知書から学年・学期を決められませんでした";
      continue;
    }
    const attempt = `${row.course.id}/${row.term}`;
    const other = byAttempt.get(attempt);
    if (other) row.problem = other.problem = "同じ科目・学期に異なる講義番号があります";
    else byAttempt.set(attempt, row);
  }
  return rows;
}

// 科目データと照合した行を返す。開講情報はPDFに記載された年度だけを参照する。
async function parseText(rawText, courses, entrance, loadRegistrationCatalog) {
  const text = flatten(rawText);
  const compact = text.replace(/ /g, "");
  const registration = compact.match(/(20\d{2})年度履修登録(?:科目)?確認通知書/);
  const grades = compact.match(/(?:(20\d{2})年度)?試験成績一覧表/);
  const issued = issuedOf(text);
  if (!registration && !grades) return { kind: null, issued, rows: [] };

  const year = Number((registration ?? grades)[1]) || null;
  const declaredGrade = compact.match(/年次:?([1-4])年次/);
  const inferredGrade = year == null ? null : year - entrance + 1;
  const grade = declaredGrade ? Number(declaredGrade[1]) : inferredGrade;
  const hasDocumentYearAndGrade = year != null && declaredGrade != null;
  const gradeNote = hasDocumentYearAndGrade
    ? grade !== inferredGrade ? "設定の入学年度から計算した学年と異なるため、PDFに記載された年次を使います。" : ""
    : "PDFに年度または年次の記載がないため、設定の入学年度から学年を計算します。";

  if (registration) {
    const catalog = await loadRegistrationCatalog(year);
    return { kind: "registration", issued, year, grade, gradeNote, timetableYear: catalog.timetableYear,
      rows: parseRegistration(rawText, courses, year, grade, catalog) };
  }

  const index = new Map();
  for (const c of courses) {
    const key = normName(c.name);
    if (!index.has(key)) index.set(key, c);
  }
  // PDF の科目名から、このアプリの科目を探す（見つからなければ null）
  const find = (name) => index.get(normName(name)) || null;
  // 成績一覧表には前年度までの成績も載るため、各行の年度から学年を求める。
  const firstAcademicYear = hasDocumentYearAndGrade ? year - grade + 1 : entrance;
  const rows = parseGrades(text, find, firstAcademicYear);
  for (const failed of parseFailedGrades(rawText, find, grade, year ?? (grade ? firstAcademicYear + grade - 1 : null))) {
    const same = !failed.problem && rows.some((row) =>
      !row.problem && row.course.id === failed.course.id && row.term === failed.term);
    if (!same) rows.push(failed);
  }
  const years = [...new Set(rows.filter((row) => !row.problem && row.year).map((row) => row.year))];
  const catalogs = new Map(await Promise.all(years.map(async (year) => [year, await loadRegistrationCatalog(year)])));
  for (const row of rows) {
    if (row.problem) continue;
    const lectures = catalogs.get(row.year)?.lectures ?? [];
    // 成績表には講義番号がないため、該当年度の候補が一つだけの科目を紐づける。
    const candidates = lectures.filter((lecture) => lecture.subjectId === row.course.id &&
      lecture.terms.some(([grade, half]) => Number(grade) <= Number(row.term[0]) && half === row.term[1]));
    if (candidates.length === 1) {
      row.lectureCode = candidates[0].code;
      row.lectureYear = row.year;
    }
  }
  return { kind: "grades", issued, year, grade, gradeNote, rows };
}

// PDF ファイルを読んで、書類の種類と、科目と照合した行を返す（画面から呼ぶ入り口）
export async function readPdf(file, courses, entrance, loadRegistrationCatalog) {
  return parseText(await extractText(file), courses, entrance, loadRegistrationCatalog);
}

