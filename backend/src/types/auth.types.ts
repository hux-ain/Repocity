export interface AuthUser {
  id: number;
  githubId: number;
  username: string;
  name: string | null;
  avatarUrl: string | null;
}

export interface GitHubProfile {
  githubId: number;
  username: string;
  name: string | null;
  avatarUrl: string | null;
}
