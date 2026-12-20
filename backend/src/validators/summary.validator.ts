import { z } from 'zod';

export const summaryQuerySchema = z.object({
  path: z.string().trim().min(1, 'path is required').max(500, 'path is too long'),
  refresh: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => value === 'true'),
});