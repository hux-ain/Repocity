'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useTheme } from '@/lib/theme';

let renderCounter = 0; // har render ka alag ID (dev mode mein effect do dafa chalta hai)

interface MermaidViewProps {
  chart: string;               // hamara banaya hua saaf mermaid code
  fallback?: ReactNode;        // mermaid na chale to yeh dikhao
  onSvg?: (svg: string) => void;
}

// Mermaid code ko SVG mein badalta hai (din/raat ke rang ke saath)
export function MermaidView({ chart, fallback, onSvg }: MermaidViewProps) {
  const theme = useTheme();
  const [svg, setSvg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setSvg('');
    setError('');

    async function draw() {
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
        const result = await mermaid.render(`mermaid-diagram-${renderCounter}`, chart);
        if (!cancelled) {
          setSvg(result.svg);
          onSvg?.(result.svg);
        }
      } catch (err) {
        console.error('Diagram render failed:', err, '\nChart was:\n', chart);
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
    }

    void draw();
    return () => {
      cancelled = true;
    };
    // onSvg jaan boojh kar shamil nahi (har render par naya function hota hai)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chart, theme]);

  if (error) {
    return (
      <div>
        {fallback}
        <p className="mt-3 text-xs text-ink-3">Simple view shown (diagram error: {error.slice(0, 120)})</p>
      </div>
    );
  }

  if (!svg) {
    return <div className="h-48 animate-pulse rounded-lg bg-surface-2" />;
  }

  return (
    <div
      className="animate-fade-in overflow-x-auto rounded-lg bg-surface-2 p-4 [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full"
      // svg mermaid ne "strict" security mode mein banaya hai
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
