'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleInfo, faTriangleExclamation, faXmark } from '@fortawesome/free-solid-svg-icons';

const MESSAGES = {
  failed: { text: 'GitHub login failed. Please try again.', icon: faTriangleExclamation, isError: true },
  cancelled: { text: 'Login cancelled. You can keep exploring as a guest.', icon: faCircleInfo, isError: false },
} as const;

type NoticeKind = keyof typeof MESSAGES;

// Login ke baad ?login=failed ya ?login=cancelled aaye to chhota sa paigham dikhao
export function LoginNotice() {
  const searchParams = useSearchParams();
  const [kind, setKind] = useState<NoticeKind | null>(null);

  useEffect(() => {
    const value = searchParams.get('login');
    if (value !== 'failed' && value !== 'cancelled') return;

    setKind(value);

    // URL se ?login=... hata do (refresh par dobara na dikhe)
    const url = new URL(window.location.href);
    url.searchParams.delete('login');
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);

    const timer = window.setTimeout(() => setKind(null), 6000);
    return () => window.clearTimeout(timer);
  }, [searchParams]);

  if (!kind) return null;

  const message = MESSAGES[kind];

  return (
    <div
      role="status"
      className={`fixed left-1/2 top-20 z-50 flex -translate-x-1/2 animate-slide-down items-center gap-3 rounded-xl border px-4 py-2 text-sm shadow-xl ${
        message.isError ? 'border-danger bg-danger-soft text-danger' : 'border-line bg-surface text-ink'
      }`}
    >
      <FontAwesomeIcon icon={message.icon} />
      <span>{message.text}</span>
      <button onClick={() => setKind(null)} aria-label="Dismiss" className="opacity-70 transition hover:opacity-100">
        <FontAwesomeIcon icon={faXmark} />
      </button>
    </div>
  );
}
