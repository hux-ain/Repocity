import type { Request, Response } from 'express';
import { repoParamsSchema } from '../validators/repo.validator';
import { chatBodySchema } from '../validators/chat.validator';
import { chatWithRepo } from '../services/chat.service';

export async function postChat(req: Request, res: Response): Promise<void> {
  const { owner, repo } = repoParamsSchema.parse(req.params);
  const { message, history, selectedPath } = chatBodySchema.parse(req.body);

  const data = await chatWithRepo({ owner, repo, message, history, selectedPath });

  res.json({ success: true, data });
}
