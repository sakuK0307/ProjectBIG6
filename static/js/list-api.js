// 【受け渡し用】トップページの卒業要件カード（static/src/graduation-requirements.js）が使う旧 API。
// 今のバックエンドの /api/courses と /api/plan をそのまま呼ぶ（新しい履修記録には対応していない）。
// カードが新しい API を使う形になったら、このファイルは消してよい。
import { request } from "./api.js";

export const ListApi = {
  getCourses: () => request("GET", "/api/courses"),
  getPlan: () => request("GET", "/api/plan"),
};
