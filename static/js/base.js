// 全ページ共通の土台（templates/base.html）の動き：☰ メニュー（サイドバー）の開け閉め。
// static/src/main.js の「メニューの部分」をもとにした（違いは docs/他の人のコードからの変更点.md）。
// base.html の <head> で defer を付けて読むので、HTML が全部できてから動く。

const menuButton = document.getElementById("menuButton");
const closeButton = document.getElementById("closeButton");
const sidebar = document.getElementById("sidebar");
const main = document.querySelector("main.container");
const header = document.querySelector(".timetable-header");

// ヘッダーの高さを CSS の --header-h に入れる（サイドバーをヘッダーのすぐ下から出すため）。
// スマホではヘッダーが 2 段になって高さが変わるので、変わるたびに入れ直す
if (header) {
  // 今のヘッダーの高さを --header-h に入れる
  const setHeaderHeight = () =>
    document.documentElement.style.setProperty("--header-h", `${header.offsetHeight}px`);
  new ResizeObserver(setHeaderHeight).observe(header);
  setHeaderHeight();
}

// サイドバーを開く・閉じる
function setMenuState(isOpen) {
  if (!isOpen && sidebar.contains(document.activeElement)) menuButton.focus();
  // 開く直前の左の余白をそのまま使う（広い画面で中身が真ん中に寄り直さないように）
  if (main && !document.body.classList.contains("draft-page")) {
    main.style.marginLeft = isOpen ? getComputedStyle(main).marginLeft : "";
  }

  sidebar.classList.toggle("active", isOpen); // サイドバーを出す・隠す
  document.body.classList.toggle("menu-open", isOpen); // 中身の右を空ける

  // 読み上げソフト用の状態
  menuButton.setAttribute("aria-expanded", String(isOpen));
  sidebar.setAttribute("aria-hidden", String(!isOpen));
  sidebar.inert = !isOpen;
}

// 3 つの要素がそろっているときだけ動かす
if (menuButton && closeButton && sidebar) {
  // ☰：開いていれば閉じる、閉じていれば開く
  menuButton.addEventListener("click", () => setMenuState(!sidebar.classList.contains("active")));
  closeButton.addEventListener("click", () => setMenuState(false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenuState(false);
  });
}
