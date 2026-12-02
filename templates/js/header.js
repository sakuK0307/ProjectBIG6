// 上部バー（ページ移動・PDF読込・入学年度・コース・サイドバーのボタン）。HTML は各ページの「共通ここから：上部バー」の部分（ひな形は common.html）。
// 使い方：Store.init() のあとに Header.init()。

const Header = (() => {
  const { $, COURSE_TYPES, ENTRANCE_YEARS } = Utils;

  // 選択欄を今の値に合わせる（PDF の取り込みやほかのタブで変わったとき）
  function sync() {
    $("entranceYear").value = String(Store.state.entrance);
    $("courseType").value = Store.state.courseType;
  }

  function init() {
    // 今のページのリンクを目立たせる
    const here = location.pathname.split("/").pop() || "list.html";
    for (const a of document.querySelectorAll(".page-link")) {
      if (a.getAttribute("href") !== here) continue;
      a.classList.add("is-active");
      a.setAttribute("aria-current", "page");
    }
    $("entranceYear").innerHTML = ENTRANCE_YEARS.map((y) => `<option value="${y}">${y}年度入学</option>`).join("");
    $("courseType").innerHTML = Object.entries(COURSE_TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
    sync();
    $("entranceYear").addEventListener("change", (e) => Store.change({ entrance: Number(e.target.value) }));
    $("courseType").addEventListener("change", (e) => Store.change({ courseType: e.target.value }));
    $("sidebarToggle").addEventListener("click", (e) => {
      e.stopPropagation();
      Sidebar.toggle();
    });
    Store.onChange(sync);
    // PDF読込（pdf-import.js を読み込んでいるページだけ）
    if (typeof PdfImport !== "undefined") PdfImport.init();
  }

  return { init, sync };
})();
