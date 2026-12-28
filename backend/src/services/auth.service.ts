import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { sql } from '../config/db';
import { env, isGitHubLoginEnabled } from '../config/env';
import { AppError } from '../utils/AppError';
import { SESSION_MAX_AGE_MS } from '../utils/cookies';
import type { AuthUser, GitHubProfile } from '../types/auth.types';

const GITHUB_TIMEOUT_MS = 10_000;

/* ---------- Chhote helpers ---------- */

export function createRandomToken(): string {
  return randomBytes(32).toString('base64url');
}

// Database mein token ki jagah sirf us ka hash jata hai.
// DB leak ho jaye to bhi koi in hashes se login nahi kar sakta.
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

// Dono strings ko barabar waqt mein compare karo (timing attack se bachao)
export function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  return bufferA.length === bufferB.length && timingSafeEqual(bufferA, bufferB);
}

// Login ke baad sirf apni hi website ke andar wapas bhejo (open redirect se bachao)
export function sanitizeReturnTo(value: unknown): string {
  if (typeof value !== 'string') return '/';
  if (value.length > 300) return '/';
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/';
  if (!/^[\w\-./?=&%~+]*$/.test(value)) return '/';
  return value;
}

function getClientCredentials(): { clientId: string; clientSecret: string } {
  if (!isGitHubLoginEnabled || !env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    throw new AppError('GitHub login is not configured on the server', 503);
  }
  return { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET };
}

/* ---------- GitHub OAuth ---------- */

export function buildGitHubAuthorizeUrl(state: string): string {
  const { clientId } = getClientCredentials();

  const url = new URL('https://github.com/login/oauth/authorize');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', env.GITHUB_CALLBACK_URL);
  url.searchParams.set('state', state);
  url.searchParams.set('allow_signup', 'true');
  // Koi scope nahi = sirf public profile padhne ki ijazat (sab se kam haq)
  return url.toString();
}

const tokenResponseSchema = z.union([
  z.object({ access_token: z.string().min(1) }),
  z.object({ error: z.string(), error_description: z.string().optional() }),
]);

export async function exchangeCodeForToken(code: string): Promise<string> {
  const { clientId, clientSecret } = getClientCredentials();

  const response = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: env.GITHUB_CALLBACK_URL,
    }),
    signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
  });

  const parsed = tokenResponseSchema.safeParse(await response.json().catch(() => null));

  if (!response.ok || !parsed.success) {
    throw new AppError('GitHub did not return an access token', 502);
  }

  if ('error' in parsed.data) {
    throw new AppError(`GitHub login failed: ${parsed.data.error}`, 401);
  }

  return parsed.data.access_token;
}

const githubUserSchema = z.object({
  id: z.number().int().positive(),
  login: z.string().min(1),
  name: z.string().nullable().optional(),
  avatar_url: z.string().nullable().optional(),
});

export async function fetchGitHubProfile(accessToken: string): Promise<GitHubProfile> {
  const response = await fetch('https://api.github.com/user', {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${accessToken}`,
      'User-Agent': 'RepoCity',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
  });

  const parsed = githubUserSchema.safeParse(await response.json().catch(() => null));

  if (!response.ok || !parsed.success) {
    throw new AppError('Could not read your GitHub profile', 502);
  }

  return {
    githubId: parsed.data.id,
    username: parsed.data.login,
    name: parsed.data.name ?? null,
    avatarUrl: parsed.data.avatar_url ?? null,
  };
}

// Profile mil gaya, ab GitHub token ki zaroorat nahi. Usay GitHub par hi cancel kar do,
// taake hamare paas kabhi koi kaam ka token na ho.
export async function revokeGitHubToken(accessToken: string): Promise<void> {
  const { clientId, clientSecret } = getClientCredentials();
  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

  try {
    const response = await fetch(`https://api.github.com/applications/${clientId}/token`, {
      method: 'DELETE',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/json',
        'User-Agent': 'RepoCity',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      body: JSON.stringify({ access_token: accessToken }),
      signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
    });

    if (response.status !== 204) {
      console.warn(`⚠️  Could not revoke GitHub token (status ${response.status})`);
    }
  } catch (error) {
    console.warn('⚠️  Could not revoke GitHub token:', error instanceof Error ? error.message : error);
  }
}

/* ---------- Users ---------- */

function toAuthUser(row: Record<string, unknown>): AuthUser {
  return {
    id: Number(row.id),
    githubId: Number(row.github_id),
    username: String(row.username),
    name: row.name ? String(row.name) : null,
    avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
  };
}

export async function upsertUser(profile: GitHubProfile): Promise<AuthUser> {
  const rows = await sql`
    INSERT INTO users (github_id, username, name, avatar_url)
    VALUES (${profile.githubId}, ${profile.username}, ${profile.name}, ${profile.avatarUrl})
    ON CONFLICT (github_id) DO UPDATE SET
      username      = EXCLUDED.username,
      name          = EXCLUDED.name,
      avatar_url    = EXCLUDED.avatar_url,
      last_login_at = NOW()
    RETURNING id, github_id, username, name, avatar_url
  `;
  return toAuthUser(rows[0]);
}

/* ---------- Sessions ---------- */

// Naya session banao. Wapas aata hai asal token (sirf cookie ke liye), DB mein us ka hash.
export async function createSession(userId: number): Promise<string> {
  const token = createRandomToken();
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_MS).toISOString();

  // Isi user ke purane expire ho chuke sessions saaf kar do
  await sql`DELETE FROM sessions WHERE user_id = ${userId} AND expires_at < NOW()`;
  await sql`
    INSERT INTO sessions (user_id, token_hash, expires_at)
    VALUES (${userId}, ${hashToken(token)}, ${expiresAt})
  `;

  return token;
}

export async function findUserBySessionToken(token: string): Promise<AuthUser | null> {
  const rows = await sql`
    SELECT u.id, u.github_id, u.username, u.name, u.avatar_url
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ${hashToken(token)} AND s.expires_at > NOW()
    LIMIT 1
  `;
  return rows.length > 0 ? toAuthUser(rows[0]) : null;
}

export async function deleteSession(token: string): Promise<void> {
  await sql`DELETE FROM sessions WHERE token_hash = ${hashToken(token)}`;
}
