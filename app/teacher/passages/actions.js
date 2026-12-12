"use server";
// Эх бичвэр хадгалах, устгах. Хэрэглэгчийн client-ээр бичдэг тул RLS
// давхар хамгаална (зөвхөн багш, админ).
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SECTIONS } from "@/lib/constants";

export async function savePassage(prevState, formData) {
  await requireRole(["teacher", "admin"]);
  const id = String(formData.get("id") || "");
  const row = {
    exam_type: String(formData.get("exam_type")),
    section: String(formData.get("section")),
    title: String(formData.get("title") || "").trim(),
    body: String(formData.get("body") || ""),
    image_path: String(formData.get("image_path") || "") || null,
    audio_path: String(formData.get("audio_path") || "") || null,
    status: String(formData.get("status") || "draft"),
  };

  const sections = SECTIONS[row.exam_type]?.map((s) => s.key) || [];
  if (!sections.includes(row.section)) return { error: "Хэсэг буруу байна." };
  if (!row.body.trim() && !row.audio_path) return { error: "Эх бичвэр эсвэл аудио оруулна уу." };

  const supabase = await createClient();
  const query = id
    ? supabase.from("passages").update(row).eq("id", id).select("id").single()
    : supabase.from("passages").insert(row).select("id").single();
  const { data, error } = await query;
  if (error) return { error: "Хадгалж чадсангүй: " + error.message };

  if (!id) redirect(`/teacher/passages/${data.id}`); // Шинэ бол засах хуудас руу
  refresh();
  return { ok: "Хадгалагдлаа." };
}

export async function deletePassage(formData) {
  await requireRole(["teacher", "admin"]);
  const supabase = await createClient();
  // Холбоотой асуултууд устахгүй, зөвхөн эх бичвэргүй болно (on delete set null)
  await supabase.from("passages").delete().eq("id", String(formData.get("id")));
  redirect("/teacher/passages");
}
