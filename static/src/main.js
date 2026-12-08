import { Api, getJudgmentInput } from "../js/api.js";
import { annualGpa } from "../js/judge.js";
import { ListApi } from "../js/list-api.js";
import { COURSE_TYPES, TERMS, TERM_LABEL, enrollmentEligibility, lectureSlots } from "../js/utils.js";
import { loadRequirements, updateDraftRequirements } from "./graduation-requirements.js";

const timetable = document.getElementById("timetable");

const days = ["月", "火", "水", "木", "金", "土"];
const periods = [1, 2, 3, 4, 5, 6];
const annualCreditLimit = 49;
const gpaThreshold = 3.5;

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
  const status = document.getElementById("timetable-status");
  const annualCredits = document.getElementById("draft-annual-credits");
  const courses = new Map();
  const candidatesBySlot = new Map();
  const drafts = new Map(TERMS.map((term) => [term, new Map()]));
  const cells = new Map();
  let creditsBySubject;
  let rules;
  let enrollments = [];
  let draftBySlot;
  let selectedCell;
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
    for (const { subjectId, term } of enrollments) subjectsByTerm.get(term)?.add(subjectId);
    for (const [term, subjects] of subjectsByTerm) {
      for (const id of drafts.get(term).values()) subjects.add(courses.get(id).subjectId);
    }
    const units = [...subjectsByTerm.values()].flatMap((subjects) => [...subjects])
      .reduce((total, subjectId) => total + (creditsBySubject.get(subjectId) ?? 0), 0);
    const previousGpa = annualGpa(enrollments, creditsBySubject, rules, year - 1);
    const label = `${year}年次の登録・下書き（前期＋後期）`;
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

  function renderTerm() {
    if (selectedCell) closePicker(false);
    const term = termSelect.value;
    const className = classSelect.value;
    draftBySlot = drafts.get(term);
    candidatesBySlot.clear();

    for (const course of courses.values()) {
      if (!course.terms.some(([grade, half]) => grade <= term[0] && half === term[1])) continue;
      const eligibility = enrollmentEligibility(enrollments, course.subjectId, term);
      if (eligibility === "earned" || eligibility === "pending") continue;
      if (course.isRetake && eligibility !== "retake") continue;
      if (course.className && !course.className.includes(className)) continue;
      for (const schedule of course.schedules) {
        const key = slotKey(schedule);
        if (!candidatesBySlot.has(key)) candidatesBySlot.set(key, []);
        candidatesBySlot.get(key).push(course);
      }
    }

    for (const [key, cell] of cells) {
      const course = courses.get(draftBySlot.get(key));
      const label = slotLabel(cell.dataset);
      cell.disabled = !course && !candidatesBySlot.has(key);
      cell.textContent = course?.name ?? "";
      cell.classList.toggle("registered", Boolean(course));
      cell.classList.toggle("empty", !course);
      const action = course ? `${course.name}の講義候補を開く` : cell.disabled ? "講義候補なし" : "講義を追加";
      cell.setAttribute("aria-label", `${label} ${action}`);
    }
    status.textContent = candidatesBySlot.size ? "" : "この学期の時間割に表示できる講義はありません。";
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
            credits: lecture.credits,
            terms: lecture.terms,
            isRetake: lecture.isRetake,
            schedules,
          });
        }
      }
      termSelect.value = term;
      renderTerm();
      termSelect.disabled = false;
      classSelect.disabled = false;
    } catch {
      status.textContent = "講義候補を取得できませんでした。ページを再読み込みしてください。";
      annualCredits.textContent = "";
    }
  }

  termSelect.addEventListener("change", renderTerm);
  classSelect.addEventListener("change", renderTerm);
  loadTimetable();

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
    if (!cell || cell.disabled) return;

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
        const id = draftBySlot.get(slotKey(schedule));
        return id !== undefined && id !== current?.id;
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
        status.textContent = registered ? "登録済み・押すと削除" : duplicate ? "同じ科目を登録済み" : "他の登録講義と時間が重複";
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
    if (current) {
      for (const schedule of current.schedules) draftBySlot.delete(slotKey(schedule));
    }
    if (course !== current) {
      for (const schedule of course.schedules) draftBySlot.set(slotKey(schedule), course.id);
    }
    closePicker(true);
    renderTerm();
    updateDraftRequirements([...drafts].flatMap(([term, draft]) =>
      [...new Set(draft.values())].map((id) => ({ term, subjectId: courses.get(id).subjectId, score: null })),
    ));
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
    }
  });

  window.addEventListener("resize", positionPicker);
  window.addEventListener("scroll", positionPicker, { capture: true, passive: true });
  bottomPanel.addEventListener("change", positionPicker);
}

// HTMLの要素を取得
const menuButton = document.getElementById("menuButton");
const closeButton = document.getElementById("closeButton");
const sidebar = document.getElementById("sidebar");

// サイドバーの状態を変更する
function setMenuState(isOpen) {

    if (isOpen) {

        // サイドバーを表示
        sidebar.classList.add("active");

        // メイン画面を縮小
        document.body.classList.add("menu-open");

    } else {

        // サイドバーを非表示
        sidebar.classList.remove("active");

        // メイン画面を元に戻す
        document.body.classList.remove("menu-open");

    }

    // アクセシビリティ用の状態を更新
    menuButton.setAttribute("aria-expanded", String(isOpen));

    sidebar.setAttribute("aria-hidden", String(!isOpen));
}


// メニューボタンを押したとき
if (menuButton && closeButton && sidebar) {

    menuButton.addEventListener("click", function () {

        // 開いている場合は閉じる
        const isOpen = sidebar.classList.contains("active");

        setMenuState(!isOpen);

    });


    // 閉じるボタンを押したとき
    closeButton.addEventListener("click", function () {

        setMenuState(false);

    });


    // Escapeキーを押したとき
    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {

            setMenuState(false);

        }

    });

}
