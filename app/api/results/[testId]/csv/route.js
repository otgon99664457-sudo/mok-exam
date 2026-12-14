// Дүнг CSV файлаар татах (Excel-ээр нээгдэнэ)
import { getCurrentProfile } from "@/lib/auth";
import { loadTestResults, minutesBetween } from "@/lib/results";

export async function GET(request, { params }) {
  const me = await getCurrentProfile();
  if (!me || !["teacher", "admin"].includes(me.role)) {
    return new Response("Forbidden", { status: 403 });
  }
  const { testId } = await params;
  const data = await loadTestResults(testId);
  if (!data) return new Response("Not found", { status: 404 });

  // Таслал, хашилт агуулсан утгыг зөв хашина
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const header = ["Нэр", "Сургууль", "Анги", "Төлөв", "Оноо", "Дээд оноо", "Band/Scaled", "Хугацаа (мин)", "Хувилбар"];
  const rows = data.attempts.map((a) => [
    a.profiles?.full_name, a.profiles?.school, a.profiles?.class_name, a.status === "submitted" ? "Илгээсэн" : "Өгч байна",
    a.raw_score, a.max_score, a.scaled_score, minutesBetween(a.started_at, a.submitted_at), a.version,
  ]);
  // ﻿ (BOM): Excel кирилл үсгийг зөв уншина
  const csv = "﻿" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="results-${testId.slice(0, 8)}.csv"`,
    },
  });
}
