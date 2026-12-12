-- =====================================================================
-- 0002_content.sql — 2-р шат: эх бичвэр, асуулт, зөв хариулт
-- SQL Editor-т 0001-ийн ДАРАА ажиллуулна.
-- =====================================================================

-- Багш эсвэл админ мөн эсэх (RLS дүрмүүдэд олон дахин хэрэглэнэ)
create function public.is_staff()
returns boolean
language sql stable
security definer set search_path = ''
as $$
  select coalesce(public.current_app_role() in ('teacher', 'admin'), false);
$$;

-- Материалын төлөв: ноорог → шалгасан → нийтэлсэн.
-- Зөвхөн "published" материалыг шалгалтад ашиглана.
create type public.content_status as enum ('draft', 'reviewed', 'published');

-- Асуултын 6 төрөл
--   mc       — A–D сонгох
--   numeric  — тоо бичих (SAT-ийн student-produced response)
--   tfng     — TRUE / FALSE / NOT GIVEN
--   fill     — нөхөх (үг, тоо бичих)
--   essay    — эссэ (багш дүгнэнэ)
--   speaking — ярианы сэдэв (багш дүгнэнэ)
create type public.question_type as enum ('mc', 'numeric', 'tfng', 'fill', 'essay', 'speaking');

-- ---------------------------------------------------------------------
-- Эх бичвэр / аудио. Нэг эх бичвэрт олон асуулт холбогдоно.
-- ---------------------------------------------------------------------
create table public.passages (
  id          uuid primary key default gen_random_uuid(),
  exam_type   text not null check (exam_type in ('SAT', 'IELTS')),
  section     text not null check (section in ('rw', 'math', 'listening', 'reading', 'writing', 'speaking')),
  title       text not null default '',
  body        text not null default '',      -- \( \) ба \[ \] доторх LaTeX томьёо дэмжинэ
  image_path  text,                           -- Storage-ийн "media" bucket доторх зам
  audio_path  text,
  status      public.content_status not null default 'draft',
  created_by  uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Асуулт. Зөв хариулт ЭНД БИШ, answer_keys хүснэгтэд тусдаа хадгалагдана.
-- ---------------------------------------------------------------------
create table public.questions (
  id            uuid primary key default gen_random_uuid(),
  passage_id    uuid references public.passages (id) on delete set null,
  exam_type     text not null check (exam_type in ('SAT', 'IELTS')),
  section       text not null check (section in ('rw', 'math', 'listening', 'reading', 'writing', 'speaking')),
  qtype         public.question_type not null,
  prompt        text not null,
  options       text[] not null default '{}', -- зөвхөн mc: ["...", "...", "...", "..."]
  image_path    text,
  allow_shuffle boolean not null default true, -- сурагч бүрт дарааллыг холихыг зөвшөөрөх
  difficulty    smallint not null default 2 check (difficulty between 1 and 3),
  variant_group text,                         -- ижил түвшний хувилбаруудын бүлэг (6-р шат)
  position      integer not null default 0,   -- эх бичвэр доторх дараалал
  status        public.content_status not null default 'draft',
  created_by    uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index questions_passage_idx on public.questions (passage_id, position);
create index questions_filter_idx on public.questions (exam_type, section, status);

-- ---------------------------------------------------------------------
-- Зөв хариулт. Сурагч энэ хүснэгтийг ХЭЗЭЭ Ч уншиж чадахгүй.
-- accepted: зөв гэж тооцох бүх хувилбар.
--   mc   → {"B"}             tfng → {"NOT GIVEN"}
--   fill → {"10am","10 a.m."} numeric → {"0.5","1/2"}
--   essay, speaking → {} (багш гараар дүгнэнэ)
-- ---------------------------------------------------------------------
create table public.answer_keys (
  question_id uuid primary key references public.questions (id) on delete cascade,
  accepted    text[] not null default '{}',
  points      numeric not null default 1 check (points >= 0),
  explanation text not null default ''       -- дүн нийтэлсний дараа сурагчид харагдана
);

-- Excel импортын түүх
create table public.import_batches (
  id          uuid primary key default gen_random_uuid(),
  file_name   text not null,
  row_count   integer not null default 0,
  uploaded_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now()
);

-- updated_at-ийг автоматаар шинэчлэх
create function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger passages_touch before update on public.passages
  for each row execute function public.touch_updated_at();
create trigger questions_touch before update on public.questions
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- RLS: материалыг зөвхөн багш, админ харж засна.
-- Сурагч шалгалтын асуултыг сервероор дамжуулж л авна (3-р шат).
-- ---------------------------------------------------------------------
alter table public.passages       enable row level security;
alter table public.questions      enable row level security;
alter table public.answer_keys    enable row level security;
alter table public.import_batches enable row level security;

create policy "Багш бүх үйлдэл" on public.passages
  for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "Багш бүх үйлдэл" on public.questions
  for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "Багш бүх үйлдэл" on public.answer_keys
  for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "Багш бүх үйлдэл" on public.import_batches
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- ---------------------------------------------------------------------
-- Файл хадгалах газар (зураг, аудио). Private: нийтэд нээлттэй биш,
-- сервер түр хугацааны (signed) холбоос үүсгэж харуулна.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('media', 'media', false)
on conflict (id) do nothing;

create policy "Багш media унших" on storage.objects
  for select to authenticated using (bucket_id = 'media' and public.is_staff());
create policy "Багш media оруулах" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and public.is_staff());
create policy "Багш media солих" on storage.objects
  for update to authenticated using (bucket_id = 'media' and public.is_staff());
create policy "Багш media устгах" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and public.is_staff());
