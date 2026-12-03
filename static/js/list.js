// 履修リスト画面の動き（一覧の表示と入力・再履修）。
// 並び：道具 → はじめに → 一覧の部品 → 描く → 操作 → 最初に描く

import { ListApi } from "./list-api.js";
import { readPdf } from "./pdf-import.js";
import {
  TERMS, PASS, COURSE_TYPES, ENTRANCE, COURSE_TYPE, esc, TERM_LABEL, termIndex, sortAttempts, cleanScore,
  summaryOf, readSavedPlan, makeContext,
} from "./list-rules.js";

// ==== このページだけの道具 ====

// document.getElementById の短縮
const $ = (id) => document.getElementById(id);

// 画面の下に短い知らせを出す
let toastTimer;
function showToast(text) {
  const toast = $("toast");
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 1800);
}

// 1 回分の状態（修得・不可・予定）
const attemptStatus = (a) => {
  if (!a) return { key: "", label: "" };
  if (a.score == null) return { key: "is-plan", label: "予定" };
  return a.score >= PASS ? { key: "is-pass", label: "修得" } : { key: "is-fail", label: "不可" };
};

// ==== はじめに：科目データと保存してある計画をサーバーから読む ====
const list = $("sheetBody");
let data;
let saved;
try {
  [data, saved] = await Promise.all([ListApi.getCourses(), ListApi.getPlan()]);
} catch (e) {
  list.innerHTML = `<p class="empty">データを読み込めませんでした（${esc(e.message)}）。</p>`;
  throw e;
}

const byId = new Map(data.courses.map((c) => [c.id, c]));

// 画面が覚えている値。planUntil：履修予定をどの学期まで含めるか
const state = { planUntil: "4後", plan: {} };
Object.assign(state, readSavedPlan(saved, new Set(byId.keys())));
$("listProfile").textContent = `${ENTRANCE}年度入学・${COURSE_TYPES[COURSE_TYPE]}`;

// 計画を丸ごとサーバーに保存する（入学年度とコースは固定の値を送る。待たずに次の操作ができる。失敗したら知らせる）
// 保存は 1 つずつ順番に送る。続けて変えても、前の保存が終わってから次を送るので、
// 古い内容があとから届いて最後の変更を消すことはない。
// 待っている間に何度変えても、次に送るのは 1 回だけ（送る直前の、いちばん新しい内容）。
let saving = Promise.resolve(); // いま送っている保存（終わったら次を送る）
let waiting = false; // 次の保存がもう順番待ちに入っているか
function save() {
  if (waiting) return saving; // 順番待ちの保存が、送るときに新しい内容を持っていく
  waiting = true;
  saving = saving.then(() => {
    waiting = false;
    return ListApi.savePlan({ ...state, entrance: ENTRANCE, courseType: COURSE_TYPE }).catch((e) =>
      showToast(`保存できませんでした：${e.message}`),
    );
  });
  return saving;
}

// 判定するための材料
const context = () =>
  makeContext({ allCourses: data.courses, byId, plan: state.plan, courseType: COURSE_TYPE, rules: data.rules });

// ==== 一覧の部品（HTML を作るだけ） ====

// 科目名の下に並ぶタグ
function tagsHtml(c) {
  const tags = [`<span class="tag kind-${esc(c.kind)}">${esc(c.kind)} ${c.credits}単位</span>`];
  for (const p of ["PC", "DE", "HM", "NS"]) {
    const m = c.prog[p];
    if (m && m !== "必") tags.push(`<span class="tag p-${esc(m)}">${p}${esc(m)}</span>`);
  }
  for (const t of c.terms) tags.push(`<span class="tag std">標準 ${TERM_LABEL(t)}</span>`);
  return tags.join("");
}

// 学期のプルダウンの中身（どの行も同じ）
const termOptions =
  `<option value="">未登録</option>` + TERMS.map((t) => `<option value="${t}">${TERM_LABEL(t)}</option>`).join("");

