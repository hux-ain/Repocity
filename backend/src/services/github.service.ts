import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import type { RepoInfo } from '../types/repo.types';

const GITHUB_API = 'https://api.github.com';
const REQUEST_TIMEOUT_MS = 15_000;

interface GitHubRepoResponse {
  name: string;
  owner: { login: string };
  default_branch: string;
  description: string | null;
  stargazers_count: number;
  private: boolean;
}

export interface GitHubTreeItem {
  path: string;
  mode: string;
  type: 'blob' | 'tree' | 'commit';
  sha: string;
  size?: number;
}

export interface GitHubTreeResponse {
  sha: string;
  tree: GitHubTreeItem[];
  truncated: boolean;
}

async function githubRequest(path: string, accept = 'application/vnd.github+json'): Promise<Response> {
  let response: Response;

  try {
    response = await fetch(`${GITHUB_API}${path}`, {
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: accept,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'RepoCity-API',
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new AppError('Could not reach GitHub. Please try again.', 502);
  }

  if (response.status === 404) {
    throw new AppError('Not found on GitHub. Check the owner/repo name (only public repos are supported).', 404);
  }

  if (response.status === 401) {
    throw new AppError('GitHub token is invalid or expired. Check GITHUB_TOKEN in .env', 500);
  }

  if (response.status === 403 || response.status === 429) {
    const remaining = response.headers.get('x-ratelimit-remaining');
    if (response.status === 429 || remaining === '0') {
      throw new AppError('GitHub rate limit reached. Please try again later.', 429);
    }
    throw new AppError('GitHub denied access to this repository.', 403);
  }

  if (!response.ok) {
    throw new AppError(`GitHub API error (${response.status})`, 502);
  }

  return response;
}

async function githubFetch<T>(path: string): Promise<T> {
  const response = await githubRequest(path);
  return (await response.json()) as T;
}

export async function getRepoInfo(owner: string, repo: string): Promise<RepoInfo> {
  const data = await githubFetch<GitHubRepoResponse>(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
  );

  if (data.private) {
    throw new AppError('Private repositories are not supported yet.', 403);
  }

  return {
    owner: data.owner.login,
    name: data.name,
    defaultBranch: data.default_branch,
    description: data.description,
    stars: data.stargazers_count,
  };
}

export async function getRepoTree(owner: string, repo: string, branch: string): Promise<GitHubTreeResponse> {
  return githubFetch<GitHubTreeResponse>(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`
  );
}

// File ka asal code (sha se, taake bilkul wahi version mile jo tree mein hai)
export async function getFileContent(owner: string, repo: string, sha: string): Promise<string> {
  const response = await githubRequest(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/blobs/${encodeURIComponent(sha)}`,
    'application/vnd.github.raw+json'
  );
  return response.text();
}
/* ---------- User ki public repos (login ke baad home page par) ---------- */

interface GitHubUserRepoResponse {
  name: string;
  owner: { login: string };
  description: string | null;
  language: string | null;
  stargazers_count: number;
  fork: boolean;
  private: boolean;
  archived: boolean;
  pushed_at: string | null;
}

export interface UserRepo {
  owner: string;
  name: string;
  description: string | null;
  language: string | null;
  stars: number;
  fork: boolean;
  archived: boolean;
  pushedAt: string | null;
}

const MAX_USER_REPOS = 100;

// Sirf public repos (yeh endpoint private repos deta hi nahi), sab se nayi pehle
export async function getUserPublicRepos(username: string): Promise<UserRepo[]> {
  const data = await githubFetch<GitHubUserRepoResponse[]>(
    `/users/${encodeURIComponent(username)}/repos?type=owner&sort=pushed&per_page=${MAX_USER_REPOS}`
  );

  return data
    .filter((repo) => !repo.private)
    .map((repo) => ({
      owner: repo.owner.login,
      name: repo.name,
      description: repo.description,
      language: repo.language,
      stars: repo.stargazers_count,
      fork: repo.fork,
      archived: repo.archived,
      pushedAt: repo.pushed_at,
    }));
}
