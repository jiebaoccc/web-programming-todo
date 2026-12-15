import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTodo, deleteTodo, fetchTodos } from '../src/api/todos';
import { fetchStats } from '../src/api/stats';
import { request } from '../src/api/client';
afterEach(() => vi.unstubAllGlobals());
function respond(data: unknown, status = 200) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(data), { status })));
}
describe('HTTP、业务与运行时响应校验', () => {
  it('404不会由fetch拒绝，仍由response.ok归类为HTTP错误', async () => {
    respond({ error: 'missing' }, 404);
    await expect(fetchTodos('all')).rejects.toMatchObject({ kind: 'http', status: 404 });
  });
  it('HTTP200业务失败与字段结构错误分别识别', async () => {
    respond({ ok: false, error: '拒绝创建' });
    await expect(createTodo('test')).rejects.toMatchObject({ kind: 'business' });
    respond([{ id: 1, text: 'test', completed: 'false' }]);
    await expect(fetchTodos('all')).rejects.toMatchObject({ kind: 'parse' });
  });
  it('拒绝顶层非数组、重复ID与非法JSON', async () => {
    respond({ todos: [] });
    await expect(fetchTodos('all')).rejects.toMatchObject({ kind: 'parse' });
    const todo = { id: 1, text: 'test', completed: false };
    respond([todo, todo]);
    await expect(fetchTodos('all')).rejects.toMatchObject({ kind: 'parse' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>')));
    await expect(fetchTodos('all')).rejects.toMatchObject({ kind: 'parse' });
  });
  it('网络错误被分类，AbortError保持取消身份', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(request('/todos')).rejects.toMatchObject({ kind: 'network' });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('cancelled', 'AbortError')));
    await expect(request('/todos')).rejects.toMatchObject({ name: 'AbortError' });
  });
  it('DELETE204不读取JSON', async () => {
    const response = new Response(null, { status: 204 });
    const jsonSpy = vi.spyOn(response, 'json');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
    await deleteTodo(1);
    expect(jsonSpy).not.toHaveBeenCalled();
  });
  it('stats检查字段与总数关系', async () => {
    respond({ total: 4, completed: 1, active: 2 });
    await expect(fetchStats()).rejects.toMatchObject({ kind: 'parse' });
    respond({ total: 3, completed: 1, active: 2 });
    await expect(fetchStats()).resolves.toEqual({ total: 3, completed: 1, active: 2 });
  });
});
