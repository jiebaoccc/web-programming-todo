
import type { Todo } from '../todo';
import TodoItem from './TodoItem';

export interface TodoListProps {
  todos: Todo[];
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
  pending?: Record<number, 'update' | 'delete'>;
}

export default function TodoList({
  todos,
  onToggle,
  onDelete,
  pending = {},
}: TodoListProps) {
  return (
    <ul id="todo-list">
      {todos.map(todo => (
        <TodoItem
          key={todo.id}
          todo={todo}
          pending={pending[todo.id]}
          onToggle={onToggle}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}

