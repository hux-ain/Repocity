import type { Request, Response } from 'express';
import { getRecentRepos } from '../services/history.service';
import { getUserPublicRepos, type UserRepo } from '../services/github.service';

// GET /api/me/recent   (requireAuth ke baad chalta hai)
export async function getMyRecentRepos(req: Request, res: Response): Promise<void> {
  const repos = await getRecentRepos(req.user!.id);
  res.json({ success: true, data: repos });
}

// User ki repos 5 minute memory mein rakho (har refresh par GitHub ko tang na karo)
const REPOS_CACHE_MS = 5 * 60 * 1000;
const reposCache = new Map<number, { repos: UserRepo[]; expiresAt: number }>();

// GET /api/me/repos?refresh=true   (user ki apni public GitHub repos)
export async function getMyGitHubRepos(req: Request, res: Response): Promise<void> {
  const user = req.user!;
  const refresh = req.query.refresh === 'true';
  const cached = reposCache.get(user.id);

  if (cached && !refresh && cached.expiresAt > Date.now()) {
    res.json({ success: true, data: cached.repos });
    return;
  }

  const repos = await getUserPublicRepos(user.username);
  reposCache.set(user.id, { repos, expiresAt: Date.now() + REPOS_CACHE_MS });
  res.json({ success: true, data: repos });
}
