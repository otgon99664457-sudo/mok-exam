// Бүх хуудсанд нийтлэг хүрээ: дээд цэс, доод хэсгийн анхааруулга.
import { Suspense } from "react";
import Link from "next/link";
import { Inter } from "next/font/google";
import UserMenu from "@/components/UserMenu";
import "katex/dist/katex.min.css"; // Томьёоны загвар
import "./globals.css";

// Кирилл үсэгтэй фонт (монгол бичигт хэрэгтэй)
const inter = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-inter" });

export const metadata = {
  title: "Мок шалгалт — SAT ба IELTS",
  description: "Сургуулийн SAT ба IELTS дасгал шалгалтын сайт",
};

export default function RootLayout({ children }) {
  return (
    <html lang="mn" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-white text-slate-900">
        <header className="border-b border-slate-200">
          <div className="mx-auto max-w-5xl px-4 h-14 flex items-center justify-between">
            <Link href="/" className="font-bold text-lg">Мок шалгалт</Link>
            {/* Хэрэглэгчийн мэдээлэл cookie уншдаг тул Suspense дотор
                тусад нь ачаална. Ингэснээр хуудасны бусад хэсэг хүлээхгүй. */}
            <Suspense fallback={null}>
              <UserMenu />
            </Suspense>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-8">{children}</main>

        <footer className="border-t border-slate-200 py-4 text-center text-sm text-slate-500">
          College Board болон IELTS-тэй холбоогүй дасгал шалгалт
        </footer>
      </body>
    </html>
  );
}
