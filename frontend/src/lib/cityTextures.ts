import * as THREE from 'three';

// Ek texture mein 8 x 8 khidkiyan hoti hain
export const WINDOW_GRID = 8;
// 1 unit uchai ya chaurai par lagbhag itni khidkiyan
export const WINDOWS_PER_UNIT = 3.2;

export interface WindowTextureSet {
  facade: THREE.CanvasTexture; // deewar aur sheeshe ka rang
  glow: THREE.CanvasTexture;   // sirf roshan khidkiyan (raat ki roshni)
}

let cache: WindowTextureSet[] | null = null;

// Har dafa wahi "random" pattern bane, taake shehar reload par na badle
function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function createTextureSet(seed: number): WindowTextureSet {
  const size = 256;
  const cell = size / WINDOW_GRID;
  const padX = cell * 0.2;
  const padY = cell * 0.26;

  const facadeCanvas = document.createElement('canvas');
  facadeCanvas.width = size;
  facadeCanvas.height = size;
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = size;
  glowCanvas.height = size;

  const facade = facadeCanvas.getContext('2d');
  const glow = glowCanvas.getContext('2d');
  if (!facade || !glow) throw new Error('Canvas 2D is not supported');

  facade.fillStyle = '#8f8f8f'; // deewar (building ka rang is se mix hota hai)
  facade.fillRect(0, 0, size, size);
  glow.fillStyle = '#000000'; // kaala = koi roshni nahi
  glow.fillRect(0, 0, size, size);

  const random = seededRandom(seed);
  const litChance = 0.22 + random() * 0.25;

  for (let row = 0; row < WINDOW_GRID; row++) {
    for (let col = 0; col < WINDOW_GRID; col++) {
      const x = col * cell + padX;
      const y = row * cell + padY;
      const width = cell - padX * 2;
      const height = cell - padY * 2;

      facade.fillStyle = '#141a26'; // band sheesha
      facade.fillRect(x, y, width, height);

      if (random() < litChance) {
        const brightness = 0.5 + random() * 0.5;
        const isWarm = random() < 0.75;
        glow.fillStyle = isWarm
          ? `rgba(255, 210, 140, ${brightness})`
          : `rgba(160, 210, 255, ${brightness})`;
        glow.fillRect(x, y, width, height);
      }
    }
  }

  const facadeTexture = new THREE.CanvasTexture(facadeCanvas);
  const glowTexture = new THREE.CanvasTexture(glowCanvas);

  for (const texture of [facadeTexture, glowTexture]) {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
  }

  return { facade: facadeTexture, glow: glowTexture };
}

// 4 alag patterns, sirf ek dafa bante hain aur sab buildings share karti hain
export function getWindowTextures(): WindowTextureSet[] {
  if (!cache) {
    cache = [11, 23, 37, 53].map(createTextureSet);
  }
  return cache;
}

// Text se ek pakka number (har file ko apna pattern mile)
export function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
