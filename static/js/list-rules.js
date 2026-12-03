// 履修の決まり（学期・合格点・コース）と、卒業要件の計算。画面にもサーバーにも触らない。
// 履修リスト（list.js）・卒業判定（check.js）・時間割ページの卒業要件カード（static/src/graduation-requirements.js）が使う。

// ==== 決まった値 ====

export const TERMS = ["1前", "1後", "2前", "2後", "3前", "3後", "4前", "4後"];

// 卒業判定 Excel と同じく 60 点以上で修得
export const PASS = 60;

export const COURSE_TYPES = { advanced: "先進プロジェクトコース", general: "総合コース" };

// 入学年度とコースは、選ぶ場所を作らないので 2025 年度入学・先進プロジェクトコースに固定する
export const ENTRANCE = 2025;
export const COURSE_TYPE = "advanced";

// 必要単位数の 9 項目（卒業判定 Excel の B19:B27 と同じ順）
export const REQS = [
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

export const PROGRAMS = [
  ["PC", "フィジカルコンピューティング"],
  ["DE", "データエンジニアリング"],
  ["HM", "ヒューマン・メディア"],
  ["NS", "ネットワークシステム"],
];

// ==== 文字の道具 ====

// HTML に入れる文字をエスケープする（科目名などに < があっても崩れないように）
export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch],
  );

// 単位数の表示（単位はいつも整数なので、そのまま文字にする）
export const fmtCredit = (n) => String(n);

// ==== 学期 ====

// "3前" → "3年前期"
export const TERM_LABEL = (t) => `${t[0]}年${t[1]}期`;

// 学期の並び順（"1前" = 0 … "4後" = 7）
export const termIndex = (t) => TERMS.indexOf(t);

// 履修した回を学期の早い順に並べる
export const sortAttempts = (list) => list.sort((x, y) => termIndex(x.term) - termIndex(y.term));

// 点数を 0〜100 の整数か null（予定）にそろえる
export const cleanScore = (v) =>
  v == null || v === "" || Number.isNaN(Number(v)) ? null : Math.max(0, Math.min(100, Math.round(Number(v))));

// ==== 科目ごとのまとめ ====

// 再履修は最高点で判定し、予定は 60 点として数える
export function summaryOf(p) {
  const attempts = p?.attempts || [];
  const scores = attempts.map((a) => a.score).filter((x) => x != null);

  const best = scores.length ? Math.max(...scores) : null;
  const earned = best != null && best >= PASS;
  const plannedAttempt = attempts.find((a) => a.score == null);

  // 単位を数える学期（修得した回、なければ予定の回）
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

  // 最後の回が不可なら、再履修を足せる
  const last = attempts[attempts.length - 1];
  const canRetake = !earned && !!last && last.score != null && last.score < PASS;

  return { attempts, best, earned, planned: !!plannedAttempt, countTerm, status, canRetake };
}

// ==== 保存した計画を読む ====

// 保存された 1 科目分を正しい形にそろえる（おかしければ null）
function normalizePlan(v) {
  if (!v || !Array.isArray(v.attempts)) return null;
  const attempts = sortAttempts(
    v.attempts.filter((a) => a && TERMS.includes(a.term)).map((a) => ({ term: a.term, score: cleanScore(a.score) })),
  );
  if (!attempts.length) return null;
  // code：講義コード（履修下書きの時間割が入れる。docs/作る予定のAPI.md の「時間割保存」）。履修リストでは使わないが、消さずに残す
  return typeof v.code === "string" && v.code ? { attempts, code: v.code } : { attempts };
}

// サーバーから受け取った履修計画を、知っている科目だけにして読み込む
// サーバーでは「履修予定をどの学期まで含めるか」を term と呼び、画面の中では planUntil と呼ぶ。
// 入学年度とコースは固定なので読まない（ENTRANCE・COURSE_TYPE を使う）
export function readSavedPlan(src, knownIds) {
  const out = { plan: {} };
  if (!src || typeof src !== "object") return out;
  const until = src.planUntil ?? src.term;
  if (TERMS.includes(until)) out.planUntil = until;
  for (const [id, v] of Object.entries(src.plan || {})) {
    if (!knownIds.has(id)) continue;
    const p = normalizePlan(v);
    if (p) out.plan[id] = p;
  }
  return out;
}

// ==== 卒業要件 ====

