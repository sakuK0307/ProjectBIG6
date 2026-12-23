import { Api } from "./api.js";
import { readPdf } from "./pdf-import.js";
import { enrollmentEligibility, esc, TERM_LABEL, termIndex } from "./utils.js";

// 同じ科目・学期の行をまとめ、発行日が新しいPDFを後にする。
function groupRows(rows) {
  const groups = new Map();
  const ordered = [...rows].sort((a, b) =>
    (a.issued ?? "").localeCompare(b.issued ?? "") || a.sourceIndex - b.sourceIndex);
  for (const row of ordered) {
    const key = `${row.course.id}:${row.term}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return [...groups.values()].sort((a, b) => termIndex(a[0].term) - termIndex(b[0].term));
}

function registrationWarning(row, enrollments) {
  const eligibility = enrollmentEligibility(enrollments, row.course.id, row.term);
  if (eligibility === "earned") return "以前の学期に修得済みです";
  if (eligibility === "pending") return "以前の学期に成績未確定の履修があります";
  if (row.isRetakeLecture && eligibility !== "retake") return "再履修には以前の学期の不合格記録が必要です";
  return "";
}

function scheduleFromNotice(row) {
  return { code: row.lectureCode, year: row.lectureYear, slots: row.slots };
}

function newestGrade(rows) {
  const grades = rows.filter((row) => row.kind === "grades");
  return grades.findLast((row) => row.score != null) ?? grades.at(-1);
}

export function setupPdfImport({ refresh, notify }) {
  const byId = (id) => document.getElementById(id);
  const importButton = byId("pdfImportBtn");
  const importDialog = byId("importDialog");
  const importBody = byId("importBody");
  let importResult = null;

  const closeButton = (label = "閉じる") => `<div class="import-actions"><button value="cancel">${label}</button></div>`;

  function timingCells(row) {
    const term = row.term ? TERM_LABEL(row.term) : "—";
    if (row.kind !== "registration") {
      const result = row.problem || row.note || (row.score != null ? `${row.score}点` : row.result ?? "履修中");
      return `<td>${term}</td><td>${esc(result)}</td>`;
    }
    const slots = row.slots.map(({ day, period }) => `${day}曜${period}限`).join("・");
    const timing = slots ? `${slots}${row.noLecture ? "（通知書）" : ""}` : "時間割枠外";
    return `<td>${term}</td><td>${esc(row.problem || row.warning || `${row.attemptLabel}・${timing}`)}</td>`;
  }

  importButton.addEventListener("click", () => byId("pdfInput").click());
  byId("pdfInput").addEventListener("change", async (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    if (!files.length) return;
    importResult = null;
    importButton.disabled = true;
    importBody.innerHTML = `<h2 id="importTitle">PDF を読み取っています…</h2>`;
    importDialog.showModal();
    try {
      const [subjects, profile, enrollments] = await Promise.all([
        Api.getSubjects(), Api.getProfile(), Api.getEnrollments(),
      ]);
      const catalogs = new Map();
      const loadCatalog = (year) => {
        if (!catalogs.has(year)) {
          catalogs.set(year, Api.getLectures({ year }).then((lectures) => ({ lectures, timetableYear: year })));
        }
        return catalogs.get(year);
      };
      const documents = [];
      const rows = [];
      // 一度に多数のPDFを展開せず、年度ごとの講義データは再利用する。
      for (const [sourceIndex, file] of files.entries()) {
        if (!importDialog.open) return;
        importBody.innerHTML = `<h2 id="importTitle">PDF を読み取っています…</h2>
          <p class="import-meta">${sourceIndex + 1} / ${files.length}　${esc(file.name)}</p>`;
        try {
          const result = await readPdf(file, subjects, profile.entrance, loadCatalog);
          const document = { ...result, fileName: file.name };
          if (!result.kind || !result.rows.length) document.error = "取り込める内容が見つかりませんでした";
          documents.push(document);
          for (const row of result.rows) {
            rows.push({ ...row, kind: result.kind, issued: result.issued, fileName: file.name, sourceIndex });
          }
        } catch (error) {
          documents.push({ fileName: file.name, rows: [], error: error.message || String(error) });
        }
      }
      if (!importDialog.open) return;

      // 成績PDFを先に反映した状態を見積もり、再履修の通知書も同時に確認する。
      const projected = [...enrollments];
      for (const group of groupRows(rows.filter((row) => !row.problem))) {
        const grade = newestGrade(group);
        if (!grade || grade.score == null) continue;
        const index = projected.findIndex((record) => record.subjectId === grade.course.id && record.term === grade.term);
        const record = { subjectId: grade.course.id, term: grade.term, score: grade.score };
        if (index < 0) projected.push(record);
        else projected[index] = record;
      }
      for (const row of rows) {
        if (row.problem || row.kind !== "registration") continue;
        row.warning = registrationWarning(row, projected);
        row.attemptLabel = enrollmentEligibility(projected, row.course.id, row.term) === "retake" ? "再履修" : "初履修";
      }
      importResult = { documents, rows };
      renderImport();
    } catch (error) {
      if (importDialog.open) {
        importBody.innerHTML = `<h2 id="importTitle">読み取れませんでした</h2>
          <p class="import-meta">${esc(error.message || String(error))}</p>${closeButton()}`;
      }
    } finally {
      importButton.disabled = false;
    }
  });

  function renderImport() {
    const { documents, rows } = importResult;
    const ok = rows.filter((row) => !row.problem && !row.warning).length;
    const multiple = documents.length > 1;
    const resultRows = documents.map((doc) => {
      const detail = doc.error || [
        doc.kind === "registration" ? "履修登録確認通知書" : "試験成績一覧表",
        doc.year && `${doc.year}年度`, doc.issued && `発行日 ${doc.issued}`,
        `${doc.rows.length}件`, doc.gradeNote,
      ].filter(Boolean).join(" ／ ");
      return `<p class="import-meta">${esc(doc.fileName)}　${esc(detail)}</p>`;
    }).join("");
    importBody.innerHTML = `
      <h2 id="importTitle">PDFの読み取り結果</h2>
      <p class="import-meta">${documents.length}ファイル ／ ${rows.length}件のうち ${ok}件を選択中</p>
      ${rows.length ? '<p class="import-meta">同じ科目・学期の記録は統合し、点数は発行日が新しい成績を優先します。発行日が同じ場合は選択順の後のPDFを優先します。「履修中」で点数は消しません。</p>' : ""}
      <div class="import-table-wrap">
        <div class="import-file-summary">${resultRows}</div>
        ${rows.length ? `<table class="import-table">
        <thead><tr><th></th>${multiple ? "<th>ファイル</th>" : ""}<th>PDF の記載</th><th>このアプリの科目</th><th>学期</th><th>結果・日時</th></tr></thead>
        <tbody>${rows.map((row, index) => `<tr class="${row.problem || row.warning ? "is-ng" : ""}">
            <td><input type="checkbox" data-row="${index}" ${row.problem ? "disabled" : row.warning ? "" : "checked"} aria-label="${esc(row.course?.name ?? row.pdfName)}を取り込む"></td>
            ${multiple ? `<td>${esc(row.fileName)}</td>` : ""}
            <td>${esc(row.pdfName)}</td>
            <td>${row.course ? esc(row.course.name) : "—"}</td>
            ${timingCells(row)}
          </tr>`).join("")}</tbody></table>` : ""}
      </div>
      <div class="import-actions">
        <button value="cancel">やめる</button>
        <button value="apply" class="primary" ${ok ? "" : "disabled"}>取り込む</button>
      </div>`;
    const count = importBody.querySelector(".import-meta");
    const apply = importBody.querySelector('button[value="apply"]');
    importBody.onchange = () => {
      const selected = importBody.querySelectorAll("input[data-row]:checked").length;
      count.textContent = `${documents.length}ファイル ／ ${rows.length}件のうち ${selected}件を選択中`;
      apply.disabled = !selected;
    };
  }

  importBody.addEventListener("submit", async (e) => {
    const result = importResult;
    importResult = null;
    if (e.submitter?.value !== "apply" || !result) return;
    const rows = [...importBody.querySelectorAll("input[data-row]:checked")]
      .map((box) => result.rows[Number(box.dataset.row)])
      .filter((row) => row && !row.problem);
    if (!rows.length) return;
    importButton.disabled = true;
    try {
      await save(rows);
    } catch (error) {
      notify(`取り込み中にエラーが発生しました：${error.message}`);
    } finally {
      importButton.disabled = false;
    }
  });

  // 同じ科目・学期を一度だけ保存し、過去の学期から順に処理する。
  async function save(rows) {
    let enrollments = await Api.getEnrollments();
    const failures = [];
    let savedCount = 0;
    for (const group of groupRows(rows)) {
      const { course, term } = group[0];
      const same = enrollments.find((record) => record.subjectId === course.id && record.term === term);
      const grade = newestGrade(group);
      const notices = group.filter((row) => row.kind === "registration");
      const notice = notices.at(-1);
      const warning = notice ? registrationWarning(notice, enrollments) : "";
      if (warning) failures.push(`${course.name}：${warning}`);
      if (!grade && warning) continue;

      const acceptedNotice = warning ? undefined : notice;
      const linkedNotice = acceptedNotice && !acceptedNotice.noLecture ? acceptedNotice : undefined;
      const noticeSchedule = acceptedNotice?.noLecture ? scheduleFromNotice(acceptedNotice) : linkedNotice ? null : same?.noticeSchedule ?? null;
      const inferred = group.findLast((row) => row.kind === "grades" && row.lectureCode);
      const score = grade?.score ?? same?.score ?? null;
      const lectureCode = noticeSchedule ? null : linkedNotice?.lectureCode ?? same?.lectureCode ?? inferred?.lectureCode ?? null;
      const lectureYear = noticeSchedule ? null : linkedNotice?.lectureYear ?? same?.lectureYear ?? inferred?.lectureYear ?? null;
      try {
        let saved;
        try {
          saved = await Api.putEnrollment(course.id, term, { score, lectureCode, lectureYear, noticeSchedule });
        } catch (error) {
          // 実際の登録通知書は重複があっても記載された時間割を保持する。
          if (error.status === 409 && linkedNotice) {
            saved = await Api.putEnrollment(course.id, term, {
              score, lectureCode: null, lectureYear: null, noticeSchedule: scheduleFromNotice(linkedNotice),
            });
          } else {
            if (error.status !== 409 || !grade || !lectureCode || (lectureCode === same?.lectureCode && lectureYear === same?.lectureYear)) throw error;
            saved = await Api.putEnrollment(course.id, term, {
              score, lectureCode: same?.lectureCode ?? null, lectureYear: same?.lectureYear ?? null,
              noticeSchedule: same?.noticeSchedule ?? null,
            });
            failures.push(`${course.name}：履修記録を保存しましたが、${error.message}`);
          }
        }
        enrollments = enrollments.filter((record) => record.subjectId !== course.id || record.term !== term);
        enrollments.push(saved);
        savedCount++;
      } catch (error) {
        failures.push(`${course.name}：${error.message}`);
      }
    }
    window.dispatchEvent(new Event("enrollments-changed"));
    await refresh();
    notify(failures.length ? `${savedCount}科目を反映しました。確認が必要な記録 ${failures.length}件：${failures[0]}` : `${savedCount}科目を取り込みました`);
  }
}
