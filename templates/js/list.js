// 履修リスト画面の動き（一覧の表示と入力・再履修・科目名を押したときの窓）。説明は docs/ListPage.md、共通部分は docs/Common.md。
// 並び：道具 → 科目の窓 → はじめに → 一覧の部品 → 描く → 操作 → 最初に描く

(async () => {
  const { $, esc, TERMS, PASS, TERM_LABEL, termIndex, termsOf, sortAttempts, summaryOf, showToast } = Utils;

  // ==== このページだけの道具 ====

  // 入力された点数を 0〜100 の整数か null（予定）にそろえる
  const cleanScore = (v) =>
    v === "" || Number.isNaN(Number(v)) ? null : Math.max(0, Math.min(100, Math.round(Number(v))));

  // 1 回分の状態（修得・不可・予定）
  const attemptStatus = (a) => {
    if (!a) return { key: "", label: "" };
    if (a.score == null) return { key: "is-plan", label: "予定" };
    return a.score >= PASS ? { key: "is-pass", label: "修得" } : { key: "is-fail", label: "不可" };
  };

  // ==== 科目名を押したときの窓（開講クラスとシラバスへのリンク、履修の状況） ====
  const CourseDetail = (() => {
    const popover = $("popover");

    // 名城大学シラバス（Campusmate-J）の講義ページ
    const syllabusUrl = (code, year) =>
      "https://gkmsyllabus.meijo-u.ac.jp/camweb/slbssbdr.do" +
      `?value(risyunen)=${year}&value(semekikn)=1` +
      `&value(kougicd)=${encodeURIComponent(code)}&value(crclumcd)=12205`;

    // 開講クラス 1 つ分（押すとシラバスを開く）
    function offerLine(o, year) {
      const slots = (o.slots || []).length
        ? `${o.slots[0].day}${o.slots.map((x) => x.period).join("・")}限`
        : `${o.day || ""}${o.period ? o.period + "限" : "（時限未定）"}`;
      const tags = [o.retake ? "再履修" : o.cls ? `${o.cls}クラス` : "", o.biweekly ? `隔週${o.biweekly}` : ""]
        .filter(Boolean)
        .join("・");

      return `<li><a href="${syllabusUrl(o.code, year)}" target="_blank" rel="noopener">
          <strong>${esc(slots)}</strong> ${esc(o.room || "")}
          <small>${tags ? esc(tags) + " ／ " : ""}${esc(o.teacher || "")}（${esc(o.code)}）${o.note ? "<br>" + esc(o.note) : ""}</small>
        </a></li>`;
    }

    // 窓をボタンの近くに、画面からはみ出さないように出す
    function show(html, anchor) {
      popover.innerHTML = html;
      popover.hidden = false;
      const r = anchor.getBoundingClientRect();
      const w = popover.offsetWidth;
      const h = popover.offsetHeight;

      const left = Math.min(r.left, window.innerWidth - w - 8);
      let top = r.bottom + 4;
      if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 4);

      popover.style.left = `${Math.max(8, left)}px`;
      popover.style.top = `${top}px`;
    }

    // 窓を開く。c：科目、anchor：押されたボタン、attempts：履修した回、year：時間割表の年度
    function open(c, anchor, { attempts = [], year }) {
      const term = attempts.length ? attempts[attempts.length - 1].term : c.terms[0];

      const history = attempts
        .map((a) => `${TERM_LABEL(a.term)} ${a.score == null ? "予定" : `${a.score}点`}`)
        .join("、");

      const progs = Object.entries(c.prog)
        .filter(([, v]) => v)
        .map(([k, v]) => `${k}:${v}`)
        .join(" ");

      // 開講クラスを学期ごとに分け、履修する（標準の）学期を先に出す
      const bySem = { 前期: [], 後期: [], 通年: [] };
      for (const o of c.offers || []) (bySem[o.sem] ||= []).push(o);

      const first = term && term[1] === "後" ? "後期" : "前期";
      const order = [first, first === "前期" ? "後期" : "前期", "通年"];
      const sections = order
        .filter((sem) => bySem[sem]?.length)
        .map(
          (sem) =>
            `<p class="meta sem">${sem}の開講クラス（タッチでシラバス）</p><ul class="offers">${bySem[sem].map((o) => offerLine(o, year)).join("")}</ul>`,
        )
        .join("");

      show(
        `<h3>${esc(c.name)}</h3>
        <p class="meta">${esc(c.kind)} ${c.credits}単位 ／ 標準：${c.terms.map(TERM_LABEL).join("・") || "—"}</p>
        ${history ? `<p class="meta">履修：${esc(history)}</p>` : ""}
        ${progs ? `<p class="meta">プログラム指定 ${esc(progs)}</p>` : ""}
        ${sections || `<p class="empty">${year}年度の時間割表に開講情報がありません</p>`}`,
        anchor,
      );
    }

    // 窓を閉じる（外を押した・Esc。スクロールなどで閉じるときは、使う側から呼ぶ）
    const hide = () => {
      popover.hidden = true;
    };
    document.addEventListener("click", (e) => {
      if (!popover.hidden && !popover.contains(e.target)) hide();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") hide();
    });

    return { open, hide };
  })();

  // ==== はじめに ====
  const list = $("sheetBody");
  try {
    // 入学年度・コース・予定の範囲が変わったら（上部バーやサイドバーから）、窓を閉じて描き直す
    await Store.init(() => {
      CourseDetail.hide();
      render();
    });
  } catch (e) {
    list.innerHTML = `<p class="empty">データを読み込めませんでした（${esc(e.message)}）。</p>`;
    throw e;
  }
  Header.init();
  Sidebar.init();

  // 画面が覚えている値と保存は、どのページでも共通（store.js）
  const state = Store.state;
  const TIMETABLE_YEAR = Store.data.timetableYear || 2026;

  // ==== 一覧の部品（HTML を作るだけ） ====

  // その回の学期についての注意（開講していない学期・上の学年の授業）
  function attemptWarning(c, a) {
    if (!a || a.score != null) return "";
    const sem = a.term[1] === "前" ? "前期" : "後期";
    const grade = Number(a.term[0]);

    const offers = (c.offers || []).filter((o) => o.sem === sem || o.sem === "通年");
    if (c.offers?.length && !offers.length) return `${sem}は開講していません（${TIMETABLE_YEAR}年度の時間割表）`;

    const grades = offers.map((o) => o.grade).filter(Boolean);
    const minYear = grades.length
      ? Math.min(...grades)
      : Math.min(...termsOf(c, state.entrance).map((t) => Number(t[0])), 9);
    if (minYear !== 9 && grade < minYear) return `${minYear}年次の科目です（上の学年の授業は履修できません）`;
    return "";
  }

  // 科目名の下に並ぶタグ
  function tagsHtml(c) {
    const tags = [`<span class="tag kind-${esc(c.kind)}">${esc(c.kind)} ${c.credits}単位</span>`];
    for (const p of ["PC", "DE", "HM", "NS"]) {
      const m = c.prog[p];
      if (m && m !== "必") tags.push(`<span class="tag p-${esc(m)}">${p}${esc(m)}</span>`);
    }
    for (const t of termsOf(c, state.entrance)) tags.push(`<span class="tag std">標準 ${TERM_LABEL(t)}</span>`);
    if (c.kind === "自由") tags.push(`<span class="tag free">卒業要件に数えない（自由科目）</span>`);
    if (c.note) tags.push(`<span class="tag">${esc(c.note)}</span>`);
    if (Store.notCounted(c)) {
      tags.push(`<span class="tag not-counted">卒業要件に数えない（${state.entrance}年度入学）</span>`);
    }
    return tags.join("");
  }

  // 学期のプルダウンの中身（どの行も同じ）
  const termOptions =
    `<option value="">未登録</option>` + TERMS.map((t) => `<option value="${t}">${TERM_LABEL(t)}</option>`).join("");

  // 1 回分の入力欄（学期・点数・状態）。a が null なら、まだ登録していない空の欄
  function attemptHtml(c, a, i, total) {
    const st = attemptStatus(a);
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
    for (const c of Store.context().courses) {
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
      tmp.innerHTML = rowHtml(Store.byId.get(id));
      const fresh = tmp.firstElementChild;
      row.replaceWith(fresh);
      fillSelects(fresh);

      if (focus) fresh.querySelector(`.${focus.cls}[data-i="${focus.i}"]`)?.focus();
    }
    Sidebar.refresh();
  }

  // 画面全体（一覧と、開いていればサイドバー）を描く
  function render() {
    renderList();
    Sidebar.refresh();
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
        e.target.value = p.attempts[i]?.term || "";
        showToast(`${TERM_LABEL(term)}の回はすでにあります`);
        return;
      } else {
        p.attempts[i] = { term, score: p.attempts[i]?.score ?? null };
        sortAttempts(p.attempts);
        delete p.code; // 学期を変えたら、PDF から入った講義コードは合わなくなる
      }
    } else if (e.target.classList.contains("score")) {
      if (!p?.attempts[i]) return;
      p.attempts[i].score = cleanScore(e.target.value.trim());
    }

    Store.save();
    updateRow(id);
  });

  // 点数欄で Enter を押したら確定する
  list.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.classList.contains("score")) e.target.blur();
  });

  // 再履修を足す・科目名を押す
  list.addEventListener("click", (e) => {
    const retake = e.target.closest("[data-retake]");
    if (retake) {
      const id = retake.dataset.retake;
      const attempts = state.plan[id].attempts;
      const next = TERMS[Math.min(termIndex(attempts[attempts.length - 1].term) + 1, TERMS.length - 1)];
      attempts.push({ term: next, score: null });
      sortAttempts(attempts);
      Store.save();
      updateRow(id);
      list.querySelector(`.course[data-id="${id}"] .term-sel[data-i="${attempts.length - 1}"]`)?.focus();
      return;
    }

    const nameBtn = e.target.closest("[data-detail]");
    if (nameBtn) {
      e.stopPropagation(); // 窓を開いたクリックで、すぐ閉じないように
      const id = nameBtn.dataset.detail;
      CourseDetail.open(Store.byId.get(id), nameBtn, { attempts: summaryOf(state.plan[id]).attempts, year: TIMETABLE_YEAR });
    }
  });

  // 一覧をスクロールしたら、科目の窓を閉じる
  $("sheetScroll").addEventListener("scroll", () => CourseDetail.hide());

  // ==== 最初に描く ====
  render();
})();
