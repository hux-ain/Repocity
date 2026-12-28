'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import type { LayoutItem } from '@/lib/treemapLayout';
import { getWindowTextures, hashString, WINDOW_GRID, WINDOWS_PER_UNIT } from '@/lib/cityTextures';
import type { Theme } from '@/lib/theme';
import type { RepoFile } from '@/types';

interface BuildingProps {
  item: LayoutItem;
  theme: Theme;
  isSelected: boolean;
  isHighlighted: boolean; // AI chat ke jawab wali file
  isTallest: boolean;
  showDetails: boolean;   // bade repos mein chhat ki cheezein band (speed ke liye)
  riseDelay: number;      // shehar load hote waqt kab zameen se uthe (seconds)
  onHover: (file: RepoFile | null) => void;
  onSelect: (file: RepoFile) => void;
}

type BuildingStyle = 'classic' | 'setback' | 'glass';
type RoofDetail = 'tank' | 'ac' | 'none';

interface Segment {
  footprint: number;
  height: number;
  y: number; // neeche wala kinara
}

const CAP_HEIGHT = 0.08;     // chhat par language ke rang ki patti
const RISE_SECONDS = 0.9;    // zameen se uthne ka waqt
const NIGHT_TINT = new THREE.Color('#1a2030');
const DAY_TINT = new THREE.Color('#dfe4ea');
const GLASS_TINT = new THREE.Color('#7fa7c9');

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

// Har file ka apna pakka "design": style, chhat ki cheez
function getDesign(path: string, height: number): { style: BuildingStyle; roof: RoofDetail } {
  const seed = hashString(path);
  let style: BuildingStyle = 'classic';
  if (height > 3.2 && seed % 3 === 0) style = 'setback';
  else if (height > 2.2 && seed % 5 === 1) style = 'glass';

  const roofPick = (seed >>> 4) % 4;
  const roof: RoofDetail = roofPick === 0 ? 'tank' : roofPick === 1 ? 'ac' : 'none';
  return { style, roof };
}

// Building ke hisse: setback mein upar wala hissa patla
function getSegments(style: BuildingStyle, footprint: number, bodyHeight: number): Segment[] {
  if (style !== 'setback') return [{ footprint, height: bodyHeight, y: 0 }];

  const lower = bodyHeight * 0.62;
  return [
    { footprint, height: lower, y: 0 },
    { footprint: footprint * 0.68, height: bodyHeight - lower, y: lower },
  ];
}

function useWindowMaps(path: string, segments: Segment[]) {
  const maps = useMemo(() => {
    const sets = getWindowTextures();
    const seed = hashString(path);
    const set = sets[seed % sets.length];

    return segments.map((segment, index) => {
      const facade = set.facade.clone();
      const glow = set.glow.clone();
      const repeatX = (segment.footprint * WINDOWS_PER_UNIT) / WINDOW_GRID;
      const repeatY = (segment.height * WINDOWS_PER_UNIT) / WINDOW_GRID;
      const offsetX = (((seed >>> 8) + index * 3) % WINDOW_GRID) / WINDOW_GRID;
      const offsetY = (((seed >>> 16) + index * 5) % WINDOW_GRID) / WINDOW_GRID;

      for (const texture of [facade, glow]) {
        texture.repeat.set(repeatX, repeatY);
        texture.offset.set(offsetX, offsetY);
      }
      return { facade, glow };
    });
  }, [path, segments]);

  // Building hatne par texture ki copies saaf karo (memory leak na ho)
  useEffect(() => {
    return () => {
      for (const { facade, glow } of maps) {
        facade.dispose();
        glow.dispose();
      }
    };
  }, [maps]);

  return maps;
}