// 1 回分の入力欄（学期・点数・状態）。a が null なら、まだ登録していない空の欄
function attemptHtml(c, a, i, total) {
  const st = attemptStatus(a);
  const no = total > 1 ? `<span class="attempt-no">${i === 0 ? "初回" : `再履修${total > 2 ? i : ""}`}</span>` : "";

  return `<div class="attempt ${st.key}" data-i="${i}">
      ${no}
      <select class="term-sel" data-i="${i}" aria-label="${esc(c.name)}の履修学期（${i + 1}回目）">${termOptions}</select>
      <input class="score" type="number" min="0" max="100" step="1" inputmode="numeric" data-i="${i}"
        placeholder="点数" aria-label="${esc(c.name)}の点数（${i + 1}回目）" ${a ? "" : "disabled"}
        value="${a && a.score != null ? a.score : ""}">
      <span class="status">${st.label}</span>
    </div>`;
}

// 科目 1 行（科目名・タグ・回ごとの入力欄・再履修ボタン）
function rowHtml(c) {
  const s = summaryOf(state.plan[c.id]);
  const attempts = s.attempts.length ? s.attempts : [null];

  return `<div class="course ${s.status.key}" data-id="${c.id}">
    <div class="course-main">
      <span class="name">${esc(c.name)}</span>
      <div class="tags">${tagsHtml(c)}</div>
    </div>
    <div class="course-input">
      ${attempts.map((a, i) => attemptHtml(c, a, i, s.attempts.length)).join("")}
      ${s.canRetake ? `<button class="retake-btn" data-retake="${c.id}">＋ 再履修を追加</button>` : ""}
    </div>
  </div>`;
}

// ==== 描く ====

// innerHTML のあとで、プルダウンに選んである学期を入れる
function fillSelects(row) {
  const attempts = state.plan[row.dataset.id]?.attempts || [];
  row.querySelectorAll(".term-sel").forEach((sel) => {
    sel.value = attempts[Number(sel.dataset.i)]?.term || "";
  });
}

// 科目の一覧をまるごと描き直す（学部・分野が変わるところに見出しを入れる）
function renderList() {
  const html = [];
  let lastGroup = null;
  for (const c of context().courses) {
    const group = c.group ? `${c.dept}　${c.group}` : c.dept;
    if (group !== lastGroup) {
      html.push(`<div class="group-head">${esc(group)}</div>`);
      lastGroup = group;
    }
    html.push(rowHtml(c));
  }
  list.innerHTML = html.join("") || `<p class="empty">該当する科目がありません</p>`;
  list.querySelectorAll(".course").forEach(fillSelects);
}

// 1 科目だけ描き直し、入力中の欄にフォーカスを戻す（全体を作り直すと遅く、カーソルも外れるため）
function updateRow(id) {
  const row = list.querySelector(`.course[data-id="${id}"]`);
  if (row) {
    const f = document.activeElement;
    const focus = row.contains(f) && f.dataset.i != null ? { cls: f.classList[0], i: f.dataset.i } : null;

    const tmp = document.createElement("div");
    tmp.innerHTML = rowHtml(byId.get(id));
    const fresh = tmp.firstElementChild;
    row.replaceWith(fresh);
    fillSelects(fresh);

    if (focus) fresh.querySelector(`.${focus.cls}[data-i="${focus.i}"]`)?.focus();
  }
}

// 画面全体を描く
function render() {
  renderList();
}

// ==== 操作 ====

// 学期・点数を変えた
list.addEventListener("change", (e) => {
  const row = e.target.closest(".course");
  if (!row || e.target.dataset.i == null) return;
  const id = row.dataset.id;
  const i = Number(e.target.dataset.i);
  const p = state.plan[id];

  if (e.target.classList.contains("term-sel")) {
    const term = e.target.value;
    if (!term) {
      // 「未登録」に戻した：その回を消す
      if (p) p.attempts.splice(i, 1);
      if (!p || !p.attempts.length) delete state.plan[id];
    } else if (!p) {
      state.plan[id] = { attempts: [{ term, score: null }] };
    } else if (p.attempts.some((a, j) => j !== i && a.term === term)) {
      // 同じ学期の回はもうある：選ぶ前の学期に戻す
      e.target.value = p.attempts[i]?.term || "";
      return;
    } else {
      p.attempts[i] = { term, score: p.attempts[i]?.score ?? null };
      sortAttempts(p.attempts);
    }
  } else if (e.target.classList.contains("score")) {
    if (!p?.attempts[i]) return;
    p.attempts[i].score = cleanScore(e.target.value.trim());
  }

  save();
  updateRow(id);
});

