// Storage-ийн private файлд түр хугацааны (signed) холбоос үүсгэнэ.
// Холбоос нь 1 цагийн дараа хүчингүй болдог тул тараагдах аюул бага.
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export async function signedUrl(path, seconds = 3600) {
  if (!path) return null;
  const { data } = await createAdminClient().storage.from("media").createSignedUrl(path, seconds);
  return data?.signedUrl ?? null;
}
