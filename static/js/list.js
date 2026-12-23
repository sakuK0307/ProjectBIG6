// 履修リスト画面の動き（一覧の表示と入力・再履修）。
// 履修は「科目×学期」の 1 回ずつ読み書きする（docs/作る予定のAPI.md）。
// 学期・クラスから講義が一つに決まる場合は自動的に紐づける。
// 並び：道具 → はじめに → 一覧の部品 → 描く → 操作 → PDF → 最初に描く

import { Api } from "./api.js";
import { setupPdfImport } from "./pdf-import-ui.js";
import {
  cleanScore, ENGLISH_GROUP_LABELS, enrollmentEligibility, esc, inferPlannedLecture, lectureKey, lectureMatchesProfile, lectureSlots, PASS, SYLLABUS_SEARCH_URL, syllabusUrl, TERM_LABEL, TERMS, termIndex, timetableDraftKey,
} from "./utils.js";

// ==== このページだけの道具 ====

// 1 科目の回の並び（学期順）から、行の状態（修得・不可・予定）と「再履修を追加」を出せるかを決める
// 再履修は最高点で判定する
function rowSummary(attempts) {
  const earned = attempts.some((a) => a.score != null && a.score >= PASS);
  const planned = attempts.some((a) => a.score == null);
  const status = !attempts.length
    ? { key: "", label: "" }
    : earned
      ? { key: "is-pass", label: "修得" }
      : planned
        ? { key: "is-plan", label: "予定" }
        : { key: "is-fail", label: "不可" };
  // 最後の回が不可なら、再履修を足せる
  const last = attempts[attempts.length - 1];
  const canRetake = !earned && !!last && last.score != null && last.score < PASS;
  return { status, canRetake };
}

// document.getElementById の短縮
const $ = (id) => document.getElementById(id);

// 画面の下に短い知らせを出す
let toastTimer;
function showToast(text) {
  const toast = $("toast");
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 2400);
}

// 1 回分の状態（修得・不可・予定）
const attemptStatus = (a) => {
  if (!a) return { key: "", label: "" };
  if (a.score == null) return { key: "is-plan", label: "予定" };
  return a.score >= PASS ? { key: "is-pass", label: "修得" } : { key: "is-fail", label: "不可" };
};

// ==== はじめに：科目と履修をサーバーから読む ====
// 科目は GET /api/subjects（今のコースの科目だけが、整数の科目 ID で来る）
const list = $("sheetBody");
const courseSearch = $("courseSearch");
const yearFilters = $("yearFilters");
const syllabusDialog = $("syllabusDialog");
const syllabusTitle = $("syllabusTitle");
const syllabusChoices = $("syllabusChoices");
let selectedYear = "";
const state = { subjects: [], enrollments: [] };
const timetableInfo = Promise.all([Api.getProfile(), Api.getLectures({ year: "all" })]).catch(() => null);
try {
  [state.subjects, state.enrollments] = await Promise.all([Api.getSubjects(), Api.getEnrollments()]);
} catch (e) {
  list.innerHTML = `<p class="empty">データを読み込めませんでした（${esc(e.message)}）。</p>`;
  throw e;
}

const byId = new Map(state.subjects.map((c) => [c.id, c]));
const lecturesByCode = new Map();
const draftsBySubject = new Map();
let timetableProfile;
let lectureCatalog = [];

function showTimetableInfo(profile, lectures) {
  timetableProfile = profile;
  lectureCatalog = lectures;
  for (const lecture of lectures) lecturesByCode.set(lectureKey(lecture.year, lecture.code), lecture);
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(timetableDraftKey(profile)));
  } catch {
    return;
  }

  // 下書きは履修記録と分け、同じブラウザで選んだ開講情報だけを参照する。
  for (const term of TERMS) {
    if (!Array.isArray(saved?.[term])) continue;
    for (const code of new Set(saved[term])) {
      const legacy = typeof code === "string" && !code.includes(":") ? lectures.filter((entry) => entry.code === code) : [];
      const lecture = lecturesByCode.get(code) ?? (legacy.length === 1 ? legacy[0] : undefined);
      if (!lecture || !byId.has(lecture.subjectId)) continue;
      if (!draftsBySubject.has(lecture.subjectId)) draftsBySubject.set(lecture.subjectId, []);
      draftsBySubject.get(lecture.subjectId).push({ term, lecture });
    }
  }
}

