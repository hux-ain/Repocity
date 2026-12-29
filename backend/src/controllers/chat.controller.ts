import type { Request, Response } from 'express';
import { repoParamsSchema } from '../validators/repo.validator';
import { chatBodySchema } from '../validators/chat.validator';
import { chatWithRepo } from '../services/chat.service';
import { clearChatHistory, getChatHistory, saveChatExchange } from '../services/history.service';
import { isGuestQuotaActive, refundGuestQuestion, useGuestQuestion } from '../services/guestQuota.service';

// POST /api/repos/:owner/:repo/chat
export async function postChat(req: Request, res: Response): Promise<void> {
  const { owner, repo } = repoParamsSchema.parse(req.params);
  const { message, history, selectedPath } = chatBodySchema.parse(req.body);

  // Guest: pehle ek muft sawal kaato (khatam hon to yahin 403 GUEST_LIMIT)
  const isGuest = !req.user && isGuestQuotaActive();
  const guestQuestionsLeft = isGuest ? await useGuestQuestion(req.clientIp) : null;

  let data;
  try {
    data = await chatWithRepo({ owner, repo, message, history, selectedPath });
  } catch (error) {
    if (isGuest) {
      await refundGuestQuestion(req.clientIp).catch(() => undefined);
    }
    throw error;
  }

  // Login ho to chat save karo. Save na ho sake to bhi user ko jawab mil jaye.
  if (req.user) {
    try {
      await saveChatExchange(req.user.id, owner, repo, {
        question: message,
        answer: data.answer,
        relatedFiles: data.relatedFiles,
        readFiles: data.readFiles,
      });
    } catch (error) {
      console.error('⚠️  Could not save chat history:', error instanceof Error ? error.message : error);
    }
  }

  res.json({ success: true, data: { ...data, guestQuestionsLeft } });
}

// GET /api/repos/:owner/:repo/chat/history   (sirf login)
export async function getChatHistoryHandler(req: Request, res: Response): Promise<void> {
  const { owner, repo } = repoParamsSchema.parse(req.params);
  const messages = await getChatHistory(req.user!.id, owner, repo);
  res.json({ success: true, data: messages });
}

// DELETE /api/repos/:owner/:repo/chat/history   (sirf login)
export async function clearChatHistoryHandler(req: Request, res: Response): Promise<void> {
  const { owner, repo } = repoParamsSchema.parse(req.params);
  const deleted = await clearChatHistory(req.user!.id, owner, repo);
  res.json({ success: true, data: { deleted } });
}
