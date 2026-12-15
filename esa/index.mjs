import assets from './assets.generated.mjs';
import { createEdgeHandler } from './handler.mjs';
import { createSessionStore } from './store.mjs';

export default {
  async fetch(request) {
    // The namespace is created inside the free Compute AI subscription.
    const store = createSessionStore(new EdgeKV({ namespace: 'w15_todo_demo' }), request);
    const response = await createEdgeHandler(assets, store)(request);
    if (store.cookie) response.headers.append('Set-Cookie', store.cookie);
    return response;
  },
};
