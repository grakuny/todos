/**
 * Supabase todos 테이블 타입
 * supabase/migrations/001_create_todos.sql 스키마와 일치
 */
export type TodoRow = {
  id: string;
  text: string;
  done: boolean;
  created_at: string;
  updated_at: string;
};

export type TodoInsert = {
  id?: string;
  text: string;
  done?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type TodoUpdate = {
  text?: string;
  done?: boolean;
  updated_at?: string;
};

/**
 * Supabase comments 테이블 타입
 * supabase/migrations/002_create_comments.sql 스키마와 일치
 */
export type CommentRow = {
  id: string;
  todo_id: string;
  text: string;
  created_at: string;
};

export type CommentInsert = {
  id?: string;
  todo_id: string;
  text: string;
  created_at?: string;
};
