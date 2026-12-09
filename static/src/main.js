import { Api, getJudgmentInput } from "../js/api.js";
import { annualGpa } from "../js/judge.js";
import { setupPdfImport } from "../js/pdf-import-ui.js";
import { COURSE_TYPES, PASS, TERMS, TERM_LABEL, enrollmentEligibility, lectureSlots } from "../js/utils.js";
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

  function canDraft(course, term) {
    if (!course.terms.some(([grade, half]) => grade <= term[0] && half === term[1])) return false;
    if (enrollments.some((entry) => entry.term === term && entry.subjectId === course.subjectId)) return false;
    const eligibility = enrollmentEligibility(enrollments, course.subjectId, term);
    return eligibility !== "earned" && eligibility !== "pending"
      && (!course.isRetake || eligibility === "retake");
  }

  function showStorageStatus(message) {
    storageStatus.textContent = message;
    storageStatus.hidden = !message;
  }

  function restoreDrafts() {
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(draftStorageKey));
    } catch {
      showStorageStatus("保存した下書きを読み込めませんでした。");
      return;
    }

    // 開講コードから時間枠を復元し、消えた講義や重複した枠は読み飛ばす。
    const restoredSubjects = new Set();
    for (const [term, draft] of drafts) {
      if (!Array.isArray(saved?.[term])) continue;
      for (const id of saved[term]) {
        const course = courses.get(id);
        if (!course || restoredSubjects.has(course.subjectId) || !canDraft(course, term)) continue;
        const keys = course.schedules.map(slotKey);
        if (keys.some((key) => draft.has(key))) continue;
        for (const key of keys) draft.set(key, course.id);
        restoredSubjects.add(course.subjectId);
      }
    }
  }

  function refreshDraftRequirements() {
    updateDraftRequirements([...drafts].flatMap(([term, draft]) =>
      [...new Set(draft.values())].map((id) => ({ term, subjectId: courses.get(id).subjectId, score: null })),
    ));
  }

  function discardUnavailableDrafts() {
    let changed = false;
    for (const [term, draft] of drafts) {
      const history = historyByTerm.get(term);
      const unavailable = (id) => !canDraft(courses.get(id), term);
      // 成績取込で置き換わった下書きを、Undoで復活させない。
      if ([...history.undo, ...history.redo].some((snapshot) => [...snapshot.values()].some(unavailable))) {
        history.undo.length = 0;
        history.redo.length = 0;
      }
      for (const [key, id] of draft) {
        if (!unavailable(id)) continue;
        draft.delete(key);
        changed = true;
      }
    }
    if (changed) saveDrafts();
  }

  function saveDrafts() {
    const saved = Object.fromEntries([...drafts]
      .filter(([, draft]) => draft.size)
      .map(([term, draft]) => [term, [...new Set(draft.values())]]));
    try {
      localStorage.setItem(draftStorageKey, JSON.stringify(saved));
      showStorageStatus("");
    } catch {
      showStorageStatus("下書きをこのブラウザに保存できませんでした。");
    }
  }

  function recordDraftEdit() {
    const { undo, redo } = historyByTerm.get(termSelect.value);
    // 連続コマを含め、編集前の学期全体を一度に戻せるようにする。
    undo.push(new Map(draftBySlot));
    redo.length = 0;
  }

  function applyDraftChange() {
    saveDrafts();
    renderTerm();
    refreshDraftRequirements();
  }

  function restoreHistory(from, to) {
    const term = termSelect.value;
    const history = historyByTerm.get(term);
    const previous = history[from].pop();
    if (!previous) return;
    history[to].push(new Map(draftBySlot));
    drafts.set(term, previous);
    applyDraftChange();
  }

  function renderTerm() {
    if (selectedCell) closePicker(false);
    const { planUntil } = profile;
    const className = profile.className ?? classSelect.options[0].value;
    const term = TERMS.includes(planUntil) ? planUntil : TERMS[0];
    termSelect.value = term;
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
      if (course.className && !course.className.includes(className)) continue;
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
            credits: lecture.credits,
            terms: lecture.terms,
            isRetake: lecture.isRetake,
            schedules,
          });
        }
      }
      draftStorageKey = `projectbig6:timetable-draft:v1:${input.profile.entrance}:${input.profile.courseType}`;
      restoreDrafts();
      refreshDraftRequirements();
      renderTerm();
      setFiltersDisabled(false);
    } catch {
      if (!profile) profileStatus.textContent = "履修設定を取得できませんでした。";
      status.textContent = "講義候補を取得できませんでした。ページを再読み込みしてください。";
      annualCredits.textContent = "";
    }
  }

  async function saveFilters(event) {
    if (termSelect.disabled) return;
    const change = event.currentTarget === termSelect
      ? { planUntil: termSelect.value }
      : { className: classSelect.value };
    setFiltersDisabled(true);
    clearDraft.disabled = undoDraft.disabled = redoDraft.disabled = true;
    if (selectedCell) closePicker(false);
    status.textContent = "履修設定を保存中…";
    try {
      const current = await Api.getProfile();
      const saved = await Api.putProfile({ ...current, ...change });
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

  termSelect.addEventListener("change", saveFilters);
  classSelect.addEventListener("change", saveFilters);
  undoDraft.addEventListener("click", () => {
    const wasFocused = document.activeElement === undoDraft;
    restoreHistory("undo", "redo");
    if (wasFocused && undoDraft.disabled) redoDraft.focus({ preventScroll: true });
  });
  redoDraft.addEventListener("click", () => {
    const wasFocused = document.activeElement === redoDraft;
    restoreHistory("redo", "undo");
    if (wasFocused && redoDraft.disabled) undoDraft.focus({ preventScroll: true });
  });
  clearDraft.addEventListener("click", () => {
    if (!window.confirm(`${TERM_LABEL(termSelect.value)}の下書きをクリアしますか？`)) return;
    recordDraftEdit();
    draftBySlot.clear();
    applyDraftChange();
    undoDraft.focus({ preventScroll: true });
  });
  const timetableReady = loadTimetable();
  setupPdfImport({
    async refresh() {
      await timetableReady;
      enrollments = await Api.getEnrollments();
      if (!termSelect.disabled) {
        discardUnavailableDrafts();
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
    pickerTitle.textContent = `${slotLabel(slot)}の講義`;
    options.replaceChildren();

    for (const course of candidates) {
      const item = document.createElement("li");
      const button = document.createElement("button");
      const registered = course === current;
      const duplicate = subjects.has(course.subjectId);
      const conflicts = course.schedules.some((schedule) => {
        const key = slotKey(schedule);
        const id = draftBySlot.get(key);
        return savedBySlot.has(key) || (id !== undefined && id !== current?.id);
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
      credits.textContent = [`${course.credits}単位`, course.id, classLabel, attemptLabel].filter(Boolean).join("・");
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

  options.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-course-id]");
    if (!button || button.disabled || termSelect.disabled) return;

    const course = courses.get(button.dataset.courseId);
    const current = courses.get(draftBySlot.get(slotKey(selectedSlot())));
    recordDraftEdit();
    if (current) {
      for (const schedule of current.schedules) draftBySlot.delete(slotKey(schedule));
    }
    if (course !== current) {
      for (const schedule of course.schedules) draftBySlot.set(slotKey(schedule), course.id);
    }
    closePicker(true);
    applyDraftChange();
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

function moveRequirements() {
  if (inlineRequirements.matches) {
    if (sidebar.classList.contains("active")) document.getElementById("closeButton").click();
    draftLayout.append(requirements);
  } else {
    sidebar.append(requirements);
  }
}

inlineRequirements.addEventListener("change", moveRequirements);
moveRequirements();
