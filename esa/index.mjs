import assets from './assets.generated.mjs';
import { createEdgeHandler } from './handler.mjs';
import { createKvStore } from '../server/todo-api.mjs';

let handler;
export default {
  fetch(request) {
    // The namespace is created inside the free Compute AI subscription.
    handler ??= createEdgeHandler(assets, createKvStore(new EdgeKV({ namespace: 'w15_todo_demo' })));
    return handler(request);
  },
};
