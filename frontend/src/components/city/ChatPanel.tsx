'use client';

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faArrowRight,
  faBookOpen,
  faComments,
  faPaperPlane,
  faRobot,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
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

const MAX_INPUT_HEIGHT = 160; // is se lamba ho to andar scroll

export function ChatPanel({ owner, repo, selectedPath, onClose, onHighlight, onSelectPath }: ChatPanelProps) {
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [inputError, setInputError] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const controllerRef = useRef<AbortController | null>(null);

  // Naya message aaye to neeche scroll karo
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [entries, loading]);

  // Panel band ho to chalti request cancel
  useEffect(() => () => controllerRef.current?.abort(), []);

  // Likhte waqt box khud lamba ho (line bhar jaye to agli line)
  useEffect(() => {
    const box = inputRef.current;
    if (!box) return;
    box.style.height = 'auto';
    box.style.height = `${Math.min(box.scrollHeight, MAX_INPUT_HEIGHT)}px`;
  }, [input]);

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

  // Enter = bhejo, Shift + Enter = nayi line
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void ask(input);
    }
  }

  return (
    <aside className="absolute bottom-4 left-3 top-20 z-10 flex w-96 animate-slide-in-left flex-col rounded-xl border border-line bg-surface/90 text-ink shadow-2xl backdrop-blur">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold">
            <FontAwesomeIcon icon={faComments} className="mr-2 text-accent" />
            Ask the repo
          </h2>
          <p className="text-xs text-ink-3">
            {selectedPath ? `Looking at ${selectedPath.split('/').pop()}` : 'Ask anything about this codebase'}
          </p>
        </div>
        <button onClick={onClose} aria-label="Close chat" className="text-ink-3 transition hover:rotate-90 hover:text-ink">
          <FontAwesomeIcon icon={faXmark} />
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm">
        {entries.length === 0 && (
          <div className="space-y-2">
            <p className="text-ink-2">Try a question:</p>
            {SUGGESTIONS.map((suggestion, index) => (
              <button
                key={suggestion}
                onClick={() => void ask(suggestion)}
                className="block w-full animate-fade-up rounded-lg border border-line bg-surface-2 px-3 py-2 text-left text-ink-2 transition hover:border-accent hover:text-ink"
                style={{ animationDelay: `${index * 60}ms` }}
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        {entries.map((entry, index) => (
          <div key={index} className={`flex animate-fade-up ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={
                entry.role === 'user'
                  ? 'max-w-[85%] rounded-2xl rounded-br-sm bg-accent px-3 py-2 text-white'
                  : entry.isError
                    ? 'max-w-[85%] rounded-2xl rounded-bl-sm bg-danger-soft px-3 py-2 text-danger'
                    : 'max-w-[85%] rounded-2xl rounded-bl-sm bg-surface-2 px-3 py-2'
              }
            >
              {entry.readFiles && entry.readFiles.length > 0 && (
                <p className="mb-1 text-[11px] text-ink-3">
                  <FontAwesomeIcon icon={faBookOpen} className="mr-1" />
                  Read {entry.readFiles.map((path) => path.split('/').pop()).join(', ')}
                </p>
              )}
              <p className="whitespace-pre-wrap break-words leading-relaxed">{entry.content}</p>

              {entry.relatedFiles && entry.relatedFiles.length > 0 && (
                <div className="mt-2 flex flex-col gap-1">
                  {entry.relatedFiles.map((path) => (
                    <button
                      key={path}
                      onClick={() => onSelectPath(path)}
                      className="truncate rounded bg-surface px-2 py-1 text-left font-mono text-xs text-gold transition hover:translate-x-1"
                    >
                      <FontAwesomeIcon icon={faArrowRight} className="mr-1" />
                      {path}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <p className="animate-pulse text-accent">
            <FontAwesomeIcon icon={faRobot} className="mr-2" />
            Reading files and thinking...
          </p>
        )}
      </div>

      {/* Input: lambi baat khud agli line par jati hai */}
      <form onSubmit={handleSubmit} className="border-t border-line p-3">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            rows={1}
            onChange={(event) => {
              setInput(event.target.value);
              if (inputError) setInputError('');
            }}
            onKeyDown={handleKeyDown}
            maxLength={1000}
            placeholder="e.g. Where is routing handled?"
            aria-label="Your question"
            aria-describedby="chat-input-error"
            className="flex-1 resize-none overflow-y-auto rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm leading-5 text-ink outline-none transition placeholder:text-ink-3 focus:border-accent"
          />
          <button
            type="submit"
            disabled={loading}
            aria-label="Send question"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-white transition hover:brightness-110 disabled:opacity-50"
          >
            <FontAwesomeIcon icon={faPaperPlane} />
          </button>
        </div>
        <p id="chat-input-error" aria-live="polite" className="mt-1 min-h-4 text-xs text-danger">
          {inputError || <span className="text-ink-3">Enter to send · Shift + Enter for a new line</span>}
        </p>
      </form>
    </aside>
  );
}
