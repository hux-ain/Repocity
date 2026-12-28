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

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatReply {
  answer: string;
  relatedFiles: string[];
  readFiles: string[]; // jo files AI ne khud padhin
  model: string;
}

export interface RepoOverview {
  summary: string;
  purpose: string;
  audience: string;
  features: string[];
  outOfScope: string[];
  techStack: string[];
  layers: { name: string; description: string; paths: string[] }[];
  flow: {
    nodes: { id: string; label: string }[];
    edges: { from: string; to: string; label: string }[];
  };
  folders: { path: string; description: string }[];
  readFiles: string[];
  model: string;
  cached: boolean;
  createdAt: string;
}
