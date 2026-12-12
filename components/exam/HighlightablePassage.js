"use client";
// Эх бичвэр: сурагч текст сонгоод "Highlight" дарж тодруулна, тодруулсан
// хэсэг дээр дарж арилгана. "Notes" товчоор тэмдэглэл бичнэ.
// Тодруулгыг тэмдэгтийн байрлалаар ({start, end}) хадгална.
import { useRef, useState } from "react";
import RichText from "@/components/RichText";

// Давхацсан тодруулгуудыг нэгтгэнэ: [0-5],[3-8] → [0-8]
function merge(list) {
  const sorted = [...list].sort((a, b) => a.start - b.start);
  const out = [];
  for (const h of sorted) {
    const last = out[out.length - 1];
    if (last && h.start <= last.end) last.end = Math.max(last.end, h.end);
    else out.push({ ...h });
  }
  return out;
}

// Текстийг тодруулсан / энгийн хэсгүүдэд хуваана
function segments(text, highlights) {
  const parts = [];
  let pos = 0;
  for (const h of merge(highlights)) {
    const start = Math.max(h.start, pos);
    const end = Math.min(h.end, text.length);
    if (start >= end) continue;
    if (start > pos) parts.push({ text: text.slice(pos, start) });
    parts.push({ text: text.slice(start, end), mark: { start: h.start, end: h.end } });
    pos = end;
  }
  if (pos < text.length) parts.push({ text: text.slice(pos) });
  return parts;
}

// DOM доторх (node, offset)-ийг контейнерын текстийн байрлал болгоно
function offsetWithin(container, node, offset) {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  let total = 0;
  let n;
  while ((n = walker.nextNode())) {
    if (n === node) return total + offset;
    total += n.textContent.length;
  }
  return null;
}

export default function HighlightablePassage({ passage, annotation, onChange }) {
  const textRef = useRef(null);
  const [pending, setPending] = useState(null); // сонгосон боловч тодруулаагүй хэсэг
  const [showNotes, setShowNotes] = useState(Boolean(annotation?.note));
  const highlights = annotation?.highlights || [];
  const note = annotation?.note || "";
  // Томьёотой эх бичвэрт тодруулга ажиллахгүй (KaTeX-ийн HTML байрлалыг эвддэг)
  const hasMath = /\\\(|\\\[/.test(passage.body || "");

  function onMouseUp() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !textRef.current) return setPending(null);
    const range = sel.getRangeAt(0);
    if (!textRef.current.contains(range.commonAncestorContainer)) return setPending(null);
    const start = offsetWithin(textRef.current, range.startContainer, range.startOffset);
    const end = offsetWithin(textRef.current, range.endContainer, range.endOffset);
    if (start === null || end === null || end <= start) return setPending(null);
    setPending({ start, end });
  }

  function addHighlight() {
    onChange({ highlights: merge([...highlights, pending]), note });
    window.getSelection()?.removeAllRanges();
    setPending(null);
  }

  function removeHighlight(mark) {
    onChange({ highlights: highlights.filter((h) => !(h.start === mark.start && h.end === mark.end)), note });
  }

  return (
    <article className="leading-relaxed">
      <div className="sticky top-0 z-10 -mx-5 mb-3 flex items-center gap-2 bg-slate-50 px-5 py-2">
        {!hasMath && (
          <button type="button" className="btn-ghost bg-white" disabled={!pending}
            onMouseDown={(e) => e.preventDefault()} onClick={addHighlight}>
            <span className="mr-1 inline-block h-3 w-3 rounded-sm bg-yellow-300" /> Highlight
          </button>
        )}
        <button type="button" className="btn-ghost bg-white" onClick={() => setShowNotes(!showNotes)}>
          {showNotes ? "Hide notes" : "Notes"}
        </button>
        {!hasMath && <span className="text-xs text-slate-500">Select text, then Highlight. Click a highlight to remove it.</span>}
      </div>

      {showNotes && (
        <textarea className="input mb-4 bg-yellow-50 text-sm" rows={4} placeholder="Your notes (only you can see them)"
          value={note} spellCheck={false}
          onChange={(e) => onChange({ highlights, note: e.target.value })} />
      )}

      {passage.title && <h2 className="mb-3 text-xl font-bold">{passage.title}</h2>}
      {passage.image_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={passage.image_url} alt="" className="mb-4 max-h-80 rounded border" />
      )}

      {hasMath ? (
        <RichText text={passage.body} />
      ) : (
        <div ref={textRef} onMouseUp={onMouseUp} onTouchEnd={onMouseUp} className="whitespace-pre-wrap">
          {segments(passage.body || "", highlights).map((s, i) =>
            s.mark ? (
              <mark key={i} className="cursor-pointer bg-yellow-200" onClick={() => removeHighlight(s.mark)}>{s.text}</mark>
            ) : (
              <span key={i}>{s.text}</span>
            )
          )}
        </div>
      )}
    </article>
  );
}
