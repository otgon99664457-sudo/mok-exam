import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getAttemptResult } from "@/lib/exam";
import ResultView from "@/components/ResultView";

export default function AttemptDetailPage({ params }) {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }) {
  await requireRole(["teacher", "admin"]);
  const { testId, attemptId } = await params;
  const result = await getAttemptResult(attemptId, { asStaff: true });
  if (!result) notFound();
  const p = result.attempt.profiles;
  return (
    <div className="space-y-4">
      <Link href={`/teacher/results/${testId}`} className="text-sm underline">← Дүнгийн самбар</Link>
      <h1 className="text-2xl font-bold">{p?.full_name} <span className="text-base font-normal text-slate-500">{p?.class_name}</span></h1>
      <ResultView result={result} answerLabel="Сурагчийн хариулт" />
    </div>
  );
}
