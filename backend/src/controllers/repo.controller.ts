import type { Request, Response } from 'express';
import { repoParamsSchema, repoQuerySchema } from '../validators/repo.validator';
import { getRepoCity } from '../services/repo.service';
import { recordRepoVisit } from '../services/history.service';
import { isGuestQuotaActive, recordGuestRepo } from '../services/guestQuota.service';

export async function getRepo(req: Request, res: Response): Promise<void> {
  const { owner, repo } = repoParamsSchema.parse(req.params);
  const { refresh } = repoQuerySchema.parse(req.query);

  const data = await getRepoCity(owner, repo, refresh);

  // Login ho to "Recent cities" mein daal do (fail ho to shehar phir bhi dikhe)
  if (req.user) {
    try {
      await recordRepoVisit(req.user.id, data.owner, data.name);
    } catch (error) {
      console.error('⚠️  Could not save recent repo:', error instanceof Error ? error.message : error);
    }
  }

  // Guest: repo khul gayi to aaj ki ginti mein shamil
  if (!req.user && isGuestQuotaActive()) {
    await recordGuestRepo(req.clientIp, data.owner, data.name);
  }

  res.json({ success: true, data });
}