// その科目の回（学期の早い順）
const attemptsOf = (id) =>
  state.enrollments.filter((e) => e.subjectId === id).sort((x, y) => termIndex(x.term) - termIndex(y.term));

// 行の data-id（文字）を科目 ID（整数）に
const idOf = (el) => Number(el.dataset.id ?? el.dataset.retake);

// ==== 一覧の部品（HTML を作るだけ） ====

// 科目名の下に並ぶタグ
function tagsHtml(c) {
  const tags = [`<span class="tag kind-${esc(c.kind)}">${esc(c.kind)} ${c.credits}単位</span>`];
  for (const p of ["PC", "DE", "HM", "NS"]) {
    const m = c.marks[p];
    if (m && m !== "必") tags.push(`<span class="tag p-${esc(m)}">${p}${esc(m)}</span>`);
  }
  if (c.stdTerm) tags.push(`<span class="tag std">標準 ${TERM_LABEL(c.stdTerm)}</span>`);
  return tags.join("");
}

function lectureDetails(lecture) {
  const slots = lectureSlots(lecture).map(({ day, period }) => `${day}曜${period}限`).join("・");
  return [`${lecture.year}年度`, slots, lecture.biweekly && `隔週${lecture.biweekly}`, lecture.className && `${lecture.className}クラス`, lecture.englishGroup && `英語${ENGLISH_GROUP_LABELS[lecture.englishGroup]}`, lecture.teacher].filter(Boolean).join(" ／ ");
}

function syllabusOptions(course) {
  const choices = new Map();
  const add = (lecture, term) => {
    const url = syllabusUrl(lecture.year, lecture.code);
    if (!url) return;
    const key = lectureKey(lecture.year, lecture.code);
    if (!choices.has(key)) choices.set(key, { lecture, term, url });
  };
  const attempts = attemptsOf(course.id);
  const offered = lectureCatalog.filter((lecture) => lecture.subjectId === course.id);
  const addCandidates = (term, preferredYear, eligibility = "first") => {
    const applicable = offered.filter((lecture) => (!term || lecture.terms.some(([grade, half]) => grade <= term[0] && half === term[1])) &&
      (!lecture.isRetake || eligibility === "retake"));
    if (!applicable.length) return;
    const year = applicable.some((lecture) => lecture.year === preferredYear) ? preferredYear : Math.max(...applicable.map((lecture) => lecture.year));
    const sameYear = applicable.filter((lecture) => lecture.year === year);
    const preferred = timetableProfile ? sameYear.filter((lecture) => lectureMatchesProfile(lecture, timetableProfile)) : sameYear;
    for (const lecture of preferred.length ? preferred : sameYear) add(lecture, term);
  };
  for (const attempt of attempts) {
    const notice = attempt.noticeSchedule;
    const year = notice?.year ?? attempt.lectureYear;
    const code = notice?.code ?? attempt.lectureCode;
    const known = lecturesByCode.get(lectureKey(year, code));
    if (syllabusUrl(year, code)) {
      // 通知書の講義も、実際の年度と講義番号で参照する。
      add(known?.subjectId === course.id ? known : { year, code, slots: notice?.slots ?? [] }, attempt.term);
    } else {
      const academicYear = timetableProfile ? timetableProfile.entrance + Number(attempt.term[0]) - 1 : undefined;
      addCandidates(attempt.term, academicYear, enrollmentEligibility(state.enrollments, course.id, attempt.term));
    }
  }
  for (const draft of draftsBySubject.get(course.id) ?? []) add(draft.lecture, draft.term);
  if (!choices.size && offered.length) addCandidates(course.stdTerm, undefined);
  return [...choices.values()];
}

