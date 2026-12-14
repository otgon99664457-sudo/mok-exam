// Сурагч анх Google-ээр нэвтрэхэд бөглөх бүртгэлийн маягт.
// Бөглөсний дараа ч энд орж мэдээллээ засаж болно ("Миний мэдээлэл").
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import OnboardingForm from "./OnboardingForm";

export const metadata = { title: "Бүртгэл — Мок шалгалт" };

export default function OnboardingPage() {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <Onboarding />
    </Suspense>
  );
}

async function Onboarding() {
  // requireRole()-г энд ашиглахгүй: тэр нь бөглөөгүй хүнийг энэ хуудас руу
  // буцааж явуулдаг тул төгсгөлгүй давталт болно.
  const me = await getCurrentProfile();
  if (!me) redirect("/login");

  const first = me.needsOnboarding;
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <div>
        <h1 className="text-2xl font-bold">{first ? "Бүртгэлээ гүйцээх" : "Миний мэдээлэл"}</h1>
        <p className="text-sm text-slate-600">
          {first && "Шалгалт өгөхийн өмнө доорх мэдээллийг нэг удаа бөглөнө. "}
          Утасны дугаарыг зөвхөн багш, админ харна.
        </p>
      </div>
      <OnboardingForm
        email={me.email}
        first={first}
        initial={{
          last_name: me.last_name,
          first_name: me.first_name,
          school: me.school,
          class_name: me.class_name,
          phone: me.phone,
          parent_phone: me.parent_phone,
        }}
      />
    </div>
  );
}
