import { getFileContent } from './github.service';
import type { RepoData, RepoFile } from '../types/repo.types';
import type { AiFileSummary } from '../types/summary.types';

// Chat aur overview dono AI ko repo ka "taaruf" isi tarah dete hain

const MAX_FILES_IN_PROMPT = 800;
const MAX_READABLE_FILE_SIZE = 200_000;

export interface ReadFile {
  path: string;
  content: string;
}

// Repo ka taaruf: naam, file list aur bani hui summaries
export function buildRepoContext(
  repo: RepoData,
  summaries: { path: string; summary: AiFileSummary }[],
  extraLines: string[] = []
): string {
  return [
    `Repository: ${repo.owner}/${repo.name}`,
    repo.description ? `Description: ${repo.description}` : '',
    `Total files: ${repo.fileCount}${repo.truncated ? ' (list truncated)' : ''}`,
    ...extraLines,
    '',
    '<repo_files>',
    repo.files.slice(0, MAX_FILES_IN_PROMPT).map((f) => f.path).join('\n'),
    '</repo_files>',
    '',
    '<file_summaries>',
    summaries.length > 0
      ? summaries.map((s) => `- ${s.path}: ${s.summary.summary}`).join('\n')
      : '(no summaries yet)',
    '</file_summaries>',
  ]
    .filter((line) => line !== '')
    .join('\n');
}

// Files ka code GitHub se lao (had ke andar, binary files chhor kar)
export async function readRepoFiles(
  repo: RepoData,
  files: RepoFile[],
  maxCharsPerFile: number,
  maxTotalChars: number
): Promise<ReadFile[]> {
  const results = await Promise.all(
    files.map(async (file): Promise<ReadFile | null> => {
      if (file.size > MAX_READABLE_FILE_SIZE) return null;
      try {
        const content = await getFileContent(repo.owner, repo.name, file.sha);
        if (content.includes('\u0000')) return null; // binary
        return { path: file.path, content: content.slice(0, maxCharsPerFile) };
      } catch (error) {
        console.warn(`   ⚠️ Could not read ${file.path}: ${(error as Error).message}`);
        return null;
      }
    })
  );

  // Kul characters ki had (AI ka prompt bohot bada na ho)
  const kept: ReadFile[] = [];
  let total = 0;
  for (const result of results) {
    if (!result) continue;
    if (total + result.content.length > maxTotalChars) break;
    kept.push(result);
    total += result.content.length;
  }
  return kept;
}

export function formatReadFiles(files: ReadFile[]): string {
  if (files.length === 0) return '<read_files>(no files were read)</read_files>';
  return [
    '<read_files>',
    ...files.map((f) => `<file path="${f.path}">\n${f.content}\n</file>`),
    '</read_files>',
  ].join('\n');
}
