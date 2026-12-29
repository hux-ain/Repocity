'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowLeft,
  faCity,
  faComments,
  faMap,
  faStar,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import { getRepo, ApiError, GUEST_REPO_LIMIT_CODE } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { GuestRepoLimit } from './GuestRepoLimit';
import { formatSize } from '@/lib/format';
import { useTheme } from '@/lib/theme';
import { CityScene } from './CityScene';
import { FileSummaryPanel } from './FileSummaryPanel';
import { ChatPanel } from './ChatPanel';
import { OverviewPanel } from '@/components/overview/OverviewPanel';
import { ThemeToggle } from '@/components/ThemeToggle';
import { UserMenu } from '@/components/auth/UserMenu';
import type { RepoCityData, RepoFile } from '@/types';

export function CityView() {
  const { owner, repo } = useParams<{ owner: string; repo: string }>();
  const theme = useTheme();

  const [data, setData] = useState<RepoCityData | null>(null);
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const { user, refreshMe } = useAuth();
  const [hovered, setHovered] = useState<RepoFile | null>(null);
  const [selected, setSelected] = useState<RepoFile | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [highlighted, setHighlighted] = useState<string[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    setData(null);
    setError('');
    setErrorCode('');
    setSelected(null);
    setHighlighted([]);

    getRepo(owner, repo, controller.signal)
      .then((city) => {
        setData(city);
        if (!user) void refreshMe(); // guest: aaj ki repos ki ginti update
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof ApiError ? err.message : 'Something went wrong');
        setErrorCode(err instanceof ApiError ? (err.code ?? '') : '');
      });

    return () => controller.abort(); // page chhorne par request cancel
    // user/refreshMe badalne par shehar dobara load nahi karna
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner, repo]);

  function closeChat() {
    setChatOpen(false);
    setHighlighted([]);
  }

  // Connected file par click → us building ko select karo
  function selectByPath(path: string) {
    const file = data?.files.find((f) => f.path === path);
    if (file) setSelected(file);
  }

  // Overview se: file ho to select, folder ho to us ki saari buildings chamkao
  function showInCity(path: string) {
    const file = data?.files.find((f) => f.path === path);
    if (file) {
      setSelected(file);
    } else if (data) {
      setHighlighted(data.files.filter((f) => f.path.startsWith(`${path}/`)).map((f) => f.path));
    }
    setOverviewOpen(false);
  }

  if (errorCode === GUEST_REPO_LIMIT_CODE) {
    return <GuestRepoLimit owner={owner} repo={repo} message={error} />;
  }

  if (error) {
    return (
      <main className="theme-fade flex min-h-screen animate-fade-in flex-col items-center justify-center gap-4 px-6 text-center">
        <FontAwesomeIcon icon={faTriangleExclamation} className="text-4xl text-danger" />
        <p className="text-lg text-danger">{error}</p>
        <Link href="/" className="text-accent hover:underline">
          <FontAwesomeIcon icon={faArrowLeft} className="mr-1" />
          Try another repo
        </Link>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="theme-fade flex min-h-screen animate-fade-in flex-col items-center justify-center gap-4">
        <FontAwesomeIcon icon={faCity} className="animate-bounce text-5xl text-accent" />
        <p className="text-ink-2">Building {owner}/{repo}...</p>
        <div className="h-1 w-48 overflow-hidden rounded-full bg-surface-2">
          <div className="h-full w-1/3 animate-[fade-in_1s_ease-in-out_infinite_alternate] rounded-full bg-accent" />
        </div>
      </main>
    );
  }

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-page">
      <div className="absolute inset-0 animate-fade-in">
        <CityScene
          files={data.files}
          theme={theme}
          selectedPath={selected?.path ?? null}
          highlightedPaths={highlighted}
          onHover={setHovered}
          onSelect={setSelected}
        />
      </div>

      {/* Header bar */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 p-2 sm:p-3">
        <div className="pointer-events-auto flex animate-slide-down items-center justify-between gap-2 rounded-xl border border-line bg-surface/80 px-2.5 py-2 text-ink shadow-lg backdrop-blur sm:gap-4 sm:px-4">
          {/* Left: logo + repo */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-4">
            <Link href="/" className="group flex shrink-0 items-center gap-2 font-bold" title="Back to home">
              <FontAwesomeIcon icon={faArrowLeft} className="text-sm text-ink-3 transition group-hover:-translate-x-0.5 group-hover:text-accent" />
              <span className="hidden h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent-ink sm:flex">
                <FontAwesomeIcon icon={faCity} />
              </span>
              <span className="hidden sm:inline">
                Repo<span className="text-accent">City</span>
              </span>
            </Link>

            <span className="hidden h-6 w-px shrink-0 bg-line sm:block" aria-hidden="true" />

            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold">
                <span className="hidden text-ink-2 sm:inline">{data.owner}/</span>
                {data.name}
              </h1>
              <p className="truncate whitespace-nowrap text-xs text-ink-3">
                {data.fileCount} files · <FontAwesomeIcon icon={faStar} className="text-amber-400" />{' '}
                {data.stars.toLocaleString()}
                <span className="hidden sm:inline"> · {data.cached ? 'cached' : 'fresh'}</span>
              </p>
            </div>
          </div>

          {/* Right: actions */}
          <nav className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => (chatOpen ? closeChat() : setChatOpen(true))}
              aria-pressed={chatOpen}
              aria-label="Ask the repo"
              title="Ask the repo"
              className={`flex h-9 min-w-9 items-center justify-center rounded-lg px-2.5 text-xs font-semibold transition sm:px-3 ${
                chatOpen
                  ? 'bg-accent-soft text-accent-ink ring-1 ring-accent'
                  : 'bg-accent text-white hover:brightness-110'
              }`}
            >
              <FontAwesomeIcon icon={faComments} />
              <span className="ml-1.5 hidden sm:inline">Ask the repo</span>
            </button>
            <button
              onClick={() => setOverviewOpen(true)}
              aria-label="Overview"
              title="Overview"
              className="flex h-9 min-w-9 items-center justify-center rounded-lg border border-line px-2.5 text-xs font-semibold text-ink-2 transition hover:border-accent hover:text-accent-ink sm:px-3"
            >
              <FontAwesomeIcon icon={faMap} />
              <span className="ml-1.5 hidden sm:inline">Overview</span>
            </button>
            <ThemeToggle />
            <UserMenu />
          </nav>
        </div>
      </header>

      {/* Project overview: scope, diagram, architecture, folders */}
      {overviewOpen && (
        <OverviewPanel
          owner={data.owner}
          repo={data.name}
          files={data.files}
          onClose={() => setOverviewOpen(false)}
          onSelectPath={showInCity}
        />
      )}

      {/* AI chat */}
      {chatOpen && (
        <ChatPanel
          owner={data.owner}
          repo={data.name}
          selectedPath={selected?.path ?? null}
          onClose={closeChat}
          onHighlight={setHighlighted}
          onSelectPath={selectByPath}
        />
      )}

      {/* Hover tooltip */}
      {hovered && (
        <div
          key={hovered.path}
          className="pointer-events-none absolute bottom-4 left-1/2 z-10 -translate-x-1/2 animate-fade-in rounded-lg border border-line bg-surface/90 px-4 py-2 text-sm text-ink shadow-lg backdrop-blur"
        >
          <p className="font-mono">{hovered.path}</p>
          <p className="text-xs text-ink-2">{hovered.language} · {formatSize(hovered.size)}</p>
        </div>
      )}

      {/* AI summary panel */}
      {selected && (
        <FileSummaryPanel
          owner={data.owner}
          repo={data.name}
          file={selected}
          onClose={() => setSelected(null)}
          onSelectPath={selectByPath}
        />
      )}
    </main>
  );
}
