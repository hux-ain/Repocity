'use client';

import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGithub } from '@fortawesome/free-brands-svg-icons';
import { faArrowRight } from '@fortawesome/free-solid-svg-icons';
import { useAuth } from '@/lib/auth';

// Guest ke liye: apni repos dekhne ke liye GitHub connect karo
export function ConnectGitHubBanner() {
  const { user, loading, loginEnabled } = useAuth();

  if (loading || user || !loginEnabled) return null;

  return (
    <Link
      href="/login"
      className="group mt-8 flex animate-fade-up items-center gap-4 rounded-xl border border-line bg-surface px-5 py-4 text-left transition hover:-translate-y-0.5 hover:border-accent [animation-delay:200ms]"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#24292f] text-lg text-white dark:bg-white dark:text-[#24292f]">
        <FontAwesomeIcon icon={faGithub} />
      </span>
      <span className="flex-1">
        <span className="block text-sm font-semibold text-ink">Connect your GitHub</span>
        <span className="block text-xs text-ink-3">See all your repositories here and build their cities in one click.</span>
      </span>
      <FontAwesomeIcon icon={faArrowRight} className="text-ink-3 transition group-hover:translate-x-1 group-hover:text-accent" />
    </Link>
  );
}
