'use client';

import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGithub } from '@fortawesome/free-brands-svg-icons';
import { faArrowLeft, faCity, faLock } from '@fortawesome/free-solid-svg-icons';
import { useAuth } from '@/lib/auth';

interface GuestRepoLimitProps {
  owner: string;
  repo: string;
  message: string;
}

// Guest ki aaj ki repos poori: login karo, ya wahi repos dobara dekho
export function GuestRepoLimit({ owner, repo, message }: GuestRepoLimitProps) {
  const { login, guestRepos } = useAuth();

  return (
    <main className="theme-fade flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-md animate-pop-in rounded-2xl border border-line bg-surface p-8 text-center shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-2xl text-accent-ink">
          <FontAwesomeIcon icon={faLock} />
        </div>
        <h1 className="mt-5 text-xl font-bold text-ink">Free guest limit reached</h1>
        <p className="mt-2 text-sm text-ink-2">{message}</p>

        <button
          onClick={() => login(`/city/${owner}/${repo}`)}
          className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl bg-[#24292f] px-4 py-3 font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-[#1b1f23] dark:bg-white dark:text-[#24292f] dark:hover:bg-gray-100"
        >
          <FontAwesomeIcon icon={faGithub} className="text-lg" />
          Continue with GitHub to open {owner}/{repo}
        </button>

        {guestRepos.length > 0 && (
          <div className="mt-6 text-left">
            <p className="text-xs text-ink-3">Or go back to the repos you opened today:</p>
            <div className="mt-2 space-y-2">
              {guestRepos.map((key) => (
                <Link
                  key={key}
                  href={`/city/${key}`}
                  className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm text-ink transition hover:border-accent hover:text-accent"
                >
                  <FontAwesomeIcon icon={faCity} className="text-ink-3" />
                  {key}
                </Link>
              ))}
            </div>
          </div>
        )}

        <Link href="/" className="mt-6 inline-block text-sm text-ink-3 transition hover:text-ink">
          <FontAwesomeIcon icon={faArrowLeft} className="mr-1" />
          Home
        </Link>
      </div>
    </main>
  );
}
