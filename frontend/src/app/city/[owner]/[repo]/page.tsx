import { Suspense } from 'react';
import { CityView } from '@/components/city/CityView';

export default function CityPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center text-gray-400">
          Loading...
        </main>
      }
    >
      <CityView />
    </Suspense>
  );
}