"use client";
// Эх бичвэр нэмэх / засах маягт
import { useActionState, useState } from "react";
import { savePassage } from "@/app/teacher/passages/actions";
import { EXAM_TYPES, SECTIONS, STATUSES } from "@/lib/constants";
import MathField from "./MathField";
import FileUpload from "./FileUpload";

export default function PassageForm({ passage, imageUrl, audioUrl }) {
  const [state, formAction, pending] = useActionState(savePassage, {});
  const [examType, setExamType] = useState(passage?.exam_type || "IELTS");
  const [section, setSection] = useState(passage?.section || "reading");

  return (
    <form action={formAction} className="card space-y-4">
      <input type="hidden" name="id" value={passage?.id || ""} />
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
          <label htmlFor="status" className="label">Төлөв</label>
          <select id="status" name="status" defaultValue={passage?.status || "draft"} className="input">
            {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="title" className="label">Гарчиг</label>
        <input id="title" name="title" defaultValue={passage?.title || ""} className="input" />
      </div>
      <MathField name="body" label="Эх бичвэр (англиар)" rows={14} defaultValue={passage?.body || ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <span className="label">Зураг (заавал биш)</span>
          <FileUpload name="image_path" kind="image" folder="passages" defaultPath={passage?.image_path || ""} defaultUrl={imageUrl} />
        </div>
        {section === "listening" && (
          <div>
            <span className="label">Аудио (Listening)</span>
            <FileUpload name="audio_path" kind="audio" folder="audio" defaultPath={passage?.audio_path || ""} defaultUrl={audioUrl} />
          </div>
        )}
      </div>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      {state.ok && <p role="status" className="text-sm text-green-700">{state.ok}</p>}
      <button className="btn" disabled={pending}>{pending ? "Хадгалж байна…" : "Хадгалах"}</button>
    </form>
  );
}
