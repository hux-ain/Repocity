'use client';

import { useEffect, useState } from 'react';
import { getFileSummary, ApiError } from '@/lib/api';
import { getLanguageColor } from '@/lib/colors';
import { formatSize } from '@/lib/format';
import type { FileSummary, RepoFile } from '@/types';

interface FileSummaryPanelProps {
  owner: string;
  repo: string;
  file: RepoFile;
  onClose: () => void;
  onSelectPath: (path: string) => void;
}

export function FileSummaryPanel({ owner, repo, file, onClose, onSelectPath }: FileSummaryPanelProps) {
  const [summary, setSummary] = useState<FileSummary | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    setSummary(null);
    setError('');
    setLoading(true);

    getFileSummary(owner, repo, file.path, controller.signal)
      .then(setSummary)
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof ApiError ? err.message : 'Something went wrong');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    // Doosri building par click karo to purani request cancel
    return () => controller.abort();
  }, [owner, repo, file.path, retryCount]);

  return (
    <aside className="absolute bottom-4 right-4 top-4 z-10 w-96 overflow-y-auto rounded-lg bg-gray-900/90 p-5 backdrop-blur">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <h2 className="break-all font-mono text-sm">{file.path}</h2>
        <button onClick={onClose} className="text-gray-400 hover:text-white">✕</button>
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs text-gray-400">
        <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: getLanguageColor(file.language) }} />
        {file.language} · {formatSize(file.size)}
      </div>

      {/* Loading */}
      {loading && (
        <div className="mt-6 space-y-3">
          <p className="text-sm text-sky-400">🤖 AI is reading this file...</p>
          <div className="h-3 w-full animate-pulse rounded bg-gray-700" />
          <div className="h-3 w-5/6 animate-pulse rounded bg-gray-700" />
          <div className="h-3 w-4/6 animate-pulse rounded bg-gray-700" />
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="mt-6">
          <p className="text-sm text-red-400">{error}</p>
          <button
            onClick={() => setRetryCount((count) => count + 1)}
            className="mt-3 rounded bg-gray-700 px-3 py-1 text-sm hover:bg-gray-600"
          >
            Try again
          </button>
        </div>
      )}

      {/* Summary */}
      {!loading && summary && (
        <div className="mt-6 space-y-5 text-sm">
          <section>
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">What it does</h3>
            <p className="leading-relaxed text-gray-200">{summary.summary}</p>
          </section>

          <section>
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Why it exists</h3>
            <p className="leading-relaxed text-gray-300">{summary.purpose}</p>
          </section>

          {summary.keyPoints.length > 0 && (
            <section>
              <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Key points</h3>
              <ul className="list-disc space-y-1 pl-5 text-gray-300">
                {summary.keyPoints.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
          )}

          {summary.connections.length > 0 && (
            <section>
              <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Connected files</h3>
              <div className="flex flex-col gap-1">
                {summary.connections.map((path) => (
                  <button
                    key={path}
                    onClick={() => onSelectPath(path)}
                    className="truncate rounded bg-gray-800 px-2 py-1 text-left font-mono text-xs text-sky-400 hover:bg-gray-700"
                  >
                    → {path}
                  </button>
                ))}
              </div>
            </section>
          )}

          <p className="text-xs text-gray-600">
            {summary.model} · {summary.cached ? 'cached' : 'fresh'}
          </p>
        </div>
      )}
    </aside>
  );
}