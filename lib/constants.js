// Хуудас бүрт давтагддаг нэр, жагсаалтуудыг нэг газар хадгална.
// Хөтөч болон серверт хоёуланд ашиглагдана.

export const EXAM_TYPES = ["IELTS", "SAT"];

// Шалгалтын төрөл бүрийн хэсгүүд
export const SECTIONS = {
  IELTS: [
    { key: "listening", label: "Listening" },
    { key: "reading", label: "Reading" },
    { key: "writing", label: "Writing" },
    { key: "speaking", label: "Speaking" },
  ],
  SAT: [
    { key: "rw", label: "Reading & Writing" },
    { key: "math", label: "Math" },
  ],
};

export const SECTION_LABEL = {
  listening: "Listening", reading: "Reading", writing: "Writing",
  speaking: "Speaking", rw: "Reading & Writing", math: "Math",
};

// Асуултын төрлүүд: key, монгол нэр, автоматаар дүгнэгдэх эсэх
export const QTYPES = [
  { key: "mc", label: "Сонгох (A–D)", auto: true },
  { key: "numeric", label: "Тоо бичих", auto: true },
  { key: "tfng", label: "True / False / Not Given", auto: true },
  { key: "fill", label: "Нөхөх", auto: true },
  { key: "essay", label: "Эссэ", auto: false },
  { key: "speaking", label: "Ярианы сэдэв", auto: false },
];
export const QTYPE_LABEL = Object.fromEntries(QTYPES.map((q) => [q.key, q.label]));
export const AUTO_GRADED = QTYPES.filter((q) => q.auto).map((q) => q.key);

export const TFNG_OPTIONS = ["TRUE", "FALSE", "NOT GIVEN"];

export const STATUSES = [
  { key: "draft", label: "Ноорог", color: "bg-slate-100 text-slate-700" },
  { key: "reviewed", label: "Шалгасан", color: "bg-amber-100 text-amber-800" },
  { key: "published", label: "Нийтэлсэн", color: "bg-green-100 text-green-800" },
];
export const STATUS_LABEL = Object.fromEntries(STATUSES.map((s) => [s.key, s.label]));

export const LETTERS = ["A", "B", "C", "D", "E", "F"];

// Олон зөв хариултыг "|" тэмдгээр тусгаарлаж бичнэ: "10am | 10 a.m."
export function splitAnswers(text) {
  return String(text ?? "")
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean);
}
