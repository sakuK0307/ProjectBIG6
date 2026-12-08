// ☰ メニューの中の卒業要件カード（templates/base.html のカード）を描く。
// static/src/graduation-requirements.js（トップページのカード）と同じ見た目で、
// 計算はせず、api.js の結果を描くだけ：
//   Api.getJudgment() … プログラムごとの 9 項目（修得＋予定で数える。バックに API ができるまでは judge.js が計算）
//   Api.getProfile()  … コース
// 履修が変わったら（list.js が "enrollments-changed" を送る）、判定だけ読み直して描き直す。

import { Api } from "./api.js";
import { COURSE_TYPES } from "./utils.js";

const card = document.querySelector(".sidebar-requirements");
const programSelect = document.getElementById("requirements-program");
const profileText = document.getElementById("requirements-profile");
const status = document.getElementById("requirements-status");
const note = document.getElementById("requirements-note");
const shortfalls = document.getElementById("requirements-shortfalls");
const items = card ? [...card.querySelectorAll(".credit-item")] : [];

async function load() {
  if (!card || !programSelect) return; // カードを出さないページ
  try {
    const [judgment, profile] = await Promise.all([
      Api.getJudgment(), Api.getProfile(),
    ]);
    let programs = judgment.programs;
    for (const p of programs) programSelect.add(new Option(`${p.id} — ${p.name}`, p.id));
    programSelect.value = programs.some((p) => p.id === "DE") ? "DE" : programs[0].id;

    function render() {
      const program = programs.find((p) => p.id === programSelect.value);
      profileText.textContent = `${program.name}（${program.id}）／ ${COURSE_TYPES[profile.courseType]}`;
      status.textContent = program.done ? "充足" : "未充足";
      status.classList.toggle("is-complete", program.done);
      shortfalls.replaceChildren();
      shortfalls.parentElement.hidden = program.done;

      program.items.forEach(({ label, need, got }, i) => {
        const item = items[i];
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

      });
    }

    note.textContent = "履修予定の科目も判定に含めています。";
    render();
    programSelect.disabled = false;
    programSelect.addEventListener("change", render);

    // 履修が変わったら判定を読み直す。続けて何度も来たら、最後の 1 回の結果だけを描く
    let latest = 0;
    window.addEventListener("enrollments-changed", async () => {
      const mine = ++latest;
      try {
        const next = await Api.getJudgment();
        if (mine !== latest) return;
        programs = next.programs;
        render();
      } catch (error) {
        console.error(error);
      }
    });
  } catch (error) {
    status.textContent = "表示できません";
    note.textContent = "卒業要件を読み込めませんでした。";
    console.error(error);
  }
}

load();
