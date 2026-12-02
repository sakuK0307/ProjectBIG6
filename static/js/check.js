// 卒業判定ページの動き。保存してある履修計画（修得した科目と、点数を入れていない予定の科目）で、
// 進級・卒業の判定と、プログラムごとの修了要件を出す。計算は list-rules.js、データは list-api.js。

import { ListApi } from "./list-api.js";
import { COURSE_TYPES, ENTRANCE, COURSE_TYPE, esc, summaryOf, readSavedPlan, makeContext, evaluate, judgments, gradeTrend, TERMS, TERM_LABEL } from "./list-rules.js";

const $ = (id) => document.getElementById(id);

// ==== はじめに：科目データと保存してある計画をサーバーから読む ====
let data;
let saved;
try {
  [data, saved] = await Promise.all([ListApi.getCourses(), ListApi.getPlan()]);
} catch (e) {
  $("checkSummary").textContent = `データを読み込めませんでした（${e.message}）。`;
  throw e;
}

const byId = new Map(data.courses.map((c) => [c.id, c]));
const state = readSavedPlan(saved, new Set(byId.keys()));

const ctx = makeContext({
  allCourses: data.courses, byId, plan: state.plan,
  courseType: COURSE_TYPE, rules: data.rules,
});

// ==== 部品（HTML を作るだけ） ====

// 札（卒業要件カードの .status-badge と同じ。ok なら緑、そうでなければ黄）
const badge = (ok, text) => `<span class="status-badge ${ok ? "is-complete" : ""}">${esc(text)}</span>`;

// 数字のまとめ 1 つ分（大きな数字と説明）
const statHtml = (label, value, unit) =>
  `<div class="check-stat"><span>${esc(label)}</span><strong>${value}</strong><small>${esc(unit)}</small></div>`;

// 棒グラフ付きの 1 行（項目名・「1 / 10 単位」・棒・ひとこと）。足りていれば緑、足りなければ黄
// less：少ない方がよいもの（残り科目数など）
function barHtml({ label, got, need, unit = "", less = false, hint = "" }) {
  const ok = less ? got <= need : got >= need;
  const value = less ? (ok ? 1 : need / got) : need ? Math.min(got / need, 1) : 1;
  const count = less ? `${got} ${unit}（${need} 以内で可）` : `${got} / ${need} ${unit}`;
  return `<div class="check-bar ${ok ? "is-ok" : "is-short"}">
      <div class="check-bar-head"><span>${esc(label)}</span><b>${esc(count)}</b></div>
      <progress value="${value}" max="1" aria-label="${esc(label)} ${esc(count)}"></progress>
      ${hint ? `<small>${esc(hint)}</small>` : ""}
    </div>`;
}

// 進級・卒業の判定 1 つ分
function judgmentHtml(x) {
  const text = x.ok ? (x.optional ? "認定" : "可") : x.optional ? "未認定" : "未充足";
  // 卒業はプログラムごとの数字が多いので、ここでは一言（note）だけ。くわしくは下のプログラムごと
  const bars = x.title === "卒業" ? "" : x.metrics.map((m) => barHtml(m)).join("");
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
function programTab({ p, name, rows, done, needed }, selected) {
  const met = rows.filter((r) => r.got >= r.need).length;
  return `<button type="button" class="check-tab ${selected ? "is-selected" : ""}" data-prog="${p}" aria-pressed="${selected}">
      <span class="check-tab-name"><b>${esc(p)}</b>${esc(name)}</span>
      ${badge(done, done ? "修了" : `残り最低 ${needed} 科目`)}
      <progress value="${met}" max="${rows.length}" aria-label="${esc(p)} の修了要件 ${met} / ${rows.length} 項目"></progress>
      <small>修了要件 ${met} / ${rows.length} 項目</small>
    </button>`;
}

// 選んだプログラムの 9 項目
function programDetail({ p, name, rows, m, done, needed }) {
  const groups = GROUPS.map(
    ([title, idx]) => `<section class="check-group">
        <h4>${esc(title)}</h4>
        ${idx
          .map((i) => barHtml({ label: rows[i].label, got: rows[i].got, need: rows[i].need, unit: "単位", hint: m[i] ? `あと最低 ${m[i]} 科目` : "" }))
          .join("")}
      </section>`,
  ).join("");
  return `<div class="check-card-head">
      <h3>${esc(p)}<small>${esc(name)}</small></h3>
      ${badge(done, done ? "修了" : `残り最低 ${needed} 科目`)}
    </div>
    <div class="check-groups">${groups}</div>`;
}

// ==== 描く ====
const all = evaluate(ctx, null);

// 単位の合計（卒業要件に数える科目だけ。修得と予定に分ける）
let earned = 0;
let planned = 0;
for (const [id, p] of Object.entries(state.plan)) {
  const c = byId.get(id);
  const s = summaryOf(p);
  if (!ctx.isCounted(c)) continue;
  if (s.earned) earned += c.credits;
  else if (s.planned) planned += c.credits;
}

$("checkProfile").textContent = `${ENTRANCE}年度入学・${COURSE_TYPES[COURSE_TYPE]}`;
$("checkSummary").innerHTML =
  statHtml("修得した単位", earned, "単位") +
  statHtml("予定の単位", planned, "単位") +
  statHtml("卒業まで残り最低", all.minNeeded, "科目");
$("judgeCards").innerHTML = judgments(ctx).map(judgmentHtml).join("");

// プログラム：最初は、卒業までの残りがいちばん少ないプログラムを開く
let selected = all.programs.reduce((a, b) => (b.needed < a.needed ? b : a)).p;
function renderPrograms() {
  $("programTabs").innerHTML = all.programs.map((x) => programTab(x, x.p === selected)).join("");
  $("programDetail").innerHTML = programDetail(all.programs.find((x) => x.p === selected));
}
$("programTabs").addEventListener("click", (e) => {
  const tab = e.target.closest("[data-prog]");
  if (!tab) return;
  selected = tab.dataset.prog;
  renderPrograms();
});
renderPrograms();

// ==== 成績（学期ごとの表 2 つと、折れ線グラフ 4 つ） ====
// いつも 1年前期〜4年後期の 8 学期を出す。点数が入っていない学期は「-」（グラフは点なし）
const scored = gradeTrend(state.plan, byId, data.rules);
const trend = TERMS.map((term) => scored.find((s) => s.term === term) ?? { term });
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

{
  const adv = data.rules.judgments.advance.units;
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
