// Нэг оролдлогын дэлгэрэнгүй дүн: сурагч болон багшид хоёуланд нь.
// Асуулт бүрийн хариулт, зөв хариулт, тайлбар.
import RichText from "@/components/RichText";
import { LETTERS, QTYPE_LABEL } from "@/lib/constants";

// mc хариултыг сурагчийн харсан үсгээр биш, асуултын анхны сонголтоор харуулна
function showAnswer(item, value) {
  if (value === null || value === undefined || value === "") return "—";
  if (item.questions.qtype === "mc") {
    const i = Number(value);
    return `${LETTERS[i]}. ${item.questions.options?.[i] ?? ""}`;
  }
  return String(value);
}

function showKey(item) {
  const k = item.key;
  if (!k || !k.accepted?.length) return "—";
  if (item.questions.qtype === "mc") {
    return k.accepted.map((l) => `${l}. ${item.questions.options?.[LETTERS.indexOf(l)] ?? ""}`).join(" / ");
  }
  return k.accepted.join(" / ");
}

export default function ResultView({ result, answerLabel = "Таны хариулт" }) {
  const { attempt, items } = result;
  const correct = items.filter((i) => i.is_correct).length;
  const manual = items.filter((i) => i.is_correct === null).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card">
          <div className="text-sm text-slate-500">{attempt.tests.exam_type === "IELTS" ? "Band (ойролцоо)" : "Оноо"}</div>
          <div className="text-3xl font-bold">{attempt.scaled_score ?? "—"}</div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-500">Түүхий оноо</div>
          <div className="text-3xl font-bold">{attempt.raw_score ?? 0}<span className="text-lg text-slate-400"> / {attempt.max_score ?? 0}</span></div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-500">Зөв хариулт</div>
          <div className="text-3xl font-bold">{correct}<span className="text-lg text-slate-400"> / {items.length - manual}</span></div>
          {manual > 0 && <div className="text-xs text-slate-500">{manual} асуултыг багш гараар дүгнэнэ</div>}
        </div>
      </div>

      <ol className="space-y-3">
        {items.map((item, n) => (
          <li key={item.id} className={`card border-l-4 ${item.is_correct === true ? "border-l-green-500" : item.is_correct === false ? "border-l-red-500" : "border-l-slate-300"}`}>
            <div className="mb-1 text-xs text-slate-500">
              {n + 1} · {QTYPE_LABEL[item.questions.qtype]}
              {item.questions.passages?.title && ` · ${item.questions.passages.title}`}
            </div>
            <RichText text={item.questions.prompt} className="font-medium" />
            <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-[9rem_1fr]">
              <dt className="text-slate-500">{answerLabel}</dt>
              <dd className={item.is_correct === true ? "text-green-700" : item.is_correct === false ? "text-red-700" : ""}>
                <RichText text={showAnswer(item, item.answer)} />
              </dd>
              {item.is_correct !== null && (
                <>
                  <dt className="text-slate-500">Зөв хариулт</dt>
                  <dd><RichText text={showKey(item)} /></dd>
                </>
              )}
              {item.key?.explanation && (
                <>
                  <dt className="text-slate-500">Тайлбар</dt>
                  <dd><RichText text={item.key.explanation} /></dd>
                </>
              )}
            </dl>
          </li>
        ))}
      </ol>
    </div>
  );
}
