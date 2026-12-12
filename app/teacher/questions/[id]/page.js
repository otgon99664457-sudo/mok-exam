import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { signedUrl } from "@/lib/media";
import QuestionForm from "@/components/teacher/QuestionForm";
import { deleteQuestion } from "../actions";

export default function EditQuestionPage({ params }) {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <EditQuestion params={params} />
    </Suspense>
  );
}

async function EditQuestion({ params }) {
  await requireRole(["teacher", "admin"]);
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: question }, { data: answerKey }, { data: passages = [] }] = await Promise.all([
    supabase.from("questions").select("*").eq("id", id).single(),
    supabase.from("answer_keys").select("*").eq("question_id", id).maybeSingle(),
    supabase.from("passages").select("id, title, exam_type, section").order("updated_at", { ascending: false }),
  ]);
  if (!question) notFound();
  const imageUrl = await signedUrl(question.image_path);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Асуулт засах</h1>
        <div className="flex gap-2">
          <Link href={`/teacher/preview/question/${id}`} className="btn-ghost">Сурагчийн харагдац</Link>
          <form action={deleteQuestion}>
            <input type="hidden" name="id" value={id} />
            <button className="btn-ghost text-red-700">Устгах</button>
          </form>
        </div>
      </div>
      <QuestionForm question={question} answerKey={answerKey} passages={passages} imageUrl={imageUrl} />
    </div>
  );
}
