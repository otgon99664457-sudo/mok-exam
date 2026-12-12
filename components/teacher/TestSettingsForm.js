"use client";
// Шалгалтын ерөнхий тохиргоо. Огноог хөтөчийн цагийн бүсээр (Улаанбаатар)
// оруулаад ISO хэлбэрт хөрвүүлж сервер рүү илгээнэ.
import { useActionState, useState } from "react";
import { updateTest } from "@/app/teacher/tests/actions";

// ISO → <input type="datetime-local">-ийн утга (орон нутгийн цагаар)
function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function DateTimeField({ name, label, iso }) {
  const [local, setLocal] = useState(toLocalInput(iso));
  return (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <input id={name} type="datetime-local" value={local} onChange={(e) => setLocal(e.target.value)} className="input" />
      {/* new Date("2026-12-14T09:00") нь хөтөчийн цагийн бүсээр уншигдана */}
      <input type="hidden" name={name} value={local ? new Date(local).toISOString() : ""} />
    </div>
  );
}

export default function TestSettingsForm({ test, attemptCount }) {
  const [state, formAction, pending] = useActionState(updateTest, {});
  return (
    <form action={formAction} className="card space-y-4">
      <input type="hidden" name="id" value={test.id} />
      <div>
        <label htmlFor="title" className="label">Нэр</label>
        <input id="title" name="title" defaultValue={test.title} required className="input" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <DateTimeField name="opens_at" label="Эхлэх боломжтой цаг (хоосон бол шууд)" iso={test.opens_at} />
        <DateTimeField name="closes_at" label="Хаагдах цаг (хоосон бол хаагдахгүй)" iso={test.closes_at} />
      </div>
      <div className="space-y-2 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="shuffle_enabled" defaultChecked={test.shuffle_enabled} className="h-4 w-4" />
          Асуултын дараалал, A–D хувилбарыг сурагч бүрт холих
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="is_active" defaultChecked={test.is_active} className="h-4 w-4" />
          Сурагчдад нээх (жагсаалтад харагдана)
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="results_released" defaultChecked={test.results_released} className="h-4 w-4" />
          Дүн, тайлбарыг сурагчдад нийтлэх
        </label>
      </div>
      {attemptCount > 0 && (
        <p className="rounded-lg bg-amber-50 p-2 text-sm text-amber-800">
          {attemptCount} сурагч эхэлсэн байна. Асуултын өөрчлөлт зөвхөн шинээр эхлэх сурагчдад хамаарна.
        </p>
      )}
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      {state.ok && <p className="text-sm text-green-700">{state.ok}</p>}
      <button className="btn" disabled={pending}>{pending ? "Хадгалж байна…" : "Хадгалах"}</button>
    </form>
  );
}
