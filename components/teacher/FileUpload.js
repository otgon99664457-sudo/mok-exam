"use client";
// Зураг эсвэл аудиог Supabase Storage руу шууд (сервергүй) оруулна.
// Оруулсан файлын замыг нуугдмал <input>-д хадгалж, маягттай хамт илгээнэ.
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function FileUpload({ name, kind, defaultPath = "", defaultUrl = null, folder }) {
  const [path, setPath] = useState(defaultPath);
  const [url, setUrl] = useState(defaultUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const accept = kind === "image" ? "image/png,image/jpeg,image/webp,image/gif" : "audio/mpeg,audio/mp4,audio/wav,audio/webm,audio/ogg";
  const maxMb = kind === "image" ? 5 : 50;

  async function onChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > maxMb * 1024 * 1024) {
      setError(`Файл ${maxMb} MB-аас их байна.`);
      return;
    }
    setBusy(true);
    setError("");
    const supabase = createClient();
    // Нэр давхцахгүйн тулд санамсаргүй ID нэмнэ
    const ext = file.name.split(".").pop().toLowerCase();
    const newPath = `${folder}/${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("media").upload(newPath, file, { contentType: file.type });
    if (upErr) {
      setError("Оруулж чадсангүй: " + upErr.message);
    } else {
      const { data } = await supabase.storage.from("media").createSignedUrl(newPath, 3600);
      setPath(newPath);
      setUrl(data?.signedUrl ?? null);
    }
    setBusy(false);
  }

  return (
    <div className="space-y-2">
      <input type="hidden" name={name} value={path} />
      <input type="file" accept={accept} onChange={onChange} disabled={busy} className="text-sm" />
      {busy && <p className="text-sm text-slate-500">Оруулж байна…</p>}
      {error && <p className="text-sm text-red-700">{error}</p>}
      {path && url && kind === "image" && (
        // Signed URL нь түр холбоос тул next/image-ийн оронд энгийн <img>
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="Оруулсан зураг" className="max-h-48 rounded border" />
      )}
      {path && url && kind === "audio" && <audio controls src={url} className="w-full" />}
      {path && (
        <button type="button" className="btn-ghost" onClick={() => { setPath(""); setUrl(null); }}>
          Файлыг хасах
        </button>
      )}
    </div>
  );
}
