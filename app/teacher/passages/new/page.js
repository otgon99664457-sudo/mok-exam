import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import PassageForm from "@/components/teacher/PassageForm";

export default function NewPassagePage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Шинэ эх бичвэр</h1>
      <Suspense fallback={null}>
        <Guard />
      </Suspense>
    </div>
  );
}

async function Guard() {
  await requireRole(["teacher", "admin"]);
  return <PassageForm />;
}
