// proxy.js — хуудас бүр нээгдэхээс ӨМНӨ сервер дээр ажиллана.
// (Next.js 16-д middleware.js-ийн шинэ нэр.)
//
// Хоёр ажил хийнэ:
//  1. Supabase-ийн нэвтрэлтийн токеныг шинэчилж cookie-д бичих.
//  2. Нэвтрээгүй хүнийг /login руу, эрхгүй хүнийг өөрийн хуудас руу явуулах.
//
// Анхаар: энэ бол эхний хамгаалалт. Хуудас бүр lib/auth.js-ийн
// requireRole()-оор ДАХИН шалгадаг. Хоёр давхар шалгах нь найдвартай.
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Аль замд ямар эрх хэрэгтэй вэ
const PROTECTED = [
  { prefix: "/onboarding", roles: ["student", "teacher", "admin"] },
  { prefix: "/student", roles: ["student", "teacher", "admin"] },
  { prefix: "/exam", roles: ["student", "teacher", "admin"] },
  { prefix: "/teacher", roles: ["teacher", "admin"] },
  { prefix: "/admin", roles: ["admin"] },
];

const HOME_BY_ROLE = { student: "/student", teacher: "/teacher", admin: "/admin" };

export async function proxy(request) {
  // Supabase-ийн орчны хувьсагч тохируулаагүй бол ойлгомжтой алдаа харуулна
  // (үгүй бол хөтөчид зөвхөн "Internal Server Error" гарна).
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    return new NextResponse(
      "<!doctype html><meta charset=utf-8><body style='font-family:sans-serif;padding:2rem'>" +
        "<h1>Сайтын тохиргоо дутуу байна</h1>" +
        "<p>NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY " +
        "орчны хувьсагчдыг Vercel → Settings → Environment Variables-д нэмээд дахин Deploy хийнэ үү.</p>",
      { status: 500, headers: { "content-type": "text/html; charset=utf-8" } }
    );
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          // Шинэчилсэн токеныг хүсэлт болон хариу хоёуланд нь бичнэ.
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
          // Нэвтрэлтийн cookie-тэй хариуг CDN кэшлэхгүй байх header-ууд
          Object.entries(headers || {}).forEach(([key, value]) =>
            response.headers.set(key, value)
          );
        },
      },
    }
  );

  // Токеныг шалгаж, шаардлагатай бол шинэчилнэ. Энэ мөрийг бүү устга.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  const path = request.nextUrl.pathname;
  const rule = PROTECTED.find((r) => path.startsWith(r.prefix));

  // Хамгаалалтгүй зам (нүүр, /login гэх мэт)
  if (!rule) {
    // Нэвтэрсэн хүн /login руу орвол нүүр хуудас руу шилжүүлнэ.
    if (userId && path === "/login") {
      return redirectTo(request, response, "/");
    }
    return response;
  }

  // Нэвтрээгүй бол /login
  if (!userId) {
    return redirectTo(request, response, "/login");
  }

  // Эрхийг profiles хүснэгтээс уншина.
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, profile_completed_at")
    .eq("id", userId)
    .single();

  if (!profile) return redirectTo(request, response, "/login");
  // Сурагч бүртгэлийн маягтаа бөглөөгүй бол өөр хуудас нээхгүй
  if (profile.role === "student" && !profile.profile_completed_at && !path.startsWith("/onboarding")) {
    return redirectTo(request, response, "/onboarding");
  }
  if (!rule.roles.includes(profile.role)) {
    return redirectTo(request, response, HOME_BY_ROLE[profile.role]);
  }
  return response;
}

// Шилжүүлэхдээ шинэчилсэн cookie-г алдахгүйн тулд хуулж өгнө.
function redirectTo(request, response, path) {
  const redirect = NextResponse.redirect(new URL(path, request.url));
  response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
  return redirect;
}

export const config = {
  // Зураг, CSS, JS зэрэг статик файлууд дээр ажиллуулахгүй.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
