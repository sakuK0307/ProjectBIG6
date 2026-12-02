// 名城大学の「試験成績一覧表」「履修登録科目確認通知書」の PDF を読み取る（PdfImport）。
// PDF はブラウザの中だけで読み、どこにも送らない。上部バーの「PDF読込」から、確かめてから取り込む画面も出す。pdf.js は初めて使うときに CDN から読み込む。

const PdfImport = (() => {
  const { $, esc, TERM_LABEL, COURSE_TYPES, ENTRANCE_YEARS, sortAttempts, showToast } = Utils;

  // ==== PDF を読み取る（画面には触らない） ====
  const PDFJS_BASE = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/";
  const PDFJS_URL = PDFJS_BASE + "build/pdf.min.js";
  const WORKER_URL = PDFJS_BASE + "build/pdf.worker.min.js";
  const CMAP_URL = PDFJS_BASE + "cmaps/";
  const FONT_URL = PDFJS_BASE + "standard_fonts/";
  const PERIOD = "(前期集中|後期集中|通年集中|前期|後期|通年|集中)";
  const KIND = "(必修|選必|選択|自由)";

  let loading = null;

  // pdf.js を初めて使うときだけ読み込む
  function loadPdfjs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    loading ||= new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = PDFJS_URL;
      s.onload = () => {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = WORKER_URL;
        resolve(window.pdfjsLib);
      };
      s.onerror = () => {
        loading = null;
        reject(new Error("PDF を読むための部品（pdf.js）を読み込めませんでした"));
      };
      document.head.appendChild(s);
    });
    return loading;
  }

  // ページごとに、同じ高さの文字を 1 行にまとめてテキストにする
  async function extractText(file) {
    const lib = await loadPdfjs();
    const doc = await lib.getDocument({
      data: await file.arrayBuffer(),
      cMapUrl: CMAP_URL,
      cMapPacked: true,
      standardFontDataUrl: FONT_URL,
    }).promise;
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const content = await (await doc.getPage(i)).getTextContent();
      const items = content.items
        .filter((it) => it.str && it.str.trim())
        .map((it) => ({ s: it.str, x: it.transform[4], y: it.transform[5] }));
      const lines = [];
      for (const it of items) {
        const line = lines.find((l) => Math.abs(l.y - it.y) < 2.5);
        if (line) line.items.push(it);
        else lines.push({ y: it.y, items: [it] });
      }
      lines.sort((a, b) => b.y - a.y);
      pages.push(
        lines
          .map((l) =>
            l.items
              .sort((a, b) => a.x - b.x)
              .map((it) => it.s)
              .join(" "),
          )
          .join("\n"),
      );
    }
    return pages.join("\n");
  }

  // 全角・半角をそろえ、空白を 1 つにする
  const flatten = (t) => t.normalize("NFKC").replace(/\s+/g, " ");

  const ROMAN = [
    ["IV", "4"],
    ["III", "3"],
    ["II", "2"],
    ["I", "1"],
    ["V", "5"],
  ];

  // 科目名の書き方の違い（Ⅰ と １ など）をそろえて照合に使う
  function normName(s) {
    let t = String(s)
      .normalize("NFKC")
      .replace(/^\[遠\]/, "")
      .replace(/\*+$/, "")
      .replace(/[<([].*?[>)\]]/g, "")
      .replace(/[\s・･]/g, "");
    for (const [r, a] of ROMAN) {
      if (t.endsWith(r)) {
        t = t.slice(0, -r.length) + a;
        break;
      }
    }
    return t;
  }

  // 学年と開講期から学期（"2前" など）を決める。通年・集中は標準の学期に合わせる
  function toTerm(grade, period, course) {
    if (!(grade >= 1 && grade <= 4)) return null;
    let half = period.startsWith("前") ? "前" : period.startsWith("後") ? "後" : null;
    if (!half) half = course?.terms?.[0]?.[1] || "前";
    return `${grade}${half}`;
  }

  // 書類の上の方から入学年度・コース・学年・発行日を読む
  function readMeta(spaced) {
    const text = spaced.replace(/ /g, "");
    const meta = {};

    const issued = spaced.match(/(20\d\d)\/ ?(\d{1,2})\/ ?(\d{1,2})(?!\d)/);
    if (issued) meta.issued = `${issued[1]}-${issued[2].padStart(2, "0")}-${issued[3].padStart(2, "0")}`;
    const ent = text.match(/入学年月日 ?: ?(20\d\d)/) || text.match(/適用カリキュラム年度 ?: ?(20\d\d)/);
    if (ent) meta.entrance = Number(ent[1]);

    const course = text.match(/コース・専修:(なし|[^:]*?コース)/);
    if (course) meta.courseType = /先進/.test(course[1]) ? "advanced" : /総合/.test(course[1]) ? "general" : null;
    const grade = text.match(/年次 ?: ?(\d)年次/);
    if (grade) meta.grade = Number(grade[1]);
    return meta;
  }

  // 成績の欄から点数を読む（「履修中」は予定 = null）
  function scoreOf(token) {
    if (/^\d{1,3}$/.test(token)) return { score: Math.min(100, Number(token)), result: token };
    if (token === "履修") return { score: null, result: "履修中" };
    if (/^[NＮ]$/.test(token)) return { score: 60, result: "認定", note: "認定科目（60点として取り込み）" };
    return { score: null, result: token, problem: `点数「${token}」を読み取れませんでした` };
  }

  // 試験成績一覧表の行を読む
  function parseGrades(text, meta, find) {
    const re = new RegExp(`(\\d+\\.\\d) (20\\d\\d) ${KIND} ${PERIOD} (\\S+)`, "g");
    const rows = [];
    let m;
    while ((m = re.exec(text))) {
      const before = text
        .slice(Math.max(0, m.index - 120), m.index)
        .trim()
        .split(" ")
        .slice(-6);
      let course = null,
        pdfName = before.slice(-3, -2)[0] || before[0] || "";
      for (let k = before.length - 1; k >= 0; k--) {
        const hit = find(before[k]);
        if (hit) {
          course = hit;
          pdfName = before[k];
          break;
        }
      }
      const year = Number(m[2]);
      const s = scoreOf(m[5]);
      const term = course && meta.entrance ? toTerm(year - meta.entrance + 1, m[4], course) : null;
      rows.push({
        pdfName: pdfName.replace(/^\[遠\]/, "").replace(/\*+$/, ""),
        course,
        term,
        year,
        period: m[4],
        units: Number(m[1]),
        ...s,
        problem: !course ? "科目表にない科目です" : !term ? "学期を決められませんでした" : s.problem,
      });
    }
    return rows;
  }

  // 履修登録科目確認通知書の行を読む
  function parseRegistration(text, meta, find) {
    const yearMatch = text.replace(/ /g, "").match(/(20\d\d)年度履修登録科目確認通知書/);
    const year = yearMatch ? Number(yearMatch[1]) : null;
    const re = new RegExp(`(\\d{6}) ${PERIOD} ${KIND} (\\d+\\.\\d) (\\S+)`, "g");
    const rows = [];
    const seen = new Set();
    let m;
    while ((m = re.exec(text))) {
      if (seen.has(m[1])) continue;
      seen.add(m[1]);
      const course = find(m[5]);
      const grade = year && meta.entrance ? year - meta.entrance + 1 : meta.grade;
      const term = course ? toTerm(grade, m[2], course) : null;
      rows.push({
        pdfName: m[5].replace(/^\[遠\]/, "").replace(/\*+$/, ""),
        course,
        term,
        year,
        period: m[2],
        units: Number(m[4]),
        code: m[1],
        score: null,
        result: "登録",
        problem: !course ? "科目表にない科目です" : !term ? "学期を決められませんでした" : null,
      });
    }
    return rows;
  }

  // 書類の種類を見分けて、科目データと照合した行の一覧を返す
  function parseText(rawText, { courses, inCourseType, fallbackType = null }) {
    const text = flatten(rawText);
    const meta = readMeta(text);

    const type = meta.courseType || fallbackType;

    const index = new Map();
    const ordered = type ? [...courses.filter((c) => inCourseType(c, type)), ...courses] : courses;
    for (const c of ordered) {
      const key = normName(c.name);
      if (!index.has(key)) index.set(key, c);
    }
    const find = (name) => index.get(normName(name)) || null;

    let kind = null,
      rows = [];
    const compact = text.replace(/ /g, "");
    if (compact.includes("試験成績一覧表")) {
      kind = "grades";
      rows = parseGrades(text, meta, find);
    } else if (compact.includes("履修登録科目確認通知書")) {
      kind = "registration";
      rows = parseRegistration(text, meta, find);
    }
    const title = kind === "grades" ? "試験成績一覧表" : kind === "registration" ? "履修登録科目確認通知書" : null;
    return { kind, title, ...meta, rows };
  }

  // PDF ファイルを読み取って結果を返す
  async function read(file, opts) {
    const text = await extractText(file);
    return parseText(text, opts);
  }

  // ==== 読み取り結果を確かめてから取り込む画面（<dialog id="importDialog"> は各ページの共通部分にある） ====
  const state = Store.state;
  const importDialog = $("importDialog");
  const importBody = $("importBody");

  let importResult = null;

  // 上部バーの「PDF読込」に、操作されたときの処理を付ける（Header.init() から呼ばれる）
  function init() {
    $("pdfImportBtn").addEventListener("click", () => $("pdfInput").click());
    $("pdfInput").addEventListener("change", async (e) => {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      importBody.innerHTML = `<h2 id="importTitle">PDF を読み取っています…</h2><p class="import-meta">${esc(file.name)}</p>`;

      importDialog.showModal();
      try {
        importResult = await read(file, {
          courses: Store.data.courses,
          inCourseType: Store.inCourseType,
          fallbackType: state.courseType,
        });
        renderImport();
      } catch (err) {
        importBody.innerHTML = `<h2 id="importTitle">読み取れませんでした</h2>
          <p class="import-meta">${esc(err.message || String(err))}</p>
          <div class="import-actions"><button value="cancel">閉じる</button></div>`;
      }
    });
    importBody.addEventListener("submit", (e) => {
      if (e.submitter?.value === "apply" && importResult) applyImport();
      importResult = null;
    });
  }

  // PDF の読み取り結果と「取り込む」ボタンを出す
  function renderImport() {
    const r = importResult;

    if (!r.kind || !r.rows.length) {
      importBody.innerHTML = `<h2 id="importTitle">取り込める内容が見つかりませんでした</h2>
        <p class="import-meta">名城大学の「試験成績一覧表」または「履修登録科目確認通知書」の PDF を選んでください。</p>
        <div class="import-actions"><button value="cancel">閉じる</button></div>`;
      return;
    }
    const meta = [
      r.issued && `発行日 ${r.issued}`,
      r.entrance && `${r.entrance}年度入学`,
      r.courseType && COURSE_TYPES[r.courseType],
    ]
      .filter(Boolean)
      .join("・");

    const changeMeta =
      (r.entrance && r.entrance !== state.entrance) || (r.courseType && r.courseType !== state.courseType);

    const ok = r.rows.filter((x) => !x.problem).length;

    importBody.innerHTML = `
      <h2 id="importTitle">${esc(r.title)}の読み取り結果</h2>
      <p class="import-meta">${esc(meta)} ／ ${r.rows.length}行のうち ${ok}行を取り込めます</p>
      <p class="import-meta">${
        r.kind === "grades"
          ? "点数のある科目は、その学期の点数として入れます（同じ学期の回があれば上書き）。「履修中」は予定として入れます。"
          : "登録した科目を、その学期の予定として入れます（点数が入っている回はそのまま）。"
      }</p>
      ${
        changeMeta
          ? `<label class="import-check"><input type="checkbox" id="importMeta" checked>
        入学年度とコースを PDF に合わせる（今：${state.entrance}年度入学・${COURSE_TYPES[state.courseType]}）</label>`
          : ""
      }
      <div class="import-table-wrap"><table class="import-table">
        <thead><tr><th></th><th>PDF の科目名</th><th>このアプリの科目</th><th>学期</th><th>結果</th></tr></thead>
        <tbody>${r.rows
          .map(
            (x, i) => `
          <tr class="${x.problem ? "is-ng" : ""}">
            <td><input type="checkbox" data-row="${i}" ${x.problem ? "disabled" : "checked"} aria-label="${esc(x.pdfName)}を取り込む"></td>
            <td>${esc(x.pdfName)}</td>
            <td>${x.course ? esc(x.course.name) : "—"}</td>
            <td>${x.term ? TERM_LABEL(x.term) : "—"}</td>
            <td>${esc(x.problem || x.note || (x.score != null ? `${x.score}点` : x.result))}</td>
          </tr>`,
          )
          .join("")}</tbody>
      </table></div>
      <div class="import-actions">
        <button value="cancel">やめる</button>
        <button value="apply" class="primary" id="importApply">取り込む</button>
      </div>`;
  }

  // チェックした行を履修計画に入れて保存する
  function applyImport() {
    const r = importResult;

    if ($("importMeta")?.checked) {
      if (r.entrance && ENTRANCE_YEARS.includes(r.entrance)) state.entrance = r.entrance;
      if (r.courseType) state.courseType = r.courseType;
    }
    let count = 0;
    importBody.querySelectorAll("input[data-row]:checked").forEach((box) => {
      const x = r.rows[Number(box.dataset.row)];
      if (!x || x.problem) return;

      const p = (state.plan[x.course.id] ||= { attempts: [] });
      const same = p.attempts.find((a) => a.term === x.term);

      if (r.kind === "grades") {
        if (same) {
          if (x.score != null) same.score = x.score;
        } else p.attempts.push({ term: x.term, score: x.score });
      } else if (!same) {
        p.attempts.push({ term: x.term, score: null });
      }

      if (x.code) p.code = x.code;
      sortAttempts(p.attempts);
      count++;
    });
    // 保存して、ページ・上部バー・サイドバーに知らせる
    Store.change({});
    showToast(`${count}科目を取り込みました`);
  }

  return { read, init };
})();
