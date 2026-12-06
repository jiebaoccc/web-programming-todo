# 第13周 V4.0 RC

基于 jiebaoccc/web-programming-todo 的 W12 提交 dfae5355c94b0cc359306c89487d435b454c00a3 改造。

新增 HomePage、TodoPage、NotFoundPage，通过 App.tsx 配置 `/`、`/todos`、`*`，使用 BrowserRouter、NavLink 和 Link。TodoPage 接管原 TodoApp 的状态逻辑，原 TodoForm、TodoList、TodoItem、todo.ts 保持业务内容。TodoApp 兼容导出 TodoPage。

在包含 package.json 的本目录执行：

```sh
npm ci
npx tsc --noEmit
npm test
npm run build
npm run preview -- --host 127.0.0.1
```

按 preview 输出的实际地址访问。修改源码后应重新 build；preview 只展示 dist。`npm run dev` 用于开发，不代替生产预览验证。

本轮类型检查和构建通过；原有 4 个测试文件、27 项测试通过。生产预览验证覆盖导航高亮、增删切换、切页恢复、刷新、前进后退、未知路径和修改后重新构建。实际输出及页面截图见上一级 evidence。

待办持久化使用 localStorage 的 todos 键；切页时 TodoPage 会卸载，返回时重新读取存储。未提交草稿会清空。浏览器存储按源区分，不同协议、域名或端口的数据不互通。项目无主题切换或 ThemeProvider。

本目录是下载原文件后改造的源码副本，不含原仓库的 .git 历史，也未上传 GitHub。可用同级 week13.patch 应用到 W12 仓库；详细步骤见提交前操作步骤.docx。生产部署使用 BrowserRouter 时需配置服务器回退至 index.html。
