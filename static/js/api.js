// サーバーとのやり取りを 1 か所にまとめる。画面は Api.〇〇 だけを呼ぶ。
// 今のバックエンド（back/api/）をそのまま呼ぶだけで、ここでは計算しない。
// 卒業判定・成績推移は、getJudgmentInput() で材料を読み、画面の側で judge.js に渡して計算する。

// サーバーに 1 回リクエストを送り、返ってきた JSON を返す（204 なら null）。
// 失敗したら、サーバーの error の文と状態コード（e.status）を付けたエラーを投げる
export async function request(method, url, body) {
  const res = await fetch(url, {
    method,
    cache: "no-store",
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      "X-User-ID": document.body.dataset.userId || "1",
      "X-CSRF-Token": document.querySelector('meta[name="csrf-token"]')?.content || "",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => null);
    const detail = err?.error;
    const e = new Error(detail || `${url} に失敗しました（${res.status}）`);
    e.status = res.status; // 400・404・409 で扱いを分けられるように
    throw e;
  }
  return res.status === 204 ? null : res.json();
}

// { term: "1前", subject: null } → "?term=1前" のように、値がある項目だけでクエリ文字列を作る
const q = (params) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v != null)).toString();
  return s ? `?${s}` : "";
};
// 履修記録 1 回分の URL（/api/enrollments/{科目ID}/{学期}）を作る
const path = (subjectId, term) => `/api/enrollments/${encodeURIComponent(subjectId)}/${encodeURIComponent(term)}`;

// 1 ページの間は変わらないものを、1 回だけ読む（ページ本体・メニューのカード・設定で結果を分け合う）。
// 失敗したら取っておかず、次にもう一度読む
const once = (url) => {
  let promise = null;
  const get = () => (promise ||= request("GET", url).catch((e) => {
    promise = null;
    throw e;
  }));
  get.set = (value) => { promise = Promise.resolve(value); }; // 保存した値に入れ替える
  get.clear = () => { promise = null; };
  return get;
};

// 判定の決まり（static/data/rules.json）。アプリを使っている間は変わらない
const getRules = once("/static/data/rules.json");
// 今のコースの科目。コースが変わるのは設定を保存したときで、そのときはページを読み直す
const getSubjects = once("/api/subjects");
// 設定。保存したら putProfile が新しい値に入れ替える
const getProfile = once("/api/profile");

// 判定・成績の計算に使う材料（科目・履修記録・設定・判定の決まり）をまとめて読む。
// 履修記録はいつ変わるか分からないので、毎回サーバーから読む
export async function getJudgmentInput() {
  const [subjects, enrollments, profile, rules] = await Promise.all([
    getSubjects(), request("GET", "/api/enrollments"), getProfile(), getRules(),
  ]);
  return { subjects, enrollments, profile, rules };
}

export const Api = {
  // GET /api/subjects：今のコースの科目（1 ページで 1 回だけ読む）
  getSubjects,

  // 年度を省略すると最新年度、all なら全年度の講義を取得する。
  getLectures: ({ term, subject, year } = {}) => request("GET", `/api/lectures${q({ term, subject, year })}`),

  // GET・PUT /api/profile。getProfile は 1 ページで 1 回だけ読む。
  // { fresh: true } なら読み直す（設定の窓を開くとき。ほかのタブで変えた設定も出すため）
  getProfile: ({ fresh = false } = {}) => {
    if (fresh) getProfile.clear();
    return getProfile();
  },
  putProfile: async (profile) => {
    const saved = await request("PUT", "/api/profile", profile);
    getProfile.set(saved);
    return saved;
  },

  // プログラムだけ保存し、ほかの履修設定は保持する。
  putPrograms: async (selectedPrograms) => {
    const saved = await request("PUT", "/api/profile/programs", { selectedPrograms });
    getProfile.set(saved);
    return saved;
  },

  // GET /api/enrollments?term=：今のコースの履修記録
  getEnrollments: (term) => request("GET", `/api/enrollments${q({ term })}`),

  // PUT /api/enrollments/{subjectId}/{term}：{ score, lectureCode } で 1 回分を作る・置き換える
  putEnrollment: (subjectId, term, body) => request("PUT", path(subjectId, term), body),

  // 時間割の変更前後の履修記録をまとめて保存する。
  changeDraft: (term, changes) => request("PATCH", `/api/enrollments/draft/${encodeURIComponent(term)}`, { changes }),

  // POST /api/enrollments/{subjectId}/{term}/move：{ to, lectureCode } で学期を移す
  moveEnrollment: (subjectId, term, body) => request("POST", `${path(subjectId, term)}/move`, body),

  // draftLectureCode を指定すると、その講義の点数未入力の履修予定だけを取り消す。
  deleteAllEnrollments: () => request("DELETE", "/api/enrollments"),
  deleteEnrollment: (subjectId, term, { draftLectureCode } = {}) =>
    request("DELETE", `${path(subjectId, term)}${q({ draftLectureCode })}`),
};
