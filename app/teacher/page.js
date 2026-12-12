// Багшийн нүүр хуудас. 2-р шатад асуулт оруулах, 4-р шатад дүн харах хэсэг нэмэгдэнэ.
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";

export default function TeacherPage() {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <TeacherHome />
    </Suspense>
  );
}

async function TeacherHome() {
  const me = await requireRole(["teacher", "admin"]);
  const soon = [
    ["Асуулт оруулах", "2-р шат"],
    ["Шалгалт бүрдүүлэх", "3-р шат"],
    ["Дүн ба дүгнэлт", "4-р шат"],
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Багшийн хэсэг</h1>
      <p className="text-slate-600">Тавтай морил, {me.full_name || me.email}.</p>
      <div className="grid gap-4 sm:grid-cols-3">
        {soon.map(([title, phase]) => (
          <div key={title} className="card">
            <h2 className="font-semibold">{title}</h2>
            <p className="text-sm text-slate-500">{phase}-д нэмэгдэнэ</p>
          </div>
        ))}
      </div>
    </div>
  );
}
