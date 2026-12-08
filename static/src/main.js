import { Api } from "../js/api.js";
import { ListApi } from "../js/list-api.js";
import { COURSE_TYPES, TERMS, TERM_LABEL, lectureSlots } from "../js/utils.js";

const timetable = document.getElementById("timetable");

const days = ["月", "火", "水", "木", "金", "土"];
const periods = [1, 2, 3, 4, 5, 6];

const slotKey = ({ day, period }) => `${day}:${period}`;
const slotLabel = ({ day, period }) => `${day}曜${period}限`;

if (timetable) {
  const picker = document.getElementById("course-picker");
  const pickerTitle = document.getElementById("course-picker-title");
  const options = document.getElementById("course-options");
  const removeButton = document.getElementById("remove-course");
  const closeButton = document.getElementById("close-course-picker");
  const bottomPanel = window.matchMedia("(max-width: 768px), (pointer: coarse)");
  const termSelect = document.getElementById("draft-term");
  const status = document.getElementById("timetable-status");
  const courses = new Map();
  const candidatesBySlot = new Map();
  const drafts = new Map(TERMS.map((term) => [term, new Map()]));
  const cells = new Map();
  let draftBySlot;
  let selectedCell;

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

  function renderTerm() {
    if (selectedCell) closePicker(false);
    const term = termSelect.value;
    draftBySlot = drafts.get(term);
    candidatesBySlot.clear();

    for (const course of courses.values()) {
      if (!course.terms.includes(term)) continue;
      for (const schedule of course.schedules) {
        const key = slotKey(schedule);
        if (!candidatesBySlot.has(key)) candidatesBySlot.set(key, []);
        candidatesBySlot.get(key).push(course);
      }
    }

    for (const [key, cell] of cells) {
      const course = courses.get(draftBySlot.get(key));
      const label = slotLabel(cell.dataset);
      cell.disabled = !candidatesBySlot.has(key);
      cell.textContent = course?.name ?? "";
      cell.classList.toggle("registered", Boolean(course));
      cell.classList.toggle("empty", !course);
      cell.setAttribute("aria-label", `${label} ${course?.name ?? (cell.disabled ? "講義候補なし" : "講義を追加")}`);
    }
    status.textContent = candidatesBySlot.size ? "" : "この学期の時間割に表示できる講義はありません。";
  }

  async function loadTimetable() {
    const profileStatus = document.getElementById("draft-plan-profile");
    const settings = Promise.all([ListApi.getPlan(), Api.getProfile()])
      .then(([plan, profile]) => {
        profileStatus.textContent = `${profile.entrance}年度入学・${COURSE_TYPES[profile.courseType]}`;
        return TERMS.includes(plan.term) ? plan.term : TERMS[0];
      })
      .catch(() => {
        profileStatus.textContent = "履修設定を取得できませんでした。";
        return TERMS[0];
      });

    try {
      const [lectures, term] = await Promise.all([Api.getLectures(), settings]);
      for (const lecture of lectures) {
        const schedules = lectureSlots(lecture).filter((slot) => cells.has(slotKey(slot)));
        if (schedules.length) {
          courses.set(lecture.code, {
            id: lecture.code,
            name: lecture.subjectName,
            credits: lecture.credits,
            terms: lecture.terms,
            schedules,
          });
        }
      }
      termSelect.value = term;
      renderTerm();
      termSelect.disabled = false;
    } catch {
      status.textContent = "講義候補を取得できませんでした。ページを再読み込みしてください。";
    }
  }

  termSelect.addEventListener("change", renderTerm);
  loadTimetable();

  function updateCourseSlots(course, courseId) {
    for (const schedule of course.schedules) {
      const key = slotKey(schedule);
      const cell = cells.get(key);
      const registered = courseId !== undefined;
      if (registered) {
        draftBySlot.set(key, courseId);
      } else {
        draftBySlot.delete(key);
      }
      cell.textContent = registered ? course.name : "";
      cell.classList.toggle("registered", registered);
      cell.classList.toggle("empty", !registered);
      const label = slotLabel(schedule);
      cell.setAttribute("aria-label", `${label} ${registered ? course.name : "講義を追加"}`);
    }
  }

  function conflictsWithDraft(course, currentId) {
    // 変更元の講義は登録時に全枠から外すため、重複判定から除く。
    return course.schedules.some((schedule) => {
      const registeredId = draftBySlot.get(slotKey(schedule));
      return registeredId !== undefined && registeredId !== currentId;
    });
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
    selectedCell = cell;
    cell.classList.add("selected");
    cell.setAttribute("aria-expanded", "true");
    const slot = selectedSlot();
    const key = slotKey(slot);
    const currentId = draftBySlot.get(key);
    const candidates = candidatesBySlot.get(key) ?? [];
    pickerTitle.textContent = `${slotLabel(slot)}の講義`;
    removeButton.hidden = currentId === undefined;
    options.replaceChildren();

    for (const course of candidates) {
      const item = document.createElement("li");
      const button = document.createElement("button");
      const conflicts = conflictsWithDraft(course, currentId);
      const registered = course.id === currentId;
      const name = document.createElement("span");
      const credits = document.createElement("span");
      button.type = "button";
      button.dataset.courseId = course.id;
      button.disabled = conflicts || registered;
      button.classList.toggle("is-registered", registered);
      name.className = "course-option-name";
      name.textContent = course.name;
      credits.className = "course-option-credits";
      credits.textContent = `${course.credits}単位・${course.id}`;
      button.append(name, credits);

      if (button.disabled) {
        const status = document.createElement("span");
        status.className = "course-option-status";
        status.textContent = registered ? "登録済み" : "他の登録講義と重複";
        button.appendChild(status);
      }
      item.appendChild(button);
      options.appendChild(item);
    }

    if (candidates.length === 0) {
      const item = document.createElement("li");
      item.textContent = "該当する講義がありません";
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
    const currentId = draftBySlot.get(slotKey(selectedSlot()));
    if (currentId !== undefined) updateCourseSlots(courses.get(currentId));
    updateCourseSlots(course, course.id);
    closePicker(true);
  });

  removeButton.addEventListener("click", () => {
    const currentId = draftBySlot.get(slotKey(selectedSlot()));
    updateCourseSlots(courses.get(currentId));
    closePicker(true);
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
