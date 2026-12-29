'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGithub } from '@fortawesome/free-brands-svg-icons';
import {
  faCheck,
  faCity,
  faClock,
  faShieldHalved,
  faSpinner,
  faUserSecret,
} from '@fortawesome/free-solid-svg-icons';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useAuth } from '@/lib/auth';
import { rememberGuest } from '@/lib/guest';

// Sirf apni website ke andar ka rasta (doosri site par bhejne ka dhoka na ho)
function safeReturnTo(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/login')) return '/';
  return value;
}

const BENEFITS = [
  'All your public repositories, one click away',
  'Ask the repo without a daily limit',
  'Your chats and recent cities are saved',
];

export function LoginCard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = safeReturnTo(searchParams.get('returnTo'));
  const { user, loading, loginEnabled, login, guestQuestionLimit } = useAuth();
  const [redirecting, setRedirecting] = useState(false);

  // Pehle se login ho to yahan rukne ki zaroorat nahi
  useEffect(() => {
    if (!loading && user) router.replace(returnTo);
  }, [loading, user, returnTo, router]);

  function handleConnect() {
    setRedirecting(true);
    login(returnTo);
  }

  function handleGuest() {
    rememberGuest(); // ab har page par login page nahi aayega (browser band hone tak)
    router.push(returnTo);
  }

  return (
    <>
      <div className="absolute right-6 top-6 animate-fade-in">
        <ThemeToggle />
      </div>

      <div className="relative w-full max-w-sm animate-pop-in rounded-2xl border border-line bg-surface p-8 text-center shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft text-2xl text-accent-ink">
          <FontAwesomeIcon icon={faCity} />
        </div>

        <h1 className="mt-5 text-2xl font-bold text-ink">
          Welcome to Repo<span className="text-accent">City</span>
        </h1>
        <p className="mt-2 text-sm text-ink-2">Connect your GitHub and see your own projects as 3D cities.</p>

        <ul className="mt-6 space-y-2 text-left text-sm text-ink-2">
          {BENEFITS.map((benefit, index) => (
            <li key={benefit} className="flex animate-fade-up gap-2" style={{ animationDelay: `${100 + index * 70}ms` }}>
              <FontAwesomeIcon icon={faCheck} className="mt-1 w-3 shrink-0 text-accent" />
              <span>{benefit}</span>
            </li>
          ))}
        </ul>

        {/* Kis raste se kya milta hai */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="whitespace-nowrap rounded-full bg-accent-soft px-2.5 py-1 font-medium text-accent-ink">
            <FontAwesomeIcon icon={faCheck} className="mr-1" />
            Public repos
          </span>
          <span className="whitespace-nowrap rounded-full border border-line px-2.5 py-1 text-ink-3">
            <FontAwesomeIcon icon={faClock} className="mr-1" />
            Private repos · coming soon
          </span>
        </div>

        {loginEnabled || loading ? (
          <button
            onClick={handleConnect}
            disabled={loading || redirecting || Boolean(user)}
            className="mt-4 flex w-full items-center justify-center gap-3 rounded-xl bg-[#24292f] px-4 py-3 font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-[#1b1f23] disabled:translate-y-0 disabled:opacity-70 dark:bg-white dark:text-[#24292f] dark:hover:bg-gray-100"
          >
            <FontAwesomeIcon icon={redirecting ? faSpinner : faGithub} spin={redirecting} className="text-lg" />
            {redirecting ? 'Opening GitHub...' : 'Continue with GitHub'}
          </button>
        ) : (
          <p className="mt-4 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm text-ink-2">
            GitHub login is not set up on this server yet.
          </p>
        )}

        <div className="my-5 flex items-center gap-3 text-xs text-ink-3">
          <span className="h-px flex-1 bg-line" />
          or
          <span className="h-px flex-1 bg-line" />
        </div>

        <button
          onClick={handleGuest}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-medium text-ink transition hover:border-accent hover:text-accent"
        >
          <FontAwesomeIcon icon={faUserSecret} />
          Continue as guest
        </button>
        <p className="mt-2 text-xs text-ink-3">
          Public repos only{guestQuestionLimit !== null ? ` · ${guestQuestionLimit} free AI questions a day` : ''}
        </p>

        <p className="mt-6 border-t border-line pt-4 text-xs leading-5 text-ink-3">
          <FontAwesomeIcon icon={faShieldHalved} className="mr-1" />
          We only read your public profile. No passwords, no access to your code, no tokens stored.
        </p>
      </div>
    </>
  );
}
