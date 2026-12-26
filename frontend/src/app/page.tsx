import { RepoSearch } from '@/components/home/RepoSearch';

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6">
      <div className="w-full max-w-xl text-center">
        <h1 className="text-5xl font-bold tracking-tight">
          Repo<span className="text-sky-400">City</span>
        </h1>
        <p className="mt-4 text-gray-400">
          Explore any GitHub repository as a 3D city. Every file is a building, every folder a district.
        </p>
        <RepoSearch />
      </div>
    </main>
  );
}