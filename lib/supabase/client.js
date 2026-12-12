// Хөтөч дээр (Client Component) ашиглах Supabase client.
// Одоогоор зөвхөн багш файл (зураг, аудио) шууд Storage руу оруулахад
// хэрэглэнэ. Том файлыг манай сервероор дамжуулахгүй тул хурдан.
// Storage-ийн RLS дүрэм зөвхөн багшид оруулахыг зөвшөөрнө.
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
}
