// Сурагчийн шалгалтын бүх үйлдлийн СЕРВЕРИЙН логик.
// Сурагч өгөгдлийн сантай шууд харьцдаггүй: энд эрх, цагийг шалгаад
// secret key-тэй admin client-ээр бичнэ.
//
// Гол дүрмүүд:
//   • Цагийг сервер тоолно (deadline). Хөтөчийн цагт итгэхгүй.
//   • Хугацаа дууссан модульд хариулт хүлээж авахгүй.
//   • Зөв хариулт (answer_keys) энэ файлаас хөтөч рүү хэзээ ч очихгүй.
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { signedUrl } from "@/lib/media";
import { orderModuleQuestions } from "@/lib/shuffle";
import { gradeAttempt } from "@/lib/grade";

// Сүлжээний саатлыг тооцож хугацаа дууссанаас хойш 15 секунд хүлээнэ
const GRACE_MS = 15_000;

// Сурагчид харуулах алдаа (англиар — шалгалтын дэлгэц англи)
export class ExamError extends Error {}

const nowIso = () => new Date().toISOString();

// ---------------------------------------------------------------------
// Сурагчид нээлттэй шалгалтууд + өөрийн оролдлогын төлөв
// ---------------------------------------------------------------------
export async function listTestsForStudent(studentId) {
  const db = createAdminClient();
  const { data: tests = [] } = await db
    .from("tests")
    .select("id, title, exam_type, opens_at, closes_at, results_released, test_modules(name, duration_sec, position)")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  const { data: attempts = [] } = await db
    .from("attempts").select("id, test_id, status, raw_score, max_score, scaled_score")
    .eq("student_id", studentId);

  const now = new Date();
  return tests.map((t) => ({
    ...t,
    test_modules: [...t.test_modules].sort((a, b) => a.position - b.position),
    attempt: attempts.find((a) => a.test_id === t.id) || null,
    notYetOpen: t.opens_at && now < new Date(t.opens_at),
    closed: t.closes_at && now > new Date(t.closes_at),
  }));
}

// ---------------------------------------------------------------------
// Шалгалт эхлүүлэх: асуултыг сонгож, холиод, сурагчид хадгална.
// Аль хэдийн эхэлсэн бол тэр оролдлогыг буцаана.
// ---------------------------------------------------------------------
export async function startAttempt(testId, studentId) {
  const db = createAdminClient();

  const { data: existing } = await db.from("attempts").select("id")
    .eq("test_id", testId).eq("student_id", studentId).maybeSingle();
  if (existing) return existing.id;

  const { data: test } = await db.from("tests").select("*").eq("id", testId).single();
  if (!test || !test.is_active) throw new ExamError("This test is not available.");
  const now = new Date();
  if (test.opens_at && now < new Date(test.opens_at)) throw new ExamError("This test has not opened yet.");
  if (test.closes_at && now > new Date(test.closes_at)) throw new ExamError("This test is closed.");

  const { data: modules = [] } = await db.from("test_modules").select("*").eq("test_id", testId).order("position");
  if (modules.length === 0) throw new ExamError("This test has no sections yet.");

  const { data: allSlots = [] } = await db.from("module_slots").select("*")
    .in("module_id", modules.map((m) => m.id)).order("position");

  // A/B/C хувилбараас санамсаргүй нэгийг сонгоно
  const versions = [...new Set(allSlots.map((s) => s.version))];
  const version = versions.length ? versions[Math.floor(Math.random() * versions.length)] : "A";
  const slots = allSlots.filter((s) => s.version === version);

  // Слотод хэрэгтэй НИЙТЭЛСЭН асуултуудыг татна
  const fields = "id, qtype, options, allow_shuffle, passage_id, variant_group, position";
  const directIds = slots.filter((s) => s.question_id).map((s) => s.question_id);
  const groups = [...new Set(slots.filter((s) => !s.question_id).map((s) => s.variant_group))];
  const [{ data: direct = [] }, { data: grouped = [] }] = await Promise.all([
    directIds.length ? db.from("questions").select(fields).in("id", directIds).eq("status", "published") : { data: [] },
    groups.length ? db.from("questions").select(fields).in("variant_group", groups).eq("status", "published") : { data: [] },
  ]);
  const byId = Object.fromEntries(direct.map((q) => [q.id, q]));

  const { data: attempt, error } = await db.from("attempts")
    .insert({ test_id: testId, student_id: studentId, version }).select("id").single();
  if (error) {
    // Хоёр таб зэрэг дарсан бол unique зөрчил гарна → байгааг нь буцаана
    const { data: again } = await db.from("attempts").select("id")
      .eq("test_id", testId).eq("student_id", studentId).maybeSingle();
    if (again) return again.id;
    throw new ExamError("Could not start the test. Please try again.");
  }

  try {
    const used = new Set();
    for (const [index, m] of modules.entries()) {
      const { data: am } = await db.from("attempt_modules")
        .insert({ attempt_id: attempt.id, module_id: m.id, position: index }).select("id").single();

      // Слот бүрийг асуулт болгоно (variant_group бол бүлгээс санамсаргүй)
      const questions = slots.filter((s) => s.module_id === m.id).map((s) => {
        if (s.question_id) return byId[s.question_id];
        const options = grouped.filter((q) => q.variant_group === s.variant_group && !used.has(q.id));
        return options[Math.floor(Math.random() * options.length)];
      }).filter(Boolean);
      questions.forEach((q) => used.add(q.id));

      // Listening-ийг хэзээ ч холихгүй
      const doShuffle = test.shuffle_enabled && m.section !== "listening";
      const ordered = orderModuleQuestions(questions, doShuffle);

      if (ordered.length) {
        const { error: itemErr } = await db.from("attempt_items").insert(ordered.map((o, i) => ({
          attempt_id: attempt.id,
          attempt_module_id: am.id,
          position: i,
          question_id: o.question.id,
          option_order: o.optionOrder,
        })));
        if (itemErr) throw itemErr;
      }
    }
  } catch (e) {
    // Хагас үүссэн оролдлогыг устгана (cascade-аар бүгд устна)
    await db.from("attempts").delete().eq("id", attempt.id);
    console.error(e);
    throw new ExamError("Could not start the test. Please try again.");
  }
  return attempt.id;
}

