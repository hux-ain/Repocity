import type { Request, Response } from 'express';
import { repoParamsSchema, repoQuerySchema } from '../validators/repo.validator';
import { getRepoOverview } from '../services/overview.service';

export async function getOverview(req: Request, res: Response): Promise<void> {
  const { owner, repo } = repoParamsSchema.parse(req.params);
  const { refresh } = repoQuerySchema.parse(req.query);

  const data = await getRepoOverview(owner, repo, refresh);

  res.json({ success: true, data });
}
