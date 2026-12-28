import { Router } from 'express';
import { getRepo } from '../controllers/repo.controller';
import { getSummary } from '../controllers/summary.controller';
import { postChat } from '../controllers/chat.controller';
import { getOverview } from '../controllers/overview.controller';
import { aiLimiter } from '../middlewares/rateLimit.middleware';

const router = Router();

// GET /api/repos/:owner/:repo?refresh=true
router.get('/:owner/:repo', getRepo);

// GET /api/repos/:owner/:repo/summary?path=app/Models/User.php
router.get('/:owner/:repo/summary', aiLimiter, getSummary);

// GET /api/repos/:owner/:repo/overview?refresh=true   (scope, architecture, flow, folders)
router.get('/:owner/:repo/overview', aiLimiter, getOverview);

// POST /api/repos/:owner/:repo/chat   body: { message, history, selectedPath }
router.post('/:owner/:repo/chat', aiLimiter, postChat);

export default router;
