"use server";
// Шалгалт бүрдүүлэх үйлдлүүд (багш)
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const staff = () => requireRole(["teacher", "admin"]);

// Шинэ шалгалт. IELTS бол "Reading 60 мин" модультайгаар шууд үүсгэнэ.
export async function createTest(formData) {
  await staff();
  const supabase = await createClient();
  const examType = String(formData.get("exam_type"));
  const title = String(formData.get("title") || "").trim() || "Шинэ шалгалт";
  const { data: test, error } = await supabase.from("tests").insert({ title, exam_type: examType }).select("id").single();
  if (error) throw new Error(error.message);

  const preset = examType === "IELTS"
    ? [{ name: "Reading", section: "reading", duration_sec: 3600 }]
    : [
        { name: "Reading and Writing: Module 1", section: "rw", duration_sec: 32 * 60 },
        { name: "Reading and Writing: Module 2", section: "rw", duration_sec: 32 * 60 },
        { name: "Math: Module 1", section: "math", duration_sec: 35 * 60 },
        { name: "Math: Module 2", section: "math", duration_sec: 35 * 60 },
      ];
  await supabase.from("test_modules").insert(preset.map((m, i) => ({ ...m, test_id: test.id, position: i })));
  redirect(`/teacher/tests/${test.id}`);
}

// Ерөнхий тохиргоо
export async function updateTest(prevState, formData) {
  await staff();
  const supabase = await createClient();
  const toIso = (v) => (v ? new Date(String(v)).toISOString() : null); // ISO-г хөтөч дээр бэлдсэн
  const { error } = await supabase.from("tests").update({
    title: String(formData.get("title") || "").trim(),
    opens_at: toIso(formData.get("opens_at")),
    closes_at: toIso(formData.get("closes_at")),
    shuffle_enabled: formData.get("shuffle_enabled") === "on",
    is_active: formData.get("is_active") === "on",
    results_released: formData.get("results_released") === "on",
  }).eq("id", String(formData.get("id")));
  if (error) return { error: "Хадгалж чадсангүй: " + error.message };
  refresh();
  return { ok: "Хадгалагдлаа." };
}

export async function deleteTest(formData) {
  await staff();
  const supabase = await createClient();
  await supabase.from("tests").delete().eq("id", String(formData.get("id")));
  redirect("/teacher/tests");
}

export async function addModule(formData) {
  await staff();
  const supabase = await createClient();
  const testId = String(formData.get("test_id"));
  const { count } = await supabase.from("test_modules").select("*", { count: "exact", head: true }).eq("test_id", testId);
  await supabase.from("test_modules").insert({
    test_id: testId,
    position: count ?? 0,
    name: String(formData.get("name") || "").trim() || "Section",
    section: String(formData.get("section")),
    duration_sec: Math.max(1, Number(formData.get("minutes") || 30)) * 60,
  });
  refresh();
}

export async function updateModule(formData) {
  await staff();
  const supabase = await createClient();
  await supabase.from("test_modules").update({
    name: String(formData.get("name") || "").trim(),
    duration_sec: Math.max(1, Number(formData.get("minutes") || 1)) * 60,
  }).eq("id", String(formData.get("id")));
  refresh();
}

export async function deleteModule(formData) {
  await staff();
  const supabase = await createClient();
  await supabase.from("test_modules").delete().eq("id", String(formData.get("id")));
  refresh();
}

// Модульд асуулт нэмэх (слотын төгсгөлд)
async function appendSlots(supabase, moduleId, version, questionIds) {
  const { data: last } = await supabase.from("module_slots").select("position")
    .eq("module_id", moduleId).order("position", { ascending: false }).limit(1).maybeSingle();
  const start = (last?.position ?? -1) + 1;
  if (questionIds.length === 0) return;
  await supabase.from("module_slots").insert(questionIds.map((qid, i) => ({
    module_id: moduleId, version, question_id: qid, position: start + i,
  })));
}

// Эх бичвэрийн НИЙТЭЛСЭН бүх асуултыг нэг дор нэмнэ
export async function addPassageToModule(formData) {
  await staff();
  const supabase = await createClient();
  const { data: qs = [] } = await supabase.from("questions").select("id")
    .eq("passage_id", String(formData.get("passage_id"))).eq("status", "published").order("position");
  await appendSlots(supabase, String(formData.get("module_id")), String(formData.get("version") || "A"), qs.map((q) => q.id));
  refresh();
}

export async function addQuestionToModule(formData) {
  await staff();
  const supabase = await createClient();
  await appendSlots(supabase, String(formData.get("module_id")), String(formData.get("version") || "A"), [String(formData.get("question_id"))]);
  refresh();
}

// Хувилбарын бүлгээс (variant_group) санамсаргүй сонгох слот
export async function addVariantSlot(formData) {
  await staff();
  const supabase = await createClient();
  const moduleId = String(formData.get("module_id"));
  const group = String(formData.get("variant_group") || "").trim();
  if (!group) return;
  const { data: last } = await supabase.from("module_slots").select("position")
    .eq("module_id", moduleId).order("position", { ascending: false }).limit(1).maybeSingle();
  await supabase.from("module_slots").insert({
    module_id: moduleId, version: String(formData.get("version") || "A"),
    variant_group: group, position: (last?.position ?? -1) + 1,
  });
  refresh();
}

export async function removeSlot(formData) {
  await staff();
  const supabase = await createClient();
  await supabase.from("module_slots").delete().eq("id", String(formData.get("id")));
  refresh();
}

// Эх бичвэрийн бүх слотыг нэг дор хасах
export async function removePassageSlots(formData) {
  await staff();
  const supabase = await createClient();
  const ids = String(formData.get("ids") || "").split(",").filter(Boolean);
  if (ids.length) await supabase.from("module_slots").delete().in("id", ids);
  refresh();
}
