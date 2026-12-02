// ひな形：新しいページの JS は、これをコピーして js/ページ名.js として作る。このファイル自体はどのページからも使わない。
// common.html をコピーしたページの <head> で、<script src="js/ページ名.js" defer></script> として読み込む。

(async () => {
  // 使う道具だけ取り出す（ほかに TERMS・summaryOf など。一覧は js/utils.js の最後）
  const { $, esc, TERM_LABEL, showToast } = Utils;

  // はじめに：状態を読み込み、上部バーとサイドバーを動かす
  await Store.init(render); // 入学年度・コース・予定の範囲が変わったら render が呼ばれる
  Header.init();
  Sidebar.init();
  const state = Store.state; // 入学年度・コース・予定の範囲・履修計画（plan）

  // ページを描く
  function render() {
    // 例：<main> の中の要素に、計画の中身を出す
    // $("page").innerHTML = Object.keys(state.plan).map((id) => `<p>${esc(Store.byId.get(id).name)}</p>`).join("");
    Sidebar.refresh(); // サイドバーが開いていれば描き直す
  }

  // 計画を変えたら：保存して描き直す
  //   state.plan[科目id] = { attempts: [{ term: "1前", score: null }] };
  //   Store.save();
  //   render();
  //   showToast(`${TERM_LABEL("1前")}に登録しました`);

  render();
})();
