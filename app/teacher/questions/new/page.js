import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import QuestionForm from "@/components/teacher/QuestionForm";

export default function NewQuestionPage({ searchParams }) {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Шинэ асуулт</h1>
      <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
        <NewQuestion searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function NewQuestion({ searchParams }) {
  await requireRole(["teacher", "admin"]);
  const { passage } = await searchParams;
  const supabase = await createClient();
  const { data: passages = [] } = await supabase
    .from("passages").select("id, title, exam_type, section").order("updated_at", { ascending: false });
  return <QuestionForm passages={passages} defaultPassageId={passage || ""} />;
}
