'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { parseRepoInput } from '@/lib/parseRepoInput';

const EXAMPLES = ['laravel/laravel', 'expressjs/express', 'hux-ain/muhammad-ul-hussain'];

export function RepoSearch() {
  const router = useRouter();
  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  function openCity(value: string) {
    const parsed = parseRepoInput(value);

    if (!parsed) {
      setError('Enter a repo like "owner/repo" or a GitHub link');
      return;
    }

    setError('');
    router.push(`/city/${parsed.owner}/${parsed.repo}`);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // page reload na ho
    openCity(input);
  }

  return (
    <div className="mt-8">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="laravel/laravel or https://github.com/..."
          className="flex-1 rounded-lg border border-gray-700 bg-gray-900 px-4 py-3 outline-none focus:border-sky-500"
        />
        <button
          type="submit"
          className="rounded-lg bg-sky-500 px-5 py-3 font-semibold text-gray-950 hover:bg-sky-400"
        >
          Build city
        </button>
      </form>

      {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

      <div className="mt-6 flex flex-wrap justify-center gap-2 text-sm">
        <span className="text-gray-500">Try:</span>
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => openCity(example)}
            className="rounded-full border border-gray-700 px-3 py-1 text-gray-300 hover:border-sky-500 hover:text-sky-400"
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  );
}