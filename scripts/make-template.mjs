// Excel загвар файлыг үүсгэх скрипт.
// Ажиллуулах: node scripts/make-template.mjs
// Үр дүн: public/templates/questions-template.xlsx
// Жишээ асуултууд бүгд шинээр зохиосон (албан ёсны материал биш).
import writeExcelFile from "write-excel-file/node";
import { PASSAGE_COLUMNS, QUESTION_COLUMNS } from "../lib/importQuestions.js";

const head = (cols) => cols.map((value) => ({ value, fontWeight: "bold", backgroundColor: "#e2e8f0" }));
const row = (values) => values.map((v) => (v === "" ? null : { value: v }));

const passageBody =
  "Urban Beekeeping\n\n" +
  "In the last decade, beekeeping has spread from the countryside to city rooftops. " +
  "Supporters argue that urban hives help pollinate parks and private gardens, " +
  "and several cities now offer short courses for beginners.\n\n" +
  "However, some researchers warn that too many hives in one area can leave wild bees " +
  "with less food. A 2019 survey in one European capital counted roughly twelve hives " +
  "per square kilometre in the city centre. The researchers recommended that new hives " +
  "be registered so that their number can be monitored.";

const passages = [
  head(PASSAGE_COLUMNS),
  row(["P1", "IELTS", "reading", "Urban Beekeeping", passageBody]),
];

const questions = [
  head(QUESTION_COLUMNS),
  // 1. TRUE / FALSE / NOT GIVEN
  row(["P1", "IELTS", "reading", "tfng", "Some cities offer beekeeping courses for beginners.", "", "", "", "", "TRUE", 1, "The first paragraph says several cities now offer short courses for beginners.", 1, "yes", ""]),
  // 2. TRUE / FALSE / NOT GIVEN
  row(["P1", "IELTS", "reading", "tfng", "Urban honey tastes better than honey from the countryside.", "", "", "", "", "NOT GIVEN", 1, "The passage does not compare the taste of honey.", 2, "yes", ""]),
  // 3. Нөхөх — олон зөв хариулт
  row(["P1", "IELTS", "reading", "fill", "The survey counted about ______ hives per square kilometre. (ONE WORD OR A NUMBER)", "", "", "", "", "twelve | 12", 1, "\"roughly twelve hives per square kilometre\"", 2, "yes", ""]),
  // 4. Сонгох A–D
  row(["P1", "IELTS", "reading", "mc", "What did the researchers recommend?", "Banning hives in city centres", "Registering new hives", "Planting more flowers in parks", "Offering free courses", "B", 1, "The last sentence: new hives should be registered.", 2, "yes", ""]),
  // 5. SAT Math — тоо бичих, томьёотой
  row(["", "SAT", "math", "numeric", "If \\(\\frac{x}{4} + 3 = 5\\), what is the value of \\(x\\)?", "", "", "", "", "8", 1, "\\(\\frac{x}{4} = 2\\), so \\(x = 8\\).", 1, "yes", ""]),
];

const guide = [
  [{ value: "Хэрхэн бөглөх вэ", fontWeight: "bold" }],
  [{ value: "1. Passages хуудсанд эх бичвэр бүрт нэг мөр. key нь давхардахгүй нэр (ж: P1)." }],
  [{ value: "2. Questions хуудсанд асуулт бүрт нэг мөр. Эх бичвэртэй бол passage_key-д түүний key-г бичнэ." }],
  [{ value: "3. exam_type: IELTS эсвэл SAT. section: IELTS → listening, reading, writing, speaking; SAT → rw, math." }],
  [{ value: "4. qtype: mc (A–D), numeric (тоо), tfng (TRUE/FALSE/NOT GIVEN), fill (нөхөх), essay, speaking." }],
  [{ value: "5. answer: mc → үсэг (B); tfng → TRUE / FALSE / NOT GIVEN; fill, numeric → олон зөв хариултыг | тэмдгээр (10am | 10 a.m.); essay, speaking → хоосон." }],
  [{ value: "6. Томьёо: \\( x^2 \\) мөр дотор, \\[ \\frac{1}{2} \\] тусдаа мөрөнд. $ тэмдэг ашиглахгүй." }],
  [{ value: "7. points (хоосон бол 1), difficulty 1–3 (хоосон бол 2), allow_shuffle yes/no (хоосон бол yes)." }],
  [{ value: "8. Импортолсон бүх материал \"Ноорог\" төлөвтэй орно. Шалгаад \"Нийтэлсэн\" болгоно." }],
  [{ value: "9. Алдаатай мөр байвал нэг ч мөр орохгүй. Алдааг мөрийн дугаартай нь харуулна." }],
];

await writeExcelFile([
  { sheet: "Заавар", data: guide, columns: [{ width: 110 }] },
  { sheet: "Passages", data: passages, columns: [{ width: 8 }, { width: 10 }, { width: 10 }, { width: 24 }, { width: 80 }], stickyRowsCount: 1 },
  { sheet: "Questions", data: questions, columns: QUESTION_COLUMNS.map((c) => ({ width: ["prompt", "explanation"].includes(c) ? 50 : 14 })), stickyRowsCount: 1 },
]).toFile("public/templates/questions-template.xlsx");

console.log("public/templates/questions-template.xlsx үүслээ");
