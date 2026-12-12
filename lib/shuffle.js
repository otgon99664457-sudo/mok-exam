// Холих туслах функцууд (цэвэр, сервергүй)

// Fisher–Yates холилт: массивын хуулбарыг санамсаргүй дараалалд оруулна
export function shuffled(array) {
  const a = [...array];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Зөвхөн canMove(item) === true зүйлсийг хооронд нь холино.
// Бусад нь байрандаа үлдэнэ. Жишээ: allow_shuffle = false асуулт.
export function shuffleMovable(items, canMove) {
  const movable = shuffled(items.filter(canMove));
  let k = 0;
  return items.map((it) => (canMove(it) ? movable[k++] : it));
}

// Модулийн асуултуудыг сурагчид зориулж эрэмбэлнэ.
//   questions — слотын дарааллаар [{ id, passage_id, allow_shuffle, qtype, options }]
//   doShuffle — шалгалтын тохиргоо + Listening биш эсэх
// Буцаах: [{ question, optionOrder }]
// Дүрэм:
//   • Нэг эх бичвэрийн асуултууд хамтдаа үлдэнэ (эх бичвэрийн дараалал хэвээр).
//   • Эх бичвэр доторх асуултуудыг холино (allow_shuffle-тэйг нь).
//   • Эх бичвэргүй асуултуудыг хооронд нь холино.
//   • A–D сонголтыг холино (allow_shuffle-тэй бол).
export function orderModuleQuestions(questions, doShuffle) {
  // 1) Дараалсан ижил эх бичвэрийг нэг блок болгоно
  const blocks = [];
  for (const q of questions) {
    const last = blocks[blocks.length - 1];
    if (q.passage_id && last && last.passage_id === q.passage_id) last.items.push(q);
    else blocks.push({ passage_id: q.passage_id, items: [q] });
  }

  let ordered = blocks;
  if (doShuffle) {
    // Эх бичвэргүй блокуудыг хооронд нь холино
    ordered = shuffleMovable(blocks, (b) => !b.passage_id && b.items[0].allow_shuffle);
    ordered = ordered.map((b) => ({ ...b, items: shuffleMovable(b.items, (q) => q.allow_shuffle) }));
  }

  return ordered.flatMap((b) => b.items).map((q) => {
    const base = (q.options || []).map((_, i) => i);
    const optionOrder = doShuffle && q.qtype === "mc" && q.allow_shuffle ? shuffled(base) : base;
    return { question: q, optionOrder };
  });
}
