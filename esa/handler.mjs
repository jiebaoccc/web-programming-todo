import { createTodoApi, json } from '../server/todo-api.mjs';

export function createEdgeHandler(assets, store) {
  const api = createTodoApi(store);
  return async function fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/healthz' || url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      return api(request);
    }
    if (!['GET', 'HEAD'].includes(request.method)) return json(405, { error: 'Method not allowed' });
    let path;
    try { path = decodeURIComponent(url.pathname); } catch { return json(400, { error: 'Invalid path' }); }
    const asset = Object.hasOwn(assets, path) ? assets[path] : undefined;
    const navigation = request.headers.get('Accept')?.includes('text/html') && !/\.[^/]+$/.test(path);
    const file = asset ?? (navigation ? assets['/index.html'] : undefined);
    if (!file) return json(404, { error: 'Resource not found' });
    const bytes = request.method === 'HEAD' ? null : Uint8Array.from(atob(file.data), char => char.charCodeAt(0));
    return new Response(bytes, { headers: { 'Content-Type': file.type, 'Cache-Control': 'no-cache' } });
  };
}
