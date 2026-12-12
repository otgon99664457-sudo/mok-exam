"use client";
// Excel файл сонгох → Шалгах → Оруулах
//
// Анхаар: React 19 нь <form action>-ыг илгээсний дараа маягтыг
// автоматаар хоосолдог. Тэгвэл "Шалгах"-ын дараа файл алга болно.
// Тиймээс файлыг state-д хадгалж, FormData-г өөрсдөө бүрдүүлж илгээнэ.
import { useActionState, useState, startTransition } from "react";
import Link from "next/link";
import { checkImport, runImport } from "./actions";

export default function ImportForm() {
  const [file, setFile] = useState(null);
  const [check, checkAction, checking] = useActionState(checkImport, {});
  const [result, importAction, importing] = useActionState(runImport, {});
  const [stage, setStage] = useState("idle"); // idle | checked | imported

  function send(action, nextStage) {
    const fd = new FormData();
    fd.append("file", file);
    startTransition(() => action(fd));
    setStage(nextStage);
  }

  const errors = stage === "imported" ? result.errors || [] : stage === "checked" ? check.errors || [] : [];
  const canImport = stage === "checked" && check.ready && !checking;

  return (
    <div className="card space-y-4">
      <input type="file" accept=".xlsx" className="text-sm" aria-label="Excel файл"
        onChange={(e) => { setFile(e.target.files?.[0] || null); setStage("idle"); }} />

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-ghost" disabled={!file || checking || importing}
          onClick={() => send(checkAction, "checked")}>
          {checking ? "Шалгаж байна…" : "1. Шалгах"}
        </button>
        <button type="button" className="btn" disabled={!canImport || importing}
          onClick={() => send(importAction, "imported")}>
          {importing ? "Оруулж байна…" : "2. Оруулах"}
        </button>
      </div>

      {errors.length > 0 && (
        <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          <p className="mb-1 font-semibold">{errors.length} алдаа олдлоо. Засаад дахин шалгана уу:</p>
          <ul className="list-disc space-y-0.5 pl-5">
            {errors.map((e, i) => <li key={i}>{e}</li>)}
          </ul>
        </div>
      )}
      {canImport && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">{check.summary} &quot;Оруулах&quot; дарна уу.</p>
      )}
      {stage === "imported" && result.done && !importing && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          {result.done} <Link href="/teacher/questions?status=draft" className="underline">Ноорог асуултуудыг харах</Link>
        </p>
      )}
    </div>
  );
}
