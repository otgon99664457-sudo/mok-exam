// Урьдчилсан харагдацад зориулж эх бичвэр, асуултыг зурагны холбоостой нь бэлдэнэ.
// ЗӨВ ХАРИУЛТ БАГТААХГҮЙ — сурагчид харагдах зүйлтэй яг ижил.
import "server-only";
import { createClient } from "@/lib/supabase/server";
import { signedUrl } from "@/lib/media";

export async function loadPassageWithQuestions(passageId) {
  const supabase = await createClient();
  const { data: passage } = await supabase.from("passages").select("*").eq("id", passageId).single();
  if (!passage) return null;
  const { data: questions = [] } = await supabase
    .from("questions").select("id, qtype, prompt, options, image_path")
    .eq("passage_id", passageId).order("position");
  return {
    passage: { ...passage, image_url: await signedUrl(passage.image_path), audio_url: await signedUrl(passage.audio_path) },
    questions: await Promise.all(questions.map(async (q) => ({ ...q, image_url: await signedUrl(q.image_path) }))),
  };
}
