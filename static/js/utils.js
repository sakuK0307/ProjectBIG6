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

// ブラウザに残す下書き・表示設定もアカウントごとに分離する。
const userId = () => globalThis.document?.body?.dataset.userId || "1";

// ログイン時に移行されたゲストのブラウザ設定も引き継ぐ。
const transferredGuestId = globalThis.document?.body?.dataset.transferredGuestId;
if (transferredGuestId) {
  try {
    for (const prefix of ["projectbig6:timetable-draft:v2:", "projectbig6:page-preference:v2:"]) {
      const oldPrefix = `${prefix}${transferredGuestId}:`;
      for (const key of Object.keys(localStorage)) {
        if (!key.startsWith(oldPrefix)) continue;
        const newKey = `${prefix}${userId()}:${key.slice(oldPrefix.length)}`;
        if (localStorage.getItem(newKey) === null) localStorage.setItem(newKey, localStorage.getItem(key));
        localStorage.removeItem(key);
      }
    }
  } catch {
    // ブラウザ保存が使えなくても、サーバーの履修記録は利用できる。
  }
}
export const timetableDraftPrefix = () => userId() === "1" ? "projectbig6:timetable-draft:v1:" : `projectbig6:timetable-draft:v2:${userId()}:`;
export const timetableDraftKey = ({ entrance, courseType }) =>
  `${timetableDraftPrefix()}${entrance}:${courseType}`;
const preferenceKey = (name) => userId() === "1" ? `projectbig6:page-preference:${name}` : `projectbig6:page-preference:v2:${userId()}:${name}`;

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
    return localStorage.getItem(preferenceKey(name));
  } catch {
    return null;
  }
}

export function writePagePreference(name, value) {
  try {
    localStorage.setItem(preferenceKey(name), value);
  } catch {
    // 保存が使えないブラウザでも、画面内の切り替えは続ける。
  }
}
export const lectureKey = (year, code) => code == null ? null : `${year}:${code}`;

export const SYLLABUS_SEARCH_URL = "https://gkmsyllabus.meijo-u.ac.jp/camweb/slbssrch.do";

export function syllabusUrl(year, code) {
  if (!Number.isInteger(year) || year < 1900 || year > 9999 || !/^\d{6}$/.test(String(code))) return null;
  // 公開シラバスの詳細ページで使われるパラメータ。前期・後期とも同じ指定で参照できる。
  const url = new URL("slbssbdr.do", SYLLABUS_SEARCH_URL);
  url.search = new URLSearchParams({
    "value(crclumcd)": "",
    "value(kougicd)": String(code),
    "value(risyunen)": String(year),
    "value(semekikn)": "1",
  }).toString();
  return url.href;
}

export const ENGLISH_GROUP_LABELS = ["", "①", "②", "③", "④"];

export function lectureMatchesProfile(lecture, profile) {
  return (!profile.className || !lecture.className || lecture.className.includes(profile.className)) &&
    (!profile.englishGroup || !lecture.englishGroup || lecture.englishGroup === profile.englishGroup);
}

// 履修予定の講義候補を絞り、同じ時間枠なら講義番号が未決定でも表示できる。
export function inferPlannedLecture(lectures, profile, enrollments, subjectId, term) {
  const eligibility = enrollmentEligibility(enrollments, subjectId, term);
  if (eligibility === "earned" || eligibility === "pending" || !lectures.length) return null;
  const academicYear = profile.entrance + Number(term[0]) - 1;
  const year = lectures.some((lecture) => lecture.year === academicYear) ? academicYear : Math.max(...lectures.map((lecture) => lecture.year));
  const candidates = lectures.filter((lecture) => lecture.subjectId === subjectId && lecture.year === year &&
    lecture.terms.some(([grade, half]) => grade <= term[0] && half === term[1]) &&
    (!lecture.isRetake || eligibility === "retake") && lectureMatchesProfile(lecture, profile));
  if (!candidates.length) return null;
  const first = candidates[0];
  const slots = lectureSlots(first);
  const signature = (lecture) => JSON.stringify([lecture.biweekly ?? null, lectureSlots(lecture).map(({ day, period }) => `${day}:${period}`).sort()]);
  if (!candidates.every((lecture) => signature(lecture) === signature(first))) return null;
  const classKnown = !first.className || first.className === "AB" || Boolean(profile.className);
  const groupKnown = !first.englishGroup || Boolean(profile.englishGroup);
  const lecture = candidates.length === 1 && classKnown && groupKnown ? first : null;
  return { lecture, slots, year, biweekly: first.biweekly };
}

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
