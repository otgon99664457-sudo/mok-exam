// Шалгалтуудын жагсаалт + шинээр үүсгэх
import { Suspense } from "react";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createTest } from "./actions";

export default function TestsPage() {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <TestList />
    </Suspense>
  );
}

async function TestList() {
  await requireRole(["teacher", "admin"]);
  const supabase = await createClient();
  const { data: tests = [] } = await supabase
    .from("tests").select("id, title, exam_type, is_active, results_released, opens_at, attempts(count)")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Шалгалтууд</h1>
      <form action={createTest} className="card flex flex-wrap items-end gap-3">
        <div className="flex-1">
          <label htmlFor="title" className="label">Шинэ шалгалтын нэр</label>
          <input id="title" name="title" required placeholder="ж: IELTS Reading мок #1" className="input" />
        </div>
        <div>
          <label htmlFor="exam_type" className="label">Төрөл</label>
          <select id="exam_type" name="exam_type" className="input">
            <option>IELTS</option><option>SAT</option>
          </select>
        </div>
        <button className="btn">Үүсгэх</button>
      </form>

      <div className="grid gap-3">
        {tests.map((t) => (
          <Link key={t.id} href={`/teacher/tests/${t.id}`} className="card flex flex-wrap items-center justify-between gap-2 hover:border-slate-400">
            <div>
              <div className="font-semibold">{t.title}</div>
              <div className="text-sm text-slate-500">{t.exam_type} · {t.attempts?.[0]?.count ?? 0} оролдлого</div>
            </div>
            <div className="flex gap-2 text-xs">
              <span className={`rounded px-2 py-0.5 ${t.is_active ? "bg-green-100 text-green-800" : "bg-slate-100"}`}>
                {t.is_active ? "Сурагчдад нээлттэй" : "Хаалттай"}
              </span>
              {t.results_released && <span className="rounded bg-sky-100 px-2 py-0.5 text-sky-800">Дүн нийтэлсэн</span>}
            </div>
          </Link>
        ))}
        {tests.length === 0 && <p className="text-slate-500">Шалгалт алга.</p>}
      </div>
    </div>
  );
}
