"use server";
import { refresh } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Дүнг сурагчдад нийтлэх / нуух
export async function setReleased(formData) {
  await requireRole(["teacher", "admin"]);
  const supabase = await createClient();
  await supabase.from("tests")
    .update({ results_released: formData.get("released") === "true" })
    .eq("id", String(formData.get("test_id")));
  refresh();
}

// Сурагчийн оролдлогыг устгаж, дахин өгөх боломж олгох (туршилтад хэрэгтэй)
export async function resetAttempt(formData) {
  await requireRole(["teacher", "admin"]);
  // attempts хүснэгтэд багш зөвхөн унших эрхтэй тул admin client
  await createAdminClient().from("attempts").delete().eq("id", String(formData.get("attempt_id")));
  refresh();
}
