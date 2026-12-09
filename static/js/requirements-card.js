// ☰ メニューの中の卒業要件カード（templates/base.html のカード）を描く。
// トップページのカード（static/src/graduation-requirements.js）をもとにして、同じ見た目・同じ数え方にした。
// 違いはデータの取り方だけ：
//   Api.getJudgment({ planUntil }) … 点数が入った科目と、設定の学期までの履修予定で数えたプログラムごとの 9 項目
//   Api.getSubjects() … 項目ごとの「対象科目」（科目の categories）
//   Api.getProfile()  … コースと、予定を含める範囲（planUntil）
// 履修が変わったら（list.js が "enrollments-changed" を送る）、判定だけ読み直して描き直す。

import { Api } from "./api.js";
import { COURSE_TYPES, REQS, TERM_LABEL, renderGraduationCreditTotal, readPagePreference, writePagePreference } from "./utils.js";

const card = document.querySelector(".sidebar-requirements");
const programSelect = document.getElementById("requirements-program");
const profileText = document.getElementById("requirements-profile");
const status = document.getElementById("requirements-status");
const note = document.getElementById("requirements-note");
const total = document.getElementById("requirements-total");
const shortfalls = document.getElementById("requirements-shortfalls");
const items = card ? [...card.querySelectorAll(".credit-list .credit-item")] : [];
const programKeys = new Set(["◎", "※", "○"]);

// 判定・科目・設定を読んでカードを描き、プログラムの切り替えと履修の変更に合わせて描き直すようにする
async function load() {
  if (!card || !programSelect) return; // カードを出さないページ
  try {
    const [subjects, profile] = await Promise.all([Api.getSubjects(), Api.getProfile()]);
    const judgment = await Api.getJudgment({ planUntil: profile.planUntil });
    let programs = judgment.programs;
    for (const p of programs) programSelect.add(new Option(`${p.id} — ${p.name}`, p.id));
    const selectedProgram = readPagePreference("graduation-program");
    programSelect.value = programs.some(({ id }) => id === selectedProgram)
      ? selectedProgram : programs.find(({ id }) => id === "DE")?.id ?? programs[0].id;

    // 項目ごとの「対象科目」の欄（合計の 2 項目には付けない）
    const counted = subjects.filter((s) => s.kind !== "自由");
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

    // 選んでいるプログラムの 9 項目・不足単位数・対象科目を描く
    function render() {
      const { id: p, name, items: rows, done } = programs.find((x) => x.id === programSelect.value);
      renderGraduationCreditTotal(total, rows);
      profileText.textContent = `${name}（${p}）／ ${COURSE_TYPES[profile.courseType]}`;
      status.textContent = done ? "充足" : "未充足";
      status.classList.toggle("is-complete", done);
      shortfalls.replaceChildren();
      shortfalls.parentElement.hidden = done;
      rows.forEach(({ label, need, got }, index) => {
        const item = items[index];
        if (!item) return;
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
        const names = counted.filter((s) => s.categories.includes(requirement)).map((s) => s.name);
        list.replaceChildren(...names.map((text) => {
          const li = document.createElement("li");
          li.textContent = text;
          return li;
        }));
        list.parentElement.hidden = names.length === 0;
      });
    }

    note.textContent = `${TERM_LABEL(profile.planUntil)}までの履修予定を含めています（設定で変えられます）。`;
    render();
    programSelect.disabled = false;
    programSelect.addEventListener("change", () => {
      writePagePreference("graduation-program", programSelect.value);
      render();
    });

    // 履修が変わったら判定を読み直す。続けて何度も来たら、最後の 1 回の結果だけを描く
    let latest = 0;
    window.addEventListener("enrollments-changed", async () => {
      const mine = ++latest;
      try {
        const next = await Api.getJudgment({ planUntil: profile.planUntil });
        if (mine !== latest) return;
        programs = next.programs;
        render();
      } catch (error) {
        console.error(error);
      }
    });
  } catch (error) {
    status.textContent = "表示できません";
    note.textContent = "科目データまたは履修計画を読み込めませんでした。";
    console.error(error);
  }
}

load();
