import type { RequestHandler } from 'express';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { safeEqual } from '../services/auth.service';

export const PROXY_SECRET_HEADER = 'x-repocity-proxy-key';
export const CLIENT_IP_HEADER = 'x-repocity-client-ip';

// Har request par asli user ki IP tay karo.
//
// Production (PROXY_SECRET laga ho): har request frontend (Next.js) ke zariye aati hai,
// jo asli IP header mein bhejta hai. Hum us header par sirf tab yaqeen karte hain jab saath
// sahi khufiya chabi ho. Chabi na ho to request rad: koi seedha backend khol kar hadein
// bypass nahi kar sakta.
//
// Local (PROXY_SECRET khali): Express ki apni req.ip.
export const resolveClientIp: RequestHandler = (req, _res, next) => {
  const secret = env.PROXY_SECRET;

  if (!secret) {
    req.clientIp = req.ip ?? 'unknown';
    next();
    return;
  }

  const sentKey = req.get(PROXY_SECRET_HEADER) ?? '';
  const isHealthCheck = req.path === '/api/health';

  if (!safeEqual(sentKey, secret)) {
    if (isHealthCheck) {
      req.clientIp = req.ip ?? 'unknown';
      next();
      return;
    }
    next(new AppError('Please use the RepoCity website', 403));
    return;
  }

  const forwardedIp = (req.get(CLIENT_IP_HEADER) ?? '').trim();
  req.clientIp = forwardedIp && forwardedIp.length <= 64 ? forwardedIp : (req.ip ?? 'unknown');
  next();
};
