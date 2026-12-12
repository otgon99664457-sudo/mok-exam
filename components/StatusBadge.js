import { STATUSES } from "@/lib/constants";

// Ноорог / Шалгасан / Нийтэлсэн гэсэн өнгөт шошго
export default function StatusBadge({ status }) {
  const s = STATUSES.find((x) => x.key === status) || STATUSES[0];
  return <span className={`rounded px-2 py-0.5 text-xs font-medium ${s.color}`}>{s.label}</span>;
}
