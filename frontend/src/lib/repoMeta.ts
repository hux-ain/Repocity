// Repo cards ke liye chhote helpers

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  PHP: '#4f5d95',
  Python: '#3572a5',
  Java: '#b07219',
  'C#': '#178600',
  'C++': '#f34b7d',
  C: '#555555',
  Go: '#00add8',
  Rust: '#dea584',
  Ruby: '#701516',
  Kotlin: '#a97bff',
  Swift: '#f05138',
  Dart: '#00b4ab',
  HTML: '#e34c26',
  CSS: '#563d7c',
  SCSS: '#c6538c',
  Vue: '#41b883',
  Blade: '#f7523f',
  Shell: '#89e051',
  'Jupyter Notebook': '#da5b0b',
};

export function languageColor(language: string | null): string {
  return (language && LANGUAGE_COLORS[language]) || '#8b949e';
}

// "3 days ago" jaisa likha hua waqt
export function timeAgo(isoDate: string | null): string {
  if (!isoDate) return '';
  const seconds = Math.max(0, (Date.now() - new Date(isoDate).getTime()) / 1000);

  const units: [number, string][] = [
    [365 * 24 * 3600, 'year'],
    [30 * 24 * 3600, 'month'],
    [7 * 24 * 3600, 'week'],
    [24 * 3600, 'day'],
    [3600, 'hour'],
    [60, 'minute'],
  ];

  for (const [size, name] of units) {
    const value = Math.floor(seconds / size);
    if (value >= 1) return `${value} ${name}${value > 1 ? 's' : ''} ago`;
  }
  return 'just now';
}
