import { Link } from 'react-router-dom';

export default function HomePage() {
  return (
    <main>
      <p className="eyebrow">V5.0</p>
      <h1>我的待办空间</h1>
      <p>记录任务，专注当下。待办事项通过 API 保存。切换页面后可继续处理。</p>
      <p>课程演示使用模拟服务，服务重启后恢复初始任务。</p>
      <Link className="action-link" to="/todos">进入待办事项</Link>
    </main>
  );
}
