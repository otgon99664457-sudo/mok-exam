"use server";
// Шалгалтын дэлгэцээс дуудагдах Server Action-ууд. Бүгд эхлээд
// нэвтэрсэн хэрэглэгчийг шалгаад lib/exam.js-ийг дуудна.
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import * as exam from "@/lib/exam";

async function me() {
  const profile = await getCurrentProfile();
  if (!profile) throw new exam.ExamError("Please sign in again.");
  return profile;
}

// ExamError-ыг { error } болгож буцаана. Бусад алдааг ерөнхий мессеж болгоно.
async function safe(fn) {
  try {
    return { ok: true, data: await fn() };
  } catch (e) {
    if (e instanceof exam.ExamError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Connection problem. Your answers are kept on this device and will be sent again." };
  }
}

// Сурагчийн нүүрнээс "Start" дарахад
export async function startTest(formData) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  let attemptId;
  try {
    attemptId = await exam.startAttempt(String(formData.get("test_id")), profile.id);
  } catch (e) {
    const msg = e instanceof exam.ExamError ? e.message : "Could not start the test.";
    redirect(`/student?error=${encodeURIComponent(msg)}`);
  }
  redirect(`/exam/${attemptId}`);
}

export async function loadState(attemptId) {
  return safe(async () => exam.getAttemptState(attemptId, (await me()).id));
}

// changes: [{ itemId, answer?, flagged? }]
export async function saveAnswers(attemptId, changes) {
  return safe(async () => exam.saveAnswers(attemptId, (await me()).id, changes));
}

export async function saveAnnotation(attemptId, passageId, highlights, note) {
  return safe(async () => exam.saveAnnotation(attemptId, (await me()).id, passageId, highlights, note));
}

export async function submitModule(attemptId, attemptModuleId) {
  return safe(async () => exam.submitModule(attemptId, (await me()).id, attemptModuleId));
}