// そのコースで表示・集計する科目か
const inCourseType = (c, type) => c.courseType === "both" || c.courseType === type;

// 判定に使う材料をまとめる
export function makeContext({ allCourses, byId, plan, courseType, rules }) {
  const courses = allCourses.filter((c) => inCourseType(c, courseType));
  const isCounted = (c) =>
    !!c && inCourseType(c, courseType) && c.kind !== "自由";
  return { byId, plan, courseType, requirements: rules.requirements[courseType], rules, courses, isCounted };
}

// upto の学期までの分で、プログラムごとの 9 項目と残り最低科目数を計算する（Excel M19〜M27 の式）
export function evaluate(ctx, upto) {
  const limit = upto ? termIndex(upto) : Infinity;
  const counted = Object.entries(ctx.plan)
    .map(([id, p]) => ({ c: ctx.byId.get(id), p, s: summaryOf(p) }))
    .filter((x) => ctx.isCounted(x.c) && (x.s.earned || x.s.planned))
    .filter((x) => x.s.countTerm != null && termIndex(x.s.countTerm) <= limit);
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
    const b = rows.map((r) => r.need);
    const c = rows.map((r) => r.got);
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
    minNeeded: Math.min(...programs.map((x) => x.needed)),
    totalUnits: sumReq("総計") + sumReq("専計"), // 卒業要件に数える単位の合計
    infoBasic: counted.filter((x) => x.c.req.includes("基礎")).length, // 情報工学基礎科目の数
    dsai: counted.filter((x) => x.c.dsai).length, // DS・AI サブカリキュラムの対象科目の数
  };
}

// 進級・研究ゼミナール・卒業研究着手・卒業・DS・AI の判定（rules.judgments の条件で）
// 返すもの：[{ title, ok, optional?, note, metrics: [{ label, got, need, unit, less? }] }]
// less：少ない方がよいもの（残り科目数など）
export function judgments(ctx) {
  const J = ctx.rules.judgments;
  const all = evaluate(ctx, null);
  const adv = evaluate(ctx, J.advance.upto);
  const semi = evaluate(ctx, J.seminar.upto);
  const thesis = evaluate(ctx, J.thesis.upto);

  // 卒業研究と同じ学期かそれより後に研究ゼミナールは取れない（2024 年度以降の入学の決まり）
  const firstTerm = (name) => {
    const c = ctx.courses.find((x) => x.name === name);
    return c && ctx.plan[c.id]?.attempts[0]?.term;
  };
  const semiTerm = firstTerm("研究ゼミナール");
  const thesisTerm = firstTerm("卒業研究");
  const blocked = semiTerm && thesisTerm && termIndex(thesisTerm) <= termIndex(semiTerm);

  const doneProgs = all.programs.filter((x) => x.done).map((x) => x.p);
  return [
    {
      title: "3年次への進級",
      ok: adv.infoBasic >= J.advance.infoBasic && adv.totalUnits >= J.advance.units,
      note: `${TERM_LABEL(J.advance.upto)}までの分で判定`,
      metrics: [
        { label: "情報工学基礎科目", got: adv.infoBasic, need: J.advance.infoBasic, unit: "科目" },
        { label: "単位数", got: adv.totalUnits, need: J.advance.units, unit: "単位" },
      ],
    },
    {
      title: "研究ゼミナールの履修",
      ok: semi.totalUnits >= J.seminar.units && !blocked,
      note:
        `${TERM_LABEL(J.seminar.upto)}までの分で判定` +
        (blocked ? "。卒業研究を履修中・修得済みの学期には履修できません" : ""),
      metrics: [{ label: "単位数", got: semi.totalUnits, need: J.seminar.units, unit: "単位" }],
    },
    {
      title: "卒業研究の着手",
      ok: thesis.minNeeded <= J.thesis.maxRemaining,
      note: `${TERM_LABEL(J.thesis.upto)}までの分で判定`,
      metrics: [{ label: "卒業まで残り最低", got: thesis.minNeeded, need: J.thesis.maxRemaining, unit: "科目", less: true }],
    },
    {
      title: "卒業",
      ok: doneProgs.length > 0,
      note: doneProgs.length
        ? `${doneProgs.join("・")} プログラム修了`
        : `いずれか 1 つのプログラムの修了が必要（残り最低 ${all.minNeeded} 科目）`,
      metrics: all.programs.map((x) => ({
        label: `${x.p} の修了要件`,
        got: x.rows.filter((r) => r.got >= r.need).length,
        need: REQS.length,
        unit: "項目",
      })),
    },
    {
      title: "DS・AI サブカリキュラム",
      ok: all.dsai >= J.dsai.courses,
      optional: true,
      note: "登録した人だけ",
      metrics: [{ label: "対象科目", got: all.dsai, need: J.dsai.courses, unit: "科目" }],
    },
  ];
}

