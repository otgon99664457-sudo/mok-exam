// АДМИН client: secret key ашигладаг тул RLS-ийг ТОЙРЧ бүх хүснэгтэд
// хандана. Зөвхөн сервер дээр, эрхийг нь шалгасны ДАРАА ашиглана.
// "server-only" нь энэ файлыг санамсаргүй хөтөч рүү оруулбал build-ийг
// алдаатай зогсооно.
import "server-only";
import { createClient } from "@supabase/supabase-js";

export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
