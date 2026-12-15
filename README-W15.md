# Web 编程 W15：Todo V5.0

基于 main `ab16321` 增量实现，保留路由、主题、添加/完成切换/删除和120字符限制。数据源改为真实HTTP Mock服务。Node.js >=22。

## 本地开发

在本目录运行：

```sh
npm ci
npm run dev:api
```

另开终端，在同一目录运行 `npm run dev`，访问终端显示的Vite地址，默认 http://localhost:5173/todos 。开发服务器把 `/api` 转到 http://127.0.0.1:3001 。

## 检查与生产运行

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

访问 http://localhost:3001/todos 。`npm start`使用Node提供dist与API，是生产方式。Vite preview仅预览静态产物，不作为本项目线上API服务器。

## API约定

- GET `/api/todos?filter=all|active|completed` → Todo数组。
- POST `/api/todos`，JSON `{text}` → 201与新任务。
- PUT `/api/todos/:id`，JSON完整 `{id,text,completed}` → 更新后任务。
- DELETE `/api/todos/:id` → 204，无JSON。
- GET `/api/stats` → `{total,completed,active}`。
- Todo沿用数字id、字符串text、布尔completed。HTTP200业务失败约定为 `{ok:false,error:string}`；缺失任务/接口为404。输入须trim后1至120字符。

## 请求管理

`src/api/`负责HTTP、JSON和运行时字段检查；`useRemote`为每次调用分别建立状态与Effect；`useTodos`和`useStats`互相独立。读取超时8秒，清理取消旧请求并阻止旧结果写回。筛选条件写入URL。POST同步锁防重；PUT/DELETE按行互斥，其他行仍可操作。写操作不自动重试，abort不代表服务端回滚。

## Render部署

1. 将本周代码推送到 `feature/w15-api-deploy`。
2. 在 https://dashboard.render.com/ 注册、登录并授权GitHub访问本仓库。
3. New → Web Service，选此仓库及本周分支；运行环境Node，实例Free。
4. Build Command：`npm ci && npm run lint && npm run typecheck && npm run build`。
5. Start Command：`npm start`；环境变量 `VITE_API_URL=/api`，`NODE_VERSION=22`；Health Check `/healthz`。仓库内有等价 `render.yaml`。
6. 部署成功后记录实际生成的 `https://…onrender.com`，访问 `/todos`并刷新，再访问`/api/todos`，应分别为网页和JSON；`/assets/missing.js`应404。

仅前端导航走index.html；API及静态资源独立分流。VITE_API_URL构建时注入，开发proxy不随dist发布；生产由同一Node服务提供/api，无需跨域。修改VITE变量后重新构建。

Mock以固定种子初始化、内存保存，服务休眠/重启/部署后重置；用于课程演示。免费服务闲置会休眠，再访问有冷启动，测量时记录是否已唤醒。不包含数据库或长期持久化。

## 验证证据

课程报告、截图和原始日志放在仓库外的本周实验目录，避免个人信息公开。33项单元测试包含6项API错误与结构校验测试；浏览器验证覆盖失败重试、竞态、重复提交、stats隔离、超时、取消、路由及主题。报告应以实际证据和最终发布版本为准。
