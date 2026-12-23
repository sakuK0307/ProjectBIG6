import { Api, getJudgmentInput } from "../js/api.js";
import { annualGpa } from "../js/judge.js";
import { setupPdfImport } from "../js/pdf-import-ui.js";
import {
  ENGLISH_GROUP_LABELS, PASS, TERMS, TERM_LABEL, enrollmentEligibility, inferPlannedLecture, lectureKey, lectureMatchesProfile, lectureSlots,
  readPagePreference, syllabusUrl, timetableDraftKey, writePagePreference,
} from "../js/utils.js";
import { loadRequirements, updateSavedRequirements } from "./graduation-requirements.js";

const timetable = document.getElementById("timetable");

const days = ["月", "火", "水", "木", "金", "土"];
const periods = [1, 2, 3, 4, 5, 6];
const annualCreditLimit = 49;
const gpaThreshold = 3.5;
const enrollmentLabels = { passed: "合格", failed: "不合格", planned: "履修予定" };

const slotKey = ({ day, period }) => `${day}:${period}`;
const slotLabel = ({ day, period }) => `${day}曜${period}限`;

if (timetable) {
  const picker = document.getElementById("course-picker");
  const pickerTitle = document.getElementById("course-picker-title");
  const options = document.getElementById("course-options");
  const closeButton = document.getElementById("close-course-picker");
  const bottomPanel = window.matchMedia("(max-width: 768px), (pointer: coarse)");
  const termSelect = document.getElementById("draft-term");
  const classSelect = document.getElementById("draft-class");
  const clearDraft = document.getElementById("draft-clear");
  const undoDraft = document.getElementById("draft-undo");
  const redoDraft = document.getElementById("draft-redo");
  const storageStatus = document.getElementById("draft-storage-status");
  const status = document.getElementById("timetable-status");
  const annualCredits = document.getElementById("draft-annual-credits");
  const courses = new Map();
  const catalogYears = new Set();
  let lectureCatalog = [];
  const candidatesBySlot = new Map();
  const savedBySlot = new Map();
  const drafts = new Map(TERMS.map((term) => [term, new Map()]));
  const historyByTerm = new Map(TERMS.map((term) => [term, { undo: [], redo: [] }]));
  const cells = new Map();
  let profile;
  let creditsBySubject;
  let subjectsById;
  let rules;
  let enrollments = [];
  let draftBySlot;
  let selectedCell;
  let draftStorageKey;
  const judgmentInput = getJudgmentInput();
  loadRequirements(judgmentInput);

  for (const term of TERMS) {
    termSelect.add(new Option(TERM_LABEL(term), term));
  }

  for (const day of ["時限", ...days]) {
    const cell = document.createElement("div");
    cell.className = "cell timetable-heading";
    cell.textContent = day;
    timetable.appendChild(cell);
  }

  for (const period of periods) {
    const periodCell = document.createElement("div");
    periodCell.className = "cell timetable-heading";
    periodCell.textContent = `${period}限`;
    timetable.appendChild(periodCell);

    for (const day of days) {
      const key = slotKey({ day, period });
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "cell empty";
      cell.disabled = true;
      cell.dataset.day = day;
      cell.dataset.period = String(period);
      cell.setAttribute("aria-label", slotLabel({ day, period }));
      cell.setAttribute("aria-controls", picker.id);
      cell.setAttribute("aria-expanded", "false");
      cells.set(key, cell);

      timetable.appendChild(cell);
    }
  }

  function renderAnnualCredits(year) {
    const subjectsByTerm = new Map(
      TERMS.filter((term) => Number(term[0]) === year).map((term) => [term, new Set()]),
    );
    for (const { subjectId, term, score } of enrollments) {
      if (score == null || score >= PASS) subjectsByTerm.get(term)?.add(subjectId);
    }
    for (const [term, subjects] of subjectsByTerm) {
      for (const id of drafts.get(term).values()) subjects.add(courses.get(id).subjectId);
    }
    const units = [...subjectsByTerm.values()].flatMap((subjects) => [...subjects])
      .reduce((total, subjectId) => total + (creditsBySubject.get(subjectId) ?? 0), 0);
    const previousGpa = annualGpa(enrollments, creditsBySubject, rules, year - 1);
    const label = `${year}年次の修得・予定・下書き（前期＋後期）`;
    if (previousGpa > gpaThreshold) {
      annualCredits.textContent = `${label} ${units} 単位。前年度 GPA ${previousGpa.toFixed(2)}（3.5 超）のため、49 単位の上限は適用されません。`;
      return;
    }

    const remaining = annualCreditLimit - units;
    const gpaLabel = year === 1 ? "初年度" : previousGpa == null ? "前年度 GPA 未算出" : `前年度 GPA ${previousGpa.toFixed(2)}`;
    if (remaining < 0) {
      const total = document.createElement("strong");
      const excess = document.createElement("strong");
      total.textContent = String(units);
      excess.textContent = String(-remaining);
      annualCredits.replaceChildren(
        `${label} `, total, ` / ${annualCreditLimit} 単位（`, excess, ` 単位超過、${gpaLabel}）`,
      );
      return;
    }
    annualCredits.textContent = `${label} ${units} / ${annualCreditLimit} 単位（残り ${remaining} 単位、${gpaLabel}）`;
  }

  function enrollmentFor(term, subjectId, records = enrollments) {
    return records.find((entry) => entry.term === term && entry.subjectId === subjectId);
  }

  function choicesBySubject(draft) {
    return new Map([...draft.values()].map((id) => [courses.get(id).subjectId, id]));
  }

  function recordSnapshot(record) {
    return record ? { score: record.score, lectureCode: record.lectureCode, lectureYear: record.lectureYear,
      ...(record.noticeSchedule ? { noticeSchedule: record.noticeSchedule } : {}) } : null;
  }

  function sameRecord(a, b) {
    return a === b || Boolean(a && b && a.score === b.score && a.lectureCode === b.lectureCode && a.lectureYear === b.lectureYear && JSON.stringify(a.noticeSchedule ?? null) === JSON.stringify(b.noticeSchedule ?? null));
  }

  function weeksOverlap(a, b) {
    return !a.biweekly || !b.biweekly || a.biweekly === b.biweekly;
  }

  function draftCoursesAt(draft, key) {
    const ids = new Set([draft.get(`${key}:A`), draft.get(`${key}:B`)]);
    return [...ids].filter(Boolean).map((id) => courses.get(id));
  }

  function placeDraft(draft, course) {
    // 毎週の講義は両方の週を使い、隔週の講義は指定された週だけを使う。
    const weeks = course.biweekly ? [course.biweekly] : ["A", "B"];
    const keys = course.schedules.flatMap((slot) => weeks.map((week) => `${slotKey(slot)}:${week}`));
    if (keys.some((key) => draft.has(key))) return false;
    for (const key of keys) draft.set(key, course.id);
    return true;
  }

  function academicYear(term) {
    return profile.entrance + Number(term[0]) - 1;
  }

  function catalogYearFor(term) {
    const year = academicYear(term);
    return catalogYears.has(year) ? year : Math.max(...catalogYears);
  }

  function canDraft(course, term) {
    if (!course?.terms.some(([grade, half]) => grade <= term[0] && half === term[1])) return false;
    const record = enrollmentFor(term, course.subjectId);
    if (record?.noticeSchedule) return false;
    if (record?.lectureCode && ![...drafts.get(term).values()].includes(lectureKey(record.lectureYear, record.lectureCode))) return false;
    const eligibility = enrollmentEligibility(enrollments, course.subjectId, term);
    return (record || (eligibility !== "earned" && eligibility !== "pending"))
      && (!course.isRetake || eligibility === "retake");
  }

  function showStorageStatus(message) {
    storageStatus.textContent = message;
    storageStatus.hidden = !message;
  }

  function restoreSavedDrafts() {
    for (const { term, subjectId, score, lectureCode, lectureYear } of enrollments) {
      const course = courses.get(lectureKey(lectureYear, lectureCode));
      if (score == null && course?.subjectId === subjectId) placeDraft(drafts.get(term), course);
    }
  }

  function restoreDrafts() {
    for (const draft of drafts.values()) draft.clear();
    restoreSavedDrafts();
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(draftStorageKey));
    } catch {
      showStorageStatus("保存した下書きを読み込めませんでした。");
      return;
    }

    // 以前のブラウザ保存も読み込み、DBの講義を優先する。
    const restoredSubjects = new Set([...drafts.values()].flatMap((draft) => [...choicesBySubject(draft).keys()]));
    for (const [term, draft] of drafts) {
      if (!Array.isArray(saved?.[term])) continue;
      for (const id of saved[term]) {
        // 旧保存形式は、講義コードが全年度で一意の場合だけ復元する。
        const legacy = typeof id === "string" && !id.includes(":") ? [...courses.values()].filter((course) => course.code === id) : [];
        const course = courses.get(id) ?? (legacy.length === 1 ? legacy[0] : undefined);
        if (!course || restoredSubjects.has(course.subjectId) || !canDraft(course, term)) continue;
        if (placeDraft(draft, course)) restoredSubjects.add(course.subjectId);
      }
    }
  }

  function discardUnavailableDrafts(previousEnrollments) {
    let changed = false;
    for (const [term, draft] of drafts) {
      const history = historyByTerm.get(term);
      const unavailable = (id) => {
        const course = courses.get(id);
        if (!canDraft(course, term)) return true;
        const record = enrollmentFor(term, course.subjectId);
        const before = enrollmentFor(term, course.subjectId, previousEnrollments);
        const scoreChanged = record?.score != null && record.score !== before?.score;
        const recordKey = lectureKey(record?.lectureYear, record?.lectureCode);
        const beforeKey = lectureKey(before?.lectureYear, before?.lectureCode);
        const lectureChanged = recordKey !== beforeKey && recordKey !== id;
        return scoreChanged || lectureChanged;
      };
      // 成績取込で置き換わった下書きを、Undoで復活させない。
      if ([...history.undo, ...history.redo].some(({ draft: snapshot }) => [...snapshot.values()].some(unavailable))) {
        history.undo.length = 0;
        history.redo.length = 0;
      }
      for (const [key, id] of draft) {
        if (!unavailable(id)) continue;
        draft.delete(key);
        changed = true;
      }
    }
    if (changed) saveBrowserDrafts();
  }

  function saveBrowserDrafts() {
    const saved = Object.fromEntries([...drafts].map(([term, draft]) => [
      term,
      [...choicesBySubject(draft)]
        .filter(([subjectId]) => enrollmentFor(term, subjectId)?.lectureCode == null)
        .map(([, id]) => id),
    ]).filter(([, ids]) => ids.length));
    try {
      localStorage.setItem(draftStorageKey, JSON.stringify(saved));
      showStorageStatus("");
    } catch {
      showStorageStatus("下書きをこのブラウザに保存できませんでした。");
    }
  }

  async function applyDraftChange(next, { historySource } = {}) {
    if (termSelect.disabled) return;
    const term = termSelect.value;
    const previous = draftBySlot;
    const before = choicesBySubject(previous);
    const after = choicesBySubject(next);
    const changedSubjects = [...new Set([...before.keys(), ...after.keys()])]
      .filter((subjectId) => before.get(subjectId) !== after.get(subjectId));
    if (!changedSubjects.length) return;

    const history = historyByTerm.get(term);
    const historyEntry = historySource && history[historySource].at(-1);
    const previousEnrollments = enrollments;
    // 講義変更前の履修記録も保存し、Undoで開講未定の予定を元に戻せるようにする。
    const changes = historyEntry?.changes ?? changedSubjects.map((subjectId) => {
      const record = recordSnapshot(enrollmentFor(term, subjectId));
      const course = courses.get(after.get(subjectId));
      const nextRecord = !course && record?.score == null
        ? null : { score: record?.score ?? null, lectureCode: course?.code ?? null, lectureYear: course?.year ?? null };
      return { subjectId, before: record, after: nextRecord };
    });
    setFiltersDisabled(true);
    status.textContent = "講義の選択を保存中…";
    try {
      enrollments = await Api.getEnrollments();
      if (changes.some(({ subjectId, before }) => !sameRecord(before, recordSnapshot(enrollmentFor(term, subjectId))))) {
        const error = new Error("履修記録が更新されています。時間割を確認してもう一度操作してください。");
        error.status = 409;
        throw error;
      }

      const saved = await Api.changeDraft(term, changes);
      const changedIds = new Set(changes.map(({ subjectId }) => subjectId));
      enrollments = enrollments.filter(({ subjectId, term: entryTerm }) => entryTerm !== term || !changedIds.has(subjectId));
      enrollments.push(...saved);
      const inverse = changes.map(({ subjectId, before, after }) => ({ subjectId, before: after, after: before }));
      const entry = { draft: previous, changes: inverse };
      if (historySource) {
        const target = historySource === "undo" ? "redo" : "undo";
        history[historySource].pop();
        history[target].push(entry);
      } else {
        history.undo.push(entry);
        history.redo.length = 0;
      }
      drafts.set(term, next);
      saveBrowserDrafts();
      renderTerm();
      updateSavedRequirements(enrollments);
    } catch (error) {
      // 応答が途切れた場合も、実際にDBに保存された内容を読み直す。
      try {
        const latest = await Api.getEnrollments();
        const recordsChanged = latest.length !== previousEnrollments.length || latest.some((record) =>
          !sameRecord(recordSnapshot(record), recordSnapshot(enrollmentFor(record.term, record.subjectId, previousEnrollments))));
        const historyChanged = changes.some(({ subjectId, before }) =>
          !sameRecord(before, recordSnapshot(enrollmentFor(term, subjectId, latest))));
        if (recordsChanged || historyChanged) {
          history.undo.length = history.redo.length = 0;
          enrollments = latest;
          restoreDrafts();
        } else {
          enrollments = latest;
        }
      } catch {
        // 再取得できないときは現在の表示を保持する。
      }
      renderTerm();
      updateSavedRequirements(enrollments);
      status.textContent = `講義の選択を保存できませんでした。${error.message}`;
    } finally {
      setFiltersDisabled(false);
    }
  }

  async function restoreHistory(from) {
    const next = historyByTerm.get(termSelect.value)[from].at(-1);
    if (next) {
      await applyDraftChange(next.draft, { historySource: from });
    }
  }

  function renderTerm() {
    if (selectedCell) closePicker(false);
    const term = termSelect.value;
    const className = profile.className ?? "";
    classSelect.value = className;
    draftBySlot = drafts.get(term);
    const { undo, redo } = historyByTerm.get(term);
    clearDraft.disabled = !draftBySlot.size;
    undoDraft.disabled = !undo.length;
    redoDraft.disabled = !redo.length;
    candidatesBySlot.clear();
    savedBySlot.clear();

    // 保存済みの履修記録は、クラスの候補フィルターに関係なく開講コードの時間枠に出す。
    for (const entry of enrollments) {
      if (entry.term !== term) continue;
      const notice = entry.noticeSchedule;
      let course = notice ? {
        id: `notice:${entry.subjectId}:${term}`, subjectId: entry.subjectId,
        name: subjectsById.get(entry.subjectId)?.name ?? notice.code, year: notice.year,
        schedules: notice.slots.filter((slot) => cells.has(slotKey(slot))),
      } : courses.get(lectureKey(entry.lectureYear, entry.lectureCode));
      if (!course && !notice && entry.lectureCode == null && entry.score == null) {
        const inferred = inferPlannedLecture(lectureCatalog, profile, enrollments, entry.subjectId, term);
        if (inferred?.slots.length) {
          course = { id: `inferred:${entry.subjectId}:${term}`, subjectId: entry.subjectId,
            name: subjectsById.get(entry.subjectId)?.name ?? "", year: inferred.year,
            schedules: inferred.slots.filter((slot) => cells.has(slotKey(slot))), biweekly: inferred.biweekly, inferred: true };
        }
      }
      if (!course || course.subjectId !== entry.subjectId) continue;
      for (const schedule of course.schedules) {
        const key = slotKey(schedule);
        if (!savedBySlot.has(key)) savedBySlot.set(key, []);
        savedBySlot.get(key).push({ course, label: course.inferred ? "履修予定・講義候補" : enrollmentLabels[entry.status] });
      }
    }

    const catalogYear = catalogYearFor(term);
    for (const course of courses.values()) {
      if (course.year !== catalogYear || !canDraft(course, term)) continue;
      if (!lectureMatchesProfile(course, profile)) continue;
      for (const schedule of course.schedules) {
        const key = slotKey(schedule);
        if (!candidatesBySlot.has(key)) candidatesBySlot.set(key, []);
        candidatesBySlot.get(key).push(course);
      }
    }

    for (const [key, cell] of cells) {
      const current = draftCoursesAt(draftBySlot, key);
      const saved = savedBySlot.get(key) ?? [];
      const label = slotLabel(cell.dataset);
      cell.disabled = !current.length && !(candidatesBySlot.get(key) ?? []).some((candidate) =>
        saved.every(({ course }) => !weeksOverlap(candidate, course) || (course.inferred && course.subjectId === candidate.subjectId)));
      const names = saved.map(({ course, label }) => {
        const detail = [course.year !== academicYear(term) && `${course.year}年度`, course.biweekly && `隔週${course.biweekly}`, label].filter(Boolean).join("・");
        return detail ? `${course.name}（${detail}）` : course.name;
      });
      for (const course of current) {
        if (!saved.some((entry) => entry.course === course)) names.push(course.biweekly ? `${course.name}（隔週${course.biweekly}）` : course.name);
      }
      cell.textContent = names.join("\n");
      cell.classList.toggle("enrolled", saved.length > 0);
      cell.classList.toggle("registered", current.length > 0);
      cell.classList.toggle("empty", !current.length && !saved.length);
      const action = current.length ? "講義候補を開く" : cell.disabled ? "講義候補なし" : "講義を追加";
      const description = [...names, action].join("、");
      cell.setAttribute("aria-label", `${label} ${description}`);
    }
    const year = academicYear(term);
    const hasNotice = enrollments.some((entry) => entry.term === term && entry.noticeSchedule?.year === year);
    if (Number.isFinite(catalogYear) && catalogYear !== year && candidatesBySlot.size) {
      status.textContent = hasNotice
        ? `${year}年度の通知書の時間割を表示しています。追加候補には${catalogYear}年度の講義を使用しています。`
        : `${year}年度の講義候補データが未登録のため、${catalogYear}年度の講義を候補に表示しています。`;
    } else {
      status.textContent = candidatesBySlot.size || savedBySlot.size || draftBySlot.size
        ? "" : "この学期の時間割に表示できる講義はありません。";
    }
    renderAnnualCredits(Number(term[0]));
  }

  function setFiltersDisabled(disabled) {
    termSelect.disabled = disabled;
    classSelect.disabled = disabled;
    if (disabled) clearDraft.disabled = undoDraft.disabled = redoDraft.disabled = true;
  }

  async function loadTimetable() {
    try {
      const [lectures, input] = await Promise.all([Api.getLectures({ year: "all" }), judgmentInput]);
      profile = input.profile;
      enrollments = input.enrollments;
      creditsBySubject = new Map(input.subjects.map(({ id, credits }) => [id, credits]));
      subjectsById = new Map(input.subjects.map((subject) => [subject.id, subject]));
      rules = input.rules;
      lectureCatalog = lectures;
      for (const lecture of lectures) {
        catalogYears.add(lecture.year);
        const schedules = lectureSlots(lecture).filter((slot) => cells.has(slotKey(slot)));
        if (schedules.length) {
          const id = lectureKey(lecture.year, lecture.code);
          courses.set(id, {
            id,
            code: lecture.code,
            year: lecture.year,
            name: lecture.subjectName,
            subjectId: lecture.subjectId,
            className: lecture.className,
            englishGroup: lecture.englishGroup,
            teacher: lecture.teacher,
            credits: lecture.credits,
            terms: lecture.terms,
            isRetake: lecture.isRetake,
            biweekly: lecture.biweekly,
            schedules,
          });
        }
      }
      draftStorageKey = timetableDraftKey(input.profile);
      restoreDrafts();
      const savedTerm = readPagePreference("timetable-term");
      termSelect.value = TERMS.includes(savedTerm) ? savedTerm : TERMS[0];
      renderTerm();
      setFiltersDisabled(false);
    } catch {
      status.textContent = profile
        ? "講義候補を取得できませんでした。ページを再読み込みしてください。"
        : "履修設定または講義候補を取得できませんでした。ページを再読み込みしてください。";
      annualCredits.textContent = "";
    }
  }

  async function saveClass() {
    if (termSelect.disabled) return;
    const className = classSelect.value || null;
    setFiltersDisabled(true);
    if (selectedCell) closePicker(false);
    status.textContent = "履修設定を保存中…";
    try {
      const current = await Api.getProfile({ fresh: true }); // ほかのタブで変えた設定も反映する
      const saved = await Api.putProfile({ ...current, className });
      if (saved.entrance !== profile.entrance || saved.courseType !== profile.courseType) {
        location.reload();
        return;
      }
      profile = saved;
      renderTerm();
      window.dispatchEvent(new CustomEvent("profile-changed", { detail: profile }));
      if (!status.textContent) status.textContent = "履修設定を保存しました。";
    } catch (error) {
      renderTerm();
      status.textContent = `履修設定を保存できませんでした。 ${error.message}`;
    } finally {
      setFiltersDisabled(false);
    }
  }

  termSelect.addEventListener("change", () => {
    if (termSelect.disabled) return;
    writePagePreference("timetable-term", termSelect.value);
    renderTerm();
  });
  classSelect.addEventListener("change", saveClass);
  undoDraft.addEventListener("click", async () => {
    const wasFocused = document.activeElement === undoDraft;
    await restoreHistory("undo");
    if (wasFocused && undoDraft.disabled) redoDraft.focus({ preventScroll: true });
  });
  redoDraft.addEventListener("click", async () => {
    const wasFocused = document.activeElement === redoDraft;
    await restoreHistory("redo");
    if (wasFocused && redoDraft.disabled) undoDraft.focus({ preventScroll: true });
  });
  clearDraft.addEventListener("click", async () => {
    if (!window.confirm(`${TERM_LABEL(termSelect.value)}の下書きと、対応するリストの履修予定を取り消しますか？`)) return;
    await applyDraftChange(new Map());
    undoDraft.focus({ preventScroll: true });
  });
  const timetableReady = loadTimetable();
  setupPdfImport({
    async refresh() {
      await timetableReady;
      const previousEnrollments = enrollments;
      enrollments = await Api.getEnrollments();
      if (!termSelect.disabled) {
        discardUnavailableDrafts(previousEnrollments);
        restoreSavedDrafts();
        renderTerm();
      }
      updateSavedRequirements(enrollments);
    },
    notify(message) {
      const pdfStatus = document.getElementById("pdfImportStatus");
      pdfStatus.textContent = message;
      pdfStatus.hidden = false;
    },
  });

  function registeredSubjects() {
    const subjects = new Set();
    for (const draft of drafts.values()) {
      for (const id of draft.values()) subjects.add(courses.get(id).subjectId);
    }
    return subjects;
  }

  function selectedSlot() {
    return { day: selectedCell.dataset.day, period: selectedCell.dataset.period };
  }

  function replacedCourses(course, key) {
    const current = draftCoursesAt(draftBySlot, key);
    if (current.includes(course)) return [course];
    return current.filter((entry) => weeksOverlap(course, entry));
  }

  function positionPicker() {
    if (!selectedCell || bottomPanel.matches) return;

    const cell = selectedCell.getBoundingClientRect();
    const gap = 8;
    const right = document.documentElement.clientWidth - picker.offsetWidth - gap;
    const bottom = document.documentElement.clientHeight - picker.offsetHeight - gap;
    const fitsOnRight = cell.right + gap <= right;
    const side = fitsOnRight ? cell.right + gap : cell.left - picker.offsetWidth - gap;
    // セルの右に収まらないときは左を使い、画面内に収める。
    picker.style.setProperty("--picker-left", `${Math.max(gap, Math.min(side, right))}px`);
    picker.style.setProperty("--picker-top", `${Math.max(gap, Math.min(cell.top, bottom))}px`);
    picker.style.setProperty("--picker-enter-side", fitsOnRight ? "-8px" : "8px");
  }

  function closePicker(restoreFocus) {
    const cell = selectedCell;
    picker.hidden = true;
    cell.classList.remove("selected");
    cell.setAttribute("aria-expanded", "false");
    selectedCell = undefined;
    if (restoreFocus) cell.focus({ preventScroll: true });
  }

  timetable.addEventListener("click", (event) => {
    const cell = event.target.closest("button.cell");
    if (!cell || cell.disabled || termSelect.disabled) return;

    if (selectedCell) {
      closePicker(false);
      // 非表示を先に反映し、PCでは別のセルを開くときもアニメーションを再生する。
      if (!bottomPanel.matches) getComputedStyle(picker).display;
    }
    const key = slotKey(cell.dataset);
    const current = draftCoursesAt(draftBySlot, key);
    selectedCell = cell;
    cell.classList.add("selected");
    cell.setAttribute("aria-expanded", "true");
    const slot = selectedSlot();
    const candidates = [...(candidatesBySlot.get(key) ?? [])];
    for (const course of current) {
      if (!candidates.includes(course)) candidates.unshift(course);
    }
    const subjects = registeredSubjects();
    const choices = choicesBySubject(draftBySlot);
    pickerTitle.textContent = `${slotLabel(slot)}の講義`;
    options.replaceChildren();

    for (const course of candidates) {
      const item = document.createElement("li");
      const button = document.createElement("button");
      const registered = current.includes(course);
      const previousId = choices.get(course.subjectId);
      const duplicate = subjects.has(course.subjectId) && !current.some((entry) => entry.subjectId === course.subjectId);
      const replaced = replacedCourses(course, key);
      const overlaps = (other) => other.id !== previousId && !replaced.includes(other) && !(other.inferred && other.subjectId === course.subjectId) && weeksOverlap(course, other);
      const conflicts = replaced.length > 1 || course.schedules.some((schedule) => {
        const key = slotKey(schedule);
        return draftCoursesAt(draftBySlot, key).some(overlaps) || (savedBySlot.get(key) ?? []).some(({ course }) => overlaps(course));
      });
      const name = document.createElement("span");
      const credits = document.createElement("span");
      button.type = "button";
      button.dataset.courseId = course.id;
      button.disabled = !registered && (duplicate || conflicts);
      button.classList.toggle("is-registered", registered);
      name.className = "course-option-name";
      name.textContent = course.name;
      name.title = course.name;
      credits.className = "course-option-credits";
      const classLabel = { A: "Aクラス", B: "Bクラス", AB: "A・B共通" }[course.className];
      const eligibility = enrollmentEligibility(enrollments, course.subjectId, termSelect.value);
      const attemptLabel = eligibility === "retake" ? "再履修" : course.terms.includes(termSelect.value) ? "" : "上級年次で初履修";
      credits.textContent = [`${course.credits}単位`, `${course.year}年度`, course.code, classLabel, course.englishGroup && `英語${ENGLISH_GROUP_LABELS[course.englishGroup]}`, course.biweekly && `隔週${course.biweekly}`, course.teacher, attemptLabel].filter(Boolean).join("・");
      button.append(name, credits);

      if (registered || button.disabled) {
        const status = document.createElement("span");
        status.className = "course-option-status";
        status.textContent = registered ? "下書き済み・押すと削除" : duplicate ? "同じ科目が下書きにあります" : "他の講義と時間が重複";
        button.appendChild(status);
      }
      item.appendChild(button);
      const url = syllabusUrl(course.year, course.code);
      if (url) {
        const link = document.createElement("a");
        link.className = "course-syllabus-link";
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "シラバス";
        link.setAttribute("aria-label", `${course.name}のシラバスを開く`);
        item.appendChild(link);
      }
      options.appendChild(item);
    }

    picker.hidden = false;
    options.scrollTop = 0;
    positionPicker();
    const firstAction = options.querySelector("button:not(:disabled)") ?? closeButton;
    firstAction.focus({ preventScroll: true });
  });

  options.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-course-id]");
    if (!button || button.disabled || !selectedCell || termSelect.disabled) return;

    const course = courses.get(button.dataset.courseId);
    const replaced = replacedCourses(course, slotKey(selectedSlot()));
    const previousId = choicesBySubject(draftBySlot).get(course.subjectId);
    const removedIds = new Set([...replaced.map(({ id }) => id), previousId]);
    const next = new Map([...draftBySlot].filter(([, id]) => !removedIds.has(id)));
    if (!replaced.includes(course) && !placeDraft(next, course)) return;
    closePicker(true);
    await applyDraftChange(next);
  });

  closeButton.addEventListener("click", () => closePicker(true));

  document.addEventListener("click", (event) => {
    if (selectedCell && !picker.contains(event.target) && !selectedCell.contains(event.target)) {
      closePicker(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && selectedCell) {
      event.preventDefault();
      closePicker(true);
      return;
    }

    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey === event.metaKey) return;
    if (event.target.closest?.("input, textarea, select") || event.target.isContentEditable
        || document.querySelector("dialog[open]")) return;

    const key = event.key.toLowerCase();
    const button = key === "z" ? (event.shiftKey ? redoDraft : undoDraft)
      : key === "y" && event.ctrlKey && !event.shiftKey ? redoDraft : null;
    if (!button || button.disabled) return;

    event.preventDefault();
    if (selectedCell) closePicker(true);
    button.click();
  });

  window.addEventListener("resize", positionPicker);
  window.addEventListener("scroll", positionPicker, { capture: true, passive: true });
  bottomPanel.addEventListener("change", positionPicker);
}

