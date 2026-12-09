// 卒業判定と成績推移の計算。バックに /api/judgment・/api/grades ができるまで、画面の中で計算する。
// 材料：本物の /api/subjects・/api/enrollments・/api/profile と、static/data/rules.json（必要単位数・判定条件・GP など）。
// 下の readSavedPlan・makeContext・evaluate などは、トップページの卒業要件カードも list-rules.js 経由で使う。

import { cleanScore, COURSE_TYPES, PASS, REQS, TERM_LABEL, TERMS, termIndex } from "./utils.js";

export const PROGRAMS = [
  ["PC", "フィジカルコンピューティング"],
  ["DE", "データエンジニアリング"],
  ["HM", "ヒューマン・メディア"],
  ["NS", "ネットワークシステム"],
];
// 回の並びを学期の早い順に並べ替える（並べ替えた配列をそのまま返す）
const sortAttempts = (list) => list.sort((x, y) => termIndex(x.term) - termIndex(y.term));
export const fmtCredit = (n) => String(n); // トップページのカードが使う（list-rules.js 経由）

// 1 科目の回の並びのまとめ（再履修は最高点で判定し、予定は 60 点として数える）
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
  return { attempts, best, earned, planned: !!plannedAttempt, countTerm };
}

// ==== 本物の API の形 → 計算で使う形 ====

// 成績概況で「専門」の単位に数える科目か。情報工学基礎科目・情報工学専門科目のうち、自由科目でないもの
// （/api/subjects の isMajor と同じ結果になる。DB の is_major 列を使わずに、group と kind から決める）
const MAJOR_GROUPS = ["情報工学基礎科目", "情報工学専門科目"];
const isMajor = (s) => MAJOR_GROUPS.includes(s.group) && s.kind !== "自由";

// /api/subjects の 1 科目 → 計算用の科目（id は文字列、集計枠は req）
const courseOf = (s) => ({
  id: String(s.id), name: s.name, credits: s.credits, kind: s.kind,
  req: s.categories ?? [], major: isMajor(s), courseType: "both",
});

// /api/enrollments の配列 → { 科目ID: { attempts: [{ term, score }] } }
function planOf(enrollments) {
  const plan = {};
  for (const e of enrollments) (plan[String(e.subjectId)] ||= { attempts: [] }).attempts.push({ term: e.term, score: e.score });
  for (const p of Object.values(plan)) sortAttempts(p.attempts);
  return plan;
}

// ==== 画面に渡す形（docs/作る予定のAPI.md の /api/judgment・/api/grades と同じ形） ====

// 卒業判定を /api/judgment と同じ形で返す：
// { summary: 修得・予定の単位, judgments: 判定 4 つ, programs: プログラムごとの 9 項目 }
export function judgmentJson({ subjects, enrollments, profile, rules }) {
  const allCourses = subjects.map(courseOf);
  const byId = new Map(allCourses.map((c) => [c.id, c]));
  const plan = Object.fromEntries(Object.entries(planOf(enrollments)).filter(([id]) => byId.has(id)));
  const ctx = makeContext({
    allCourses, byId, plan, courseType: profile.courseType, entrance: profile.entrance, rules,
  });

  let earnedUnits = 0;
  let plannedUnits = 0;
  for (const [id, p] of Object.entries(plan)) {
    const c = byId.get(id);
    const s = summaryOf(p);
    if (!ctx.isCounted(c) || s.countTerm == null) continue;
    if (s.earned) earnedUnits += c.credits;
    else if (s.planned) plannedUnits += c.credits;
  }

  const all = evaluate(ctx, null);
  return {
    summary: { earnedUnits, plannedUnits },
    judgments: judgments(ctx),
    programs: all.programs.map((x) => ({
      id: x.p,
      name: x.name,
      done: x.done,
      items: x.rows.map((r) => ({ label: r.label, got: r.got, need: r.need })),
    })),
  };
}

