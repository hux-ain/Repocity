import { Router } from 'express';
import { getMyGitHubRepos, getMyRecentRepos } from '../controllers/me.controller';
import { requireAuth } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAuth);

// GET /api/me/recent   (user ke haal hi mein dekhe hue repos)
router.get('/recent', getMyRecentRepos);

// GET /api/me/repos?refresh=true   (user ki apni public GitHub repos)
router.get('/repos', getMyGitHubRepos);

export default router;
