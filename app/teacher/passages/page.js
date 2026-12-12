// Эх бичвэрийн жагсаалт
import { Suspense } from "react";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SECTION_LABEL } from "@/lib/constants";
import StatusBadge from "@/components/StatusBadge";

export default function PassagesPage() {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <PassageList />
    </Suspense>
  );
}

async function PassageList() {
  await requireRole(["teacher", "admin"]);
  const supabase = await createClient();
  // questions(count) — эх бичвэр бүрт хэдэн асуулт холбогдсоныг тоолно
  const { data: passages = [] } = await supabase
    .from("passages")
    .select("id, exam_type, section, title, status, audio_path, updated_at, questions(count)")
    .order("updated_at", { ascending: false });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Эх бичвэр / аудио</h1>
        <Link href="/teacher/passages/new" className="btn">+ Шинэ эх бичвэр</Link>
      </div>
      {passages.length === 0 ? (
        <p className="card text-slate-600">Эх бичвэр алга. Шинээр нэмэх эсвэл Excel-ээр импортлоно уу.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="border-b text-slate-500">
            <tr><th className="py-2">Гарчиг</th><th>Хэсэг</th><th>Асуулт</th><th>Төлөв</th></tr>
          </thead>
          <tbody>
            {passages.map((p) => (
              <tr key={p.id} className="border-b border-slate-100">
                <td className="py-2">
                  <Link href={`/teacher/passages/${p.id}`} className="font-medium underline">{p.title || "(гарчиггүй)"}</Link>
                  {p.audio_path && <span className="ml-2 text-xs text-slate-500">аудиотой</span>}
                </td>
                <td>{p.exam_type} · {SECTION_LABEL[p.section]}</td>
                <td>{p.questions?.[0]?.count ?? 0}</td>
                <td><StatusBadge status={p.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
