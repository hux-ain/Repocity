'use client';

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGithub } from '@fortawesome/free-brands-svg-icons';
import {
  faArrowRight,
  faBookOpen,
  faComments,
  faLock,
  faPaperPlane,
  faRobot,
  faTrashCan,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { clearChatHistory, getChatHistory, sendChatMessage, ApiError, GUEST_LIMIT_CODE } from '@/lib/api';
import { useAuth } from '@/lib/auth';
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
  const {
    user,
    loading: authLoading,
    loginEnabled,
    login,
    guestQuestionLimit,
    guestQuestionsLeft,
    setGuestQuestionsLeft,
  } = useAuth();
  // Guest ke muft sawal khatam = input ki jagah login ka card
  const isGuestLimited = !user && guestQuestionLimit !== null;
  const guestOutOfQuestions = isGuestLimited && guestQuestionsLeft === 0;
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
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

  // Login ho to purani chat wapas lao
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;

    const controller = new AbortController();
    setHistoryLoading(true);

    getChatHistory(owner, repo, controller.signal)
      .then((messages) =>
        setEntries(
          messages.map((message) => ({
            role: message.role,
            content: message.content,
            relatedFiles: message.relatedFiles,
            readFiles: message.readFiles,
          }))
        )
      )
      .catch(() => {
        // History na mile to khali chat se shuru (chat phir bhi chalti hai)
      })
      .finally(() => {
        if (!controller.signal.aborted) setHistoryLoading(false);
      });

    return () => controller.abort();
  }, [userId, owner, repo]);

  async function handleClear() {
    setClearing(true);
    try {
      await clearChatHistory(owner, repo);
      setEntries([]);
      onHighlight([]);
    } catch (err) {
      setInputError(err instanceof ApiError ? err.message : 'Could not clear the chat');
    } finally {
      setClearing(false);
      setConfirmClear(false);
    }
  }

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
    if (loading || historyLoading || guestOutOfQuestions) return;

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
      if (reply.guestQuestionsLeft !== null) setGuestQuestionsLeft(reply.guestQuestionsLeft);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;

      // Muft sawal khatam: sawal wapas box mein, aur login ka card dikhao
      if (err instanceof ApiError && err.code === GUEST_LIMIT_CODE) {
        setEntries((current) => current.slice(0, -1));
        setInput(message);
        setGuestQuestionsLeft(0);
        return;
      }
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
    <aside className="absolute inset-x-2 bottom-2 z-10 flex h-[62dvh] animate-fade-up flex-col rounded-xl border border-line bg-surface/95 text-ink shadow-2xl backdrop-blur sm:inset-x-auto sm:bottom-4 sm:left-3 sm:top-20 sm:h-auto sm:w-96 sm:animate-slide-in-left sm:bg-surface/90">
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
        <div className="flex items-center gap-3">
          {user && entries.length > 0 && !loading &&
            (confirmClear ? (
              <div className="flex animate-pop-in items-center gap-1 text-xs">
                <span className="text-ink-3">Clear chat?</span>
                <button
                  onClick={() => void handleClear()}
                  disabled={clearing}
                  className="rounded px-2 py-0.5 font-medium text-danger transition hover:bg-danger-soft disabled:opacity-50"
                >
                  {clearing ? '...' : 'Yes'}
                </button>
                <button
                  onClick={() => setConfirmClear(false)}
                  className="rounded px-2 py-0.5 text-ink-2 transition hover:bg-surface-2"
                >
                  No
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmClear(true)}
                aria-label="Clear saved chat"
                title="Clear saved chat"
                className="text-ink-3 transition hover:text-danger"
              >
                <FontAwesomeIcon icon={faTrashCan} />
              </button>
            ))}
          <button onClick={onClose} aria-label="Close chat" className="text-ink-3 transition hover:rotate-90 hover:text-ink">
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm">
        {historyLoading && (
          <p className="animate-pulse text-ink-3">
            <FontAwesomeIcon icon={faComments} className="mr-2" />
            Loading your saved chat...
          </p>
        )}

        {entries.length === 0 && !historyLoading && (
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

            {!authLoading && !user && loginEnabled && (
              <button
                onClick={() => login()}
                className="mt-4 w-full animate-fade-up rounded-lg border border-dashed border-line px-3 py-2 text-left text-xs text-ink-3 transition hover:border-accent hover:text-ink [animation-delay:200ms]"
              >
                <FontAwesomeIcon icon={faGithub} className="mr-2" />
                Login with GitHub to save this chat and keep asking after the free questions
              </button>
            )}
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

      {/* Guest ke sawal khatam: login ka card */}
      {guestOutOfQuestions ? (
        <div className="animate-fade-up border-t border-line p-4 text-sm">
          <p className="font-semibold">
            <FontAwesomeIcon icon={faLock} className="mr-2 text-accent" />
            You have used your {guestQuestionLimit} free questions for today
          </p>
          <p className="mt-1 text-xs text-ink-3">
            Login with GitHub to keep asking. Your chats will be saved too. We only read your public profile.
          </p>
          <button
            onClick={() => login()}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-3 py-2 font-medium text-white transition hover:brightness-110"
          >
            <FontAwesomeIcon icon={faGithub} />
            Login with GitHub
          </button>
        </div>
      ) : (
      /* Input: lambi baat khud agli line par jati hai */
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
            className="flex-1 resize-none overflow-y-auto rounded-lg border border-line bg-surface-2 px-3 py-2 text-base leading-5 text-ink outline-none sm:text-sm transition placeholder:text-ink-3 focus:border-accent"
          />
          <button
            type="submit"
            disabled={loading || historyLoading}
            aria-label="Send question"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-white transition hover:brightness-110 disabled:opacity-50"
          >
            <FontAwesomeIcon icon={faPaperPlane} />
          </button>
        </div>
        <p id="chat-input-error" aria-live="polite" className="mt-1 min-h-4 text-xs text-danger">
          {inputError ||
            (isGuestLimited && guestQuestionsLeft !== null ? (
              <span className="text-ink-3">
                {guestQuestionsLeft} of {guestQuestionLimit} free questions left today ·{' '}
                <button type="button" onClick={() => login()} className="text-accent hover:underline">
                  Login for more
                </button>
              </span>
            ) : (
              <span className="text-ink-3">Enter to send · Shift + Enter for a new line</span>
            ))}
        </p>
      </form>
      )}
    </aside>
  );
}
