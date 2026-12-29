import type { AuthUser } from './auth.types';

// req.user har request par mil sakta hai (login ho to)
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      clientIp: string; // asli user ki IP (frontend proxy ke peeche bhi)
    }
  }
}

export {};
