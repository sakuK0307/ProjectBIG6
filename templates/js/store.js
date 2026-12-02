// ページの間で共有する状態（入学年度・コース・予定を含める範囲・履修計画）と、その保存。
// 使い方：await Store.init(render)。入学年度・コース・範囲が変わったら render が呼ばれる。保存先は api.js。

const Store = (() => {
  const { TERMS, COURSE_TYPES, ENTRANCE_YEARS, sortAttempts } = Utils;

  // そのコースで表示・集計する科目か
  const inCourseType = (c, type) => c.courseType === "both" || c.courseType === type;

  // 入学年度の決まりで卒業要件に数えない科目か（rules.notCounted）
  const notCountedFor = (c, entrance, type, rules) =>
    (rules.notCounted || []).some(
      (r) => r.entrance.includes(entrance) && r.courseType === type && c.courseType !== "general" && c.name === r.name,
    );

  // 保存された点数を 0〜100 の整数か null（予定）にそろえる
  const toScore = (v) =>
    v == null || v === "" || Number.isNaN(Number(v)) ? null : Math.max(0, Math.min(100, Math.round(Number(v))));

  // 保存された 1 科目分を正しい形にそろえる（おかしければ null）
  function normalizePlan(v) {
    if (!v || !Array.isArray(v.attempts)) return null;
    const attempts = sortAttempts(
      v.attempts.filter((a) => a && TERMS.includes(a.term)).map((a) => ({ term: a.term, score: toScore(a.score) })),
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
      // 履修予定を含める範囲。前の保存（term という名前だったころ）も読めるようにする
      const until = src.planUntil ?? src.term;
      if (TERMS.includes(until)) out.planUntil = until;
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

  // planUntil：サイドバーで選ぶ「履修予定をどの学期まで含めるか」
  const state = { planUntil: "4後", entrance: 2025, courseType: "advanced", plan: {} };
  let data = null;
  let byId = new Map();
  // 変わったときに呼ぶ関数（ページの描き直し、上部バーの選択欄を合わせる など）
  const listeners = [];

  // 科目データと保存してある計画を読み込む
  async function load() {
    const [courses, saved] = await Promise.all([Api.getCourses(), Api.getPlan()]);
    data = courses;
    byId = new Map((data.courses || []).map((c) => [c.id, c]));
    Object.assign(state, readSavedPlan(saved, new Set(byId.keys())));
  }

  // 計画を丸ごと保存する
  const save = () =>
    Api.savePlan({ planUntil: state.planUntil, entrance: state.entrance, courseType: state.courseType, plan: state.plan });

  // 今のコース・入学年度で判定するための材料（plan を渡せば、その計画で作る）
  function context(plan = state.plan) {
    const { courseType, entrance } = state;
    const rules = data.rules;
    const courses = data.courses.filter((c) => inCourseType(c, courseType));
    const isCounted = (c) =>
      !!c && inCourseType(c, courseType) && c.kind !== "自由" && !notCountedFor(c, entrance, courseType, rules);
    return { byId, plan, courseType, entrance, requirements: rules.requirements[courseType], rules, courses, isCounted };
  }

  // 今の入学年度・コースの決まりで、卒業要件に数えない科目か（一覧の「数えない」の印）
  const notCounted = (c) => notCountedFor(c, state.entrance, state.courseType, data.rules);

  // 変わったときに呼ぶ関数を登録する
  const onChange = (f) => listeners.push(f);
  const notify = () => listeners.forEach((f) => f());

  // 入学年度・コース・範囲を変えたとき：保存して、知らせる
  function change(patch) {
    Object.assign(state, patch);
    save();
    notify();
  }

  // はじめに 1 回。render：変わったときに呼ぶ、ページの描き直しの関数
  async function init(render) {
    onChange(render);
    await load();
    // ほかのタブで保存されたら、読み直して知らせる
    window.addEventListener("storage", async () => {
      Object.assign(state, { plan: {} }, readSavedPlan(await Api.getPlan(), new Set(byId.keys())));
      notify();
    });
  }

  return {
    state, save, context, change, onChange, init, inCourseType, notCounted,
    get data() { return data; },
    get byId() { return byId; },
  };
})();
