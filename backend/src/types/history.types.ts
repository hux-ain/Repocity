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
