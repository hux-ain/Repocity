'use client';

import { useState } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import type { LayoutItem } from '@/lib/gridLayout';
import type { RepoFile } from '@/types';

interface BuildingProps {
  item: LayoutItem;
  isSelected: boolean;
  onHover: (file: RepoFile | null) => void;
  onSelect: (file: RepoFile) => void;
}

export function Building({ item, isSelected, onHover, onSelect }: BuildingProps) {
  const [hovered, setHovered] = useState(false);

  function handlePointerOver(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation(); // peeche wali building ko hover na mile
    setHovered(true);
    onHover(item.file);
    document.body.style.cursor = 'pointer';
  }

  function handlePointerOut() {
    setHovered(false);
    onHover(null);
    document.body.style.cursor = 'auto';
  }

  function handleClick(event: ThreeEvent<MouseEvent>) {
    event.stopPropagation();
    onSelect(item.file);
  }

  const glow = isSelected ? 0.6 : hovered ? 0.35 : 0;

  return (
    <mesh
      position={[item.x, item.height / 2, item.z]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[0.8, item.height, 0.8]} />
      <meshStandardMaterial
        color={isSelected ? '#ffffff' : item.color}
        emissive={item.color}
        emissiveIntensity={glow}
      />
    </mesh>
  );
}