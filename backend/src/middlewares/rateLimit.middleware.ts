import { rateLimit, ipKeyGenerator } from 'express-rate-limit';

// Saari API ke liye
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 100,
  keyGenerator: (req) => ipKeyGenerator(req.clientIp),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests, please try again after 15 minutes',
  },
});

const GUEST_AI_LIMIT = 10;
const USER_AI_LIMIT = 30;

// AI wale routes: guest 10 / minute, logged-in user 30 / minute.
// Logged-in user ki ginti us ki ID se hoti hai, guest ki IP se.
export const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: (req) => (req.user ? USER_AI_LIMIT : GUEST_AI_LIMIT),
  keyGenerator: (req) => (req.user ? `user:${req.user.id}` : ipKeyGenerator(req.clientIp)),
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: (req: { user?: unknown }) => ({
    success: false,
    message: req.user
      ? 'Too many AI requests, please wait a minute'
      : 'Too many AI requests, please wait a minute (login with GitHub for a higher limit)',
  }),
});
