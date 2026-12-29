/// <reference path="./types/express.d.ts" />
// Upar wali line: req.user aur req.clientIp ki pehchan (Vercel sirf imported files dekhta hai)
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { env, isDev } from './config/env';
import { apiLimiter } from './middlewares/rateLimit.middleware';
import { checkOrigin, loadUser } from './middlewares/auth.middleware';
import { resolveClientIp } from './middlewares/clientIp.middleware';
import { notFound, errorHandler } from './middlewares/error.middleware';
import healthRoutes from './routes/health.routes';
import repoRoutes from './routes/repo.routes';
import authRoutes from './routes/auth.routes';
import meRoutes from './routes/me.routes';

export const app = express();

// Hosting aur Next.js dono proxy ki tarah aage request bhejte hain.
// Asli user IP production mein frontend bhejta hai (dekho clientIp.middleware.ts).
app.set('trust proxy', 1);

// Security & parsing
app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Logging (sirf development mein)
if (isDev) {
  app.use(morgan('dev'));
}

// Asli user IP (rate limit aur guest hadon ke liye), phir rate limit, phir login check
app.use(resolveClientIp);

// Rate limit, phir login check (user ka pata ho to AI limit zyada milti hai)
app.use('/api', apiLimiter);
app.use('/api', checkOrigin);
app.use('/api', loadUser);

// Routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/me', meRoutes);
app.use('/api/repos', repoRoutes);

// 404 + error handler (hamesha sab se aakhir mein)
app.use(notFound);
app.use(errorHandler);

// Vercel isi file ko dhoondta hai aur default export ko chalata hai
export default app;
