'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { sendChatMessage, ApiError } from '@/lib/api';
import type { ChatMessage } from '@/types';

interface ChatEntry extends ChatMessage {
  relatedFiles?: string[];
  readFiles?: string[];
  isError?: boolean;
}

interface ChatPanelProps {
  owner: string;
  repo: string;
  selectedPath: string | null;
  onClose: () => void;
  onHighlight: (paths: string[]) => void;
  onSelectPath: (path: string) => void;
}

const SUGGESTIONS = [
  'What does this project do?',
  'Where does the app start?',
  'Which files are the most important?',
];

export function ChatPanel({ owner, repo, selectedPath, onClose, onHighlight, onSelectPath }: ChatPanelProps) {
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [inputError, setInputError] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<AbortController | null>(null);

  // Naya message aaye to neeche scroll karo
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [entries, loading]);

  // Panel band ho to chalti request cancel
  useEffect(() => () => controllerRef.current?.abort(), []);

  async function ask(question: string) {
    const message = question.trim();
    if (!message) {
      setInputError('Type a question first');
      return;
    }
    if (loading) return;

    // Sirf asli baatein history mein jayein (errors nahi)
    const history: ChatMessage[] = entries
      .filter((entry) => !entry.isError)
      .map(({ role, content }) => ({ role, content }));

    setEntries((current) => [...current, { role: 'user', content: message }]);
    setInput('');
    setInputError('');
    setLoading(true);

    const controller = new AbortController();
    controllerRef.current = controller;

    try {
      const reply = await sendChatMessage(owner, repo, { message, history, selectedPath }, controller.signal);
      setEntries((current) => [
        ...current,
        { role: 'assistant', content: reply.answer, relatedFiles: reply.relatedFiles, readFiles: reply.readFiles },
      ]);
      onHighlight(reply.relatedFiles); // jawab wali buildings chamkao
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setEntries((current) => [
        ...current,
        {
          role: 'assistant',
          content: err instanceof ApiError ? err.message : 'Something went wrong',
          isError: true,
        },
      ]);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(input);
  }

  return (
    <aside className="absolute bottom-4 left-4 top-32 z-10 flex w-96 flex-col rounded-lg bg-gray-900/90 backdrop-blur">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-800 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold">💬 Ask the repo</h2>
          <p className="text-xs text-gray-500">
            {selectedPath ? `Looking at ${selectedPath.split('/').pop()}` : 'Ask anything about this codebase'}
          </p>
        </div>
        <button onClick={onClose} aria-label="Close chat" className="text-gray-400 hover:text-white">✕</button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm">
        {entries.length === 0 && (
          <div className="space-y-2">
            <p className="text-gray-400">Try a question:</p>
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => void ask(suggestion)}
                className="block w-full rounded bg-gray-800 px-3 py-2 text-left text-gray-300 hover:bg-gray-700"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        {entries.map((entry, index) => (
          <div key={index} className={entry.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
            <div
              className={
                entry.role === 'user'
                  ? 'max-w-[85%] rounded-lg bg-sky-500 px-3 py-2 text-gray-950'
                  : entry.isError
                    ? 'max-w-[85%] rounded-lg bg-red-950 px-3 py-2 text-red-300'
                    : 'max-w-[85%] rounded-lg bg-gray-800 px-3 py-2 text-gray-200'
              }
            >
              {entry.readFiles && entry.readFiles.length > 0 && (
                <p className="mb-1 text-[11px] text-gray-500">
                  📖 Read {entry.readFiles.map((path) => path.split('/').pop()).join(', ')}
                </p>
              )}
              <p className="whitespace-pre-wrap leading-relaxed">{entry.content}</p>

              {entry.relatedFiles && entry.relatedFiles.length > 0 && (
                <div className="mt-2 flex flex-col gap-1">
                  {entry.relatedFiles.map((path) => (
                    <button
                      key={path}
                      onClick={() => onSelectPath(path)}
                      className="truncate rounded bg-gray-900 px-2 py-1 text-left font-mono text-xs text-amber-300 hover:bg-gray-950"
                    >
                      → {path}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && <p className="animate-pulse text-sky-400">🤖 Reading files and thinking...</p>}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="border-t border-gray-800 p-3">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(event) => {
              setInput(event.target.value);
              if (inputError) setInputError('');
            }}
            maxLength={1000}
            placeholder="e.g. Where is routing handled?"
            aria-describedby="chat-input-error"
            className="flex-1 rounded border border-gray-700 bg-gray-950 px-3 py-2 text-sm outline-none focus:border-sky-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded bg-sky-500 px-3 py-2 text-sm font-semibold text-gray-950 hover:bg-sky-400 disabled:opacity-50"
          >
            Send
          </button>
        </div>
        <p id="chat-input-error" aria-live="polite" className="mt-1 min-h-4 text-xs text-red-400">
          {inputError}
        </p>
      </form>
    </aside>
  );
}
