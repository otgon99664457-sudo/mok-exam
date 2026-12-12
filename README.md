# Мок шалгалт — SAT ба IELTS

Сургуулийн SAT ба IELTS дасгал шалгалтын вэб сайт. Next.js 16 + Supabase.
College Board болон IELTS-тэй холбоогүй.

## Одоогийн төлөв: 1-р шат (нэвтрэлт ба эрх)

- Имэйл + нууц үгээр нэвтрэх, гарах
- Сурагч / багш / админ гэсэн 3 эрх
- Эрхгүй хуудсанд орвол өөрийн хуудас руу буцаана
- Админ хэрэглэгч үүсгэж, эрхийг сольдог

## Суулгах (нэг удаа)

1. **Node.js 20+** суулгана: https://nodejs.org
2. **Supabase төсөл** үүсгэнэ: https://supabase.com → New project (Free).
3. Supabase → **SQL Editor** → `supabase/migrations/0001_profiles.sql` файлын
   агуулгыг хуулж буулгаад **Run**.
4. Supabase → **Authentication → Sign In / Providers** → "Allow new users to sign up"-ийг
   **унтраана**. (Хэрэглэгчийг зөвхөн админ үүсгэнэ.)
5. `.env.example` файлыг `.env.local` нэрээр хуулаад Supabase → **Project Settings →
   API Keys**-ээс утгуудыг бөглөнө.
6. Терминалд:
   ```bash
   npm install
   npm run dev
   ```
   Хөтчөөр http://localhost:3000 нээнэ.

### Анхны админыг үүсгэх

Анхны админыг сайтаас үүсгэх боломжгүй (админгүй байгаа учраас). Тиймээс:

1. Supabase → **Authentication → Users → Add user → Create new user**. Имэйл,
   нууц үгээ оруулж, "Auto Confirm User"-ийг чагтална.
2. Supabase → **SQL Editor**-т (имэйлээ солиод) ажиллуулна:
   ```sql
   update public.profiles
   set role = 'admin', full_name = 'Таны нэр'
   where id = (select id from auth.users where email = 'tanii@email.mn');
   ```

## 1-р шатыг хэрхэн турших вэ

| # | Юу хийх | Хүлээгдэх үр дүн |
|---|---|---|
| 1 | Нэвтрээгүйгээр http://localhost:3000/admin нээх | /login руу шилжинэ |
| 2 | Буруу нууц үгээр нэвтрэх | "Имэйл эсвэл нууц үг буруу байна." |
| 3 | Админаар нэвтрэх | /admin хуудас нээгдэнэ |
| 4 | Админ хуудаснаас 1 багш, 1 сурагч үүсгэх | Жагсаалтад нэмэгдэнэ |
| 5 | Гараад сурагчаар нэвтрэх | /student нээгдэнэ |
| 6 | Сурагчаар /teacher, /admin хаягийг гараар бичиж нээх | /student руу буцаана |
| 7 | Багшаар нэвтрээд /admin нээх | /teacher руу буцаана |
| 8 | Админаар сурагчийн эрхийг "Багш" болгох → сурагч дахин нэвтрэх | /teacher нээгдэнэ |

## Хавтасны бүтэц

```
app/
  layout.js            Бүх хуудасны хүрээ (цэс, доод анхааруулга)
  page.js              Нүүр: эрхээр нь шилжүүлнэ
  login/               Нэвтрэх хуудас + signIn/signOut Server Action
  student/ teacher/    Эрх бүрийн нүүр хуудас
  admin/               Хэрэглэгч үүсгэх, эрх солих
components/UserMenu.js Дээд цэсний хэрэглэгчийн хэсэг
lib/
  auth.js              getCurrentProfile(), requireRole() — эрх шалгах төв
  supabase/server.js   Хэрэглэгчийн нэрээр ажиллах client (RLS-тэй)
  supabase/admin.js    Secret key-тэй client (RLS-гүй, зөвхөн сервер)
proxy.js               Хуудас бүрийн өмнө нэвтрэлт шалгана
supabase/migrations/   Өгөгдлийн сангийн SQL
```

## Аюулгүй байдлын санамж

- `.env.local`-ийг хэзээ ч GitHub-д оруулахгүй (`.gitignore`-д бий).
- `SUPABASE_SECRET_KEY` зөвхөн `lib/supabase/admin.js`-д ашиглагдана.
- Эрхийг 3 газар шалгадаг: `proxy.js`, хуудас бүрийн `requireRole()`, өгөгдлийн
  сангийн RLS дүрэм. Нэг нь алдаатай байсан ч бусад нь хамгаална.

## Next.js 16-гийн онцлог

- `middleware.js` → `proxy.js` болж нэр нь солигдсон.
- **Cache Components** асаалттай. Cookie уншдаг (нэвтрэлт шалгадаг) компонентыг
  `<Suspense>` дотор байрлуулах ёстой, үгүй бол build алдаа гарна. Хуудас бүр
  ийм бүтэцтэй байгааг анзаараарай.
