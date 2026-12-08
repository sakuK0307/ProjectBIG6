// 卒業判定ページの動き。進級・卒業の判定、プログラムごとの修了要件、成績推移を出す。
// 計算は Api.getJudgment・Api.getGrades（/api/judgment・/api/grades の形。今は judge.js が計算）。この画面は描くだけ。

import { Api } from "./api.js";
import { setupPdfImport } from "./pdf-import-ui.js";
import { esc, TERM_LABEL } from "./utils.js";

const $ = (id) => document.getElementById(id);

let judgment;
let trend;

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
  const text = x.ok ? (x.optional ? "認定" : "可") : x.optional ? "未認定" : "未充足";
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

// プログラムを選ぶボタン（項目がいくつそろったかの棒付き）
function programTab({ id: p, name, items: rows, done }, selected) {
  const met = rows.filter((r) => r.got >= r.need).length;
  return `<button type="button" class="check-tab ${selected ? "is-selected" : ""}" data-prog="${p}" aria-pressed="${selected}">
      <span class="check-tab-name"><b>${esc(p)}</b>${esc(name)}</span>
      ${badge(done, done ? "修了" : "未修了")}
      <progress value="${met}" max="${rows.length}" aria-label="${esc(p)} の修了要件 ${met} / ${rows.length} 項目"></progress>
      <small>修了要件 ${met} / ${rows.length} 項目</small>
    </button>`;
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
function renderSummary() {
  $("checkSummary").innerHTML =
    statHtml("修得した単位", judgment.summary.earnedUnits, "単位") +
    statHtml("予定の単位", judgment.summary.plannedUnits, "単位");
  $("judgeCards").innerHTML = judgment.judgments.map(judgmentHtml).join("");
}

// プログラム：最初は、そろった修了要件がいちばん多いプログラムを開く
let selected;
function renderPrograms() {
  const programs = judgment.programs;
  if (!programs.some((program) => program.id === selected)) {
    const met = (x) => x.items.filter((r) => r.got >= r.need).length;
    selected = programs.reduce((a, b) => (met(b) > met(a) ? b : a)).id;
  }
  $("programTabs").innerHTML = programs.map((x) => programTab(x, x.id === selected)).join("");
  $("programDetail").innerHTML = programDetail(programs.find((x) => x.id === selected));
}
$("programTabs").addEventListener("click", (e) => {
  const tab = e.target.closest("[data-prog]");
  if (!tab) return;
  selected = tab.dataset.prog;
  renderPrograms();
});

// ==== 成績（学期ごとの表 2 つと、折れ線グラフ 4 つ） ====
// いつも 1年前期〜4年後期の 8 学期を出す。点数が入っていない学期は「-」（グラフは点なし）
// API の形（registeredCourses・cumulative など）を、表とグラフで使う短い名前にする
const gradeTrend = (grades) => grades.map((g) =>
  g.registeredCourses == null
    ? { term: g.term }
    : {
        term: g.term,
        grade: g.grade,
        regCount: g.registeredCourses,
        regUnits: g.registeredUnits,
        earnedUnits: g.earnedUnits,
        avg: g.average,
        gpa: g.gpa,
        passRate: g.passRate,
        cumEarnedUnits: g.cumulative.earnedUnits,
        cumAvg: g.cumulative.average,
        cumGpa: g.cumulative.gpa,
        cumPassRate: g.cumulative.passRate,
        status: g.cumulative.status,
      },
);
const fix = (v, d = 1) => (v == null ? "-" : v.toFixed(d));

// 折れ線グラフ 1 つ（SVG）。lines：[{key, label, color}]、rules：赤い点線 [{y, label}]
function lineChart(title, { ymin, ymax, step, unit = "", digits = 1, lines, rules = [] }) {
  const W = 320, H = 180, L = 34, R = 10, T = 12, B = 22;
  const n = trend.length;
  const x = (i) => L + (n === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (n - 1));
  const y = (v) => T + ((ymax - Math.min(Math.max(v, ymin), ymax)) * (H - T - B)) / (ymax - ymin);
  let g = "";
  for (let v = ymin; v <= ymax + 1e-9; v += step)
    g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#e2e8f0"/><text x="${L - 4}" y="${y(v) + 3}" text-anchor="end">${+v.toFixed(1)}</text>`;
  for (const r of rules)
    g += `<line x1="${L}" x2="${W - R}" y1="${y(r.y)}" y2="${y(r.y)}" stroke="#dc2626" stroke-dasharray="4 3"/><text x="${W - R}" y="${y(r.y) - 3}" text-anchor="end" fill="#dc2626">${esc(r.label)}</text>`;
  trend.forEach((s, i) => (g += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${esc(s.term)}</text>`));
  for (const ln of lines) {
    const pts = trend.map((s, i) => [x(i), s[ln.key]]).filter(([, v]) => v != null);
    g += `<polyline fill="none" stroke="${ln.color}" stroke-width="2" points="${pts.map(([px, v]) => `${px},${y(v)}`).join(" ")}"/>`;
    g += pts.map(([px, v]) => `<circle cx="${px}" cy="${y(v)}" r="3" fill="${ln.color}"><title>${esc(ln.label)} ${v.toFixed(digits)}${unit}</title></circle>`).join("");
  }
  const legend = lines.map((l) => `<span><i style="background:${l.color}"></i>${esc(l.label)}</span>`).join("");
  return `<figure class="requirements-card check-chart"><figcaption>${esc(title)}<span class="check-legend">${legend}</span></figcaption>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">${g}</svg></figure>`;
}

// 表 1 つ（行＝項目、列＝学期）
function termTable(title, rows) {
  const head = trend.map((s) => `<th>${esc(TERM_LABEL(s.term))}</th>`).join("");
  const body = rows.map(([label, f]) => `<tr><th>${esc(label)}</th>${trend.map((s) => `<td>${s.regCount == null ? "-" : f(s)}</td>`).join("")}</tr>`).join("");
  return `<div class="requirements-card check-table"><h3>${esc(title)}</h3>
      <div class="check-scroll"><table><thead><tr><th></th>${head}</tr></thead><tbody>${body}</tbody></table></div></div>`;
}

function renderGrades() {
  // 進級に必要な単位数（グラフの赤い点線）。判定の「3年次への進級」の「単位数」から取る
  const adv = judgment.judgments.find((j) => j.id === "advance")?.metrics.find((m) => m.unit === "単位")?.need ?? 62;
  $("gradeTables").innerHTML =
    termTable("その学期だけ", [
      ["GPA", (s) => fix(s.gpa, 2)],
      ["登録科目数", (s) => s.regCount],
      ["登録単位数", (s) => s.regUnits],
      ["修得単位数", (s) => s.earnedUnits],
      ["科目修得率", (s) => `${fix(s.passRate, 0)}%`],
      ["平均点", (s) => fix(s.avg)],
    ]) +
    termTable("入学からの累積", [
      ["学年", (s) => `${s.grade} 年`],
      ["通算 GPA", (s) => fix(s.cumGpa, 2)],
      ["修得単位数", (s) => s.cumEarnedUnits],
      ["科目修得率", (s) => `${fix(s.cumPassRate, 0)}%`],
      ["平均点", (s) => fix(s.cumAvg)],
      ["成績概況", (s) => s.status],
    ]);
  const now = { key: "", label: "当期", color: "#3b82f6" };
  const cum = { key: "", label: "累積", color: "#d58a30" };
  $("gradeCharts").innerHTML =
    lineChart("GPA", { ymin: 0, ymax: 4.3, step: 1, digits: 2, lines: [{ ...now, key: "gpa" }, { ...cum, key: "cumGpa", label: "通算" }] }) +
    lineChart("登録科目の平均点", { ymin: 40, ymax: 100, step: 10, unit: "点", lines: [{ ...now, key: "avg" }, { ...cum, key: "cumAvg" }], rules: [{ y: 60, label: "合格 60" }] }) +
    lineChart("科目修得率", { ymin: 0, ymax: 100, step: 20, unit: "%", digits: 0, lines: [{ ...now, key: "passRate" }, { ...cum, key: "cumPassRate" }] }) +
    lineChart("修得単位数（累積）", { ymin: 0, ymax: 130, step: 20, unit: "単位", digits: 0, lines: [{ key: "cumEarnedUnits", label: "累積", color: "#279c75" }], rules: [{ y: adv, label: `進級 ${adv}` }] });
}

async function refresh() {
  const [nextJudgment, grades] = await Promise.all([Api.getJudgment(), Api.getGrades()]);
  judgment = nextJudgment;
  trend = gradeTrend(grades);
  renderSummary();
  renderPrograms();
  renderGrades();
}

setupPdfImport({
  refresh,
  notify(message) { $("pdfImportStatus").textContent = message; },
});
try {
  await refresh();
} catch (error) {
  $("checkSummary").textContent = `データを読み込めませんでした（${error.message}）。`;
}