function renderSyllabusChoices(course, choices) {
  syllabusTitle.textContent = `${course.name}のシラバス`;
  syllabusChoices.replaceChildren();
  if (!choices.length) {
    const status = document.createElement("p");
    status.textContent = "講義番号が見つかりませんでした。大学のシラバス検索で科目名を検索してください。";
    syllabusChoices.appendChild(status);
  }
  for (const { lecture, term, url } of choices) {
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const label = document.createElement("strong");
    label.textContent = `${lecture.year}年度・${lecture.code}${term ? `（${TERM_LABEL(term)}）` : ""}`;
    const details = document.createElement("small");
    details.textContent = lectureDetails(lecture);
    link.append(label, details);
    syllabusChoices.appendChild(link);
  }
  const search = document.createElement("a");
  search.className = "syllabus-search";
  search.href = SYLLABUS_SEARCH_URL;
  search.target = "_blank";
  search.rel = "noopener noreferrer";
  search.textContent = "大学のシラバス検索を開く";
  syllabusChoices.appendChild(search);
}

async function openSyllabus(course) {
  let choices = syllabusOptions(course);
  if (timetableProfile && choices.length === 1) {
    window.open(choices[0].url, "_blank", "noopener,noreferrer");
    return;
  }
  // 講義情報の取得前に押されたときも、ブラウザのポップアップ制限に頼らず選べるようにする。
  syllabusTitle.textContent = `${course.name}のシラバス`;
  syllabusChoices.textContent = "講義情報を確認しています…";
  syllabusDialog.showModal();
  if (!timetableProfile) {
    const data = await timetableInfo;
    if (!syllabusDialog.open) return;
    if (data && !timetableProfile) showTimetableInfo(...data);
    choices = syllabusOptions(course);
  }
  renderSyllabusChoices(course, choices);
}

function timetableTags(c, attempts) {
  const saved = attempts.flatMap(({ lectureCode, lectureYear, noticeSchedule, term, score }) => {
    if (noticeSchedule) {
      const lecture = lecturesByCode.get(lectureKey(noticeSchedule.year, noticeSchedule.code));
      const teacher = lecture?.subjectId === c.id ? lecture.teacher : null;
      return [`${TERM_LABEL(term)}：${lectureDetails({ ...noticeSchedule, teacher })}`];
    }
    const lecture = lecturesByCode.get(lectureKey(lectureYear, lectureCode));
    if (lecture?.subjectId !== c.id) {
      if (score != null || lectureCode || !timetableProfile) return [];
      const inferred = inferPlannedLecture(lectureCatalog, timetableProfile, state.enrollments, c.id, term);
      return inferred?.slots.length ? [`${TERM_LABEL(term)}：${lectureDetails(inferred)} ／ 講義候補`] : [];
    }
    const details = lectureDetails(lecture);
    return details ? [`${TERM_LABEL(term)}：${details}`] : [];
  });
  const drafts = (draftsBySubject.get(c.id) ?? [])
    .filter(({ term }) => !attempts.some((attempt) => attempt.term === term))
    .map(({ term, lecture }) => [`時間割の下書き ${TERM_LABEL(term)}`, lectureDetails(lecture)].filter(Boolean).join("："));
  return [...saved, ...drafts].map((label) => `<span class="tag std">${esc(label)}</span>`).join("");
}

// 学期のプルダウンの中身（どの行も同じ）
const termOptions =
  `<option value="">未登録</option>` + TERMS.map((t) => `<option value="${t}">${TERM_LABEL(t)}</option>`).join("");

// 1 回分の入力欄（学期・点数・状態）。a が null なら、まだ登録していない空の欄
function attemptHtml(c, a, i, attempts) {
  const st = attemptStatus(a);
  const failed = a?.score != null && a.score < PASS;
  const eligibility = a ? enrollmentEligibility(attempts, c.id, a.term) : "first";
  const label = eligibility === "retake" ? "再履修" : eligibility === "first" ? "初回" : "";
  const no = attempts.length > 1 && label ? `<span class="attempt-no">${label}</span>` : "";

  return `<div class="attempt ${st.key}" data-i="${i}">
      ${no}
      <select class="term-sel" data-i="${i}" aria-label="${esc(c.name)}の履修学期（${i + 1}回目）"${failed ? ' title="後の学期を選ぶと、不合格の記録を残して再履修予定を追加します"' : ""}>${termOptions}</select>
      <input class="score" type="number" min="0" max="100" step="1" inputmode="numeric" data-i="${i}"
        placeholder="点数" aria-label="${esc(c.name)}の点数（${i + 1}回目）" ${a ? "" : "disabled"}
        value="${a && a.score != null ? a.score : ""}">
      <span class="status">${st.label}</span>
    </div>`;
}

