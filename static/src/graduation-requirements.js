import { judgmentJson, PROGRAMS } from "../js/judge.js";
import { COURSE_TYPES, PASS, REQS, renderGraduationCreditTotal, readPagePreference, writePagePreference } from "../js/utils.js";

const programSelect = document.getElementById("requirements-program");
const profile = document.getElementById("requirements-profile");
const status = document.getElementById("requirements-status");
const note = document.getElementById("requirements-note");
const total = document.getElementById("requirements-total");
const shortfalls = document.getElementById("requirements-shortfalls");
const items = [...document.querySelectorAll(".requirements-card .credit-list .credit-item")];
const programKeys = new Set(["◎", "※", "○"]);
let draftEnrollments = [];
let earnedEnrollments = [];
let recalculate;

export function updateDraftRequirements(enrollments) {
  draftEnrollments = enrollments;
  recalculate?.();
}

export function updateSavedRequirements(enrollments) {
  earnedEnrollments = enrollments.filter(({ score }) => score >= PASS);
  recalculate?.();
}

for (const [id, name] of PROGRAMS) {
  programSelect.add(new Option(`${id} — ${name}`, id));
}
const selectedProgram = readPagePreference("graduation-program");
programSelect.value = PROGRAMS.some(([id]) => id === selectedProgram) ? selectedProgram : "DE";

export async function loadRequirements(input) {
  try {
    const { subjects, enrollments, profile: settings, rules } = await input;
    const { courseType } = settings;
    if (!PROGRAMS.every(([id]) => {
      const units = rules.requirements[courseType]?.[id];
      return units?.length === REQS.length && units.every(Number.isFinite);
    })) throw new Error("必要単位数がそろっていません");

    updateSavedRequirements(enrollments);
    const countedSubjects = subjects.filter(({ kind }) => kind !== "自由");
    let judgment;
    const subjectLists = items.map((item, index) => {
      const [, key] = REQS[index];
      if (key === "総計" || key === "専計") return null;

      const details = document.createElement("details");
      details.className = "credit-subjects";
      const summary = document.createElement("summary");
      summary.textContent = "対象科目";
      const list = document.createElement("ul");
      details.append(summary, list);
      item.appendChild(details);
      return list;
    });

    function render() {
      const { id: p, name, items: rows, done } = judgment.programs.find(({ id }) => id === programSelect.value);
      renderGraduationCreditTotal(total, rows);
      profile.textContent = `${name}（${p}）／ ${COURSE_TYPES[courseType]}`;
      const hasDraft = draftEnrollments.length > 0;
      status.textContent = done ? (hasDraft ? "充足見込み" : "充足") : "未充足";
      status.classList.toggle("is-complete", done);
      note.textContent = hasDraft
        ? `修得済み ${judgment.summary.earnedUnits} 単位 ＋ 下書き ${judgment.summary.plannedUnits} 単位の見込みです。`
        : `修得済み ${judgment.summary.earnedUnits} 単位で集計しています。`;
      shortfalls.replaceChildren();
      shortfalls.parentElement.hidden = done;
      rows.forEach(({ label, need, got }, index) => {
        const item = items[index];
        const progress = item.querySelector("progress");
        progress.max = need || 1;
        progress.value = need ? got : 1;
        item.querySelector(".credit-count").textContent = `${got} / ${need}`;
        item.classList.toggle("is-short", got < need);
        if (got < need) {
          const li = document.createElement("li");
          li.textContent = `${label}：${need - got} 単位`;
          shortfalls.appendChild(li);
        }

        const list = subjectLists[index];
        if (!list) return;
        const [, key] = REQS[index];
        const requirement = programKeys.has(key) ? p + key : key;
        const matching = countedSubjects.filter((subject) => subject.categories.includes(requirement));
        list.replaceChildren(...matching.map((course) => {
          const li = document.createElement("li");
          li.textContent = course.name;
          return li;
        }));
        list.parentElement.hidden = matching.length === 0;
      });
    }

    recalculate = () => {
      judgment = judgmentJson({ subjects, enrollments: [...earnedEnrollments, ...draftEnrollments], profile: settings, rules });
      render();
    };
    recalculate();
    programSelect.disabled = false;
    programSelect.addEventListener("change", () => {
      writePagePreference("graduation-program", programSelect.value);
      render();
    });
  } catch (error) {
    status.textContent = "表示できません";
    note.textContent = "科目データまたは履修計画を読み込めませんでした。";
    console.error(error);
  }
}
