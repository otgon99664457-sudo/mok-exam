// Текст доторх томьёог KaTeX-ээр зурна.
//   \( a^2 + b^2 \)  — мөр доторх томьёо
//   \[ \frac{1}{2} \] — тусдаа мөрөнд томьёо
// $ тэмдгийг ашиглаагүй шалтгаан: SAT-ийн асуултад "$40" гэх мэт мөнгөн
// дүн их гардаг тул андуурагдана.
//
// Энэ компонент hook ашигладаггүй тул сервер, хөтөч хоёуланд ажиллана.
import katex from "katex";

const PATTERN_SOURCE = /\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)/g.source;

export default function RichText({ text, className = "" }) {
  const parts = [];
  let last = 0;
  let match;
  const source = String(text ?? "");
  // Дуудалт бүрт шинэ RegExp үүсгэнэ (g тугтай RegExp байрлалаа санадаг)
  const pattern = new RegExp(PATTERN_SOURCE, "g");

  while ((match = pattern.exec(source)) !== null) {
    if (match.index > last) parts.push({ type: "text", value: source.slice(last, match.index) });
    const display = match[1] !== undefined;
    parts.push({ type: "math", value: display ? match[1] : match[2], display });
    last = pattern.lastIndex;
  }
  if (last < source.length) parts.push({ type: "text", value: source.slice(last) });

  return (
    <span className={`whitespace-pre-wrap ${className}`}>
      {parts.map((p, i) => {
        if (p.type === "text") return <span key={i}>{p.value}</span>;
        // katex.renderToString нь оролтыг өөрөө escape хийдэг тул аюулгүй.
        // throwOnError: false — томьёо алдаатай бол улаанаар харуулна.
        const html = katex.renderToString(p.value, {
          displayMode: p.display,
          throwOnError: false,
          trust: false,
        });
        return <span key={i} dangerouslySetInnerHTML={{ __html: html }} />;
      })}
    </span>
  );
}
