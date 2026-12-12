"use client";
// Шалгалтын үндсэн дэлгэц (англиар).
//
// Энд хийгддэг зүйлс:
//   • Цаг: серверээс ирсэн deadline-аар тоолно. Хөтөчийн цаг буруу
//     байсан ч serverNow-оор зөрүүг засна.
//   • Автомат хадгалалт: хариулт өөрчлөгдөхөд 0.8 секундын дараа
//     сервер рүү илгээнэ. Интернэт тасарвал localStorage-д хадгалаад
//     холбогдмогц дахин илгээнэ.
//   • Асуултын цэс, "Mark for review", тодруулга, тэмдэглэл.
//   • Модуль илгээсний дараа буцах боломжгүй.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import QuestionInput from "./QuestionInput";
import HighlightablePassage from "./HighlightablePassage";
import * as actions from "@/app/exam/actions";

const SAVE_DELAY = 800;
const RETRY_DELAY = 5000;

function formatTime(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

const isAnswered = (v) => v !== null && v !== undefined && String(v).trim() !== "";

export default function ExamClient({ attemptId, initialState }) {
  const [state, setState] = useState(initialState);
  const [items, setItems] = useState(initialState.items || []);
  const [annotations, setAnnotations] = useState(initialState.annotations || {});
  const [part, setPart] = useState(0);              // одоо харагдаж буй эх бичвэрийн хэсэг
  const [saveStatus, setSaveStatus] = useState("saved"); // saved | saving | offline
  const [message, setMessage] = useState("");
  const [showTimer, setShowTimer] = useState(true);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const storageKey = `exam-pending-${attemptId}`;
  const pendingRef = useRef({});      // илгээгээгүй өөрчлөлтүүд: { itemId: {itemId, answer?, flagged?} }
  const savingRef = useRef(false);
  const timerRef = useRef(null);
  const noteTimers = useRef({});

  // Хөтөчийн цаг ба серверийн цагийн зөрүү
  const offset = useMemo(
    () => (state.serverNow ? new Date(state.serverNow).getTime() - Date.now() : 0),
    [state.serverNow]
  );
  const remaining = state.module ? new Date(state.module.deadline).getTime() - (now + offset) : 0;

  // ---------------- Автомат хадгалалт ----------------
  const persist = useCallback(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(pendingRef.current)); } catch {}
  }, [storageKey]);

  const flush = useCallback(async () => {
    if (savingRef.current) return;
    const changes = Object.values(pendingRef.current);
    if (changes.length === 0) return setSaveStatus("saved");
    savingRef.current = true;
    setSaveStatus("saving");
    const snapshot = JSON.stringify(changes);
    let res;
    try {
      res = await actions.saveAnswers(attemptId, changes);
    } catch {
      res = { ok: false }; // сүлжээ тасарсан
    }
    savingRef.current = false;
    if (res.ok) {
      // Илгээх зуур дахин өөрчлөгдөөгүй зүйлсийг л хасна
      for (const c of JSON.parse(snapshot)) {
        if (JSON.stringify(pendingRef.current[c.itemId]) === JSON.stringify(c)) delete pendingRef.current[c.itemId];
      }
      persist();
      setSaveStatus(Object.keys(pendingRef.current).length ? "saving" : "saved");
      if (Object.keys(pendingRef.current).length) flush();
    } else if (res.error && /time is up|already been submitted/i.test(res.error)) {
      pendingRef.current = {};
      persist();
      reload();
    } else {
      setSaveStatus("offline");
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(flush, RETRY_DELAY);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId, persist]);

  const queue = useCallback((itemId, patch) => {
    pendingRef.current[itemId] = { ...pendingRef.current[itemId], itemId, ...patch };
    persist();
    setSaveStatus("saving");
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(flush, SAVE_DELAY);
  }, [persist, flush]);

  // Эхлэхэд: өмнө нь илгээж амжаагүй хариултыг (localStorage) сэргээнэ
  useEffect(() => {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(storageKey) || "{}"); } catch {}
    const valid = Object.fromEntries(Object.entries(saved).filter(([id]) => initialState.items?.some((i) => i.id === id)));
    if (Object.keys(valid).length) {
      pendingRef.current = valid;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setItems((list) => list.map((i) => (valid[i.id] ? { ...i, ...valid[i.id] } : i)));
      flush();
    }
    const onOnline = () => flush();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Хуудсыг хаах гэж байхад илгээгээгүй өөрчлөлт байвал анхааруулна
  useEffect(() => {
    const warn = (e) => {
      if (Object.keys(pendingRef.current).length) { e.preventDefault(); e.returnValue = ""; }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  // ---------------- Цаг ----------------
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  async function reload() {
    const res = await actions.loadState(attemptId);
    if (res.ok) applyState(res.data);
  }

  function applyState(next) {
    setState(next);
    setItems(next.items || []);
    setAnnotations(next.annotations || {});
    setPart(0);
    setReviewOpen(false);
    window.scrollTo(0, 0);
  }

  const submit = useCallback(async () => {
    if (submitting || !state.module) return;
    setSubmitting(true);
    clearTimeout(timerRef.current);
    await flush();
    let res;
    try {
      res = await actions.submitModule(attemptId, state.module.id);
    } catch {
      res = { ok: false, error: "Connection problem. Please check your internet and try again." };
    }
    setSubmitting(false);
    if (res.ok) {
      pendingRef.current = {};
      persist();
      applyState(res.data);
    } else {
      setMessage(res.error);
    }
  }, [submitting, state.module, attemptId, flush, persist]);

  // Цаг дуусахад автоматаар илгээнэ
  useEffect(() => {
    if (state.status === "in_progress" && remaining <= 0 && !submitting) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      submit();
    }
  }, [remaining, state.status, submitting, submit]);

  // ---------------- Хэсгүүд (эх бичвэрээр бүлэглэх) ----------------
  const parts = useMemo(() => {
    const out = [];
    items.forEach((item, index) => {
      const pid = item.question.passage_id;
      const last = out[out.length - 1];
      if (last && pid && last.passageId === pid) last.indexes.push(index);
      else out.push({ passageId: pid, indexes: [index] });
    });
    return out;
  }, [items]);

  // ---------------- Дэлгэцүүд ----------------
  if (state.status === "submitted") {
    return (
      <div className="mx-auto max-w-lg space-y-4 py-12 text-center">
        <h1 className="text-2xl font-bold">Test submitted</h1>
        <p className="text-slate-600">{state.testTitle}. Your answers have been saved. Your teacher will release the results.</p>
        <Link href="/student" className="btn">Back to my tests</Link>
      </div>
    );
  }

  function setAnswer(index, value) {
    const item = items[index];
    setItems((list) => list.map((it, i) => (i === index ? { ...it, answer: value } : it)));
    queue(item.id, { answer: value });
  }

  function toggleFlag(index) {
    const item = items[index];
    setItems((list) => list.map((it, i) => (i === index ? { ...it, flagged: !it.flagged } : it)));
    queue(item.id, { flagged: !item.flagged });
  }

  function changeAnnotation(passageId, value) {
    setAnnotations((a) => ({ ...a, [passageId]: value }));
    clearTimeout(noteTimers.current[passageId]);
    noteTimers.current[passageId] = setTimeout(() => {
      actions.saveAnnotation(attemptId, passageId, value.highlights, value.note).catch(() => {});
    }, 1000);
  }

  function goTo(index) {
    const p = parts.findIndex((x) => x.indexes.includes(index));
    setPart(p);
    setReviewOpen(false);
    setTimeout(() => document.getElementById(`q-${index}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  }

  const current = parts[part] || { indexes: [] };
  const passage = current.passageId ? state.passages[current.passageId] : null;
  const answeredCount = items.filter((i) => isAnswered(i.answer)).length;
  const lowTime = remaining < 5 * 60 * 1000;

  const questionList = (
    <div className="space-y-8">
      {current.indexes.map((index) => {
        const item = items[index];
        return (
          <div key={item.id} id={`q-${index}`} className="scroll-mt-24">
            <QuestionInput number={index + 1} question={item.question} optionOrder={item.optionOrder}
              value={item.answer} onChange={(v) => setAnswer(index, v)} />
            <button type="button" onClick={() => toggleFlag(index)}
              className={`mt-2 text-sm ${item.flagged ? "font-semibold text-orange-600" : "text-slate-500"} hover:underline`}>
              {item.flagged ? "⚑ Marked for review" : "⚐ Mark for review"}
            </button>
          </div>
        );
      })}
    </div>
  );

  return (
    // Шалгалтын үед дээд цэс, доод хэсгийг далдлахын тулд бүтэн дэлгэцийг эзэлнэ
    <div className="fixed inset-0 z-40 flex flex-col bg-white">
      {/* Дээд мөр */}
      <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-2">
        <div className="mr-auto">
          <div className="font-semibold">{state.testTitle}</div>
          <div className="text-xs text-slate-500">
            {state.module.name} · Section {state.module.index + 1} of {state.module.total}
          </div>
        </div>
        <span className={`text-xs ${saveStatus === "offline" ? "font-semibold text-red-600" : "text-slate-500"}`} role="status">
          {saveStatus === "saved" && "All answers saved"}
          {saveStatus === "saving" && "Saving…"}
          {saveStatus === "offline" && "Offline: answers kept on this device"}
        </span>
        <div className="flex items-center gap-2">
          {showTimer && (
            <span className={`font-mono text-xl font-bold tabular-nums ${lowTime ? "text-red-600" : ""}`} aria-live="off">
              {formatTime(remaining)}
            </span>
          )}
          <button type="button" className="btn-ghost" onClick={() => setShowTimer(!showTimer)}>
            {showTimer ? "Hide" : "Show time"}
          </button>
        </div>
        <button type="button" className="btn" onClick={() => setReviewOpen(true)}>Review &amp; submit</button>
      </header>

      {message && (
        <div className="flex items-center justify-between bg-red-50 px-4 py-2 text-sm text-red-800" role="alert">
          {message}
          <button type="button" onClick={() => setMessage("")} className="underline">Close</button>
        </div>
      )}

      {/* Гол хэсэг */}
      <main className="flex-1 overflow-hidden">
        {passage ? (
          <div className="grid h-full lg:grid-cols-2">
            <div className="overflow-auto bg-slate-50 px-5 pb-8">
              {passage.audio_url && <audio controls src={passage.audio_url} className="my-3 w-full" />}
              <HighlightablePassage passage={passage} annotation={annotations[passage.id]}
                onChange={(v) => changeAnnotation(passage.id, v)} />
            </div>
            <div className="overflow-auto px-5 py-6">{questionList}</div>
          </div>
        ) : (
          <div className="h-full overflow-auto px-5 py-6">
            <div className="mx-auto max-w-2xl">{questionList}</div>
          </div>
        )}
      </main>

      {/* Доод цэс: хэсгүүд ба асуултын дугаарууд */}
      <nav className="flex flex-wrap items-center gap-3 border-t border-slate-200 px-4 py-2" aria-label="Questions">
        <button type="button" className="btn-ghost" disabled={part === 0} onClick={() => setPart(part - 1)}>← Prev</button>
        <div className="flex flex-1 flex-wrap gap-1">
          {items.map((item, index) => {
            const inPart = current.indexes.includes(index);
            return (
              <button key={item.id} type="button" onClick={() => goTo(index)}
                aria-label={`Question ${index + 1}${isAnswered(item.answer) ? ", answered" : ""}${item.flagged ? ", marked" : ""}`}
                className={`relative h-8 w-8 rounded text-sm font-medium ${
                  isAnswered(item.answer) ? "bg-slate-900 text-white" : "border border-slate-300"
                } ${inPart ? "ring-2 ring-sky-500 ring-offset-1" : ""}`}>
                {index + 1}
                {item.flagged && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-orange-500" />}
              </button>
            );
          })}
        </div>
        <span className="text-sm text-slate-500">{answeredCount}/{items.length} answered</span>
        <button type="button" className="btn-ghost" disabled={part >= parts.length - 1} onClick={() => setPart(part + 1)}>Next →</button>
      </nav>

      {/* Илгээхийн өмнөх тойм */}
      {reviewOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg space-y-4 rounded-xl bg-white p-6">
            <h2 className="text-xl font-bold">Review: {state.module.name}</h2>
            <div className="flex flex-wrap gap-1">
              {items.map((item, index) => (
                <button key={item.id} type="button" onClick={() => goTo(index)}
                  className={`relative h-9 w-9 rounded text-sm font-medium ${
                    isAnswered(item.answer) ? "bg-slate-900 text-white" : "border-2 border-dashed border-red-400 text-red-700"
                  }`}>
                  {index + 1}
                  {item.flagged && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-orange-500" />}
                </button>
              ))}
            </div>
            <p className="text-sm text-slate-600">
              {items.length - answeredCount} unanswered · {items.filter((i) => i.flagged).length} marked for review.
              {" "}After you submit this section you cannot come back to it.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => setReviewOpen(false)}>Keep working</button>
              <button type="button" className="btn bg-red-700 hover:bg-red-800" disabled={submitting} onClick={submit}>
                {submitting ? "Submitting…" : state.module.index + 1 < state.module.total ? "Submit section" : "Submit test"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
