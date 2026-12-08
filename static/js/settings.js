// ヘッダーの設定（docs/作る予定のAPI.md の GET・PUT /api/profile）。
// - ヘッダーに「2025年度・先進」のように今の設定を出す
// - 設定を開いて、入学年度・コースを変える。保存したらページを読み直して、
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

function showError(text) {
  error.textContent = text;
  error.hidden = !text;
}

// ヘッダーの表示
function showChip(p) {
  if (!chip) return;
  chip.textContent = p
    ? `${p.entrance}年度・${SHORT_COURSE[p.courseType] ?? p.courseType}`
    : "設定を読み込めません";
}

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
  }
  save.disabled = !profile;
  dialog.showModal();
});

cancel?.addEventListener("click", () => dialog.close());
dialog?.addEventListener("cancel", (event) => { if (busy) event.preventDefault(); });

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
  };
  if (next.entrance === profile.entrance && next.courseType === profile.courseType) {
    dialog.close();
    return;
  }
  await saveAndReload(() => Api.putProfile(next), "保存できませんでした");
});

loadProfile();
