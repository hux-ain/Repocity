import type { ApiResponse, FileSummary, RepoCityData } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, signal?: AbortSignal): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, { cache: 'no-store', signal });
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

export function getRepo(owner: string, repo: string, signal?: AbortSignal): Promise<RepoCityData> {
  return request<RepoCityData>(
    `/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    signal
  );
}

export function getFileSummary(
  owner: string,
  repo: string,
  path: string,
  signal?: AbortSignal
): Promise<FileSummary> {
  return request<FileSummary>(
    `/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/summary?path=${encodeURIComponent(path)}`,
    signal
  );
}