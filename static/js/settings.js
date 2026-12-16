// ヘッダーの設定（docs/作る予定のAPI.md の GET・PUT /api/profile）。
// - ヘッダーに「2025年度・先進」のように今の設定を出す
// - 設定を開いて、入学年度・コース・クラス・予定を含める範囲（その学期までの履修予定を判定に数える）を変える。保存したらページを読み直して、
//   一覧・卒業要件カード・判定を新しい設定にそろえる。

import { Api } from "./api.js";

const $ = (id) => document.getElementById(id);
const chip = $("profileChip");
const button = $("settingsButton");
const dialog = $("settingsDialog");
const form = $("settingsForm");
const error = $("settingsError");
const save = $("settingsSave");
const cancel = $("settingsCancel");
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
    ? `${p.entrance}年度・${SHORT_COURSE[p.courseType] ?? p.courseType}${p.className ? `・${p.className}` : ""}`
    : "設定を読み込めません";
}

window.addEventListener("profile-changed", ({ detail }) => showChip(detail));

// 設定をサーバーから読み、ヘッダーの表示も新しくする（読めなければ null）
async function loadProfile() {
  try {
    profile = await Api.getProfile();
  } catch (e) {
    profile = null;
    console.error(e);
  }
  showChip(profile);
  return profile;
}

button?.addEventListener("click", async () => {
  showError("");
  if (!(await loadProfile())) showError("設定を読み込めませんでした");
  if (profile) {
    form.entrance.value = String(profile.entrance);
    form.courseType.value = profile.courseType;
    form.className.value = profile.className ?? "";
    form.planUntil.value = profile.planUntil;
  }
  save.disabled = !profile;
  dialog.showModal();
});

cancel?.addEventListener("click", () => dialog.close());
dialog?.addEventListener("cancel", (event) => { if (busy) event.preventDefault(); });

// send で保存し、うまくいったらページを読み直す。失敗したら窓にエラーを出して、もう一度押せるようにする
async function saveAndReload(send, failure) {
  busy = true;
  save.disabled = cancel.disabled = true;
  showError("");
  try {
    await send();
    location.reload();
  } catch (error) {
    busy = false;
    save.disabled = !profile;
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
    planUntil: form.planUntil.value,
  };
  if (["entrance", "courseType", "className", "planUntil"].every((key) => next[key] === profile[key])) {
    dialog.close();
    return;
  }
  await saveAndReload(() => Api.putProfile(next), "保存できませんでした");
});

loadProfile();
