"use server";
// Админы Server Action-ууд. Server Action бол нээлттэй сервер endpoint
// тул ҮРГЭЛЖ эхэнд нь эрхийг шалгана: хуудсыг нуух нь хангалтгүй.
import { refresh } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const ROLES = ["student", "teacher", "admin"];

// Шинэ хэрэглэгч үүсгэх
export async function createUser(prevState, formData) {
  await requireRole(["admin"]);

  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const fullName = String(formData.get("full_name") || "").trim();
  const className = String(formData.get("class_name") || "").trim();
  const role = String(formData.get("role") || "student");

  // Сервер дээрх шалгалт (хөтөч дээрх "required" шалгалтыг тойрч болдог)
  if (!email || !fullName) return { error: "Нэр, имэйлээ бөглөнө үү." };
  if (password.length < 8) return { error: "Нууц үг дор хаяж 8 тэмдэгт байна." };
  if (!ROLES.includes(role)) return { error: "Эрх буруу байна." };

  // Хэрэглэгч үүсгэх нь зөвхөн secret key-ээр боломжтой.
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true, // Имэйл баталгаажуулах шаардлагагүй
    user_metadata: { full_name: fullName, class_name: className },
  });
  if (error) {
    const taken = /already|registered|exists/i.test(error.message);
    return { error: taken ? "Энэ имэйл бүртгэлтэй байна." : `Алдаа: ${error.message}` };
  }

  // Trigger профайлыг 'student' эрхтэй үүсгэсэн. Өөр эрх сонгосон бол солино.
  if (role !== "student") {
    await admin.from("profiles").update({ role }).eq("id", data.user.id);
  }

  refresh(); // Хуудсыг шинэ жагсаалттай дахин зурна
  return { ok: `${fullName} (${email}) үүсгэгдлээ.` };
}

// Хэрэглэгчийн эрх солих
export async function setRole(formData) {
  const me = await requireRole(["admin"]);
  const userId = String(formData.get("user_id") || "");
  const role = String(formData.get("role") || "");
  if (!ROLES.includes(role)) return;

  // Админ өөрийгөө санамсаргүй бууруулж, хэн ч админгүй болохоос сэргийлнэ.
  if (userId === me.id && role !== "admin") return;

  // Энд admin client биш, ЭНГИЙН client ашиглав: RLS-ийн "Админ засах"
  // дүрэм зөвхөн админд зөвшөөрдгийг өгөгдлийн сан өөрөө давхар шалгана.
  const supabase = await createClient();
  await supabase.from("profiles").update({ role }).eq("id", userId);
  refresh();
}
