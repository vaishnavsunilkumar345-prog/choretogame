import * as THREE from 'three';

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return { canvas, ctx };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export interface ProceduralTexturePack {
  oakFloor: THREE.CanvasTexture;
  marble: THREE.CanvasTexture;
  subwayTile: THREE.CanvasTexture;
  wovenRug: THREE.CanvasTexture;
  wallPlaster: THREE.CanvasTexture;
  messySpill: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(
  anisotropy: number,
): ProceduralTexturePack {
  // 1. Warm Oak Plank Floor
  const oak = makeCanvas(512, 512);
  oak.ctx.fillStyle = '#8b6542';
  oak.ctx.fillRect(0, 0, 512, 512);
  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const offset = (row % 2) * 128;
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + offset;
      const shade = 128 + ((row * 17 + col * 31) % 24) - 12;
      oak.ctx.fillStyle = `rgb(${shade + 22}, ${shade - 12}, ${shade - 45})`;
      oak.ctx.fillRect(x + 2, y + 2, 252, plankH - 4);
      // Subtle grain streaks
      oak.ctx.strokeStyle = 'rgba(55, 32, 14, 0.14)';
      oak.ctx.lineWidth = 1.5;
      for (let g = 0; g < 6; g++) {
        const gy = y + 8 + g * 9;
        oak.ctx.beginPath();
        oak.ctx.moveTo(x + 6, gy);
        oak.ctx.bezierCurveTo(x + 80, gy + 3, x + 170, gy - 3, x + 248, gy);
        oak.ctx.stroke();
      }
    }
    oak.ctx.fillStyle = 'rgba(40, 24, 10, 0.45)';
    oak.ctx.fillRect(0, y, 512, 2);
  }
  const oakFloor = finalizeTexture(oak.canvas, anisotropy, 4, 4);

  // 2. Calacatta Marble
  const marb = makeCanvas(512, 512);
  marb.ctx.fillStyle = '#f2f0ec';
  marb.ctx.fillRect(0, 0, 512, 512);
  marb.ctx.strokeStyle = 'rgba(130, 128, 124, 0.28)';
  marb.ctx.lineWidth = 3;
  for (let i = 0; i < 11; i++) {
    marb.ctx.beginPath();
    let vx = (i * 53) % 512;
    let vy = 0;
    marb.ctx.moveTo(vx, vy);
    for (let s = 0; s < 6; s++) {
      vx += ((i * 37 + s * 61) % 90) - 45;
      vy += 86;
      marb.ctx.lineTo(vx, vy);
    }
    marb.ctx.stroke();
  }
  const marble = finalizeTexture(marb.canvas, anisotropy, 2, 2);

  // 3. Cream Subway Backsplash Tile
  const tile = makeCanvas(256, 256);
  tile.ctx.fillStyle = '#d4d8cf';
  tile.ctx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) {
    const off = (r % 2) * 32;
    for (let c = -1; c < 5; c++) {
      tile.ctx.fillStyle = r % 2 === 0 ? '#eef1ea' : '#e7ebe3';
      tile.ctx.fillRect(c * 64 + off + 2, r * 32 + 2, 60, 28);
    }
  }
  const subwayTile = finalizeTexture(tile.canvas, anisotropy, 4, 2);

  // 4. Woven Herringbone Rug
  const rug = makeCanvas(256, 256);
  rug.ctx.fillStyle = '#d4cbb8';
  rug.ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 8) {
      const alt = ((x + y) / 8) % 2 === 0;
      rug.ctx.fillStyle = alt ? '#c5baa4' : '#ded6c4';
      rug.ctx.fillRect(x, y, 7, 7);
    }
  }
  const wovenRug = finalizeTexture(rug.canvas, anisotropy, 6, 4);

  // 5. Soft Plaster Wall
  const wall = makeCanvas(256, 256);
  wall.ctx.fillStyle = '#e5e7df';
  wall.ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const wx = (i * 97) % 256;
    const wy = (i * 53) % 256;
    wall.ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(180,185,175,0.12)';
    wall.ctx.fillRect(wx, wy, 4, 4);
  }
  const wallPlaster = finalizeTexture(wall.canvas, anisotropy, 3, 2);

  // 6. Messy Coffee / Grime Decal
  const spill = makeCanvas(256, 256);
  spill.ctx.clearRect(0, 0, 256, 256);
  const grad = spill.ctx.createRadialGradient(128, 128, 16, 128, 128, 110);
  grad.addColorStop(0, 'rgba(92, 52, 22, 0.72)');
  grad.addColorStop(0.55, 'rgba(110, 68, 32, 0.45)');
  grad.addColorStop(1, 'rgba(110, 68, 32, 0)');
  spill.ctx.fillStyle = grad;
  spill.ctx.beginPath();
  spill.ctx.arc(128, 128, 112, 0, Math.PI * 2);
  spill.ctx.fill();
  spill.ctx.strokeStyle = 'rgba(72, 38, 14, 0.65)';
  spill.ctx.lineWidth = 4;
  spill.ctx.beginPath();
  spill.ctx.arc(122, 124, 44, 0, Math.PI * 2);
  spill.ctx.stroke();
  const messySpill = finalizeTexture(spill.canvas, anisotropy, 1, 1);

  return {
    oakFloor,
    marble,
    subwayTile,
    wovenRug,
    wallPlaster,
    messySpill,
    dispose: () => {
      oakFloor.dispose();
      marble.dispose();
      subwayTile.dispose();
      wovenRug.dispose();
      wallPlaster.dispose();
      messySpill.dispose();
    },
  };
}
