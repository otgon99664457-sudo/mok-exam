// Google-ээр нэвтэрсний дараа хэрэглэгч энд буцаж ирнэ.
// Хаягт ирсэн нэг удаагийн "code"-ыг Supabase-ийн нэвтрэлтийн cookie
// болгон солиод нүүр хуудас руу явуулна. Нүүр хуудас нь эрхээр нь
// (эсвэл бүртгэлийн маягт руу) шилжүүлнэ.
//
// Анхаар: энэ хаягийг Supabase → Authentication → URL Configuration →
// Redirect URLs жагсаалтад нэмсэн байх ёстой (README-г үз).
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/`);
  }
  // Хэрэглэгч цуцалсан эсвэл code хүчингүй
  return NextResponse.redirect(`${origin}/login?error=google`);
}
