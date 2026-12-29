import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginCard } from '@/components/auth/LoginCard';

export const metadata: Metadata = {
  title: 'Login | RepoCity',
};

export default function LoginPage() {
  return (
    <main className="theme-fade relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-16">
      {/* Halki si roshni peeche */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/3 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/15 blur-3xl"
      />
      <Suspense fallback={null}>
        <LoginCard />
      </Suspense>
    </main>
  );
}
