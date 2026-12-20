import { neon } from '@neondatabase/serverless';
import { env } from './env';

export const sql = neon(env.DATABASE_URL);

export async function checkDbConnection(): Promise<{ now: string }> {
  const rows = await sql`SELECT NOW() AS now`;
  return { now: String(rows[0].now) };
}