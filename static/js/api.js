// サーバーとのやり取りを 1 か所にまとめる。画面は Api.〇〇 だけを呼ぶ。
// 今のバックエンド（back/api/）をそのまま呼ぶだけで、画面の側で値を足したり計算したりはしない。
// ただし卒業判定・成績推移はバックにまだ API がないので、本物の API のデータと
// static/data/rules.json（判定の決まり）を使って judge.js で計算する。

import { gradesJson, judgmentJson } from "./judge.js";
import { termIndex } from "./utils.js";

// サーバーに 1 回リクエストを送り、返ってきた JSON を返す（204 なら null）。
// 失敗したら、サーバーの error の文と状態コード（e.status）を付けたエラーを投げる
export async function request(method, url, body) {
  const res = await fetch(url, {
    method,
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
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

// 判定の決まり（static/data/rules.json）を読む。変わらないので 1 回だけ読み、失敗したら次にもう一度読む
let rulesPromise = null;
const getRules = () => (rulesPromise ||= request("GET", "/static/data/rules.json").catch((e) => {
  rulesPromise = null;
  throw e;
}));

// 判定・成績の計算に使う材料（科目・履修記録・設定・判定の決まり）をまとめて読む
export async function getJudgmentInput() {
  const [subjects, enrollments, profile, rules] = await Promise.all([
    request("GET", "/api/subjects"), request("GET", "/api/enrollments"), request("GET", "/api/profile"), getRules(),
  ]);
  return { subjects, enrollments, profile, rules };
}

export const Api = {
  // GET /api/subjects：今のコースの科目
  getSubjects: () => request("GET", "/api/subjects"),

  // GET /api/lectures：最新年度の時間割の講義。term・subject で絞れる
  getLectures: ({ term, subject } = {}) => request("GET", `/api/lectures${q({ term, subject })}`),

  // GET・PUT /api/profile
  getProfile: () => request("GET", "/api/profile"),
  putProfile: (profile) => request("PUT", "/api/profile", profile),

  // GET /api/enrollments?term=：今のコースの履修記録
  getEnrollments: (term) => request("GET", `/api/enrollments${q({ term })}`),

  // PUT /api/enrollments/{subjectId}/{term}：{ score, lectureCode } で 1 回分を作る・置き換える
  putEnrollment: (subjectId, term, body) => request("PUT", path(subjectId, term), body),

  // POST /api/enrollments/{subjectId}/{term}/move：{ to, lectureCode } で学期を移す
  moveEnrollment: (subjectId, term, body) => request("POST", `${path(subjectId, term)}/move`, body),

  // draftLectureCode を指定すると、その講義の点数未入力の履修予定だけを取り消す。
  deleteEnrollment: (subjectId, term, { draftLectureCode } = {}) =>
    request("DELETE", `${path(subjectId, term)}${q({ draftLectureCode })}`),

  // 卒業判定（/api/judgment ができるまで画面の中で計算する）
  // planUntil："3前" などを渡すと、履修予定（点数なし）はその学期までの分だけを数える。点数が入った回は全部数える
  // （卒業判定ページと ☰ メニューの卒業要件カード。設定の planUntil を渡す）。渡さなければ全部の回で数える
  getJudgment: async ({ planUntil } = {}) => {
    const input = await getJudgmentInput();
    if (planUntil) {
      input.enrollments = input.enrollments.filter((e) => e.score != null || termIndex(e.term) <= termIndex(planUntil));
    }
    return judgmentJson(input);
  },

  // 成績推移 1前〜4後（/api/grades ができるまで画面の中で計算する）
  getGrades: async () => gradesJson(await getJudgmentInput()),
};
