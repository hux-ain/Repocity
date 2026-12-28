'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faClockRotateLeft, faFile, faStar } from '@fortawesome/free-solid-svg-icons';
import { getRecentRepos } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { RecentRepo } from '@/types';

export function RecentCities() {
  const { user } = useAuth();
  const [repos, setRepos] = useState<RecentRepo[]>([]);

  useEffect(() => {
    if (!user) {
      setRepos([]);
      return;
    }

    const controller = new AbortController();
    getRecentRepos(controller.signal)
      .then(setRepos)
      .catch(() => setRepos([])); // na mile to section hi na dikhe

    return () => controller.abort();
  }, [user]);

  if (!user || repos.length === 0) return null;

  return (
    <section className="mt-10 animate-fade-up text-left">
      <h2 className="mb-3 text-sm font-semibold text-ink-2">
        <FontAwesomeIcon icon={faClockRotateLeft} className="mr-2 text-accent" />
        Your recent cities
      </h2>

      <div className="grid gap-2 sm:grid-cols-2">
        {repos.map((repo, index) => (
          <Link
            key={`${repo.owner}/${repo.name}`}
            href={`/city/${repo.owner}/${repo.name}`}
            className="animate-fade-up rounded-xl border border-line bg-surface px-4 py-3 transition hover:-translate-y-0.5 hover:border-accent"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <p className="truncate text-sm font-semibold text-ink">
              <span className="text-ink-3">{repo.owner}/</span>
              {repo.name}
            </p>
            <p className="mt-1 text-xs text-ink-3">
              <FontAwesomeIcon icon={faFile} className="mr-1" />
              {repo.fileCount} files
              <FontAwesomeIcon icon={faStar} className="ml-3 mr-1 text-gold" />
              {repo.stars.toLocaleString()}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
