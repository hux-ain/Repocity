const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f7df1e',
  PHP: '#8b5cf6',
  Python: '#3fb950',
  Java: '#f97316',
  Kotlin: '#a855f7',
  Go: '#22d3ee',
  Rust: '#dea584',
  Ruby: '#ef4444',
  'C#': '#16a34a',
  'C++': '#f472b6',
  C: '#94a3b8',
  Swift: '#fb923c',
  Dart: '#38bdf8',
  Vue: '#42b883',
  Svelte: '#ff3e00',
  HTML: '#e34c26',
  CSS: '#2dd4bf',
  JSON: '#fbbf24',
  Markdown: '#e5e7eb',
  YAML: '#f87171',
  SQL: '#60a5fa',
  Shell: '#4ade80',
  Other: '#6b7280',
};

export function getLanguageColor(language: string): string {
  return LANGUAGE_COLORS[language] ?? LANGUAGE_COLORS.Other;
}