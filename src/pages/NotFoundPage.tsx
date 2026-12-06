import { Link, useLocation } from 'react-router-dom';

export default function NotFoundPage() {
  const { pathname } = useLocation();
  return (
    <main>
      <p className="eyebrow">404</p>
      <h1>页面未找到</h1>
      <p>路径 <code>{pathname}</code> 没有对应的页面。</p>
      <Link className="action-link" to="/">返回首页</Link>
    </main>
  );
}
