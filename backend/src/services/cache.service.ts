import { sql } from '../config/db';
import type { RepoData, RepoFile } from '../types/repo.types';
import type { AiFileSummary } from '../types/summary.types';
import type { RepoOverview } from '../types/overview.types';
import type { RepoDiagrams } from '../types/diagram.types';

interface StoredTree {
  truncated: boolean;
  files: RepoFile[];
}

/* ---------- Repos ---------- */

// 24 ghante se purana data dobara GitHub se aayega
export async function getCachedRepo(owner: string, name: string): Promise<RepoData | null> {
  const rows = await sql`
    SELECT owner, name, default_branch, description, stars, file_count, tree, fetched_at
    FROM repos
    WHERE owner = ${owner}
      AND name = ${name}
      AND fetched_at > NOW() - INTERVAL '24 hours'
    LIMIT 1
  `;

  if (rows.length === 0) return null;

  const row = rows[0];
  const tree = row.tree as StoredTree;

  return {
    owner: row.owner,
    name: row.name,
    defaultBranch: row.default_branch,
    description: row.description,
    stars: Number(row.stars),
    fileCount: Number(row.file_count),
    truncated: tree.truncated,
    files: tree.files,
    fetchedAt: new Date(row.fetched_at).toISOString(),
  };
}

export async function saveRepo(data: RepoData): Promise<void> {
  const tree = JSON.stringify({ truncated: data.truncated, files: data.files } satisfies StoredTree);

  await sql`
    INSERT INTO repos (owner, name, default_branch, description, stars, file_count, tree, fetched_at)
    VALUES (
      ${data.owner}, ${data.name}, ${data.defaultBranch}, ${data.description},
      ${data.stars}, ${data.fileCount}, ${tree}::jsonb, NOW()
    )
    ON CONFLICT (owner, name) DO UPDATE SET
      default_branch = EXCLUDED.default_branch,
      description    = EXCLUDED.description,
      stars          = EXCLUDED.stars,
      file_count     = EXCLUDED.file_count,
      tree           = EXCLUDED.tree,
      fetched_at     = NOW()
  `;
}

export async function getRepoId(owner: string, name: string): Promise<number | null> {
  const rows = await sql`
    SELECT id FROM repos WHERE owner = ${owner} AND name = ${name} LIMIT 1
  `;
  return rows.length > 0 ? Number(rows[0].id) : null;
}

/* ---------- File summaries ---------- */

// sha same hai = file nahi badli = purani summary hi sahi hai
export async function getCachedSummary(
  repoId: number,
  path: string,
  sha: string
): Promise<{ summary: AiFileSummary; model: string } | null> {
  const rows = await sql`
    SELECT summary, model
    FROM file_summaries
    WHERE repo_id = ${repoId} AND path = ${path} AND sha = ${sha}
    LIMIT 1
  `;

  if (rows.length === 0) return null;

  try {
    return {
      summary: JSON.parse(rows[0].summary) as AiFileSummary,
      model: rows[0].model,
    };
  } catch {
    return null; // kharab data ho to dobara AI se banwa lo
  }
}

export async function saveSummary(
  repoId: number,
  path: string,
  sha: string,
  summary: AiFileSummary,
  model: string
): Promise<void> {
  await sql`
    INSERT INTO file_summaries (repo_id, path, sha, summary, model)
    VALUES (${repoId}, ${path}, ${sha}, ${JSON.stringify(summary)}, ${model})
    ON CONFLICT (repo_id, path, sha) DO UPDATE SET
      summary    = EXCLUDED.summary,
      model      = EXCLUDED.model,
      created_at = NOW()
  `;
}
// Chat ke liye: is repo ki bani hui summaries (sab se nayi pehle)
export async function getRecentSummaries(
  repoId: number,
  limit: number
): Promise<{ path: string; summary: AiFileSummary }[]> {
  // Har file ki sirf aakhri summary, phir sab se nayi pehle
  const rows = await sql`
    SELECT path, summary
    FROM (
      SELECT DISTINCT ON (path) path, summary, created_at
      FROM file_summaries
      WHERE repo_id = ${repoId}
      ORDER BY path, created_at DESC
    ) AS latest
    ORDER BY created_at DESC
    LIMIT ${limit}
  `;

  const summaries: { path: string; summary: AiFileSummary }[] = [];

  for (const row of rows) {
    try {
      summaries.push({ path: row.path, summary: JSON.parse(row.summary) as AiFileSummary });
    } catch {
      // kharab row chhor do
    }
  }

  return summaries;
}

/* ---------- Repo overview ---------- */

// Overview 7 din tak purana na ho to wahi do
export async function getCachedOverview(
  repoId: number
): Promise<{ overview: RepoOverview; model: string; createdAt: string } | null> {
  const rows = await sql`
    SELECT overview, model, created_at
    FROM repo_overviews
    WHERE repo_id = ${repoId}
      AND created_at > NOW() - INTERVAL '7 days'
    LIMIT 1
  `;

  if (rows.length === 0) return null;

  try {
    return {
      overview: JSON.parse(rows[0].overview) as RepoOverview,
      model: rows[0].model,
      createdAt: new Date(rows[0].created_at).toISOString(),
    };
  } catch {
    return null; // kharab data ho to dobara banwa lo
  }
}

export async function saveOverview(repoId: number, overview: RepoOverview, model: string): Promise<void> {
  await sql`
    INSERT INTO repo_overviews (repo_id, overview, model)
    VALUES (${repoId}, ${JSON.stringify(overview)}, ${model})
    ON CONFLICT (repo_id) DO UPDATE SET
      overview   = EXCLUDED.overview,
      model      = EXCLUDED.model,
      created_at = NOW()
  `;
}

/* ---------- UML diagrams ---------- */

export async function getCachedDiagrams(
  repoId: number
): Promise<{ diagrams: RepoDiagrams; model: string; createdAt: string } | null> {
  const rows = await sql`
    SELECT diagrams, model, created_at
    FROM repo_diagrams
    WHERE repo_id = ${repoId}
      AND created_at > NOW() - INTERVAL '7 days'
    LIMIT 1
  `;

  if (rows.length === 0) return null;

  try {
    return {
      diagrams: JSON.parse(rows[0].diagrams) as RepoDiagrams,
      model: rows[0].model,
      createdAt: new Date(rows[0].created_at).toISOString(),
    };
  } catch {
    return null;
  }
}

export async function saveDiagrams(repoId: number, diagrams: RepoDiagrams, model: string): Promise<void> {
  await sql`
    INSERT INTO repo_diagrams (repo_id, diagrams, model)
    VALUES (${repoId}, ${JSON.stringify(diagrams)}, ${model})
    ON CONFLICT (repo_id) DO UPDATE SET
      diagrams   = EXCLUDED.diagrams,
      model      = EXCLUDED.model,
      created_at = NOW()
  `;
}
