-- =====================================================================
-- 0001_profiles.sql — 1-р шат: хэрэглэгч ба эрх
--
-- Яаж ажиллуулах вэ: Supabase Dashboard → SQL Editor → энэ файлын
-- агуулгыг бүтнээр нь хуулж буулгаад "Run" дарна.
-- =====================================================================

-- 1) Эрхийн төрөл. Хэрэглэгч эдгээрийн зөвхөн нэгийг авна.
create type public.app_role as enum ('student', 'teacher', 'admin');

-- 2) profiles хүснэгт. Supabase өөрөө auth.users хүснэгтэд имэйл, нууц
--    үгийг хадгалдаг. Бид нэр, анги, эрхийг энд тусад нь хадгална.
--    id нь auth.users.id-тай ижил тул хэрэглэгч устахад профайл нь
--    хамт устана (on delete cascade).
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '',
  class_name  text not null default '',          -- ж: "11б"
  role        public.app_role not null default 'student',
  created_at  timestamptz not null default now()
);

-- 3) Шинэ хэрэглэгч бүртгэгдэхэд профайлыг автоматаар үүсгэх trigger.
--    Админ хэрэглэгч үүсгэхдээ нэр, ангийг user_metadata-д дамжуулна.
--    Эрх нь ҮРГЭЛЖ 'student'-ээр эхэлнэ: хэрэглэгч өөрөө өөртөө багш,
--    админ эрх өгч чадахгүй. Эрхийг зөвхөн админ дараа нь сольдог.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, class_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'class_name', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4) Одоогийн хэрэглэгчийн эрхийг буцаах туслах функц.
--    "security definer" учир RLS-ийг тойрч уншина. Үгүй бол profiles-ийн
--    RLS дүрэм дотроос profiles-ийг дахин уншихад төгсгөлгүй давталт болно.
create function public.current_app_role()
returns public.app_role
language sql
stable
security definer set search_path = ''
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- 5) Row Level Security (RLS): хүснэгт дээр "хэн аль мөрийг харах,
--    засах вэ" гэсэн дүрэм. Асаасны дараа дүрэмд тохирохгүй бүх хүсэлт
--    хоосон үр дүн буцаана.
alter table public.profiles enable row level security;

-- Хүн бүр өөрийн профайлыг харна.
create policy "Өөрийн профайлыг унших"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

-- Багш, админ бүх профайлыг харна (дүн харахад сурагчийн нэр хэрэгтэй).
create policy "Багш, админ бүгдийг унших"
  on public.profiles for select
  to authenticated
  using (public.current_app_role() in ('teacher', 'admin'));

-- Зөвхөн админ профайл засна (нэр, анги, эрх).
-- Сурагч өөрийн мөрийг ч засаж чадахгүй, тиймээс өөртөө эрх өгөх боломжгүй.
create policy "Админ засах"
  on public.profiles for update
  to authenticated
  using (public.current_app_role() = 'admin')
  with check (public.current_app_role() = 'admin');

-- insert, delete-д policy байхгүй: профайлыг зөвхөн trigger үүсгэж,
-- хэрэглэгч устахад cascade-аар устгана.
