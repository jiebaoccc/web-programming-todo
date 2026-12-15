import { useTheme } from '../ThemeContext';
import type { Todo } from '../todo';

export interface TodoItemProps {
  todo: Todo;
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
  pending?: 'update' | 'delete' | undefined;
}

export default function TodoItem({ todo, onToggle, onDelete, pending }: TodoItemProps) {
  const { theme } = useTheme();

  const className = ['todo-item', todo.completed ? 'done' : '', `todo-item-${theme}`]
    .filter(Boolean)
    .join(' ');

  return (
    <li className={className}>
      <button type="button" className="todo-text" disabled={!!pending} aria-pressed={todo.completed} onClick={() => onToggle(todo.id)}>
        {todo.text}{pending === 'update' && '（更新中…）'}
      </button>

      <button
        type="button"
        className="delete-btn"
        disabled={!!pending}
        onClick={() => onDelete(todo.id)}
        aria-label={'删除待办：' + todo.text}
      >
        {pending === 'delete' ? '删除中…' : '删除'}
      </button>
    </li>
  );
}
