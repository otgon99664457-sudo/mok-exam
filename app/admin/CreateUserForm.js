"use client";
// Шинэ хэрэглэгч үүсгэх маягт. Амжилттай бол маягтыг хоосолно.
import { useActionState, useEffect, useRef } from "react";
import { createUser } from "./actions";

export default function CreateUserForm() {
  const [state, formAction, pending] = useActionState(createUser, {});
  const formRef = useRef(null);

  // Амжилттай үүсгэсний дараа талбаруудыг цэвэрлэнэ
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="card grid gap-4 sm:grid-cols-2">
      <h2 className="text-lg font-semibold sm:col-span-2">Шинэ хэрэглэгч</h2>
      <div>
        <label htmlFor="full_name" className="label">Овог нэр</label>
        <input id="full_name" name="full_name" required className="input" />
      </div>
      <div>
        <label htmlFor="class_name" className="label">Анги (сурагч бол)</label>
        <input id="class_name" name="class_name" placeholder="ж: 11б" className="input" />
      </div>
      <div>
        <label htmlFor="new_email" className="label">Имэйл</label>
        <input id="new_email" name="email" type="email" required className="input" />
      </div>
      <div>
        <label htmlFor="new_password" className="label">Түр нууц үг (8+ тэмдэгт)</label>
        <input id="new_password" name="password" type="text" minLength={8} required className="input" />
      </div>
      <div>
        <label htmlFor="new_role" className="label">Эрх</label>
        <select id="new_role" name="role" defaultValue="student" className="input">
          <option value="student">Сурагч</option>
          <option value="teacher">Багш</option>
          <option value="admin">Админ</option>
        </select>
      </div>
      <div className="flex items-end">
        <button className="btn w-full" disabled={pending}>
          {pending ? "Үүсгэж байна…" : "Үүсгэх"}
        </button>
      </div>
      {state.error && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{state.error}</p>}
      {state.ok && <p role="status" className="text-sm text-green-700 sm:col-span-2">{state.ok}</p>}
    </form>
  );
}
