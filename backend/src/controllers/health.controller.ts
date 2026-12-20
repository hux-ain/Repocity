import type { Request, Response } from 'express';
import { checkDbConnection } from '../config/db';

export async function getHealth(_req: Request, res: Response): Promise<void> {
  const db = await checkDbConnection();

  res.json({
    success: true,
    message: 'RepoCity API is running 🚀',
    data: {
      uptimeSeconds: Math.round(process.uptime()),
      dbTime: db.now,
    },
  });
}