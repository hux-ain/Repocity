import { z } from 'zod';

const githubName = z
  .string()
  .trim()
  .min(1, 'Required')
  .max(100, 'Too long')
  .regex(/^[A-Za-z0-9._-]+$/, 'Only letters, numbers, dot, dash and underscore are allowed');

export const repoParamsSchema = z.object({
  owner: githubName,
  repo: githubName,
});

export const repoQuerySchema = z.object({
  refresh: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => value === 'true'),
});