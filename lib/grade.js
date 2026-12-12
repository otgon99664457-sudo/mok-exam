// Оролдлогыг СЕРВЕР дээр дүгнэх. Зөв хариулт хөтөч рүү хэзээ ч очдоггүй.
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { isCorrect, toScaled } from "@/lib/grading";

export async function gradeAttempt(attemptId) {
  const db = createAdminClient();

  const { data: attempt } = await db.from("attempts").select("id, test_id, tests(exam_type)").eq("id", attemptId).single();
  const { data: items = [] } = await db
    .from("attempt_items")
    .select("*, questions(qtype, section)")
    .eq("attempt_id", attemptId);

  const qIds = items.map((i) => i.question_id);
  const { data: keys = [] } = await db.from("answer_keys").select("*").in("question_id", qIds);
  const keyById = Object.fromEntries(keys.map((k) => [k.question_id, k]));

  let raw = 0;
  let max = 0;
  const sections = new Set();

  for (const item of items) {
    const key = keyById[item.question_id];
    const qtype = item.questions.qtype;
    const correct = isCorrect(qtype, key?.accepted, item.answer);
    const points = Number(key?.points ?? 1);

    if (correct !== null) {
      // Автоматаар дүгнэгдэх асуулт
      max += points;
      if (correct) raw += points;
      sections.add(item.questions.section);
    }
    await db.from("attempt_items").update({
      is_correct: correct,
      points_awarded: correct === null ? null : correct ? points : 0,
    }).eq("id", item.id);
  }

  // Нэг хэсэгтэй шалгалт бол (ж: IELTS Reading) хувиргах хүснэгтээс band олно.
  let scaled = null;
  if (sections.size === 1) {
    const [section] = sections;
    const { data: scale = [] } = await db.from("score_scales")
      .select("raw_score, scaled").eq("exam_type", attempt.tests.exam_type).eq("section", section);
    scaled = toScaled(raw, max, scale);
  }

  await db.from("attempts").update({
    status: "submitted",
    submitted_at: new Date().toISOString(),
    raw_score: raw,
    max_score: max,
    scaled_score: scaled,
  }).eq("id", attemptId);
}
