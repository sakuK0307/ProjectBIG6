// 卒業判定サイドバー（予定を含める範囲・修得＋予定の単位・GPA・学年ごとの単位・判定・プログラムごとの 9 項目と
// 修得が必要な科目）と、その開閉。卒業判定 Excel の「総合判定」「PC・DE・HM・NS」「成績推移」シートにあたる。
// 判定の計算（evaluate・judgments）と GPA の計算もここにある。HTML は各ページの「共通ここから：卒業判定サイドバー」の部分（ひな形は common.html）。

// 並び：決まった値 → 判定の計算 → GPA → HTML の部品 → 描く → 操作 → 開く・閉じる
const Sidebar = (() => {
  const { $, esc, TERMS, PASS, COURSE_TYPES, TERM_LABEL, termIndex, termsOf, sortAttempts, summaryOf, showToast } = Utils;
  const { state, context, change } = Store;
  const sidebar = $("sidebar");

  // ==== 決まった値 ====
  // 必要単位数の 9 項目（卒業判定 Excel の B19:B27 と同じ順）
  const REQS = [
    ["総合基礎 選択必修", "総選"],
    ["総合基礎 合計", "総計"],
    ["理工基礎 指定", "理指"],
    ["理工基礎 選択必修", "理選"],
    ["専門 必修", "必"],
    ["プログラム指定 ◎", "◎"],
    ["プログラム指定 ※", "※"],
    ["プログラム指定 ○（※含む）", "○"],
    ["専門 合計", "専計"],
  ];

  const PROGRAMS = [
    ["PC", "フィジカルコンピューティング"],
    ["DE", "データエンジニアリング"],
    ["HM", "ヒューマン・メディア"],
    ["NS", "ネットワークシステム"],
  ];

  // 開いているプログラムと行（描き直しても開いたままにする）
  const openProgs = new Set(["DE"]);
  const openRows = new Set(); // "DE:3" など

  // ==== 判定の計算 ====
  // 単位を数える科目か（修得したか、予定がある）
  const counts = (p) => {
    const s = summaryOf(p);
    return s.earned || s.planned;
  };

  // 卒業要件に数える履修済み・予定の科目
  const countedCourses = (ctx) =>
    Object.entries(ctx.plan)
      .map(([id, p]) => ({ c: ctx.byId.get(id), p }))
      .filter((x) => ctx.isCounted(x.c) && counts(x.p));

  // 予定の回は、サイドバーで選んだ学期までだけ数える（点数のある回はいつも数える）
  function planUpTo(until) {
    const out = {};
    for (const [id, p] of Object.entries(state.plan)) {
      const attempts = p.attempts.filter((a) => a.score != null || termIndex(a.term) <= termIndex(until));
      if (attempts.length) out[id] = { ...p, attempts };
    }
    return out;
  }

  // upto の学期までの分で、プログラムごとの 9 項目と残り最低科目数を計算する（Excel M19〜M27 の式）
  function evaluate(ctx, upto) {
    const limit = upto ? termIndex(upto) : Infinity;
    const within = (p) => {
      const t = summaryOf(p).countTerm;
      return t != null && termIndex(t) <= limit;
    };
    const counted = countedCourses(ctx).filter((x) => within(x.p));
    const countedIds = new Set(counted.map((x) => x.c.id));

    const sumReq = (key) => counted.filter((x) => x.c.req.includes(key)).reduce((s, x) => s + x.c.credits, 0);

    const requiredMissing = ctx.courses.filter((c) => c.req.includes("必") && !countedIds.has(c.id)).length;
    const programs = PROGRAMS.map(([p, name]) => {
      const rows = REQS.map(([label, key], i) => ({
        label,
        need: ctx.requirements[p]?.[i] ?? 0,
        got: sumReq(["◎", "※", "○"].includes(key) ? p + key : key),
      }));

      // b：必要数、c：修得＋予定、l：足りない数（Excel の B・C・L 列）
      const b = rows.map((r) => r.need),
        c = rows.map((r) => r.got);
      const l = b.map((v, i) => Math.max(v - c[i], 0));
      const up = Math.ceil;

      const m = [];
      m[0] = l[0];
      m[1] = l[0] === 0 ? up(Math.max((b[1] - c[1]) / 2, 0)) : up(Math.max(0, (10 + c[0] - c[1]) / 2));
      m[2] = up(l[2] / 2);
      m[3] = l[2] >= l[3] ? 0 : up((l[3] - l[2]) / 2);
      m[4] = requiredMissing;
      m[5] = up(l[5] / 2);
      m[6] = up(l[6] / 2);
      m[7] = up(Math.max(0, (l[7] - m[6] * 2) / 2));
      m[8] = up(Math.max(0, (l[8] - l[2] - m[3] * 2 - l[4] - l[5] - m[6] * 2 - m[7] * 2) / 2));

      return { p, name, rows, m, done: rows.every((r) => r.got >= r.need), needed: m.reduce((a, v) => a + v, 0) };
    });
    return {
      programs,
      totalUnits: sumReq("総計") + sumReq("専計"),
      infoBasic: counted.filter((x) => x.c.req.includes("基礎")).length,
      dsai: counted.filter((x) => x.c.dsai).length,
      minNeeded: Math.min(...programs.map((x) => x.needed)),
    };
  }

  // 進級・研究ゼミナール・卒業研究着手・卒業・DS・AI の判定
  function judgments(ctx, all) {
    const J = ctx.rules.judgments;

    const adv = evaluate(ctx, J.advance.upto);
    const semi = evaluate(ctx, J.seminar.upto);
    const thesis = evaluate(ctx, J.thesis.upto);
    const items = [];
    items.push({
      title: "3年次への進級",
      ok: adv.infoBasic >= J.advance.infoBasic && adv.totalUnits >= J.advance.units,
      note: `${TERM_LABEL(J.advance.upto)}までの修得で判定`,
      metrics: [
        { label: "情報工学基礎科目", got: adv.infoBasic, need: J.advance.infoBasic, unit: "科目" },
        { label: "修得単位数", got: adv.totalUnits, need: J.advance.units, unit: "単位" },
      ],
    });

    const semiCourse = ctx.courses.find((c) => c.name === "研究ゼミナール");
    const thesisCourse = ctx.courses.find((c) => c.name === "卒業研究");
    const semiTerm = semiCourse && ctx.plan[semiCourse.id]?.attempts[0]?.term;
    const thesisTerm = thesisCourse && ctx.plan[thesisCourse.id]?.attempts[0]?.term;
    const blocked =
      ctx.entrance >= J.seminar.thesisBlockedFrom &&
      semiTerm &&
      thesisTerm &&
      termIndex(thesisTerm) <= termIndex(semiTerm);
    items.push({
      title: "研究ゼミナールの履修",
      ok: semi.totalUnits >= J.seminar.units && !blocked,
      note:
        `${TERM_LABEL(J.seminar.upto)}までの修得で判定` +
        (blocked ? "。卒業研究を履修中・修得済みの学期には履修できません" : ""),
      metrics: [{ label: "修得単位数", got: semi.totalUnits, need: J.seminar.units, unit: "単位" }],
    });
    items.push({
      title: "卒業研究の着手",
      ok: thesis.minNeeded <= J.thesis.maxRemaining,
      note: `${TERM_LABEL(J.thesis.upto)}までの修得で判定`,
      metrics: [
        { label: "卒業まで残り最低", got: thesis.minNeeded, need: J.thesis.maxRemaining, unit: "科目", less: true },
      ],
    });

    const doneProgs = all.programs.filter((x) => x.done).map((x) => x.p);
    items.push({
      title: "卒業",
      ok: doneProgs.length > 0,
      note: doneProgs.length
        ? `${doneProgs.join("・")} プログラム修了`
        : `いずれか1つのプログラムの修了が必要（残り最低 ${all.minNeeded} 科目）`,
      metrics: all.programs.map((x) => ({
        label: `${x.p} 修了要件`,
        got: x.rows.filter((r) => r.got >= r.need).length,
        need: 9,
        unit: "項目",
      })),
    });
    items.push({
      title: "DS・AI サブカリキュラム",
      ok: all.dsai >= J.dsai.courses,
      optional: true,
      note: "登録者のみ",
      metrics: [{ label: "対象科目", got: all.dsai, need: J.dsai.courses, unit: "科目" }],
    });
    return items;
  }

  // ==== GPA（Excel の「成績推移」シート。点数のある回だけ） ====
  const sum = (xs) => xs.reduce((a, v) => a + v, 0);

  // 点数から GP（rules.gp は [下限の点数, GP] の並び）
  const gpOf = (score) => {
    let g = 0;
    for (const [min, v] of Store.data.rules.gp) if (score >= min) g = v;
    return g;
  };

  // 成績概況 A〜E（rules.status[前|後][学年-1]。4年は "-"）
  function statusOf(term, grade, units, major) {
    const rule = Store.data.rules.status[term[1]]?.[grade - 1];
    if (!rule) return "-";
    const i = rule.abc.findIndex(([u, m]) => units >= u && major >= m);
    if (i >= 0) return "ABC"[i];
    return rule.eBelow != null && units < rule.eBelow ? "E" : "D";
  }

  // 点数が入っている学期ごとの GPA・通算 GPA・成績概況
  function trendStats() {
    const latest = new Map(); // 科目 → これまでの最新の点数
    const passed = new Set(); // 修得した科目
    let regUnitsSum = 0; // 通算 GPA の分母（学期ごとの登録単位の合計。再履修も重ねて数える。Excel と同じ）
    const J = Store.data.rules.judgments.advance;
    let grade = 1;
    let stay = 0; // 今の学年にいる年数
    const out = [];
    for (const t of TERMS) {
      // 学年（Excel 成績表 154 行目）：前期に、今の学年に 1 年いたら上がる。2→3 年は進級の条件を満たしたときだけ
      if (t[1] === "前" && stay >= 1) {
        const info = [...passed].filter((c) => c.req.includes("基礎")).length;
        if (grade !== 2 || (sum([...passed].map((c) => c.credits)) >= J.units && info >= J.infoBasic)) {
          grade = Math.min(grade + 1, 4);
          stay = 0;
        }
      }
      stay += 0.5;

      const reg = [];
      for (const [id, p] of Object.entries(state.plan)) {
        const c = Store.byId.get(id);
        if (c) for (const a of p.attempts) if (a.term === t && a.score != null) reg.push({ c, score: a.score });
      }
      if (!reg.length) continue;
      const regUnits = sum(reg.map((x) => x.c.credits));
      regUnitsSum += regUnits;
      for (const x of reg) {
        latest.set(x.c, x.score);
        if (x.score >= PASS) passed.add(x.c);
      }
      const ever = [...latest.keys()];
      out.push({
        term: t,
        gpa: sum(reg.map((x) => gpOf(x.score) * x.c.credits)) / regUnits,
        cumGpa: sum(ever.map((c) => gpOf(latest.get(c)) * c.credits)) / regUnitsSum,
        status: statusOf(t, grade, sum([...passed].map((c) => c.credits)), sum([...passed].filter((c) => c.major).map((c) => c.credits))),
      });
    }
    return out;
  }

  // ==== HTML の部品 ====

  // 判定の結果をサイドバーの HTML にする
  function judgmentsHtml(ctx, all) {
    const items = judgments(ctx, all);

    const bar = (m) => {
      const ok = m.less ? m.got <= m.need : m.got >= m.need;

      const value = m.less ? (m.got <= m.need ? 1 : m.need / m.got) : Math.min(m.got / m.need, 1);
      return `<li class="${ok ? "" : "short"}"><span>${m.label}</span>
          <span class="val">${m.got}${m.less ? `（${m.need}以内）` : ` / ${m.need}`} ${m.unit}</span>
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

  // プログラム修了のために修得が必要な科目（Excel の PC・DE・HM・NS シート 30〜50 行目）

  // 9 項目の行ごとに、まだ修得も予定もしていない科目を出す（行を押すと開く）。
  // 科目は 1 つの行にだけ入れる。req を下の順に見て、最初に当てはまった行（総計・専計は、ほかに当てはまらないとき）。
  // 情報工学基礎の科目は「専門 合計」の行に入る。行の番号は REQS と evaluate の m（残り最低科目数）の番号と同じ
  const rowKeys = (p) => [
    ["総選", 0], ["理指", 2], ["理選", 3], ["必", 4], [p + "◎", 5], [p + "※", 6], [p + "○", 7], ["総計", 1], ["専計", 8],
  ];
  // 予定を入れる学期：ふつうは標準の学期。不可だった回があれば、最後の回の次の学期（再履修と同じ。4年後期より後なら null）
  const planTerm = (p, std) => {
    const last = p?.attempts.at(-1);
    return last && termIndex(last.term) >= termIndex(std) ? TERMS[termIndex(last.term) + 1] || null : std;
  };

  function reqRowsHtml(ctx, all, p) {
    const prog = all.programs.find((x) => x.p === p);
    const lists = REQS.map(() => []);
    for (const c of ctx.courses) {
      if (!ctx.isCounted(c) || c.needList === false || c.hidden) continue;
      const s = summaryOf(ctx.plan[c.id]);
      if (s.earned || s.planned) continue;
      const hit = rowKeys(p).find(([key]) => c.req.includes(key));
      const std = termsOf(c, ctx.entrance)[0];
      if (hit && std) lists[hit[1]].push({ c, term: planTerm(ctx.plan[c.id], std) });
    }
    return prog.rows
      .map((r, i) => {
        const key = `${p}:${i}`;
        const need = prog.m[i];
        const list = lists[i].filter((x) => x.term).sort((a, b) => termIndex(a.term) - termIndex(b.term));
        const items = list
          .map(
            ({ c, term }) => `<li><span class="term">${TERM_LABEL(term)}</span><span class="name">${esc(c.name)}</span>
              <span class="cr">${c.credits}</span>
              <button type="button" class="plan-add" data-plan="${c.id}" data-term="${term}" title="${TERM_LABEL(term)}の予定に入れる">＋予定</button></li>`,
          )
          .join("");
        const head = need
          ? `<p class="need-head">あと最低 <b>${need}</b> 科目。まだ取っていない科目：</p>`
          : `<p class="need-head ok">足りています。ほかに取れる科目：</p>`;
        return `<li class="${r.got < r.need ? "short" : ""}"><details class="req" data-row="${key}" ${openRows.has(key) ? "open" : ""}>
          <summary><span>${r.label}</span><span class="val">${r.got} / ${r.need}</span>
            <progress value="${Math.min(r.got, r.need)}" max="${r.need}"></progress></summary>
          ${head}<ul class="need-list">${items || '<li class="none">ありません</li>'}</ul></details></li>`;
      })
      .join("");
  }

  // 学期ごとの GPA・通算 GPA・成績概況の表（点数が入っている学期だけ）
  function gpaHtml(st) {
    if (!st.length) return "";
    const rows = st
      .map(
        (s) => `<tr><th>${TERM_LABEL(s.term)}</th><td>${s.gpa.toFixed(2)}</td><td>${s.cumGpa.toFixed(2)}</td>
          <td><span class="gpa-status s-${s.status}">${s.status}</span></td></tr>`,
      )
      .join("");
    return `<table class="gpa-table"><thead><tr><th>学期</th><th>GPA</th><th>通算GPA</th><th>成績概況</th></tr></thead>
      <tbody>${rows}</tbody></table>`;
  }

  // ==== 描く ====
  // サイドバーを描く
  function render() {
    const ctx = context(planUpTo(state.planUntil));
    $("sidebarCourse").textContent = `${state.entrance}年度入学・${COURSE_TYPES[state.courseType]}`;

    const counted = countedCourses(ctx);

    const sumTerms = (terms) =>
      counted.filter((x) => terms.includes(summaryOf(x.p).countTerm)).reduce((s, x) => s + x.c.credits, 0);

    const total = counted.reduce((s, x) => s + x.c.credits, 0);
    const passed = counted.filter((x) => summaryOf(x.p).earned).reduce((s, x) => s + x.c.credits, 0);
    $("sidebarTerm").value = state.planUntil;
    $("sidebarTotal").innerHTML =
      `修得 <strong>${passed}</strong> ＋ 予定 <strong>${total - passed}</strong> 単位`;

    let rows = `<tr><th>学年</th><th>学期</th><th class="num">単位</th></tr>`;
    for (const y of ["1", "2", "3", "4"]) {
      ["前", "後"].forEach((h, i) => {
        const t = y + h;
        const cur = t === state.planUntil ? ' class="is-current"' : "";
        const yearCell =
          i === 0
            ? `<th rowspan="2" class="year">${y}年<small>${sumTerms([y + "前", y + "後"])} 単位</small></th>`
            : "";
        rows += `<tr${cur}>${yearCell}<td class="half">${h}期</td><td>${sumTerms([t])} 単位</td></tr>`;
      });
    }
    rows += `<tr class="total"><th colspan="2">合計</th><td>${total} 単位</td></tr>`;
    $("yearTable").innerHTML = rows;

    const all = evaluate(ctx, null);
    $("judgeList").innerHTML = judgmentsHtml(ctx, all);
    $("gpaBox").innerHTML = gpaHtml(trendStats());

    $("progList").innerHTML = all.programs
      .map(
        ({ p, name, rows, done, needed }) => `
      <details class="prog" data-prog="${p}" ${openProgs.has(p) ? "open" : ""}>
        <summary>${p}<small class="prog-name">${name}</small>
          <span class="badge ${done ? "ok" : ""}">${done ? "修了" : `残り最低${needed}科目`}</span></summary>
        <ul class="req-list">${reqRowsHtml(ctx, all, p)}</ul></details>`,
      )
      .join("");
  }

  // ==== 操作 ====
  // ＋予定：planTerm で決めた学期に、点数のない回（予定）を足す
  function addPlan(id, term) {
    const c = Store.byId.get(id);
    const p = (state.plan[id] ||= { attempts: [] });
    if (!p.attempts.some((a) => a.term === term)) p.attempts.push({ term, score: null });
    sortAttempts(p.attempts);
    change({}); // 保存して、ページとサイドバーを描き直す
    const out = termIndex(term) > termIndex(state.planUntil);
    showToast(`${c.name} を${TERM_LABEL(term)}の予定に入れました${out ? "（範囲の外なので、判定にはまだ数えません）" : ""}`);
  }

  // ==== 開く・閉じる ====
  // 開く・閉じる（閉じている間は計算しない）
  function setOpen(open) {
    sidebar.hidden = !open;
    $("app").classList.toggle("has-sidebar", open);
    $("sidebarToggle").setAttribute("aria-expanded", String(open));
    if (open) render();
  }

  // 開いていれば描き直す（入力やコースの切り替えのあとに呼ぶ）
  const refresh = () => {
    if (!sidebar.hidden) render();
  };

  // ボタンや選択欄に、操作されたときの処理を付ける（Store.init() のあとに、ページから呼ぶ）
  function init() {
    $("sidebarTerm").innerHTML = TERMS.map((t) => `<option value="${t}">${TERM_LABEL(t)}</option>`).join("");
    $("sidebarTerm").addEventListener("change", (e) => change({ planUntil: e.target.value }));
    $("progList").addEventListener(
      "toggle",
      (e) => {
        const d = e.target;
        if (d.dataset?.row) d.open ? openRows.add(d.dataset.row) : openRows.delete(d.dataset.row);
        else if (d.dataset?.prog) d.open ? openProgs.add(d.dataset.prog) : openProgs.delete(d.dataset.prog);
      },
      true,
    );
    $("sidebarClose").addEventListener("click", () => setOpen(false));
    $("progList").addEventListener("click", (e) => {
      const b = e.target.closest("[data-plan]");
      if (b) addPlan(b.dataset.plan, b.dataset.term);
    });
  }

  // 開いていれば閉じ、閉じていれば開く（上部バーのボタン）
  const toggle = () => setOpen(sidebar.hidden);

  return { init, refresh, toggle };
})();
