-- 댓글 테이블: 할 일(todos)에 대한 댓글
-- Supabase SQL Editor에서 001_create_todos.sql 적용 후 실행하세요.

-- 테이블 생성
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  todo_id uuid not null references public.todos(id) on delete cascade,
  text text not null,
  created_at timestamptz not null default now()
);

-- 인덱스: 할 일별 댓글 조회용
create index comments_todo_id_created_at_idx on public.comments (todo_id, created_at asc);

-- RLS 활성화
alter table public.comments enable row level security;

-- anon 키로 읽기/쓰기 허용 (todos와 동일)
create policy "Allow all for anon"
  on public.comments for all
  to anon
  using (true)
  with check (true);

comment on table public.comments is '할 일별 댓글';
