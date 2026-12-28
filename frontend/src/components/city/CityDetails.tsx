'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Instance, Instances } from '@react-three/drei';
import { PADDING, type District } from '@/lib/treemapLayout';
import { hashString } from '@/lib/cityTextures';
import type { Theme } from '@/lib/theme';

interface CityDetailsProps {
  districts: District[];
  districtThickness: number;
  theme: Theme;
}

interface Spot {
  x: number;
  y: number;
  z: number;
  scale: number;
}

const MAX_TREES = 700;
const MAX_LAMPS = 400;
const MAX_CARS = 24;
const SPACING = 1.6;
const CAR_COLORS = ['#ef4444', '#f8fafc', '#1e293b', '#3b82f6', '#eab308', '#94a3b8', '#10b981'];

const noRaycast = () => null; // darakht aur gaadiyan mouse click na pakdein

// Mohalle ke kinare (sadak wale hisse) par darakht aur street lights
function buildStreetSpots(districts: District[], thickness: number) {
  const trees: Spot[] = [];
  const lamps: Spot[] = [];

  for (const district of districts) {
    if (district.level > 2 || district.width < 2.2 || district.depth < 2.2) continue;

    const inset = PADDING / 2;
    const y = thickness * (district.level + 1);
    const left = district.x + inset;
    const right = district.x + district.width - inset;
    const near = district.z + inset;
    const far = district.z + district.depth - inset;

    const edges: [number, number, number, number][] = [
      [left, near, right, near],
      [right, near, right, far],
      [right, far, left, far],
      [left, far, left, near],
    ];

    edges.forEach(([x1, z1, x2, z2], edgeIndex) => {
      const length = Math.hypot(x2 - x1, z2 - z1);
      const count = Math.floor(length / SPACING);

      for (let i = 1; i < count; i++) {
        const t = i / count;
        const x = x1 + (x2 - x1) * t;
        const z = z1 + (z2 - z1) * t;
        const seed = hashString(`${district.path}:${edgeIndex}:${i}`);

        if (i % 3 === 0) {
          lamps.push({ x, y, z, scale: 1 });
        } else {
          trees.push({ x, y, z, scale: 0.75 + (seed % 100) / 200 });
        }
      }
    });
  }

  return { trees: trees.slice(0, MAX_TREES), lamps: lamps.slice(0, MAX_LAMPS) };
}

/* ---------- Gaadiyan: bade mohallon ke gird chakkar lagati hain ---------- */

interface CarRoute {
  x: number;
  z: number;
  width: number;
  depth: number;
  y: number;
  offset: number; // raste par kahan se shuru
  speed: number;
  color: string;
}

function pointOnLoop(route: CarRoute, distance: number): { x: number; z: number; angle: number } {
  const perimeter = 2 * (route.width + route.depth);
  let d = ((distance % perimeter) + perimeter) % perimeter;

  if (d < route.width) return { x: route.x + d, z: route.z, angle: 0 };
  d -= route.width;
  if (d < route.depth) return { x: route.x + route.width, z: route.z + d, angle: -Math.PI / 2 };
  d -= route.depth;
  if (d < route.width) return { x: route.x + route.width - d, z: route.z + route.depth, angle: Math.PI };
  d -= route.width;
  return { x: route.x, z: route.z + route.depth - d, angle: Math.PI / 2 };
}

