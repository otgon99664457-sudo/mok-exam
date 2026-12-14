// Нэвтрэх хуудас. Сурагчид Google-ээр нэвтэрнэ (анх удаа бол автоматаар
// бүртгүүлнэ). Админы үүсгэсэн имэйл, нууц үгтэй бүртгэл ч ажилласаар байна.
import { Suspense } from "react";
import LoginForm from "./LoginForm";
import GoogleButton from "./GoogleButton";

export const metadata = { title: "Нэвтрэх — Мок шалгалт" };

export default function LoginPage({ searchParams }) {
  return (
    <div className="mx-auto max-w-sm space-y-6">
      <div>
        <h1 className="mb-2 text-2xl font-bold">Нэвтрэх</h1>
        <p className="text-sm text-slate-600">
          Google бүртгэлээрээ нэвтэрнэ. Анх удаа орж байгаа бол бүртгэл автоматаар үүснэ.
        </p>
      </div>
      {/* searchParams нь Promise тул Suspense дотор уншина (Cache Components) */}
      <Suspense fallback={null}>
        <LoginError searchParams={searchParams} />
      </Suspense>
      <GoogleButton />

      <details className="text-sm">
        <summary className="cursor-pointer text-slate-600">Имэйл, нууц үгээр нэвтрэх (админы үүсгэсэн бүртгэл)</summary>
        <div className="mt-3">
          <LoginForm />
        </div>
      </details>
    </div>
  );
}

async function LoginError({ searchParams }) {
  const sp = await searchParams;
  if (sp?.error !== "google") return null;
  return (
    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
      Google-ээр нэвтрэх үйлдэл амжилтгүй боллоо. Дахин оролдоно уу.
    </p>
  );
}
