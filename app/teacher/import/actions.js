"use server";
// Excel импорт: эхлээд "Шалгах" (юу ч бичихгүй), дараа нь "Оруулах".
// Хоёр алхамд хоёуланд нь сервер файлыг ДАХИН уншиж шалгадаг тул
// хөтөч дээр өөрчилсөн өгөгдөл орох боломжгүй.
import readXlsxFile from "read-excel-file/node";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { validateImport } from "@/lib/importQuestions";

async function readAndValidate(formData) {
  const file = formData.get("file");
  if (!file || typeof file === "string" || file.size === 0) {
    return { errors: ["Excel файл сонгоно уу."] };
  }
  if (!file.name.toLowerCase().endsWith(".xlsx")) {
    return { errors: ["Зөвхөн .xlsx файл оруулна. (Excel-ээс \"Save As → Excel Workbook\")"] };
  }
  try {
    const sheets = await readXlsxFile(Buffer.from(await file.arrayBuffer()));
    return { ...validateImport(sheets), fileName: file.name };
  } catch {
    return { errors: ["Файлыг уншиж чадсангүй. Загвар файлыг ашиглаж байгаа эсэхээ шалгана уу."] };
  }
}

// Шалгах: алдаа эсвэл хураангуйг буцаана
export async function checkImport(prevState, formData) {
  await requireRole(["teacher", "admin"]);
  const r = await readAndValidate(formData);
  if (r.errors.length) return { errors: r.errors };
  return {
    ready: true,
    summary: `${r.passages.length} эх бичвэр, ${r.questions.length} асуулт алдаагүй байна.`,
  };
}

// Оруулах: алдаатай бол нэг ч мөр бичихгүй
export async function runImport(prevState, formData) {
  const me = await requireRole(["teacher", "admin"]);
  const r = await readAndValidate(formData);
  if (r.errors.length) return { errors: r.errors };

  const supabase = await createClient();

  // 1) Эх бичвэрүүд → key-ээс шинэ id руу хөрвүүлэх хүснэгт
  const idByKey = {};
  for (const p of r.passages) {
    const { data, error } = await supabase.from("passages")
      .insert({ exam_type: p.exam_type, section: p.section, title: p.title, body: p.body, status: "draft" })
      .select("id").single();
    if (error) return { errors: [`Passages ${p.rowNumber}-р мөр: хадгалж чадсангүй (${error.message})`] };
    idByKey[p.key] = data.id;
  }

  // 2) Асуултууд. position = эх бичвэр доторх дараалал (Excel-ийн дарааллаар)
  const counter = {};
  const rows = r.questions.map((q) => {
    const k = q.passage_key || "_";
    counter[k] = (counter[k] || 0) + 1;
    return {
      passage_id: q.passage_key ? idByKey[q.passage_key] : null,
      exam_type: q.exam_type, section: q.section, qtype: q.qtype, prompt: q.prompt,
      options: q.options, allow_shuffle: q.allow_shuffle, difficulty: q.difficulty,
      variant_group: q.variant_group, position: counter[k], status: "draft",
    };
  });
  const { data: inserted, error } = await supabase.from("questions").insert(rows).select("id");
  if (error) return { errors: [`Асуултуудыг хадгалж чадсангүй: ${error.message}`] };

  // 3) Зөв хариултууд (insert нь дарааллыг хадгалж буцаана)
  const keys = inserted.map((row, i) => ({
    question_id: row.id,
    accepted: r.questions[i].accepted,
    points: r.questions[i].points,
    explanation: r.questions[i].explanation,
  }));
  const { error: keyErr } = await supabase.from("answer_keys").insert(keys);
  if (keyErr) return { errors: [`Зөв хариултыг хадгалж чадсангүй: ${keyErr.message}`] };

  await supabase.from("import_batches").insert({ file_name: r.fileName, row_count: rows.length, uploaded_by: me.id });

  return { done: `${r.passages.length} эх бичвэр, ${rows.length} асуулт "Ноорог" төлөвтэй орлоо.` };
}
