'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRight, faCircleExclamation } from '@fortawesome/free-solid-svg-icons';
import { faGithub } from '@fortawesome/free-brands-svg-icons';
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
        <div className="relative flex-1">
          <FontAwesomeIcon
            icon={faGithub}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-3"
            aria-hidden="true"
          />
          <input
            value={input}
            onChange={(event) => {
              setInput(event.target.value);
              if (error) setError('');
            }}
            placeholder="laravel/laravel or https://github.com/..."
            aria-label="GitHub repository"
            aria-describedby="repo-search-error"
            className="w-full rounded-lg border border-line bg-surface py-3 pl-11 pr-4 text-ink outline-none transition placeholder:text-ink-3 focus:border-accent focus:ring-2 focus:ring-accent/30"
          />
        </div>
        <button
          type="submit"
          className="group flex items-center gap-2 rounded-lg bg-accent px-5 py-3 font-semibold text-white transition hover:brightness-110"
        >
          Build city
          <FontAwesomeIcon icon={faArrowRight} className="transition group-hover:translate-x-0.5" />
        </button>
      </form>

      <p id="repo-search-error" aria-live="polite" className="mt-3 min-h-5 text-sm text-danger">
        {error && (
          <span className="animate-fade-in">
            <FontAwesomeIcon icon={faCircleExclamation} className="mr-1" />
            {error}
          </span>
        )}
      </p>

      <div className="mt-3 flex flex-wrap justify-center gap-2 text-sm">
        <span className="text-ink-3">Try:</span>
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => openCity(example)}
            className="rounded-full border border-line px-3 py-1 text-ink-2 transition hover:border-accent hover:text-accent"
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  );
}
