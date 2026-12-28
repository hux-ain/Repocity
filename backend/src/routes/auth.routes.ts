import { Router } from 'express';
import { getMe, githubCallback, logout, startGitHubLogin } from '../controllers/auth.controller';

const router = Router();

// GET /api/auth/github?returnTo=/city/owner/repo   (GitHub ke login page par bhejta hai)
router.get('/github', startGitHubLogin);

// GET /api/auth/github/callback   (GitHub yahan wapas bhejta hai)
router.get('/github/callback', githubCallback);

// GET /api/auth/me   (main kaun hun?)
router.get('/me', getMe);

// POST /api/auth/logout
router.post('/logout', logout);

export default router;
