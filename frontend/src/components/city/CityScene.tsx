'use client';

import { useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Edges, Grid, Html, OrbitControls, Sky, Stars } from '@react-three/drei';
import { buildTreemapLayout } from '@/lib/treemapLayout';
import type { Theme } from '@/lib/theme';
import { Building } from './Building';
import { CityDetails } from './CityDetails';
import type { RepoFile } from '@/types';

interface CitySceneProps {
  files: RepoFile[];
  theme: Theme;
  selectedPath: string | null;
  highlightedPaths: string[];
  onHover: (file: RepoFile | null) => void;
  onSelect: (file: RepoFile | null) => void;
}

const DISTRICT_THICKNESS = 0.04;
const DETAIL_LIMIT = 1500; // is se zyada files ho to chhat ki cheezein band (speed ke liye)

// Din aur raat ke rang
const PALETTE = {
  dark: {
    sky: '#05070d',
    ground: '#070a12',
    districts: ['#1a2436', '#202d45', '#273754', '#2e4163', '#354b72'],
    edges: '#3b82f6',
    gridCell: '#111827',
    gridSection: '#1e293b',
  },
  light: {
    sky: '#b9d3ea',
    ground: '#59606b', // sadak ka asphalt
    districts: ['#c9ced6', '#bcc3cd', '#b0b8c3', '#a5aeba', '#9aa4b1'], // footpath aur plot
    edges: '#ffffff',
    gridCell: '#6b7280',
    gridSection: '#7c8593',
  },
} as const;

export function CityScene({ files, theme, selectedPath, highlightedPaths, onHover, onSelect }: CitySceneProps) {
  const isNight = theme === 'dark';
  const colors = PALETTE[theme];
  const highlightedSet = useMemo(() => new Set(highlightedPaths), [highlightedPaths]);
  const layout = useMemo(() => buildTreemapLayout(files), [files]);
  const size = Math.max(layout.size, 8);
  const showDetails = layout.items.length <= DETAIL_LIMIT;

  // Sab se oonchi building (us par antenna lagega)
  const tallestPath = useMemo(() => {
    let tallest = layout.items[0];
    for (const item of layout.items) {
      if (item.height > tallest.height) tallest = item;
    }
    return tallest?.file.path ?? null;
  }, [layout.items]);

  // Buildings beech se bahar ki taraf baari baari uthti hain
  const riseDelays = useMemo(() => {
    const delays = new Map<string, number>();
    for (const item of layout.items) {
      const distance = Math.hypot(item.x, item.z) / (size / 2);
      delays.set(item.file.path, Math.min(distance, 1.2) * 0.9 + (item.height % 0.3));
    }
    return delays;
  }, [layout.items, size]);

  // Sirf bade, upar wale mohallon par naam likho (warna shor ho jata hai)
  const labeledDistricts = useMemo(
    () => layout.districts.filter((d) => d.level === 1 && d.width > size * 0.08 && d.depth > size * 0.08),
    [layout.districts, size]
  );

  // Shehar dheere dheere ghoomta hai, user haath lagaye to ruk jata hai
  const [autoRotate, setAutoRotate] = useState(true);

  // Phone (lambi, patli screen) par camera thoda peeche, taake poora shehar nazar aaye
  const [zoomOut] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < window.innerHeight
      ? Math.min(window.innerHeight / window.innerWidth, 1.9)
      : 1
  );

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      camera={{
        position: [size * 0.75 * zoomOut, size * 0.55 * zoomOut, size * 0.75 * zoomOut],
        fov: 45,
        near: 0.1,
        far: size * 30,
      }}
      onPointerMissed={() => onSelect(null)} // khali jagah click = selection hatao
    >
      <color attach="background" args={[colors.sky]} />
      <fog attach="fog" args={[colors.sky, size * 1.3 * zoomOut, size * (isNight ? 3.5 : 4.5) * zoomOut]} />

      {isNight ? (
        <>
          {/* Raat: halki neeli fiza + chaand */}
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
        </>
      ) : (
        <>
          {/* Din: asli aasman aur suraj ki dhoop */}
          <Sky distance={size * 20} sunPosition={[size, size * 0.8, size * 0.4]} turbidity={5} rayleigh={1.2} mieCoefficient={0.004} />
          <hemisphereLight args={['#ffffff', '#8a9bb0', 0.9]} />
          <ambientLight intensity={0.35} />
          <directionalLight
            position={[size, size * 1.6, size * 0.4]}
            intensity={2.2}
            color="#fff2dc"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-size}
            shadow-camera-right={size}
            shadow-camera-top={size}
            shadow-camera-bottom={-size}
            shadow-camera-far={size * 5}
            shadow-bias={-0.0004}
          />
        </>
      )}

      {/* Zameen (sadkein) aur halki lakeerein */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[size * 6, size * 6]} />
        <meshStandardMaterial color={colors.ground} roughness={0.95} />
      </mesh>
      <Grid
        position={[0, -0.01, 0]}
        args={[size * 6, size * 6]}
        cellSize={0.8}
        cellThickness={0.5}
        cellColor={colors.gridCell}
        sectionSize={4}
        sectionThickness={1}
        sectionColor={colors.gridSection}
        fadeDistance={size * 2.5}
        fadeStrength={1.5}
        infiniteGrid
      />

      {/* Mohalle (folders): har level thoda uncha chabootra (footpath) */}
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
              color={colors.districts[Math.min(district.level, colors.districts.length - 1)]}
              roughness={0.9}
            />
            <Edges color={colors.edges} threshold={15} transparent opacity={isNight ? 0.35 : 0.5} />
          </mesh>
        );
      })}

      {/* Darakht, street lights aur gaadiyan */}
      {showDetails && (
        <CityDetails districts={layout.districts} districtThickness={DISTRICT_THICKNESS} theme={theme} />
      )}

      {/* Bade mohallon ke naam */}
      {labeledDistricts.map((district) => (
        <Html
          key={`label-${district.path}`}
          position={[district.x + district.width / 2, 0.3, district.z + district.depth + 0.1]}
          center
          zIndexRange={[5, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div className="whitespace-nowrap rounded border border-line bg-surface/80 px-2 py-0.5 font-mono text-[11px] text-accent-ink">
            {district.path.split('/').pop()}/
          </div>
        </Html>
      ))}

      {layout.items.map((item) => (
        <Building
          key={item.file.path}
          item={item}
          theme={theme}
          isSelected={item.file.path === selectedPath}
          isHighlighted={highlightedSet.has(item.file.path)}
          isTallest={item.file.path === tallestPath}
          showDetails={showDetails}
          riseDelay={riseDelays.get(item.file.path) ?? 0}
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
