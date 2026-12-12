// Шалгалтын дэлгэц (англиар). Эхний төлвийг серверээс ачаалаад
// ExamClient-д өгнө. Цааш бүх зүйл ExamClient дотор явагдана.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getAttemptState, ExamError } from "@/lib/exam";
import ExamClient from "@/components/exam/ExamClient";

export const metadata = { title: "Exam" };

export default function ExamPage({ params }) {
  return (
    <Suspense fallback={<p className="text-slate-500">Loading the test…</p>}>
      <Exam params={params} />
    </Suspense>
  );
}

async function Exam({ params }) {
  const me = await requireRole(["student", "teacher", "admin"]);
  const { attemptId } = await params;
  let state;
  try {
    state = await getAttemptState(attemptId, me.id);
  } catch (e) {
    if (e instanceof ExamError) redirect(`/student?error=${encodeURIComponent(e.message)}`);
    throw e;
  }
  return <ExamClient attemptId={attemptId} initialState={state} />;
}
