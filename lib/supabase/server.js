// Сервер талд (Server Component, Server Action, Route Handler) ашиглах
// Supabase client. Хэрэглэгчийн нэвтрэлтийн cookie-г уншдаг тул тухайн
// хэрэглэгчийн нэрээр, RLS дүрмийн дагуу ажиллана.
import "server-only";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { createServerClient } from "@supabase/ssr";

export async function createClient() {
  const cookieStore = await cookies();
  // Cache Components: энэ хүсэлт бүрт шинээр ажиллах IO гэдгийг Next.js-д
  // мэдэгдэнэ. Үгүй бол Supabase доторх Date.now() prerender алдаа өгнө.
  await io();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Component дотроос cookie бичих боломжгүй. Энэ нь
            // асуудалгүй: proxy.js нэвтрэлтийг хүсэлт бүрт шинэчилдэг.
          }
        },
      },
    }
  );
}
