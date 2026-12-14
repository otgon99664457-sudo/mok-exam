// Багшийн бүх хуудсанд нийтлэг цэс
import Link from "next/link";

const LINKS = [
  ["/teacher", "Нүүр"],
  ["/teacher/questions", "Асуултууд"],
  ["/teacher/passages", "Эх бичвэр"],
  ["/teacher/import", "Excel импорт"],
  ["/teacher/tests", "Шалгалтууд"],
  ["/teacher/results", "Дүн"],
  ["/teacher/students", "Сурагчид"],
];

export default function TeacherLayout({ children }) {
  return (
    <div className="space-y-6">
      <nav className="flex flex-wrap gap-1 border-b border-slate-200 pb-3">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} className="rounded-lg px-3 py-1.5 text-sm hover:bg-slate-100">
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
