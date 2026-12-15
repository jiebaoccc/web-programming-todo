import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { createTodoApi, createMemoryStore } from './todo-api.mjs';

const root = resolve(fileURLToPath(new URL('../dist', import.meta.url)));
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}
export function createMockServer() {
  const api = createTodoApi(createMemoryStore());
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname === '/healthz' || url.pathname === '/api' || url.pathname.startsWith('/api/')) {
        const hasBody = !['GET', 'HEAD'].includes(req.method);
        const request = new Request(url, {
          method: req.method, headers: req.headers,
          ...(hasBody ? { body: Readable.toWeb(req), duplex: 'half' } : {}),
        });
        const response = await api(request);
        res.writeHead(response.status, Object.fromEntries(response.headers));
        return res.end(Buffer.from(await response.arrayBuffer()));
      }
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
