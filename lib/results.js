// Багшийн дүнгийн самбарт хэрэгтэй өгөгдлийг нэг дор бэлдэнэ.
// Хэрэглэгчийн client ашигладаг тул RLS (зөвхөн багш) хамгаална.
import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function loadTestResults(testId) {
  const supabase = await createClient();
  const { data: test } = await supabase.from("tests").select("*").eq("id", testId).single();
  if (!test) return null;

  const { data: attempts = [] } = await supabase.from("attempts")
    .select("id, status, started_at, submitted_at, raw_score, max_score, scaled_score, version, profiles(full_name, class_name, school)")
    .eq("test_id", testId);
  attempts.sort((a, b) => (a.profiles?.class_name || "").localeCompare(b.profiles?.class_name || "")
    || (a.profiles?.full_name || "").localeCompare(b.profiles?.full_name || ""));

  // Асуулт бүрийн зөв хариулсан хувь (зөвхөн илгээсэн оролдлогууд)
  const submittedIds = attempts.filter((a) => a.status === "submitted").map((a) => a.id);
  let items = [];
  if (submittedIds.length) {
    const { data } = await supabase.from("attempt_items")
      .select("question_id, is_correct, questions(prompt, qtype)").in("attempt_id", submittedIds);
    items = data || [];
  }
  const byQuestion = {};
  for (const it of items) {
    if (it.is_correct === null) continue;
    const q = (byQuestion[it.question_id] ||= { prompt: it.questions.prompt, total: 0, correct: 0 });
    q.total++;
    if (it.is_correct) q.correct++;
  }
  const itemStats = Object.entries(byQuestion)
    .map(([id, s]) => ({ id, ...s, pct: Math.round((s.correct / s.total) * 100) }))
    .sort((a, b) => a.pct - b.pct); // хамгийн хэцүү нь эхэнд

  const submitted = attempts.filter((a) => a.status === "submitted");
  const avg = (key) => {
    const vals = submitted.map((a) => a[key]).filter((v) => v !== null);
    return vals.length ? Math.round((vals.reduce((s, v) => s + Number(v), 0) / vals.length) * 10) / 10 : null;
  };

  return {
    test,
    attempts,
    itemStats,
    summary: {
      started: attempts.length,
      submitted: submitted.length,
      avgRaw: avg("raw_score"),
      avgScaled: avg("scaled_score"),
      maxScore: submitted[0]?.max_score ?? null,
    },
  };
}

// Хугацааг "34 мин" гэж харуулах
export function minutesBetween(a, b) {
  if (!a || !b) return null;
  return Math.round((new Date(b) - new Date(a)) / 60000);
}
