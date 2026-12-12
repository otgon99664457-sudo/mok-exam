// Сурагчийн нүүр хуудас. 3-р шатад энд нээлттэй шалгалтуудын жагсаалт гарна.
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";

export default function StudentPage() {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <StudentHome />
    </Suspense>
  );
}

async function StudentHome() {
  // Багш, админ ч сурагчийн харагдацыг шалгаж үзэх боломжтой.
  const me = await requireRole(["student", "teacher", "admin"]);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Сайн байна уу, {me.full_name || me.email}</h1>
      <p className="text-slate-600">{me.class_name && `${me.class_name} анги · `}Сурагчийн хэсэг</p>
      <div className="card text-slate-600">
        Одоогоор нээлттэй шалгалт алга. (Шалгалт өгөх хэсэг 3-р шатад нэмэгдэнэ.)
      </div>
    </div>
  );
}
