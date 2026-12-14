// Нэвтрэлт, эрх шалгах нэг төв газар ("Data Access Layer").
// Хуудас бүр энд байгаа функцийг дуудаж хэрэглэгчээ авна. Ингэснээр
// шалгалтын логик олон газар тархахгүй.
import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Эрх бүрийн нүүр хуудас
export const HOME_BY_ROLE = {
  student: "/student",
  teacher: "/teacher",
  admin: "/admin",
};

// Нэвтэрсэн хэрэглэгчийн профайлыг буцаана. Нэвтрээгүй бол null.
export async function getCurrentProfile() {
  const supabase = await createClient();

  // getClaims() нь нэвтрэлтийн токены гарын үсгийг шалгадаг тул найдвартай.
  // (getSession() нь cookie-г шалгалгүй уншдаг тул сервер дээр бүү ашигла.)
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, class_name, role, last_name, first_name, school, phone, parent_phone, profile_completed_at")
    .eq("id", userId)
    .single();

  if (!profile) return null;
  return { ...profile, email: data.claims.email, needsOnboarding: needsOnboarding(profile) };
}

// Сурагч бүртгэлийн маягтаа (овог, нэр, утас…) бөглөөгүй бол true.
// Багш, админ бөглөх шаардлагагүй.
export function needsOnboarding(profile) {
  return profile.role === "student" && !profile.profile_completed_at;
}

// Хуудсыг тодорхой эрхтэй хүмүүст л нээх.
// Жишээ: const me = await requireRole(["teacher", "admin"]);
export async function requireRole(allowedRoles) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  // Маягтаа бөглөөгүй сурагч эхлээд /onboarding-д бөглөнө
  if (profile.needsOnboarding) redirect("/onboarding");
  if (!allowedRoles.includes(profile.role)) {
    // Эрхгүй хуудсанд орвол өөрийн нүүр хуудас руу буцаана.
    redirect(HOME_BY_ROLE[profile.role]);
  }
  return profile;
}
