"use client";
// Томьёо бичих боломжтой текст талбар: дээр нь товчлуурууд, доор нь
// сурагчид хэрхэн харагдахыг шууд харуулна.
import { useRef, useState } from "react";
import RichText from "@/components/RichText";

// Товчлуур дарахад курсорын байрлалд оруулах загварууд
const SNIPPETS = [
  ["x²", "\\( x^{2} \\)"],
  ["½", "\\( \\frac{a}{b} \\)"],
  ["√", "\\( \\sqrt{x} \\)"],
  ["≤", "\\( \\le \\)"],
  ["≥", "\\( \\ge \\)"],
  ["π", "\\( \\pi \\)"],
  ["Томьёо мөрөнд", "\\[  \\]"],
];

export default function MathField({ name, label, defaultValue = "", rows = 3, required = false, id }) {
  const [value, setValue] = useState(defaultValue);
  const ref = useRef(null);
  const fieldId = id || name;

  function insert(snippet) {
    const el = ref.current;
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const next = value.slice(0, start) + snippet + value.slice(end);
    setValue(next);
    // Курсорыг оруулсан хэсгийн дотор байрлуулна
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  }

  const hasMath = /\\\(|\\\[/.test(value);

  return (
    <div>
      {label && <label htmlFor={fieldId} className="label">{label}</label>}
      <div className="mb-1 flex flex-wrap gap-1">
        {SNIPPETS.map(([text, snippet]) => (
          <button key={text} type="button" onClick={() => insert(snippet)}
            className="rounded border border-slate-300 px-2 py-0.5 text-xs hover:bg-slate-100">
            {text}
          </button>
        ))}
      </div>
      <textarea ref={ref} id={fieldId} name={name} rows={rows} required={required}
        value={value} onChange={(e) => setValue(e.target.value)} className="input font-mono text-sm" />
      {hasMath && (
        <div className="mt-1 rounded-lg bg-slate-50 p-2 text-sm">
          <span className="text-xs text-slate-500">Харагдац: </span>
          <RichText text={value} />
        </div>
      )}
    </div>
  );
}
