import type { Request, Response } from 'express';
import { repoParamsSchema, repoQuerySchema } from '../validators/repo.validator';
import { getRepoCity } from '../services/repo.service';

export async function getRepo(req: Request, res: Response): Promise<void> {
  const { owner, repo } = repoParamsSchema.parse(req.params);
  const { refresh } = repoQuerySchema.parse(req.query);

  const data = await getRepoCity(owner, repo, refresh);

  res.json({ success: true, data });
}