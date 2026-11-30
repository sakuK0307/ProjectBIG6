// 履修リスト画面の動き（表示・入力・保存・サイドバー・PDF の取り込み）。説明は docs/ListPage.md。

(async () => {
  const {
    TERMS,
    TERM_LABEL,
    ENTRANCE_YEARS,
    COURSE_TYPES,
    termIndex,
    sortAttempts,
    cleanScore,
    fmtCredit,
    inCourseType,
    termsOf: termsOfIn,
    notCountedFor: notCountedForIn,
    readSavedPlan,
    attemptStatus,
    summaryOf,
    attemptWarning: attemptWarningIn,
    makeContext,
    countedCourses,
    evaluate,
    judgments,
  } = ListRules;

  let DATA, SAVED;
  try {
    [DATA, SAVED] = await Promise.all([ListApi.getCourses(), ListApi.getPlan()]);
  } catch (e) {
    document.getElementById("sheetBody").innerHTML =
      `<p class="empty">データを読み込めませんでした（${String(e.message).replace(/[<>&]/g, "")}）。</p>`;

    throw e;
  }

  const ALL_COURSES = DATA.courses || [];

  const TIMETABLE_YEAR = DATA.timetableYear || 2026;

  // 名城大学シラバス（Campusmate-J）の講義ページ
  const SYLLABUS_URL = (code) =>
    "https://gkmsyllabus.meijo-u.ac.jp/camweb/slbssbdr.do" +
    `?value(risyunen)=${TIMETABLE_YEAR}&value(semekikn)=1` +
    `&value(kougicd)=${encodeURIComponent(code)}&value(crclumcd)=12205`;

  const byId = new Map(ALL_COURSES.map((c) => [c.id, c]));

  const RULES = DATA.rules;

  const state = {
    term: "3前",
    entrance: 2025,
    courseType: "advanced",
    plan: {},
    search: "",
    dept: "",
    prog: "",
    show: "",
  };

  Object.assign(state, readSavedPlan(SAVED, new Set(byId.keys())));

  // 今のコース・入学年度で判定するための材料（呼ぶたびに今の state で作る）
  const context = () =>
    makeContext({
      allCourses: ALL_COURSES,
      byId,
      plan: state.plan,
      courseType: state.courseType,
      entrance: state.entrance,
      rules: RULES,
    });

  const courses = () => context().courses;

  const termsOf = (c) => termsOfIn(c, state.entrance);

  const notCountedFor = (c, entrance, type) => notCountedForIn(c, entrance, type, RULES);

  const attemptWarning = (c, a) => attemptWarningIn(c, a, { timetableYear: TIMETABLE_YEAR, entrance: state.entrance });

  // 履修計画を丸ごと保存する。変更のたびに呼ぶ
  const save = () => {
    ListApi.savePlan({ term: state.term, entrance: state.entrance, courseType: state.courseType, plan: state.plan });
  };

  // document.getElementById の短縮
  const $ = (id) => document.getElementById(id);

  const app = $("app");
  const list = $("sheetBody");
  const popover = $("popover");

  // HTML に入れる文字をエスケープする（科目名などに < があっても崩れないように）
  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch],
    );

  for (const d of new Set(ALL_COURSES.map((c) => c.dept))) {
    const o = document.createElement("option");
    o.value = d;
    o.textContent = d;
    $("deptFilter").appendChild(o);
  }

  const termOptions =
    `<option value="">未登録</option>` + TERMS.map((t) => `<option value="${t}">${TERM_LABEL(t)}</option>`).join("");

  // 科目名の下に並ぶタグ
  function tagsHtml(c) {
    const tags = [`<span class="tag kind-${esc(c.kind)}">${esc(c.kind)} ${fmtCredit(c.credits)}単位</span>`];

    const progs = state.prog ? [state.prog] : ["PC", "DE", "HM", "NS"];
    for (const p of progs) {
      const m = c.prog[p];

      if (m && m !== "必") tags.push(`<span class="tag p-${esc(m)}">${p}${esc(m)}</span>`);
    }

    for (const t of termsOf(c)) {
      const now = t === state.term ? " is-now" : "";
      tags.push(`<span class="tag std${now}">標準 ${TERM_LABEL(t)}</span>`);
    }

    if (c.kind === "自由") tags.push(`<span class="tag free">卒業要件に数えない（自由科目）</span>`);

    if (c.note) tags.push(`<span class="tag">${esc(c.note)}</span>`);

    if (notCountedFor(c, state.entrance, state.courseType)) {
      tags.push(`<span class="tag not-counted">卒業要件に数えない（${state.entrance}年度入学）</span>`);
    }
    return tags.join("");
  }

  // 1 回分の入力欄（学期・点数・状態）
  function attemptHtml(c, a, i, total) {
    const st = a ? attemptStatus(a) : { key: "", label: "" };

    const no = total > 1 ? `<span class="attempt-no">${i === 0 ? "初回" : `再履修${total > 2 ? i : ""}`}</span>` : "";
    const warn = attemptWarning(c, a);

    return `<div class="attempt ${st.key}" data-i="${i}">
        ${no}
        <select class="term-sel" data-i="${i}" aria-label="${esc(c.name)}の履修学期（${i + 1}回目）">${termOptions}</select>
        <input class="score" type="number" min="0" max="100" step="1" inputmode="numeric" data-i="${i}"
          placeholder="点数" aria-label="${esc(c.name)}の点数（${i + 1}回目）" ${a ? "" : "disabled"}
          value="${a && a.score != null ? a.score : ""}">
        <span class="status">${st.label}</span>
      </div>${warn ? `<p class="attempt-warn">⚠ ${esc(warn)}</p>` : ""}`;
  }

  // 科目 1 行（科目名・タグ・回ごとの入力欄・再履修ボタン）
  function rowHtml(c) {
    const s = summaryOf(state.plan[c.id]);

    const attempts = s.attempts.length ? s.attempts : [null];

    return `<div class="course ${s.status.key}" data-id="${c.id}">
      <div class="course-main">
        <button class="name-btn" data-detail="${c.id}">${esc(c.name)}</button>
        <div class="tags">${tagsHtml(c)}</div>
      </div>
      <div class="course-input">
        ${attempts.map((a, i) => attemptHtml(c, a, i, s.attempts.length)).join("")}
        ${s.canRetake ? `<button class="retake-btn" data-retake="${c.id}">＋ 再履修を追加</button>` : ""}
      </div>
    </div>`;
  }

  // innerHTML のあとで、プルダウンに選んである学期を入れる
  function fillSelects(row) {
    const attempts = state.plan[row.dataset.id]?.attempts || [];
    row.querySelectorAll(".term-sel").forEach((sel) => {
      sel.value = attempts[Number(sel.dataset.i)]?.term || "";
    });
  }

  // 今の検索・絞り込みで表示する科目か
  function visible(c) {
    if (state.dept && c.dept !== state.dept) return false;
    if (state.search.trim() && !c.name.includes(state.search.trim())) return false;
    if (state.prog && !c.prog[state.prog]) return false;
    if (state.show === "planned" && !state.plan[c.id]) return false;
    if (state.show === "unplanned" && state.plan[c.id]) return false;

    if (state.show === "grade" && !termsOf(c).includes(state.term)) return false;
    return true;
  }

  // 科目の一覧をまるごと描き直す
  function renderList() {
    const html = [];

    let lastGroup = null;
    for (const c of courses()) {
      if (!visible(c)) continue;

      const group = c.group ? `${c.dept}　${c.group}` : c.dept;
      if (group !== lastGroup) {
        html.push(`<div class="group-head">${esc(group)}</div>`);
        lastGroup = group;
      }
      html.push(rowHtml(c));
    }

    list.innerHTML = html.join("") || `<p class="empty">該当する科目がありません</p>`;

    list.querySelectorAll(".course").forEach(fillSelects);
    renderTotal();
  }

  // 一覧の上の「修得 ○ ＋ 予定 ○ 単位」
  function renderTotal() {
    const { isCounted } = context();

    const entries = Object.entries(state.plan)
      .map(([id, p]) => ({ c: byId.get(id), p }))
      .filter((x) => isCounted(x.c));

    const sum = (f) => entries.filter(f).reduce((s, x) => s + x.c.credits, 0);
    const passed = sum((x) => summaryOf(x.p).earned);
    const planned = sum((x) => {
      const s = summaryOf(x.p);
      return !s.earned && s.planned;
    });
    $("sheetTotal").innerHTML =
      `修得 <strong>${fmtCredit(passed)}</strong> ＋ 予定 <strong>${fmtCredit(planned)}</strong> 単位`;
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
    renderTotal();

    if (!sidebar.hidden) renderSidebar();
  }

  list.addEventListener("change", (e) => {
    const row = e.target.closest(".course");
    if (!row || e.target.dataset.i == null) return;
    const id = row.dataset.id;
    const i = Number(e.target.dataset.i);
    const p = state.plan[id];
    if (e.target.classList.contains("term-sel")) {
      const term = e.target.value;

      if (!term) {
        if (p) p.attempts.splice(i, 1);
        if (!p || !p.attempts.length) delete state.plan[id];
      } else if (!p) {
        state.plan[id] = { attempts: [{ term, score: null }] };
      } else if (p.attempts.some((a, j) => j !== i && a.term === term)) {
        e.target.value = p.attempts[i]?.term || "";
        showToast(`${TERM_LABEL(term)}の回はすでにあります`);
        return;
      } else {
        p.attempts[i] = { term, score: p.attempts[i]?.score ?? null };
        sortAttempts(p.attempts);

        delete p.code;
      }
    } else if (e.target.classList.contains("score")) {
      if (!p?.attempts[i]) return;

      p.attempts[i].score = cleanScore(e.target.value.trim());
    }
    save();

    if (state.show === "planned" || state.show === "unplanned") renderList();
    else updateRow(id);
  });

  list.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.classList.contains("score")) e.target.blur();
  });

  list.addEventListener("click", (e) => {
    const retake = e.target.closest("[data-retake]");
    if (retake) {
      const id = retake.dataset.retake;
      const attempts = state.plan[id].attempts;

      const next = TERMS[Math.min(termIndex(attempts[attempts.length - 1].term) + 1, TERMS.length - 1)];
      attempts.push({ term: next, score: null });
      sortAttempts(attempts);
      save();
      updateRow(id);

      list.querySelector(`.course[data-id="${id}"] .term-sel[data-i="${attempts.length - 1}"]`)?.focus();
      return;
    }
    const nameBtn = e.target.closest("[data-detail]");
    if (nameBtn) {
      e.stopPropagation();
      openCourseDetail(byId.get(nameBtn.dataset.detail), nameBtn);
    }
  });

  // 開講クラス 1 つ分（押すとシラバスを開く）
  function offerLine(o) {
    const slots = (o.slots || []).length
      ? `${o.slots[0].day}${o.slots.map((x) => x.period).join("・")}限`
      : `${o.day || ""}${o.period ? o.period + "限" : "（時限未定）"}`;
    const tags = [
      o.retake ? "再履修" : o.cls ? `${o.cls}クラス` : "",
      o.biweekly ? `隔週${o.biweekly}` : "",
    ]
      .filter(Boolean)
      .join("・");

    return `<li><a href="${SYLLABUS_URL(o.code)}" target="_blank" rel="noopener">
        <strong>${esc(slots)}</strong> ${esc(o.room || "")}
        <small>${tags ? esc(tags) + " ／ " : ""}${esc(o.teacher || "")}（${esc(o.code)}）${o.note ? "<br>" + esc(o.note) : ""}</small>
      </a></li>`;
  }

  // 科目名を押したときの窓（開講クラスと履修の状況）
  function openCourseDetail(c, anchor) {
    const s = summaryOf(state.plan[c.id]);

    const term = s.attempts.length ? s.attempts[s.attempts.length - 1].term : c.terms[0];

    const history = s.attempts
      .map((a) => `${TERM_LABEL(a.term)} ${a.score == null ? "予定" : `${a.score}点`}`)
      .join("、");

    const progs = Object.entries(c.prog)
      .filter(([, v]) => v)
      .map(([k, v]) => `${k}:${v}`)
      .join(" ");

    const bySem = { 前期: [], 後期: [], 通年: [] };
    for (const o of c.offers || []) (bySem[o.sem] ||= []).push(o);

    const first = term && term[1] === "後" ? "後期" : "前期";
    const order = [first, first === "前期" ? "後期" : "前期", "通年"];
    const sections = order
      .filter((sem) => bySem[sem]?.length)
      .map(
        (sem) =>
          `<p class="meta sem">${sem}の開講クラス（タッチでシラバス）</p><ul class="offers">${bySem[sem].map(offerLine).join("")}</ul>`,
      )
      .join("");
    showPopover(
      `
      <h3>${esc(c.name)}</h3>
      <p class="meta">${esc(c.kind)} ${fmtCredit(c.credits)}単位 ／ 標準：${c.terms.map(TERM_LABEL).join("・") || "—"}</p>
      ${history ? `<p class="meta">履修：${esc(history)}</p>` : ""}
      ${progs ? `<p class="meta">プログラム指定 ${esc(progs)}</p>` : ""}
      ${sections || `<p class="empty">${TIMETABLE_YEAR}年度の時間割表に開講情報がありません</p>`}`,
      anchor,
    );
  }

  // 窓をボタンの近くに、画面からはみ出さないように出す
  function showPopover(html, anchor) {
    popover.innerHTML = html;
    popover.hidden = false;
    const r = anchor.getBoundingClientRect();
    const w = popover.offsetWidth,
      h = popover.offsetHeight;

    const left = Math.min(r.left, window.innerWidth - w - 8);
    let top = r.bottom + 4;

    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 4);
    popover.style.left = `${Math.max(8, left)}px`;
    popover.style.top = `${top}px`;
  }

  // 窓を閉じる（外を押した・Esc・スクロール）
  const hidePopover = () => {
    popover.hidden = true;
  };
  document.addEventListener("click", (e) => {
    if (!popover.hidden && !popover.contains(e.target)) hidePopover();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hidePopover();
  });
  $("sheetScroll").addEventListener("scroll", hidePopover);

  const termSel = $("headerTerm");
  termSel.value = state.term;
  termSel.addEventListener("change", () => {
    state.term = termSel.value;
    save();
    render();
  });

  const entranceSel = $("entranceYear");
  entranceSel.value = String(state.entrance);
  entranceSel.addEventListener("change", () => {
    state.entrance = Number(entranceSel.value);
    save();
    hidePopover();
    render();
  });

  const courseSel = $("courseType");
  courseSel.value = state.courseType;
  courseSel.addEventListener("change", () => {
    state.courseType = courseSel.value;
    save();
    hidePopover();
    render();
  });

  $("search").addEventListener("input", (e) => {
    state.search = e.target.value;
    renderList();
  });
  $("deptFilter").addEventListener("change", (e) => {
    state.dept = e.target.value;
    renderList();
  });
  $("progFilter").addEventListener("change", (e) => {
    state.prog = e.target.value;
    renderList();
  });
  $("showFilter").addEventListener("change", (e) => {
    state.show = e.target.value;
    renderList();
  });

  const toast = $("toast");
  let toastTimer;

  // 画面の下に短い知らせを出す
  function showToast(text) {
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 1800);
  }

  document.querySelectorAll("[data-stub]").forEach((b) =>
    b.addEventListener("click", () => {
      showToast(`「${b.dataset.stub}」はまだ実装されていません`);
    }),
  );

  const sidebar = $("sidebar");
  const sidebarToggle = $("sidebarToggle");

  const openProgs = new Set(["DE"]);

  // 卒業判定サイドバー（学年ごとの単位・プログラムごとの 9 項目・判定）
  function renderSidebar() {
    $("sidebarCourse").textContent = `${state.entrance}年度入学・${COURSE_TYPES[state.courseType]}`;

    const ctx = context();
    const counted = countedCourses(ctx);

    const sumTerms = (terms) =>
      counted.filter((x) => terms.includes(summaryOf(x.p).countTerm)).reduce((s, x) => s + x.c.credits, 0);

    const total = counted.reduce((s, x) => s + x.c.credits, 0);

    let rows = `<tr><th>学年</th><th>学期</th><th class="num">単位</th></tr>`;
    for (const y of ["1", "2", "3", "4"]) {
      ["前", "後"].forEach((h, i) => {
        const t = y + h;
        const cur = t === state.term ? ' class="is-current"' : "";
        const yearCell =
          i === 0
            ? `<th rowspan="2" class="year">${y}年<small>${fmtCredit(sumTerms([y + "前", y + "後"]))} 単位</small></th>`
            : "";
        rows += `<tr${cur}>${yearCell}<td class="half">${h}期</td><td>${fmtCredit(sumTerms([t]))} 単位</td></tr>`;
      });
    }
    rows += `<tr class="total"><th colspan="2">合計</th><td>${fmtCredit(total)} 単位</td></tr>`;
    $("yearTable").innerHTML = rows;

    const all = evaluate(ctx, null);
    $("judgeList").innerHTML = judgmentsHtml(ctx, all);

    $("progList").innerHTML = all.programs
      .map(
        ({ p, name, rows, done, needed }) => `
      <details class="prog" data-prog="${p}" ${openProgs.has(p) ? "open" : ""}>
        <summary>${p}<small class="prog-name">${name}</small>
          <span class="badge ${done ? "ok" : ""}">${done ? "修了" : `残り最低${fmtCredit(needed)}科目`}</span></summary>
        <ul class="req-list">${rows
          .map(
            (r) => `
          <li class="${r.got < r.need ? "short" : ""}"><span>${r.label}</span>
            <span class="val">${fmtCredit(r.got)} / ${r.need}</span>
            <progress value="${Math.min(r.got, r.need)}" max="${r.need}"></progress></li>`,
          )
          .join("")}
        </ul></details>`,
      )
      .join("");
  }

  // 判定の結果をサイドバーの HTML にする
  function judgmentsHtml(ctx, all) {
    const items = judgments(ctx, all);

    const bar = (m) => {
      const ok = m.less ? m.got <= m.need : m.got >= m.need;

      const value = m.less ? (m.got <= m.need ? 1 : m.need / m.got) : Math.min(m.got / m.need, 1);
      return `<li class="${ok ? "" : "short"}"><span>${m.label}</span>
          <span class="val">${fmtCredit(m.got)}${m.less ? `（${m.need}以内）` : ` / ${m.need}`} ${m.unit}</span>
          <progress value="${value}" max="1"></progress></li>`;
    };
    return items
      .map(
        (x) => `
      <li class="${x.ok ? "ok" : "ng"}">
        <div class="judge-top">
          <span class="judge-title">${x.title}</span>
          <span class="badge ${x.ok ? "ok" : ""}">${x.ok ? (x.optional ? "認定" : "可") : x.optional ? "未認定" : "未充足"}</span>
        </div>
        <ul class="req-list">${x.metrics.map(bar).join("")}</ul>
        <small>${esc(x.note)}</small>
      </li>`,
      )
      .join("");
  }

  $("progList").addEventListener(
    "toggle",
    (e) => {
      const d = e.target.closest("details");
      if (d) d.open ? openProgs.add(d.dataset.prog) : openProgs.delete(d.dataset.prog);
    },
    true,
  );

  // サイドバーを開く・閉じる（閉じている間は計算しない）
  const setSidebar = (open) => {
    sidebar.hidden = !open;

    app.classList.toggle("has-sidebar", open);

    sidebarToggle.setAttribute("aria-expanded", String(open));
    if (open) renderSidebar();
  };

  sidebarToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    setSidebar(sidebar.hidden);
  });
  $("sidebarClose").addEventListener("click", () => setSidebar(false));

  window.addEventListener("listapi:save-error", (e) => {
    showToast(`保存できませんでした：${e.detail?.message || ""}`);
  });

  const importDialog = $("importDialog");
  const importBody = $("importBody");

  let importResult = null;

  $("pdfImportBtn").addEventListener("click", () => $("pdfInput").click());
  $("pdfInput").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    importBody.innerHTML = `<h2 id="importTitle">PDF を読み取っています…</h2><p class="import-meta">${esc(file.name)}</p>`;

    importDialog.showModal();
    try {
      importResult = await window.PdfImport.read(file, {
        courses: ALL_COURSES,
        inCourseType,
        fallbackType: state.courseType,
      });
      renderImport();
    } catch (err) {
      importBody.innerHTML = `<h2 id="importTitle">読み取れませんでした</h2>
        <p class="import-meta">${esc(err.message || String(err))}</p>
        <div class="import-actions"><button value="cancel">閉じる</button></div>`;
    }
  });

  // PDF の読み取り結果と「取り込む」ボタンを出す
  function renderImport() {
    const r = importResult;

    if (!r.kind || !r.rows.length) {
      importBody.innerHTML = `<h2 id="importTitle">取り込める内容が見つかりませんでした</h2>
        <p class="import-meta">名城大学の「試験成績一覧表」または「履修登録科目確認通知書」の PDF を選んでください。</p>
        <div class="import-actions"><button value="cancel">閉じる</button></div>`;
      return;
    }
    const meta = [
      r.issued && `発行日 ${r.issued}`,
      r.entrance && `${r.entrance}年度入学`,
      r.courseType && COURSE_TYPES[r.courseType],
    ]
      .filter(Boolean)
      .join("・");

    const changeMeta =
      (r.entrance && r.entrance !== state.entrance) || (r.courseType && r.courseType !== state.courseType);

    const ok = r.rows.filter((x) => !x.problem).length;

    importBody.innerHTML = `
      <h2 id="importTitle">${esc(r.title)}の読み取り結果</h2>
      <p class="import-meta">${esc(meta)} ／ ${r.rows.length}行のうち ${ok}行を取り込めます</p>
      <p class="import-meta">${
        r.kind === "grades"
          ? "点数のある科目は、その学期の点数として入れます（同じ学期の回があれば上書き）。「履修中」は予定として入れます。"
          : "登録した科目を、その学期の予定として入れます（点数が入っている回はそのまま）。"
      }</p>
      ${
        changeMeta
          ? `<label class="import-check"><input type="checkbox" id="importMeta" checked>
        入学年度とコースを PDF に合わせる（今：${state.entrance}年度入学・${COURSE_TYPES[state.courseType]}）</label>`
          : ""
      }
      <div class="import-table-wrap"><table class="import-table">
        <thead><tr><th></th><th>PDF の科目名</th><th>このアプリの科目</th><th>学期</th><th>結果</th></tr></thead>
        <tbody>${r.rows
          .map(
            (x, i) => `
          <tr class="${x.problem ? "is-ng" : ""}">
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
        <button value="apply" class="primary" id="importApply">取り込む</button>
      </div>`;
  }

  importBody.addEventListener("submit", (e) => {
    if (e.submitter?.value === "apply" && importResult) applyImport();
    importResult = null;
  });

  // チェックした行を履修計画に入れて保存する
  function applyImport() {
    const r = importResult;

    if ($("importMeta")?.checked) {
      if (r.entrance && ENTRANCE_YEARS.includes(r.entrance)) state.entrance = r.entrance;
      if (r.courseType) state.courseType = r.courseType;
      entranceSel.value = String(state.entrance);
      courseSel.value = state.courseType;
    }
    let count = 0;
    importBody.querySelectorAll("input[data-row]:checked").forEach((box) => {
      const x = r.rows[Number(box.dataset.row)];
      if (!x || x.problem) return;

      const p = (state.plan[x.course.id] ||= { attempts: [] });
      const same = p.attempts.find((a) => a.term === x.term);

      if (r.kind === "grades") {
        if (same) {
          if (x.score != null) same.score = x.score;
        } else p.attempts.push({ term: x.term, score: x.score });
      } else if (!same) {
        p.attempts.push({ term: x.term, score: null });
      }

      if (x.code) p.code = x.code;
      sortAttempts(p.attempts);
      count++;
    });
    save();
    render();
    showToast(`${count}科目を取り込みました`);
  }

  // 画面全体（一覧と、開いていればサイドバー）を描く
  function render() {
    renderList();
    if (!sidebar.hidden) renderSidebar();
  }

  render();
})();
