-- My Todo: todos 테이블
-- Supabase 대시보드 SQL Editor에서 실행하거나, Supabase CLI로 적용하세요.

-- 테이블 생성
create table public.todos (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 인덱스: 목록 조회·필터용
create index todos_done_created_at_idx on public.todos (done, created_at desc);

-- updated_at 자동 갱신 트리거
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger todos_updated_at
  before update on public.todos
  for each row execute function public.set_updated_at();

-- RLS 활성화 (나중에 로그인 연동 시 user_id로 정책 추가 가능)
alter table public.todos enable row level security;

-- 현재는 anon 키로 모든 CRUD 허용 (데모/단일 사용자용)
-- 로그인 추가 시: user_id 컬럼 추가 후 auth.uid() = user_id 조건으로 변경
create policy "Allow all for anon"
  on public.todos for all
  to anon
  using (true)
  with check (true);

-- (선택) 인증 사용자용 정책 - Supabase Auth 연동 시 주석 해제 후 user_id 컬럼 추가
-- alter table public.todos add column user_id uuid references auth.users(id);
-- create policy "Users can manage own todos"
--   on public.todos for all to authenticated
--   using (auth.uid() = user_id) with check (auth.uid() = user_id);

comment on table public.todos is '할 일 목록';
