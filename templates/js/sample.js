// サンプルページ：共通の部品（Store・Utils・Header・Sidebar）の使い方の見本。説明は docs/Common.md。
// 新しいページは、これではなく js/common.js をコピーして作る（これは見本として読む用）。

(async () => {
  // ---- 1. ページの形 ----
  // 使う道具だけ Utils から取り出す（一覧は js/utils.js の最後）
  const { $, esc, TERMS, TERM_LABEL, PASS, COURSE_TYPES, ENTRANCE_YEARS, termIndex, summaryOf, sortAttempts,
    showToast } = Utils;

  let renderCount = 0; // render が何回呼ばれたか（見本用）

  await Store.init(render); // 科目データと計画を読み込む。入学年度・コース・範囲が変わったら render が呼ばれる
  Header.init(); // 上部バー（ページ移動・PDF読込・入学年度・コース・サイドバーのボタン）
  Sidebar.init(); // 卒業判定サイドバー
  const state = Store.state;

  // 結果をきれいに出す（見本用）
  const show = (obj) => `<pre>${esc(JSON.stringify(obj, null, 2))}</pre>`;

  // 科目の選択欄（今のコースの科目）
  let courseId = null;
  function fillCourseSelect() {
    const ctx = Store.context();
    if (!ctx.courses.some((c) => c.id === courseId)) {
      // はじめは、計画に入っている最初の科目（なければ一覧の最初）
      courseId = ctx.courses.find((c) => state.plan[c.id])?.id || ctx.courses[0].id;
    }
    $("spCourse").innerHTML = ctx.courses
      .map((c) => `<option value="${c.id}">${esc(c.name)}${state.plan[c.id] ? " ●" : ""}</option>`)
      .join("");
    $("spCourse").value = courseId;
  }

  // ---- ページを描く ----
  function render() {
    renderCount++;
    fillCourseSelect();
    const ctx = Store.context();
    const c = Store.byId.get(courseId);

    // 1. render が呼ばれた回数
    $("spRender").innerHTML = `<p>render() が呼ばれた回数：<strong>${renderCount}</strong> 回</p>
      <p class="sp-hint">上部バーで入学年度やコースを変える、PDF を取り込む、下のボタンを押す、ほかのタブで保存する、のどれでも増えます。</p>`;

    // 2. 今の状態
    const ids = Object.keys(state.plan);
    $("spState").innerHTML = show({
      entrance: state.entrance,
      courseType: `${state.courseType}（${COURSE_TYPES[state.courseType]}）`,
      planUntil: `${state.planUntil}（${TERM_LABEL(state.planUntil)}）`,
      plan: `${ids.length} 科目`,
      "plan の最初の 2 つ": Object.fromEntries(ids.slice(0, 2).map((id) => [id, state.plan[id]])),
    });

    // 3. 科目のデータ
    $("spCourseOut").innerHTML = show({
      "ctx.courses.length": ctx.courses.length,
      "ctx.isCounted(c)": ctx.isCounted(c),
      id: c.id,
      name: c.name,
      credits: c.credits,
      kind: c.kind,
      terms: c.terms,
      req: c.req,
      "offers（最初の 1 つ）": c.offers?.[0] ? { day: c.offers[0].day, period: c.offers[0].period, teacher: c.offers[0].teacher } : null,
      "offers.length": c.offers?.length || 0,
    });

    // 4. まとめ
    const s = summaryOf(state.plan[c.id]);
    $("spSummary").innerHTML = show({
      "state.plan[c.id]": state.plan[c.id] ?? "（なし）",
      earned: s.earned,
      planned: s.planned,
      best: s.best,
      status: s.status,
      canRetake: s.canRetake,
    });

    // 5. 計画
    $("spPlanOut").innerHTML =
      `<p>${esc(c.name)} の回：</p>` +
      (state.plan[c.id]
        ? `<ul>${state.plan[c.id].attempts
            .map((a) => `<li>${TERM_LABEL(a.term)}：${a.score == null ? "予定" : `${a.score} 点（${a.score >= PASS ? "修得" : "不可"}）`}</li>`)
            .join("")}</ul>`
        : `<p class="sp-hint">まだありません。左上で学期と点数を選んで「この回を入れる」。</p>`);

    // 6. 設定
    $("spChangeOut").innerHTML = `<p>今のコース：<strong>${COURSE_TYPES[state.courseType]}</strong></p>
      <p>予定を含める範囲：<strong>${TERM_LABEL(state.planUntil)}</strong></p>`;

    // 7. Utils の道具（左の式を、ここで動かした結果）
    const rows = [
      ["$(\"spUtils\")", $("spUtils").tagName, "id で要素を取る（document.getElementById）"],
      ["esc(\"<b>A&B</b>\")", esc("<b>A&B</b>"), "HTML に入れる文字を安全にする（innerHTML に入れる前に必ず通す）"],
      ["TERMS", JSON.stringify(TERMS), "学期の一覧"],
      ["TERM_LABEL(\"2前\")", TERM_LABEL("2前"), "学期の表示名"],
      ["termIndex(\"2前\")", termIndex("2前"), "学期の順番（比べるときに使う）"],
      ["PASS", PASS, "修得になる点数"],
      ["COURSE_TYPES", JSON.stringify(COURSE_TYPES), "コースの名前"],
      ["ENTRANCE_YEARS", JSON.stringify(ENTRANCE_YEARS), "選べる入学年度"],
      ["sortAttempts([{term:\"2前\"},{term:\"1後\"}])", JSON.stringify(sortAttempts([{ term: "2前" }, { term: "1後" }])), "回を学期の順に並べる"],
      ["summaryOf({attempts:[{term:\"1前\",score:55}]})", JSON.stringify(summaryOf({ attempts: [{ term: "1前", score: 55 }] }).status), "修得・予定・不可のまとめ（4. を見る）"],
      ["showToast(\"…\")", "（下のボタン）", "画面の下に短い知らせを出す"],
    ];
    $("spUtils").innerHTML =
      `<tr><th>式</th><th>結果</th><th>使いどころ</th></tr>` +
      rows.map(([code, out, note]) => `<tr><td><code>${esc(code)}</code></td><td><code>${esc(String(out))}</code></td><td>${esc(note)}</td></tr>`).join("") +
      `<tr><td colspan="3"><button type="button" class="pill" id="spToast">showToast を試す</button></td></tr>`;

    Sidebar.refresh(); // 最後に呼ぶ（サイドバーが開いていれば描き直す）
  }

  // ---- 操作 ----
  $("spTerm").innerHTML = TERMS.map((t) => `<option value="${t}">${TERM_LABEL(t)}</option>`).join("");

  // 3. 科目を選んだら描き直す
  $("spCourse").addEventListener("change", (e) => {
    courseId = e.target.value;
    $("spTerm").value = Store.byId.get(courseId).terms?.[0] || "1前";
    render();
  });

  // 5. 回を入れる（同じ学期の回があれば置き換える）
  $("spAdd").addEventListener("click", () => {
    const c = Store.byId.get(courseId);
    const term = $("spTerm").value;
    const v = $("spScore").value.trim();
    const score = v === "" ? null : Math.max(0, Math.min(100, Math.round(Number(v)) || 0)); // 空なら予定
    const p = (state.plan[c.id] ||= { attempts: [] });
    p.attempts = p.attempts.filter((a) => a.term !== term);
    p.attempts.push({ term, score });
    sortAttempts(p.attempts);
    Store.save();
    render();
    showToast(`${c.name}：${TERM_LABEL(term)}に${score == null ? "予定" : `${score} 点`}を入れました`);
  });

  // 5. 計画を消す
  $("spRemove").addEventListener("click", () => {
    const c = Store.byId.get(courseId);
    if (!state.plan[c.id]) return showToast("この科目の計画はありません");
    delete state.plan[c.id];
    Store.save();
    render();
    showToast(`${c.name} の計画を消しました`);
  });

  // 6. 設定を変える（Store.change が保存と描き直しをする）
  $("spCourseType").addEventListener("click", () =>
    Store.change({ courseType: state.courseType === "advanced" ? "general" : "advanced" }),
  );
  $("spUntil").addEventListener("click", () => Store.change({ planUntil: "2後" }));

  // 7. showToast（ボタンは render のたびに作り直すので、親で受け取る）
  $("spUtils").addEventListener("click", (e) => {
    if (e.target.id === "spToast") showToast("showToast で出した知らせです");
  });

  render();
  $("spTerm").value = Store.byId.get(courseId).terms?.[0] || "1前";
})();
