import LoginForm from "./LoginForm";

export const metadata = { title: "Нэвтрэх — Мок шалгалт" };

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-2 text-2xl font-bold">Нэвтрэх</h1>
      <p className="mb-6 text-sm text-slate-600">
        Бүртгэлийг сургуулийн админ үүсгэж өгнө. Нууц үгээ мартсан бол админдаа хандана уу.
      </p>
      <LoginForm />
    </div>
  );
}
