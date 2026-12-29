import type { Request, Response } from 'express';
import { z } from 'zod';
import { env, isGitHubLoginEnabled } from '../config/env';
import {
  buildGitHubAuthorizeUrl,
  createRandomToken,
  createSession,
  deleteSession,
  exchangeCodeForToken,
  fetchGitHubProfile,
  revokeGitHubToken,
  safeEqual,
  sanitizeReturnTo,
  upsertUser,
} from '../services/auth.service';
import {
  getGuestLimit,
  getGuestQuestionsLeft,
  getGuestRepoLimit,
  getGuestRepos,
  isGuestQuotaActive,
} from '../services/guestQuota.service';
import {
  OAUTH_RETURN_COOKIE,
  OAUTH_STATE_COOKIE,
  SESSION_COOKIE,
  clearOauthOptions,
  clearSessionOptions,
  oauthCookieOptions,
  sessionCookieOptions,
} from '../utils/cookies';

// GET /api/auth/github?returnTo=/city/expressjs/express
export function startGitHubLogin(req: Request, res: Response): void {
  const state = createRandomToken();
  const returnTo = sanitizeReturnTo(req.query.returnTo);
  const authorizeUrl = buildGitHubAuthorizeUrl(state); // login band ho to yahin 503 error

  res.cookie(OAUTH_STATE_COOKIE, state, oauthCookieOptions);
  res.cookie(OAUTH_RETURN_COOKIE, returnTo, oauthCookieOptions);
  console.log(`🔑 GitHub login started (host: ${req.get('host')}, return to: ${returnTo})`);
  res.redirect(authorizeUrl);
}

const callbackQuerySchema = z.object({
  code: z.string().min(1).max(200).optional(),
  state: z.string().min(1).max(200).optional(),
  error: z.string().max(100).optional(),
});

function redirectToFrontend(res: Response, path: string, loginResult?: 'failed' | 'cancelled'): void {
  const url = new URL(path, `${env.FRONTEND_URL}/`);
  if (loginResult) url.searchParams.set('login', loginResult);
  res.redirect(url.toString());
}

// GET /api/auth/github/callback?code=...&state=...
export async function githubCallback(req: Request, res: Response): Promise<void> {
  const savedState: unknown = req.cookies?.[OAUTH_STATE_COOKIE];
  const returnTo = sanitizeReturnTo(req.cookies?.[OAUTH_RETURN_COOKIE]);

  // Yeh cookies ek hi dafa kaam aati hain
  res.clearCookie(OAUTH_STATE_COOKIE, clearOauthOptions);
  res.clearCookie(OAUTH_RETURN_COOKIE, clearOauthOptions);

  const query = callbackQuerySchema.safeParse(req.query);

  if (query.success && query.data.error === 'access_denied') {
    // user ne GitHub par "Cancel" dabaya: wapas login page (wahin se dobara ya guest chun sakta hai)
    const loginPath = returnTo === '/' ? '/login' : `/login?returnTo=${encodeURIComponent(returnTo)}`;
    redirectToFrontend(res, loginPath, 'cancelled');
    return;
  }

  // state match na kare = request hamari shuru ki hui nahi thi (CSRF)
  const code = query.success ? query.data.code : undefined;
  const state = query.success ? query.data.state : undefined;

  let problem = '';
  if (!code || !state) {
    problem = 'GitHub did not send a code/state';
  } else if (typeof savedState !== 'string') {
    problem = 'no state cookie (login was not started from this address, or the cookie expired)';
  } else if (!safeEqual(savedState, state)) {
    problem = 'state does not match (old GitHub tab or login started twice)';
  }

  if (problem || !code) {
    console.warn(`⚠️  GitHub login rejected: ${problem}`);
    console.warn(`    host: ${req.get('host')}, cookies received: ${Object.keys(req.cookies ?? {}).join(', ') || 'none'}`);
    redirectToFrontend(res, '/login', 'failed');
    return;
  }

  try {
    const accessToken = await exchangeCodeForToken(code);
    const profile = await fetchGitHubProfile(accessToken);
    await revokeGitHubToken(accessToken); // token kabhi save nahi hota

    const user = await upsertUser(profile);
    const sessionToken = await createSession(user.id);

    res.cookie(SESSION_COOKIE, sessionToken, sessionCookieOptions);
    console.log(`🔐 ${user.username} logged in`);
    redirectToFrontend(res, returnTo);
  } catch (error) {
    console.error('❌ GitHub login failed:', error instanceof Error ? error.message : error);
    redirectToFrontend(res, '/login', 'failed');
  }
}

// GET /api/auth/me
export async function getMe(req: Request, res: Response): Promise<void> {
  const showGuestQuota = !req.user && isGuestQuotaActive();

  // Guest ki ginti na mil sake (jaise table na bani ho) to bhi login chalta rahe
  let guestQuestionsLeft: number | null = null;
  let guestRepos: string[] | null = null;
  if (showGuestQuota) {
    try {
      guestQuestionsLeft = await getGuestQuestionsLeft(req.clientIp);
      guestRepos = await getGuestRepos(req.clientIp);
    } catch (error) {
      console.error('⚠️  Could not read guest quota (did you run npm run db:migrate?):', error instanceof Error ? error.message : error);
    }
  }

  res.json({
    success: true,
    data: {
      user: req.user ?? null,
      loginEnabled: isGitHubLoginEnabled,
      // Guest ke aaj ke muft sawal (login ho to null = koi ginti nahi)
      guestQuestionLimit: showGuestQuota ? getGuestLimit() : null,
      guestQuestionsLeft,
      guestRepoLimit: showGuestQuota ? getGuestRepoLimit() : null,
      guestRepos, // aaj kholi hui repos ("owner/name")
    },
  });
}

// POST /api/auth/logout
export async function logout(req: Request, res: Response): Promise<void> {
  const token: unknown = req.cookies?.[SESSION_COOKIE];

  if (typeof token === 'string' && token.length > 0) {
    await deleteSession(token);
  }

  res.clearCookie(SESSION_COOKIE, clearSessionOptions);
  res.json({ success: true, data: { loggedOut: true } });
}
