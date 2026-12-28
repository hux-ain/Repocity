'use client';

import { useEffect, useState } from 'react';
import { useTheme } from '@/lib/theme';
import type { RepoOverview } from '@/types';

interface FlowDiagramProps {
  flow: RepoOverview['flow'];
}

let renderCounter = 0; // har render ka alag ID (dev mode mein effect do dafa chalta hai)

// AI ka data kabhi seedha mermaid code nahi banta; hum khud saaf code banate hain
function safeId(id: string): string {
  return `n_${id.replace(/[^a-zA-Z0-9_]/g, '_')}`;
}

function safeText(text: string, fallback: string): string {
  const clean = text
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N} .,:/+&'-]/gu, ' ') // sirf aam huroof, numbers aur thode nishan
    .replace(/-{2,}/g, '-')                    // "--" mermaid mein teer ban jata hai
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
  return clean || fallback;
}

export function buildFlowchart(flow: RepoOverview['flow']): string {
  const lines = ['flowchart LR'];

  for (const node of flow.nodes) {
    lines.push(`  ${safeId(node.id)}["${safeText(node.label, node.id)}"]`);
  }

  for (const edge of flow.edges) {
    const label = safeText(edge.label, '');
    const arrow = label ? `-->|"${label}"|` : '-->';
    lines.push(`  ${safeId(edge.from)} ${arrow} ${safeId(edge.to)}`);
  }

  return lines.join('\n');
}

// Backup: agar mermaid na chale to saada list wala diagram
function SimpleFlow({ flow }: FlowDiagramProps) {
  const labelOf = new Map(flow.nodes.map((n) => [n.id, n.label]));

  return (
    <div className="space-y-2">
      {flow.edges.map((edge, index) => (
        <div key={index} className="flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded border border-accent/50 bg-accent-soft px-3 py-1 text-accent-ink">
            {labelOf.get(edge.from) ?? edge.from}
          </span>
          <span className="text-xs text-ink-3">— {edge.label || 'to'} →</span>
          <span className="rounded border border-accent/50 bg-accent-soft px-3 py-1 text-accent-ink">
            {labelOf.get(edge.to) ?? edge.to}
          </span>
        </div>
      ))}
    </div>
  );
}

export function FlowDiagram({ flow }: FlowDiagramProps) {
  const theme = useTheme(); // din/raat badle to diagram naye rangon mein dobara bane
  const [svg, setSvg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setSvg('');
    setError('');

    async function draw() {
      if (flow.nodes.length === 0) return;

      try {
        // Mermaid bhaari hai, is liye sirf zaroorat par browser mein load hota hai
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: theme === 'dark' ? 'dark' : 'neutral',
          securityLevel: 'strict',
          fontFamily: 'ui-sans-serif, system-ui, sans-serif',
        });

        renderCounter += 1;
        const result = await mermaid.render(`flow-diagram-${renderCounter}`, buildFlowchart(flow));
        if (!cancelled) setSvg(result.svg);
      } catch (err) {
        console.error('Diagram render failed:', err, '\nChart was:\n', buildFlowchart(flow));
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
    }

    void draw();
    return () => {
      cancelled = true;
    };
  }, [flow, theme]);

  if (flow.nodes.length === 0) {
    return <p className="text-sm text-ink-3">No diagram available for this repository.</p>;
  }

  if (error) {
    return (
      <div>
        <SimpleFlow flow={flow} />
        <p className="mt-3 text-xs text-ink-3">Simple view shown (diagram error: {error.slice(0, 120)})</p>
      </div>
    );
  }

  if (!svg) {
    return <div className="h-40 animate-pulse rounded-lg bg-surface-2" />;
  }

  return (
    <div
      className="animate-fade-in overflow-x-auto rounded-lg bg-surface-2 p-4 [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full"
      // svg mermaid ne "strict" security mode mein banaya hai
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
