// データの出入り。今はブラウザの中だけで動かす（科目データは src/course.js、履修計画は localStorage）。
// バックエンドができたら、この 3 つを docs/ListPage.md の API（fetch）に置き換える。list.js は直さなくてよい。

const ListApi = (() => {
  const KEY = "projectbig6.plan";

  return {
    // GET /api/courses の代わり
    getCourses: async () => window.COURSE_DATA,

    // GET /api/plan の代わり（保存がなければ null。list.js が初期値を使う）
    getPlan: async () => JSON.parse(localStorage.getItem(KEY) || "null"),

    // PUT /api/plan の代わり。保存できなければ list.js に知らせる
    async savePlan(state) {
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
      } catch (e) {
        window.dispatchEvent(new CustomEvent("listapi:save-error", { detail: e }));
      }
    },
  };
})();