// Оролдлого энэ сурагчийнх мөн эсэхийг шалгана
async function loadOwnAttempt(db, attemptId, studentId) {
  const { data: attempt } = await db.from("attempts")
    .select("*, tests(title, exam_type, results_released)").eq("id", attemptId).maybeSingle();
  if (!attempt || attempt.student_id !== studentId) throw new ExamError("Attempt not found.");
  return attempt;
}

// ---------------------------------------------------------------------
// Шалгалтын одоогийн төлөв: аль модуль, хэдэн секунд үлдсэн, асуултууд.
// Хуудсыг шинэчилсэн ч, интернэт тасарсан ч эндээс үргэлжилнэ.
// ---------------------------------------------------------------------
export async function getAttemptState(attemptId, studentId) {
  const db = createAdminClient();
  const attempt = await loadOwnAttempt(db, attemptId, studentId);
  if (attempt.status === "submitted") return { status: "submitted", testTitle: attempt.tests.title };

  const { data: modules = [] } = await db.from("attempt_modules")
    .select("*, test_modules(name, section, duration_sec)").eq("attempt_id", attemptId).order("position");

  // Хугацаа нь дууссан ч илгээгээгүй модулийг автоматаар хаана
  const now = Date.now();
  for (const m of modules) {
    if (!m.submitted_at && m.deadline && now > new Date(m.deadline).getTime() + GRACE_MS) {
      m.submitted_at = m.deadline;
      await db.from("attempt_modules").update({ submitted_at: m.deadline }).eq("id", m.id);
    }
  }

  const current = modules.find((m) => !m.submitted_at);
  if (!current) {
    await gradeAttempt(attemptId);
    return { status: "submitted", testTitle: attempt.tests.title };
  }

  // Модулийг анх нээх үед цаг эхэлнэ
  if (!current.started_at) {
    current.started_at = nowIso();
    current.deadline = new Date(now + current.test_modules.duration_sec * 1000).toISOString();
    await db.from("attempt_modules")
      .update({ started_at: current.started_at, deadline: current.deadline }).eq("id", current.id);
  }

  const { data: items = [] } = await db.from("attempt_items")
    .select("id, position, answer, flagged, option_order, questions(id, qtype, prompt, options, image_path, passage_id)")
    .eq("attempt_module_id", current.id).order("position");

  const passageIds = [...new Set(items.map((i) => i.questions.passage_id).filter(Boolean))];
  const [{ data: passages = [] }, { data: notes = [] }] = await Promise.all([
    passageIds.length ? db.from("passages").select("id, title, body, image_path, audio_path").in("id", passageIds) : { data: [] },
    db.from("annotations").select("passage_id, highlights, note").eq("attempt_id", attemptId),
  ]);

  const passageMap = {};
  for (const p of passages) {
    passageMap[p.id] = {
      id: p.id, title: p.title, body: p.body,
      image_url: await signedUrl(p.image_path, 4 * 3600),
      audio_url: await signedUrl(p.audio_path, 4 * 3600),
    };
  }

  return {
    status: "in_progress",
    testTitle: attempt.tests.title,
    examType: attempt.tests.exam_type,
    module: {
      id: current.id,
      name: current.test_modules.name,
      section: current.test_modules.section,
      index: current.position,
      total: modules.length,
      deadline: current.deadline,
    },
    serverNow: nowIso(), // хөтөчийн цагийн зөрүүг тооцоход
    items: await Promise.all(items.map(async (i) => ({
      id: i.id,
      answer: i.answer,
      flagged: i.flagged,
      optionOrder: i.option_order,
      question: {
        id: i.questions.id,
        qtype: i.questions.qtype,
        prompt: i.questions.prompt,
        options: i.questions.options,
        passage_id: i.questions.passage_id,
        image_url: await signedUrl(i.questions.image_path, 4 * 3600),
      },
    }))),
    passages: passageMap,
    annotations: Object.fromEntries(notes.map((n) => [n.passage_id, { highlights: n.highlights, note: n.note }])),
  };
}