// ==== 成績（卒業判定 Excel の「成績推移」シート。点数が入っている回だけを使う） ====

const sum = (xs) => xs.reduce((a, v) => a + v, 0);
const mean = (xs) => (xs.length ? sum(xs) / xs.length : null);
const rate = (a, b) => (b ? (a / b) * 100 : null); // 割合（%）

// 点数から GP（rules.gp は [下限の点数, GP] の並び）
const gpOf = (score, rules) => {
  let g = 0;
  for (const [min, v] of rules.gp) if (score >= min) g = v;
  return g;
};

// 成績概況 A〜E（rules.status[前|後][学年-1]。4 年は "-"）。units：修得単位、major：そのうち専門
function statusOf(term, grade, units, major, rules) {
  const rule = rules.status[term[1]]?.[grade - 1];
  if (!rule) return "-";
  const i = rule.abc.findIndex(([u, m]) => units >= u && major >= m);
  if (i >= 0) return "ABC"[i];
  return rule.eBelow != null && units < rule.eBelow ? "E" : "D";
}

// 学期ごとの数字（点数が入っている学期だけを返す）
export function gradeTrend(plan, byId, rules) {
  const latest = new Map(); // 科目 → これまでの最新の点数
  const latestPass = new Map(); // 科目 → これまでに修得した最新の点数
  let regUnitsSum = 0; // 通算 GPA の分母（学期ごとの登録単位の合計。再履修も重ねて数える。Excel と同じ）
  const J = rules.judgments.advance;
  let grade = 1;
  let stay = 0; // 今の学年にいる年数
  const out = [];
  for (const t of TERMS) {
    // 学年（Excel 成績表 154 行目）：前期に、今の学年に 1 年いたら上がる。2→3 年は進級の条件を満たしたときだけ
    if (t[1] === "前" && stay >= 1) {
      const passed = [...latestPass.keys()];
      const info = passed.filter((c) => c.req.includes("基礎")).length;
      if (grade !== 2 || (sum(passed.map((c) => c.credits)) >= J.units && info >= J.infoBasic)) {
        grade = Math.min(grade + 1, 4);
        stay = 0;
      }
    }
    stay += 0.5;

    const reg = [];
    for (const [id, p] of Object.entries(plan)) {
      const c = byId.get(id);
      if (c) for (const a of p.attempts) if (a.term === t && a.score != null) reg.push({ c, score: a.score });
    }
    if (!reg.length) continue;

    const earned = reg.filter((x) => x.score >= PASS);
    const regUnits = sum(reg.map((x) => x.c.credits));
    regUnitsSum += regUnits;
    for (const x of reg) latest.set(x.c, x.score);
    for (const x of earned) latestPass.set(x.c, x.score);

    const ever = [...latest.keys()];
    const passEver = [...latestPass.keys()];
    const cumEarnedUnits = sum(passEver.map((c) => c.credits));
    out.push({
      term: t,
      grade,
      regCount: reg.length,
      regUnits,
      earnedCount: earned.length,
      earnedUnits: sum(earned.map((x) => x.c.credits)),
      passRate: rate(earned.length, reg.length),
      avg: mean(reg.map((x) => x.score)),
      earnedAvg: mean(earned.map((x) => x.score)),
      gpa: sum(reg.map((x) => gpOf(x.score, rules) * x.c.credits)) / regUnits,
      cumRegCount: ever.length,
      cumRegUnits: sum(ever.map((c) => c.credits)),
      cumEarnedCount: passEver.length,
      cumEarnedUnits,
      cumPassRate: rate(passEver.length, ever.length),
      cumAvg: mean([...latest.values()]),
      cumEarnedAvg: mean([...latestPass.values()]),
      cumGpa: sum(ever.map((c) => gpOf(latest.get(c), rules) * c.credits)) / regUnitsSum,
      status: statusOf(t, grade, cumEarnedUnits, sum(passEver.filter((c) => c.major).map((c) => c.credits)), rules),
    });
  }
  return out;
}
