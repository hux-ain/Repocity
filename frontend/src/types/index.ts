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
  code?: string;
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
  guestQuestionsLeft: number | null; // guest ke aaj ke bache sawal (login ho to null)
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

export interface AuthUser {
  id: number;
  githubId: number;
  username: string;
  name: string | null;
  avatarUrl: string | null;
}

export interface MeResponse {
  user: AuthUser | null;
  loginEnabled: boolean;
  guestQuestionLimit: number | null;
  guestQuestionsLeft: number | null;
  guestRepoLimit: number | null;
  guestRepos: string[] | null; // aaj kholi hui repos, "owner/name"
}

export interface RecentRepo {
  owner: string;
  name: string;
  description: string | null;
  stars: number;
  fileCount: number;
  lastVisitedAt: string;
}

export interface SavedChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  relatedFiles: string[];
  readFiles: string[];
  createdAt: string;
}

export interface UserRepo {
  owner: string;
  name: string;
  description: string | null;
  language: string | null;
  stars: number;
  fork: boolean;
  archived: boolean;
  pushedAt: string | null;
}

/* ---------- UML diagrams ---------- */

export interface UseCaseDiagram {
  systemName: string;
  actors: { id: string; name: string }[];
  useCases: { id: string; name: string }[];
  links: { actor: string; useCase: string }[];
  relations: { from: string; to: string; type: 'include' | 'extend' }[];
}

export interface ClassDiagram {
  classes: { name: string; stereotype: string; path: string | null; attributes: string[]; methods: string[] }[];
  relations: {
    from: string;
    to: string;
    type: 'inheritance' | 'implementation' | 'composition' | 'aggregation' | 'association' | 'dependency';
    label: string;
  }[];
}

export interface ActivityDiagram {
  title: string;
  steps: { id: string; type: 'start' | 'action' | 'decision' | 'end'; label: string }[];
  transitions: { from: string; to: string; label: string }[];
}

export interface SequenceDiagram {
  title: string;
  participants: { id: string; name: string; kind: 'actor' | 'participant' | 'database' }[];
  messages: { from: string; to: string; text: string; kind: 'call' | 'reply' }[];
}

export interface RepoDiagrams {
  useCase: UseCaseDiagram;
  classDiagram: ClassDiagram;
  activity: ActivityDiagram;
  sequence: SequenceDiagram;
  readFiles: string[];
  model: string;
  cached: boolean;
  createdAt: string;
}
