'use client';

import { useMemo } from 'react';
import { MermaidView } from './MermaidView';
import { safeId, safeText } from '@/lib/umlCharts';
import type { RepoOverview } from '@/types';

interface FlowDiagramProps {
  flow: RepoOverview['flow'];
}

// AI ka data kabhi seedha mermaid code nahi banta; hum khud saaf code banate hain
export function buildFlowchart(flow: RepoOverview['flow']): string {
  const lines = ['flowchart LR'];

  for (const node of flow.nodes) {
    lines.push(`  ${safeId('n', node.id)}["${safeText(node.label, node.id)}"]`);
  }

  for (const edge of flow.edges) {
    const label = safeText(edge.label, '');
    const arrow = label ? `-->|"${label}"|` : '-->';
    lines.push(`  ${safeId('n', edge.from)} ${arrow} ${safeId('n', edge.to)}`);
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
  const chart = useMemo(() => buildFlowchart(flow), [flow]);

  if (flow.nodes.length === 0) {
    return <p className="text-sm text-ink-3">No diagram available for this repository.</p>;
  }

  return <MermaidView chart={chart} fallback={<SimpleFlow flow={flow} />} />;
}
