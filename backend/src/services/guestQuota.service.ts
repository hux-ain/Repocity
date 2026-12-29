import { createHash } from 'node:crypto';
import { sql } from '../config/db';
import { env, isGitHubLoginEnabled } from '../config/env';
import { AppError } from '../utils/AppError';

export const GUEST_LIMIT_CODE = 'GUEST_LIMIT';

// Login band ho to guest par koi pabandi nahi (warna koi aage hi na badh sake)
export function isGuestQuotaActive(): boolean {
  return isGitHubLoginEnabled;
}

export function getGuestLimit(): number {
  return env.GUEST_FREE_QUESTIONS;
}

// Asli IP DB mein nahi jati, sirf us ka hash
function guestKey(ip: string | undefined): string {
  return createHash('sha256').update(`repocity-guest:${ip ?? 'unknown'}`).digest('hex');
}

export async function getGuestQuestionsLeft(ip: string | undefined): Promise<number> {
  const rows = await sql`
    SELECT used FROM guest_ai_usage
    WHERE key_hash = ${guestKey(ip)} AND day = CURRENT_DATE
  `;
  const used = rows.length > 0 ? Number(rows[0].used) : 0;
  return Math.max(getGuestLimit() - used, 0);
}

// Ek sawal istemal karo. Limit khatam ho to error. Wapas aata hai: kitne bache.
// Ginti aur check ek hi query mein, taake do requests ek saath aa kar limit na tod sakein.
export async function useGuestQuestion(ip: string | undefined): Promise<number> {
  const limit = getGuestLimit();

  const rows =
    limit > 0
      ? await sql`
          INSERT INTO guest_ai_usage (key_hash, day, used)
          VALUES (${guestKey(ip)}, CURRENT_DATE, 1)
          ON CONFLICT (key_hash, day) DO UPDATE SET used = guest_ai_usage.used + 1
          WHERE guest_ai_usage.used < ${limit}
          RETURNING used
        `
      : [];

  if (rows.length === 0) {
    throw new AppError(
      `You have used your ${limit} free questions for today. Login with GitHub to keep asking.`,
      403,
      GUEST_LIMIT_CODE
    );
  }

  return Math.max(limit - Number(rows[0].used), 0);
}

// AI fail ho jaye to guest ka sawal wapas kar do (us ki ghalti nahi thi)
export async function refundGuestQuestion(ip: string | undefined): Promise<void> {
  await sql`
    UPDATE guest_ai_usage SET used = GREATEST(used - 1, 0)
    WHERE key_hash = ${guestKey(ip)} AND day = CURRENT_DATE
  `;
}
