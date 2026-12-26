'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { getRepo, ApiError } from '@/lib/api';
import { formatSize } from '@/lib/format';
import { CityScene } from './CityScene';
import { FileSummaryPanel } from './FileSummaryPanel';
import type { RepoCityData, RepoFile } from '@/types';

export function CityView() {
  const { owner, repo } = useParams<{ owner: string; repo: string }>();

  const [data, setData] = useState<RepoCityData | null>(null);
  const [error, setError] = useState('');
  const [hovered, setHovered] = useState<RepoFile | null>(null);
  const [selected, setSelected] = useState<RepoFile | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    setData(null);
    setError('');
    setSelected(null);

    getRepo(owner, repo, controller.signal)
      .then(setData)
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof ApiError ? err.message : 'Something went wrong');
      });

    return () => controller.abort(); // page chhorne par request cancel
  }, [owner, repo]);

  // Connected file par click → us building ko select karo
  function selectByPath(path: string) {
    const file = data?.files.find((f) => f.path === path);
    if (file) setSelected(file);
  }

  if (error) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-lg text-red-400">{error}</p>
        <Link href="/" className="text-sky-400 hover:underline">← Try another repo</Link>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-700 border-t-sky-400" />
        <p className="text-gray-400">Building {owner}/{repo}...</p>
      </main>
    );
  }

  return (
    <main className="relative h-screen w-screen overflow-hidden">
      <CityScene
        files={data.files}
        selectedPath={selected?.path ?? null}
        onHover={setHovered}
        onSelect={setSelected}
      />

      {/* Top bar */}
      <div className="pointer-events-none absolute left-0 top-0 p-4">
        <div className="pointer-events-auto rounded-lg bg-gray-900/80 px-4 py-2 backdrop-blur">
          <Link href="/" className="text-sm text-gray-400 hover:text-sky-400">← RepoCity</Link>
          <h1 className="text-lg font-semibold">{data.owner}/{data.name}</h1>
          <p className="text-xs text-gray-400">
            {data.fileCount} files · ⭐ {data.stars.toLocaleString()} · {data.cached ? 'cached' : 'fresh'}
          </p>
        </div>
      </div>

      {/* Hover tooltip */}
      {hovered && (
        <div className="pointer-events-none absolute bottom-4 left-4 rounded-lg bg-gray-900/90 px-4 py-2 text-sm backdrop-blur">
          <p className="font-mono">{hovered.path}</p>
          <p className="text-xs text-gray-400">{hovered.language} · {formatSize(hovered.size)}</p>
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