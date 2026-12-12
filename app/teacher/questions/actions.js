"use server";
// Асуулт хадгалах / устгах / төлөв солих
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SECTIONS, TFNG_OPTIONS, LETTERS, splitAnswers } from "@/lib/constants";

// Маягтын өгөгдлийг шалгаж, { question, key } эсвэл { error } буцаана.
function parseQuestion(formData) {
  const qtype = String(formData.get("qtype"));
  const examType = String(formData.get("exam_type"));
  const section = String(formData.get("section"));
  const options = formData.getAll("options").map((o) => String(o).trim()).filter(Boolean);

  if (!SECTIONS[examType]?.some((s) => s.key === section)) return { error: "Хэсэг буруу байна." };
  const prompt = String(formData.get("prompt") || "").trim();
  if (!prompt) return { error: "Асуултаа бичнэ үү." };

  let accepted = [];
  if (qtype === "mc") {
    if (options.length < 2) return { error: "Дор хаяж 2 сонголт оруулна уу." };
    const letter = String(formData.get("mc_answer") || "");
    if (!LETTERS.slice(0, options.length).includes(letter)) return { error: "Зөв хариултыг сонгоно уу." };
    accepted = [letter];
  } else if (qtype === "tfng") {
    const v = String(formData.get("tfng_answer") || "");
    if (!TFNG_OPTIONS.includes(v)) return { error: "Зөв хариултыг сонгоно уу." };
    accepted = [v];
  } else if (qtype === "numeric" || qtype === "fill") {
    accepted = splitAnswers(String(formData.get("text_answers") || "").replace(/\n/g, "|"));
    if (accepted.length === 0) return { error: "Дор хаяж нэг зөв хариулт бичнэ үү." };
  }

  const passageId = String(formData.get("passage_id") || "");
  return {
    question: {
      exam_type: examType,
      section,
      qtype,
      prompt,
      options: qtype === "mc" ? options : [],
      passage_id: passageId || null,
      image_path: String(formData.get("image_path") || "") || null,
      allow_shuffle: formData.get("allow_shuffle") === "on",
      difficulty: Number(formData.get("difficulty") || 2),
      variant_group: String(formData.get("variant_group") || "").trim() || null,
      position: Number(formData.get("position") || 0),
      status: String(formData.get("status") || "draft"),
    },
    key: {
      accepted,
      points: Number(formData.get("points") || 1),
      explanation: String(formData.get("explanation") || ""),
    },
  };
}

export async function saveQuestion(prevState, formData) {
  await requireRole(["teacher", "admin"]);
  const parsed = parseQuestion(formData);
  if (parsed.error) return { error: parsed.error };

  const supabase = await createClient();
  let id = String(formData.get("id") || "");

  if (id) {
    const { error } = await supabase.from("questions").update(parsed.question).eq("id", id);
    if (error) return { error: "Хадгалж чадсангүй: " + error.message };
  } else {
    const { data, error } = await supabase.from("questions").insert(parsed.question).select("id").single();
    if (error) return { error: "Хадгалж чадсангүй: " + error.message };
    id = data.id;
  }

  // Зөв хариулт: байвал шинэчилнэ, байхгүй бол үүсгэнэ (upsert)
  const { error: keyErr } = await supabase.from("answer_keys").upsert({ question_id: id, ...parsed.key });
  if (keyErr) return { error: "Зөв хариултыг хадгалж чадсангүй: " + keyErr.message };

  const next = String(formData.get("next") || "");
  if (next === "new") {
    // "Хадгалаад дараагийнх" — ижил эх бичвэрт дараагийн асуулт
    const passage = parsed.question.passage_id;
    redirect(`/teacher/questions/new${passage ? `?passage=${passage}` : ""}`);
  }
  if (!formData.get("id")) redirect(`/teacher/questions/${id}`);
  refresh();
  return { ok: "Хадгалагдлаа." };
}

export async function deleteQuestion(formData) {
  await requireRole(["teacher", "admin"]);
  const supabase = await createClient();
  await supabase.from("questions").delete().eq("id", String(formData.get("id")));
  redirect("/teacher/questions");
}

// Жагсаалтаас төлөвийг шууд солих
export async function setQuestionStatus(formData) {
  await requireRole(["teacher", "admin"]);
  const supabase = await createClient();
  await supabase.from("questions")
    .update({ status: String(formData.get("status")) })
    .eq("id", String(formData.get("id")));
  refresh();
}
