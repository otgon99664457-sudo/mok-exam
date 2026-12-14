// Дээд цэсний баруун талд: нэвтэрсэн хүний нэр, эрх, "Гарах" товч.
import Link from "next/link";
import { getCurrentProfile } from "@/lib/auth";
import { signOut } from "@/app/login/actions";

const ROLE_LABEL = { student: "Сурагч", teacher: "Багш", admin: "Админ" };

export default async function UserMenu() {
  const me = await getCurrentProfile();
  if (!me) return null; // Нэвтрээгүй бол юу ч харуулахгүй

  return (
    <div className="flex items-center gap-3 text-sm">
      <span>
        {me.full_name || me.email}{" "}
        <span className="rounded bg-slate-100 px-2 py-0.5">{ROLE_LABEL[me.role]}</span>
      </span>
      {me.role === "student" && !me.needsOnboarding && (
        <Link href="/onboarding" className="text-slate-600 hover:underline">Миний мэдээлэл</Link>
      )}
      {/* Server Action-ийг form-оор дуудна: JavaScript ачаалаагүй ч ажиллана */}
      <form action={signOut}>
        <button className="btn-ghost">Гарах</button>
      </form>
    </div>
  );
}
