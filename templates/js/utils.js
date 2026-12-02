// 小さな道具と、履修の決まり（学期・合格点・科目ごとのまとめなど）。どのページからも使う。
// 画面の下に出す短い知らせ（showToast）以外は、画面にも保存にも触らない。

const Utils = (() => {
  // ---- 画面の道具 ----

  // document.getElementById の短縮
  const $ = (id) => document.getElementById(id);

  // HTML に入れる文字をエスケープする（科目名などに < があっても崩れないように）
  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch],
    );

  // ---- 決まった値 ----

  const TERMS = ["1前", "1後", "2前", "2後", "3前", "3後", "4前", "4後"];

  // 卒業判定 Excel と同じく 60 点以上で修得
  const PASS = 60;

  const COURSE_TYPES = { advanced: "先進プロジェクトコース", general: "総合コース" };

  const ENTRANCE_YEARS = [2023, 2024, 2025, 2026];

  // ---- 学期 ----

  // "3前" → "3年前期"
  const TERM_LABEL = (t) => `${t[0]}年${t[1]}期`;

  // 学期の並び順（"1前" = 0 … "4後" = 7）
  const termIndex = (t) => TERMS.indexOf(t);

  // 科目の標準の学期（入学年度で違う科目は termsByYear を優先）
  const termsOf = (c, entrance) => c.termsByYear?.[entrance] || c.terms;

  // 履修した回を学期の早い順に並べる
  const sortAttempts = (list) => list.sort((x, y) => termIndex(x.term) - termIndex(y.term));

  // ---- 科目ごとのまとめ ----

  // 再履修は最高点で判定し、予定は 60 点として数える
  function summaryOf(p) {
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

  // ---- 知らせ ----

  // 画面の下に短い知らせを出す（<div id="toast"> は各ページの共通部分にある）
  let toastTimer;
  function showToast(text) {
    const toast = $("toast");
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 1800);
  }

  // 保存できなかったら知らせる（api.js から届く）
  window.addEventListener("api:save-error", (e) => {
    showToast(`保存できませんでした：${e.detail?.message || ""}`);
  });

  return {
    $, esc, TERMS, PASS, COURSE_TYPES, ENTRANCE_YEARS,
    TERM_LABEL, termIndex, termsOf, sortAttempts, summaryOf, showToast,
  };
})();