// 成績推移を /api/grades と同じ形で返す（1前〜4後 の 8 学期。点数がない学期は { term } だけ）
export function gradesJson({ subjects, enrollments, rules }) {
  const byId = new Map(subjects.map(courseOf).map((c) => [c.id, c]));
  const scored = gradeTrend(planOf(enrollments), byId, rules);
  return TERMS.map((term) => {
    const s = scored.find((x) => x.term === term);
    if (!s) return { term };
    return {
      term,
      grade: s.grade,
      registeredCourses: s.regCount,
      registeredUnits: s.regUnits,
      earnedUnits: s.earnedUnits,
      average: s.avg,
      gpa: s.gpa,
      passRate: s.passRate,
      cumulative: { earnedUnits: s.cumEarnedUnits, average: s.cumAvg, gpa: s.cumGpa, passRate: s.cumPassRate, status: s.status },
    };
  });
}

// ---- 保存した計画を読む ----

// 保存された 1 科目分を正しい形にそろえる（おかしければ null）
function normalizePlan(v) {
  if (!v || !Array.isArray(v.attempts)) return null;
  const attempts = sortAttempts(
    v.attempts.filter((a) => a && TERMS.includes(a.term)).map((a) => ({ term: a.term, score: cleanScore(a.score) })),
  );
  if (!attempts.length) return null;
  // code：講義コード（履修下書きの時間割が入れる）。判定では使わないが、消さずに残す
  return typeof v.code === "string" && v.code ? { attempts, code: v.code } : { attempts };
}

// サーバーから受け取った履修計画を、知っている科目だけにして読み込む
// 入学年度とコースは、保存してあって正しい値のときだけ読む
export function readSavedPlan(src, knownIds) {
  const out = { plan: {} };
  if (!src || typeof src !== "object") return out;
  if (src.courseType in COURSE_TYPES) out.courseType = src.courseType;
  if (Number.isInteger(src.entrance)) out.entrance = src.entrance;
  for (const [id, v] of Object.entries(src.plan || {})) {
    if (!knownIds.has(id)) continue;
    const p = normalizePlan(v);
    if (p) out.plan[id] = p;
  }
  return out;
}

// ---- 卒業要件 ----

// そのコースで表示・集計する科目か
const inCourseType = (c, type) => c.courseType === "both" || c.courseType === type;

// 判定に使う材料をまとめる（entrance：入学年度。2024〜2026 年度は判定の決まりが同じなので、今は計算に使わない）
export function makeContext({ allCourses, byId, plan, courseType, entrance, rules }) {
  const courses = allCourses.filter((c) => inCourseType(c, courseType));
  // 卒業要件に数える科目か（このコースの科目で、自由科目でない）
  const isCounted = (c) =>
    !!c && inCourseType(c, courseType) && c.kind !== "自由";
  return { byId, plan, courseType, entrance, requirements: rules.requirements[courseType], rules, courses, isCounted };
}

// upto の学期までの分で、プログラムごとの 9 項目と残り最低科目数（卒業研究の着手に使う）を計算する（Excel M19〜M27 の式）
export function evaluate(ctx, upto) {
  const limit = upto ? termIndex(upto) : Infinity;
  const counted = Object.entries(ctx.plan)
    .map(([id, p]) => ({ c: ctx.byId.get(id), p, s: summaryOf(p) }))
    .filter((x) => ctx.isCounted(x.c) && (x.s.earned || x.s.planned))
    .filter((x) => x.s.countTerm != null && termIndex(x.s.countTerm) <= limit);
  const countedIds = new Set(counted.map((x) => x.c.id));
  // その集計枠（"総選"・"PC◎" など）に入る科目の単位の合計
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
  };
}

