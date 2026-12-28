'use client';

import { useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Edges, Grid, Html, OrbitControls, Stars } from '@react-three/drei';
import { buildTreemapLayout } from '@/lib/treemapLayout';
import { Building } from './Building';
import type { RepoFile } from '@/types';

interface CitySceneProps {
  files: RepoFile[];
  selectedPath: string | null;
  highlightedPaths: string[];
  onHover: (file: RepoFile | null) => void;
  onSelect: (file: RepoFile | null) => void;
}

// Mohallon ka rang: andar wale level thode roshan
const DISTRICT_COLORS = ['#1a2436', '#202d45', '#273754', '#2e4163', '#354b72'];
const DISTRICT_THICKNESS = 0.04;
const SKY_COLOR = '#05070d';

export function CityScene({ files, selectedPath, highlightedPaths, onHover, onSelect }: CitySceneProps) {
  const highlightedSet = useMemo(() => new Set(highlightedPaths), [highlightedPaths]);
  const layout = useMemo(() => buildTreemapLayout(files), [files]);
  const size = Math.max(layout.size, 8);

  // Sab se oonchi building (us par antenna lagega)
  const tallestPath = useMemo(() => {
    let tallest = layout.items[0];
    for (const item of layout.items) {
      if (item.height > tallest.height) tallest = item;
    }
    return tallest?.file.path ?? null;
  }, [layout.items]);

  // Sirf bade, upar wale mohallon par naam likho (warna shor ho jata hai)
  const labeledDistricts = useMemo(
    () => layout.districts.filter((d) => d.level === 1 && d.width > size * 0.08 && d.depth > size * 0.08),
    [layout.districts, size]
  );

  // Shehar dheere dheere ghoomta hai, user haath lagaye to ruk jata hai
  const [autoRotate, setAutoRotate] = useState(true);

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      camera={{ position: [size * 0.75, size * 0.55, size * 0.75], fov: 45, near: 0.1, far: size * 30 }}
      onPointerMissed={() => onSelect(null)} // khali jagah click = selection hatao
    >
      <color attach="background" args={[SKY_COLOR]} />
      <fog attach="fog" args={[SKY_COLOR, size * 1.2, size * 3.5]} />

      {/* Raat ki roshni: halki neeli fiza + chaand ki roshni */}
      <hemisphereLight args={['#3b4a6b', '#05070d', 0.6]} />
      <ambientLight intensity={0.15} />
      <directionalLight
        position={[size * 0.6, size * 1.5, size * 0.3]}
        intensity={0.9}
        color="#c7d2fe"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-size}
        shadow-camera-right={size}
        shadow-camera-top={size}
        shadow-camera-bottom={-size}
        shadow-camera-far={size * 5}
      />

      <Stars radius={size * 6} depth={size * 2} count={2500} factor={4} saturation={0} fade speed={0.4} />

      {/* Zameen aur sadkon ki lakeerein */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[size * 6, size * 6]} />
        <meshStandardMaterial color="#070a12" />
      </mesh>
      <Grid
        position={[0, -0.01, 0]}
        args={[size * 6, size * 6]}
        cellSize={0.8}
        cellThickness={0.5}
        cellColor="#111827"
        sectionSize={4}
        sectionThickness={1}
        sectionColor="#1e293b"
        fadeDistance={size * 2.5}
        fadeStrength={1.5}
        infiniteGrid
      />

      {/* Mohalle (folders): har level thoda uncha chabootra */}
      {layout.districts.map((district) => {
        const thickness = DISTRICT_THICKNESS * (district.level + 1);
        return (
          <mesh
            key={district.path}
            position={[district.x + district.width / 2, thickness / 2, district.z + district.depth / 2]}
            receiveShadow
          >
            <boxGeometry args={[district.width, thickness, district.depth]} />
            <meshStandardMaterial
              color={DISTRICT_COLORS[Math.min(district.level, DISTRICT_COLORS.length - 1)]}
              roughness={0.9}
            />
            <Edges color="#3b82f6" threshold={15} transparent opacity={0.35} />
          </mesh>
        );
      })}

      {/* Bade mohallon ke naam */}
      {labeledDistricts.map((district) => (
        <Html
          key={`label-${district.path}`}
          position={[district.x + district.width / 2, 0.3, district.z + district.depth + 0.1]}
          center
          zIndexRange={[5, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded bg-gray-900/70 px-2 py-0.5 font-mono text-[11px] text-sky-300">
            {district.path.split('/').pop()}/
          </div>
        </Html>
      ))}

      {layout.items.map((item) => (
        <Building
          key={item.file.path}
          item={item}
          isSelected={item.file.path === selectedPath}
          isHighlighted={highlightedSet.has(item.file.path)}
          isTallest={item.file.path === tallestPath}
          onHover={onHover}
          onSelect={onSelect}
        />
      ))}

      <OrbitControls
        makeDefault
        autoRotate={autoRotate && !selectedPath && highlightedPaths.length === 0}
        autoRotateSpeed={0.4}
        onStart={() => setAutoRotate(false)}
        enableDamping
        maxPolarAngle={Math.PI / 2.15}
        minDistance={2}
        maxDistance={size * 3}
      />
    </Canvas>
  );
}
