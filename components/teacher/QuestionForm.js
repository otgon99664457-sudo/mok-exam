"use client";
// Асуулт нэмэх / засах маягт. Асуултын төрлөөс хамаарч талбарууд өөрчлөгдөнө.
import { useActionState, useState } from "react";
import { saveQuestion } from "@/app/teacher/questions/actions";
import { EXAM_TYPES, SECTIONS, QTYPES, STATUSES, TFNG_OPTIONS, LETTERS } from "@/lib/constants";
import MathField from "./MathField";
import FileUpload from "./FileUpload";

export default function QuestionForm({ question, answerKey, passages, defaultPassageId, imageUrl }) {
  const [state, formAction, pending] = useActionState(saveQuestion, {});

  // Эх бичвэрээс эхэлсэн бол шалгалт, хэсгийг түүнээс авна
  const startPassage = passages.find((p) => p.id === (question?.passage_id || defaultPassageId));
  const [examType, setExamType] = useState(question?.exam_type || startPassage?.exam_type || "IELTS");
  const [section, setSection] = useState(question?.section || startPassage?.section || "reading");
  const [qtype, setQtype] = useState(question?.qtype || (section === "reading" ? "tfng" : "mc"));
  const [optionCount, setOptionCount] = useState(Math.max(4, question?.options?.length || 4));

  const passageChoices = passages.filter((p) => p.exam_type === examType && p.section === section);
  const accepted = answerKey?.accepted || [];

  return (
    <form action={formAction} className="card space-y-5">
      <input type="hidden" name="id" value={question?.id || ""} />

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="exam_type" className="label">Шалгалт</label>
          <select id="exam_type" name="exam_type" value={examType} className="input"
            onChange={(e) => { setExamType(e.target.value); setSection(SECTIONS[e.target.value][0].key); }}>
            {EXAM_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="section" className="label">Хэсэг</label>
          <select id="section" name="section" value={section} onChange={(e) => setSection(e.target.value)} className="input">
            {SECTIONS[examType].map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="qtype" className="label">Асуултын төрөл</label>
          <select id="qtype" name="qtype" value={qtype} onChange={(e) => setQtype(e.target.value)} className="input">
            {QTYPES.map((q) => <option key={q.key} value={q.key}>{q.label}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="passage_id" className="label">Эх бичвэр / аудио (заавал биш)</label>
        <select id="passage_id" name="passage_id" defaultValue={question?.passage_id || defaultPassageId || ""} className="input">
          <option value="">— Эх бичвэргүй —</option>
          {passageChoices.map((p) => <option key={p.id} value={p.id}>{p.title || "(гарчиггүй)"}</option>)}
        </select>
      </div>

      <MathField name="prompt" label={qtype === "speaking" ? "Ярианы сэдэв / асуулт" : "Асуулт"} required
        rows={qtype === "essay" || qtype === "speaking" ? 6 : 3} defaultValue={question?.prompt || ""} />

      {/* --- Төрөл бүрийн зөв хариулт --- */}
      {qtype === "mc" && (
        <fieldset className="space-y-2">
          <legend className="label">Сонголтууд ба зөв хариулт (зөвийг нь сонгоно)</legend>
          {Array.from({ length: optionCount }).map((_, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="radio" name="mc_answer" value={LETTERS[i]} defaultChecked={accepted[0] === LETTERS[i]}
                aria-label={`${LETTERS[i]} зөв`} className="h-5 w-5" />
              <span className="w-5 font-semibold">{LETTERS[i]}</span>
              <input name="options" defaultValue={question?.options?.[i] || ""} className="input" aria-label={`Сонголт ${LETTERS[i]}`} />
            </div>
          ))}
          {optionCount < 6 && (
            <button type="button" className="btn-ghost" onClick={() => setOptionCount(optionCount + 1)}>+ Сонголт нэмэх</button>
          )}
        </fieldset>
      )}

      {qtype === "tfng" && (
        <div>
          <label htmlFor="tfng_answer" className="label">Зөв хариулт</label>
          <select id="tfng_answer" name="tfng_answer" defaultValue={accepted[0] || ""} className="input">
            <option value="" disabled>Сонгоно уу</option>
            {TFNG_OPTIONS.map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
      )}

      {(qtype === "numeric" || qtype === "fill") && (
        <div>
          <label htmlFor="text_answers" className="label">
            Зөв хариултууд — мөр бүрт нэг хувилбар {qtype === "numeric" ? "(0.5 ба 1/2-ийг ижил гэж тооцно)" : "(том жижиг үсэг хамаагүй)"}
          </label>
          <textarea id="text_answers" name="text_answers" rows={3} className="input font-mono text-sm"
            defaultValue={accepted.join("\n")} placeholder={qtype === "fill" ? "10am\n10 a.m." : "8"} />
        </div>
      )}

      {(qtype === "essay" || qtype === "speaking") && (
        <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
          Энэ төрлийг багш гараар дүгнэнэ. Зөв хариулт оруулахгүй.
        </p>
      )}

      <MathField name="explanation" label="Тайлбар (дүн нийтэлсний дараа сурагчид харагдана)" rows={2}
        defaultValue={answerKey?.explanation || ""} />

      <div>
        <span className="label">Зураг (заавал биш)</span>
        <FileUpload name="image_path" kind="image" folder="questions" defaultPath={question?.image_path || ""} defaultUrl={imageUrl} />
      </div>

      <div className="grid gap-4 sm:grid-cols-5">
        <div>
          <label htmlFor="points" className="label">Оноо</label>
          <input id="points" name="points" type="number" min="0" step="0.5" defaultValue={answerKey?.points ?? 1} className="input" />
        </div>
        <div>
          <label htmlFor="difficulty" className="label">Түвшин</label>
          <select id="difficulty" name="difficulty" defaultValue={question?.difficulty || 2} className="input">
            <option value="1">1 — хялбар</option><option value="2">2 — дунд</option><option value="3">3 — хүнд</option>
          </select>
        </div>
        <div>
          <label htmlFor="position" className="label">Дараалал</label>
          <input id="position" name="position" type="number" defaultValue={question?.position ?? 0} className="input" />
        </div>
        <div>
          <label htmlFor="variant_group" className="label">Хувилбарын бүлэг</label>
          <input id="variant_group" name="variant_group" defaultValue={question?.variant_group || ""} className="input" placeholder="ж: alg-1" />
        </div>
        <div>
          <label htmlFor="status" className="label">Төлөв</label>
          <select id="status" name="status" defaultValue={question?.status || "draft"} className="input">
            {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="allow_shuffle" defaultChecked={question?.allow_shuffle ?? true} className="h-4 w-4" />
        Сурагч бүрт асуултын дараалал, A–D хувилбарыг холихыг зөвшөөрөх (Listening-ийг хэзээ ч холихгүй)
      </label>

      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state.ok && <p role="status" className="text-sm text-green-700">{state.ok}</p>}

      <div className="flex flex-wrap gap-2">
        <button className="btn" disabled={pending}>{pending ? "Хадгалж байна…" : "Хадгалах"}</button>
        <button className="btn-ghost" name="next" value="new" disabled={pending}>Хадгалаад дараагийн асуулт</button>
      </div>
    </form>
  );
}
