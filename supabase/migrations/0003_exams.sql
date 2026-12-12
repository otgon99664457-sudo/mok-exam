-- =====================================================================
-- 0003_exams.sql — 3, 4-р шат: шалгалт, оролдлого, дүн
-- SQL Editor-т 0002-ийн ДАРАА ажиллуулна.
--
-- ЧУХАЛ ЗАРЧИМ: сурагч эдгээр хүснэгтэд ШУУД хандахгүй. Шалгалт эхлүүлэх,
-- хариулт хадгалах, илгээх бүх үйлдэл Next.js сервероор (app/api/...)
-- дамждаг. Сервер эрх, цагийг шалгаад secret key-ээр бичнэ. Тиймээс
-- доорх RLS дүрмүүд зөвхөн багш, админд унших эрх өгнө.
-- =====================================================================

-- Шалгалт
create table public.tests (
  id               uuid primary key default gen_random_uuid(),
  title            text not null,
  exam_type        text not null check (exam_type in ('SAT', 'IELTS')),
  opens_at         timestamptz,                    -- хоосон бол хэзээ ч эхлүүлж болно
  closes_at        timestamptz,
  is_active        boolean not null default false, -- сурагчдад харагдах эсэх
  shuffle_enabled  boolean not null default true,  -- асуулт, A–D хувилбарыг холих
  results_released boolean not null default false, -- сурагч дүн, тайлбараа харах эсэх
  created_by       uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at       timestamptz not null default now()
);

-- Модуль (хэсэг). Жишээ: "Reading" 60 мин, эсвэл "R&W Module 1" 32 мин.
create table public.test_modules (
  id           uuid primary key default gen_random_uuid(),
  test_id      uuid not null references public.tests (id) on delete cascade,
  position     integer not null default 0,
  name         text not null,
  section      text not null check (section in ('rw', 'math', 'listening', 'reading', 'writing', 'speaking')),
  duration_sec integer not null check (duration_sec > 0)
);

-- Модулийн асуултын "үүр". Тодорхой асуулт эсвэл variant_group-ээс
-- санамсаргүй нэгийг сонгоно. version нь A/B/C тестийн хувилбар.
create table public.module_slots (
  id            uuid primary key default gen_random_uuid(),
  module_id     uuid not null references public.test_modules (id) on delete cascade,
  position      integer not null default 0,
  version       text not null default 'A',
  question_id   uuid references public.questions (id) on delete cascade,
  variant_group text,
  check (question_id is not null or variant_group is not null)
);

-- Сурагчийн оролдлого. Нэг сурагч нэг шалгалтыг нэг л удаа өгнө.
create table public.attempts (
  id           uuid primary key default gen_random_uuid(),
  test_id      uuid not null references public.tests (id) on delete cascade,
  student_id   uuid not null references public.profiles (id) on delete cascade,
  version      text not null default 'A',
  status       text not null default 'in_progress' check (status in ('in_progress', 'submitted')),
  started_at   timestamptz not null default now(),
  submitted_at timestamptz,
  raw_score    numeric,      -- автомат дүгнэлтийн оноо
  max_score    numeric,
  scaled_score numeric,      -- IELTS band эсвэл SAT 200–800
  unique (test_id, student_id)
);

-- Оролдлогын модуль бүрийн цаг. Цагийг ЗӨВХӨН сервер тоолно.
create table public.attempt_modules (
  id           uuid primary key default gen_random_uuid(),
  attempt_id   uuid not null references public.attempts (id) on delete cascade,
  module_id    uuid not null references public.test_modules (id) on delete cascade,
  position     integer not null,
  started_at   timestamptz,
  deadline     timestamptz,
  submitted_at timestamptz,
  unique (attempt_id, module_id)
);

-- Сурагч бүрт оногдсон асуулт, дараалал, хариулт.
create table public.attempt_items (
  id                uuid primary key default gen_random_uuid(),
  attempt_id        uuid not null references public.attempts (id) on delete cascade,
  attempt_module_id uuid not null references public.attempt_modules (id) on delete cascade,
  position          integer not null,         -- энэ сурагчид харагдах дараалал
  question_id       uuid not null references public.questions (id) on delete cascade,
  option_order      integer[] not null default '{}', -- холисон A–D: [2,0,3,1]
  answer            text,                     -- mc бол АНХНЫ сонголтын дугаар ("0".."3")
  flagged           boolean not null default false, -- "дараа шалгах" тэмдэг
  is_correct        boolean,                  -- дүгнэсний дараа
  points_awarded    numeric,
  updated_at        timestamptz not null default now()
);
create index attempt_items_module_idx on public.attempt_items (attempt_module_id, position);

-- Тодруулга ба тэмдэглэл (эх бичвэр дээр)
create table public.annotations (
  id          uuid primary key default gen_random_uuid(),
  attempt_id  uuid not null references public.attempts (id) on delete cascade,
  passage_id  uuid not null references public.passages (id) on delete cascade,
  highlights  jsonb not null default '[]',   -- [{"start":10,"end":42}, ...]
  note        text not null default '',
  unique (attempt_id, passage_id)
);

-- Түүхий оноог band / scaled оноо руу хувиргах хүснэгт.
-- raw_score нь 40 асуултанд шилжүүлсэн оноо (IELTS).
create table public.score_scales (
  exam_type text not null,
  section   text not null,
  raw_score integer not null,
  scaled    numeric not null,
  primary key (exam_type, section, raw_score)
);

-- IELTS Academic Reading-ийн ойролцоо хувиргалт (40 асуултаар).
-- Албан ёсны хүснэгт биш. Багш өөрчилж болно.
insert into public.score_scales (exam_type, section, raw_score, scaled)
select 'IELTS', 'reading', r,
  case
    when r >= 39 then 9   when r >= 37 then 8.5 when r >= 35 then 8
    when r >= 33 then 7.5 when r >= 30 then 7   when r >= 27 then 6.5
    when r >= 23 then 6   when r >= 19 then 5.5 when r >= 15 then 5
    when r >= 13 then 4.5 when r >= 10 then 4   when r >= 8  then 3.5
    when r >= 6  then 3   when r >= 4  then 2.5 when r >= 2  then 2
    when r >= 1  then 1   else 0
  end
from generate_series(0, 40) as r;

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table public.tests           enable row level security;
alter table public.test_modules    enable row level security;
alter table public.module_slots    enable row level security;
alter table public.attempts        enable row level security;
alter table public.attempt_modules enable row level security;
alter table public.attempt_items   enable row level security;
alter table public.annotations     enable row level security;
alter table public.score_scales    enable row level security;

-- Шалгалтын бүтцийг багш бүрэн удирдана.
create policy "Багш бүх үйлдэл" on public.tests
  for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "Багш бүх үйлдэл" on public.test_modules
  for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "Багш бүх үйлдэл" on public.module_slots
  for all to authenticated using (public.is_staff()) with check (public.is_staff());
create policy "Багш бүх үйлдэл" on public.score_scales
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- Оролдлогыг багш уншина. Бичих нь зөвхөн сервер (secret key).
create policy "Багш унших" on public.attempts
  for select to authenticated using (public.is_staff());
create policy "Багш унших" on public.attempt_modules
  for select to authenticated using (public.is_staff());
create policy "Багш унших" on public.attempt_items
  for select to authenticated using (public.is_staff());
create policy "Багш унших" on public.annotations
  for select to authenticated using (public.is_staff());