// 科目 1 行（科目名・タグ・回ごとの入力欄・再履修ボタン）
function rowHtml(c) {
  const mine = attemptsOf(c.id);
  const s = rowSummary(mine);
  const attempts = mine.length ? mine : [null];

  return `<div class="course ${s.status.key}" data-id="${c.id}">
    <div class="course-main">
      <button type="button" class="name syllabus-name" data-syllabus="${c.id}" title="シラバスを開く">${esc(c.name)}</button>
      <div class="tags">${tagsHtml(c)}${timetableTags(c, mine)}</div>
    </div>
    <div class="course-input">
      ${attempts.map((a, i) => attemptHtml(c, a, i, mine)).join("")}
      ${s.canRetake ? `<button class="retake-btn" data-retake="${c.id}">＋ 再履修を追加</button>` : ""}
    </div>
  </div>`;
}

// ==== 描く ====

// innerHTML のあとで、プルダウンに選んである学期を入れる
function fillSelects(row) {
  const attempts = attemptsOf(idOf(row));
  row.querySelectorAll(".term-sel").forEach((sel) => {
    sel.value = attempts[Number(sel.dataset.i)]?.term || "";
  });
}

// 科目名は表記揺れをそろえて部分一致、学年や区分は意味の一致で検索する。
const searchText = (value) => value.normalize("NFKC").toLowerCase()
  .replace(/[ァ-ヶ]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x60))
  .replace(/・/g, "");

const numberReadings = new Map([
  ["一", 1], ["いち", 1], ["二", 2], ["に", 2], ["三", 3], ["さん", 3],
  ["四", 4], ["よ", 4], ["よん", 4], ["し", 4], ["五", 5], ["ご", 5],
  ["六", 6], ["ろく", 6], ["七", 7], ["なな", 7], ["しち", 7],
  ["八", 8], ["はち", 8], ["九", 9], ["きゅう", 9], ["十", 10], ["じゅう", 10],
]);
const readNumber = (value) => /^\d+$/.test(value) ? Number(value) : numberReadings.get(value);
const semesterReadings = new Map([
  ["前", "前"], ["前期", "前"], ["ぜんき", "前"],
  ["後", "後"], ["後期", "後"], ["こうき", "後"],
]);
const kindReadings = new Map([
  ["必修", "必修"], ["ひっしゅう", "必修"], ["必修科目", "必修"], ["ひっしゅうかもく", "必修"],
  ["選必", "選必"], ["せんひつ", "選必"], ["選択必修", "選必"], ["せんたくひっしゅう", "選必"],
  ["選択必修科目", "選必"], ["せんたくひっしゅうかもく", "選必"],
  ["選択", "選択"], ["せんたく", "選択"], ["選択科目", "選択"], ["せんたくかもく", "選択"],
  ["自由", "自由"], ["じゆう", "自由"], ["自由科目", "自由"], ["じゆうかもく", "自由"],
]);
const programReadings = new Map([
  ["ぴーしー", "pc"], ["ふぃじかるこんぴゅーてぃんぐ", "pc"],
  ["でぃーいー", "de"], ["でーたえんじにありんぐ", "de"],
  ["えいちえむ", "hm"], ["ひゅーまんめでぃあ", "hm"],
  ["えぬえす", "ns"], ["ねっとわーくしすてむ", "ns"],
]);

