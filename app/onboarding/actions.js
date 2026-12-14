"use server";
// Сурагчийн бүртгэлийн мэдээллийг хадгалах.
// RLS-ээр сурагч profiles-ийг шууд засах эрхгүй (өөртөө багш эрх өгөхөөс
// сэргийлж). Тиймээс энд эхлээд хэн болохыг шалгаад, admin client-ээр
// ЗӨВХӨН доорх талбаруудыг, ЗӨВХӨН өөрийнх нь мөрөнд хадгална.
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { getCurrentProfile, HOME_BY_ROLE } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { validateStudentInfo } from "@/lib/studentInfo";

export async function saveStudentInfo(prevState, formData) {
  const me = await getCurrentProfile();
  if (!me) redirect("/login");

  const { values, error } = validateStudentInfo(formData);
  if (error) return { error, values };

  const { error: dbError } = await createAdminClient()
    .from("profiles")
    .update({
      ...values,
      // Сайтын бусад хэсэг (дүн, CSV) full_name-ийг харуулдаг
      full_name: `${values.last_name} ${values.first_name}`,
      profile_completed_at: me.profile_completed_at || new Date().toISOString(),
    })
    .eq("id", me.id);
  if (dbError) return { error: "Хадгалж чадсангүй. Дахин оролдоно уу.", values };

  // Анх бөглөж байгаа бол хөтөч өөрийн нүүр хуудас руу БҮТЭН ачаалж
  // шилжинэ (OnboardingForm). Ингэвэл дээд цэс шинэ нэрийг харуулна.
  if (me.needsOnboarding) return { done: HOME_BY_ROLE[me.role], values };
  refresh();
  return { ok: "Хадгалагдлаа.", values };
}
