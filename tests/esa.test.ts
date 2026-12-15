import { describe, expect, it } from 'vitest';
// @ts-expect-error The deployed edge runtime uses native JavaScript modules.
import { createTodoApi, createMemoryStore, createKvStore } from '../server/todo-api.mjs';
// @ts-expect-error The deployed edge runtime uses native JavaScript modules.
import { createEdgeHandler } from '../esa/handler.mjs';

function request(path: string, method = 'GET', body?: unknown) {
  return new Request('https://demo.example' + path, {
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }),
  });
}

describe('deployed API and routing', () => {
  it('creates, reads, filters, updates, counts and deletes through the actual handler', async () => {
    const api = createTodoApi(createMemoryStore());
    const created = await api(request('/api/todos', 'POST', { text: '  演示任务  ' }));
    expect(created.status).toBe(201);
    const todo = await created.json();
    expect(todo).toEqual({ id: 4, text: '演示任务', completed: false });
    const updated = await api(request('/api/todos/4', 'PUT', { ...todo, completed: true }));
    expect(updated.status).toBe(200);
    expect(await (await api(request('/api/todos?filter=completed'))).json()).toHaveLength(2);
    expect(await (await api(request('/api/stats'))).json()).toEqual({ total: 4, completed: 2, active: 2 });
    const deleted = await api(request('/api/todos/4', 'DELETE'));
    expect(deleted.status).toBe(204);
    expect(await deleted.text()).toBe('');
    expect(await (await api(request('/api/todos'))).json()).toHaveLength(3);
  });

  it('reads persisted KV data after constructing a new instance', async () => {
    let stored: string | undefined;
    const kv = {
      async get() { return stored === undefined ? undefined : JSON.parse(stored); },
      async put(_key: string, value: string) { stored = value; },
    };
    await createTodoApi(createKvStore(kv))(request('/api/todos', 'POST', { text: '跨实例读取' }));
    const newInstance = createTodoApi(createKvStore(kv));
    const todos = await (await newInstance(request('/api/todos'))).json();
    expect(todos.at(-1).text).toBe('跨实例读取');
    const next = await (await newInstance(request('/api/todos', 'POST', { text: '下一个' }))).json();
    expect(next.id).toBe(5);
  });

  it('preserves business failures, rejects malformed/oversized JSON and invalid filters', async () => {
    const api = createTodoApi(createMemoryStore());
    const business = await api(request('/api/todos', 'POST', { text: ' ' }));
    expect(business.status).toBe(200);
    expect((await business.json()).ok).toBe(false);
    expect((await api(new Request('https://demo.example/api/todos', { method: 'POST', body: '{' }))).status).toBe(400);
    expect((await api(request('/api/todos', 'POST', { text: 'a'.repeat(9000) }))).status).toBe(413);
    expect((await api(request('/api/todos?filter=invalid'))).status).toBe(400);
  });

  it('reports storage failure and never reports a failed write as success', async () => {
    const memory = createMemoryStore();
    const api = createTodoApi({ read: memory.read, async write() { throw new Error('KV unavailable'); } });
    expect((await api(request('/api/todos', 'POST', { text: '不能假成功' }))).status).toBe(500);
    expect(await (await api(request('/api/todos'))).json()).toHaveLength(3);
  });

  it('separates API and missing assets from SPA navigation, including HEAD', async () => {
    const assets = {
      '/index.html': { type: 'text/html; charset=utf-8', data: btoa('<main>Todo</main>') },
      '/assets/app.js': { type: 'text/javascript', data: btoa('console.log(1)') },
    };
    const fetch = createEdgeHandler(assets, createMemoryStore());
    const nav = (path: string) => new Request('https://demo.example' + path, { headers: { Accept: 'text/html' } });
    expect(await (await fetch(nav('/todos'))).text()).toContain('<main>Todo</main>');
    expect((await fetch(nav('/api/missing'))).status).toBe(404);
    expect((await fetch(nav('/assets/missing.js'))).status).toBe(404);
    expect((await fetch(nav('/api/todos'))).headers.get('Content-Type')).toContain('application/json');
    const asset = await fetch(request('/assets/app.js', 'HEAD'));
    expect(asset.status).toBe(200);
    expect(await asset.text()).toBe('');
    expect((await fetch(request('/todos', 'POST'))).status).toBe(405);
  });
});
