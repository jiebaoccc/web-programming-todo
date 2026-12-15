import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../dist', import.meta.url)));
const seeds = [
  { id: 1, text: '从 API 读取待办事项', completed: true },
  { id: 2, text: '验证取消、重试与快速筛选', completed: false },
  { id: 3, text: '完成部署和实验记录', completed: false },
];
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}
async function body(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (Buffer.byteLength(raw) > 8192) throw new Error('请求内容过大');
  }
  return JSON.parse(raw);
}
function validText(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 120;
}

export function createMockServer() {
  let todos = structuredClone(seeds);
  let nextId = 4;
  async function api(req, res, url) {
    if (url.pathname === '/api/stats' && req.method === 'GET') {
      const completed = todos.filter(todo => todo.completed).length;
      return json(res, 200, { total: todos.length, completed, active: todos.length - completed });
    }
    if (url.pathname === '/api/todos' && req.method === 'GET') {
      const filter = url.searchParams.get('filter') || 'all';
      if (!['all', 'active', 'completed'].includes(filter)) return json(res, 400, { ok: false, error: '无效筛选条件' });
      return json(res, 200, todos.filter(todo => filter === 'all' || todo.completed === (filter === 'completed')));
    }
    if (url.pathname === '/api/todos' && req.method === 'POST') {
      const input = await body(req);
      if (!validText(input?.text)) return json(res, 200, { ok: false, error: '任务内容须为1至120个字符' });
      const todo = { id: nextId++, text: input.text.trim(), completed: false };
      todos.push(todo);
      return json(res, 201, todo);
    }
    const match = /^\/api\/todos\/(0|[1-9]\d*)$/.exec(url.pathname);
    if (!match) return json(res, 404, { ok: false, error: '接口不存在' });
    const id = Number(match[1]);
    const index = todos.findIndex(todo => todo.id === id);
    if (index < 0) return json(res, 404, { ok: false, error: '任务不存在' });
    if (req.method === 'DELETE') {
      todos.splice(index, 1); res.writeHead(204); return res.end();
    }
    if (req.method === 'PUT') {
      const input = await body(req);
      if (input?.id !== id || !validText(input.text) || typeof input.completed !== 'boolean') {
        return json(res, 200, { ok: false, error: '任务字段不正确' });
      }
      todos[index] = { id, text: input.text.trim(), completed: input.completed };
      return json(res, 200, todos[index]);
    }
    return json(res, 405, { ok: false, error: '不支持的请求方法' });
  }
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname === '/healthz') return json(res, 200, { ok: true });
      if (url.pathname === '/api' || url.pathname.startsWith('/api/')) return await api(req, res, url);
      if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Method not allowed' });
      const path = resolve(root, '.' + decodeURIComponent(url.pathname));
      if (!path.startsWith(root + sep) && path !== root) return json(res, 403, { error: 'Forbidden' });
      let target = path;
      try {
        if (!(await stat(target)).isFile()) throw new Error('Not a file');
      } catch {
        // API和带扩展名的资源不走SPA fallback。
        if (extname(url.pathname) || !req.headers.accept?.includes('text/html')) {
          return json(res, 404, { error: 'Resource not found' });
        }
        target = resolve(root, 'index.html');
      }
      const data = await readFile(target);
      res.writeHead(200, { 'Content-Type': mime[extname(target)] || 'application/octet-stream' });
      res.end(req.method === 'HEAD' ? undefined : data);
    } catch (error) {
      const status = error instanceof SyntaxError ? 400 : 500;
      json(res, status, { ok: false, error: status === 400 ? '请求 JSON 无效' : '服务处理失败' });
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3001);
  createMockServer().listen(port, '0.0.0.0', () => console.log(`Todo V5.0: http://localhost:${port}`));
}
