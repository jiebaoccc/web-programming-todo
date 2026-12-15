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

## ESA 免费课堂演示部署

本项目当前主选阿里云 ESA 函数和 Pages 的免费计算 AI 套餐。使用 `esa.jsonc`，生产分支选择 `feature/w15-api-deploy`；不要选付费升级或按量付费。

1. 登录阿里云 ESA 控制台，在“函数和 Pages”开通免费套餐（如首次开通需要协议，由账号所有者确认）。
2. 在免费计算 AI 套餐下创建一个 KV namespace，名称 **`w15_todo_demo`**。不要另行开通按量付费的独立存储产品。
3. 导入本仓库，生产分支选 `feature/w15-api-deploy`，Node 构建版本22。
4. 安装 `npm ci`；构建 `npm run lint && npm run typecheck && npm test && npm run build:esa`；入口 `./esa/index.mjs`。不设置静态托管目录或全局 SPA fallback：入口自行区分页面、API和静态资源，防止 `/api/...` 变成HTML。
5. `build:esa`将真实Vite产物打包进约0.4MB的资源模块，由边缘函数返回；没有Node文件系统、监听端口或常驻进程要求。`VITE_API_URL`默认`/api`，前后端同源。
6. 构建/发布后，用控制台生成的预览链接访问。**当前官方说明默认预览 token 有效期60分钟**，没有自有域名时用于课堂现场演示，展示前重新生成；它不是长期公开作业地址。不要把预览token写入源码、Git、报告或公开日志。
7. 在线实际检查 `/todos`刷新、筛选、增删改查、`/api/todos` JSON，以及`/api/missing`与`/assets/missing.js`的404，随后记录有效时间与性能数据。

本地 `npm start` 与 ESA 共用 `server/todo-api.mjs` 的接口逻辑。本地为内存存储、重启重置；ESA 为 KV 存储，不依赖某个函数实例内存。线上发现对同一个KV键写后立即读会命中旧值，因此改为每次写入生成一个不可变快照，并通过HttpOnly Cookie保存当前访问者的版本号（24小时）。GET和stats读取同一版本，新的浏览器会话从种子数据开始；这不是跨浏览器共享的生产数据库。KV仍有最终一致性限制，新快照暂不可读时明确报错，可重试读取；不自动重试写请求。并发写入没有跨实例事务保障，本次按单人顺序演示验证。不要输入个人或敏感数据。

免费套餐当前为0元/月、每月100 Credits，额度用尽停止服务、不自动转按量付费；套餐有效期和实际剩余额度以控制台为准。未取得线上链接和验证证据前，不能将本地结果写成线上通过。

官方参考：
- 构建与入口：https://help.aliyun.com/zh/edge-security-acceleration/esa/user-guide/build-pages
- KV API：https://help.aliyun.com/zh/edge-security-acceleration/esa/user-guide/edge-storage-api
- 预览链接有效期：https://help.aliyun.com/zh/edge-security-acceleration/esa/user-guide/connect-pages-to-github
- 免费额度：https://help.aliyun.com/zh/edge-security-acceleration/esa/user-guide/functions-and-pages-billing

仓库保留的 `render.yaml` 是此前方案的备用配置，本次不要求使用Render或绑卡。

## 验证证据

课程报告、截图和原始日志放在仓库外的本周实验目录，避免个人信息公开。39项测试包含6项客户端API错误与结构校验测试、6项部署接口与路由测试；新增模拟KV保留旧缓存的回归用例；浏览器验证覆盖失败重试、竞态、重复提交、stats隔离、超时、取消、路由及主题。报告应以实际证据和最终发布版本为准。