// 点数欄で Enter を押したら確定する
list.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.classList.contains("score")) e.target.blur();
});

// 再履修を足す
list.addEventListener("click", (e) => {
  const retake = e.target.closest("[data-retake]");
  if (!retake) return;
  const id = retake.dataset.retake;
  const attempts = state.plan[id].attempts;
  const next = TERMS[Math.min(termIndex(attempts[attempts.length - 1].term) + 1, TERMS.length - 1)];
  attempts.push({ term: next, score: null });
  sortAttempts(attempts);
  save();
  updateRow(id);
  list.querySelector(`.course[data-id="${id}"] .term-sel[data-i="${attempts.length - 1}"]`)?.focus();
});

// ==== PDF から読み込む（読み取り結果を窓で確かめてから、チェックした行だけ入れる） ====
const importDialog = $("importDialog");
const importBody = $("importBody");
let importResult = null;

const closeButton = (label = "閉じる") => `<div class="import-actions"><button value="cancel">${label}</button></div>`;

$("pdfImportBtn").addEventListener("click", () => $("pdfInput").click());
$("pdfInput").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  importResult = null;
  importBody.innerHTML = `<h2 id="importTitle">PDF を読み取っています…</h2><p class="import-meta">${esc(file.name)}</p>`;
  importDialog.showModal();
  try {
    importResult = await readPdf(file, data.courses);
    renderImport();
  } catch (err) {
    importBody.innerHTML = `<h2 id="importTitle">読み取れませんでした</h2>
      <p class="import-meta">${esc(err.message || String(err))}</p>${closeButton()}`;
  }
});

// 読み取り結果の表と「取り込む」ボタン
function renderImport() {
  const r = importResult;
  if (!r.isGrades || !r.rows.length) {
    importBody.innerHTML = `<h2 id="importTitle">取り込める内容が見つかりませんでした</h2>
      <p class="import-meta">名城大学の「試験成績一覧表」の PDF を選んでください。</p>${closeButton()}`;
    return;
  }
  const ok = r.rows.filter((x) => !x.problem).length;
  importBody.innerHTML = `
    <h2 id="importTitle">試験成績一覧表の読み取り結果</h2>
    <p class="import-meta">${r.issued ? `発行日 ${esc(r.issued)} ／ ` : ""}${r.rows.length} 行のうち ${ok} 行を取り込めます</p>
    <p class="import-meta">点数のある科目は、その学期の点数として入れます（同じ学期の回があれば上書き）。「履修中」は予定として入れます。</p>
    <div class="import-table-wrap"><table class="import-table">
      <thead><tr><th></th><th>PDF の科目名</th><th>このアプリの科目</th><th>学期</th><th>結果</th></tr></thead>
      <tbody>${r.rows
        .map(
          (x, i) => `<tr class="${x.problem ? "is-ng" : ""}">
          <td><input type="checkbox" data-row="${i}" ${x.problem ? "disabled" : "checked"} aria-label="${esc(x.pdfName)}を取り込む"></td>
          <td>${esc(x.pdfName)}</td>
          <td>${x.course ? esc(x.course.name) : "—"}</td>
          <td>${x.term ? TERM_LABEL(x.term) : "—"}</td>
          <td>${esc(x.problem || x.note || (x.score != null ? `${x.score}点` : x.result))}</td>
        </tr>`,
        )
        .join("")}</tbody>
    </table></div>
    <div class="import-actions">
      <button value="cancel">やめる</button>
      <button value="apply" class="primary">取り込む</button>
    </div>`;
}

// チェックした行を計画に入れて保存する
importBody.addEventListener("submit", (e) => {
  const r = importResult;
  importResult = null;
  if (e.submitter?.value !== "apply" || !r) return;
  let count = 0;
  importBody.querySelectorAll("input[data-row]:checked").forEach((box) => {
    const x = r.rows[Number(box.dataset.row)];
    if (!x || x.problem) return;
    const p = (state.plan[x.course.id] ||= { attempts: [] });
    const same = p.attempts.find((a) => a.term === x.term);
    if (!same) p.attempts.push({ term: x.term, score: x.score });
    else if (x.score != null) same.score = x.score;
    sortAttempts(p.attempts);
    count++;
  });
  save();
  render();
  showToast(`${count} 科目を取り込みました`);
});

// ==== 最初に描く ====
render();
