import { Router } from 'express';
import { getRepo } from '../controllers/repo.controller';
import { getSummary } from '../controllers/summary.controller';
import { clearChatHistoryHandler, getChatHistoryHandler, postChat } from '../controllers/chat.controller';
import { getOverview } from '../controllers/overview.controller';
import { getDiagrams } from '../controllers/diagram.controller';
import { aiLimiter } from '../middlewares/rateLimit.middleware';
import { guestRepoGate, requireAuth } from '../middlewares/auth.middleware';

const router = Router();

// Guest: din mein sirf 2 alag repos (har repo route par check)
router.use('/:owner/:repo', guestRepoGate);

// GET /api/repos/:owner/:repo?refresh=true
router.get('/:owner/:repo', getRepo);

// GET /api/repos/:owner/:repo/summary?path=app/Models/User.php
router.get('/:owner/:repo/summary', aiLimiter, getSummary);

// GET /api/repos/:owner/:repo/overview?refresh=true   (scope, architecture, flow, folders)
router.get('/:owner/:repo/overview', aiLimiter, getOverview);

// GET /api/repos/:owner/:repo/diagrams?refresh=true   (UML: use case, class, activity, sequence)
router.get('/:owner/:repo/diagrams', aiLimiter, getDiagrams);

// POST /api/repos/:owner/:repo/chat   body: { message, history, selectedPath }
router.post('/:owner/:repo/chat', aiLimiter, postChat);

// Saved chat (sirf login ke baad)
router.get('/:owner/:repo/chat/history', requireAuth, getChatHistoryHandler);
router.delete('/:owner/:repo/chat/history', requireAuth, clearChatHistoryHandler);

export default router;
