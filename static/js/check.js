// 卒業判定ページの動き。進級・卒業の判定、プログラムごとの修了要件、成績推移を出す。
// 計算は judge.js の judgmentJson・gradesJson（材料は getJudgmentInput() で読む）。この画面は描くだけ。

import { getJudgmentInput } from "./api.js";
import { gradesJson, judgmentJson } from "./judge.js";
import { setupPdfImport } from "./pdf-import-ui.js";
import { esc, TERM_LABEL } from "./utils.js";
import { getSelectedPrograms, isSavingPrograms, changeSelectedProgram } from "./program-selection.js";

const $ = (id) => document.getElementById(id);

let judgment;
let trend;
let profile;
let pendingProgramFocus;

// ==== 部品（HTML を作るだけ） ====

// 札（卒業要件カードの .status-badge と同じ。ok なら緑、そうでなければ黄）
const badge = (ok, text) => `<span class="status-badge ${ok ? "is-complete" : ""}">${esc(text)}</span>`;

// 数字のまとめ 1 つ分（大きな数字と説明）
const statHtml = (label, value, unit) =>
  `<div class="check-stat"><span>${esc(label)}</span><strong>${value}</strong><small>${esc(unit)}</small></div>`;

// 棒グラフ付きの 1 行（項目名・「1 / 10 単位」・棒）。足りていれば緑、足りなければ黄
// less：少ない方がよいもの（残り科目数など）
function barHtml({ label, got, need, from, unit = "", less = false }) {
  const ok = less ? got <= need : got >= need;
  const count = less ? `${need} ${unit}以内で可` : `${got} / ${need} ${unit}`; // less は条件だけを出す
  // 棒は条件を満たしたらいっぱい。less（〇以内）は、from（1 科目も取っていないとき）で空、need でいっぱい
  const value = ok ? 1 : less ? Math.max(0, (from - got) / (from - need)) || 0 : need ? got / need : 1;
  return `<div class="check-bar ${ok ? "is-ok" : "is-short"}">
      <div class="check-bar-head"><span>${esc(label)}</span><b>${esc(count)}</b></div>
      <progress value="${value}" max="1" aria-label="${esc(label)} ${esc(count)}"></progress>
    </div>`;
}

// 進級・卒業の判定 1 つ分
function judgmentHtml(x) {
  const text = x.ok ? "可" : "未充足";
  // 卒業はプログラムごとの数字が多いので、ここでは一言（note）だけ。くわしくは下のプログラムごと
  const bars = x.id === "graduation" ? "" : x.metrics.map((m) => barHtml(m)).join("");
  return `<article class="requirements-card check-judge">
      <div class="check-card-head"><h3>${esc(x.title)}</h3>${badge(x.ok, text)}</div>
      ${bars}
      <p class="check-note">${esc(x.note)}</p>
    </article>`;
}

// 9 項目を見出しごとに分ける（REQS の順番の番号）
const GROUPS = [
  ["総合基礎部門", [0, 1]],
  ["理工基礎", [2, 3]],
  ["専門", [4, 8]],
  ["プログラム指定", [5, 6, 7]],
];

// プログラムを選ぶチェック欄（項目がいくつそろったかの棒付き）
function programTab({ id: p, name, items: rows, done }, selected) {
  const met = rows.filter((r) => r.got >= r.need).length;
  return `<label class="check-tab ${selected ? "is-selected" : ""}">
      <span class="check-tab-name"><input type="checkbox" data-prog="${esc(p)}" aria-label="${esc(p)} ${esc(name)}" ${selected ? "checked" : ""} ${isSavingPrograms() ? "disabled" : ""}><b>${esc(p)}</b>${esc(name)}</span>
      ${badge(done, done ? "修了" : "未修了")}
      <progress value="${met}" max="${rows.length}" aria-label="${esc(p)} の修了要件 ${met} / ${rows.length} 項目"></progress>
      <small>修了要件 ${met} / ${rows.length} 項目</small>
    </label>`;
}

// 選んだプログラムの 9 項目
function programDetail({ id: p, name, items: rows, done }) {
  const groups = GROUPS.map(
    ([title, idx]) => `<section class="check-group">
        <h4>${esc(title)}</h4>
        ${idx
          .map((i) => barHtml({ label: rows[i].label, got: rows[i].got, need: rows[i].need, unit: "単位" }))
          .join("")}
      </section>`,
  ).join("");
  return `<div class="check-card-head">
      <h3>${esc(p)}<small>${esc(name)}</small></h3>
      ${badge(done, done ? "修了" : "未修了")}
    </div>
    <div class="check-groups">${groups}</div>`;
}

// ==== 描く ====
// 上の「修得した単位・予定の単位」と、進級・卒業の判定カード 4 つを描く
function renderSummary() {
  $("checkSummary").innerHTML =
    statHtml("修得した単位", judgment.summary.earnedUnits, "単位") +
    statHtml("予定の単位", judgment.summary.plannedUnits, "単位");
  $("judgeCards").innerHTML = judgment.judgments.map(judgmentHtml).join("");
}