// 進級・研究ゼミナール・卒業研究着手・卒業の判定（rules.judgments の条件で）
// 返すもの：[{ id, title, ok, note, metrics: [{ label, got, need, unit, less? }] }]
// less：少ない方がよいもの（残り科目数など）。from：1 科目も取っていないときの値（棒の出発点）
function judgments(ctx) {
  const J = ctx.rules.judgments;
  const all = evaluate(ctx, null);
  const adv = evaluate(ctx, J.advance.upto);
  const semi = evaluate(ctx, J.seminar.upto);
  const thesis = evaluate(ctx, J.thesis.upto);
  const nothing = evaluate({ ...ctx, plan: {} }, null); // 1 科目も取っていないときの残り科目（卒業研究の棒の出発点）

  // 卒業研究と同じ学期かそれより後に研究ゼミナールは取れない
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
      id: "advance",
      title: "3年次への進級",
      ok: adv.infoBasic >= J.advance.infoBasic && adv.totalUnits >= J.advance.units,
      note: `${TERM_LABEL(J.advance.upto)}までの分で判定`,
      metrics: [
        { label: "情報工学基礎科目", got: adv.infoBasic, need: J.advance.infoBasic, unit: "科目" },
        { label: "単位数", got: adv.totalUnits, need: J.advance.units, unit: "単位" },
      ],
    },
    {
      id: "seminar",
      title: "研究ゼミナールの履修",
      ok: semi.totalUnits >= J.seminar.units && !blocked,
      note:
        `${TERM_LABEL(J.seminar.upto)}までの分で判定` +
        (blocked ? "。卒業研究を履修中・修得済みの学期には履修できません" : ""),
      metrics: [{ label: "単位数", got: semi.totalUnits, need: J.seminar.units, unit: "単位" }],
    },
    {
      id: "thesis",
      title: "卒業研究の着手",
      ok: thesis.minNeeded <= J.thesis.maxRemaining,
      note: `${TERM_LABEL(J.thesis.upto)}までの分で判定`,
      metrics: [{ label: "卒業までの残り科目", got: thesis.minNeeded, need: J.thesis.maxRemaining, from: nothing.minNeeded, unit: "科目", less: true }],
    },
    {
      id: "graduation",
      title: "卒業",
      ok: doneProgs.length > 0,
      note: doneProgs.length
        ? `${doneProgs.join("・")} プログラム修了`
        : "いずれか 1 つのプログラムの修了が必要",
      metrics: all.programs.map((x) => ({
        label: `${x.p} の修了要件`,
        got: x.rows.filter((r) => r.got >= r.need).length,
        need: REQS.length,
        unit: "項目",
      })),
    },
  ];
}

// ---- 成績（卒業判定 Excel の「成績推移」シート。点数が入っている回だけを使う） ----

// 合計・平均（空なら null）
const sum = (xs) => xs.reduce((a, v) => a + v, 0);
const mean = (xs) => (xs.length ? sum(xs) / xs.length : null);
const rate = (a, b) => (b ? (a / b) * 100 : null); // 割合（%）

// 点数から GP（rules.gp は [下限の点数, GP] の並び）
const gpOf = (score, rules) => {
  let g = 0;
  for (const [min, v] of rules.gp) if (score >= min) g = v;
  return g;
};

export function annualGpa(enrollments, creditsBySubject, rules, year) {
  let units = 0;
  let gradePointsTenths = 0;
  for (const { subjectId, term, score } of enrollments) {
    if (Number(term[0]) !== year || score == null) continue;
    const credits = creditsBySubject.get(subjectId) ?? 0;
    units += credits;
    gradePointsTenths += Math.round(gpOf(score, rules) * 10) * credits;
  }
  return units ? gradePointsTenths / (10 * units) : null;
}

// 成績概況 A〜E（rules.status[前|後][学年-1]。4 年は "-"）。units：修得単位、major：そのうち専門
function statusOf(term, grade, units, major, rules) {
  const rule = rules.status[term[1]]?.[grade - 1];
  if (!rule) return "-";
  const i = rule.abc.findIndex(([u, m]) => units >= u && major >= m);
  if (i >= 0) return "ABC"[i];
  return rule.eBelow != null && units < rule.eBelow ? "E" : "D";
}

// 学期ごとの数字（点数が入っている学期だけを返す）
function gradeTrend(plan, byId, rules) {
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
      earnedUnits: sum(earned.map((x) => x.c.credits)),
      passRate: rate(earned.length, reg.length),
      avg: mean(reg.map((x) => x.score)),
      gpa: sum(reg.map((x) => gpOf(x.score, rules) * x.c.credits)) / regUnits,
      cumEarnedUnits,
      cumPassRate: rate(passEver.length, ever.length),
      cumAvg: mean([...latest.values()]),
      cumGpa: sum(ever.map((c) => gpOf(latest.get(c), rules) * c.credits)) / regUnitsSum,
      status: statusOf(t, grade, cumEarnedUnits, sum(passEver.filter((c) => c.major).map((c) => c.credits)), rules),
    });
  }
  return out;
}
