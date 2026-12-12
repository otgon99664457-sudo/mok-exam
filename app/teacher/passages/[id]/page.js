// Эх бичвэр засах + түүнд холбогдсон асуултууд
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { signedUrl } from "@/lib/media";
import { QTYPE_LABEL } from "@/lib/constants";
import PassageForm from "@/components/teacher/PassageForm";
import StatusBadge from "@/components/StatusBadge";
import RichText from "@/components/RichText";
import { deletePassage } from "../actions";

// Next.js 16-д params нь Promise. Suspense доторх компонентод дамжуулж await хийнэ.
export default function EditPassagePage({ params }) {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <EditPassage params={params} />
    </Suspense>
  );
}

async function EditPassage({ params }) {
  await requireRole(["teacher", "admin"]);
  const { id } = await params;
  const supabase = await createClient();
  const { data: passage } = await supabase.from("passages").select("*").eq("id", id).single();
  if (!passage) notFound();

  const { data: questions = [] } = await supabase
    .from("questions").select("id, qtype, prompt, status, position")
    .eq("passage_id", id).order("position");

  const [imageUrl, audioUrl] = await Promise.all([signedUrl(passage.image_path), signedUrl(passage.audio_path)]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Эх бичвэр засах</h1>
        <div className="flex gap-2">
          <Link href={`/teacher/preview/passage/${id}`} className="btn-ghost">Сурагчийн харагдац</Link>
          <form action={deletePassage}>
            <input type="hidden" name="id" value={id} />
            <button className="btn-ghost text-red-700">Устгах</button>
          </form>
        </div>
      </div>

      <PassageForm passage={passage} imageUrl={imageUrl} audioUrl={audioUrl} />

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Холбогдсон асуултууд ({questions.length})</h2>
          <Link href={`/teacher/questions/new?passage=${id}`} className="btn">+ Асуулт нэмэх</Link>
        </div>
        <ol className="space-y-2">
          {questions.map((q, i) => (
            <li key={q.id} className="card flex items-start justify-between gap-3 py-3">
              <div className="text-sm">
                <span className="mr-2 font-semibold">{i + 1}.</span>
                <RichText text={q.prompt.slice(0, 160)} />
                <div className="mt-1 text-xs text-slate-500">{QTYPE_LABEL[q.qtype]}</div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={q.status} />
                <Link href={`/teacher/questions/${q.id}`} className="btn-ghost">Засах</Link>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
