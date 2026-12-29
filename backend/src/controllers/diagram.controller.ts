import type { Request, Response } from 'express';
import { repoParamsSchema, repoQuerySchema } from '../validators/repo.validator';
import { getRepoDiagrams } from '../services/diagram.service';

// GET /api/repos/:owner/:repo/diagrams?refresh=true
export async function getDiagrams(req: Request, res: Response): Promise<void> {
  const { owner, repo } = repoParamsSchema.parse(req.params);
  const { refresh } = repoQuerySchema.parse(req.query);

  const data = await getRepoDiagrams(owner, repo, refresh);

  res.json({ success: true, data });
}