function Cars({ districts, districtThickness, theme }: CityDetailsProps) {
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const lightRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const routes = useMemo<CarRoute[]>(() => {
    const blocks = districts
      .filter((d) => d.level === 1 && d.width > 3 && d.depth > 3)
      .sort((a, b) => b.width * b.depth - a.width * a.depth)
      .slice(0, MAX_CARS / 2);

    return blocks.flatMap((block, blockIndex) =>
      [0, 1].map((n) => {
        const seed = hashString(`${block.path}:car:${n}`);
        return {
          x: block.x,
          z: block.z,
          width: block.width,
          depth: block.depth,
          y: districtThickness * 2 + 0.05,
          offset: (seed % 1000) / 1000 * 2 * (block.width + block.depth),
          speed: 0.6 + ((seed >>> 10) % 60) / 100,
          color: CAR_COLORS[(blockIndex * 2 + n) % CAR_COLORS.length],
        };
      })
    );
  }, [districts, districtThickness]);

  // Har gaadi ka rang ek dafa set karo
  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const color = new THREE.Color();
    routes.forEach((route, index) => body.setColorAt(index, color.set(route.color)));
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
  }, [routes]);

  const reduceMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  useFrame(({ clock }) => {
    const body = bodyRef.current;
    const lights = lightRef.current;
    if (!body || !lights) return;
    const time = reduceMotion ? 0 : clock.elapsedTime;

    routes.forEach((route, index) => {
      const { x, z, angle } = pointOnLoop(route, route.offset + time * route.speed);

      dummy.position.set(x, route.y, z);
      dummy.rotation.set(0, angle, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      body.setMatrixAt(index, dummy.matrix);

      // Aage ki batti (gaadi ke rukh mein thoda aage)
      dummy.position.set(x + Math.cos(angle) * 0.1, route.y + 0.01, z - Math.sin(angle) * 0.1);
      dummy.updateMatrix();
      lights.setMatrixAt(index, dummy.matrix);
    });

    body.instanceMatrix.needsUpdate = true;
    lights.instanceMatrix.needsUpdate = true;
  });

  if (routes.length === 0) return null;

  return (
    <>
      <instancedMesh ref={bodyRef} args={[undefined, undefined, routes.length]} raycast={noRaycast} castShadow>
        <boxGeometry args={[0.2, 0.08, 0.11]} />
        <meshStandardMaterial roughness={0.35} metalness={0.4} />
      </instancedMesh>
      <instancedMesh ref={lightRef} args={[undefined, undefined, routes.length]} raycast={noRaycast}>
        <boxGeometry args={[0.02, 0.03, 0.09]} />
        <meshStandardMaterial
          color="#fff7d6"
          emissive="#fff3c4"
          emissiveIntensity={theme === 'dark' ? 4 : 0.3}
          toneMapped={false}
        />
      </instancedMesh>
    </>
  );
}

/* ---------- Sab ek saath ---------- */

export function CityDetails({ districts, districtThickness, theme }: CityDetailsProps) {
  const isNight = theme === 'dark';
  const { trees, lamps } = useMemo(
    () => buildStreetSpots(districts, districtThickness),
    [districts, districtThickness]
  );

  return (
    <group>
      {/* Darakht: tana + patte */}
      {trees.length > 0 && (
        <>
          <Instances limit={trees.length} raycast={noRaycast} castShadow>
            <cylinderGeometry args={[0.025, 0.035, 0.28, 5]} />
            <meshStandardMaterial color={isNight ? '#3b2f25' : '#6b4f3a'} roughness={0.9} />
            {trees.map((tree, index) => (
              <Instance key={index} position={[tree.x, tree.y + 0.14 * tree.scale, tree.z]} scale={tree.scale} />
            ))}
          </Instances>
          <Instances limit={trees.length} raycast={noRaycast} castShadow>
            <icosahedronGeometry args={[0.17, 1]} />
            <meshStandardMaterial color={isNight ? '#1d3b2a' : '#3f8f4f'} roughness={0.85} flatShading />
            {trees.map((tree, index) => (
              <Instance key={index} position={[tree.x, tree.y + 0.38 * tree.scale, tree.z]} scale={tree.scale} />
            ))}
          </Instances>
        </>
      )}

      {/* Street lights: khamba + batti (raat mein roshan) */}
      {lamps.length > 0 && (
        <>
          <Instances limit={lamps.length} raycast={noRaycast}>
            <cylinderGeometry args={[0.012, 0.018, 0.55, 5]} />
            <meshStandardMaterial color={isNight ? '#4b5563' : '#6b7280'} metalness={0.6} roughness={0.4} />
            {lamps.map((lamp, index) => (
              <Instance key={index} position={[lamp.x, lamp.y + 0.275, lamp.z]} />
            ))}
          </Instances>
          <Instances limit={lamps.length} raycast={noRaycast}>
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshStandardMaterial
              color="#fde68a"
              emissive="#fbbf24"
              emissiveIntensity={isNight ? 3.5 : 0}
              toneMapped={false}
            />
            {lamps.map((lamp, index) => (
              <Instance key={index} position={[lamp.x, lamp.y + 0.57, lamp.z]} />
            ))}
          </Instances>
        </>
      )}

      <Cars districts={districts} districtThickness={districtThickness} theme={theme} />
    </group>
  );
}
