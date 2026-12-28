'use client';

import type { MouseEvent } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMoon, faSun } from '@fortawesome/free-solid-svg-icons';
import { switchTheme, useTheme } from '@/lib/theme';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const theme = useTheme();
  const isDark = theme === 'dark';

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    switchTheme(isDark ? 'light' : 'dark', { x: event.clientX, y: event.clientY });
  }

  return (
    <button
      onClick={handleClick}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Day mode' : 'Night mode'}
      className={`flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink-2 transition hover:scale-110 hover:text-accent ${className}`}
    >
      <FontAwesomeIcon icon={isDark ? faSun : faMoon} key={theme} className="animate-pop-in" />
    </button>
  );
}
