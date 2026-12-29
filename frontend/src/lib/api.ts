import type {
  ApiResponse,
  ChatMessage,
  ChatReply,
  FileSummary,
  MeResponse,
  RecentRepo,
  RepoCityData,
  RepoDiagrams,
  RepoOverview,
  SavedChatMessage,
  UserRepo,
} from '@/types';

// Requests isi website par jati hain (/api/...). Next.js unhe backend tak pohanchata hai
// (dekho next.config.ts), is liye login cookie khud saath chali jati hai.
const API_URL = '';

export class ApiError extends Error {
  status: number;
  code?: string; // jaise GUEST_LIMIT

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export const GUEST_LIMIT_CODE = 'GUEST_LIMIT';
export const GUEST_REPO_LIMIT_CODE = 'GUEST_REPO_LIMIT';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, { cache: 'no-store', credentials: 'same-origin', ...options });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('Backend is not reachable. Is the server running on port 5000?', 0);
  }

  const body = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  // JSON hi nahi aaya = Next.js backend tak nahi pohanch saka
  if (!body && response.status >= 500) {
    throw new ApiError('Backend is not reachable. Is the server running on port 5000?', 0);
  }

  if (!response.ok || !body?.success || body.data === undefined) {
    throw new ApiError(body?.message ?? `Request failed (${response.status})`, response.status, body?.code);
  }

  return body.data;
}

function repoPath(owner: string, repo: string): string {
  return `/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
}

export function getRepo(owner: string, repo: string, signal?: AbortSignal): Promise<RepoCityData> {
  return request<RepoCityData>(repoPath(owner, repo), { signal });
}

export function getFileSummary(
  owner: string,
  repo: string,
  path: string,
  signal?: AbortSignal
): Promise<FileSummary> {
  return request<FileSummary>(`${repoPath(owner, repo)}/summary?path=${encodeURIComponent(path)}`, { signal });
}

export function sendChatMessage(
  owner: string,
  repo: string,
  payload: { message: string; history: ChatMessage[]; selectedPath: string | null },
  signal?: AbortSignal
): Promise<ChatReply> {
  return request<ChatReply>(`${repoPath(owner, repo)}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });
}

export function getRepoOverview(
  owner: string,
  repo: string,
  refresh = false,
  signal?: AbortSignal
): Promise<RepoOverview> {
  return request<RepoOverview>(`${repoPath(owner, repo)}/overview${refresh ? '?refresh=true' : ''}`, { signal });
}

/* ---------- Login with GitHub ---------- */

// Yeh fetch nahi, poora page GitHub par jata hai
export function getLoginUrl(returnTo: string): string {
  return `${API_URL}/api/auth/github?returnTo=${encodeURIComponent(returnTo)}`;
}

export function getMe(signal?: AbortSignal): Promise<MeResponse> {
  return request<MeResponse>('/api/auth/me', { signal });
}

export function logout(): Promise<{ loggedOut: boolean }> {
  return request<{ loggedOut: boolean }>('/api/auth/logout', { method: 'POST' });
}

export function getRecentRepos(signal?: AbortSignal): Promise<RecentRepo[]> {
  return request<RecentRepo[]>('/api/me/recent', { signal });
}

export function getChatHistory(owner: string, repo: string, signal?: AbortSignal): Promise<SavedChatMessage[]> {
  return request<SavedChatMessage[]>(`${repoPath(owner, repo)}/chat/history`, { signal });
}

export function clearChatHistory(owner: string, repo: string): Promise<{ deleted: number }> {
  return request<{ deleted: number }>(`${repoPath(owner, repo)}/chat/history`, { method: 'DELETE' });
}

// Login wale user ki apni public GitHub repos
export function getMyRepos(refresh = false, signal?: AbortSignal): Promise<UserRepo[]> {
  return request<UserRepo[]>(`/api/me/repos${refresh ? '?refresh=true' : ''}`, { signal });
}

// Login page ka link (wapas usi page par aane ke liye)
export function getLoginPageUrl(returnTo: string): string {
  return returnTo && returnTo !== '/' ? `/login?returnTo=${encodeURIComponent(returnTo)}` : '/login';
}

// UML diagrams (use case, class, activity, sequence)
export function getRepoDiagrams(owner: string, repo: string, refresh = false, signal?: AbortSignal): Promise<RepoDiagrams> {
  return request<RepoDiagrams>(`${repoPath(owner, repo)}/diagrams${refresh ? '?refresh=true' : ''}`, { signal });
}
