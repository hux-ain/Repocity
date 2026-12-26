import type { RepoFile } from '@/types';
import { getLanguageColor } from './colors';

export interface LayoutItem {
  file: RepoFile;
  x: number;
  z: number;
  height: number;
  color: string;
}

export interface CityLayout {
  items: LayoutItem[];
  size: number;
}

const SPACING = 1.2;

// Log scale: 3 bytes aur 70 KB ki file mein farq dikhe, lekin building aasman tak na jaye
export function getBuildingHeight(size: number): number {
  return 0.3 + Math.log10(size + 1) * 1.2;
}

export function buildGridLayout(files: RepoFile[]): CityLayout {
  const sorted = [...files].sort((a, b) => a.path.localeCompare(b.path));
  const cols = Math.max(1, Math.ceil(Math.sqrt(sorted.length)));
  const offset = ((cols - 1) * SPACING) / 2;

  const items = sorted.map((file, index) => ({
    file,
    x: (index % cols) * SPACING - offset,
    z: Math.floor(index / cols) * SPACING - offset,
    height: getBuildingHeight(file.size),
    color: getLanguageColor(file.language),
  }));

  return { items, size: cols * SPACING };
}