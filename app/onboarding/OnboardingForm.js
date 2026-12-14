"use client";
// Бүртгэлийн маягт. Алдаа гарвал бөглөсөн утгууд арилахгүй (state.values).
import { useActionState, useEffect } from "react";
import { saveStudentInfo } from "./actions";

const FIELDS = [
  { name: "last_name", label: "Овог", placeholder: "ж: Батын", autoComplete: "family-name" },
  { name: "first_name", label: "Нэр", placeholder: "ж: Болд", autoComplete: "given-name" },
  { name: "school", label: "Сургууль", placeholder: "ж: 1-р сургууль", autoComplete: "organization" },
  { name: "class_name", label: "Анги", placeholder: "ж: 11б", autoComplete: "off" },
  { name: "phone", label: "Өөрийн утас", placeholder: "ж: 99112233", type: "tel", autoComplete: "tel" },
  { name: "parent_phone", label: "Эцэг эхийн аль нэгний утас", placeholder: "ж: 88112233", type: "tel", autoComplete: "off" },
];

export default function OnboardingForm({ email, initial, first }) {
  const [state, formAction, pending] = useActionState(saveStudentInfo, { error: "", values: initial });
  const values = state.values || initial;

  // Бүртгэл дууссан бол нүүр хуудсыг бүтэн ачаална
  useEffect(() => {
    if (state.done) window.location.assign(state.done);
  }, [state.done]);

  return (
    <form action={formAction} className="card space-y-4">
      <div>
        <span className="label">Google бүртгэл</span>
        <p className="text-sm text-slate-700">{email}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <div key={f.name}>
            <label htmlFor={f.name} className="label">{f.label}</label>
            {/* key: алдааны дараа сервер буцаасан утгаар шинээр зурна */}
            <input key={`${f.name}-${values[f.name]}`} id={f.name} name={f.name} required
              type={f.type || "text"} placeholder={f.placeholder} autoComplete={f.autoComplete}
              inputMode={f.type === "tel" ? "numeric" : undefined}
              defaultValue={values[f.name] || ""} className="input" />
          </div>
        ))}
      </div>
      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}
      {state.ok && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{state.ok}</p>}
      <button className="btn w-full" disabled={pending || !!state.done}>
        {pending ? "Хадгалж байна…" : first ? "Бүртгэлээ дуусгах" : "Хадгалах"}
      </button>
    </form>
  );
}
