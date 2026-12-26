'use client';

import { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { buildGridLayout } from '@/lib/gridLayout';
import { Building } from './Building';
import type { RepoFile } from '@/types';

interface CitySceneProps {
  files: RepoFile[];
  selectedPath: string | null;
  onHover: (file: RepoFile | null) => void;
  onSelect: (file: RepoFile | null) => void;
}

export function CityScene({ files, selectedPath, onHover, onSelect }: CitySceneProps) {
  const layout = useMemo(() => buildGridLayout(files), [files]);
  const size = Math.max(layout.size, 8);

  return (
    <Canvas
      shadows
      camera={{ position: [size * 0.9, size * 0.8, size * 0.9], fov: 50, near: 0.1, far: size * 20 }}
      onPointerMissed={() => onSelect(null)} // khali jagah click = selection hatao
    >
      <color attach="background" args={['#0b0f19']} />
      <fog attach="fog" args={['#0b0f19', size * 1.5, size * 4]} />

      <ambientLight intensity={0.5} />
      <directionalLight
        position={[size, size * 2, size * 0.5]}
        intensity={1.3}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />

      {/* Zameen */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[size * 3, size * 3]} />
        <meshStandardMaterial color="#111827" />
      </mesh>

      {layout.items.map((item) => (
        <Building
          key={item.file.path}
          item={item}
          isSelected={item.file.path === selectedPath}
          onHover={onHover}
          onSelect={onSelect}
        />
      ))}

      <OrbitControls makeDefault maxPolarAngle={Math.PI / 2.1} minDistance={2} maxDistance={size * 3} />
    </Canvas>
  );
}