// 履修の決まりごとと判定の計算。画面にもサーバーにも触らない純粋な関数だけを置く。
// 便覧で決まる数（必要単位数・進級の条件など）は rules として科目データから受け取る。
const ListRules = (() => {

  const TERMS = ["1前", "1後", "2前", "2後", "3前", "3後", "4前", "4後"];

  // "3前" → "3年前期"
  const TERM_LABEL = (t) => `${t[0]}年${t[1]}期`;

  // 卒業判定 Excel と同じく 60 点以上で修得
  const PASS = 60;

  const ENTRANCE_YEARS = [2023, 2024, 2025, 2026];

  const COURSE_TYPES = { advanced: "先進プロジェクトコース", general: "総合コース" };

  // 学期の並び順（"1前" = 0 … "4後" = 7）
  const termIndex = (t) => TERMS.indexOf(t);

  // 履修した回を学期の早い順に並べる
  const sortAttempts = (list) => list.sort((x, y) => termIndex(x.term) - termIndex(y.term));

  // 入力された点数を 0〜100 の整数か null（予定）にそろえる
  const cleanScore = (v) =>
    v == null || v === "" || Number.isNaN(Number(v)) ? null : Math.max(0, Math.min(100, Math.round(Number(v))));

  // 単位数の表示（0.5 単位の科目があるため）
  const fmtCredit = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

  // そのコースで表示・集計する科目か
  const inCourseType = (c, type) => c.courseType === "both" || c.courseType === type;

  // 標準の学期（入学年度で違う科目は termsByYear を優先）
  const termsOf = (c, entrance) => c.termsByYear?.[entrance] || c.terms;

  // 入学年度の決まりで卒業要件に数えない科目か（rules.notCounted）
  const notCountedFor = (c, entrance, type, rules) =>
    (rules.notCounted || []).some(
      (r) => r.entrance.includes(entrance) && r.courseType === type && c.courseType !== "general" && c.name === r.name,
    );

  // 保存された 1 科目分を正しい形にそろえる（おかしければ null）
  function normalizePlan(v) {
    if (!v || !Array.isArray(v.attempts)) return null;
    const attempts = sortAttempts(
      v.attempts.filter((a) => a && TERMS.includes(a.term)).map((a) => ({ term: a.term, score: cleanScore(a.score) })),
    );
    if (!attempts.length) return null;
    const p = { attempts };
    if (v.code) p.code = v.code;
    return p;
  }

  // サーバーから受け取った履修計画を、知っている科目だけにして読み込む
  function readSavedPlan(src, knownIds) {
    const out = { plan: {} };
    try {
      if (!src || typeof src !== "object") return out;
      if (TERMS.includes(src.term)) out.term = src.term;
      if (COURSE_TYPES[src.courseType]) out.courseType = src.courseType;
      if (ENTRANCE_YEARS.includes(src.entrance)) out.entrance = src.entrance;
      for (const [id, v] of Object.entries(src.plan || {})) {
        if (!knownIds.has(id)) continue;
        const p = normalizePlan(v);
        if (p) out.plan[id] = p;
      }
    } catch {
    }
    return out;
  }

  // 1 回分の状態（修得・不可・予定）
  const attemptStatus = (a) => {
    if (a.score == null) return { key: "is-plan", label: "予定" };
    return a.score >= PASS ? { key: "is-pass", label: "修得" } : { key: "is-fail", label: "不可" };
  };

  // 科目ごとのまとめ。再履修は最高点で判定し、予定は 60 点として数える
  function summaryOf(p) {
    const attempts = p?.attempts || [];
    const scores = attempts.map((a) => a.score).filter((x) => x != null);

    const best = scores.length ? Math.max(...scores) : null;
    const earned = best != null && best >= PASS;
    const plannedAttempt = attempts.find((a) => a.score == null);

    const countTerm = earned
      ? attempts.find((a) => a.score != null && a.score >= PASS).term
      : plannedAttempt
        ? plannedAttempt.term
        : null;

    const status = !attempts.length
      ? { key: "", label: "" }
      : earned
        ? { key: "is-pass", label: "修得" }
        : plannedAttempt
          ? { key: "is-plan", label: "予定" }
          : { key: "is-fail", label: "不可" };
    const last = attempts[attempts.length - 1];

    const canRetake = !earned && !!last && last.score != null && last.score < PASS;
    return { attempts, best, earned, planned: !!plannedAttempt, countTerm, status, canRetake };
  }

  // 単位を数えるか、数えるならどの学期か
  const counts = (p) => {
    const s = summaryOf(p);
    return s.earned || s.planned;
  };

  // その回の学期についての注意（開講していない学期・上の学年の授業）
  function attemptWarning(c, a, { timetableYear, entrance }) {
    if (!a || a.score != null) return "";
    const sem = a.term[1] === "前" ? "前期" : "後期";
    const grade = Number(a.term[0]);

    const offers = (c.offers || []).filter((o) => o.sem === sem || o.sem === "通年");

    if (c.offers?.length && !offers.length) {
      return `${sem}は開講していません（${timetableYear}年度の時間割表）`;
    }

    const grades = offers.map((o) => o.grade).filter(Boolean);
    const minYear = grades.length ? Math.min(...grades) : Math.min(...termsOf(c, entrance).map((t) => Number(t[0])), 9);
    if (minYear !== 9 && grade < minYear) return `${minYear}年次の科目です（上の学年の授業は履修できません）`;
    return "";
  }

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

  // 判定に使う材料をまとめる
  function makeContext({ allCourses, byId, plan, courseType, entrance, rules }) {
    const requirements = rules.requirements[courseType];

    const courses = allCourses.filter((c) => inCourseType(c, courseType));

    const isCounted = (c) =>
      !!c && inCourseType(c, courseType) && c.kind !== "自由" && !notCountedFor(c, entrance, courseType, rules);
    return { byId, plan, courseType, entrance, requirements, rules, courses, isCounted };
  }

  // 卒業要件に数える履修済み・予定の科目
  const countedCourses = (ctx) =>
    Object.entries(ctx.plan)
      .map(([id, p]) => ({ c: ctx.byId.get(id), p }))
      .filter((x) => ctx.isCounted(x.c) && counts(x.p));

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

      const b = rows.map((r) => r.need),
        c = rows.map((r) => r.got);
      const l = b.map((v, i) => Math.max(v - c[i], 0));
      const up = Math.ceil;

      const m = [];
      m[0] = l[0];
      m[1] = l[0] === 0 ? up(Math.max((b[1] - c[1]) / 2, 0)) : up(Math.max(0, (10 + c[0] - c[1]) / 2));
      m[2] = l[2] / 2;
      m[3] = l[2] >= l[3] ? 0 : up((l[3] - l[2]) / 2);
      m[4] = requiredMissing;
      m[5] = l[5] / 2;
      m[6] = up(l[6] / 2);
      m[7] = up(Math.max(0, (l[7] - m[6] * 2) / 2));
      m[8] = up(Math.max(0, (l[8] - l[2] - m[3] * 2 - l[4] - l[5] - m[6] * 2 - m[7] * 2) / 2));

      return { p, name, rows, done: rows.every((r) => r.got >= r.need), needed: m.reduce((a, v) => a + v, 0) };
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
        : `いずれか1つのプログラムの修了が必要（残り最低 ${fmtCredit(all.minNeeded)} 科目）`,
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

  return {
    TERMS,
    TERM_LABEL,
    PASS,
    ENTRANCE_YEARS,
    COURSE_TYPES,
    termIndex,
    sortAttempts,
    cleanScore,
    fmtCredit,
    inCourseType,
    termsOf,
    notCountedFor,
    normalizePlan,
    readSavedPlan,
    attemptStatus,
    summaryOf,
    counts,
    attemptWarning,
    REQS,
    PROGRAMS,
    makeContext,
    countedCourses,
    evaluate,
    judgments,
  };
})();
