'use client';

import { useEffect, useMemo, useState } from 'react';
import { getRepoOverview, ApiError } from '@/lib/api';
import { FlowDiagram } from './FlowDiagram';
import { FolderTree } from './FolderTree';
import type { RepoFile, RepoOverview } from '@/types';

interface OverviewPanelProps {
  owner: string;
  repo: string;
  files: RepoFile[];
  onClose: () => void;
  onSelectPath: (path: string) => void; // file ya folder par click → shehar mein dikhao
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-800 bg-gray-900/70 p-5">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">{title}</h2>
      {children}
    </section>
  );
}

export function OverviewPanel({ owner, repo, files, onClose, onSelectPath }: OverviewPanelProps) {
  const [overview, setOverview] = useState<RepoOverview | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    getRepoOverview(owner, repo, refreshKey > 0, controller.signal)
      .then(setOverview)
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof ApiError ? err.message : 'Something went wrong');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [owner, repo, refreshKey]);

  const folderNotes = useMemo(
    () => new Map((overview?.folders ?? []).map((f) => [f.path, f.description])),
    [overview]
  );

  return (
    <div className="absolute inset-0 z-20 overflow-y-auto bg-gray-950/95 backdrop-blur">
      <div className="mx-auto max-w-5xl px-6 py-8">
        {/* Header */}
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-gray-500">🗺️ Project overview</p>
            <h1 className="text-2xl font-bold">{owner}/{repo}</h1>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setRefreshKey((key) => key + 1)}
              disabled={loading}
              className="rounded border border-gray-700 px-3 py-1.5 text-sm text-gray-300 hover:border-sky-500 disabled:opacity-50"
            >
              ↻ Regenerate
            </button>
            <button
              onClick={onClose}
              className="rounded bg-sky-500 px-3 py-1.5 text-sm font-semibold text-gray-950 hover:bg-sky-400"
            >
              🏙️ Back to city
            </button>
          </div>
        </div>

        {loading && (
          <div className="space-y-4">
            <p className="text-sky-400">🤖 Reading README, configs and entry files, then mapping the architecture...</p>
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-xl bg-gray-900" />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="rounded-xl border border-red-900 bg-red-950/50 p-5">
            <p className="text-red-300">{error}</p>
            <button
              onClick={() => setRefreshKey((key) => key + 1)}
              className="mt-3 rounded bg-gray-700 px-3 py-1 text-sm hover:bg-gray-600"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && overview && (
          <div className="space-y-5">
            {/* Scope */}
            <Section title="Scope">
              <p className="leading-relaxed text-gray-200">{overview.summary}</p>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <p className="mb-1 text-xs text-gray-500">Why it exists</p>
                  <p className="text-sm text-gray-300">{overview.purpose}</p>
                </div>
                <div>
                  <p className="mb-1 text-xs text-gray-500">Who uses it</p>
                  <p className="text-sm text-gray-300">{overview.audience}</p>
                </div>
                <div>
                  <p className="mb-1 text-xs text-gray-500">✅ What it does</p>
                  <ul className="list-disc space-y-1 pl-5 text-sm text-gray-300">
                    {overview.features.map((feature) => <li key={feature}>{feature}</li>)}
                  </ul>
                </div>
                {overview.outOfScope.length > 0 && (
                  <div>
                    <p className="mb-1 text-xs text-gray-500">🚫 Not in scope</p>
                    <ul className="list-disc space-y-1 pl-5 text-sm text-gray-400">
                      {overview.outOfScope.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                  </div>
                )}
              </div>
              {overview.techStack.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {overview.techStack.map((tech) => (
                    <span key={tech} className="rounded-full bg-sky-950 px-3 py-1 text-xs text-sky-300">{tech}</span>
                  ))}
                </div>
              )}
            </Section>

            {/* How it works */}
            <Section title="How it works">
              <FlowDiagram flow={overview.flow} />
            </Section>

            {/* Architecture */}
            <Section title="Architecture">
              <div className="grid gap-3 md:grid-cols-2">
                {overview.layers.map((layer, index) => (
                  <div key={layer.name} className="rounded-lg border border-gray-800 bg-gray-950 p-4">
                    <p className="text-xs text-gray-500">Layer {index + 1}</p>
                    <h3 className="font-semibold text-gray-100">{layer.name}</h3>
                    <p className="mt-1 text-sm text-gray-400">{layer.description}</p>
                    {layer.paths.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {layer.paths.map((path) => (
                          <button
                            key={path}
                            onClick={() => onSelectPath(path)}
                            className="rounded bg-gray-800 px-2 py-0.5 font-mono text-xs text-amber-300 hover:bg-gray-700"
                          >
                            {path}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Section>

            {/* Folder structure */}
            <Section title="Folder structure">
              <FolderTree files={files} notes={folderNotes} onSelectFile={onSelectPath} />
            </Section>

            <p className="text-xs text-gray-600">
              {overview.model} · {overview.cached ? 'cached' : 'fresh'}
              {overview.readFiles.length > 0 && ` · read ${overview.readFiles.join(', ')}`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
