import { createRequirementsView, showRequirementsError } from "../js/requirements-card.js";

let savedEnrollments;
let view;

export function updateSavedRequirements(enrollments) {
  // 履修リストと同じDBの履修記録を使い、開講未定の予定も集計する。
  savedEnrollments = enrollments;
  view?.update(enrollments);
}

export async function loadRequirements(input) {
  try {
    const data = await input;
    view = createRequirementsView({ ...data, enrollments: savedEnrollments ?? data.enrollments });
  } catch (error) {
    showRequirementsError(error);
  }
}
