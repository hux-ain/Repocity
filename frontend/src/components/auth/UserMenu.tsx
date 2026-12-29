'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { forgetGuest } from '@/lib/guest';
import { getLoginPageUrl } from '@/lib/api';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGithub } from '@fortawesome/free-brands-svg-icons';
import { faDoorOpen, faRightFromBracket, faUser, faUserSecret } from '@fortawesome/free-solid-svg-icons';
import { useAuth } from '@/lib/auth';

export function UserMenu({ className = '' }: { className?: string }) {
  const { user, loading, loginEnabled, logout, guestRepoLimit, guestRepos, guestQuestionLimit, guestQuestionsLeft } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Bahar click ya Escape = menu band
  useEffect(() => {
    if (!open) return;

    function handleClick(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  if (loading) {
    return <div className={`h-9 w-9 animate-pulse rounded-full bg-surface-2 ${className}`} aria-hidden="true" />;
  }

  if (!loginEnabled) return null; // server par login set nahi hai

  // Guest: chhota menu (login karo, ya guest mode se bahar niklo)
  if (!user) {
    return (
      <div ref={menuRef} className={`relative ${className}`}>
        <button
          onClick={() => setOpen((value) => !value)}
          aria-label="Guest menu"
          aria-expanded={open}
          aria-haspopup="menu"
          className="flex h-9 items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm font-medium text-ink transition hover:border-accent hover:text-accent"
        >
          <FontAwesomeIcon icon={faUserSecret} />
          <span className="hidden sm:inline">Guest</span>
        </button>

        {open && (
          <div
            role="menu"
            className="absolute right-0 top-11 z-30 w-64 origin-top-right animate-pop-in rounded-xl border border-line bg-surface p-2 text-ink shadow-xl"
          >
            <div className="border-b border-line px-2 pb-2">
              <p className="text-sm font-semibold">You are exploring as a guest</p>
              {guestRepoLimit !== null && (
                <p className="mt-1 text-xs text-ink-3">
                  Repos today: {Math.min(guestRepos.length, guestRepoLimit)} of {guestRepoLimit}
                  {guestQuestionLimit !== null && guestQuestionsLeft !== null &&
                    ` · AI questions left: ${guestQuestionsLeft} of ${guestQuestionLimit}`}
                </p>
              )}
            </div>
            <Link
              role="menuitem"
              href={getLoginPageUrl(pathname)}
              onClick={() => setOpen(false)}
              className="mt-1 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-ink transition hover:bg-accent-soft hover:text-accent-ink"
            >
              <FontAwesomeIcon icon={faGithub} />
              Login with GitHub
            </Link>
            <button
              role="menuitem"
              onClick={() => {
                forgetGuest();
                setOpen(false);
                window.location.assign('/login');
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-ink-2 transition hover:bg-danger-soft hover:text-danger"
            >
              <FontAwesomeIcon icon={faDoorOpen} />
              Exit guest mode
            </button>
          </div>
        )}
      </div>
    );
  }

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
    forgetGuest();
    setOpen(false);
    window.location.assign('/login'); // poora reload: purani state saaf, 3D scene aaram se band

  }

  return (
    <div ref={menuRef} className={`relative ${className}`}>
      <button
        onClick={() => setOpen((value) => !value)}
        aria-label="Account menu"
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-line bg-surface text-ink-2 transition hover:scale-110 hover:border-accent"
      >
        {user.avatarUrl ? (
          <Image src={user.avatarUrl} alt="" width={36} height={36} className="h-full w-full object-cover" />
        ) : (
          <FontAwesomeIcon icon={faUser} />
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-11 z-30 w-56 origin-top-right animate-pop-in rounded-xl border border-line bg-surface p-2 text-ink shadow-xl"
        >
          <div className="border-b border-line px-2 pb-2">
            <p className="truncate text-sm font-semibold">{user.name ?? user.username}</p>
            <p className="truncate text-xs text-ink-3">
              <FontAwesomeIcon icon={faGithub} className="mr-1" />@{user.username}
            </p>
          </div>
          <button
            role="menuitem"
            onClick={handleLogout}
            disabled={loggingOut}
            className="mt-1 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-ink-2 transition hover:bg-danger-soft hover:text-danger disabled:opacity-50"
          >
            <FontAwesomeIcon icon={faRightFromBracket} />
            {loggingOut ? 'Logging out...' : 'Logout'}
          </button>
        </div>
      )}
    </div>
  );
}
