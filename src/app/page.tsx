"use client";

import { useState } from "react";
import {
  Check,
  Circle,
  Plus,
  Trash2,
  ListTodo,
  ChevronDown,
} from "lucide-react";

type TodoItem = {
  id: string;
  text: string;
  done: boolean;
};

export default function Home() {
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [input, setInput] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");

  const addTodo = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    setTodos((prev) => [
      ...prev,
      { id: crypto.randomUUID(), text: trimmed, done: false },
    ]);
    setInput("");
  };

  const toggleTodo = (id: string) => {
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  const removeTodo = (id: string) => {
    setTodos((prev) => prev.filter((t) => t.id !== id));
  };

  const filtered =
    filter === "active"
      ? todos.filter((t) => !t.done)
      : filter === "completed"
        ? todos.filter((t) => t.done)
        : todos;

  const activeCount = todos.filter((t) => !t.done).length;

  return (
    <div className="min-h-screen flex flex-col items-center py-12 px-4">
      <div className="w-full max-w-lg flex flex-col gap-8">
        {/* 헤더 */}
        <header className="flex flex-col items-center gap-3">
          <div className="flex items-center gap-2 text-[var(--accent)]">
            <ListTodo className="w-8 h-8" strokeWidth={1.8} />
            <h1 className="text-2xl font-semibold tracking-tight">My Todo</h1>
          </div>
          <p className="text-[var(--muted)] text-sm">
            해야 할 일을 추가하고 완료해 보세요
          </p>
        </header>

        {/* 입력 */}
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
            className="flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-colors shrink-0"
            aria-label="추가"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline text-sm font-medium">추가</span>
          </button>
        </div>

        {/* 필터 */}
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

        {/* 목록 */}
        <section className="flex flex-col gap-1">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-[var(--muted)] text-sm rounded-xl border border-dashed border-[var(--border)]">
              {todos.length === 0
                ? "아직 할 일이 없어요. 위에서 추가해 보세요."
                : "해당 조건에 맞는 할 일이 없어요."}
            </div>
          ) : (
            <ul className="flex flex-col gap-1">
              {filtered.map((todo) => (
                <li
                  key={todo.id}
                  className="group flex items-center gap-3 px-4 py-3 rounded-xl bg-[var(--card)] border border-[var(--border)] hover:bg-[var(--card-hover)] transition-colors"
                >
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
                    onClick={() => removeTodo(todo.id)}
                    className="shrink-0 p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--danger)] hover:bg-[var(--card)] transition-colors opacity-0 group-hover:opacity-100 sm:opacity-100"
                    aria-label="삭제"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 카운트 */}
        {todos.length > 0 && (
          <p className="text-center text-[var(--muted)] text-sm">
            남은 할 일 <span className="font-medium text-[var(--foreground)]">{activeCount}</span>개
          </p>
        )}
      </div>
    </div>
  );
}
