import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import ImportForm from "./ImportForm";

export default function ImportPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Excel импорт</h1>
      <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
        <li>
          <a href="/templates/questions-template.xlsx" download className="underline">Загвар файлыг татах</a>{" "}
          (5 жишээ асуулттай, &quot;Заавар&quot; хуудастай)
        </li>
        <li>Загвараа бөглөөд .xlsx хэлбэрээр хадгална.</li>
        <li>&quot;Шалгах&quot; дарж алдааг засна. Алдаагүй бол &quot;Оруулах&quot; дарна.</li>
      </ol>
      <Suspense fallback={null}>
        <Guard />
      </Suspense>
    </div>
  );
}

async function Guard() {
  await requireRole(["teacher", "admin"]);
  return <ImportForm />;
}
