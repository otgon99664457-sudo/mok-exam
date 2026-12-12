// Хариулт зөв эсэхийг шалгах ЦЭВЭР функцууд (өгөгдлийн сан, сервергүй).
// Тусдаа байгаа нь турших, ойлгоход хялбар.
import { LETTERS } from "./constants.js";

// "  10 A.M. " → "10 a.m."  (жижиг үсэг, илүү зай, төгсгөлийн цэг)
export function normalizeText(s) {
  return String(s ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.。]+$/, "");
}

// "1/2", "0.5", ".5", "-3" → тоо. Уншиж чадахгүй бол null.
export function parseNumber(s) {
  const t = String(s ?? "").trim().replace(/,/g, "");
  if (!t) return null;
  const frac = t.match(/^(-?\d+)\s*\/\s*(\d+)$/);
  if (frac) return Number(frac[2]) === 0 ? null : Number(frac[1]) / Number(frac[2]);
  return /^-?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : null;
}

// Нэг асуултыг шалгана.
//   qtype    — асуултын төрөл
//   accepted — answer_keys.accepted (зөв хувилбарууд)
//   answer   — сурагчийн хариулт (mc бол анхны сонголтын дугаар "0".."3")
// Буцаах утга: true / false, эсвэл гараар дүгнэх бол null.
export function isCorrect(qtype, accepted, answer) {
  if (qtype === "essay" || qtype === "speaking") return null;
  if (answer === null || answer === undefined || String(answer).trim() === "") return false;
  const list = accepted || [];

  if (qtype === "mc") {
    const letter = LETTERS[Number(answer)];
    return list.some((a) => a.trim().toUpperCase() === letter);
  }
  if (qtype === "tfng") {
    return list.some((a) => normalizeText(a) === normalizeText(answer));
  }
  if (qtype === "numeric") {
    const n = parseNumber(answer);
    return list.some((a) => {
      const m = parseNumber(a);
      // Тоо болгож харьцуулна: "0.5" ба "1/2" ижил. Бага зэргийн бөөрөнхийлөлтийг зөвшөөрнө.
      if (n !== null && m !== null) return Math.abs(n - m) < 1e-4;
      return normalizeText(a) === normalizeText(answer);
    });
  }
  // fill
  return list.some((a) => normalizeText(a) === normalizeText(answer));
}

// Түүхий оноог 40-д шилжүүлж, хувиргах хүснэгтээс band олно.
// scale: [{ raw_score, scaled }, ...]
export function toScaled(raw, max, scale) {
  if (!max || !scale?.length) return null;
  const top = Math.max(...scale.map((s) => s.raw_score));
  const r = Math.round((raw / max) * top);
  const row = [...scale].sort((a, b) => b.raw_score - a.raw_score).find((s) => r >= s.raw_score);
  return row ? Number(row.scaled) : null;
}
