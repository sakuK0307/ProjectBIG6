import { timetableDraftPrefix } from "./utils.js";
// ヘッダーの設定（docs/作る予定のAPI.md の GET・PUT /api/profile）。
// - ヘッダーに「2025年度・先進」のように今の設定を出す
// - 設定を開いて、入学年度・コース・クラスを変える。保存したらページを読み直して、
//   一覧・卒業要件カード・判定を新しい設定にそろえる。
// - 「履修記録をすべて削除」で、今のコースの履修記録と時間割の下書きを全部消す（確認してから）。

import { Api } from "./api.js";

const $ = (id) => document.getElementById(id);
const chip = $("profileChip");
const button = $("settingsButton");
const dialog = $("settingsDialog");
const form = $("settingsForm");
const error = $("settingsError");
const save = $("settingsSave");
const cancel = $("settingsCancel");
const clear = $("settingsClear");
const SHORT_COURSE = { advanced: "先進", general: "総合" };
let profile = null;
let busy = false;

// 設定の窓にエラーの文を出す（空なら隠す）
function showError(text) {
  error.textContent = text;
  error.hidden = !text;
}

// ヘッダーの表示
function showChip(p) {
  if (!chip) return;
  chip.textContent = p
    ? `${p.entrance}年度・${SHORT_COURSE[p.courseType] ?? p.courseType}${p.className ? `・${p.className}` : ""}${p.englishGroup ? `・英${p.englishGroup}` : ""}`
    : "設定を読み込めません";
}

window.addEventListener("profile-changed", ({ detail }) => showChip(detail));

// 設定をサーバーから読み、ヘッダーの表示も新しくする（読めなければ null）。
// fresh：ページの中で取っておいた設定を使わずに、読み直す
async function loadProfile(fresh = false) {
  try {
    profile = await Api.getProfile({ fresh });
  } catch (e) {
    profile = null;
    console.error(e);
  }
  showChip(profile);
  return profile;
}

button?.addEventListener("click", async () => {
  showError("");
  if (!(await loadProfile(true))) showError("設定を読み込めませんでした");
  if (profile) {
    form.entrance.value = String(profile.entrance);
    form.courseType.value = profile.courseType;
    form.className.value = profile.className ?? "";
    form.englishGroup.value = profile.englishGroup == null ? "" : String(profile.englishGroup);
  }
  save.disabled = clear.disabled = !profile;
  dialog.showModal();
});

cancel?.addEventListener("click", () => dialog.close());
dialog?.addEventListener("cancel", (event) => { if (busy) event.preventDefault(); });

// send で保存し、うまくいったらページを読み直す。失敗したら窓にエラーを出して、もう一度押せるようにする
async function saveAndReload(send, failure) {
  busy = true;
  save.disabled = cancel.disabled = clear.disabled = true;
  showError("");
  try {
    await send();
    location.reload();
  } catch (error) {
    busy = false;
    save.disabled = clear.disabled = !profile;
    cancel.disabled = false;
    showError(`${failure}（${error.message}）`);
  }
}

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!profile || busy) return;
  const next = {
    entrance: Number(form.entrance.value),
    courseType: form.courseType.value,
    className: form.className.value || null,
    englishGroup: form.englishGroup.value ? Number(form.englishGroup.value) : null,
  };
  if (["entrance", "courseType", "className", "englishGroup"].every((key) => next[key] === profile[key])) {
    dialog.close();
    return;
  }
  await saveAndReload(() => Api.putProfile(next), "保存できませんでした");
});

// 今のコースの履修記録をまとめて消し、時間割の下書き（この端末に保存したもの）も消す
async function deleteAllRecords() {
  await Api.deleteAllEnrollments();
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith(timetableDraftPrefix())) localStorage.removeItem(key);
  }
}

clear?.addEventListener("click", async () => {
  if (!profile || busy) return;
  if (!window.confirm("今のコースの成績・履修予定と、時間割の下書きをすべて削除します。元に戻せません。よろしいですか？")) return;
  await saveAndReload(deleteAllRecords, "削除できませんでした");
});

loadProfile();
