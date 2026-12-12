import { Suspense } from "react";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default function ResultsPage() {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <ResultsList />
    </Suspense>
  );
}

async function ResultsList() {
  await requireRole(["teacher", "admin"]);
  const supabase = await createClient();
  const { data: tests = [] } = await supabase.from("tests")
    .select("id, title, exam_type, results_released, attempts(count)").order("created_at", { ascending: false });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Дүн</h1>
      <div className="grid gap-3">
        {tests.map((t) => (
          <Link key={t.id} href={`/teacher/results/${t.id}`} className="card flex items-center justify-between hover:border-slate-400">
            <span className="font-medium">{t.title} <span className="text-sm text-slate-500">· {t.exam_type}</span></span>
            <span className="text-sm text-slate-500">
              {t.attempts?.[0]?.count ?? 0} сурагч · {t.results_released ? "нийтэлсэн" : "нийтлээгүй"}
            </span>
          </Link>
        ))}
        {tests.length === 0 && <p className="text-slate-500">Шалгалт алга.</p>}
      </div>
    </div>
  );
}
