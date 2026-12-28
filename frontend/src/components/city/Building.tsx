'use client';

import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import type { LayoutItem } from '@/lib/treemapLayout';
import { getWindowTextures, hashString, WINDOW_GRID, WINDOWS_PER_UNIT } from '@/lib/cityTextures';
import type { RepoFile } from '@/types';

interface BuildingProps {
  item: LayoutItem;
  isSelected: boolean;
  isHighlighted: boolean; // AI chat ke jawab wali file
  isTallest: boolean;
  onHover: (file: RepoFile | null) => void;
  onSelect: (file: RepoFile) => void;
}

const CAP_HEIGHT = 0.08;    // chhat par language ke rang ki roshan patti
const NIGHT_TINT = new THREE.Color('#1a2030');

export function Building({ item, isSelected, isHighlighted, isTallest, onHover, onSelect }: BuildingProps) {
  const [hovered, setHovered] = useState(false);

  const bodyHeight = Math.max(item.height - CAP_HEIGHT, 0.1);

  // Deewar ka rang: language ka rang, raat ke andhere mein thoda dooba hua
  const bodyColor = useMemo(
    () => new THREE.Color(item.color).lerp(NIGHT_TINT, 0.55),
    [item.color]
  );

  // Har building ko khidkiyon ka apna pattern aur apni size ke hisaab se khidkiyan
  const { facadeMap, glowMap } = useMemo(() => {
    const sets = getWindowTextures();
    const seed = hashString(item.file.path);
    const set = sets[seed % sets.length];

    const facade = set.facade.clone();
    const glow = set.glow.clone();

    const repeatX = (item.footprint * WINDOWS_PER_UNIT) / WINDOW_GRID;
    const repeatY = (bodyHeight * WINDOWS_PER_UNIT) / WINDOW_GRID;
    const offsetX = ((seed >>> 8) % WINDOW_GRID) / WINDOW_GRID;
    const offsetY = ((seed >>> 16) % WINDOW_GRID) / WINDOW_GRID;

    for (const texture of [facade, glow]) {
      texture.repeat.set(repeatX, repeatY);
      texture.offset.set(offsetX, offsetY);
    }

    return { facadeMap: facade, glowMap: glow };
  }, [item.file.path, item.footprint, bodyHeight]);

  // Building hatne par texture ki copy saaf karo (memory leak na ho)
  useEffect(() => {
    return () => {
      facadeMap.dispose();
      glowMap.dispose();
    };
  }, [facadeMap, glowMap]);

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

  const windowGlow = isSelected ? 2.2 : isHighlighted || hovered ? 1.7 : 1.1;
  const capGlow = isSelected ? 1.6 : isHighlighted ? 1.4 : hovered ? 1.1 : 0.35;
  const capColor = isSelected ? '#ffffff' : isHighlighted ? '#fbbf24' : item.color;
  const antennaHeight = Math.max(item.height * 0.25, 0.6);

  return (
    <group
      position={[item.x, 0, item.z]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {/* Building ka jism: deewar + khidkiyan */}
      <mesh position={[0, bodyHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[item.footprint, bodyHeight, item.footprint]} />
        <meshStandardMaterial
          color={bodyColor}
          map={facadeMap}
          emissive="#ffffff"
          emissiveMap={glowMap}
          emissiveIntensity={windowGlow}
          roughness={0.65}
          metalness={0.25}
        />
      </mesh>

      {/* Chhat: language ke rang ki roshan patti */}
      <mesh position={[0, bodyHeight + CAP_HEIGHT / 2, 0]}>
        <boxGeometry args={[item.footprint * 1.02, CAP_HEIGHT, item.footprint * 1.02]} />
        <meshStandardMaterial
          color={capColor}
          emissive={capColor}
          emissiveIntensity={capGlow}
          roughness={0.5}
        />
      </mesh>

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
            opacity={0.3}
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
            color="#7dd3fc"
            transparent
            opacity={0.35}
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
}
