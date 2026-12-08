
import { createRoot } from 'react-dom/client';
import App from './App';
import { ThemeProvider } from './ThemeContext';
import './style.css';

const root = document.getElementById('root');

if (!root) {
  throw new Error('找不到 React 根节点');
}

createRoot(root).render(
  <ThemeProvider>
    <App />
  </ThemeProvider>,
);

