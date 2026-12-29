import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z.string().startsWith('postgres', 'DATABASE_URL must be a PostgreSQL URL'),
  GITHUB_TOKEN: z.string().min(1, 'GITHUB_TOKEN is required'),
  GEMINI_API_KEY: z.string().min(1, 'GEMINI_API_KEY is required'),
  GEMINI_MODEL: z.string().min(1, 'GEMINI_MODEL is required (copy exact ID from AI Studio)'),
  GEMINI_FALLBACK_MODEL: z.string().optional(),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),

  // Login with GitHub (OAuth App). Khali hon to app chalti rahegi, sirf login band hoga.
  GITHUB_CLIENT_ID: z.string().optional(),
  GITHUB_CLIENT_SECRET: z.string().optional(),
  FRONTEND_URL: z.url('FRONTEND_URL must be a full URL').default('http://localhost:3000'),
  GITHUB_CALLBACK_URL: z.url('GITHUB_CALLBACK_URL must be a full URL').optional(),

  // Bina login ke har din kitne AI chat sawal muft (sirf jab GitHub login on ho)
  GUEST_FREE_QUESTIONS: z.coerce.number().int().min(0).max(100).default(3),
  // Bina login ke har din kitni alag repos khol sakte hain
  GUEST_FREE_REPOS: z.coerce.number().int().min(0).max(100).default(2),

  // Frontend (Next.js) aur backend ke beech khufiya chabi. Production mein zaroor lagao:
  // is ke saath backend sirf apne frontend se aayi request maanta hai, aur asli user IP jaanta hai.
  PROXY_SECRET: z.string().min(32, 'PROXY_SECRET must be at least 32 characters').optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  for (const issue of parsed.error.issues) {
    console.error(`   - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

const data = parsed.data;
const frontendUrl = data.FRONTEND_URL.replace(/\/+$/, '');

export const env = {
  ...data,
  FRONTEND_URL: frontendUrl,
  // Browser frontend (Next.js) ke zariye backend tak aata hai, is liye callback frontend ke URL par hai
  GITHUB_CALLBACK_URL: data.GITHUB_CALLBACK_URL ?? `${frontendUrl}/api/auth/github/callback`,
};

export const isDev = env.NODE_ENV === 'development';
export const isProduction = env.NODE_ENV === 'production';
export const isGitHubLoginEnabled = Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET);
