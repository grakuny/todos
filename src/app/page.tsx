"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Check,
  Circle,
  Plus,
  Trash2,
  ListTodo,
  ChevronDown,
  Loader2,
  AlertCircle,
  MessageCircle,
  ChevronRight,
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { TodoRow } from "@/types/database";

type TodoItem = {
  id: string;
  text: string;
  done: boolean;
};

type CommentItem = {
  id: string;
  text: string;
  created_at: string;
};

export default function Home() {
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [input, setInput] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [useSupabase] = useState(() => isSupabaseConfigured());
  const [commentsByTodoId, setCommentsByTodoId] = useState<Record<string, CommentItem[]>>({});
  const [expandedTodoId, setExpandedTodoId] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState("");

  const mapRowToItem = useCallback((row: Pick<TodoRow, "id" | "text" | "done">): TodoItem => ({
    id: row.id,
    text: row.text,
    done: row.done,
  }), []);

  const fetchTodos = useCallback(async () => {
    if (!useSupabase) {
      setLoading(false);
      return;
    }
    setError(null);
    try {
      const supabase = createClient();
      const { data, error: fetchError } = await supabase
        .from("todos")
        .select("id, text, done, created_at")
        .order("created_at", { ascending: false });
      if (fetchError) throw fetchError;
      setTodos((data ?? []).map(mapRowToItem));
    } catch (e) {
      setError(e instanceof Error ? e.message : "할 일을 불러오지 못했어요.");
      setTodos([]);
    } finally {
      setLoading(false);
    }
  }, [useSupabase, mapRowToItem]);

  const fetchComments = useCallback(async () => {
    if (!useSupabase) return;
    try {
      const supabase = createClient();
      const { data, error: fetchError } = await supabase
        .from("comments")
        .select("id, todo_id, text, created_at")
        .order("created_at", { ascending: true });
      if (fetchError) throw fetchError;
      const byTodo: Record<string, CommentItem[]> = {};
      for (const row of data ?? []) {
        const item: CommentItem = { id: row.id, text: row.text, created_at: row.created_at };
        if (!byTodo[row.todo_id]) byTodo[row.todo_id] = [];
        byTodo[row.todo_id].push(item);
      }
      setCommentsByTodoId(byTodo);
    } catch {
      setCommentsByTodoId({});
    }
  }, [useSupabase]);

  useEffect(() => {
    fetchTodos();
  }, [fetchTodos]);

  useEffect(() => {
    if (useSupabase && todos.length > 0) fetchComments();
  }, [useSupabase, todos.length, fetchComments]);

  const addTodo = async () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    if (useSupabase) {
      setError(null);
      try {
        const supabase = createClient();
        const { data, error: insertError } = await supabase
          .from("todos")
          .insert({ text: trimmed, done: false })
          .select("id, text, done")
          .single();
        if (insertError) throw insertError;
        if (data) setTodos((prev) => [mapRowToItem(data), ...prev]);
        setInput("");
      } catch (e) {
        setError(e instanceof Error ? e.message : "추가에 실패했어요.");
      }
      return;
    }
    setTodos((prev) => [
      ...prev,
      { id: crypto.randomUUID(), text: trimmed, done: false },
    ]);
    setInput("");
  };

  const toggleTodo = async (id: string) => {
    if (useSupabase) {
      setError(null);
      const next = !todos.find((t) => t.id === id)?.done;
      setTodos((prev) =>
        prev.map((t) => (t.id === id ? { ...t, done: next } : t))
      );
      try {
        const supabase = createClient();
        const { error: updateError } = await supabase
          .from("todos")
          .update({ done: next })
          .eq("id", id);
        if (updateError) throw updateError;
      } catch (e) {
        setError(e instanceof Error ? e.message : "상태 변경에 실패했어요.");
        setTodos((prev) =>
          prev.map((t) => (t.id === id ? { ...t, done: !next } : t))
        );
      }
      return;
    }
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  const removeTodo = async (id: string) => {
    if (useSupabase) {
      setError(null);
      const prev = todos.filter((t) => t.id !== id);
      setTodos(prev);
      setCommentsByTodoId((c) => {
        const next = { ...c };
        delete next[id];
        return next;
      });
      if (expandedTodoId === id) setExpandedTodoId(null);
      try {
        const supabase = createClient();
        const { error: deleteError } = await supabase
          .from("todos")
          .delete()
          .eq("id", id);
        if (deleteError) throw deleteError;
      } catch (e) {
        setError(e instanceof Error ? e.message : "삭제에 실패했어요.");
        setTodos(todos);
      }
      return;
    }
    setTodos((prev) => prev.filter((t) => t.id !== id));
  };

  const addComment = async (todoId: string) => {
    const trimmed = commentInput.trim();
    if (!trimmed || !useSupabase) return;
    setError(null);
    try {
      const supabase = createClient();
      const { data, error: insertError } = await supabase
        .from("comments")
        .insert({ todo_id: todoId, text: trimmed })
        .select("id, text, created_at")
        .single();
      if (insertError) throw insertError;
      if (data) {
        const item: CommentItem = { id: data.id, text: data.text, created_at: data.created_at };
        setCommentsByTodoId((prev) => ({
          ...prev,
          [todoId]: [...(prev[todoId] ?? []), item],
        }));
        setCommentInput("");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "댓글 추가에 실패했어요.");
    }
  };

  const openComments = (todoId: string) => {
    setExpandedTodoId((id) => (id === todoId ? null : todoId));
    setCommentInput("");
  };

  const filtered =
    filter === "active"
      ? todos.filter((t) => !t.done)
      : filter === "completed"
        ? todos.filter((t) => t.done)
        : todos;

  const activeCount = todos.filter((t) => !t.done).length;

  if (!useSupabase) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center py-12 px-4">
        <div className="max-w-md text-center space-y-4">
          <AlertCircle className="w-12 h-12 text-[var(--muted)] mx-auto" />
          <h2 className="text-lg font-medium text-[var(--foreground)]">
            Supabase 연결이 필요해요
          </h2>
          <p className="text-sm text-[var(--muted)]">
            <code className="bg-[var(--card)] px-1.5 py-0.5 rounded text-[var(--foreground)]">.env.local</code>에
            NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY를 설정한 뒤
            Supabase SQL Editor에서 <code className="bg-[var(--card)] px-1.5 py-0.5 rounded">supabase/migrations/001_create_todos.sql</code>을 실행하세요.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center py-12 px-4">
      <div className="w-full max-w-lg flex flex-col gap-8">
        <header className="flex flex-col items-center gap-3">
          <div className="flex items-center gap-2 text-[var(--accent)]">
            <ListTodo className="w-8 h-8" strokeWidth={1.8} />
            <h1 className="text-2xl font-semibold tracking-tight">My Todo</h1>
          </div>
          <p className="text-[var(--muted)] text-sm">
            해야 할 일을 추가하고 완료해 보세요
          </p>
        </header>

        {error && (
          <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[var(--card)] border border-[var(--danger)]/50 text-[var(--danger)] text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addTodo()}
            placeholder="새 할 일 입력..."
            className="flex-1 px-4 py-3 rounded-xl bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent transition-shadow"
          />
          <button
            onClick={addTodo}
            disabled={loading}
            className="flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-colors shrink-0 disabled:opacity-50"
            aria-label="추가"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Plus className="w-5 h-5" />
                <span className="hidden sm:inline text-sm font-medium">추가</span>
              </>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <span className="text-[var(--muted)] flex items-center gap-1">
            <ChevronDown className="w-4 h-4" />
            필터
          </span>
          <div className="flex gap-1 p-0.5 rounded-lg bg-[var(--card)] border border-[var(--border)]">
            {(["all", "active", "completed"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-md text-sm transition-colors ${
                  filter === f
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--muted)] hover:text-[var(--foreground)]"
                }`}
              >
                {f === "all" ? "전체" : f === "active" ? "진행 중" : "완료"}
              </button>
            ))}
          </div>
        </div>

        <section className="flex flex-col gap-1">
          {loading ? (
            <div className="py-12 flex justify-center text-[var(--muted)]">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-[var(--muted)] text-sm rounded-xl border border-dashed border-[var(--border)]">
              {todos.length === 0
                ? "아직 할 일이 없어요. 위에서 추가해 보세요."
                : "해당 조건에 맞는 할 일이 없어요."}
            </div>
          ) : (
            <ul className="flex flex-col gap-1">
              {filtered.map((todo) => {
                const comments = commentsByTodoId[todo.id] ?? [];
                const isExpanded = expandedTodoId === todo.id;
                return (
                  <li
                    key={todo.id}
                    className="rounded-xl bg-[var(--card)] border border-[var(--border)] overflow-hidden"
                  >
                    <div className="group flex items-center gap-3 px-4 py-3 hover:bg-[var(--card-hover)] transition-colors">
                      <button
                        onClick={() => toggleTodo(todo.id)}
                        className="shrink-0 text-[var(--muted)] hover:text-[var(--success)] transition-colors"
                        aria-label={todo.done ? "완료 취소" : "완료"}
                      >
                        {todo.done ? (
                          <Check className="w-5 h-5 text-[var(--success)]" />
                        ) : (
                          <Circle className="w-5 h-5" />
                        )}
                      </button>
                      <span
                        className={`flex-1 text-sm ${
                          todo.done
                            ? "text-[var(--muted)] line-through"
                            : "text-[var(--foreground)]"
                        }`}
                      >
                        {todo.text}
                      </span>
                      <button
                        onClick={() => openComments(todo.id)}
                        className={`shrink-0 flex items-center gap-1 px-2 py-1 rounded-lg text-sm transition-colors ${
                          isExpanded
                            ? "bg-[var(--accent)]/15 text-[var(--accent)]"
                            : "text-[var(--muted)] hover:text-[var(--foreground)]"
                        }`}
                        aria-label="댓글"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>{comments.length}</span>
                        <ChevronRight
                          className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-90" : ""}`}
                        />
                      </button>
                      <button
                        onClick={() => removeTodo(todo.id)}
                        className="shrink-0 p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--card)] transition-colors opacity-0 group-hover:opacity-100 sm:opacity-100"
                        aria-label="삭제"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {isExpanded && (
                      <div className="border-t border-[var(--border)] px-4 py-3 bg-[var(--card)]/50">
                        <ul className="mb-3 space-y-2 max-h-40 overflow-y-auto">
                          {comments.length === 0 ? (
                            <li className="text-sm text-[var(--muted)]">아직 댓글이 없어요.</li>
                          ) : (
                            comments.map((c) => (
                              <li
                                key={c.id}
                                className="text-sm text-[var(--foreground)] py-1.5 px-3 rounded-lg bg-[var(--card)] border border-[var(--border)]"
                              >
                                {c.text}
                              </li>
                            ))
                          )}
                        </ul>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={expandedTodoId === todo.id ? commentInput : ""}
                            onChange={(e) => setCommentInput(e.target.value)}
                            onKeyDown={(e) =>
                              e.key === "Enter" && addComment(todo.id)
                            }
                            placeholder="댓글 입력..."
                            className="flex-1 px-3 py-2 rounded-lg bg-[var(--card)] border border-[var(--border)] text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                          />
                          <button
                            onClick={() => addComment(todo.id)}
                            disabled={!commentInput.trim()}
                            className="shrink-0 px-3 py-2 rounded-lg bg-[var(--accent)] text-white text-sm hover:bg-[var(--accent-hover)] disabled:opacity-50 transition-colors"
                          >
                            추가
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {todos.length > 0 && (
          <p className="text-center text-[var(--muted)] text-sm">
            남은 할 일 <span className="font-medium text-[var(--foreground)]">{activeCount}</span>개
          </p>
        )}
      </div>
    </div>
  );
}
