'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGithub } from '@fortawesome/free-brands-svg-icons';
import {
  faArrowRight,
  faCodeFork,
  faMagnifyingGlass,
  faRotateRight,
  faStar,
} from '@fortawesome/free-solid-svg-icons';
import { getMyRepos, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { languageColor, timeAgo } from '@/lib/repoMeta';
import type { UserRepo } from '@/types';

const FIRST_PAGE = 8;

export function MyRepos() {
  const { user } = useAuth();
  const [repos, setRepos] = useState<UserRepo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!user) return;

    const controller = new AbortController();
    setLoading(true);
    setError('');

    getMyRepos(reloadKey > 0, controller.signal)
      .then(setRepos)
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof ApiError ? err.message : 'Could not load your repositories');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [user, reloadKey]);

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) return repos;
    return repos.filter(
      (repo) =>
        repo.name.toLowerCase().includes(text) ||
        (repo.description ?? '').toLowerCase().includes(text) ||
        (repo.language ?? '').toLowerCase().includes(text)
    );
  }, [repos, query]);

  if (!user) return null;

  const visible = showAll || query ? filtered : filtered.slice(0, FIRST_PAGE);

  return (
    <section className="mt-10 animate-fade-up text-left">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-ink-2">
          <FontAwesomeIcon icon={faGithub} className="mr-2 text-accent" />
          Your repositories {repos.length > 0 && <span className="text-ink-3">({repos.length})</span>}
        </h2>
        <button
          onClick={() => setReloadKey((key) => key + 1)}
          disabled={loading}
          aria-label="Refresh repositories"
          title="Refresh from GitHub"
          className="text-ink-3 transition hover:text-accent disabled:opacity-50"
        >
          <FontAwesomeIcon icon={faRotateRight} spin={loading} />
        </button>
      </div>

      {repos.length > FIRST_PAGE && (
        <div className="relative mb-3">
          <FontAwesomeIcon
            icon={faMagnifyingGlass}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-ink-3"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a repository..."
            aria-label="Find a repository"
            className="w-full rounded-lg border border-line bg-surface py-2 pl-8 pr-3 text-sm text-ink outline-none transition placeholder:text-ink-3 focus:border-accent"
          />
        </div>
      )}

      {error && <p className="rounded-lg border border-danger bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>}

      {loading && repos.length === 0 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-24 animate-pulse rounded-xl border border-line bg-surface" />
          ))}
        </div>
      )}

      {!loading && !error && repos.length === 0 && (
        <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-ink-3">
          No public repositories yet. Push one to GitHub and refresh.
        </p>
      )}

      {visible.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {visible.map((repo, index) => (
            <Link
              key={`${repo.owner}/${repo.name}`}
              href={`/city/${repo.owner}/${repo.name}`}
              className="group flex animate-fade-up flex-col rounded-xl border border-line bg-surface px-4 py-3 transition hover:-translate-y-0.5 hover:border-accent"
              style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-semibold text-ink">{repo.name}</p>
                <FontAwesomeIcon
                  icon={faArrowRight}
                  className="shrink-0 text-xs text-ink-3 opacity-0 transition group-hover:translate-x-0.5 group-hover:text-accent group-hover:opacity-100"
                />
              </div>
              <p className="mt-1 line-clamp-2 min-h-8 text-xs text-ink-2">{repo.description ?? 'No description'}</p>
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
                {repo.language && (
                  <span>
                    <span
                      className="mr-1 inline-block h-2.5 w-2.5 rounded-full align-middle"
                      style={{ backgroundColor: languageColor(repo.language) }}
                    />
                    {repo.language}
                  </span>
                )}
                {repo.stars > 0 && (
                  <span>
                    <FontAwesomeIcon icon={faStar} className="mr-1 text-gold" />
                    {repo.stars.toLocaleString()}
                  </span>
                )}
                {repo.fork && (
                  <span>
                    <FontAwesomeIcon icon={faCodeFork} className="mr-1" />
                    fork
                  </span>
                )}
                {repo.pushedAt && <span>Updated {timeAgo(repo.pushedAt)}</span>}
              </p>
            </Link>
          ))}
        </div>
      )}

      {query && filtered.length === 0 && (
        <p className="py-4 text-center text-sm text-ink-3">No repository matches &quot;{query}&quot;</p>
      )}

      {!showAll && !query && filtered.length > FIRST_PAGE && (
        <button
          onClick={() => setShowAll(true)}
          className="mt-3 w-full rounded-lg border border-line py-2 text-sm text-ink-2 transition hover:border-accent hover:text-accent"
        >
          Show all {filtered.length} repositories
        </button>
      )}
    </section>
  );
}
