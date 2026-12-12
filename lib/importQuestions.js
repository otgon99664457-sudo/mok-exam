// Excel импортын шалгалт. Файлыг уншсаны дараах мөрүүдийг (массив)
// хүлээн авч, алдааг МӨРИЙН ДУГААРТАЙ, монголоор буцаана.
// Өгөгдлийн сантай холбоогүй цэвэр функц тул турших, ойлгоход хялбар.
import { EXAM_TYPES, SECTIONS, TFNG_OPTIONS, LETTERS, splitAnswers } from "./constants.js";

// Excel-ийн хуудас, баганын нэр (загвар файлтай ижил байх ёстой)
export const PASSAGE_SHEET = "Passages";
export const QUESTION_SHEET = "Questions";
export const PASSAGE_COLUMNS = ["key", "exam_type", "section", "title", "body"];
export const QUESTION_COLUMNS = [
  "passage_key", "exam_type", "section", "qtype", "prompt",
  "option_a", "option_b", "option_c", "option_d",
  "answer", "points", "explanation", "difficulty", "allow_shuffle", "variant_group",
];

const QTYPE_KEYS = ["mc", "numeric", "tfng", "fill", "essay", "speaking"];

// Нэг хуудасны мөрүүдийг { баганын_нэр: утга } объект болгоно.
// rowNumber нь Excel дээр харагдах мөрийн дугаар (толгой мөр = 1).
function toObjects(data, columns, sheetName, errors) {
  if (!data || data.length === 0) return [];
  const header = data[0].map((h) => String(h ?? "").trim());
  const missing = columns.filter((c) => !header.includes(c));
  if (missing.length) {
    errors.push(`"${sheetName}" хуудсанд дараах багана алга: ${missing.join(", ")}`);
    return [];
  }
  return data.slice(1).map((cells, i) => {
    const obj = { rowNumber: i + 2 };
    columns.forEach((c) => {
      const v = cells[header.indexOf(c)];
      obj[c] = v === null || v === undefined ? "" : String(v).trim();
    });
    return obj;
  })
  // Бүрэн хоосон мөрийг алгасна
  .filter((o) => columns.some((c) => o[c] !== ""));
}

function checkExamSection(row, where, errors) {
  if (!EXAM_TYPES.includes(row.exam_type)) {
    errors.push(`${where}: exam_type "${row.exam_type}" буруу (IELTS эсвэл SAT).`);
    return;
  }
  const keys = SECTIONS[row.exam_type].map((s) => s.key);
  if (!keys.includes(row.section)) {
    errors.push(`${where}: section "${row.section}" буруу (${row.exam_type}: ${keys.join(", ")}).`);
  }
}

// sheets: [{ sheet: "Passages", data: [[...], ...] }, ...]
// Буцаах: { errors: [...], passages: [...], questions: [...] }
export function validateImport(sheets) {
  const errors = [];
  const get = (name) => sheets.find((s) => s.sheet === name)?.data;

  const qData = get(QUESTION_SHEET);
  if (!qData) {
    return { errors: [`"${QUESTION_SHEET}" нэртэй хуудас олдсонгүй. Загвар файлыг ашиглана уу.`], passages: [], questions: [] };
  }

  // --- Эх бичвэрүүд ---
  const passages = toObjects(get(PASSAGE_SHEET), PASSAGE_COLUMNS, PASSAGE_SHEET, errors);
  const keys = new Set();
  passages.forEach((p) => {
    const where = `${PASSAGE_SHEET} ${p.rowNumber}-р мөр`;
    if (!p.key) errors.push(`${where}: key хоосон байна.`);
    else if (keys.has(p.key)) errors.push(`${where}: key "${p.key}" давхардсан байна.`);
    keys.add(p.key);
    checkExamSection(p, where, errors);
    if (!p.body) errors.push(`${where}: body (эх бичвэр) хоосон байна.`);
  });

  // --- Асуултууд ---
  const rows = toObjects(qData, QUESTION_COLUMNS, QUESTION_SHEET, errors);
  if (rows.length === 0 && errors.length === 0) errors.push(`"${QUESTION_SHEET}" хуудсанд асуулт алга.`);

  const questions = rows.map((r) => {
    const where = `${QUESTION_SHEET} ${r.rowNumber}-р мөр`;
    checkExamSection(r, where, errors);

    const qtype = r.qtype.toLowerCase();
    if (!QTYPE_KEYS.includes(qtype)) {
      errors.push(`${where}: qtype "${r.qtype}" буруу (${QTYPE_KEYS.join(", ")}).`);
    }
    if (!r.prompt) errors.push(`${where}: prompt (асуулт) хоосон байна.`);

    if (r.passage_key) {
      const p = passages.find((x) => x.key === r.passage_key);
      if (!p) errors.push(`${where}: passage_key "${r.passage_key}" Passages хуудсанд алга.`);
      else if (p.exam_type !== r.exam_type || p.section !== r.section) {
        errors.push(`${where}: эх бичвэрийн exam_type/section асуулттай таарахгүй байна.`);
      }
    }

    const options = [r.option_a, r.option_b, r.option_c, r.option_d].filter(Boolean);
    let accepted = splitAnswers(r.answer);

    if (qtype === "mc") {
      if (options.length < 2) errors.push(`${where}: сонгох асуултад дор хаяж 2 сонголт (option_a, option_b) хэрэгтэй.`);
      accepted = accepted.map((a) => a.toUpperCase());
      const allowed = LETTERS.slice(0, options.length);
      if (accepted.length === 0) errors.push(`${where}: answer хоосон байна (ж: B).`);
      accepted.forEach((a) => {
        if (!allowed.includes(a)) errors.push(`${where}: answer "${a}" буруу (${allowed.join(", ")}-ийн аль нэг).`);
      });
    } else if (qtype === "tfng") {
      accepted = accepted.map((a) => a.toUpperCase());
      if (accepted.length !== 1 || !TFNG_OPTIONS.includes(accepted[0])) {
        errors.push(`${where}: answer нь TRUE, FALSE, NOT GIVEN-ийн аль нэг байх ёстой.`);
      }
    } else if (qtype === "numeric" || qtype === "fill") {
      if (accepted.length === 0) errors.push(`${where}: answer хоосон байна. Олон хувилбарыг | тэмдгээр тусгаарлана.`);
    } else if ((qtype === "essay" || qtype === "speaking") && accepted.length) {
      errors.push(`${where}: эссэ, ярианы асуултад answer бичихгүй (багш гараар дүгнэнэ).`);
    }

    const points = r.points === "" ? 1 : Number(r.points);
    if (Number.isNaN(points) || points < 0) errors.push(`${where}: points тоо байх ёстой.`);

    const difficulty = r.difficulty === "" ? 2 : Number(r.difficulty);
    if (![1, 2, 3].includes(difficulty)) errors.push(`${where}: difficulty нь 1, 2, 3-ын аль нэг.`);

    const shuffleText = r.allow_shuffle.toLowerCase();
    if (shuffleText && !["yes", "no", "true", "false", "1", "0"].includes(shuffleText)) {
      errors.push(`${where}: allow_shuffle нь yes эсвэл no.`);
    }

    return {
      rowNumber: r.rowNumber,
      passage_key: r.passage_key || null,
      exam_type: r.exam_type,
      section: r.section,
      qtype,
      prompt: r.prompt,
      options: qtype === "mc" ? options : [],
      accepted,
      points,
      explanation: r.explanation,
      difficulty,
      allow_shuffle: !["no", "false", "0"].includes(shuffleText),
      variant_group: r.variant_group || null,
    };
  });

  return { errors, passages, questions };
}
