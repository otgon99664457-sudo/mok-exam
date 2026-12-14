// Сурагчдын жагсаалт: сургууль, анги, утас, эцэг эхийн утас.
// Багш эцэг эхтэй холбогдох, ангиар нь шүүхэд ашиглана.
// RLS: profiles-ийг зөвхөн багш, админ бүгдийг нь харна.
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default function StudentsPage({ searchParams }) {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <StudentList searchParams={searchParams} />
    </Suspense>
  );
}

async function StudentList({ searchParams }) {
  await requireRole(["teacher", "admin"]);
  const sp = await searchParams; // ?class=11б&q=Болд
  const supabase = await createClient();

  let query = supabase
    .from("profiles")
    .select("id, last_name, first_name, full_name, school, class_name, phone, parent_phone, profile_completed_at")
    .eq("role", "student")
    .order("class_name")
    .order("last_name");
  if (sp.class) query = query.eq("class_name", sp.class);
  if (sp.q) query = query.or(`first_name.ilike.%${sp.q.replace(/[,()%]/g, "")}%,last_name.ilike.%${sp.q.replace(/[,()%]/g, "")}%`);
  const { data: students = [] } = await query;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Сурагчид</h1>
      <form className="flex flex-wrap gap-2">
        <input name="class" defaultValue={sp.class || ""} placeholder="Анги (ж: 11б)" className="input w-36" />
        <input name="q" defaultValue={sp.q || ""} placeholder="Нэрээр хайх…" className="input w-48" />
        <button className="btn-ghost">Шүүх</button>
      </form>
      <p className="text-sm text-slate-500">{students.length} сурагч</p>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b text-slate-500">
            <tr><th className="py-2">Овог, нэр</th><th>Сургууль</th><th>Анги</th><th>Утас</th><th>Эцэг эхийн утас</th></tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id} className="border-b border-slate-100">
                <td className="py-2 font-medium">
                  {s.last_name || s.first_name ? `${s.last_name} ${s.first_name}` : s.full_name || "—"}
                  {!s.profile_completed_at && <span className="ml-2 text-xs text-orange-700">бүртгэл дутуу</span>}
                </td>
                <td>{s.school || "—"}</td>
                <td>{s.class_name || "—"}</td>
                <td className="whitespace-nowrap">{s.phone ? <a href={`tel:${s.phone}`} className="hover:underline">{s.phone}</a> : "—"}</td>
                <td className="whitespace-nowrap">{s.parent_phone ? <a href={`tel:${s.parent_phone}`} className="hover:underline">{s.parent_phone}</a> : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
