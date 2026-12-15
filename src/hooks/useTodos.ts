import { useCallback, useEffect, useRef, useState } from 'react';
import { createTodo, deleteTodo, fetchTodos, updateTodo, type Filter } from '../api/todos';
import { errorMessage } from '../api/client';
import type { Todo } from '../todo';
import { useRemote } from './useRemote';
export function useTodos(filter: Filter, onChanged: () => void) {
  const load = useCallback((signal: AbortSignal) => fetchTodos(filter, signal), [filter]);
  const remote = useRemote(load);
  const [submitting, setSubmitting] = useState(false);
  const [pending, setPending] = useState<Record<number, 'update' | 'delete'>>({});
  const [feedback, setFeedback] = useState('');
  const locks = useRef(new Set<number | 'create'>());
  const alive = useRef(false);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  async function perform(key: number | 'create', action: () => Promise<unknown>) {
    if (locks.current.has(key)) return false;
    locks.current.add(key); // 同步上锁，覆盖同一渲染周期的连续提交。
    setFeedback('');
    try {
      await action();
      if (alive.current) { remote.retry(); onChanged(); }
      return true;
    } catch (error: unknown) {
      if (alive.current) setFeedback(errorMessage(error));
      return false;
    } finally { locks.current.delete(key); }
  }
  async function add(text: string): Promise<boolean> {
    if (locks.current.has('create')) return false;
    const trimmed = text.trim();
    if (!trimmed || trimmed.length > 120) {
      setFeedback('请输入1至120个字符的待办事项。'); return false;
    }
    setSubmitting(true);
    const success = await perform('create', () => createTodo(trimmed));
    if (alive.current) setSubmitting(false);
    return success;
  }
  async function change(todo: Todo, action: 'update' | 'delete') {
    if (locks.current.has(todo.id)) return;
    setPending(previous => ({ ...previous, [todo.id]: action }));
    await perform(todo.id, () => action === 'delete'
      ? deleteTodo(todo.id) : updateTodo({ ...todo, completed: !todo.completed }));
    if (alive.current) setPending(previous => {
      const next = { ...previous }; delete next[todo.id]; return next;
    });
  }
  return { ...remote, submitting, pending, feedback, add, change };
}
