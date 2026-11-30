// サーバーとのやり取り。URL と fetch を知っているのはこのファイルだけにする。
// API の約束は test/mock_api/list_mock.py の先頭を参照。

const BASE = "";

// 返事が来なければあきらめる時間（サーバーが固まっても画面が待ち続けないように）
const TIMEOUT_MS = 10000;

// JSON を送受信する。失敗したら status と details を付けた Error を投げる
async function request(method, path, body) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: ctrl.signal,
    });
  } catch (e) {
    throw e.name === "AbortError" ? new Error(`${method} ${path} の返事が ${TIMEOUT_MS / 1000} 秒来ませんでした`) : e;
  } finally {
    clearTimeout(timer);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(data?.error || `${method} ${path} が ${res.status} で失敗しました`);
    err.status = res.status;
    err.details = data?.details;
    throw err;
  }
  return data;
}

let sending = null;
let pending = null;

// 保存は最新の 1 件だけを送る（送信中に次の保存が来たら、終わってから送る）
async function flush() {
  while (pending) {
    const body = pending;
    pending = null;
    try {
      await request("PUT", "/api/plan", body);
    } catch (e) {
      console.error("履修計画を保存できませんでした", e);
      window.dispatchEvent(new CustomEvent("listapi:save-error", { detail: e }));
    }
  }
  sending = null;
}

// list.js から使う入口
export const ListApi = {
  getCourses: () => request("GET", "/api/courses"),
  getPlan: () => request("GET", "/api/plan"),
  savePlan(state) {
    pending = state;
    sending ||= flush();
    return sending;
  },
};
