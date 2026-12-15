
import { useRef, useState, type FormEvent } from 'react';

interface TodoFormProps {
  onAdd: (text: string) => boolean | Promise<boolean>;
  submitting?: boolean;
}

export default function TodoForm({ onAdd, submitting = false }: TodoFormProps) {
  const [text, setText] = useState('');
  const busy = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy.current || submitting) return;
    busy.current = true;
    try {
      if (await onAdd(text)) setText('');
    } finally { busy.current = false; }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="text"
        value={text}
        onChange={event => setText(event.target.value)}
        placeholder="输入待办事项"
        aria-label="输入待办事项"
        disabled={submitting}
        maxLength={120}
      />

      <button type="submit" disabled={submitting}>{submitting ? '添加中…' : '添加'}</button>
    </form>
  );
}

