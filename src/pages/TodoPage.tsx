import { useSearchParams } from 'react-router-dom';
import TodoForm from '../components/TodoForm';
import TodoList from '../components/TodoList';
import { useTodos } from '../hooks/useTodos';
import { useStats } from '../hooks/useStats';
import type { Filter } from '../api/todos';

export default function TodoPage() {
  const [params, setParams] = useSearchParams();
  const rawFilter = params.get('filter');
  const filter: Filter = rawFilter === 'active' || rawFilter === 'completed' ? rawFilter : 'all';
  const stats = useStats();
  const tasks = useTodos(filter, stats.retry);
  const todos = tasks.data ?? [];
  function change(id: number, action: 'update' | 'delete') {
    const todo = todos.find(item => item.id === id);
    if (todo) void tasks.change(todo, action);
  }
  return (
    <main>
      <p className="eyebrow">V5.0 · HTTP API</p>
      <h1>我的待办事项</h1>
      <StatsPanel stats={stats} />
      <section aria-label="任务列表" aria-busy={tasks.loading}>
        <h2>任务列表</h2>
        <TodoForm onAdd={tasks.add} submitting={tasks.submitting} />
        <p id="todo-feedback" role="status">{tasks.feedback}</p>
        <div className="filter-bar" role="group" aria-label="筛选任务">
          {(['all', 'active', 'completed'] as const).map((value, index) => (
            <button key={value} aria-pressed={filter === value}
              onClick={() => setParams(value === 'all' ? {} : { filter: value })}>
              {['全部', '未完成', '已完成'][index]}
            </button>
          ))}
        </div>
        {tasks.loading && <p role="status">任务加载中…</p>}
        {tasks.error && <p role="alert">{tasks.error} <button onClick={tasks.retry}>重试列表</button></p>}
        {!tasks.loading && !tasks.error && todos.length === 0 && <p>当前没有待办事项。</p>}
        <TodoList todos={todos} pending={tasks.pending}
          onToggle={id => change(id, 'update')} onDelete={id => change(id, 'delete')} />
      </section>
    </main>
  );
}

function StatsPanel({ stats }: { stats: ReturnType<typeof useStats> }) {
  return (
    <section aria-label="任务统计" className="stats-panel" aria-busy={stats.loading}>
        <h2>任务概览</h2>
        {stats.loading && <p role="status">统计加载中…</p>}
        {stats.error && <p role="alert">{stats.error} <button onClick={stats.retry}>重试统计</button></p>}
        {stats.data && <p>全部 {stats.data.total} · 未完成 {stats.data.active} · 已完成 {stats.data.completed}</p>}
      </section>
  );
}