// Модуль нээлттэй, хугацаа дуусаагүй эсэхийг шалгана
async function assertModuleOpen(db, attemptModuleId, attemptId) {
  const { data: m } = await db.from("attempt_modules")
    .select("id, attempt_id, deadline, submitted_at").eq("id", attemptModuleId).single();
  if (!m || m.attempt_id !== attemptId) throw new ExamError("Section not found.");
  if (m.submitted_at) throw new ExamError("This section has already been submitted.");
  if (!m.deadline || Date.now() > new Date(m.deadline).getTime() + GRACE_MS) {
    throw new ExamError("Time is up for this section.");
  }
}

// ---------------------------------------------------------------------
// Хариулт / "дараа шалгах" тэмдэг хадгалах (автомат хадгалалт)
// ---------------------------------------------------------------------
export async function saveAnswers(attemptId, studentId, changes) {
  const db = createAdminClient();
  const attempt = await loadOwnAttempt(db, attemptId, studentId);
  if (attempt.status === "submitted") throw new ExamError("This test has already been submitted.");

  const ids = changes.map((c) => c.itemId);
  const { data: items = [] } = await db.from("attempt_items")
    .select("id, attempt_id, attempt_module_id").in("id", ids);

  for (const change of changes) {
    const item = items.find((i) => i.id === change.itemId);
    if (!item || item.attempt_id !== attemptId) continue;
    await assertModuleOpen(db, item.attempt_module_id, attemptId);
    const patch = { updated_at: nowIso() };
    if ("answer" in change) patch.answer = change.answer === null ? null : String(change.answer).slice(0, 20000);
    if ("flagged" in change) patch.flagged = Boolean(change.flagged);
    await db.from("attempt_items").update(patch).eq("id", item.id);
  }
}

// Тодруулга, тэмдэглэл хадгалах
export async function saveAnnotation(attemptId, studentId, passageId, highlights, note) {
  const db = createAdminClient();
  await loadOwnAttempt(db, attemptId, studentId);
  const clean = (Array.isArray(highlights) ? highlights : [])
    .filter((h) => Number.isInteger(h.start) && Number.isInteger(h.end) && h.end > h.start)
    .slice(0, 500);
  await db.from("annotations").upsert(
    { attempt_id: attemptId, passage_id: passageId, highlights: clean, note: String(note || "").slice(0, 5000) },
    { onConflict: "attempt_id,passage_id" }
  );
}

// ---------------------------------------------------------------------
// Модуль илгээх. Өмнөх модуль руу буцах боломжгүй.
// Сүүлийн модуль бол бүх шалгалтыг дүгнэнэ.
// ---------------------------------------------------------------------
export async function submitModule(attemptId, studentId, attemptModuleId) {
  const db = createAdminClient();
  await loadOwnAttempt(db, attemptId, studentId);
  const { data: m } = await db.from("attempt_modules")
    .select("id, attempt_id, submitted_at").eq("id", attemptModuleId).single();
  if (!m || m.attempt_id !== attemptId) throw new ExamError("Section not found.");
  if (!m.submitted_at) {
    await db.from("attempt_modules").update({ submitted_at: nowIso() }).eq("id", m.id);
  }
  return getAttemptState(attemptId, studentId);
}

// ---------------------------------------------------------------------
// Дүнгийн дэлгэрэнгүй (сурагчид — зөвхөн дүн нийтэлсний дараа)
// ---------------------------------------------------------------------
export async function getAttemptResult(attemptId, { studentId, asStaff = false } = {}) {
  const db = createAdminClient();
  const { data: attempt } = await db.from("attempts")
    .select("*, tests(title, exam_type, results_released), profiles(full_name, class_name)")
    .eq("id", attemptId).maybeSingle();
  if (!attempt) return null;
  if (!asStaff) {
    if (attempt.student_id !== studentId) return null;
    if (attempt.status !== "submitted" || !attempt.tests.results_released) return { attempt, hidden: true };
  }

  const { data: items = [] } = await db.from("attempt_items")
    .select("id, position, answer, is_correct, points_awarded, option_order, attempt_module_id, questions(id, qtype, prompt, options, passage_id, passages(title))")
    .eq("attempt_id", attemptId);
  const { data: modules = [] } = await db.from("attempt_modules")
    .select("id, position, started_at, submitted_at, test_modules(name)").eq("attempt_id", attemptId).order("position");
  const { data: keys = [] } = await db.from("answer_keys")
    .select("question_id, accepted, explanation, points").in("question_id", items.map((i) => i.questions.id));
  const keyById = Object.fromEntries(keys.map((k) => [k.question_id, k]));

  const modulePos = Object.fromEntries(modules.map((m) => [m.id, m.position]));
  items.sort((a, b) => modulePos[a.attempt_module_id] - modulePos[b.attempt_module_id] || a.position - b.position);

  return {
    attempt,
    modules,
    items: items.map((i) => ({ ...i, key: keyById[i.questions.id] || null })),
  };
}
