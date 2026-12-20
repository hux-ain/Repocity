import { AppError } from '../utils/AppError';
import { getRepoCity } from './repo.service';
import { getFileContent } from './github.service';
import { summarizeFile } from './ai.service';
import { getRepoId, getCachedSummary, saveSummary } from './cache.service';
import type { FileSummaryResult } from '../types/summary.types';

const MAX_FILE_SIZE = 200_000; // 200 KB

export async function getFileSummary(
  ownerInput: string,
  repoInput: string,
  path: string,
  refresh = false
): Promise<FileSummaryResult> {
  // 1. Repo ki file list (cache se ya GitHub se)
  const repo = await getRepoCity(ownerInput, repoInput);

  // 2. File repo mein hai ya nahi?
  const file = repo.files.find((f) => f.path === path);
  if (!file) {
    throw new AppError(`File not found in this repository: ${path}`, 404);
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new AppError('File is too large for AI summary (max 200 KB).', 413);
  }

  const repoId = await getRepoId(repo.owner, repo.name);
  if (!repoId) {
    throw new AppError('Repository is not saved yet. Please load the repo first.', 409);
  }

  // 3. Summary pehle ban chuki hai? (file ka sha same ho to)
  if (!refresh) {
    const cached = await getCachedSummary(repoId, file.path, file.sha);
    if (cached) {
      return {
        ...cached.summary,
        path: file.path,
        language: file.language,
        model: cached.model,
        cached: true,
      };
    }
  }

  // 4. GitHub se file ka code lao
  const content = await getFileContent(repo.owner, repo.name, file.sha);

  if (!content.trim()) {
    throw new AppError('This file is empty, nothing to summarize.', 422);
  }

  if (content.includes('\u0000')) {
    throw new AppError('Binary files cannot be summarized.', 422);
  }

  // 5. AI se summary banwao (retry + fallback ai.service khud sambhalta hai)
  const { summary, model } = await summarizeFile({
    repoName: `${repo.owner}/${repo.name}`,
    path: file.path,
    language: file.language,
    content,
    repoFiles: repo.files.map((f) => f.path),
  });

  // 6. Agli dafa ke liye save karo (jis model ne asal mein jawab diya, wahi save)
  await saveSummary(repoId, file.path, file.sha, summary, model);

  return {
    ...summary,
    path: file.path,
    language: file.language,
    model,
    cached: false,
  };
}