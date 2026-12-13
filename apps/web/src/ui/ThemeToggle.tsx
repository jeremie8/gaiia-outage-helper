import { useState } from 'react';
import { Button } from './index.js';

type Theme = 'system' | 'light' | 'dark';
function readTheme(): Theme {
  try {
    const saved = localStorage.getItem('theme');
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  } catch {
    return 'system';
  }
}
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(readTheme);
  function cycle() {
    const next = theme === 'system' ? 'light' : theme === 'light' ? 'dark' : 'system';
    setTheme(next);
    if (next === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {
      /* Storage may be unavailable. */
    }
  }
  return (
    <Button onClick={cycle} aria-label={`Theme: ${theme}. Change theme`}>
      <span aria-hidden="true">◐</span> <span className="capitalize">{theme}</span>
    </Button>
  );
}
