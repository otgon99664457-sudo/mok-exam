import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { loadPassageWithQuestions } from "@/lib/preview";
import PreviewClient from "@/components/exam/PreviewClient";

export default function PassagePreviewPage({ params }) {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <Preview params={params} />
    </Suspense>
  );
}

async function Preview({ params }) {
  await requireRole(["teacher", "admin"]);
  const { id } = await params;
  const data = await loadPassageWithQuestions(id);
  if (!data) notFound();
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-lg bg-amber-50 px-4 py-2 text-sm">
        <span>Сурагчийн харагдац (урьдчилсан). Хариулт хадгалагдахгүй.</span>
        <Link href={`/teacher/passages/${id}`} className="underline">Засах руу буцах</Link>
      </div>
      <PreviewClient passage={data.passage} questions={data.questions} />
    </div>
  );
}
