// Сурагчийн нүүр: нээлттэй шалгалтууд, эхлүүлэх / үргэлжлүүлэх, дүн харах
import { Suspense } from "react";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { listTestsForStudent } from "@/lib/exam";
import { startTest } from "@/app/exam/actions";

export default function StudentPage({ searchParams }) {
  return (
    <Suspense fallback={<p className="text-slate-500">Ачаалж байна…</p>}>
      <StudentHome searchParams={searchParams} />
    </Suspense>
  );
}

const fmt = (iso) => new Date(iso).toLocaleString("mn-MN", { timeZone: "Asia/Ulaanbaatar", dateStyle: "medium", timeStyle: "short" });

async function StudentHome({ searchParams }) {
  const me = await requireRole(["student", "teacher", "admin"]);
  const { error } = await searchParams;
  const tests = await listTestsForStudent(me.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Сайн байна уу, {me.full_name || me.email}</h1>
        {me.class_name && <p className="text-slate-600">{me.class_name} анги</p>}
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      <h2 className="text-lg font-semibold">Миний шалгалтууд</h2>
      {tests.length === 0 && <p className="card text-slate-600">Одоогоор нээлттэй шалгалт алга.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {tests.map((t) => {
          const total = t.test_modules.reduce((s, m) => s + m.duration_sec, 0);
          return (
            <div key={t.id} className="card space-y-3">
              <div>
                <div className="text-xs font-semibold text-slate-500">{t.exam_type}</div>
                <h3 className="text-lg font-semibold">{t.title}</h3>
                <p className="text-sm text-slate-500">
                  {t.test_modules.map((m) => `${m.name} ${Math.round(m.duration_sec / 60)} мин`).join(" · ")}
                </p>
              </div>

              {!t.attempt && t.notYetOpen && <p className="text-sm">Эхлэх цаг: {fmt(t.opens_at)}</p>}
              {!t.attempt && t.closed && <p className="text-sm text-slate-500">Хаагдсан</p>}
              {!t.attempt && !t.notYetOpen && !t.closed && (
                <form action={startTest} className="space-y-2">
                  <input type="hidden" name="test_id" value={t.id} />
                  <p className="text-xs text-slate-500">
                    Нийт {Math.round(total / 60)} минут. Хэсэг бүр нээгдмэгц цаг явж эхэлнэ, зогсоохгүй.
                  </p>
                  <button className="btn">Эхлэх</button>
                </form>
              )}
              {t.attempt?.status === "in_progress" && <Link href={`/exam/${t.attempt.id}`} className="btn">Үргэлжлүүлэх</Link>}
              {t.attempt?.status === "submitted" && !t.results_released && (
                <p className="text-sm text-slate-600">Илгээсэн. Багш дүнг нийтлэхийг хүлээнэ үү.</p>
              )}
              {t.attempt?.status === "submitted" && t.results_released && (
                <div className="flex items-center gap-3">
                  <span className="text-sm">
                    {t.exam_type === "IELTS" && t.attempt.scaled_score !== null ? `Band ${t.attempt.scaled_score} · ` : ""}
                    {t.attempt.raw_score}/{t.attempt.max_score}
                  </span>
                  <Link href={`/student/results/${t.attempt.id}`} className="btn-ghost">Дүн, тайлбар</Link>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
