"use client";
// Client Component: хөтөч дээр ажиллаж, алдааны мессеж, "түр хүлээнэ үү"
// төлөвийг харуулна. Нэвтрэх логик өөрөө actions.js-д (сервер дээр).
import { useActionState } from "react";
import { signIn } from "./actions";

export default function LoginForm() {
  // state = signIn-ийн буцаасан утга, pending = сервер хариу өгөөгүй байгаа эсэх
  const [state, formAction, pending] = useActionState(signIn, { error: "", email: "" });

  return (
    <form action={formAction} className="card space-y-4">
      <div>
        <label htmlFor="email" className="label">Имэйл</label>
        <input id="email" name="email" type="email" required autoComplete="email"
          defaultValue={state.email} className="input" />
      </div>
      <div>
        <label htmlFor="password" className="label">Нууц үг</label>
        <input id="password" name="password" type="password" required
          autoComplete="current-password" className="input" />
      </div>
      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button className="btn w-full" disabled={pending}>
        {pending ? "Нэвтэрч байна…" : "Нэвтрэх"}
      </button>
    </form>
  );
}
