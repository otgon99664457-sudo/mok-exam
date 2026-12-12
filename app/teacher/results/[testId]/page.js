// Нэг шалгалтын дүнгийн самбар
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { loadTestResults, minutesBetween } from "@/lib/results";
import RichText from "@/components/RichText";
import { setReleased, resetAttempt } from "../actions";

export default function TestResultsPage({ params }) {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <Dashboard params={params} />
    </Suspense>
  );
}

async function Dashboard({ params }) {
  await requireRole(["teacher", "admin"]);
  const { testId } = await params;
  const data = await loadTestResults(testId);
  if (!data) notFound();
  const { test, attempts, itemStats, summary } = data;
  const isIelts = test.exam_type === "IELTS";

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">{test.title} — дүн</h1>
        <div className="flex flex-wrap gap-2">
          <a href={`/api/results/${testId}/csv`} className="btn-ghost">Excel (CSV) татах</a>
          <form action={setReleased}>
            <input type="hidden" name="test_id" value={testId} />
            <input type="hidden" name="released" value={String(!test.results_released)} />
            <button className={test.results_released ? "btn-ghost" : "btn"}>
              {test.results_released ? "Дүнг нуух" : "Дүнг сурагчдад нийтлэх"}
            </button>
          </form>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Stat label="Эхэлсэн" value={summary.started} />
        <Stat label="Илгээсэн" value={summary.submitted} />
        <Stat label="Дундаж оноо" value={summary.avgRaw === null ? "—" : `${summary.avgRaw} / ${summary.maxScore}`} />
        {isIelts && <Stat label="Дундаж band" value={summary.avgScaled ?? "—"} />}
      </div>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Сурагчид</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-slate-500">
              <tr>
                <th className="py-2">Нэр</th><th>Анги</th><th>Төлөв</th><th>Оноо</th>
                {isIelts && <th>Band</th>}<th>Хугацаа</th><th>Хув.</th><th></th>
              </tr>
            </thead>
            <tbody>
              {attempts.map((a) => (
                <tr key={a.id} className="border-b border-slate-100">
                  <td className="py-2 font-medium">{a.profiles?.full_name || "—"}</td>
                  <td>{a.profiles?.class_name || "—"}</td>
                  <td>{a.status === "submitted" ? "Илгээсэн" : <span className="text-amber-700">Өгч байна</span>}</td>
                  <td>{a.raw_score === null ? "—" : `${a.raw_score} / ${a.max_score}`}</td>
                  {isIelts && <td className="font-semibold">{a.scaled_score ?? "—"}</td>}
                  <td>{minutesBetween(a.started_at, a.submitted_at) ?? "—"}{a.submitted_at ? " мин" : ""}</td>
                  <td>{a.version}</td>
                  <td className="flex gap-2 py-2">
                    <Link href={`/teacher/results/${testId}/${a.id}`} className="btn-ghost">Дэлгэрэнгүй</Link>
                    <form action={resetAttempt}>
                      <input type="hidden" name="attempt_id" value={a.id} />
                      <button className="btn-ghost text-red-700" title="Оролдлогыг устгаж, дахин өгөх боломж олгоно">Дахин өгүүлэх</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {attempts.length === 0 && <p className="text-slate-500">Одоогоор хэн ч эхлээгүй.</p>}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Асуулт бүрийн гүйцэтгэл</h2>
        <p className="text-sm text-slate-500">Хамгийн олон сурагч алдсан асуулт эхэнд.</p>
        <ul className="space-y-2">
          {itemStats.map((s) => (
            <li key={s.id} className="grid grid-cols-[1fr_auto] items-center gap-3 text-sm">
              <div>
                <RichText text={s.prompt.length > 110 ? s.prompt.slice(0, 110) + "…" : s.prompt} />
                <div className="mt-1 h-2 rounded bg-slate-100">
                  <div className={`h-2 rounded ${s.pct < 40 ? "bg-red-500" : s.pct < 70 ? "bg-amber-500" : "bg-green-600"}`} style={{ width: `${s.pct}%` }} />
                </div>
              </div>
              <span className="w-24 text-right tabular-nums">{s.pct}% ({s.correct}/{s.total})</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="card">
      <div className="text-sm text-slate-500">{label}</div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  );
}
