'use client';

import { useMemo, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronRight, faFolder, faFolderOpen } from '@fortawesome/free-solid-svg-icons';
import { buildFolderTree, type FolderNode } from '@/lib/treemapLayout';
import { getLanguageColor } from '@/lib/colors';
import type { RepoFile } from '@/types';

interface FolderTreeProps {
  files: RepoFile[];
  notes: Map<string, string>; // folder path → AI ki ek line
  onSelectFile: (path: string) => void;
}

const MAX_FILES_SHOWN = 40;

function FolderRow({
  node,
  depth,
  notes,
  onSelectFile,
}: {
  node: FolderNode;
  depth: number;
  notes: Map<string, string>;
  onSelectFile: (path: string) => void;
}) {
  const [open, setOpen] = useState(depth < 1); // pehla level khula
  const note = notes.get(node.path);
  const children = [...node.children].sort((a, b) => b.weight - a.weight);
  const files = [...node.files].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <li>
      <button
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 rounded px-2 py-1 text-left transition hover:bg-surface-2"
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
      >
        <FontAwesomeIcon
          icon={faChevronRight}
          className={`w-3 text-[10px] text-ink-3 transition-transform duration-200 ${open ? 'rotate-90' : ''}`}
        />
        <FontAwesomeIcon icon={open ? faFolderOpen : faFolder} className="text-amber-500" />
        <span className="font-mono text-accent-ink">{node.name}/</span>
        <span className="text-xs text-ink-3">{node.weight} {node.weight === 1 ? 'file' : 'files'}</span>
        {note && <span className="ml-2 flex-1 truncate text-xs text-ink-2">— {note}</span>}
      </button>

      {open && (
        <ul className="animate-fade-in">
          {children.map((child) => (
            <FolderRow key={child.path} node={child} depth={depth + 1} notes={notes} onSelectFile={onSelectFile} />
          ))}
          {files.slice(0, MAX_FILES_SHOWN).map((file) => (
            <li key={file.path}>
              <button
                onClick={() => onSelectFile(file.path)}
                className="flex w-full items-center gap-2 rounded px-2 py-0.5 text-left text-xs hover:bg-surface-2"
                style={{ paddingLeft: `${(depth + 1) * 16 + 20}px` }}
              >
                <span className="h-2 w-2 shrink-0 rounded-sm" style={{ backgroundColor: getLanguageColor(file.language) }} />
                <span className="font-mono text-ink-2">{file.name}</span>
              </button>
            </li>
          ))}
          {files.length > MAX_FILES_SHOWN && (
            <li className="text-xs text-ink-3" style={{ paddingLeft: `${(depth + 1) * 16 + 20}px` }}>
              …and {files.length - MAX_FILES_SHOWN} more files
            </li>
          )}
        </ul>
      )}
    </li>
  );
}

export function FolderTree({ files, notes, onSelectFile }: FolderTreeProps) {
  const root = useMemo(() => buildFolderTree(files), [files]);
  const children = [...root.children].sort((a, b) => b.weight - a.weight);
  const rootFiles = [...root.files].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <ul className="text-sm">
      {children.map((child) => (
        <FolderRow key={child.path} node={child} depth={0} notes={notes} onSelectFile={onSelectFile} />
      ))}
      {rootFiles.map((file) => (
        <li key={file.path}>
          <button
            onClick={() => onSelectFile(file.path)}
            className="flex w-full items-center gap-2 rounded px-2 py-0.5 text-left text-xs hover:bg-surface-2"
            style={{ paddingLeft: '28px' }}
          >
            <span className="h-2 w-2 shrink-0 rounded-sm" style={{ backgroundColor: getLanguageColor(file.language) }} />
            <span className="font-mono text-ink-2">{file.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
