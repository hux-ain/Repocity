import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env, isDev } from './config/env';
import { apiLimiter } from './middlewares/rateLimit.middleware';
import { notFound, errorHandler } from './middlewares/error.middleware';
import healthRoutes from './routes/health.routes';
import repoRoutes from './routes/repo.routes';

export const app = express();

// Render ek proxy ke peeche chalata hai. Is ke baghair rate limiter
// har user ko ek hi IP samjhega (proxy ka IP).
app.set('trust proxy', 1);

// Security & parsing
app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
  })
);
app.use(express.json({ limit: '1mb' }));

// Logging (sirf development mein)
if (isDev) {
  app.use(morgan('dev'));
}

// Rate limit on all API routes
app.use('/api', apiLimiter);

// Routes
app.use('/api/health', healthRoutes);
app.use('/api/repos', repoRoutes);

// 404 + error handler (hamesha sab se aakhir mein)
app.use(notFound);
app.use(errorHandler);