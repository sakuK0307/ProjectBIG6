import { Api } from "./api.js";
import { PROGRAMS } from "./judge.js";
import { readPagePreference } from "./utils.js";

let selected;
let saving = false;

export function getSelectedPrograms(profile) {
  if (!selected) {
    const legacy = readPagePreference("graduation-program");
    const ids = Array.isArray(profile.selectedPrograms) ? profile.selectedPrograms
      : [PROGRAMS.some(([id]) => id === legacy) ? legacy : "DE"];
    selected = PROGRAMS.map(([id]) => id).filter((id) => ids.includes(id));
  }
  return selected;
}

export function isSavingPrograms() {
  return saving;
}

// 画面内の卒業要件と卒業判定で、同じ選択状態を共有する。
export async function changeSelectedProgram(profile, id, checked) {
  if (saving) return;
  const before = getSelectedPrograms(profile);
  selected = PROGRAMS.map(([program]) => program).filter((program) =>
    program === id ? checked : before.includes(program));
  saving = true;
  window.dispatchEvent(new CustomEvent("programs-changed"));
  let error = "";
  try {
    const saved = await Api.putPrograms(selected);
    selected = saved.selectedPrograms;
  } catch (e) {
    selected = before;
    error = `プログラムを保存できませんでした。 ${e.message}`;
  } finally {
    saving = false;
    window.dispatchEvent(new CustomEvent("programs-changed", { detail: { error } }));
  }
}
