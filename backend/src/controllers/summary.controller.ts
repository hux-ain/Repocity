import type { Request, Response } from 'express';
import { repoParamsSchema } from '../validators/repo.validator';
import { summaryQuerySchema } from '../validators/summary.validator';
import { getFileSummary } from '../services/summary.service';

export async function getSummary(req: Request, res: Response): Promise<void> {
  const { owner, repo } = repoParamsSchema.parse(req.params);
  const { path, refresh } = summaryQuerySchema.parse(req.query);

  const data = await getFileSummary(owner, repo, path, refresh);

  res.json({ success: true, data });
}