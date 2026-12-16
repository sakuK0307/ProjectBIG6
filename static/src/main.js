import { Api, getJudgmentInput } from "../js/api.js";
import { annualGpa } from "../js/judge.js";
import { ListApi } from "../js/list-api.js";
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
  let creditsBySubject;
  let rules;
  let enrollments = [];
  let draftBySlot;
  let selectedCell;
  let draftStorageKey;
  let linkingLecture = false;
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

  function enrollmentFor(course, term) {
    return enrollments.find((entry) => entry.term === term && entry.subjectId === course.subjectId);
  }

  function canChooseLecture(course, term) {
    if (!course.terms.some(([grade, half]) => grade <= term[0] && half === term[1])) return false;
    const eligibility = enrollmentEligibility(enrollments, course.subjectId, term);
    const existing = enrollmentFor(course, term);
    if (existing) return !existing.lectureCode && (!course.isRetake || eligibility === "retake");
    return eligibility !== "earned" && eligibility !== "pending"
      && (!course.isRetake || eligibility === "retake");
  }

  function canDraft(course, term) {
    return !enrollmentFor(course, term) && canChooseLecture(course, term);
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
    const term = termSelect.value;
    const className = classSelect.value;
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
      const course = courses.get(entry.lectureCode);
      if (!course || course.subjectId !== entry.subjectId) continue;
      for (const schedule of course.schedules) {
        const key = slotKey(schedule);
        if (!savedBySlot.has(key)) savedBySlot.set(key, []);
        savedBySlot.get(key).push({ course, label: enrollmentLabels[entry.status] });
      }
    }

    for (const course of courses.values()) {
      if (!canChooseLecture(course, term)) continue;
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

  async function loadTimetable() {
    const profileStatus = document.getElementById("draft-plan-profile");
    const settings = Promise.all([ListApi.getPlan(), judgmentInput.then((input) => input.profile)])
      .then(([plan, profile]) => {
        profileStatus.textContent = `${profile.entrance}年度入学・${COURSE_TYPES[profile.courseType]}`;
        if (profile.className) classSelect.value = profile.className;
        return TERMS.includes(plan.term) ? plan.term : TERMS[0];
      })
      .catch(() => {
        profileStatus.textContent = "履修設定を取得できませんでした。";
        return TERMS[0];
      });

    try {
      const [lectures, term, input] = await Promise.all([Api.getLectures(), settings, judgmentInput]);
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
      const selectedTerm = readPagePreference("timetable-term");
      termSelect.value = TERMS.includes(selectedTerm) ? selectedTerm : term;
      renderTerm();
      termSelect.disabled = false;
      classSelect.disabled = false;
    } catch {
      status.textContent = "講義候補を取得できませんでした。ページを再読み込みしてください。";
      annualCredits.textContent = "";
    }
  }

  termSelect.addEventListener("change", () => {
    writePagePreference("timetable-term", termSelect.value);
    renderTerm();
  });
  classSelect.addEventListener("change", renderTerm);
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

  async function assignLecture(course, term) {
    linkingLecture = true;
    closePicker(true);
    try {
      // 成績を保持するため、開講枠を保存する直前に最新の履修記録を読む。
      enrollments = await Api.getEnrollments();
      const entry = enrollmentFor(course, term);
      if (!entry || entry.lectureCode) throw new Error("履修記録が更新されています。");
      const updated = await Api.putEnrollment(course.subjectId, term, {
        score: entry.score,
        lectureCode: course.id,
      });
      enrollments = enrollments.map((record) => record === entry ? updated : record);
      discardUnavailableDrafts();
      refreshDraftRequirements();
      updateSavedRequirements(enrollments);
      window.dispatchEvent(new Event("enrollments-changed"));
      renderTerm();
    } catch (error) {
      renderTerm();
      status.textContent = `開講枠を設定できませんでした。${error.message}`;
    } finally {
      linkingLecture = false;
    }
  }

  timetable.addEventListener("click", (event) => {
    const cell = event.target.closest("button.cell");
    if (!cell || cell.disabled || linkingLecture) return;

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
      const assignable = Boolean(enrollmentFor(course, termSelect.value));
      const duplicate = subjects.has(course.subjectId);
      const conflicts = course.schedules.some((schedule) => {
        const key = slotKey(schedule);
        const id = draftBySlot.get(key);
        return savedBySlot.has(key) || (id !== undefined && (assignable || id !== current?.id));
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

      if (registered || button.disabled || assignable) {
        const status = document.createElement("span");
        status.className = "course-option-status";
        status.textContent = registered ? "下書き済み・押すと削除"
          : duplicate ? "同じ科目が下書きにあります"
          : conflicts ? "他の講義と時間が重複"
          : "履修記録に開講枠を設定";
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
    if (!button || button.disabled) return;

    const course = courses.get(button.dataset.courseId);
    const current = courses.get(draftBySlot.get(slotKey(selectedSlot())));
    if (course !== current && enrollmentFor(course, termSelect.value)) {
      assignLecture(course, termSelect.value);
      return;
    }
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
