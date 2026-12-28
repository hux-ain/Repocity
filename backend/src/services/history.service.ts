import { sql } from '../config/db';
import type { RecentRepo, SavedChatMessage } from '../types/history.types';

const MAX_RECENT_REPOS = 8;
const MAX_HISTORY_MESSAGES = 60;

function toStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

/* ---------- Recent cities ---------- */

// Repos DB mein hamesha chhote huroof (lowercase) mein save hote hain
function key(owner: string, name: string): { owner: string; name: string } {
  return { owner: owner.toLowerCase(), name: name.toLowerCase() };
}

export async function recordRepoVisit(userId: number, ownerInput: string, nameInput: string): Promise<void> {
  const { owner, name } = key(ownerInput, nameInput);
  await sql`
    INSERT INTO user_repo_visits (user_id, repo_id)
    SELECT ${userId}::bigint, id FROM repos WHERE owner = ${owner} AND name = ${name}
    ON CONFLICT (user_id, repo_id) DO UPDATE SET last_visited_at = NOW()
  `;
}

export async function getRecentRepos(userId: number): Promise<RecentRepo[]> {
  const rows = await sql`
    SELECT r.owner, r.name, r.description, r.stars, r.file_count, v.last_visited_at
    FROM user_repo_visits v
    JOIN repos r ON r.id = v.repo_id
    WHERE v.user_id = ${userId}
    ORDER BY v.last_visited_at DESC
    LIMIT ${MAX_RECENT_REPOS}
  `;

  return rows.map((row) => ({
    owner: String(row.owner),
    name: String(row.name),
    description: row.description ? String(row.description) : null,
    stars: Number(row.stars),
    fileCount: Number(row.file_count),
    lastVisitedAt: new Date(row.last_visited_at).toISOString(),
  }));
}

/* ---------- Chat history ---------- */

interface ChatExchange {
  question: string;
  answer: string;
  relatedFiles: string[];
  readFiles: string[];
}

// Sawal aur jawab ek hi query mein save (dono ek saath, ya dono nahi)
export async function saveChatExchange(
  userId: number,
  ownerInput: string,
  nameInput: string,
  exchange: ChatExchange
): Promise<void> {
  const { owner, name } = key(ownerInput, nameInput);
  await sql`
    INSERT INTO chat_messages (user_id, repo_id, role, content, related_files, read_files)
    SELECT ${userId}::bigint, r.id, m.role, m.content, m.related_files::jsonb, m.read_files::jsonb
    FROM repos r
    CROSS JOIN (
      VALUES
        (1, 'user', ${exchange.question}::text, '[]', '[]'),
        (2, 'assistant', ${exchange.answer}::text,
         ${JSON.stringify(exchange.relatedFiles)}::text, ${JSON.stringify(exchange.readFiles)}::text)
    ) AS m(position, role, content, related_files, read_files)
    WHERE r.owner = ${owner} AND r.name = ${name}
    ORDER BY m.position
  `;
}

export async function getChatHistory(
  userId: number,
  ownerInput: string,
  nameInput: string
): Promise<SavedChatMessage[]> {
  const { owner, name } = key(ownerInput, nameInput);
  const rows = await sql`
    SELECT * FROM (
      SELECT c.id, c.role, c.content, c.related_files, c.read_files, c.created_at
      FROM chat_messages c
      JOIN repos r ON r.id = c.repo_id
      WHERE c.user_id = ${userId} AND r.owner = ${owner} AND r.name = ${name}
      ORDER BY c.id DESC
      LIMIT ${MAX_HISTORY_MESSAGES}
    ) latest
    ORDER BY id ASC
  `;

  return rows.map((row) => ({
    id: Number(row.id),
    role: row.role === 'assistant' ? 'assistant' : 'user',
    content: String(row.content),
    relatedFiles: toStringArray(row.related_files),
    readFiles: toStringArray(row.read_files),
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

export async function clearChatHistory(userId: number, ownerInput: string, nameInput: string): Promise<number> {
  const { owner, name } = key(ownerInput, nameInput);
  const rows = await sql`
    DELETE FROM chat_messages c
    USING repos r
    WHERE c.repo_id = r.id AND c.user_id = ${userId} AND r.owner = ${owner} AND r.name = ${name}
    RETURNING c.id
  `;
  return rows.length;
}
