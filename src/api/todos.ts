import { isTodo, type Todo } from '../todo';
import { ApiError, readJson, request } from './client';
export type Filter = 'all' | 'active' | 'completed';
function validateTodo(value: unknown): Todo {
  if (!isTodo(value) || value.text.length > 120) throw new ApiError('parse', '任务字段结构不正确。');
  return value;
}
export async function fetchTodos(filter: Filter, signal?: AbortSignal): Promise<Todo[]> {
  const data = await readJson(await request(`/todos?filter=${filter}`, { signal }));
  if (!Array.isArray(data)) throw new ApiError('parse', '任务列表不是数组。');
  const todos = data.map(validateTodo);
  if (new Set(todos.map(todo => todo.id)).size !== todos.length) throw new ApiError('parse', '任务 ID 重复。');
  return todos;
}
export async function createTodo(text: string): Promise<Todo> {
  return validateTodo(await readJson(await request('/todos', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }),
  })));
}
export async function updateTodo(todo: Todo): Promise<Todo> {
  return validateTodo(await readJson(await request(`/todos/${todo.id}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(todo),
  })));
}
export async function deleteTodo(id: number): Promise<void> {
  await request(`/todos/${id}`, { method: 'DELETE' });
  // DELETE 204 无响应体，不调用 json()。
}
