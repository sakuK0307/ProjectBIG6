// データの出入り。今はブラウザの中だけで動かす（科目データは data/course.js、履修計画は localStorage）。
// バックエンドができたら、この 3 つを docs/Common.md の「バックエンドに移るとき」の API（fetch）に置き換える。ほかのファイルは直さなくてよい。

const Api = (() => {
  const KEY = "projectbig6.plan";

  return {
    // GET /api/courses の代わり
    getCourses: async () => window.COURSE_DATA,

    // GET /api/plan の代わり（保存がなければ null。store.js が初期値を使う）
    getPlan: async () => JSON.parse(localStorage.getItem(KEY) || "null"),

    // PUT /api/plan の代わり。保存できなければ知らせる（utils.js が画面の下に出す）
    async savePlan(state) {
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
      } catch (e) {
        window.dispatchEvent(new CustomEvent("api:save-error", { detail: e }));
      }
    },
  };
})();