// チェックしたプログラムそれぞれの修了要件を表示する。
function renderPrograms() {
  if (!judgment) return;
  const programs = judgment.programs;
  const selected = getSelectedPrograms(profile);
  const focused = pendingProgramFocus ?? document.activeElement?.dataset.prog;
  $("programTabs").innerHTML = programs.map((x) => programTab(x, selected.includes(x.id))).join("");
  if (focused && !isSavingPrograms()) {
    $("programTabs").querySelector(`input[data-prog="${focused}"]`)?.focus({ preventScroll: true });
    pendingProgramFocus = undefined;
  }
  const visible = programs.filter((x) => selected.includes(x.id));
  $("programDetail").innerHTML = visible.length
    ? visible.map((x) => `<article class="requirements-card check-detail">${programDetail(x)}</article>`).join("")
    : '<p class="check-lead">確認するプログラムを選択してください。</p>';
}
$("programTabs").addEventListener("change", (e) => {
  const checkbox = e.target.closest("input[data-prog]");
  if (checkbox) {
    pendingProgramFocus = checkbox.dataset.prog;
    changeSelectedProgram(profile, checkbox.dataset.prog, checkbox.checked);
  }
});
window.addEventListener("programs-changed", (event) => {
  const message = $("programSelectionMessage");
  message.textContent = event.detail?.error ?? "";
  message.hidden = !message.textContent;
  renderPrograms();
});

// ==== 成績（学期ごとの表 2 つと、折れ線グラフ 4 つ） ====
// いつも 1年前期〜4年後期の 8 学期を出す。点数が入っていない学期は「-」（グラフは点なし）
// 値は gradesJson() の形（/api/grades と同じ。registeredCourses・cumulative.gpa など）のまま使う
const fix = (v, d = 1) => (v == null ? "-" : v.toFixed(d));

// ==== グラフ（Chart.js） ====
// Chart.js は static/vendor/chartjs/ から読む（1 回だけ。ネットにつながっていなくても動く）。読めなくても、表はそのまま出す
const CHARTJS_URL = "/static/vendor/chartjs/chart.umd.min.js";
let chartJs = null;
// Chart.js を読み込む（2 回目からは 1 回目の結果を使う）。読み込むと window.Chart ができる
const loadChartJs = () =>
  (chartJs ||= new Promise((resolve, reject) => {
    if (window.Chart) return resolve(window.Chart);
    const script = document.createElement("script");
    script.src = CHARTJS_URL;
    script.onload = () => resolve(window.Chart);
    script.onerror = () => {
      chartJs = null; // 次に呼ばれたときにもう一度試す
      reject(new Error("グラフを描くための部品（Chart.js）を読み込めませんでした"));
    };
    document.head.appendChild(script);
  }));
let charts = []; // 描いたグラフ（描き直すときに片付ける）

// 折れ線グラフ 1 つの設定。lines：[{value, label, color}]（value は学期 1 つ分から値を取り出す関数）、rules：赤い点線 [{y, label}]
function lineChart(title, { ymin, ymax, step, unit = "", digits = 1, lines, rules = [] }) {
  const datasets = [
    ...lines.map((l) => ({
      label: l.label,
      data: trend.map((g) => (g.registeredCourses == null ? null : l.value(g))), // 点数がない学期は点なし
      borderColor: l.color,
      backgroundColor: l.color,
      clip: false, // 上限ちょうど（修得率 100% など）の線と点が、グラフの枠で切れないように
    })),
    // 基準線（合格点・進級の単位数）は、全部の学期が同じ値の点線として描く
    ...rules.map((r) => ({
      label: r.label,
      data: trend.map(() => r.y),
      borderColor: "#dc2626",
      borderDash: [4, 3],
      borderWidth: 1,
      pointRadius: 0,
      pointHoverRadius: 0,
      isRule: true,
    })),
  ];
  return {
    title,
    config: {
      type: "line",
      data: { labels: trend.map((g) => g.term), datasets },
      options: {
        maintainAspectRatio: false,
        layout: { padding: { top: 6 } }, // 上限ちょうどの点が見切れないよう、上に少し余白を取る
        interaction: { mode: "index", intersect: false }, // 学期の上にカーソルを置くと、その学期の値をまとめて出す
        scales: { y: { min: ymin, max: ymax, ticks: { stepSize: step } } },
        plugins: {
          legend: { labels: { boxHeight: 3 } }, // 基準線も凡例に出す（「合格 60」などの説明になる）
          tooltip: {
            filter: (item) => !item.dataset.isRule,
            callbacks: { label: (item) => `${item.dataset.label} ${item.parsed.y.toFixed(digits)}${unit}` },
          },
        },
      },
    },
  };
}

