"use client";
// Нэг асуултыг сурагчид харуулж, хариултыг авна. Шалгалтын дэлгэц болон
// багшийн "Сурагчийн харагдац"-д хоёуланд ашиглагдана.
// Шалгалтын дэлгэц англиар байх ёстой тул энд бүх бичиг англи.
//
// Props:
//   question — { id, qtype, prompt, options, image_url }
//              options нь сурагчид ХАРАГДАХ дарааллаар (холисон байж болно)
//   optionOrder — options[i] нь анхны хэддүгээр сонголт вэ (mc хариултыг
//              анхны дугаараар хадгалдаг тул холилтоос хамаарахгүй)
//   value, onChange — хариулт (mc: анхны дугаар "0".."3")
import RichText from "@/components/RichText";
import { LETTERS, TFNG_OPTIONS } from "@/lib/constants";

export default function QuestionInput({ number, question, optionOrder, value, onChange, disabled = false }) {
  const q = question;
  const order = optionOrder?.length ? optionOrder : (q.options || []).map((_, i) => i);
  const set = (v) => onChange?.(v);

  return (
    <div className="space-y-3">
      <p className="leading-relaxed">
        <span className="mr-2 inline-flex h-7 min-w-7 items-center justify-center rounded bg-slate-900 px-1.5 text-sm font-bold text-white">
          {number}
        </span>
        <RichText text={q.prompt} />
      </p>

      {q.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={q.image_url} alt="" className="max-h-72 rounded border" />
      )}

      {q.qtype === "mc" && (
        <div className="space-y-2" role="radiogroup">
          {order.map((orig, shown) => (
            <label key={orig}
              className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-300 p-3 has-[:checked]:border-slate-900 has-[:checked]:bg-slate-50">
              <input type="radio" name={`q-${q.id}`} className="mt-1 h-4 w-4" disabled={disabled}
                checked={String(value) === String(orig)} onChange={() => set(String(orig))} />
              <span><b className="mr-1">{LETTERS[shown]}.</b><RichText text={q.options[orig]} /></span>
            </label>
          ))}
        </div>
      )}

      {q.qtype === "tfng" && (
        <div className="flex flex-wrap gap-2" role="radiogroup">
          {TFNG_OPTIONS.map((o) => (
            <label key={o}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 has-[:checked]:border-slate-900 has-[:checked]:bg-slate-50">
              <input type="radio" name={`q-${q.id}`} className="h-4 w-4" disabled={disabled}
                checked={value === o} onChange={() => set(o)} />
              {o}
            </label>
          ))}
        </div>
      )}

      {(q.qtype === "fill" || q.qtype === "numeric") && (
        <input className="input max-w-xs" value={value || ""} disabled={disabled}
          onChange={(e) => set(e.target.value)} aria-label={`Answer ${number}`}
          inputMode={q.qtype === "numeric" ? "decimal" : "text"} autoComplete="off" spellCheck={false} />
      )}

      {q.qtype === "essay" && (
        <div>
          {/* spellCheck={false}: IELTS-ийн жинхэнэ шалгалттай адил алдаа зааж өгөхгүй */}
          <textarea className="input min-h-72 leading-relaxed" value={value || ""} disabled={disabled}
            onChange={(e) => set(e.target.value)} spellCheck={false} autoCorrect="off" autoCapitalize="off"
            aria-label={`Answer ${number}`} />
          <p className="mt-1 text-sm text-slate-500">Words: {countWords(value)}</p>
        </div>
      )}

      {q.qtype === "speaking" && (
        <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">Speaking recording will be available in a later version.</p>
      )}
    </div>
  );
}

export function countWords(text) {
  return (String(text || "").trim().match(/\S+/g) || []).length;
}
