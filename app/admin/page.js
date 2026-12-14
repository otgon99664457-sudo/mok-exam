// Админы хэсэг: хэрэглэгч үүсгэх, эрх солих.
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { setRole } from "./actions";
import CreateUserForm from "./CreateUserForm";

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <AdminContent />
    </Suspense>
  );
}

const ROLE_LABEL = { student: "Сурагч", teacher: "Багш", admin: "Админ" };

async function AdminContent() {
  const me = await requireRole(["admin"]);

  // Профайлуудыг энгийн client-ээр уншина (RLS: админ бүгдийг харна).
  const supabase = await createClient();
  const { data: profiles = [] } = await supabase
    .from("profiles")
    .select("id, full_name, class_name, school, phone, parent_phone, role, created_at")
    .order("created_at", { ascending: false });

  // Имэйл нь auth.users-д байдаг тул admin client-ээр авна.
  const { data: authData } = await createAdminClient().auth.admin.listUsers({ perPage: 1000 });
  const emailById = Object.fromEntries((authData?.users || []).map((u) => [u.id, u.email]));

  const counts = { student: 0, teacher: 0, admin: 0 };
  profiles.forEach((p) => counts[p.role]++);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Хэрэглэгч ба эрх</h1>
        <p className="text-slate-600">
          Сурагч {counts.student} · Багш {counts.teacher} · Админ {counts.admin}
        </p>
      </div>

      <CreateUserForm />

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-slate-500">
            <tr>
              <th className="py-2 pr-4">Нэр</th>
              <th className="py-2 pr-4">Сургууль, анги</th>
              <th className="py-2 pr-4">Утас / Эцэг эх</th>
              <th className="py-2 pr-4">Имэйл</th>
              <th className="py-2 pr-4">Эрх</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((p) => (
              <tr key={p.id} className="border-b border-slate-100">
                <td className="py-2 pr-4 font-medium">{p.full_name || "—"}</td>
                <td className="py-2 pr-4">{[p.school, p.class_name].filter(Boolean).join(", ") || "—"}</td>
                <td className="whitespace-nowrap py-2 pr-4">{p.phone || "—"} / {p.parent_phone || "—"}</td>
                <td className="py-2 pr-4">{emailById[p.id] || "—"}</td>
                <td className="py-2 pr-4">
                  {p.id === me.id ? (
                    // Өөрийн эрхийг солих боломжгүй (админгүй болохоос сэргийлнэ)
                    <span>{ROLE_LABEL[p.role]} (та)</span>
                  ) : (
                    <form action={setRole} className="flex gap-2">
                      <input type="hidden" name="user_id" value={p.id} />
                      <select name="role" defaultValue={p.role} className="input py-1" aria-label={`${p.full_name}-ийн эрх`}>
                        <option value="student">Сурагч</option>
                        <option value="teacher">Багш</option>
                        <option value="admin">Админ</option>
                      </select>
                      <button className="btn-ghost">Хадгалах</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
