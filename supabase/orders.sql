-- =====================================================================
-- 1분 책방 — 쇼츠 제작 의뢰 접수 (기존 '쇼츠 도우미' Supabase 프로젝트에 추가)
-- Supabase 대시보드 → SQL Editor → New query → 전체 붙여넣고 [Run]
-- 여러 번 실행해도 안전합니다.
-- 전제: shorts_web/supabase/setup.sql 을 이미 실행해서 public.is_admin() 함수가 있음
-- =====================================================================

-- 1) 의뢰 표 -----------------------------------------------------------
create table if not exists public.book_orders (
  id            uuid primary key,
  created_at    timestamptz not null default now(),
  status        text not null default '접수'
                check (status in ('접수','상담중','샘플제작','제작중','납품완료','취소')),
  -- 의뢰인
  client_type   text check (char_length(client_type) <= 20),
  name          text not null check (char_length(name) between 1 and 50),
  phone         text not null check (char_length(phone) between 8 and 30),
  email         text check (char_length(email) <= 120),
  org           text check (char_length(org) <= 100),
  -- 책
  book_title    text not null check (char_length(book_title) between 1 and 200),
  author        text check (char_length(author) <= 100),
  publisher     text check (char_length(publisher) <= 100),
  pub_date      text check (char_length(pub_date) <= 50),
  buy_link      text check (char_length(buy_link) <= 500),
  genre         text check (char_length(genre) <= 50),
  -- 상품
  package       text check (char_length(package) <= 50),
  options       text[] check (coalesce(array_length(options, 1), 0) <= 10),
  -- 원고
  manuscript_link text check (char_length(manuscript_link) <= 1000),
  files         jsonb not null default '[]'::jsonb,
  -- 요청 사항
  highlights    text check (char_length(highlights) <= 3000),
  avoid         text check (char_length(avoid) <= 3000),
  deadline      text check (char_length(deadline) <= 100),
  memo          text check (char_length(memo) <= 3000),
  -- 동의
  agree_privacy boolean not null check (agree_privacy),
  agree_rights  boolean not null check (agree_rights),
  -- 관리자 메모
  admin_note    text
);

alter table public.book_orders enable row level security;

-- 누구나(로그인 없이) 의뢰를 '넣기'만 할 수 있습니다. 읽기는 불가.
drop policy if exists "book_orders: anyone insert" on public.book_orders;
create policy "book_orders: anyone insert" on public.book_orders
  for insert to anon, authenticated
  with check (status = '접수' and admin_note is null);

-- 읽기·상태 변경·삭제는 관리자만
drop policy if exists "book_orders: admin read" on public.book_orders;
create policy "book_orders: admin read" on public.book_orders
  for select to authenticated using (public.is_admin());

drop policy if exists "book_orders: admin update" on public.book_orders;
create policy "book_orders: admin update" on public.book_orders
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "book_orders: admin delete" on public.book_orders;
create policy "book_orders: admin delete" on public.book_orders
  for delete to authenticated using (public.is_admin());

grant usage on schema public to anon, authenticated;
grant insert on public.book_orders to anon, authenticated;
grant select, update, delete on public.book_orders to authenticated;

-- 2) 원고 보관함 (비공개, 파일당 50MB) -----------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('manuscripts', 'manuscripts', false, 52428800, array[
  'application/pdf',
  'application/x-hwp', 'application/haansofthwp', 'application/vnd.hancom.hwp',
  'application/vnd.hancom.hwpx', 'application/hwp+zip',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/zip', 'application/x-zip-compressed',
  'image/jpeg', 'image/png', 'image/webp', 'image/heic',
  'text/plain',
  'application/octet-stream'
])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 누구나 orders/ 폴더 아래에 '올리기'만 가능 (목록 보기·내려받기·덮어쓰기 불가)
drop policy if exists "manuscripts: anyone upload" on storage.objects;
create policy "manuscripts: anyone upload" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'manuscripts' and (storage.foldername(name))[1] = 'orders');

-- 보기·내려받기·지우기는 관리자만
drop policy if exists "manuscripts: admin read" on storage.objects;
create policy "manuscripts: admin read" on storage.objects
  for select to authenticated using (bucket_id = 'manuscripts' and public.is_admin());

drop policy if exists "manuscripts: admin delete" on storage.objects;
create policy "manuscripts: admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'manuscripts' and public.is_admin());
