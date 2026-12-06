import { Link } from 'react-router-dom';

export default function HomePage() {
  return (
    <main>
      <p className="eyebrow">V4.0 RC</p>
      <h1>我的待办空间</h1>
      <p>记录任务，专注当下。待办事项会保存在当前浏览器中。切换页面后可继续处理。</p>
      <Link className="action-link" to="/todos">进入待办事项</Link>
    </main>
  );
}