function searchCondition(term) {
  const yearMatch = term.match(/^(.+?)(?:年次|ねんじ|年生|ねんせい|年|ねん)(.*)$/);
  const shortTerm = !yearMatch && term.match(/^(.+?)(前期|後期|ぜんき|こうき|前|後)$/);
  const academic = yearMatch || shortTerm;
  if (academic) {
    const year = readNumber(academic[1]);
    const half = semesterReadings.get(academic[2]);
    if (year !== undefined && (!academic[2] || half)) {
      return (course) => Number(course.stdTerm?.[0]) === year && (!half || course.stdTerm[1] === half);
    }
  }
  if (semesterReadings.has(term)) return (course) => course.stdTerm?.[1] === semesterReadings.get(term);
  if (kindReadings.has(term)) return (course) => course.kind === kindReadings.get(term);
  const units = term.match(/^(.+?)(?:単位|たんい)$/);
  if (units && readNumber(units[1]) !== undefined) return (course) => course.credits === readNumber(units[1]);
  const program = term.match(/^(.+?)([◎○※必])?$/);
  const programId = programReadings.get(program[1]) ?? program[1];
  if (["pc", "de", "hm", "ns"].includes(programId)) {
    return (course) => {
      const mark = course.marks[programId.toUpperCase()];
      return Boolean(mark) && (!program[2] || mark === program[2]);
    };
  }
  // 科目名末尾のⅠ・Ⅱなどは数字と同じ扱いにし、ⅠでⅡやⅢが出ないようにする。
  const courseNumber = (value) => {
    const match = value.match(/^(.*[^\x00-\x7f])(iv|iii|ii|i|v|[1-5])$/);
    if (!match) return null;
    const numbers = { i: 1, ii: 2, iii: 3, iv: 4, v: 5 };
    return { name: match[1], number: numbers[match[2]] ?? Number(match[2]) };
  };
  const numbered = courseNumber(term);
  if (numbered) {
    return (course) => {
      const name = courseNumber(searchText(course.name));
      return name?.number === numbered.number && name.name.includes(numbered.name);
    };
  }
  return (course, fields) => fields.some((field) => field.includes(term));
}

// 一覧の見出し：科目の部門。/api/subjects は部門を返さないので、系から決める
// （系が無いのは総合基礎部門、「専門他」は他学部、それ以外の系は専門教育部門。scripts/data/course.json の dept と同じ分け方）
const headingOf = (course) => {
  if (!course.group) return "総合基礎部門";
  return course.group === "専門他" ? "他学部" : "専門教育部門";
};

// 科目が検索語にすべて当てはまるか（科目名・部門・系・区分・標準学期・プログラム指定と、「2単位」のような単位数で探す）
function matchesSearch(course, conditions) {
  if (!conditions.length) return true;
  const marks = Object.entries(course.marks)
    .filter(([, mark]) => mark)
    .map(([program, mark]) => program + mark);
  const fields = [
    course.name, headingOf(course), course.group, course.kind,
    course.kind === "選必" ? "選択必修" : "",
    course.stdTerm, course.stdTerm && TERM_LABEL(course.stdTerm), ...marks,
  ].filter(Boolean).map(searchText);
  return conditions.every((condition) => condition(course, fields));
}

// 一覧全体を描く（検索語で絞り込み、部門ごとに見出しを付けて並べる。見出しの順は科目の並び順のまま）
function renderList() {
  const conditions = searchText(courseSearch.value).split(/\s+/).filter(Boolean).map(searchCondition);
  const groups = new Map();
  for (const c of state.subjects) {
    if ((selectedYear && c.stdTerm?.[0] !== selectedYear) || !matchesSearch(c, conditions)) continue;
    const heading = headingOf(c);
    if (!groups.has(heading)) groups.set(heading, []);
    groups.get(heading).push(c);
  }
  const html = [];
  for (const [heading, courses] of groups) {
    html.push(`<h2 class="group-head">${esc(heading)}</h2>`);
    for (const course of courses) html.push(rowHtml(course));
  }
  list.innerHTML = html.join("") || `<p class="empty">該当する科目がありません</p>`;
  list.querySelectorAll(".course").forEach(fillSelects);
}

