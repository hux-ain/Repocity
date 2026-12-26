const GITHUB_NAME = /^[A-Za-z0-9._-]+$/;

// "laravel/laravel" ya "https://github.com/laravel/laravel" dono chalenge
export function parseRepoInput(input: string): { owner: string; repo: string } | null {
  let value = input.trim();
  if (!value) return null;

  value = value.replace(/^https?:\/\//i, '').replace(/^www\./i, '');

  if (value.toLowerCase().startsWith('github.com/')) {
    value = value.slice('github.com/'.length);
  }

  const [owner, rawRepo] = value.split('/');
  const repo = rawRepo?.replace(/\.git$/i, '');

  if (!owner || !repo) return null;
  if (!GITHUB_NAME.test(owner) || !GITHUB_NAME.test(repo)) return null;

  return { owner, repo };
}