const inlineRequirements = window.matchMedia("(max-width: 768px), (pointer: coarse)");
const requirements = document.getElementById("draft-requirements");
const draftLayout = document.getElementById("draft-layout");
const sidebar = document.getElementById("sidebar");
const sidebarOption = document.getElementById("draft-sidebar-option");
const fitContent = document.getElementById("draft-fit-content");
const fitViewport = fitContent.closest("main");

function fitTimetable() {
  if (!sidebarOption.checked || !fitContent.offsetWidth || !fitContent.offsetHeight) return;
  const scale = Math.min(1,
    fitViewport.clientWidth / fitContent.offsetWidth,
    fitViewport.clientHeight / fitContent.offsetHeight);
  fitContent.style.setProperty("--draft-fit-scale", String(scale));
}

function moveRequirements() {
  document.body.classList.toggle("draft-sidebar-enabled", sidebarOption.checked);
  if (inlineRequirements.matches && !sidebarOption.checked) {
    if (sidebar.classList.contains("active")) document.getElementById("closeButton").click();
    draftLayout.append(requirements);
  } else {
    sidebar.append(requirements);
  }
  fitTimetable();
}

const fitObserver = new ResizeObserver(fitTimetable);
fitObserver.observe(fitViewport);
fitObserver.observe(fitContent);
inlineRequirements.addEventListener("change", moveRequirements);
sidebarOption.addEventListener("change", () => {
  if (sidebar.classList.contains("active")) {
    document.getElementById("closeButton").click();
  }
  if (sidebarOption.checked) window.scrollTo(0, 0);
  moveRequirements();
});
moveRequirements();
