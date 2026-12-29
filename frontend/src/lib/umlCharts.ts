import type { ActivityDiagram, ClassDiagram, SequenceDiagram, UseCaseDiagram } from '@/types';

// AI ka text kabhi seedha mermaid mein nahi jata: pehle saaf hota hai,
// taake koi label diagram tod na sake ya code na chala sake.

export function safeId(prefix: string, id: string): string {
  return `${prefix}_${id.replace(/[^a-zA-Z0-9_]/g, '_')}`;
}

export function safeText(text: string, fallback: string, max = 40): string {
  const clean = text
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N} .,:/+&'?!()-]/gu, ' ') // sirf aam huroof, numbers aur thode nishan
    .replace(/-{2,}/g, '-') //  "--" mermaid mein teer ban jata hai
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
  return clean || fallback;
}

// Class ke andar ki line: "+email: string" -> "+email string"
function safeMember(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N} _.,()[\]+#~-]/gu, ' ')
    .replace(/-{2,}/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
}

// Sequence ke paigham: ";" aur "#" mermaid mein khaas hain (":" paigham ke andar theek hai)
function safeMessage(text: string): string {
  return safeText(text, '...', 50);
}

/* ---------- Use case diagram ---------- */

export function buildUseCaseChart(d: UseCaseDiagram): string {
  const lines = ['flowchart LR'];
  lines.push('  classDef actor fill:transparent,stroke-width:2px,stroke-dasharray:4 3,font-weight:bold');
  lines.push('  classDef usecase stroke-width:1.5px');

  for (const actor of d.actors) {
    lines.push(`  ${safeId('a', actor.id)}["${safeText(actor.name, actor.id, 30)}"]:::actor`);
  }

  lines.push(`  subgraph system["${safeText(d.systemName, 'System')}"]`);
  for (const useCase of d.useCases) {
    lines.push(`    ${safeId('u', useCase.id)}(["${safeText(useCase.name, useCase.id)}"]):::usecase`);
  }
  lines.push('  end');

  for (const link of d.links) {
    lines.push(`  ${safeId('a', link.actor)} --- ${safeId('u', link.useCase)}`);
  }
  for (const relation of d.relations) {
    lines.push(`  ${safeId('u', relation.from)} -.->|"${relation.type}"| ${safeId('u', relation.to)}`);
  }

  return lines.join('\n');
}

/* ---------- Class diagram ---------- */

const CLASS_ARROWS: Record<ClassDiagram['relations'][number]['type'], (from: string, to: string) => string> = {
  inheritance: (from, to) => `${to} <|-- ${from}`, // from "extends" to
  implementation: (from, to) => `${to} <|.. ${from}`,
  composition: (from, to) => `${from} *-- ${to}`,
  aggregation: (from, to) => `${from} o-- ${to}`,
  association: (from, to) => `${from} --> ${to}`,
  dependency: (from, to) => `${from} ..> ${to}`,
};

export function buildClassChart(d: ClassDiagram): string {
  const lines = ['classDiagram'];

  for (const item of d.classes) {
    const id = safeId('c', item.name);
    lines.push(`  class ${id}["${safeText(item.name, item.name)}"] {`);
    if (item.stereotype) lines.push(`    <<${safeText(item.stereotype, 'class', 20).replace(/[^\w ]/g, '')}>>`);
    for (const attribute of item.attributes) {
      const text = safeMember(attribute);
      if (text) lines.push(`    ${text.replace(/\($/, '')}`);
    }
    for (const method of item.methods) {
      let text = safeMember(method);
      if (!text) continue;
      if (!text.includes('(')) text += '()'; // mermaid method ko "()" se pehchanta hai
      lines.push(`    ${text}`);
    }
    lines.push('  }');
  }

  for (const relation of d.relations) {
    const arrow = CLASS_ARROWS[relation.type](safeId('c', relation.from), safeId('c', relation.to));
    const label = safeText(relation.label, '', 30).replace(/:/g, ' ');
    lines.push(`  ${arrow}${label ? ` : ${label}` : ''}`);
  }

  return lines.join('\n');
}

/* ---------- Activity diagram ---------- */

export function buildActivityChart(d: ActivityDiagram): string {
  const lines = ['flowchart TD'];
  lines.push('  classDef startNode fill:#22c55e,stroke:#15803d,color:#fff');
  lines.push('  classDef endNode fill:#ef4444,stroke:#b91c1c,color:#fff');

  for (const step of d.steps) {
    const id = safeId('s', step.id);
    const label = safeText(step.label, step.id);
    if (step.type === 'start') lines.push(`  ${id}(("${safeText(step.label, 'Start', 12)}")):::startNode`);
    else if (step.type === 'end') lines.push(`  ${id}((("${safeText(step.label, 'End', 12)}"))):::endNode`);
    else if (step.type === 'decision') lines.push(`  ${id}{"${label}"}`);
    else lines.push(`  ${id}("${label}")`);
  }

  for (const transition of d.transitions) {
    const label = safeText(transition.label, '', 20);
    const arrow = label ? `-->|"${label}"|` : '-->';
    lines.push(`  ${safeId('s', transition.from)} ${arrow} ${safeId('s', transition.to)}`);
  }

  return lines.join('\n');
}

/* ---------- Sequence diagram ---------- */

export function buildSequenceChart(d: SequenceDiagram): string {
  const lines = ['sequenceDiagram', '  autonumber'];

  for (const p of d.participants) {
    const name = safeText(p.name, p.id, 30).replace(/:/g, ' ');
    const keyword = p.kind === 'actor' ? 'actor' : 'participant';
    const label = p.kind === 'database' ? `${name} (DB)` : name;
    lines.push(`  ${keyword} ${safeId('p', p.id)} as ${label}`);
  }

  for (const m of d.messages) {
    const arrow = m.kind === 'reply' ? '-->>' : '->>';
    lines.push(`  ${safeId('p', m.from)}${arrow}${safeId('p', m.to)}: ${safeMessage(m.text)}`);
  }

  return lines.join('\n');
}
