'use client';

import { useEffect, useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCheck,
  faCode,
  faDownload,
  faFileCode,
  faRotateRight,
} from '@fortawesome/free-solid-svg-icons';
import { getRepoDiagrams, ApiError } from '@/lib/api';
import { buildActivityChart, buildClassChart, buildSequenceChart, buildUseCaseChart } from '@/lib/umlCharts';
import { MermaidView } from './MermaidView';
import type { RepoDiagrams } from '@/types';

type TabKey = 'useCase' | 'class' | 'activity' | 'sequence';

// Har diagram ke saath ek chhoti si "yeh kya hai" (students ke liye)
const TABS: { key: TabKey; label: string; explain: string; read: string }[] = [
  {
    key: 'useCase',
    label: 'Use Case',
    explain: 'Who uses the system and what they can do with it.',
    read: 'Dashed boxes are actors (people or other systems, outside the box). Rounded shapes inside the box are use cases (goals). "include" means one use case always uses another; "extend" means it sometimes adds to it.',
  },
  {
    key: 'class',
    label: 'Class',
    explain: 'The main building blocks of the code and how they are connected.',
    read: 'Each box is a class with its attributes (top) and methods (bottom). + is public, - is private, # is protected. Hollow triangle = inheritance, dotted triangle = implements an interface, filled diamond = composition, hollow diamond = aggregation, dotted arrow = depends on.',
  },
  {
    key: 'activity',
    label: 'Activity',
    explain: 'The main task of the app, step by step, with its decisions.',
    read: 'Green circle is the start, red double circle is the end. Rounded boxes are actions, diamonds are decisions with "yes/no" style paths.',
  },
  {
    key: 'sequence',
    label: 'Sequence',
    explain: 'Who talks to whom, and in what order, for that same main task.',
    read: 'Each column is a participant. Read from top to bottom. Solid arrows are requests (calls), dashed arrows are replies. Numbers show the order.',
  },
];

interface UmlDiagramsProps {
  owner: string;
  repo: string;
  onSelectPath: (path: string) => void;
}

export function UmlDiagrams({ owner, repo, onSelectPath }: UmlDiagramsProps) {
  const [diagrams, setDiagrams] = useState<RepoDiagrams | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [tab, setTab] = useState<TabKey>('useCase');
  const [svg, setSvg] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    getRepoDiagrams(owner, repo, refreshKey > 0, controller.signal)
      .then(setDiagrams)
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof ApiError ? err.message : 'Could not create the diagrams');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [owner, repo, refreshKey]);

  // Har tab ka mermaid code (hum khud banate hain, AI se seedha nahi)
  const chart = useMemo(() => {
    if (!diagrams) return '';
    if (tab === 'useCase') return diagrams.useCase.actors.length ? buildUseCaseChart(diagrams.useCase) : '';
    if (tab === 'class') return diagrams.classDiagram.classes.length ? buildClassChart(diagrams.classDiagram) : '';
    if (tab === 'activity') return diagrams.activity.steps.length ? buildActivityChart(diagrams.activity) : '';
    return diagrams.sequence.participants.length ? buildSequenceChart(diagrams.sequence) : '';
  }, [diagrams, tab]);

  const current = TABS.find((t) => t.key === tab)!;

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(chart);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  function downloadSvg() {
    if (!svg) return;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${repo}-${tab}-diagram.svg`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <p className="animate-pulse text-sm text-ink-3">AI is reading the code and drawing 4 UML diagrams...</p>
        <div className="h-56 animate-pulse rounded-lg bg-surface-2" />
      </div>
    );
  }

  if (error || !diagrams) {
    return (
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-danger">{error || 'No diagrams'}</span>
        <button onClick={() => setRefreshKey((k) => k + 1)} className="text-accent hover:underline">
          Try again
        </button>
      </div>
    );
  }

  const linkedClasses = diagrams.classDiagram.classes.filter((c) => c.path);

  return (
    <div>
      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="UML diagram type">
        {TABS.map((item) => (
          <button
            key={item.key}
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => {
              setTab(item.key);
              setSvg('');
            }}
            className={`rounded-full px-3 py-1 text-sm transition ${
              tab === item.key
                ? 'bg-accent text-white'
                : 'border border-line text-ink-2 hover:border-accent hover:text-accent'
            }`}
          >
            {item.label}
          </button>
        ))}

        <div className="ml-auto flex items-center gap-3 text-ink-3">
          <button onClick={copyCode} disabled={!chart} title="Copy Mermaid code" aria-label="Copy Mermaid code" className="transition hover:text-accent">
            <FontAwesomeIcon icon={copied ? faCheck : faCode} />
          </button>
          <button onClick={downloadSvg} disabled={!svg} title="Download SVG" aria-label="Download SVG" className="transition hover:text-accent">
            <FontAwesomeIcon icon={faDownload} />
          </button>
          <button
            onClick={() => setRefreshKey((k) => k + 1)}
            title="Draw again"
            aria-label="Draw diagrams again"
            className="transition hover:text-accent"
          >
            <FontAwesomeIcon icon={faRotateRight} />
          </button>
        </div>
      </div>

      {/* Yeh diagram kya hai */}
      <div key={tab} className="mt-3 animate-fade-in">
        <p className="text-sm font-medium text-ink">
          {current.explain}
          {tab === 'activity' && diagrams.activity.title && <span className="text-ink-3"> ({diagrams.activity.title})</span>}
          {tab === 'sequence' && diagrams.sequence.title && <span className="text-ink-3"> ({diagrams.sequence.title})</span>}
        </p>
        <p className="mt-1 text-xs leading-5 text-ink-3">{current.read}</p>

        <div className="mt-3">
          {chart ? (
            <MermaidView chart={chart} onSvg={setSvg} />
          ) : (
            <p className="rounded-lg bg-surface-2 p-4 text-sm text-ink-3">
              The code did not show enough to draw this diagram.
            </p>
          )}
        </div>

        {/* Class diagram: class par click = shehar mein us ki file */}
        {tab === 'class' && linkedClasses.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {linkedClasses.map((item) => (
              <button
                key={item.name}
                onClick={() => onSelectPath(item.path!)}
                title={item.path!}
                className="rounded-full border border-line px-2.5 py-1 text-xs text-ink-2 transition hover:border-accent hover:text-accent"
              >
                <FontAwesomeIcon icon={faFileCode} className="mr-1" />
                {item.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <p className="mt-4 text-xs text-ink-3">
        Drawn by {diagrams.model}
        {diagrams.readFiles.length > 0 && ` after reading ${diagrams.readFiles.length} files`}
        {diagrams.cached && ' (saved copy)'}. AI can miss details, so check them against the code.
      </p>
    </div>
  );
}