export function Building({
  item,
  theme,
  isSelected,
  isHighlighted,
  isTallest,
  showDetails,
  riseDelay,
  onHover,
  onSelect,
}: BuildingProps) {
  const [hovered, setHovered] = useState(false);
  const groupRef = useRef<THREE.Group>(null);
  const startRef = useRef<number | null>(null);
  const doneRef = useRef(false);

  const isNight = theme === 'dark';
  const bodyHeight = Math.max(item.height - CAP_HEIGHT, 0.1);
  const design = useMemo(() => getDesign(item.file.path, item.height), [item.file.path, item.height]);
  const segments = useMemo(
    () => getSegments(design.style, item.footprint, bodyHeight),
    [design.style, item.footprint, bodyHeight]
  );
  const maps = useWindowMaps(item.file.path, segments);
  const top = segments[segments.length - 1];
  const roofY = top.y + top.height + CAP_HEIGHT;

  // Deewar ka rang: language ka rang, raat mein andhera aur din mein halka
  const bodyColor = useMemo(() => {
    const base = new THREE.Color(item.color);
    if (design.style === 'glass') return base.lerp(GLASS_TINT, 0.7).lerp(isNight ? NIGHT_TINT : DAY_TINT, 0.3);
    return base.lerp(isNight ? NIGHT_TINT : DAY_TINT, isNight ? 0.55 : 0.6);
  }, [item.color, design.style, isNight]);

  // Shehar load hote waqt building zameen se uthti hai
  useFrame(({ clock }) => {
    const group = groupRef.current;
    if (!group || doneRef.current) return;
    if (startRef.current === null) startRef.current = clock.elapsedTime;

    const t = (clock.elapsedTime - startRef.current - riseDelay) / RISE_SECONDS;
    const progress = easeOutCubic(Math.min(Math.max(t, 0), 1));
    group.scale.set(1, Math.max(progress, 0.001), 1);
    if (progress >= 1) doneRef.current = true;
  });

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

  // Raat mein khidkiyan roshan, din mein sirf halki chamak
  const baseGlow = isNight ? 1.1 : 0.08;
  const windowGlow = isSelected ? baseGlow + 1.1 : isHighlighted || hovered ? baseGlow + 0.6 : baseGlow;
  const capGlow = isSelected ? 1.6 : isHighlighted ? 1.4 : hovered ? 1.1 : isNight ? 0.35 : 0.05;
  const capColor = isSelected ? '#ffffff' : isHighlighted ? '#fbbf24' : item.color;
  const antennaHeight = Math.max(item.height * 0.25, 0.6);
  const isGlass = design.style === 'glass';

  return (
    <group
      ref={groupRef}
      position={[item.x, 0, item.z]}
      scale={[1, 0.001, 1]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {/* Building ke hisse: deewar + khidkiyan */}
      {segments.map((segment, index) => (
        <mesh key={index} position={[0, segment.y + segment.height / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[segment.footprint, segment.height, segment.footprint]} />
          <meshStandardMaterial
            color={bodyColor}
            map={maps[index].facade}
            emissive="#ffffff"
            emissiveMap={maps[index].glow}
            emissiveIntensity={windowGlow}
            roughness={isGlass ? 0.25 : 0.7}
            metalness={isGlass ? 0.55 : 0.15}
          />
        </mesh>
      ))}

      {/* Setback ki chhoti chhat (neeche wale hisse par) */}
      {segments.length > 1 && (
        <mesh position={[0, segments[0].height + 0.02, 0]} receiveShadow>
          <boxGeometry args={[segments[0].footprint * 1.02, 0.04, segments[0].footprint * 1.02]} />
          <meshStandardMaterial color={isNight ? '#2a3242' : '#a7b0bc'} roughness={0.9} />
        </mesh>
      )}

      {/* Chhat: language ke rang ki patti */}
      <mesh position={[0, top.y + top.height + CAP_HEIGHT / 2, 0]}>
        <boxGeometry args={[top.footprint * 1.02, CAP_HEIGHT, top.footprint * 1.02]} />
        <meshStandardMaterial color={capColor} emissive={capColor} emissiveIntensity={capGlow} roughness={0.5} />
      </mesh>

      {/* Chhat ki cheezein: paani ki tanki ya AC units */}
      {showDetails && !isTallest && design.roof === 'tank' && top.footprint > 0.35 && (
        <group position={[top.footprint * 0.2, roofY, -top.footprint * 0.18]}>
          <mesh position={[0, 0.06, 0]} castShadow>
            <cylinderGeometry args={[0.012, 0.012, 0.12, 4]} />
            <meshStandardMaterial color="#4b5563" />
          </mesh>
          <mesh position={[0, 0.2, 0]} castShadow>
            <cylinderGeometry args={[top.footprint * 0.16, top.footprint * 0.16, 0.18, 12]} />
            <meshStandardMaterial color={isNight ? '#5b4a3a' : '#8b6f52'} roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.31, 0]}>
            <coneGeometry args={[top.footprint * 0.17, 0.06, 12]} />
            <meshStandardMaterial color={isNight ? '#3f3428' : '#6b5540'} />
          </mesh>
        </group>
      )}

      {showDetails && !isTallest && design.roof === 'ac' && top.footprint > 0.3 && (
        <group position={[0, roofY, 0]}>
          {[-0.22, 0.18].map((offset, index) => (
            <mesh key={index} position={[top.footprint * offset, 0.05, top.footprint * (index ? -0.2 : 0.15)]} castShadow>
              <boxGeometry args={[top.footprint * 0.22, 0.1, top.footprint * 0.18]} />
              <meshStandardMaterial color={isNight ? '#6b7280' : '#cbd5e1'} metalness={0.5} roughness={0.4} />
            </mesh>
          ))}
        </group>
      )}

      {/* Sab se oonchi building par antenna aur laal batti */}
      {isTallest && (
        <>
          <mesh position={[0, item.height + antennaHeight / 2, 0]}>
            <cylinderGeometry args={[0.02, 0.04, antennaHeight, 6]} />
            <meshStandardMaterial color="#9ca3af" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, item.height + antennaHeight + 0.05, 0]}>
            <sphereGeometry args={[0.07, 12, 12]} />
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={3} toneMapped={false} />
          </mesh>
        </>
      )}

      {/* Chat ke jawab wali building ke upar sunehri roshni */}
      {isHighlighted && !isSelected && (
        <mesh position={[0, item.height + 2.5, 0]}>
          <cylinderGeometry args={[item.footprint * 0.12, item.footprint * 0.12, 5, 12, 1, true]} />
          <meshBasicMaterial
            color="#fbbf24"
            transparent
            opacity={isNight ? 0.3 : 0.45}
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Select hui building ke upar roshni ka sutoon */}
      {isSelected && (
        <mesh position={[0, item.height + 4, 0]}>
          <cylinderGeometry args={[item.footprint * 0.18, item.footprint * 0.18, 8, 16, 1, true]} />
          <meshBasicMaterial
            color={isNight ? '#7dd3fc' : '#0284c7'}
            transparent
            opacity={isNight ? 0.35 : 0.3}
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
}
