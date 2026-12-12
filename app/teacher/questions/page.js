// Асуултын сан: шүүлтүүр, хайлт, төлөв солих
import { Suspense } from "react";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { EXAM_TYPES, SECTION_LABEL, QTYPE_LABEL, QTYPES, STATUSES } from "@/lib/constants";
import RichText from "@/components/RichText";
import { setQuestionStatus } from "./actions";

export default function QuestionsPage({ searchParams }) {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <QuestionList searchParams={searchParams} />
    </Suspense>
  );
}

async function QuestionList({ searchParams }) {
  await requireRole(["teacher", "admin"]);
  const sp = await searchParams; // ?exam=IELTS&status=draft&q=bee
  const supabase = await createClient();

  let query = supabase
    .from("questions")
    .select("id, exam_type, section, qtype, prompt, status, passages(title)")
    .order("updated_at", { ascending: false })
    .limit(200);
  if (sp.exam) query = query.eq("exam_type", sp.exam);
  if (sp.qtype) query = query.eq("qtype", sp.qtype);
  if (sp.status) query = query.eq("status", sp.status);
  if (sp.q) query = query.ilike("prompt", `%${sp.q}%`);
  const { data: questions = [] } = await query;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Асуултууд</h1>
        <Link href="/teacher/questions/new" className="btn">+ Шинэ асуулт</Link>
      </div>

      {/* GET маягт: шүүлтүүрийг URL-д бичдэг тул хуудсыг дахин ачаалсан ч хадгалагдана */}
      <form className="flex flex-wrap gap-2">
        <select name="exam" defaultValue={sp.exam || ""} className="input w-auto" aria-label="Шалгалт">
          <option value="">Бүх шалгалт</option>
          {EXAM_TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select name="qtype" defaultValue={sp.qtype || ""} className="input w-auto" aria-label="Төрөл">
          <option value="">Бүх төрөл</option>
          {QTYPES.map((q) => <option key={q.key} value={q.key}>{q.label}</option>)}
        </select>
        <select name="status" defaultValue={sp.status || ""} className="input w-auto" aria-label="Төлөв">
          <option value="">Бүх төлөв</option>
          {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
        <input name="q" defaultValue={sp.q || ""} placeholder="Хайх…" className="input w-48" />
        <button className="btn-ghost">Шүүх</button>
      </form>

      <p className="text-sm text-slate-500">{questions.length} асуулт</p>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b text-slate-500">
            <tr><th className="py-2">Асуулт</th><th>Хэсэг</th><th>Төрөл</th><th>Төлөв</th></tr>
          </thead>
          <tbody>
            {questions.map((q) => (
              <tr key={q.id} className="border-b border-slate-100 align-top">
                <td className="max-w-md py-2">
                  <Link href={`/teacher/questions/${q.id}`} className="hover:underline">
                    <RichText text={q.prompt.length > 120 ? q.prompt.slice(0, 120) + "…" : q.prompt} />
                  </Link>
                  {q.passages?.title && <div className="text-xs text-slate-500">Эх бичвэр: {q.passages.title}</div>}
                </td>
                <td className="whitespace-nowrap">{q.exam_type} · {SECTION_LABEL[q.section]}</td>
                <td className="whitespace-nowrap">{QTYPE_LABEL[q.qtype]}</td>
                <td>
                  <form action={setQuestionStatus} className="flex gap-1">
                    <input type="hidden" name="id" value={q.id} />
                    <select name="status" defaultValue={q.status} className="input w-auto py-1 text-xs" aria-label="Төлөв">
                      {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                    </select>
                    <button className="btn-ghost px-2 py-1 text-xs">OK</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
