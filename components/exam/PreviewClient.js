"use client";
// Багшийн урьдчилсан харагдац: сурагч шиг дарж үзэх боломжтой, гэхдээ
// юу ч хадгалахгүй.
import { useState } from "react";
import RichText from "@/components/RichText";
import QuestionInput from "./QuestionInput";

export default function PreviewClient({ passage, questions }) {
  const [answers, setAnswers] = useState({});
  const list = (
    <div className="space-y-8">
      {questions.map((q, i) => (
        <QuestionInput key={q.id} number={i + 1} question={q} value={answers[q.id]}
          onChange={(v) => setAnswers({ ...answers, [q.id]: v })} />
      ))}
      {questions.length === 0 && <p className="text-slate-500">No questions linked yet.</p>}
    </div>
  );

  if (!passage) return <div className="mx-auto max-w-2xl">{list}</div>;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <article className="max-h-[75vh] overflow-auto rounded-xl bg-slate-50 p-5 leading-relaxed">
        {passage.title && <h2 className="mb-3 text-xl font-bold">{passage.title}</h2>}
        {passage.audio_url && <audio controls src={passage.audio_url} className="mb-4 w-full" />}
        {passage.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={passage.image_url} alt="" className="mb-4 max-h-80 rounded border" />
        )}
        <RichText text={passage.body} />
      </article>
      <div>{list}</div>
    </div>
  );
}
