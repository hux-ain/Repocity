import type { RepoFile } from '@/types';
import { getLanguageColor } from './colors';

/* ---------- Types ---------- */

export interface FolderNode {
  name: string;
  path: string;
  files: RepoFile[];      // is folder ki apni files
  children: FolderNode[]; // andar ke folders
  weight: number;         // kul files (andar walon ko mila kar)
}

export interface Rect {
  x: number;     // baayan kona
  z: number;     // upar wala kona
  width: number; // x ki taraf lambai
  depth: number; // z ki taraf lambai
}

export interface LayoutItem {
  file: RepoFile;
  x: number;         // building ka center
  z: number;
  height: number;
  footprint: number; // building ki chaurai
  color: string;
}

export interface District extends Rect {
  path: string;
  level: number;
}

export interface TreemapLayout {
  items: LayoutItem[];
  districts: District[];
  size: number;
}

/* ---------- Settings ---------- */

const CELL_SIZE = 1.6; // ek building ki jagah
export const PADDING = 0.6; // mohallon ke beech sadak

export function getBuildingHeight(size: number): number {
  return 0.4 + Math.log10(size + 1) * 1.0;
}

/* ---------- 1. Files ki list se folder tree banao (tayyar hai) ---------- */

function computeWeight(node: FolderNode): number {
  node.weight = node.files.length + node.children.reduce((sum, child) => sum + computeWeight(child), 0);
  return node.weight;
}

export function buildFolderTree(files: RepoFile[]): FolderNode {
  const root: FolderNode = { name: '', path: '', files: [], children: [], weight: 0 };

  for (const file of files) {
    let current = root;

    if (file.dir) {
      for (const part of file.dir.split('/')) {
        const childPath = current.path ? `${current.path}/${part}` : part;
        let child = current.children.find((c) => c.name === part);

        if (!child) {
          child = { name: part, path: childPath, files: [], children: [], weight: 0 };
          current.children.push(child);
        }
        current = child;
      }
    }

    current.files.push(file);
  }

  computeWeight(root);
  return root;
}

/* ---------- 2. Ek mohalle ke andar files ko grid mein lagao (tayyar hai) ---------- */

function placeFilesInRect(files: RepoFile[], rect: Rect, items: LayoutItem[]): void {
  if (files.length === 0) return;

  const cols = Math.max(1, Math.round(Math.sqrt((files.length * rect.width) / rect.depth)));
  const rows = Math.ceil(files.length / cols);
  const cellWidth = rect.width / cols;
  const cellDepth = rect.depth / rows;

  files.forEach((file, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);

    items.push({
      file,
      x: rect.x + (col + 0.5) * cellWidth,
      z: rect.z + (row + 0.5) * cellDepth,
      height: getBuildingHeight(file.size),
      footprint: Math.min(cellWidth, cellDepth) * 0.55,
      color: getLanguageColor(file.language),
    });
  });
}

/* ---------- 3. TREEMAP ---------- */

type FolderBlock = {
  weight: number;
  child?: FolderNode;      // andar ka folder
  ownFiles?: RepoFile[];   // is folder ki apni files
};

function layoutTreemap(
  node: FolderNode,
  rect: Rect,
  level: number,
  items: LayoutItem[],
  districts: District[]
): void {
  // QADAM 1: root ke ilawa har folder ek mohalla hai
  if (node.path) {
    districts.push({ ...rect, path: node.path, level });
  }

  // QADAM 2: chaaron taraf sadak ki jagah chhodo (agar jagah kaafi ho)
  const canPad = rect.width > PADDING * 2 + 0.5 && rect.depth > PADDING * 2 + 0.5;
  const inner: Rect = canPad
    ? {
        x: rect.x + PADDING,
        z: rect.z + PADDING,
        width: rect.width - PADDING * 2,
        depth: rect.depth - PADDING * 2,
      }
    : rect;

  // QADAM 3: hisse daar: har andar wala folder, aur is folder ki apni files
  const blocks: FolderBlock[] = node.children.map((child) => ({ weight: child.weight, child }));
  if (node.files.length > 0) {
    blocks.push({ weight: node.files.length, ownFiles: node.files });
  }
  blocks.sort((a, b) => b.weight - a.weight); // bade hisse pehle

  // QADAM 4: kul hisse
  const total = blocks.reduce((sum, block) => sum + block.weight, 0);
  if (total === 0) return;

  // QADAM 5: level badalne par kaatne ki direction badlo
  const horizontal = level % 2 === 0;

  // QADAM 6: zameen kaat kar har hissedaar ko do
  let offset = 0;

  for (const block of blocks) {
    const share = block.weight / total;

    const blockRect: Rect = horizontal
      ? { x: inner.x + offset, z: inner.z, width: inner.width * share, depth: inner.depth }
      : { x: inner.x, z: inner.z + offset, width: inner.width, depth: inner.depth * share };

    offset += horizontal ? inner.width * share : inner.depth * share;

    if (block.child) {
      layoutTreemap(block.child, blockRect, level + 1, items, districts); // recursion!
    } else if (block.ownFiles) {
      placeFilesInRect(block.ownFiles, blockRect, items);
    }
  }
}

/* ---------- 4. Sab ko jodne wala function (tayyar hai) ---------- */

export function buildTreemapLayout(files: RepoFile[]): TreemapLayout {
  const root = buildFolderTree(files);
  const side = Math.max(4, Math.sqrt(root.weight) * CELL_SIZE * 1.3);

  const items: LayoutItem[] = [];
  const districts: District[] = [];

  layoutTreemap(root, { x: -side / 2, z: -side / 2, width: side, depth: side }, 0, items, districts);

  return { items, districts, size: side };
}