'use client';

import { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRight, faRobot, faRotateRight, faXmark } from '@fortawesome/free-solid-svg-icons';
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
    <aside
      key={file.path}
      className="absolute inset-x-2 bottom-2 z-[15] max-h-[55dvh] animate-fade-up overflow-y-auto rounded-xl border border-line bg-surface/95 p-4 text-ink shadow-2xl backdrop-blur sm:inset-x-auto sm:bottom-4 sm:right-3 sm:top-20 sm:z-10 sm:max-h-none sm:w-96 sm:animate-slide-in-right sm:bg-surface/90 sm:p-5"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <h2 className="break-all font-mono text-sm">{file.path}</h2>
        <button onClick={onClose} aria-label="Close summary" className="text-ink-3 transition hover:rotate-90 hover:text-ink">
          <FontAwesomeIcon icon={faXmark} />
        </button>
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs text-ink-2">
        <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: getLanguageColor(file.language) }} />
        {file.language} · {formatSize(file.size)}
      </div>

      {/* Loading */}
      {loading && (
        <div className="mt-6 space-y-3">
          <p className="text-sm text-accent">
            <FontAwesomeIcon icon={faRobot} className="mr-2 animate-bounce" />
            AI is reading this file...
          </p>
          <div className="h-3 w-full animate-pulse rounded bg-surface-2" />
          <div className="h-3 w-5/6 animate-pulse rounded bg-surface-2" />
          <div className="h-3 w-4/6 animate-pulse rounded bg-surface-2" />
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="mt-6 animate-fade-in">
          <p className="text-sm text-danger">{error}</p>
          <button
            onClick={() => setRetryCount((count) => count + 1)}
            className="mt-3 rounded border border-line bg-surface-2 px-3 py-1 text-sm transition hover:border-accent"
          >
            <FontAwesomeIcon icon={faRotateRight} className="mr-1" />
            Try again
          </button>
        </div>
      )}

      {/* Summary */}
      {!loading && summary && (
        <div className="mt-6 space-y-5 text-sm">
          <section className="animate-fade-up">
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-3">What it does</h3>
            <p className="leading-relaxed">{summary.summary}</p>
          </section>

          <section className="animate-fade-up [animation-delay:60ms]">
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-3">Why it exists</h3>
            <p className="leading-relaxed text-ink-2">{summary.purpose}</p>
          </section>

          {summary.keyPoints.length > 0 && (
            <section className="animate-fade-up [animation-delay:120ms]">
              <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-3">Key points</h3>
              <ul className="list-disc space-y-1 pl-5 text-ink-2">
                {summary.keyPoints.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
          )}

          {summary.connections.length > 0 && (
            <section className="animate-fade-up [animation-delay:180ms]">
              <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-3">Connected files</h3>
              <div className="flex flex-col gap-1">
                {summary.connections.map((path) => (
                  <button
                    key={path}
                    onClick={() => onSelectPath(path)}
                    className="truncate rounded bg-surface-2 px-2 py-1 text-left font-mono text-xs text-accent-ink transition hover:translate-x-1"
                  >
                    <FontAwesomeIcon icon={faArrowRight} className="mr-1" />
                    {path}
                  </button>
                ))}
              </div>
            </section>
          )}

          <p className="text-xs text-ink-3">
            {summary.model} · {summary.cached ? 'cached' : 'fresh'}
          </p>
        </div>
      )}
    </aside>
  );
}
