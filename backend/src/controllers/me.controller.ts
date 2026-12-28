import type { Request, Response } from 'express';
import { getRecentRepos } from '../services/history.service';

// GET /api/me/recent   (requireAuth ke baad chalta hai)
export async function getMyRecentRepos(req: Request, res: Response): Promise<void> {
  const repos = await getRecentRepos(req.user!.id);
  res.json({ success: true, data: repos });
}