// グラフをまとめて描く（前のグラフは片付けてから）
async function drawCharts(specs) {
  charts.forEach((chart) => chart.destroy());
  charts = [];
  const box = $("gradeCharts");
  box.replaceChildren();
  let Chart;
  try {
    Chart = await loadChartJs();
  } catch (error) {
    chartJs = null; // 次にもう一度読む
    box.textContent = "グラフを表示できませんでした（Chart.js を読み込めませんでした）。";
    console.error(error);
    return;
  }
  for (const { title, config } of specs) {
    const figure = document.createElement("figure");
    figure.className = "requirements-card check-chart";
    figure.innerHTML = `<figcaption>${esc(title)}</figcaption><div class="check-chart-box"><canvas role="img" aria-label="${esc(title)}"></canvas></div>`;
    box.appendChild(figure);
    charts.push(new Chart(figure.querySelector("canvas"), config));
  }
}

// 表 1 つ（行＝項目、列＝学期）。rows：[[項目名, 学期 1 つ分から値を出す関数], …]
function termTable(title, rows) {
  const head = trend.map((g) => `<th>${esc(TERM_LABEL(g.term))}</th>`).join("");
  const body = rows.map(([label, f]) => `<tr><th>${esc(label)}</th>${trend.map((g) => `<td>${g.registeredCourses == null ? "-" : f(g)}</td>`).join("")}</tr>`).join("");
  return `<div class="requirements-card check-table"><h3>${esc(title)}</h3>
      <div class="check-scroll"><table><thead><tr><th></th>${head}</tr></thead><tbody>${body}</tbody></table></div></div>`;
}

// 成績の表 2 つ（その学期だけ・入学からの累積）と、折れ線グラフ 4 つを描く
function renderGrades() {
  // 進級に必要な単位数（グラフの赤い点線）。判定の「3年次への進級」の「単位数」から取る
  const adv = judgment.judgments.find((j) => j.id === "advance")?.metrics.find((m) => m.unit === "単位")?.need ?? 62;
  $("gradeTables").innerHTML =
    termTable("その学期だけ", [
      ["GPA", (g) => fix(g.gpa, 2)],
      ["登録科目数", (g) => g.registeredCourses],
      ["登録単位数", (g) => g.registeredUnits],
      ["修得単位数", (g) => g.earnedUnits],
      ["科目修得率", (g) => `${fix(g.passRate, 0)}%`],
      ["平均点", (g) => fix(g.average)],
    ]) +
    termTable("入学からの累積", [
      ["通算 GPA", (g) => fix(g.cumulative.gpa, 2)],
      ["修得単位数", (g) => g.cumulative.earnedUnits],
      ["科目修得率", (g) => `${fix(g.cumulative.passRate, 0)}%`],
      ["平均点", (g) => fix(g.cumulative.average)],
      ["成績概況", (g) => g.cumulative.status],
    ]);
  const now = { label: "当期", color: "#3b82f6" };
  const cum = { label: "累積", color: "#d58a30" };
  drawCharts([
    lineChart("GPA", { ymin: 0, ymax: 4.3, step: 1, digits: 2, lines: [{ ...now, value: (g) => g.gpa }, { ...cum, value: (g) => g.cumulative.gpa, label: "通算" }] }),
    lineChart("登録科目の平均点", { ymin: 40, ymax: 100, step: 10, unit: "点", lines: [{ ...now, value: (g) => g.average }, { ...cum, value: (g) => g.cumulative.average }], rules: [{ y: 60, label: "合格 60" }] }),
    lineChart("科目修得率", { ymin: 0, ymax: 100, step: 20, unit: "%", digits: 0, lines: [{ ...now, value: (g) => g.passRate }, { ...cum, value: (g) => g.cumulative.passRate }] }),
    lineChart("修得単位数（累積）", { ymin: 0, ymax: 130, step: 20, unit: "単位", digits: 0, lines: [{ value: (g) => g.cumulative.earnedUnits, label: "累積", color: "#279c75" }], rules: [{ y: adv, label: `進級 ${adv}` }] }),
  ]);
}

// 判定と成績を読み直して、ページ全体を描き直す（最初と、PDF を取り込んだあとに呼ぶ）
async function refresh() {
  // 判定は、保存した履修記録（点数が入った回と履修予定）を全部数える（メニューのカードと同じ）
  const input = await getJudgmentInput();
  profile = input.profile;
  judgment = judgmentJson(input);
  trend = gradesJson(input);
  renderSummary();
  renderPrograms();
  renderGrades();
}

setupPdfImport({
  refresh,
  notify(message) {
    const status = $("pdfImportStatus");
    status.textContent = message;
    status.hidden = !message;
  },
});
try {
  await refresh();
} catch (error) {
  $("checkSummary").textContent = `データを読み込めませんでした（${error.message}）。`;
}
