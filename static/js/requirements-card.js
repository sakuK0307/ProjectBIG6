// 履修下書きとサイドバーで、同じ卒業要件カードを描画する。
import { Api, getJudgmentInput } from "./api.js";
import { judgmentJson, PROGRAMS } from "./judge.js";
import { COURSE_TYPES, REQS, renderGraduationCreditTotal } from "./utils.js";
import { getSelectedPrograms, isSavingPrograms, changeSelectedProgram } from "./program-selection.js";

const programKeys = new Set(["◎", "※", "○"]);

export function createRequirementsView(input) {
  const { subjects, profile, rules } = input;
  if (!PROGRAMS.every(([id]) => {
    const units = rules.requirements[profile.courseType]?.[id];
    return units?.length === REQS.length && units.every(Number.isFinite);
  })) throw new Error("必要単位数がそろっていません");

  const checklist = document.getElementById("requirements-programs");
  const details = document.getElementById("requirements-program-details");
  const template = document.getElementById("requirements-program-template");
  const note = document.getElementById("requirements-note");
  const message = document.getElementById("requirements-program-message");
  const countedSubjects = subjects.filter(({ kind }) => kind !== "自由");
  const panels = new Map();
  let judgment;
  let pendingProgramFocus;

  const inputs = PROGRAMS.map(([id, name]) => {
    const label = document.createElement("label");
    label.title = name;
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = id;
    checkbox.setAttribute("aria-label", `${id} ${name}`);
    label.append(checkbox, id);
    checklist.append(label);
    return checkbox;
  });

  function createPanel(program) {
    const root = template.content.firstElementChild.cloneNode(true);
    const items = [...root.querySelectorAll(".credit-list .credit-item")];
    items.forEach((item, index) => {
      const [, key] = REQS[index];
      if (key === "総計" || key === "専計") return;
      const requirement = programKeys.has(key) ? program.id + key : key;
      const matching = countedSubjects.filter((subject) => subject.categories.includes(requirement));
      if (!matching.length) return;
      const details = document.createElement("details");
      details.className = "credit-subjects";
      const summary = document.createElement("summary");
      summary.textContent = "対象科目";
      const list = document.createElement("ul");
      for (const course of matching) {
        const li = document.createElement("li");
        li.textContent = course.name;
        list.append(li);
      }
      details.append(summary, list);
      item.append(details);
    });
    const panel = {
      root, items,
      status: root.querySelector(".status-badge"),
      total: root.querySelector(".requirements-total"),
      shortfalls: root.querySelector(".requirements-shortfalls ul"),
    };
    panels.set(program.id, panel);
    return panel;
  }

  function renderPanel(program) {
    const panel = panels.get(program.id) ?? createPanel(program);
    const { items: rows, done } = program;
    renderGraduationCreditTotal(panel.total, rows);
    const hasPlans = judgment.summary.plannedUnits > 0;
    panel.status.textContent = done ? (hasPlans ? "充足見込み" : "充足") : "未充足";
    panel.status.classList.toggle("is-complete", done);
    panel.shortfalls.replaceChildren();
    panel.shortfalls.parentElement.hidden = done;
    rows.forEach(({ label, need, got }, index) => {
      const item = panel.items[index];
      const progress = item.querySelector("progress");
      progress.max = need || 1;
      progress.value = need ? got : 1;
      item.querySelector(".credit-count").textContent = `${got} / ${need}`;
      item.classList.toggle("is-short", got < need);
      if (got < need) {
        const li = document.createElement("li");
        li.textContent = `${label}：${need - got} 単位`;
        panel.shortfalls.append(li);
      }
    });
    return panel.root;
  }

  function render() {
    const selected = getSelectedPrograms(profile);
    for (const checkbox of inputs) checkbox.checked = selected.includes(checkbox.value);
    checklist.disabled = isSavingPrograms();
    // 共通要件を1枚にまとめ、選択した中で残り科目数が最も少ないプログラムの判定を表示する。
    const candidates = judgment.programs.filter(({ id }) => selected.includes(id));
    candidates.sort((a, b) => Number(b.done) - Number(a.done) || a.remainingCourses - b.remainingCourses);
    const closest = candidates[0];
    const panel = closest ? renderPanel(closest) : null;
    if (closest) {
      const label = panel.querySelector(".requirements-profile");
      const prefix = candidates.length > 1 ? "最短：" : "";
      label.textContent = `${prefix}${closest.name}（${closest.id}）／ 残り ${closest.remainingCourses} 科目`;
      label.title = COURSE_TYPES[profile.courseType];
    }
    if (details.firstElementChild !== panel) {
      details.replaceChildren(...(panel ? [panel] : []));
    }
    const { earnedUnits, plannedUnits } = judgment.summary;
    note.textContent = !closest ? "確認するプログラムを選択してください。"
      : plannedUnits > 0
        ? `修得済み ${earnedUnits} 単位 ＋ 履修予定 ${plannedUnits} 単位の見込みです。`
        : `修得済み ${earnedUnits} 単位で集計しています。`;
  }

  function update(enrollments) {
    judgment = judgmentJson({ ...input, enrollments });
    render();
  }

  checklist.addEventListener("change", (event) => {
    const checkbox = event.target.closest('input[type="checkbox"]');
    if (checkbox) {
      pendingProgramFocus = checkbox;
      changeSelectedProgram(profile, checkbox.value, checkbox.checked);
    }
  });
  window.addEventListener("programs-changed", (event) => {
    message.textContent = event.detail?.error ?? "";
    message.hidden = !message.textContent;
    render();
    if (!isSavingPrograms() && pendingProgramFocus) {
      pendingProgramFocus.focus({ preventScroll: true });
      pendingProgramFocus = undefined;
    }
  });
  update(input.enrollments);
  return { update };
}

export function showRequirementsError(error) {
  const note = document.getElementById("requirements-note");
  if (note) note.textContent = "科目データまたは履修計画を読み込めませんでした。";
  console.error(error);
}

// サイドバーは履修リスト・卒業判定ページにあり、履修下書きは同じ描画処理を直接使う。
async function loadSidebar() {
  if (!document.querySelector(".sidebar-requirements")) return;
  try {
    const view = createRequirementsView(await getJudgmentInput());
    let latest = 0;
    window.addEventListener("enrollments-changed", async () => {
      const mine = ++latest;
      try {
        const enrollments = await Api.getEnrollments();
        if (mine === latest) view.update(enrollments);
      } catch (error) {
        console.error(error);
      }
    });
  } catch (error) {
    showRequirementsError(error);
  }
}
loadSidebar();
