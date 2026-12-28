import { Router } from 'express';
import { getMyRecentRepos } from '../controllers/me.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);

// GET /api/me/recent   (user ke haal hi mein dekhe hue repos)
router.get('/recent', getMyRecentRepos);

export default router;
