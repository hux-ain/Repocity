export interface RepoFile {
  path: string;      // "app/Http/Controllers/UserController.php"
  name: string;      // "UserController.php"
  dir: string;       // "app/Http/Controllers"
  ext: string;       // "php"
  language: string;  // "PHP"
  size: number;      // bytes -> building ki height
  sha: string;       // file version (AI summary cache ke liye)
}

export interface RepoData {
  owner: string;
  name: string;
  defaultBranch: string;
  description: string | null;
  stars: number;
  fileCount: number;
  truncated: boolean;
  files: RepoFile[];
  fetchedAt: string;
}

export interface RepoInfo {
  owner: string;
  name: string;
  defaultBranch: string;
  description: string | null;
  stars: number;
}