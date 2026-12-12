// Багшийн нүүр: материалын тоо, шуурхай холбоосууд
import { Suspense } from "react";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default function TeacherPage() {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <TeacherHome />
    </Suspense>
  );
}

async function TeacherHome() {
  const me = await requireRole(["teacher", "admin"]);
  const supabase = await createClient();

  // count: "exact", head: true → мөрүүдийг татахгүй, зөвхөн тоог авна
  const count = async (table, filter) => {
    let q = supabase.from(table).select("*", { count: "exact", head: true });
    if (filter) q = filter(q);
    const { count } = await q;
    return count ?? 0;
  };
  const [questions, published, passages, tests] = await Promise.all([
    count("questions"),
    count("questions", (q) => q.eq("status", "published")),
    count("passages"),
    count("tests"),
  ]);

  const cards = [
    ["/teacher/questions", "Асуултууд", `${questions} асуулт, ${published} нийтэлсэн`],
    ["/teacher/passages", "Эх бичвэр", `${passages} эх бичвэр / аудио`],
    ["/teacher/import", "Excel импорт", "Олон асуултыг нэг дор оруулах"],
    ["/teacher/tests", "Шалгалтууд", `${tests} шалгалт`],
    ["/teacher/results", "Дүн", "Сурагчдын үр дүн, дүн нийтлэх"],
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Сайн байна уу, {me.full_name || me.email}</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(([href, title, sub]) => (
          <Link key={href} href={href} className="card hover:border-slate-400">
            <h2 className="font-semibold">{title}</h2>
            <p className="text-sm text-slate-500">{sub}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
