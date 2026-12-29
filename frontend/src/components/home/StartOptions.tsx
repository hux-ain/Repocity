'use client';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGithub } from '@fortawesome/free-brands-svg-icons';
import { faCheck, faClock, faShieldHalved, faUserSecret } from '@fortawesome/free-solid-svg-icons';
import { useAuth } from '@/lib/auth';

// Guest ko do raste dikhao: bina login ke ghoomo, ya GitHub se login karo.
// Login wale ko yeh card nahi dikhta (un ke liye "Recent cities" hai).
export function StartOptions() {
  const { user, loading, loginEnabled, login, guestQuestionLimit } = useAuth();

  if (loading || user || !loginEnabled) return null;

  const freeQuestions = guestQuestionLimit ?? 3;

  return (
    <section className="mt-10 animate-fade-up text-left [animation-delay:200ms]">
      <div className="grid gap-3 sm:grid-cols-2">
        {/* Guest */}
        <div className="flex flex-col rounded-xl border border-line bg-surface p-5">
          <h2 className="font-semibold text-ink">
            <FontAwesomeIcon icon={faUserSecret} className="mr-2 text-ink-3" />
            Explore as a guest
          </h2>
          <ul className="mt-3 flex-1 space-y-2 text-sm text-ink-2">
            <Feature>Any public repository</Feature>
            <Feature>3D city, AI file summaries and overview</Feature>
            <Feature>{freeQuestions} free chat questions a day</Feature>
          </ul>
          <p className="mt-4 text-xs text-ink-3">No sign-up. Just paste a repo above.</p>
        </div>

        {/* Login */}
        <div className="relative flex flex-col rounded-xl border border-accent bg-surface p-5 shadow-lg">
          <span className="absolute -top-2.5 right-4 rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
            Recommended
          </span>
          <h2 className="font-semibold text-ink">
            <FontAwesomeIcon icon={faGithub} className="mr-2" />
            Login with GitHub
          </h2>
          <ul className="mt-3 flex-1 space-y-2 text-sm text-ink-2">
            <Feature>Keep asking after the free questions</Feature>
            <Feature>Your chats are saved per repo</Feature>
            <Feature>Your recent cities on the home page</Feature>
            <li className="text-ink-3">
              <FontAwesomeIcon icon={faClock} className="mr-2 w-3" />
              Private repos: coming soon
            </li>
          </ul>
          <button
            onClick={() => login()}
            className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white transition hover:brightness-110"
          >
            <FontAwesomeIcon icon={faGithub} />
            Login with GitHub
          </button>
        </div>
      </div>

      <p className="mt-3 text-center text-xs text-ink-3">
        <FontAwesomeIcon icon={faShieldHalved} className="mr-1" />
        We only read your public GitHub profile. No passwords, no access to your code, no tokens stored.
      </p>
    </section>
  );
}

function Feature({ children }: { children: React.ReactNode }) {
  return (
    <li>
      <FontAwesomeIcon icon={faCheck} className="mr-2 w-3 text-accent" />
      {children}
    </li>
  );
}
