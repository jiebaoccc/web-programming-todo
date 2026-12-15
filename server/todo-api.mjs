export const seeds = [
  { id: 1, text: '从 API 读取待办事项', completed: true },
  { id: 2, text: '验证取消、重试与快速筛选', completed: false },
  { id: 3, text: '完成部署和实验记录', completed: false },
];

export function initialState() {
  return { todos: structuredClone(seeds), nextId: 4 };
}

export function createMemoryStore() {
  let state = initialState();
  return {
    async read() { return structuredClone(state); },
    async write(value) { state = structuredClone(value); },
  };
}

export function createKvStore(kv) {
  return {
    async read() { return (await kv.get('todo-demo-v1', { type: 'json' })) ?? initialState(); },
    async write(value) { await kv.put('todo-demo-v1', JSON.stringify(value)); },
  };
}

export function json(status, value) {
  return new Response(JSON.stringify(value), {
    status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError('Missing JSON');
  const chunks = [];
  let length = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 8192) { await reader.cancel(); throw new RangeError('Body too large'); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return JSON.parse(new TextDecoder().decode(bytes));
}

function validText(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 120;
}

// This queue serializes writes in one instance; KV has no cross-instance transaction.
// This is a single-user course demo, not a concurrent multi-user data service.
export function createTodoApi(store) {
  let pending = Promise.resolve();
  async function handle(request) {
    const url = new URL(request.url);
    if (url.pathname === '/healthz') return json(200, { ok: true });
    const state = await store.read();
    const todos = state.todos;
    if (url.pathname === '/api/stats' && request.method === 'GET') {
      const completed = todos.filter(todo => todo.completed).length;
      return json(200, { total: todos.length, completed, active: todos.length - completed });
    }
    if (url.pathname === '/api/todos') {
      if (request.method === 'GET') {
        const filter = url.searchParams.get('filter') || 'all';
        if (!['all', 'active', 'completed'].includes(filter)) return json(400, { ok: false, error: '无效筛选条件' });
        return json(200, todos.filter(todo => filter === 'all' || todo.completed === (filter === 'completed')));
      }
      if (request.method === 'POST') {
        const input = await readBody(request);
        if (!validText(input?.text)) return json(200, { ok: false, error: '任务内容须为1至120个字符' });
        const todo = { id: state.nextId++, text: input.text.trim(), completed: false };
        todos.push(todo);
        await store.write(state);
        return json(201, todo);
      }
      return json(405, { ok: false, error: '不支持的请求方法' });
    }
    const match = /^\/api\/todos\/(0|[1-9]\d*)$/.exec(url.pathname);
    if (!match) return json(404, { ok: false, error: '接口不存在' });
    const id = Number(match[1]);
    const index = todos.findIndex(todo => todo.id === id);
    if (index < 0) return json(404, { ok: false, error: '任务不存在' });
    if (request.method === 'DELETE') {
      todos.splice(index, 1);
      await store.write(state);
      return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
    }
    if (request.method === 'PUT') {
      const input = await readBody(request);
      if (input?.id !== id || !validText(input.text) || typeof input.completed !== 'boolean') {
        return json(200, { ok: false, error: '任务字段不正确' });
      }
      todos[index] = { id, text: input.text.trim(), completed: input.completed };
      await store.write(state);
      return json(200, todos[index]);
    }
    return json(405, { ok: false, error: '不支持的请求方法' });
  }
  return async function api(request) {
    try {
      if (['GET', 'HEAD'].includes(request.method)) return await handle(request);
      const result = pending.then(() => handle(request));
      pending = result.catch(() => {});
      return await result;
    } catch (error) {
      const status = error instanceof SyntaxError ? 400 : error instanceof RangeError ? 413 : 500;
      return json(status, { ok: false, error: status === 400 ? '请求 JSON 无效' : status === 413 ? '请求内容过大' : '服务处理失败' });
    }
  };
}
