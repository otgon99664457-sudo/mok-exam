import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { signedUrl } from "@/lib/media";
import { loadPassageWithQuestions } from "@/lib/preview";
import PreviewClient from "@/components/exam/PreviewClient";

export default function QuestionPreviewPage({ params }) {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <Preview params={params} />
    </Suspense>
  );
}

async function Preview({ params }) {
  await requireRole(["teacher", "admin"]);
  const { id } = await params;
  const supabase = await createClient();
  const { data: q } = await supabase
    .from("questions").select("id, qtype, prompt, options, image_path, passage_id").eq("id", id).single();
  if (!q) notFound();

  // Эх бичвэртэй бол эх бичвэрийг нь хамт, зөвхөн энэ асуултыг харуулна
  const withPassage = q.passage_id ? await loadPassageWithQuestions(q.passage_id) : null;
  const question = { ...q, image_url: await signedUrl(q.image_path) };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-lg bg-amber-50 px-4 py-2 text-sm">
        <span>Сурагчийн харагдац (урьдчилсан). Хариулт хадгалагдахгүй.</span>
        <Link href={`/teacher/questions/${id}`} className="underline">Засах руу буцах</Link>
      </div>
      <PreviewClient passage={withPassage?.passage || null} questions={[question]} />
    </div>
  );
}
