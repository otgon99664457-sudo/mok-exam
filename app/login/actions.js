"use server";
// Server Action-ууд: хөтөч дээр биш, сервер дээр ажилладаг функцууд.
// Нууц үг сервер рүү шууд очих бөгөөд хөтөч дээр хадгалагдахгүй.
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Нэвтрэх. useActionState-ээс дуудагддаг тул эхний аргумент нь өмнөх төлөв.
export async function signIn(prevState, formData) {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");

  if (!email || !password) {
    return { error: "Имэйл болон нууц үгээ оруулна уу.", email };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // Аль нь буруу болохыг (имэйл эсвэл нууц үг) санаатайгаар хэлэхгүй:
    // ингэвэл хэн бүртгэлтэй болохыг таахад хэцүү болно.
    return { error: "Имэйл эсвэл нууц үг буруу байна.", email };
  }

  // Нүүр хуудас эрхээр нь зөв газар руу шилжүүлнэ.
  redirect("/");
}

// Гарах
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
