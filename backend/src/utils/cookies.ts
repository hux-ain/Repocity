import type { CookieOptions } from 'express';
import { isProduction } from '../config/env';

export const SESSION_COOKIE = 'rc_session';
export const OAUTH_STATE_COOKIE = 'rc_oauth_state';
export const OAUTH_RETURN_COOKIE = 'rc_oauth_return';

export const SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 din
const OAUTH_MAX_AGE_MS = 10 * 60 * 1000; // 10 minute

// httpOnly: JavaScript cookie nahi padh sakta (XSS se bachao)
// sameSite lax: doosri website se aane wali POST requests ke saath cookie nahi jati (CSRF se bachao)
const baseOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: isProduction,
};

export const sessionCookieOptions: CookieOptions = {
  ...baseOptions,
  path: '/',
  maxAge: SESSION_MAX_AGE_MS,
};

export const oauthCookieOptions: CookieOptions = {
  ...baseOptions,
  path: '/api/auth',
  maxAge: OAUTH_MAX_AGE_MS,
};

// clearCookie ko wahi path chahiye jis par cookie lagi thi (maxAge ke baghair)
export const clearSessionOptions: CookieOptions = { ...baseOptions, path: '/' };
export const clearOauthOptions: CookieOptions = { ...baseOptions, path: '/api/auth' };
