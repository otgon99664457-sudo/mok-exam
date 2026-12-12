// Шалгалт бүрдүүлэх: тохиргоо, модулиуд, модуль бүрийн асуултууд
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SECTIONS, SECTION_LABEL, QTYPE_LABEL } from "@/lib/constants";
import RichText from "@/components/RichText";
import TestSettingsForm from "@/components/teacher/TestSettingsForm";
import * as a from "../actions";

export default function TestDetailPage({ params }) {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <TestDetail params={params} />
    </Suspense>
  );
}

async function TestDetail({ params }) {
  await requireRole(["teacher", "admin"]);
  const { id } = await params;
  const supabase = await createClient();

  const { data: test } = await supabase.from("tests").select("*, attempts(count)").eq("id", id).single();
  if (!test) notFound();

  const { data: modules = [] } = await supabase.from("test_modules")
    .select("*, module_slots(id, position, version, variant_group, question_id, questions(id, qtype, prompt, status, passage_id, passages(id, title)))")
    .eq("test_id", id).order("position");

  // Нэмэх боломжтой НИЙТЭЛСЭН материал
  const [{ data: passages = [] }, { data: standalone = [] }] = await Promise.all([
    supabase.from("passages").select("id, title, section, questions(count)").eq("exam_type", test.exam_type).eq("status", "published"),
    supabase.from("questions").select("id, prompt, section, qtype").eq("exam_type", test.exam_type)
      .eq("status", "published").is("passage_id", null).order("updated_at", { ascending: false }).limit(300),
  ]);

  const attemptCount = test.attempts?.[0]?.count ?? 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">{test.title} <span className="text-base font-normal text-slate-500">· {test.exam_type}</span></h1>
        <div className="flex gap-2">
          <Link href={`/teacher/results/${id}`} className="btn-ghost">Дүн</Link>
          <form action={a.deleteTest}>
            <input type="hidden" name="id" value={id} />
            <button className="btn-ghost text-red-700">Устгах</button>
          </form>
        </div>
      </div>

      <TestSettingsForm test={test} attemptCount={attemptCount} />

      {modules.map((m) => {
        const slots = [...m.module_slots].sort((x, y) => x.position - y.position);
        // Дараалсан ижил эх бичвэрийн асуултуудыг бүлэглэж харуулна
        const groups = [];
        for (const s of slots) {
          const pid = s.questions?.passage_id;
          const last = groups[groups.length - 1];
          if (pid && last?.pid === pid && last.version === s.version) last.slots.push(s);
          else groups.push({ pid, title: s.questions?.passages?.title, version: s.version, slots: [s] });
        }
        const total = slots.length;

        return (
          <section key={m.id} className="card space-y-4">
            <div className="flex flex-wrap items-end gap-2">
              <form action={a.updateModule} className="flex flex-1 flex-wrap items-end gap-2">
                <input type="hidden" name="id" value={m.id} />
                <div className="flex-1">
                  <label className="label" htmlFor={`name-${m.id}`}>Модуль · {SECTION_LABEL[m.section]}</label>
                  <input id={`name-${m.id}`} name="name" defaultValue={m.name} className="input" />
                </div>
                <div className="w-28">
                  <label className="label" htmlFor={`min-${m.id}`}>Минут</label>
                  <input id={`min-${m.id}`} name="minutes" type="number" min="1" defaultValue={Math.round(m.duration_sec / 60)} className="input" />
                </div>
                <button className="btn-ghost">Хадгалах</button>
              </form>
              <form action={a.deleteModule}>
                <input type="hidden" name="id" value={m.id} />
                <button className="btn-ghost text-red-700">Модуль устгах</button>
              </form>
            </div>

            <p className="text-sm text-slate-500">{total} асуулт</p>
            <ol className="space-y-2">
              {groups.map((g, gi) => (
                <li key={gi} className="rounded-lg border border-slate-200 p-3 text-sm">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="font-medium">
                      {g.pid ? `Эх бичвэр: ${g.title || "(гарчиггүй)"}` : g.slots[0].variant_group ? "Хувилбарын бүлэг" : "Дан асуулт"}
                      <span className="ml-2 rounded bg-slate-100 px-1.5 text-xs">Хувилбар {g.version}</span>
                    </span>
                    <form action={a.removePassageSlots}>
                      <input type="hidden" name="ids" value={g.slots.map((s) => s.id).join(",")} />
                      <button className="text-xs text-red-700 hover:underline">Хасах</button>
                    </form>
                  </div>
                  <ul className="space-y-0.5 text-slate-600">
                    {g.slots.map((s) => (
                      <li key={s.id}>
                        {s.variant_group ? (
                          <>«{s.variant_group}» бүлгээс санамсаргүй 1 асуулт</>
                        ) : (
                          <>
                            <RichText text={(s.questions?.prompt || "").slice(0, 90)} />{" "}
                            <span className="text-xs text-slate-400">({QTYPE_LABEL[s.questions?.qtype]})</span>
                            {s.questions?.status !== "published" && <span className="ml-1 text-xs text-red-600">нийтлээгүй — шалгалтад орохгүй</span>}
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>

            {/* Нэмэх маягтууд */}
            <div className="grid gap-3 border-t border-slate-100 pt-4 lg:grid-cols-3">
              <form action={a.addPassageToModule} className="space-y-2">
                <input type="hidden" name="module_id" value={m.id} />
                <label className="label" htmlFor={`p-${m.id}`}>Эх бичвэр нэмэх (бүх асуулттай нь)</label>
                <select id={`p-${m.id}`} name="passage_id" required className="input">
                  {passages.filter((p) => p.section === m.section).map((p) => (
                    <option key={p.id} value={p.id}>{p.title || "(гарчиггүй)"} — {p.questions?.[0]?.count ?? 0} асуулт</option>
                  ))}
                </select>
                <VersionAndSubmit />
              </form>
              <form action={a.addQuestionToModule} className="space-y-2">
                <input type="hidden" name="module_id" value={m.id} />
                <label className="label" htmlFor={`q-${m.id}`}>Дан асуулт нэмэх</label>
                <select id={`q-${m.id}`} name="question_id" required className="input">
                  {standalone.filter((q) => q.section === m.section).map((q) => (
                    <option key={q.id} value={q.id}>{q.prompt.slice(0, 70)}</option>
                  ))}
                </select>
                <VersionAndSubmit />
              </form>
              <form action={a.addVariantSlot} className="space-y-2">
                <input type="hidden" name="module_id" value={m.id} />
                <label className="label" htmlFor={`v-${m.id}`}>Хувилбарын бүлгээс санамсаргүй</label>
                <input id={`v-${m.id}`} name="variant_group" required placeholder="ж: alg-1" className="input" />
                <VersionAndSubmit />
              </form>
            </div>
            <p className="text-xs text-slate-500">Зөвхөн &quot;Нийтэлсэн&quot; төлөвтэй эх бичвэр, асуулт жагсаалтад гарна.</p>
          </section>
        );
      })}

      <form action={a.addModule} className="card flex flex-wrap items-end gap-3">
        <input type="hidden" name="test_id" value={id} />
        <div className="flex-1">
          <label htmlFor="new-name" className="label">Шинэ модуль</label>
          <input id="new-name" name="name" placeholder="ж: Reading" className="input" />
        </div>
        <div>
          <label htmlFor="new-section" className="label">Хэсэг</label>
          <select id="new-section" name="section" className="input">
            {SECTIONS[test.exam_type].map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </div>
        <div className="w-28">
          <label htmlFor="new-min" className="label">Минут</label>
          <input id="new-min" name="minutes" type="number" min="1" defaultValue={60} className="input" />
        </div>
        <button className="btn">Нэмэх</button>
      </form>
    </div>
  );
}

// Тест A/B/C хувилбар сонгох + "Нэмэх" товч
function VersionAndSubmit() {
  return (
    <div className="flex gap-2">
      <select name="version" defaultValue="A" className="input w-24" aria-label="Хувилбар">
        <option value="A">A</option><option value="B">B</option><option value="C">C</option>
      </select>
      <button className="btn-ghost flex-1">Нэмэх</button>
    </div>
  );
}
