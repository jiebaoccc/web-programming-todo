import { initialState } from '../server/todo-api.mjs';

// A mutable KV key can return a cached old value after PUT. Each write therefore
// creates an immutable snapshot; an HttpOnly cookie selects this visitor's version.
// This is session consistency for a course demo, not multi-user transactions.
export function createSessionStore(kv, request) {
  const value = request.headers.get('Cookie')?.match(/(?:^|;\s*)w15_todo_revision=([a-f0-9]{32})(?:;|$)/)?.[1];
  return {
    cookie: undefined,
    async read() {
      if (!value) return initialState();
      const state = await kv.get('todo_' + value, { type: 'json' });
      if (!state) throw new Error('Demo snapshot is not available yet');
      return state;
    },
    async write(state) {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      const version = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
      await kv.put('todo_' + version, JSON.stringify(state));
      this.cookie = `w15_todo_revision=${version}; Path=/; Max-Age=86400; Secure; HttpOnly; SameSite=Lax`;
    },
  };
}
