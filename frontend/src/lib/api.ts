import type { ApiResponse, ChatMessage, ChatReply, FileSummary, RepoCityData, RepoOverview } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, { cache: 'no-store', ...options });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('Backend is not reachable. Is the server running on port 5000?', 0);
  }

  const body = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !body?.success || body.data === undefined) {
    throw new ApiError(body?.message ?? `Request failed (${response.status})`, response.status);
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
