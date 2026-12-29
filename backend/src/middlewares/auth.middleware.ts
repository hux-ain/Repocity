import type { RequestHandler } from 'express';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { SESSION_COOKIE, clearSessionOptions } from '../utils/cookies';
import { findUserBySessionToken } from '../services/auth.service';
import { assertGuestCanOpenRepo, isGuestQuotaActive } from '../services/guestQuota.service';

// Har request par: cookie hai to user dhoondo. Na mile to bhi request chalti rahe (guest).
export const loadUser: RequestHandler = async (req, res, next) => {
  const token: unknown = req.cookies?.[SESSION_COOKIE];

  if (typeof token !== 'string' || token.length === 0 || token.length > 200) {
    next();
    return;
  }

  try {
    const user = await findUserBySessionToken(token);
    if (user) {
      req.user = user;
    } else {
      res.clearCookie(SESSION_COOKIE, clearSessionOptions); // purani/ghalat cookie hatao
    }
    next();
  } catch (error) {
    next(error);
  }
};

// Sirf logged-in users ke liye routes
export const requireAuth: RequestHandler = (req, _res, next) => {
  if (!req.user) {
    next(new AppError('Please login with GitHub first', 401));
    return;
  }
  next();
};

const allowedOrigins = new Set(
  [...env.CORS_ORIGIN.split(','), env.FRONTEND_URL].map((origin) => origin.trim().replace(/\/+$/, ''))
);

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

// Data badalne wali requests sirf apni website se aayen (CSRF ke khilaf doosri deewar)
export const checkOrigin: RequestHandler = (req, _res, next) => {
  const origin = req.get('origin');

  if (UNSAFE_METHODS.has(req.method) && origin && !allowedOrigins.has(origin)) {
    next(new AppError('Request origin is not allowed', 403));
    return;
  }
  next();
};

// Guest sirf din ki had tak alag repos khol sakta hai (login wale par koi had nahi)
export const guestRepoGate: RequestHandler = async (req, _res, next) => {
  if (req.user || !isGuestQuotaActive()) {
    next();
    return;
  }

  const owner = typeof req.params.owner === 'string' ? req.params.owner : '';
  const repo = typeof req.params.repo === 'string' ? req.params.repo : '';

  try {
    await assertGuestCanOpenRepo(req.clientIp, owner, repo);
    next();
  } catch (error) {
    next(error);
  }
};
