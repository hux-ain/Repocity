import { Router } from 'express';
import { getRepo } from '../controllers/repo.controller';
import { getSummary } from '../controllers/summary.controller';
import { aiLimiter } from '../middlewares/rateLimit.middleware';

const router = Router();

// GET /api/repos/:owner/:repo?refresh=true
router.get('/:owner/:repo', getRepo);

// GET /api/repos/:owner/:repo/summary?path=app/Models/User.php
router.get('/:owner/:repo/summary', aiLimiter, getSummary);

export default router;