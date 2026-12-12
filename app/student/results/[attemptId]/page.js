// Сурагчийн өөрийн дүн (зөвхөн багш нийтэлсний дараа)
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getAttemptResult } from "@/lib/exam";
import ResultView from "@/components/ResultView";

export default function StudentResultPage({ params }) {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <Result params={params} />
    </Suspense>
  );
}

async function Result({ params }) {
  const me = await requireRole(["student", "teacher", "admin"]);
  const { attemptId } = await params;
  // studentId-г шалгадаг тул өөр сурагчийн дүнг харах боломжгүй
  const result = await getAttemptResult(attemptId, { studentId: me.id });
  if (!result) notFound();

  return (
    <div className="space-y-4">
      <Link href="/student" className="text-sm underline">← Миний шалгалтууд</Link>
      <h1 className="text-2xl font-bold">{result.attempt.tests.title}</h1>
      {result.hidden ? <p className="card">Дүн хараахан нийтлэгдээгүй байна.</p> : <ResultView result={result} />}
    </div>
  );
}
