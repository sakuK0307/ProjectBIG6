import { Api } from "./api.js";
import { readPdf } from "./pdf-import.js";
import { enrollmentEligibility, esc, TERM_LABEL } from "./utils.js";

const registrationCatalogYear = 2026;

// ヘッダーの「PDF」ボタンと取り込みの窓を動くようにする。
// refresh：取り込んだあとにページを描き直す関数、notify：結果の知らせを出す関数（ページごとに渡す）
export function setupPdfImport({ refresh, notify }) {
  // ==== PDF から読み込む（読み取り結果を窓で確かめてから、チェックした行だけ入れる） ====
  const byId = (id) => document.getElementById(id);
  const importButton = byId("pdfImportBtn");
  const importDialog = byId("importDialog");
  const importBody = byId("importBody");
  let importResult = null;

  // 窓を閉じるだけのボタン
  const closeButton = (label = "閉じる") => `<div class="import-actions"><button value="cancel">${label}</button></div>`;

  // 表の「学期」と「結果（成績一覧表）／日時（通知書）」の 2 マス
  function timingCells(row, registration) {
    const term = row.term ? TERM_LABEL(row.term) : "—";
    if (!registration) {
      const result = row.problem || row.note || (row.score != null ? `${row.score}点` : row.result);
      return `<td>${term}</td><td>${esc(result)}</td>`;
    }
    const slots = row.slots.map(({ day, period }) => `${day}曜${period}限`).join("・");
    const timing = row.noLecture ? "時間割にないため科目と学期だけ取り込みます" : slots || "時間割枠外";
    return `<td>${term}</td><td>${esc(row.problem || `${row.attemptLabel}・${timing}`)}</td>`;
  }

  importButton.addEventListener("click", () => byId("pdfInput").click());
  byId("pdfInput").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    importResult = null;
    importBody.innerHTML = `<h2 id="importTitle">PDF を読み取っています…</h2><p class="import-meta">${esc(file.name)}</p>`;
    importDialog.showModal();
    try {
      const [subjects, profile] = await Promise.all([Api.getSubjects(), Api.getProfile()]);
      importResult = await readPdf(file, subjects, profile.entrance, async () => {
        // /api/lectures は DB にある最新年度（今は 2026 年度）の時間割を返す
        const lectures = await Api.getLectures();
        return { lectures, timetableYear: registrationCatalogYear };
      });
      if (importResult.kind === "registration") {
        const enrollments = await Api.getEnrollments();
        for (const row of importResult.rows) {
          if (row.problem) continue;
          const eligibility = enrollmentEligibility(enrollments, row.course.id, row.term);
          if (eligibility === "earned") row.problem = "以前の学期に修得済みです";
          else if (eligibility === "pending") row.problem = "以前の学期に成績未確定の履修があります";
          else if (row.isRetakeLecture && eligibility !== "retake") row.problem = "再履修には以前の学期の不合格記録が必要です";
          else row.attemptLabel = eligibility === "retake" ? "再履修" : "初履修";
        }
      }
      renderImport();
    } catch (err) {
      importBody.innerHTML = `<h2 id="importTitle">読み取れませんでした</h2>
        <p class="import-meta">${esc(err.message || String(err))}</p>${closeButton()}`;
    }
  });

  // 読み取り結果の表と「取り込む」ボタン
  function renderImport() {
    const r = importResult;
    if (!r.kind || !r.rows.length) {
      importBody.innerHTML = `<h2 id="importTitle">取り込める内容が見つかりませんでした</h2>
        <p class="import-meta">名城大学の「試験成績一覧表」または「履修登録確認通知書」の PDF を選んでください。</p>${closeButton()}`;
      return;
    }
    const ok = r.rows.filter((x) => !x.problem).length;
    const registration = r.kind === "registration";
    const documentName = registration ? "履修登録確認通知書" : "試験成績一覧表";
    const description = registration
      ? `${r.timetableYear}年度の時間割と一致する講義を取り込みます。一致しない講義は、科目名が合えば科目と学期だけ（講義未定）取り込みます。同じ科目・学期の記録は置き換え、点数は保持します。`
      : "選んだ科目の点数を反映します。同じ科目・学期の点数は上書きします。「履修中」は、履修記録がない場合に予定として追加します。";
    importBody.innerHTML = `
      <h2 id="importTitle">${documentName}の読み取り結果</h2>
      <p class="import-meta">${r.year ? `${r.year}年度 ／ ` : ""}${r.grade >= 1 && r.grade <= 4 ? `${r.grade}年次 ／ ` : ""}${r.issued ? `発行日 ${esc(r.issued)} ／ ` : ""}${r.rows.length} 件のうち ${ok} 件を取り込めます</p>
      ${r.gradeNote ? `<p class="import-meta">${esc(r.gradeNote)}</p>` : ""}
      <p class="import-meta">${description}</p>
      <div class="import-table-wrap"><table class="import-table">
        <thead><tr><th></th><th>PDF の記載</th><th>このアプリの科目</th><th>学期</th><th>${registration ? "日時" : "結果"}</th></tr></thead>
        <tbody>${r.rows
          .map(
            (x, i) => `<tr class="${x.problem ? "is-ng" : ""}">
            <td><input type="checkbox" data-row="${i}" ${x.problem ? "disabled" : "checked"} aria-label="${esc(x.course?.name ?? x.pdfName)}を取り込む"></td>
            <td>${esc(x.pdfName)}</td>
            <td>${x.course ? esc(x.course.name) : "—"}</td>
            ${timingCells(x, registration)}
          </tr>`,
          )
          .join("")}</tbody>
      </table></div>
      <div class="import-actions">
        <button value="cancel">やめる</button>
        <button value="apply" class="primary" ${ok ? "" : "disabled"}>取り込む</button>
      </div>`;
  }

  // 通知書は講義、成績一覧表は点数を保存する。
  importBody.addEventListener("submit", async (e) => {
    const r = importResult;
    importResult = null;
    if (e.submitter?.value !== "apply" || !r) return;
    const rows = [...importBody.querySelectorAll("input[data-row]:checked")]
      .map((box) => r.rows[Number(box.dataset.row)])
      .filter((row) => row && !row.problem);
    if (!rows.length) return;
    importButton.disabled = true;
    try {
      await save(r.kind, rows);
    } catch (error) {
      notify(`取り込み中にエラーが発生しました：${error.message}`);
    } finally {
      importButton.disabled = false;
    }
  });

  // チェックした行を保存する。通知書は講義（点数は今のまま）、成績一覧表は点数（講義は今のまま）。
  // 全部送り終わったら、ページを描き直して、何件取り込めたかを知らせる
  async function save(kind, rows) {
    const sends = [];
    const enrollments = await Api.getEnrollments();
    rows.forEach((x) => {
      const id = x.course.id;
      const same = enrollments.find((a) => a.subjectId === id && a.term === x.term);
      if (kind === "registration") {
        sends.push(Api.putEnrollment(id, x.term, {
          score: same?.score ?? null,
          lectureCode: x.noLecture ? (same?.lectureCode ?? null) : x.lectureCode,
        }));
      } else if (same) {
        if (x.score != null) sends.push(Api.putEnrollment(id, x.term, {
          score: x.score, lectureCode: same.lectureCode,
        }));
      } else {
        sends.push(Api.putEnrollment(id, x.term, { score: x.score, lectureCode: null }));
      }
    });
    const results = await Promise.allSettled(sends);
    const failed = results.filter((x) => x.status === "rejected");
    window.dispatchEvent(new Event("enrollments-changed"));
    await refresh();
    notify(failed.length ? `保存できなかった科目があります：${failed[0].reason.message}` : `${results.length} 科目を取り込みました`);
  }
}
