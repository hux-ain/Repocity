export interface RepoFile {
  path: string;
  name: string;
  dir: string;
  ext: string;
  language: string;
  size: number;
  sha: string;
}

export interface RepoCityData {
  owner: string;
  name: string;
  defaultBranch: string;
  description: string | null;
  stars: number;
  fileCount: number;
  truncated: boolean;
  files: RepoFile[];
  fetchedAt: string;
  cached: boolean;
}

export interface FileSummary {
  summary: string;
  purpose: string;
  keyPoints: string[];
  connections: string[];
  path: string;
  language: string;
  model: string;
  cached: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}
