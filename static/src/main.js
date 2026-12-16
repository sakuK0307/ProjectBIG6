import { Api, getJudgmentInput } from "../js/api.js";
import { annualGpa } from "../js/judge.js";
import { setupPdfImport } from "../js/pdf-import-ui.js";
import {
  COURSE_TYPES, PASS, TERMS, TERM_LABEL, enrollmentEligibility, lectureSlots,
  readPagePreference, timetableDraftKey, writePagePreference,
} from "../js/utils.js";
import { loadRequirements, updateDraftRequirements, updateSavedRequirements } from "./graduation-requirements.js";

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
  const profileStatus = document.getElementById("draft-plan-profile");
  const clearDraft = document.getElementById("draft-clear");
  const undoDraft = document.getElementById("draft-undo");
  const redoDraft = document.getElementById("draft-redo");
  const storageStatus = document.getElementById("draft-storage-status");
  const status = document.getElementById("timetable-status");
  const annualCredits = document.getElementById("draft-annual-credits");
  const courses = new Map();
  const candidatesBySlot = new Map();
  const savedBySlot = new Map();
  const drafts = new Map(TERMS.map((term) => [term, new Map()]));
  const historyByTerm = new Map(TERMS.map((term) => [term, { undo: [], redo: [] }]));
  const cells = new Map();
  let profile;
  let creditsBySubject;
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

  function placeDraft(draft, course) {
    const keys = course.schedules.map(slotKey);
    if (keys.some((key) => draft.has(key))) return false;
    for (const key of keys) draft.set(key, course.id);
    return true;
  }

  function canDraft(course, term) {
    if (!course?.terms.some(([grade, half]) => grade <= term[0] && half === term[1])) return false;
    const record = enrollmentFor(term, course.subjectId);
    if (record?.lectureCode && ![...drafts.get(term).values()].includes(record.lectureCode)) return false;
    const eligibility = enrollmentEligibility(enrollments, course.subjectId, term);
    return (record || (eligibility !== "earned" && eligibility !== "pending"))
      && (!course.isRetake || eligibility === "retake");
  }

  function showStorageStatus(message) {
    storageStatus.textContent = message;
    storageStatus.hidden = !message;
  }

  function restoreSavedDrafts() {
    for (const { term, subjectId, score, lectureCode } of enrollments) {
      const course = courses.get(lectureCode);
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
        const course = courses.get(id);
        if (!course || restoredSubjects.has(course.subjectId) || !canDraft(course, term)) continue;
        if (placeDraft(draft, course)) restoredSubjects.add(course.subjectId);
      }
    }
  }

  function refreshDraftRequirements() {
    updateDraftRequirements([...drafts].flatMap(([term, draft]) =>
      [...choicesBySubject(draft).keys()]
        .filter((subjectId) => enrollmentFor(term, subjectId)?.score == null)
        .map((subjectId) => ({ term, subjectId, score: null })),
    ));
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
        const lectureChanged = record?.lectureCode !== before?.lectureCode && record?.lectureCode !== id;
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

  async function applyDraftChange(next, { historySource, removePlans = false, removeSubjectIds = [] } = {}) {
    if (termSelect.disabled) return;
    const term = termSelect.value;
    const previous = draftBySlot;
    const before = choicesBySubject(previous);
    const after = choicesBySubject(next);
    const changedSubjects = [...new Set([...before.keys(), ...after.keys()])]
      .filter((subjectId) => before.get(subjectId) !== after.get(subjectId));
    if (!changedSubjects.length) return;

    const history = historyByTerm.get(term);
    const previousEnrollments = enrollments;
    const applied = new Map(before);
    const createdSubjectIds = [];
    let savedCount = 0;
    let failure;
    setFiltersDisabled(true);
    status.textContent = "講義の選択を保存中…";
    try {
      enrollments = await Api.getEnrollments();
      const changedElsewhere = changedSubjects.some((subjectId) => {
        const expected = enrollmentFor(term, subjectId, previousEnrollments);
        const current = enrollmentFor(term, subjectId);
        return (expected && !current) || (expected?.lectureCode ?? null) !== (current?.lectureCode ?? null);
      });
      if (changedElsewhere) {
        history.undo.length = history.redo.length = 0;
        restoreDrafts();
        throw new Error("履修記録が更新されています。時間割を確認してもう一度操作してください。");
      }

      for (const subjectId of changedSubjects) {
        const lectureCode = after.get(subjectId) ?? null;
        const current = enrollmentFor(term, subjectId);
        const removePlan = removePlans || removeSubjectIds.includes(subjectId);
        if (removePlan && lectureCode == null && current && current.score == null) {
          await Api.deleteEnrollment(subjectId, term, { draftLectureCode: current.lectureCode ?? "" });
          enrollments = enrollments.filter((entry) => entry !== current);
        } else if (lectureCode !== (current?.lectureCode ?? null)) {
          const saved = await Api.putEnrollment(subjectId, term, { score: current?.score ?? null, lectureCode });
          enrollments = enrollments.filter((entry) => entry !== current);
          enrollments.push(saved);
          if (!current) createdSubjectIds.push(subjectId);
        }
        if (lectureCode == null) applied.delete(subjectId);
        else applied.set(subjectId, lectureCode);
        savedCount++;
      }
    } catch (error) {
      failure = error;
    } finally {
      setFiltersDisabled(false);
    }

    if (savedCount) {
      if (historySource && !failure) {
        const target = historySource === "undo" ? "redo" : "undo";
        const entry = history[historySource].pop();
        history[target].push({ draft: previous, removePlans: entry.removePlans, createdSubjectIds });
      } else {
        history.undo.push({ draft: previous, removePlans, createdSubjectIds });
        history.redo.length = 0;
      }
      const draft = new Map();
      for (const id of applied.values()) placeDraft(draft, courses.get(id));
      drafts.set(term, draft);
      saveBrowserDrafts();
    }

    renderTerm();
    updateSavedRequirements(enrollments);
    refreshDraftRequirements();
    if (failure) {
      const prefix = savedCount ? `${savedCount}科目の変更を反映しました。残りの変更を保存できませんでした。`
        : "講義の選択を保存できませんでした。";
      status.textContent = `${prefix} ${failure.message}`;
    }
  }

  async function restoreHistory(from) {
    const next = historyByTerm.get(termSelect.value)[from].at(-1);
    if (next) {
      await applyDraftChange(next.draft, {
        historySource: from,
        removePlans: from === "redo" && next.removePlans,
        removeSubjectIds: next.createdSubjectIds,
      });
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
      if (entry.term !== term || !entry.lectureCode) continue;
      const course = courses.get(entry.lectureCode);
      if (!course || course.subjectId !== entry.subjectId) continue;
      for (const schedule of course.schedules) {
        const key = slotKey(schedule);
        if (!savedBySlot.has(key)) savedBySlot.set(key, []);
        savedBySlot.get(key).push({ course, label: enrollmentLabels[entry.status] });
      }
    }

    for (const course of courses.values()) {
      if (!canDraft(course, term)) continue;
      if (className && course.className && !course.className.includes(className)) continue;
      for (const schedule of course.schedules) {
        const key = slotKey(schedule);
        if (!candidatesBySlot.has(key)) candidatesBySlot.set(key, []);
        candidatesBySlot.get(key).push(course);
      }
    }

    for (const [key, cell] of cells) {
      const course = courses.get(draftBySlot.get(key));
      const saved = savedBySlot.get(key) ?? [];
      const label = slotLabel(cell.dataset);
      cell.disabled = !course && (saved.length > 0 || !candidatesBySlot.has(key));
      const names = saved.map(({ course, label }) => label ? `${course.name}（${label}）` : course.name);
      if (course && !saved.some((entry) => entry.course === course)) names.push(course.name);
      cell.textContent = names.join("\n");
      cell.classList.toggle("enrolled", saved.length > 0);
      cell.classList.toggle("registered", Boolean(course));
      cell.classList.toggle("empty", !course && !saved.length);
      const action = course ? `${course.name}の講義候補を開く` : cell.disabled ? "講義候補なし" : "講義を追加";
      const description = saved.length ? [...names, ...(course ? [action] : [])].join("、") : action;
      cell.setAttribute("aria-label", `${label} ${description}`);
    }
    status.textContent = candidatesBySlot.size || savedBySlot.size || draftBySlot.size
      ? "" : "この学期の時間割に表示できる講義はありません。";
    renderAnnualCredits(Number(term[0]));
  }

  function setFiltersDisabled(disabled) {
    termSelect.disabled = disabled;
    classSelect.disabled = disabled;
    if (disabled) clearDraft.disabled = undoDraft.disabled = redoDraft.disabled = true;
  }

  async function loadTimetable() {
    try {
      const [lectures, input] = await Promise.all([Api.getLectures(), judgmentInput]);
      profile = input.profile;
      profileStatus.textContent = `${profile.entrance}年度入学・${COURSE_TYPES[profile.courseType]}`;
      enrollments = input.enrollments;
      creditsBySubject = new Map(input.subjects.map(({ id, credits }) => [id, credits]));
      rules = input.rules;
      for (const lecture of lectures) {
        const schedules = lectureSlots(lecture).filter((slot) => cells.has(slotKey(slot)));
        if (schedules.length) {
          courses.set(lecture.code, {
            id: lecture.code,
            name: lecture.subjectName,
            subjectId: lecture.subjectId,
            className: lecture.className,
            teacher: lecture.teacher,
            credits: lecture.credits,
            terms: lecture.terms,
            isRetake: lecture.isRetake,
            schedules,
          });
        }
      }
      draftStorageKey = timetableDraftKey(input.profile);
      restoreDrafts();
      refreshDraftRequirements();
      const savedTerm = readPagePreference("timetable-term");
      termSelect.value = TERMS.includes(savedTerm) ? savedTerm : TERMS[0];
      renderTerm();
      setFiltersDisabled(false);
    } catch {
      if (!profile) profileStatus.textContent = "履修設定を取得できませんでした。";
      status.textContent = "講義候補を取得できませんでした。ページを再読み込みしてください。";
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
    await applyDraftChange(new Map(), { removePlans: true });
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
        refreshDraftRequirements();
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
    const current = courses.get(draftBySlot.get(key));
    selectedCell = cell;
    cell.classList.add("selected");
    cell.setAttribute("aria-expanded", "true");
    const slot = selectedSlot();
    const candidates = [...(candidatesBySlot.get(key) ?? [])];
    if (current && !candidates.includes(current)) candidates.unshift(current);
    const subjects = registeredSubjects();
    const choices = choicesBySubject(draftBySlot);
    pickerTitle.textContent = `${slotLabel(slot)}の講義`;
    options.replaceChildren();

    for (const course of candidates) {
      const item = document.createElement("li");
      const button = document.createElement("button");
      const registered = course === current;
      const previousId = choices.get(course.subjectId);
      const duplicate = !previousId && subjects.has(course.subjectId);
      const overlaps = (id) => id !== undefined && id !== current?.id && id !== previousId;
      const conflicts = course.schedules.some((schedule) => {
        const key = slotKey(schedule);
        return overlaps(draftBySlot.get(key)) || (savedBySlot.get(key) ?? []).some(({ course }) => overlaps(course.id));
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
      credits.textContent = [`${course.credits}単位`, course.id, classLabel, course.teacher, attemptLabel].filter(Boolean).join("・");
      button.append(name, credits);

      if (registered || button.disabled) {
        const status = document.createElement("span");
        status.className = "course-option-status";
        status.textContent = registered ? "下書き済み・押すと削除" : duplicate ? "同じ科目が下書きにあります" : "他の講義と時間が重複";
        button.appendChild(status);
      }
      item.appendChild(button);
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
    const currentId = draftBySlot.get(slotKey(selectedSlot()));
    const previousId = choicesBySubject(draftBySlot).get(course.subjectId);
    const next = new Map([...draftBySlot].filter(([, id]) => id !== currentId && id !== previousId));
    if (course.id !== currentId && !placeDraft(next, course)) return;
    closePicker(true);
    await applyDraftChange(next, { removePlans: course.id === currentId });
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