// 1 科目だけ描き直し、入力中の欄にフォーカスを戻す（全体を作り直すと遅く、カーソルも外れるため）
function updateRow(id) {
  const row = list.querySelector(`.course[data-id="${id}"]`);
  if (row) {
    const f = document.activeElement;
    const focus = row.contains(f) && f.dataset.i != null ? { cls: f.classList[0], i: f.dataset.i } : null;

    const tmp = document.createElement("div");
    tmp.innerHTML = rowHtml(byId.get(id));
    const fresh = tmp.firstElementChild;
    row.replaceWith(fresh);
    fillSelects(fresh);

    if (focus) fresh.querySelector(`.${focus.cls}[data-i="${focus.i}"]`)?.focus();
  }
}

// ==== 操作 ====
list.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-syllabus]");
  if (!button) return;
  const course = byId.get(Number(button.dataset.syllabus));
  if (course) openSyllabus(course);
});
courseSearch.addEventListener("input", renderList);
yearFilters.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-year]");
  if (!button) return;
  selectedYear = button.dataset.year;
  for (const option of yearFilters.querySelectorAll("button[data-year]")) {
    option.setAttribute("aria-pressed", String(option === button));
  }
  renderList();
});

// 履修が変わったことを知らせる（メニューの卒業要件カード requirements-card.js が受け取って描き直す）
const enrollmentsChanged = () => window.dispatchEvent(new Event("enrollments-changed"));

const undoButton = $("listUndo");
const redoButton = $("listRedo");
const undoStack = [];
const redoStack = [];
let saving = false;

function updateHistoryButtons() {
  undoButton.disabled = saving || !undoStack.length;
  redoButton.disabled = saving || !redoStack.length;
}

async function apply(id, before, after, onSuccess, infer = false) {
  if (saving) {
    updateRow(id);
    return false;
  }
  saving = true;
  updateHistoryButtons();
  try {
    // 他の画面やPDF取込で変わった記録を、古い履歴で上書きしない。
    state.enrollments = await Api.getEnrollments();
    const records = attemptsOf(id);
    const current = before && records.find((entry) => entry.term === before.term);
    if ((before && (!current || current.score !== before.score || current.lectureCode !== before.lectureCode || current.lectureYear !== before.lectureYear || JSON.stringify(current.noticeSchedule ?? null) !== JSON.stringify(before.noticeSchedule ?? null)))
        || (after && after.term !== before?.term && records.some((entry) => entry.term === after.term))) {
      showToast("履修記録が変更されています。現在の記録を確認してください。");
      return false;
    }

    let updated;
    if (after) {
      let automatic = false;
      if (infer && after.score == null && !after.lectureCode && !after.noticeSchedule) {
        const context = await timetableInfo;
        const candidate = context && inferPlannedLecture(context[1], context[0], state.enrollments, id, after.term)?.lecture;
        if (candidate) {
          after = { ...after, lectureCode: candidate.code, lectureYear: candidate.year };
          automatic = true;
        }
      }
      const save = () => before && before.term !== after.term
        ? Api.moveEnrollment(id, before.term, { to: after.term, lectureCode: after.lectureCode, lectureYear: after.lectureYear, noticeSchedule: after.noticeSchedule ?? null })
        : Api.putEnrollment(id, after.term, { score: after.score, lectureCode: after.lectureCode, lectureYear: after.lectureYear, noticeSchedule: after.noticeSchedule ?? null });
      try {
        updated = await save();
      } catch (error) {
        // 自動選択が他の授業と重なる場合も、履修リストの予定は保持する。
        if (!automatic || error.status !== 409) throw error;
        after = { ...after, lectureCode: null, lectureYear: null };
        updated = await save();
        showToast(`履修予定を追加しました。${error.message}`);
      }
    } else {
      await Api.deleteEnrollment(id, before.term);
    }
    state.enrollments = state.enrollments.filter((entry) => entry.subjectId !== id || entry.term !== before?.term);
    if (updated) state.enrollments.push(updated);
    onSuccess(updated ?? null);
    enrollmentsChanged();
    return true;
  } catch (e) {
    showToast(e.status === 409 ? e.message : `保存できませんでした：${e.message}`);
    return false;
  } finally {
    saving = false;
    updateRow(id);
    updateHistoryButtons();
  }
}

function editRecord(id, before, after, infer = false) {
  return apply(id, before, after, (saved) => {
    undoStack.push({ id, before, after: saved });
    redoStack.length = 0;
  }, infer);
}

