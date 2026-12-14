-- =====================================================================
-- 0004_student_info.sql — Google-ээр бүртгүүлэх, сурагчийн мэдээлэл
--
-- Сурагч анх Google-ээр нэвтрэхэд /onboarding хуудсанд овог, нэр,
-- сургууль, анги, өөрийн утас, эцэг эхийн утсаа бөглөнө.
-- Бөглөж дуустал profile_completed_at хоосон байх ба сайт өөр хуудас
-- нээхгүй (proxy.js, lib/auth.js шалгана).
--
-- Хувийн мэдээлэл: утасны дугаарыг зөвхөн тухайн сурагч өөрөө болон
-- багш, админ харна (0001-ийн RLS дүрмээр). Бусад сурагч харахгүй.
-- =====================================================================

alter table public.profiles
  add column last_name            text not null default '',   -- овог
  add column first_name           text not null default '',   -- нэр
  add column school               text not null default '',   -- сургууль
  add column phone                text not null default '',   -- өөрийн утас (8 оронтой)
  add column parent_phone         text not null default '',   -- эцэг эхийн аль нэгний утас
  add column profile_completed_at timestamptz;                 -- бөглөсөн огноо

-- Өмнө нь админ үүсгэсэн багш, админд маягт бөглүүлэх шаардлагагүй.
-- (Сурагчид дараагийн нэвтрэлтээрээ нэг удаа бөглөнө.)
update public.profiles
  set profile_completed_at = now()
  where role in ('teacher', 'admin');

-- Анхаар: сурагч энэ баганыг өөрөө шууд засах эрхгүй хэвээр (RLS дээр
-- update зөвхөн админд). Маягтыг сервер (app/onboarding/actions.js)
-- шалгаад зөвхөн эдгээр талбарыг хадгална. Ингэснээр сурагч өөртөө
-- багш эрх өгөх боломжгүй.
