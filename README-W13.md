# 第13周 V4.0 RC

在现有 W13 三页面路由版上修正 W12 功能遗漏。真正的 W12 基线是 `feature/w12-context`，提交 `431d3aa1702606900d59baed2d57b8abb57348e8`；此前误写的 `dfae5355` 属于 W11。

## 结构与行为

- `/`、`/todos`、`*` 分别映射 HomePage、TodoPage、NotFoundPage；配置保留在 App.tsx，站内使用 Link / NavLink。
- 恢复 W12 的 ThemeContext.tsx、ThemeToggle.tsx、TodoItem 的 useTheme 和 CSS 变量主题。main.tsx 用 ThemeProvider 包裹 App，切换按钮位于 Routes 外的共享导航区，三个页面都可使用。
- ThemeProvider 在客户端切页时持续存在，深浅主题跨页保持。主题沿用 W12 的内存状态：整页刷新后回到默认浅色，未新增主题持久化。
- TodoPage 接管原 TodoApp 的增删切换及 localStorage `todos` 读写；TodoForm、TodoList、todo.ts 保留业务逻辑。切页后待办从存储恢复，未提交草稿清空。TodoApp 兼容导出 TodoPage。

## 运行与验证

在包含 package.json 的本目录执行：

```sh
npm ci
npx tsc --noEmit
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4175 --strictPort
```

实际预览地址以命令输出为准；4175 被占用时可换端口。preview 只读取 dist，修改源码后需重新 build。不同协议、域名或端口的 localStorage 相互隔离。

此次修正的类型检查、生产构建、原有27项测试和10组浏览器验证均通过。浏览器验证覆盖深浅切换、主题跨页与历史导航、待办增删切换、存储恢复来源、草稿卸载、刷新、404及390px手机布局。截图与原始输出位于项目外 `../evidence/theme-fix/`；这些证据无需提交到源码仓库。

生产部署使用 BrowserRouter 时，服务器需将深链接请求回退到 index.html。本次验证使用本机 Vite preview，未验证线上部署。
