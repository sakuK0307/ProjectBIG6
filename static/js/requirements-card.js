// ☰ メニューの中の卒業要件カード（templates/base.html のカード）を描く。
// トップページのカード（static/src/graduation-requirements.js）をもとにして、同じ見た目・同じ数え方にした。
// 違いは数える履修記録だけ：保存した記録（点数が入った回と履修予定）を全部数える。
//   getJudgmentInput() … 科目・履修記録・設定・判定の決まりをまとめて読む
//   judgmentJson()     … それを judge.js でプログラムごとの 9 項目に計算する
// 履修が変わったら（list.js が "enrollments-changed" を送る）、履修記録だけ読み直して描き直す。

import { Api, getJudgmentInput } from "./api.js";
import { judgmentJson } from "./judge.js";
import { COURSE_TYPES, REQS, renderGraduationCreditTotal, readPagePreference, writePagePreference } from "./utils.js";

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
    const input = await getJudgmentInput();
    const { subjects, profile } = input;
    const judgment = judgmentJson(input);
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

    note.textContent = "保存した履修予定をすべて含めています。";
    render();
    programSelect.disabled = false;
    programSelect.addEventListener("change", () => {
      writePagePreference("graduation-program", programSelect.value);
      render();
    });

    // 履修が変わったら、履修記録だけ読み直して判定し直す（科目・設定・判定の決まりは最初に読んだものを使う）。
    // 続けて何度も来たら、最後の 1 回の結果だけを描く
    let latest = 0;
    window.addEventListener("enrollments-changed", async () => {
      const mine = ++latest;
      try {
        const next = judgmentJson({ ...input, enrollments: await Api.getEnrollments() });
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
