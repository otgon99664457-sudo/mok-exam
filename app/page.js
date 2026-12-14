// Нүүр хуудас: хэрэглэгчийг эрхээр нь өөрийн хэсэг рүү шилжүүлнэ.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentProfile, HOME_BY_ROLE } from "@/lib/auth";

export default function HomePage() {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <RedirectByRole />
    </Suspense>
  );
}

async function RedirectByRole() {
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  if (me.needsOnboarding) redirect("/onboarding");
  redirect(HOME_BY_ROLE[me.role]);
}
