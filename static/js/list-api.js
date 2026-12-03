// サーバー（main.py）とのやり取り。履修リスト（list.js）と時間割ページの卒業要件カード（static/src/graduation-requirements.js）が使う。

async function request(method, url, body) {
  const res = await fetch(url, {
    method,
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    // main.py は形がおかしいとき { error, details: [...] } を返す
    const err = await res.json().catch(() => null);
    const detail = err?.details?.[0] || err?.error || "";
    throw new Error(`${url} に失敗しました（${res.status}）${detail ? "：" + detail : ""}`);
  }
  return res.json();
}

export const ListApi = {
  // GET /api/courses：科目データ { timetableYear, rules, courses }
  getCourses: () => request("GET", "/api/courses"),

  // GET /api/plan：保存してある履修計画 { term, entrance, courseType, plan }
  getPlan: () => request("GET", "/api/plan"),

  // PUT /api/plan：履修計画を丸ごと保存する。
  // term は「履修予定をどの学期まで含めるか」（画面の中では planUntil と呼んでいる）
  savePlan: ({ planUntil, entrance, courseType, plan }) =>
    request("PUT", "/api/plan", { term: planUntil, entrance, courseType, plan }),
};
