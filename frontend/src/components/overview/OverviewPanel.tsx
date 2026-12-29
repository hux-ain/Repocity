'use client';

import { useEffect, useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBan,
  faCircleCheck,
  faCity,
  faDiagramProject,
  faFolderTree,
  faLayerGroup,
  faMap,
  faRobot,
  faRotateRight,
  faBullseye,
  faSitemap,
} from '@fortawesome/free-solid-svg-icons';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { getRepoOverview, ApiError } from '@/lib/api';
import { FlowDiagram } from './FlowDiagram';
import { UmlDiagrams } from './UmlDiagrams';
import { FolderTree } from './FolderTree';
import type { RepoFile, RepoOverview } from '@/types';

interface OverviewPanelProps {
  owner: string;
  repo: string;
  files: RepoFile[];
  onClose: () => void;
  onSelectPath: (path: string) => void; // file ya folder par click → shehar mein dikhao
}

function Section({
  title,
  icon,
  delay,
  children,
}: {
  title: string;
  icon: IconDefinition;
  delay: number;
  children: React.ReactNode;
}) {
  return (
    <section
      className="animate-fade-up rounded-xl border border-line bg-surface p-5 shadow-sm"
      style={{ animationDelay: `${delay}ms` }}
    >
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-3">
        <FontAwesomeIcon icon={icon} className="mr-2 text-accent" />
        {title}
      </h2>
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
    <div className="theme-fade absolute inset-0 z-20 animate-fade-in overflow-y-auto bg-page/95 text-ink backdrop-blur">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Header */}
        <div className="mb-6 flex animate-slide-down items-start justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <p className="text-sm text-ink-3">
              <FontAwesomeIcon icon={faMap} className="mr-2" />
              Project overview
            </p>
            <h1 className="break-words text-xl font-bold sm:text-2xl">{owner}/{repo}</h1>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              onClick={() => setRefreshKey((key) => key + 1)}
              disabled={loading}
              aria-label="Regenerate overview"
              title="Regenerate"
              className="flex h-9 min-w-9 items-center justify-center rounded-lg border border-line bg-surface px-2.5 text-sm text-ink-2 transition hover:border-accent disabled:opacity-50 sm:px-3"
            >
              <FontAwesomeIcon icon={faRotateRight} className={loading ? 'animate-spin' : ''} />
              <span className="ml-1.5 hidden sm:inline">Regenerate</span>
            </button>
            <button
              onClick={onClose}
              aria-label="Back to city"
              title="Back to city"
              className="flex h-9 min-w-9 items-center justify-center rounded-lg bg-accent px-2.5 text-sm font-semibold text-white transition hover:brightness-110 sm:px-3"
            >
              <FontAwesomeIcon icon={faCity} />
              <span className="ml-1.5 hidden sm:inline">Back to city</span>
            </button>
          </div>
        </div>

        {loading && (
          <div className="space-y-4">
            <p className="text-accent">
              <FontAwesomeIcon icon={faRobot} className="mr-2 animate-bounce" />
              Reading README, configs and entry files, then mapping the architecture...
            </p>
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-xl bg-surface" />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="animate-fade-in rounded-xl border border-danger/40 bg-danger-soft p-5">
            <p className="text-danger">{error}</p>
            <button
              onClick={() => setRefreshKey((key) => key + 1)}
              className="mt-3 rounded border border-line bg-surface px-3 py-1 text-sm transition hover:border-accent"
            >
              <FontAwesomeIcon icon={faRotateRight} className="mr-1" />
              Try again
            </button>
          </div>
        )}

        {!loading && overview && (
          <div className="space-y-5">
            {/* Scope */}
            <Section title="Scope" icon={faBullseye} delay={0}>
              <p className="leading-relaxed">{overview.summary}</p>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <p className="mb-1 text-xs text-ink-3">Why it exists</p>
                  <p className="text-sm text-ink-2">{overview.purpose}</p>
                </div>
                <div>
                  <p className="mb-1 text-xs text-ink-3">Who uses it</p>
                  <p className="text-sm text-ink-2">{overview.audience}</p>
                </div>
                <div>
                  <p className="mb-1 text-xs text-ink-3">
                    <FontAwesomeIcon icon={faCircleCheck} className="mr-1 text-emerald-500" />
                    What it does
                  </p>
                  <ul className="list-disc space-y-1 pl-5 text-sm text-ink-2">
                    {overview.features.map((feature) => <li key={feature}>{feature}</li>)}
                  </ul>
                </div>
                {overview.outOfScope.length > 0 && (
                  <div>
                    <p className="mb-1 text-xs text-ink-3">
                      <FontAwesomeIcon icon={faBan} className="mr-1 text-danger" />
                      Not in scope
                    </p>
                    <ul className="list-disc space-y-1 pl-5 text-sm text-ink-3">
                      {overview.outOfScope.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                  </div>
                )}
              </div>
              {overview.techStack.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {overview.techStack.map((tech) => (
                    <span key={tech} className="rounded-full bg-accent-soft px-3 py-1 text-xs text-accent-ink">{tech}</span>
                  ))}
                </div>
              )}
            </Section>

            {/* How it works */}
            <Section title="How it works" icon={faDiagramProject} delay={80}>
              <FlowDiagram flow={overview.flow} />
            </Section>

            {/* UML diagrams */}
            <Section title="UML diagrams" icon={faSitemap} delay={120}>
              <UmlDiagrams owner={owner} repo={repo} onSelectPath={onSelectPath} />
            </Section>

            {/* Architecture */}
            <Section title="Architecture" icon={faLayerGroup} delay={160}>
              <div className="grid gap-3 md:grid-cols-2">
                {overview.layers.map((layer, index) => (
                  <div
                    key={layer.name}
                    className="animate-pop-in rounded-lg border border-line bg-surface-2 p-4 transition hover:-translate-y-0.5 hover:border-accent"
                    style={{ animationDelay: `${200 + index * 70}ms` }}
                  >
                    <p className="text-xs text-ink-3">Layer {index + 1}</p>
                    <h3 className="font-semibold">{layer.name}</h3>
                    <p className="mt-1 text-sm text-ink-2">{layer.description}</p>
                    {layer.paths.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {layer.paths.map((path) => (
                          <button
                            key={path}
                            onClick={() => onSelectPath(path)}
                            className="rounded bg-surface px-2 py-0.5 font-mono text-xs text-gold transition hover:scale-105"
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
            <Section title="Folder structure" icon={faFolderTree} delay={240}>
              <FolderTree files={files} notes={folderNotes} onSelectFile={onSelectPath} />
            </Section>

            <p className="text-xs text-ink-3">
              {overview.model} · {overview.cached ? 'cached' : 'fresh'}
              {overview.readFiles.length > 0 && ` · read ${overview.readFiles.join(', ')}`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