function addPlanned(id, term) {
  return editRecord(id, null, { term, score: null, lectureCode: null, lectureYear: null }, true);
}

function replay(from, to, reverse) {
  const change = from.at(-1);
  if (!change) return;
  const { id, before, after } = change;
  apply(id, reverse ? after : before, reverse ? before : after, () => {
    from.pop();
    to.push(change);
  });
}

undoButton.addEventListener("click", () => replay(undoStack, redoStack, true));
redoButton.addEventListener("click", () => replay(redoStack, undoStack, false));

document.addEventListener("keydown", (event) => {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey === event.metaKey) return;
  if (event.target.closest?.("input, textarea") || event.target.isContentEditable
      || document.querySelector("dialog[open]")) return;
  const key = event.key.toLowerCase();
  const button = key === "z" ? (event.shiftKey ? redoButton : undoButton)
    : key === "y" && event.ctrlKey && !event.shiftKey ? redoButton : null;
  if (!button || button.disabled) return;
  event.preventDefault();
  button.click();
});

// 学期・点数を変えた
list.addEventListener("change", (e) => {
  const row = e.target.closest(".course");
  if (!row || e.target.dataset.i == null) return;
  const id = idOf(row);
  const i = Number(e.target.dataset.i);
  const attempts = attemptsOf(id);
  const a = attempts[i]; // 変える回（まだ登録していなければ undefined）

  if (e.target.classList.contains("term-sel")) {
    const term = e.target.value;
    if (!term) {
      // 「未登録」に戻した：その回を消す
      if (a) editRecord(id, a, null);
    } else if (!a) {
      // 新しい履修予定は、クラス・学期から講義を絞り込む。
      addPlanned(id, term);
    } else if (a.score != null && a.score < PASS && termIndex(term) > termIndex(a.term)) {
      e.target.value = a.term;
      if (attempts.some((entry) => entry.term === term)) {
        showToast("選んだ学期にはすでに履修記録があります。");
        return;
      }
      // 元の成績はその学期に残し、再履修は別の学期に追加する。
      addPlanned(id, term);
    } else {
      // 学期を変えた：前の学期の講義は新しい学期では使えないので、講義は決まっていない状態に戻す
      // （移す先にもう同じ科目の回があれば 409）
      editRecord(id, a, { ...a, term, lectureCode: null, lectureYear: null, noticeSchedule: null }, a.score == null);
    }
  } else if (e.target.classList.contains("score")) {
    if (!a) return;
    // 点数だけ変える：時間割で選んだ講義はそのまま送り返す（消さないように）
    const score = cleanScore(e.target.value.trim());
    if (score !== a.score) editRecord(id, a, { ...a, score });
    else e.target.value = score ?? "";
  }
});

// 点数欄で Enter を押したら確定する
list.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.classList.contains("score")) e.target.blur();
});

// 再履修を足す（最後の回の次の学期に、予定として入れる）
list.addEventListener("click", async (e) => {
  const retake = e.target.closest("[data-retake]");
  if (!retake) return;
  const id = idOf(retake);
  const attempts = attemptsOf(id);
  const next = TERMS[termIndex(attempts[attempts.length - 1].term) + 1];
  if (!next) {
    showToast("4年後期より後には入れられません");
    return;
  }
  if (!await addPlanned(id, next)) return;
  list.querySelector(`.course[data-id="${id}"] .term-sel[data-i="${attempts.length}"]`)?.focus();
});

setupPdfImport({
  // PDF を取り込んだあと：履修を読み直して一覧を描き直す
  async refresh() {
    state.enrollments = await Api.getEnrollments();
    undoStack.length = 0;
    redoStack.length = 0;
    updateHistoryButtons();
    renderList();
  },
  notify: showToast,
});

// ==== 最初に描く ====
renderList();
timetableInfo.then((data) => {
  if (!data) return;
  showTimetableInfo(...data);
  for (const id of new Set([...draftsBySubject.keys(), ...state.enrollments.map(({ subjectId }) => subjectId)])) {
    updateRow(id);
  }
});
