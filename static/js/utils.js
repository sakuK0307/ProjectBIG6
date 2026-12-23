// 複数のページで使う小さな道具（コース名・9 項目の名前・学期・点数・文字のエスケープ）。
// 履修リスト（list.js）・卒業判定（check.js）・メニューの卒業要件カード（requirements-card.js）などが使う。
// 画面にもサーバーにも触らない。

export const COURSE_TYPES = { advanced: "先進プロジェクトコース", general: "総合コース" };

// 必要単位数の 9 項目（卒業判定 Excel の B19:B27 と同じ順）。[表示名, 区分の記号]
export const REQS = [
  ["総合基礎 選択必修", "総選"],
  ["総合基礎 合計", "総計"],
  ["理工基礎 指定", "理指"],
  ["理工基礎 選択必修", "理選"],
  ["専門 必修", "必"],
  ["プログラム指定 ◎", "◎"],
  ["プログラム指定 ※", "※"],
  ["プログラム指定 ○（※含む）", "○"],
  ["専門 合計", "専計"],
];

// HTML に入れる文字をエスケープする（科目名などに < があっても崩れないように）
export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch],
  );

// 学期の並び（1年前期〜4年後期）
export const TERMS = ["1前", "1後", "2前", "2後", "3前", "3後", "4前", "4後"];
export const termIndex = (t) => TERMS.indexOf(t); // "1前" = 0 … "4後" = 7

// 60 点以上で修得（卒業判定 Excel と同じ）
export const PASS = 60;

// 履修先より前の記録から、初履修・再履修・登録不可を判定する。
export function enrollmentEligibility(enrollments, subjectId, term) {
  const earlier = enrollments.filter((entry) =>
    entry.subjectId === subjectId && termIndex(entry.term) < termIndex(term));
  if (earlier.some(({ score }) => score >= PASS)) return "earned";
  if (earlier.some(({ score }) => score == null)) return "pending";
  return earlier.length ? "retake" : "first";
}

// 点数の入力を 0〜100 の整数か null（未入力＝予定）にそろえる
export const cleanScore = (v) =>
  v == null || v === "" || Number.isNaN(Number(v)) ? null : Math.max(0, Math.min(100, Math.round(Number(v))));

// "3前" → "3年前期"
export const TERM_LABEL = (t) => `${t[0]}年${t[1]}期`;

export const timetableDraftKey = ({ entrance, courseType }) =>
  `projectbig6:timetable-draft:v1:${entrance}:${courseType}`;

export function renderGraduationCreditTotal(item, rows) {
  const general = rows[REQS.findIndex(([, key]) => key === "総計")];
  const specialized = rows[REQS.findIndex(([, key]) => key === "専計")];
  const got = general.got + specialized.got;
  const need = general.need + specialized.need;
  const progress = item.querySelector("progress");
  progress.max = need;
  progress.value = got;
  item.querySelector(".credit-count").textContent = `${got} / ${need}`;
  item.classList.toggle("is-short", got < need);
  item.hidden = false;
}

export function readPagePreference(name) {
  try {
    return localStorage.getItem(`projectbig6:page-preference:${name}`);
  } catch {
    return null;
  }
}

export function writePagePreference(name, value) {
  try {
    localStorage.setItem(`projectbig6:page-preference:${name}`, value);
  } catch {
    // 保存が使えないブラウザでも、画面内の切り替えは続ける。
  }
}
export const lectureKey = (year, code) => code == null ? null : `${year}:${code}`;

// 講義のコマを [{ day, period }] の並びにする。
// /api/lectures は、1 つの曜日なら weekday・periods、複数の曜日なら slots: [{ weekday, periods }] で返す。
// PDF から読んだ行は、もとから slots: [{ day, period }] の形。
export function lectureSlots(lecture) {
  if (lecture?.weekday && Array.isArray(lecture.periods)) {
    return lecture.periods.map((period) => ({ day: lecture.weekday, period }));
  }
  return (lecture?.slots ?? []).flatMap((s) =>
    Array.isArray(s.periods) ? s.periods.map((period) => ({ day: s.weekday, period })) : [s]);
}
