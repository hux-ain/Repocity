import { getRepoInfo, getRepoTree, type GitHubTreeItem } from './github.service';
import { getCachedRepo, saveRepo } from './cache.service';
import { detectLanguage } from '../utils/language';
import type { RepoData, RepoFile } from '../types/repo.types';

const MAX_FILES = 5000;

const IGNORED_DIRS = new Set([
  'node_modules', 'vendor', 'dist', 'build', 'out', '.git', '.next',
  '.nuxt', 'coverage', '__pycache__', '.idea', '.vscode',
]);

const IGNORED_FILES = new Set([
  'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'composer.lock', '.DS_Store',
]);

const IGNORED_EXTENSIONS = new Set([
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'ico', 'svg', 'bmp',
  'woff', 'woff2', 'ttf', 'eot', 'otf',
  'mp4', 'mp3', 'wav', 'pdf', 'zip', 'gz', 'tar',
  'lock', 'map',
]);

// Khali folders ko Git mein rakhne wali files (sirf folders ke andar wali hatani hain)
const PLACEHOLDER_FILES = new Set(['.gitignore', '.gitkeep']);

function getExtension(fileName: string): string {
  const dotIndex = fileName.lastIndexOf('.');
  if (dotIndex <= 0) return ''; // ".env" ya "Dockerfile" jaisi files
  return fileName.slice(dotIndex + 1).toLowerCase();
}

function shouldInclude(item: GitHubTreeItem): boolean {
  if (item.type !== 'blob') return false; // sirf files, folders nahi

  const segments = item.path.split('/');
  const fileName = segments[segments.length - 1];
  const isInsideFolder = segments.length > 1;

  if (segments.some((segment) => IGNORED_DIRS.has(segment))) return false;
  if (IGNORED_FILES.has(fileName)) return false;
  if (isInsideFolder && PLACEHOLDER_FILES.has(fileName)) return false; // naya rule
  if (fileName.endsWith('.min.js')) return false;
  if (IGNORED_EXTENSIONS.has(getExtension(fileName))) return false;

  return true;
}

function toRepoFile(item: GitHubTreeItem): RepoFile {
  const segments = item.path.split('/');
  const name = segments[segments.length - 1];
  const ext = getExtension(name);

  return {
    path: item.path,
    name,
    dir: segments.slice(0, -1).join('/'),
    ext,
    language: detectLanguage(ext),
    size: item.size ?? 0,
    sha: item.sha,
  };
}

export async function getRepoCity(
  ownerInput: string,
  repoInput: string,
  refresh = false
): Promise<RepoData & { cached: boolean }> {
  const owner = ownerInput.toLowerCase();
  const repo = repoInput.toLowerCase();

  // 1. Pehle cache check karo
  if (!refresh) {
    const cached = await getCachedRepo(owner, repo);
    if (cached) return { ...cached, cached: true };
  }

  // 2. Cache mein nahi mila to GitHub se lao
  const info = await getRepoInfo(owner, repo);
  const tree = await getRepoTree(owner, repo, info.defaultBranch);

  const allFiles = tree.tree.filter(shouldInclude).map(toRepoFile);
  const files = allFiles.slice(0, MAX_FILES);

  const data: RepoData = {
    owner,
    name: repo,
    defaultBranch: info.defaultBranch,
    description: info.description,
    stars: info.stars,
    fileCount: files.length,
    truncated: tree.truncated || allFiles.length > MAX_FILES,
    files,
    fetchedAt: new Date().toISOString(),
  };

  // 3. Agli dafa ke liye save karo
  await saveRepo(data);

  return { ...data, cached: false };
}