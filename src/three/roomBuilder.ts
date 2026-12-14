import * as THREE from 'three';
import type { RoomId } from '../data/rooms';
import type { ProceduralTexturePack } from './textures';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface InteractiveSpot3D {
  id: string;
  hitbox: THREE.Mesh;
  worldPos: THREE.Vector3;
  maxDist: number;
  progress: number;
  beacon: THREE.Mesh;
  updateVisual: (
    progress: number,
    isWorking: boolean,
    dt: number,
    elapsed: number,
  ) => void;
}

export interface BuiltRoom3D {
  root: THREE.Group;
  spawnPos: THREE.Vector3;
  spawnYaw: number;
  roomBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  colliders: ColliderBox[];
  spots: InteractiveSpot3D[];
  hitboxes: THREE.Mesh[];
  sparkleAnchor: (id: string) => THREE.Vector3;
  updateAmbient: (dt: number, elapsed: number) => void;
}

function makeSpotBeacon(pos: THREE.Vector3): THREE.Mesh {
  const geo = new THREE.OctahedronGeometry(0.11, 0);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xe5a00d,
    emissive: 0xe5a00d,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.3,
    transparent: true,
    opacity: 0.9,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(pos);
  return mesh;
}

function makeHitbox(
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  spotId: string,
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshBasicMaterial({ visible: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.userData.spotId = spotId;
  return mesh;
}

function addBaseArchitecture(
  root: THREE.Group,
  textures: ProceduralTexturePack,
  wallColor: number,
  trimColor: number,
  windowWall: 'north' | 'east',
) {
  const W = 9;
  const D = 9;
  const H = 3.2;

  // Floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(W, D),
    new THREE.MeshStandardMaterial({
      map: textures.oakFloor,
      roughness: 0.62,
      metalness: 0.04,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Ceiling
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(W, D),
    new THREE.MeshStandardMaterial({
      color: 0xf4f5ef,
      roughness: 0.9,
      metalness: 0.0,
    }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  root.add(ceiling);

  // Ceiling Warm Pendant Light Fixture
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.45, 8),
    new THREE.MeshStandardMaterial({ color: 0x222620, roughness: 0.5 }),
  );
  cord.position.set(0, H - 0.225, 0);
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.22, 20, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x283529,
      roughness: 0.45,
      metalness: 0.35,
      side: THREE.DoubleSide,
    }),
  );
  shade.position.set(0, H - 0.48, 0);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: 0xffdf9e,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    }),
  );
  bulb.position.set(0, H - 0.54, 0);
  root.add(cord, shade, bulb);

  const wallMat = new THREE.MeshStandardMaterial({
    color: wallColor,
    map: textures.wallPlaster,
    roughness: 0.88,
    metalness: 0.0,
  });

  // Back (North, z = -4.5), Front (South, z = 4.5), Left (West, x = -4.5), Right (East, x = 4.5)
  const northWall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat);
  northWall.position.set(0, H / 2, -D / 2);
  northWall.receiveShadow = true;

  const southWall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat);
  southWall.position.set(0, H / 2, D / 2);
  southWall.rotation.y = Math.PI;
  southWall.receiveShadow = true;

  const westWall = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wallMat);
  westWall.position.set(-W / 2, H / 2, 0);
  westWall.rotation.y = Math.PI / 2;
  westWall.receiveShadow = true;

  const eastWall = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wallMat);
  eastWall.position.set(W / 2, H / 2, 0);
  eastWall.rotation.y = -Math.PI / 2;
  eastWall.receiveShadow = true;

  root.add(northWall, southWall, westWall, eastWall);

  // Baseboards
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.65,
  });
  const baseboards: Array<[number, number, number, number, number, number]> = [
    [W, 0.14, 0.04, 0, 0.07, -D / 2 + 0.02],
    [W, 0.14, 0.04, 0, 0.07, D / 2 - 0.02],
    [0.04, 0.14, D, -W / 2 + 0.02, 0.07, 0],
    [0.04, 0.14, D, W / 2 - 0.02, 0.07, 0],
  ];
  baseboards.forEach(([bw, bh, bd, bx, by, bz]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), trimMat);
    m.position.set(bx, by, bz);
    root.add(m);
  });

  // Sunlit Garden Window
  const winGroup = new THREE.Group();
  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 1.45),
    new THREE.MeshBasicMaterial({ color: 0xcae9f5 }),
  );
  const skyGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 0.55),
    new THREE.MeshBasicMaterial({ color: 0x76a869 }),
  );
  skyGlow.position.set(0, -0.45, 0.005);
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xf4f5f0,
    roughness: 0.5,
  });
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.08, 0.08), frameMat);
  frameTop.position.set(0, 0.76, 0.02);
  const frameBot = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.09, 0.12), frameMat);
  frameBot.position.set(0, -0.76, 0.04);
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.52, 0.08), frameMat);
  frameL.position.set(-1.09, 0, 0.02);
  const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.52, 0.08), frameMat);
  frameR.position.set(1.09, 0, 0.02);
  const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.45, 0.05), frameMat);
  mullionV.position.set(0, 0, 0.02);
  winGroup.add(winGlass, skyGlow, frameTop, frameBot, frameL, frameR, mullionV);

  if (windowWall === 'east') {
    winGroup.position.set(W / 2 - 0.03, 1.75, 0);
    winGroup.rotation.y = -Math.PI / 2;
  } else {
    winGroup.position.set(0, 1.85, -D / 2 + 0.03);
  }
  root.add(winGroup);
}

function buildKitchenRoom(
  textures: ProceduralTexturePack,
  completedIds: Set<string>,
): BuiltRoom3D {
  const root = new THREE.Group();
  addBaseArchitecture(root, textures, 0xe8ece2, 0xf2f3ee, 'east');

  const colliders: ColliderBox[] = [];
  const spots: InteractiveSpot3D[] = [];
  const hitboxes: THREE.Mesh[] = [];

  const cabinetMat = new THREE.MeshStandardMaterial({
    color: 0x3b593f,
    roughness: 0.55,
    metalness: 0.05,
  });
  const marbleMat = new THREE.MeshStandardMaterial({
    map: textures.marble,
    roughness: 0.25,
    metalness: 0.04,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd0d5d2,
    roughness: 0.28,
    metalness: 0.85,
  });
  const oakMat = new THREE.MeshStandardMaterial({
    color: 0xa2744a,
    roughness: 0.62,
  });

  // North Counter Run (Refrigerator + Stove + Farmhouse Sink)
  const counterBase = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.9, 0.85),
    cabinetMat,
  );
  counterBase.position.set(0.6, 0.45, -4.05);
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  root.add(counterBase);

  const counterTop = new THREE.Mesh(
    new THREE.BoxGeometry(6.86, 0.06, 0.9),
    marbleMat,
  );
  counterTop.position.set(0.6, 0.93, -4.05);
  counterTop.receiveShadow = true;
  root.add(counterTop);

  // Backsplash
  const backsplash = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 1.05),
    new THREE.MeshStandardMaterial({ map: textures.subwayTile, roughness: 0.35 }),
  );
  backsplash.position.set(0.6, 1.48, -4.48);
  root.add(backsplash);

  // Tall Stainless Fridge on North-West
  const fridge = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 2.25, 0.9),
    steelMat,
  );
  fridge.position.set(-3.4, 1.125, -4.02);
  fridge.castShadow = true;
  const fridgeHandle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.8, 8),
    new THREE.MeshStandardMaterial({ color: 0xe6e8e6, metalness: 0.9, roughness: 0.2 }),
  );
  fridgeHandle.position.set(-3.0, 1.35, -3.54);
  root.add(fridge, fridgeHandle);
  colliders.push({ minX: -4.4, maxX: 4.4, minZ: -4.45, maxZ: -3.48 });

  // Center Calacatta Marble Island
  const islandBase = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.9, 1.25),
    cabinetMat,
  );
  islandBase.position.set(0, 0.45, -0.5);
  islandBase.castShadow = true;
  islandBase.receiveShadow = true;
  const islandTop = new THREE.Mesh(
    new THREE.BoxGeometry(2.74, 0.07, 1.38),
    marbleMat,
  );
  islandTop.position.set(0, 0.935, -0.5);
  islandTop.castShadow = true;
  islandTop.receiveShadow = true;
  root.add(islandBase, islandTop);
  colliders.push({ minX: -1.45, maxX: 1.45, minZ: -1.25, maxZ: 0.28 });

  // Island Stools
  for (const sx of [-0.75, 0.75]) {
    const stoolSeat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.2, 0.06, 16),
      oakMat,
    );
    stoolSeat.position.set(sx, 0.65, 0.45);
    const stoolLeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.05, 0.64, 10),
      new THREE.MeshStandardMaterial({ color: 0x222520, metalness: 0.6, roughness: 0.4 }),
    );
    stoolLeg.position.set(sx, 0.32, 0.45);
    root.add(stoolSeat, stoolLeg);
  }

  // --- SPOT 1: FARMHOUSE SINK & WASH PLATES (with live running tap water + bubbles!) ---
  const sinkPos = new THREE.Vector3(2.3, 0.96, -4.02);
  const sinkBasin = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.24, 0.65),
    new THREE.MeshStandardMaterial({ color: 0xf6f6f2, roughness: 0.22 }),
  );
  sinkBasin.position.set(2.3, 0.88, -4.02);
  const sinkWaterPool = new THREE.Mesh(
    new THREE.PlaneGeometry(1.04, 0.56),
    new THREE.MeshStandardMaterial({
      color: 0x7ed0f0,
      roughness: 0.1,
      metalness: 0.1,
      transparent: true,
      opacity: 0.0,
    }),
  );
  sinkWaterPool.rotation.x = -Math.PI / 2;
  sinkWaterPool.position.set(2.3, 0.95, -4.02);

  // Gooseneck Faucet
  const faucetBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.04, 0.24, 12),
    steelMat,
  );
  faucetBase.position.set(2.3, 1.09, -4.34);
  const faucetSpout = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.018, 10, 18, Math.PI),
    steelMat,
  );
  faucetSpout.position.set(2.3, 1.21, -4.23);
  faucetSpout.rotation.y = Math.PI / 2;

  const faucetLeverPivot = new THREE.Group();
  faucetLeverPivot.position.set(2.43, 1.03, -4.34);
  const faucetLever = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.09, 0.025),
    steelMat,
  );
  faucetLever.position.set(0, 0.045, 0);
  faucetLeverPivot.add(faucetLever);

  // Animated Water Stream
  const waterStreamMat = new THREE.MeshStandardMaterial({
    color: 0x9be2ff,
    emissive: 0x3b8ea5,
    emissiveIntensity: 0.3,
    roughness: 0.08,
    transparent: true,
    opacity: 0.72,
  });
  const waterStream = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.024, 0.34, 10),
    waterStreamMat,
  );
  waterStream.position.set(2.3, 1.08, -4.12);
  waterStream.visible = false;

  // Soap Bubbles during washing
  const bubbleGroup = new THREE.Group();
  bubbleGroup.position.set(2.3, 0.98, -4.05);
  const bubbles: THREE.Mesh[] = [];
  const bubbleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xcdf0ff,
    emissiveIntensity: 0.25,
    roughness: 0.1,
    transparent: true,
    opacity: 0.85,
  });
  for (let i = 0; i < 10; i++) {
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(0.02 + (i % 3) * 0.009, 8, 8),
      bubbleMat,
    );
    b.position.set(((i % 5) - 2) * 0.08, 0, (Math.floor(i / 5) - 0.5) * 0.14);
    bubbleGroup.add(b);
    bubbles.push(b);
  }
  bubbleGroup.visible = false;

  // Dirty Plates Stack -> Clean Plates on Drying Rack
  const plates: Array<{
    mesh: THREE.Mesh;
    grime: THREE.Mesh;
    dirtyPos: THREE.Vector3;
    dirtyRot: THREE.Euler;
    cleanPos: THREE.Vector3;
    cleanRot: THREE.Euler;
  }> = [];
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0xfafaf6,
    roughness: 0.25,
  });
  for (let i = 0; i < 4; i++) {
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.1, 0.024, 20),
      plateMat,
    );
    const grime = new THREE.Mesh(
      new THREE.CircleGeometry(0.095, 14),
      new THREE.MeshBasicMaterial({
        color: 0x7c4b23,
        transparent: true,
        opacity: 0.85,
      }),
    );
    grime.rotation.x = -Math.PI / 2;
    grime.position.y = 0.014;
    plate.add(grime);
    root.add(plate);
    plates.push({
      mesh: plate,
      grime,
      dirtyPos: new THREE.Vector3(2.18 + (i % 2) * 0.12, 0.94 + i * 0.025, -4.02),
      dirtyRot: new THREE.Euler(0.15 * (i % 2 ? 1 : -1), 0, 0.12 * (i - 1.5)),
      cleanPos: new THREE.Vector3(3.05 + i * 0.055, 1.08, -4.05),
      cleanRot: new THREE.Euler(0, 0, Math.PI / 2 - 0.12),
    });
  }

  root.add(
    sinkBasin,
    sinkWaterPool,
    faucetBase,
    faucetSpout,
    faucetLeverPivot,
    waterStream,
    bubbleGroup,
  );

  const sinkHitbox = makeHitbox(1.5, 0.9, 0.9, 2.4, 1.1, -4.0, 'k_sink');
  root.add(sinkHitbox);
  hitboxes.push(sinkHitbox);
  const sinkBeacon = makeSpotBeacon(new THREE.Vector3(2.3, 1.62, -4.0));
  root.add(sinkBeacon);

  const sinkInitial = completedIds.has('k_sink') ? 1 : 0;
  const applySink = (p: number, isWorking: boolean, _dt: number, elapsed: number) => {
    const activeWash = isWorking && p < 1;
    waterStream.visible = activeWash;
    bubbleGroup.visible = activeWash;
    faucetLeverPivot.rotation.z = activeWash ? -0.65 : 0;
    (sinkWaterPool.material as THREE.MeshStandardMaterial).opacity = activeWash
      ? 0.55 + Math.sin(elapsed * 8) * 0.08
      : 0;
    if (activeWash) {
      waterStream.scale.set(
        1 + Math.sin(elapsed * 24) * 0.08,
        1,
        1 + Math.cos(elapsed * 22) * 0.08,
      );
      bubbles.forEach((b, idx) => {
        b.position.y = ((elapsed * 0.4 + idx * 0.13) % 0.28);
        b.scale.setScalar(0.8 + Math.sin(elapsed * 6 + idx) * 0.25);
      });
    }
    plates.forEach((pl) => {
      pl.mesh.position.lerpVectors(pl.dirtyPos, pl.cleanPos, p);
      pl.mesh.rotation.set(
        THREE.MathUtils.lerp(pl.dirtyRot.x, pl.cleanRot.x, p),
        THREE.MathUtils.lerp(pl.dirtyRot.y, pl.cleanRot.y, p),
        THREE.MathUtils.lerp(pl.dirtyRot.z, pl.cleanRot.z, p),
      );
      (pl.grime.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - p * 1.4);
      pl.grime.visible = p < 0.85;
    });
    sinkBeacon.visible = p < 1;
  };
  applySink(sinkInitial, false, 0, 0);
  spots.push({
    id: 'k_sink',
    hitbox: sinkHitbox,
    worldPos: sinkPos,
    maxDist: 2.8,
    progress: sinkInitial,
    beacon: sinkBeacon,
    updateVisual: applySink,
  });

  // --- SPOT 2: MARBLE ISLAND SPILLS & CLUTTER (Towel) ---
  const islandSpills: THREE.Mesh[] = [];
  for (const [sx, sz, sc] of [
    [-0.55, -0.55, 0.45],
    [0.45, -0.35, 0.36],
    [0.05, -0.7, 0.32],
  ]) {
    const decal = new THREE.Mesh(
      new THREE.PlaneGeometry(sc, sc),
      new THREE.MeshBasicMaterial({
        map: textures.messySpill,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    );
    decal.rotation.x = -Math.PI / 2;
    decal.position.set(sx, 0.975, sz);
    root.add(decal);
    islandSpills.push(decal);
  }
  const strayMugs: THREE.Group[] = [];
  for (const [mx, mz] of [
    [-0.4, -0.35],
    [0.62, -0.65],
  ]) {
    const mg = new THREE.Group();
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.044, 0.11, 14),
      new THREE.MeshStandardMaterial({ color: 0xc26e4a, roughness: 0.35 }),
    );
    cup.position.y = 0.055;
    mg.add(cup);
    mg.position.set(mx, 0.97, mz);
    root.add(mg);
    strayMugs.push(mg);
  }
  // Potted Basil centerpiece (always on island)
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.08, 0.14, 14),
    new THREE.MeshStandardMaterial({ color: 0xb86f4c, roughness: 0.8 }),
  );
  pot.position.set(0, 1.04, -0.5);
  const foliage = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.14, 1),
    new THREE.MeshStandardMaterial({ color: 0x3b7a3e, roughness: 0.78 }),
  );
  foliage.position.set(0, 1.18, -0.5);
  root.add(pot, foliage);

  const islandHitbox = makeHitbox(2.5, 0.6, 1.3, 0, 1.05, -0.5, 'k_island');
  root.add(islandHitbox);
  hitboxes.push(islandHitbox);
  const islandBeacon = makeSpotBeacon(new THREE.Vector3(0, 1.58, -0.5));
  root.add(islandBeacon);
  const islandInitial = completedIds.has('k_island') ? 1 : 0;
  const applyIsland = (p: number) => {
    islandSpills.forEach((s) => {
      (s.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - p);
      s.visible = p < 0.98;
    });
    strayMugs.forEach((m) => {
      m.scale.setScalar(Math.max(0.001, 1 - p));
      m.visible = p < 0.96;
    });
    islandBeacon.visible = p < 1;
  };
  applyIsland(islandInitial);
  spots.push({
    id: 'k_island',
    hitbox: islandHitbox,
    worldPos: new THREE.Vector3(0, 0.98, -0.5),
    maxDist: 2.8,
    progress: islandInitial,
    beacon: islandBeacon,
    updateVisual: applyIsland,
  });

  // --- SPOT 3: PANTRY SHELVES ON WEST WALL (Hand) ---
  colliders.push({ minX: -4.45, maxX: -3.55, minZ: -2.0, maxZ: 1.4 });
  const shelfUnit = new THREE.Group();
  shelfUnit.position.set(-4.15, 0, -0.3);
  const rackWood = new THREE.MeshStandardMaterial({ color: 0x7c5433, roughness: 0.6 });
  for (const sz of [-1.05, 1.05]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 0.06), rackWood);
    post.position.set(0, 1.1, sz);
    post.castShadow = true;
    shelfUnit.add(post);
  }
  const shelfHeights = [0.65, 1.25, 1.85];
  shelfHeights.forEach((sy) => {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 2.15), rackWood);
    plank.position.set(0, sy, 0);
    plank.castShadow = true;
    plank.receiveShadow = true;
    shelfUnit.add(plank);
  });
  root.add(shelfUnit);

  const jars: Array<{
    mesh: THREE.Mesh;
    messyPos: THREE.Vector3;
    messyRot: THREE.Euler;
    cleanPos: THREE.Vector3;
    cleanRot: THREE.Euler;
  }> = [];
  const jarColors = [0xd48c46, 0x4e7c59, 0xb8524c, 0xe0b958, 0x5c7c99, 0x9c6c46];
  for (let row = 0; row < 2; row++) {
    const sy = shelfHeights[row + 1] + 0.025;
    for (let j = 0; j < 4; j++) {
      const isBox = j % 2 === 0;
      const mesh = new THREE.Mesh(
        isBox
          ? new THREE.BoxGeometry(0.14, 0.24, 0.16)
          : new THREE.CylinderGeometry(0.065, 0.065, 0.2, 12),
        new THREE.MeshStandardMaterial({
          color: jarColors[(row * 4 + j) % jarColors.length],
          roughness: 0.45,
        }),
      );
      const hOffset = isBox ? 0.12 : 0.1;
      const cleanPos = new THREE.Vector3(-4.15, sy + hOffset, -0.75 + j * 0.46);
      const messyPos = new THREE.Vector3(
        -4.05 + ((j % 2) - 0.5) * 0.08,
        sy + (j === 1 ? 0.065 : hOffset),
        -0.78 + j * 0.44 + (row === 0 ? 0.08 : -0.06),
      );
      const messyRot = new THREE.Euler(
        j === 1 ? Math.PI / 2 - 0.1 : (j - 1.5) * 0.22,
        (j - 1) * 0.45,
        j === 2 ? 0.35 : -0.25,
      );
      root.add(mesh);
      jars.push({
        mesh,
        messyPos,
        messyRot,
        cleanPos,
        cleanRot: new THREE.Euler(0, 0, 0),
      });
    }
  }

  const shelfHitbox = makeHitbox(0.8, 1.8, 2.2, -4.1, 1.35, -0.3, 'k_shelf');
  root.add(shelfHitbox);
  hitboxes.push(shelfHitbox);
  const shelfBeacon = makeSpotBeacon(new THREE.Vector3(-3.8, 2.15, -0.3));
  root.add(shelfBeacon);
  const shelfInitial = completedIds.has('k_shelf') ? 1 : 0;
  const applyShelf = (p: number) => {
    jars.forEach((jr) => {
      jr.mesh.position.lerpVectors(jr.messyPos, jr.cleanPos, p);
      jr.mesh.rotation.set(
        THREE.MathUtils.lerp(jr.messyRot.x, jr.cleanRot.x, p),
        THREE.MathUtils.lerp(jr.messyRot.y, jr.cleanRot.y, p),
        THREE.MathUtils.lerp(jr.messyRot.z, jr.cleanRot.z, p),
      );
    });
    shelfBeacon.visible = p < 1;
  };
  applyShelf(shelfInitial);
  spots.push({
    id: 'k_shelf',
    hitbox: shelfHitbox,
    worldPos: new THREE.Vector3(-4.0, 1.35, -0.3),
    maxDist: 2.8,
    progress: shelfInitial,
    beacon: shelfBeacon,
    updateVisual: applyShelf,
  });

  // --- SPOT 4: GAS RANGE & STOVE (Sponge) ---
  const stoveBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.94, 0.88),
    steelMat,
  );
  stoveBody.position.set(0.3, 0.47, -4.03);
  root.add(stoveBody);
  const burnerMat = new THREE.MeshStandardMaterial({ color: 0x1e201e, roughness: 0.7 });
  for (const [bx, bz] of [
    [0.05, -4.2],
    [0.55, -4.2],
    [0.05, -3.86],
    [0.55, -3.86],
  ]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 16), burnerMat);
    b.position.set(bx, 0.96, bz);
    root.add(b);
  }
  const skillet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.14, 0.05, 18),
    new THREE.MeshStandardMaterial({ color: 0x2a2c2b, roughness: 0.35, metalness: 0.75 }),
  );
  const skilletDirty = new THREE.Vector3(0.22, 0.99, -3.95);
  const skilletClean = new THREE.Vector3(0.05, 0.99, -3.86);
  root.add(skillet);

  const stoveGrime: THREE.Mesh[] = [];
  for (const [gx, gz] of [
    [0.45, -4.05],
    [-0.05, -4.15],
  ]) {
    const g = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.32),
      new THREE.MeshBasicMaterial({
        map: textures.messySpill,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      }),
    );
    g.rotation.x = -Math.PI / 2;
    g.position.set(gx, 0.955, gz);
    root.add(g);
    stoveGrime.push(g);
  }

  const stoveHitbox = makeHitbox(1.2, 0.9, 0.95, 0.3, 1.1, -4.0, 'k_stove');
  root.add(stoveHitbox);
  hitboxes.push(stoveHitbox);
  const stoveBeacon = makeSpotBeacon(new THREE.Vector3(0.3, 1.62, -4.0));
  root.add(stoveBeacon);
  const stoveInitial = completedIds.has('k_stove') ? 1 : 0;
  const applyStove = (p: number) => {
    stoveGrime.forEach((g) => {
      (g.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - p);
      g.visible = p < 0.98;
    });
    skillet.position.lerpVectors(skilletDirty, skilletClean, p);
    stoveBeacon.visible = p < 1;
  };
  applyStove(stoveInitial);
  spots.push({
    id: 'k_stove',
    hitbox: stoveHitbox,
    worldPos: new THREE.Vector3(0.3, 1.0, -4.0),
    maxDist: 2.8,
    progress: stoveInitial,
    beacon: stoveBeacon,
    updateVisual: applyStove,
  });

  // --- SPOT 5: KITCHEN FLOOR CRUMBS & FLOUR (Broom) ---
  const floorDebris: THREE.Mesh[] = [];
  const crumbMat = new THREE.MeshStandardMaterial({ color: 0xe3d5b8, roughness: 0.95 });
  for (let i = 0; i < 16; i++) {
    const c = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.035 + (i % 3) * 0.015, 0),
      crumbMat,
    );
    c.position.set(
      -0.8 + ((i * 37) % 24) * 0.085,
      0.02,
      1.1 + ((i * 53) % 14) * 0.075,
    );
    root.add(c);
    floorDebris.push(c);
  }
  const floorHitbox = makeHitbox(2.3, 0.45, 1.4, 0.1, 0.22, 1.5, 'k_floor');
  root.add(floorHitbox);
  hitboxes.push(floorHitbox);
  const floorBeacon = makeSpotBeacon(new THREE.Vector3(0.1, 0.72, 1.5));
  root.add(floorBeacon);
  const floorInitial = completedIds.has('k_floor') ? 1 : 0;
  const applyFloor = (p: number) => {
    floorDebris.forEach((c, idx) => {
      const threshold = idx / floorDebris.length;
      const localScale = Math.max(0.001, 1 - Math.max(0, (p - threshold * 0.4) * 1.6));
      c.scale.setScalar(localScale);
      c.visible = localScale > 0.02;
    });
    floorBeacon.visible = p < 1;
  };
  applyFloor(floorInitial);
  spots.push({
    id: 'k_floor',
    hitbox: floorHitbox,
    worldPos: new THREE.Vector3(0.1, 0.1, 1.5),
    maxDist: 3.1,
    progress: floorInitial,
    beacon: floorBeacon,
    updateVisual: applyFloor,
  });

  return {
    root,
    spawnPos: new THREE.Vector3(0, 1.58, 2.75),
    spawnYaw: 0,
    roomBounds: { minX: -4.1, maxX: 4.1, minZ: -4.1, maxZ: 4.1 },
    colliders,
    spots,
    hitboxes,
    sparkleAnchor: (id) =>
      spots.find((s) => s.id === id)?.worldPos ?? new THREE.Vector3(),
    updateAmbient: (_dt, elapsed) => {
      spots.forEach((s, idx) => {
        if (s.beacon.visible) {
          s.beacon.rotation.y = elapsed * 1.6 + idx;
          s.beacon.position.y += Math.sin(elapsed * 2.5 + idx) * 0.0008;
        }
      });
    },
  };
}

function buildBedroomRoom(
  textures: ProceduralTexturePack,
  completedIds: Set<string>,
): BuiltRoom3D {
  const root = new THREE.Group();
  addBaseArchitecture(root, textures, 0xe4e7df, 0xf2f2ec, 'east');

  const colliders: ColliderBox[] = [];
  const spots: InteractiveSpot3D[] = [];
  const hitboxes: THREE.Mesh[] = [];

  const walnutMat = new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.58 });
  const linenMat = new THREE.MeshStandardMaterial({ color: 0xeae6dc, roughness: 0.9 });
  const sageMat = new THREE.MeshStandardMaterial({ color: 0x4b6a4f, roughness: 0.85 });

  // Woven Rug under bed
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.02, 2.8),
    new THREE.MeshStandardMaterial({ map: textures.wovenRug, roughness: 0.95 }),
  );
  rug.position.set(0, 0.01, -1.5);
  rug.receiveShadow = true;
  root.add(rug);

  // --- SPOT 1: QUEEN BED (Hand) ---
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.32, 2.25), walnutMat);
  bedFrame.position.set(0, 0.16, -3.1);
  bedFrame.castShadow = true;
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.15, 0.12), walnutMat);
  headboard.position.set(0, 0.65, -4.22);
  headboard.castShadow = true;
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.24, 2.12), linenMat);
  mattress.position.set(0, 0.44, -3.1);
  mattress.receiveShadow = true;
  const duvet = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.09, 1.5), sageMat);
  duvet.position.set(0, 0.56, -2.75);
  duvet.castShadow = true;

  // Rumpled blanket lump that flattens when bed is made
  const rumple = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 12, 10),
    sageMat,
  );
  rumple.position.set(0.18, 0.63, -2.7);
  rumple.scale.set(1.3, 0.35, 1.1);

  const pillowL = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.42), linenMat);
  const pillowR = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.42), linenMat);
  root.add(bedFrame, headboard, mattress, duvet, rumple, pillowL, pillowR);
  colliders.push({ minX: -1.15, maxX: 1.15, minZ: -4.4, maxZ: -1.85 });

  const bedHitbox = makeHitbox(2.1, 0.9, 2.2, 0, 0.75, -3.1, 'b_bed');
  root.add(bedHitbox);
  hitboxes.push(bedHitbox);
  const bedBeacon = makeSpotBeacon(new THREE.Vector3(0, 1.38, -3.0));
  root.add(bedBeacon);
  const bedInitial = completedIds.has('b_bed') ? 1 : 0;
  const applyBed = (p: number) => {
    rumple.scale.set(
      1.3,
      Math.max(0.02, 0.35 * (1 - p)),
      1.1,
    );
    rumple.visible = p < 0.95;
    pillowL.position.set(
      THREE.MathUtils.lerp(-0.52, -0.46, p),
      THREE.MathUtils.lerp(0.62, 0.64, p),
      THREE.MathUtils.lerp(-3.55, -3.85, p),
    );
    pillowL.rotation.set(
      THREE.MathUtils.lerp(0.15, 0.25, p),
      THREE.MathUtils.lerp(0.55, 0, p),
      THREE.MathUtils.lerp(-0.2, 0, p),
    );
    pillowR.position.set(
      THREE.MathUtils.lerp(0.32, 0.46, p),
      THREE.MathUtils.lerp(0.66, 0.64, p),
      THREE.MathUtils.lerp(-3.35, -3.85, p),
    );
    pillowR.rotation.set(
      THREE.MathUtils.lerp(-0.18, 0.25, p),
      THREE.MathUtils.lerp(-0.65, 0, p),
      THREE.MathUtils.lerp(0.28, 0, p),
    );
    bedBeacon.visible = p < 1;
  };
  applyBed(bedInitial);
  spots.push({
    id: 'b_bed',
    hitbox: bedHitbox,
    worldPos: new THREE.Vector3(0, 0.85, -3.0),
    maxDist: 3.1,
    progress: bedInitial,
    beacon: bedBeacon,
    updateVisual: applyBed,
  });

  // --- SPOT 2: WARDROBE & CLOSET SHELVES ON WEST WALL (Hand) ---
  colliders.push({ minX: -4.45, maxX: -3.4, minZ: -2.4, maxZ: 0.4 });
  const wardGroup = new THREE.Group();
  wardGroup.position.set(-4.05, 0, -1.0);
  const wardBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.3, 2.0), walnutMat);
  wardBack.position.set(-0.35, 1.15, 0);
  const wardSideL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.3, 0.06), walnutMat);
  wardSideL.position.set(0, 1.15, -1.0);
  const wardSideR = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.3, 0.06), walnutMat);
  wardSideR.position.set(0, 1.15, 1.0);
  const wardTop = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 2.06), walnutMat);
  wardTop.position.set(0, 2.32, 0);
  wardGroup.add(wardBack, wardSideL, wardSideR, wardTop);

  const wardShelves = [0.65, 1.25, 1.75];
  wardShelves.forEach((sy) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.04, 1.94), walnutMat);
    sh.position.set(0, sy, 0);
    wardGroup.add(sh);
  });
  root.add(wardGroup);

  const foldedStacks: Array<{
    mesh: THREE.Mesh;
    messyPos: THREE.Vector3;
    messyRot: THREE.Euler;
    cleanPos: THREE.Vector3;
  }> = [];
  const shirtCols = [0x4c7c59, 0xd8a84e, 0x627c9c, 0xc46b54, 0x89a882, 0xd4cfc4];
  for (let i = 0; i < 6; i++) {
    const sh = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.075, 0.36),
      new THREE.MeshStandardMaterial({ color: shirtCols[i], roughness: 0.85 }),
    );
    const shelfIdx = i < 3 ? 0 : 1;
    const slotIdx = i % 3;
    const cleanPos = new THREE.Vector3(
      -4.0,
      wardShelves[shelfIdx] + 0.06 + (slotIdx % 2) * 0.075,
      -0.55 + Math.floor(slotIdx / 1) * 0.52,
    );
    const messyPos = new THREE.Vector3(
      -3.88 + (i % 2) * 0.06,
      wardShelves[shelfIdx] + 0.07,
      -0.6 + slotIdx * 0.5,
    );
    const messyRot = new THREE.Euler(0.25 * (i % 2 ? 1 : -1), 0.55 - i * 0.2, 0.32);
    root.add(sh);
    foldedStacks.push({ mesh: sh, messyPos, messyRot, cleanPos });
  }

  const wardHitbox = makeHitbox(0.9, 2.0, 2.1, -4.0, 1.25, -1.0, 'b_wardrobe');
  root.add(wardHitbox);
  hitboxes.push(wardHitbox);
  const wardBeacon = makeSpotBeacon(new THREE.Vector3(-3.6, 2.0, -1.0));
  root.add(wardBeacon);
  const wardInitial = completedIds.has('b_wardrobe') ? 1 : 0;
  const applyWardrobe = (p: number) => {
    foldedStacks.forEach((fs) => {
      fs.mesh.position.lerpVectors(fs.messyPos, fs.cleanPos, p);
      fs.mesh.rotation.set(
        THREE.MathUtils.lerp(fs.messyRot.x, 0, p),
        THREE.MathUtils.lerp(fs.messyRot.y, 0, p),
        THREE.MathUtils.lerp(fs.messyRot.z, 0, p),
      );
    });
    wardBeacon.visible = p < 1;
  };
  applyWardrobe(wardInitial);
  spots.push({
    id: 'b_wardrobe',
    hitbox: wardHitbox,
    worldPos: new THREE.Vector3(-3.8, 1.25, -1.0),
    maxDist: 2.9,
    progress: wardInitial,
    beacon: wardBeacon,
    updateVisual: applyWardrobe,
  });

  // --- SPOT 3: STUDY DESK ON EAST WALL (Towel) ---
  colliders.push({ minX: 3.15, maxX: 4.45, minZ: -2.2, maxZ: 0.4 });
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.05, 1.85), walnutMat);
  deskTop.position.set(3.92, 0.76, -0.9);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  root.add(deskTop);
  for (const lz of [-1.72, -0.08]) {
    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.75, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x222620, roughness: 0.4, metalness: 0.6 }),
    );
    leg.position.set(3.92, 0.375, lz);
    root.add(leg);
  }
  const deskLampBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, 0.04, 12),
    new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.4 }),
  );
  deskLampBase.position.set(4.1, 0.8, -1.45);
  const deskLampNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.38, 8),
    new THREE.MeshStandardMaterial({ color: 0xd0a24a, metalness: 0.8, roughness: 0.25 }),
  );
  deskLampNeck.position.set(4.1, 0.99, -1.45);
  root.add(deskLampBase, deskLampNeck);

  const deskStain = new THREE.Mesh(
    new THREE.PlaneGeometry(0.45, 0.45),
    new THREE.MeshBasicMaterial({
      map: textures.messySpill,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }),
  );
  deskStain.rotation.x = -Math.PI / 2;
  deskStain.position.set(3.85, 0.79, -0.75);
  root.add(deskStain);

  const deskHitbox = makeHitbox(1.0, 0.8, 1.9, 3.9, 0.95, -0.9, 'b_desk');
  root.add(deskHitbox);
  hitboxes.push(deskHitbox);
  const deskBeacon = makeSpotBeacon(new THREE.Vector3(3.75, 1.38, -0.9));
  root.add(deskBeacon);
  const deskInitial = completedIds.has('b_desk') ? 1 : 0;
  const applyDesk = (p: number) => {
    (deskStain.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - p);
    deskStain.visible = p < 0.98;
    deskBeacon.visible = p < 1;
  };
  applyDesk(deskInitial);
  spots.push({
    id: 'b_desk',
    hitbox: deskHitbox,
    worldPos: new THREE.Vector3(3.8, 0.95, -0.9),
    maxDist: 2.8,
    progress: deskInitial,
    beacon: deskBeacon,
    updateVisual: applyDesk,
  });

  // --- SPOT 4: SCATTERED CLOTHES -> HAMPER (Hand) ---
  const hamper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.2, 0.56, 16),
    new THREE.MeshStandardMaterial({ color: 0xc2ab88, roughness: 0.92 }),
  );
  hamper.position.set(-2.3, 0.28, 1.6);
  hamper.castShadow = true;
  root.add(hamper);
  const floorClothes: Array<{
    mesh: THREE.Mesh;
    dirtyPos: THREE.Vector3;
    cleanPos: THREE.Vector3;
  }> = [];
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.06, 0.26),
      new THREE.MeshStandardMaterial({ color: shirtCols[i], roughness: 0.9 }),
    );
    c.rotation.y = i * 0.8;
    root.add(c);
    floorClothes.push({
      mesh: c,
      dirtyPos: new THREE.Vector3(-1.45 + (i % 2) * 0.55, 0.03, 1.1 + i * 0.28),
      cleanPos: new THREE.Vector3(-2.3, 0.45 + i * 0.03, 1.6),
    });
  }
  const clothesHitbox = makeHitbox(1.5, 0.6, 1.4, -1.6, 0.35, 1.4, 'b_clothes');
  root.add(clothesHitbox);
  hitboxes.push(clothesHitbox);
  const clothesBeacon = makeSpotBeacon(new THREE.Vector3(-1.5, 0.82, 1.4));
  root.add(clothesBeacon);
  const clothesInitial = completedIds.has('b_clothes') ? 1 : 0;
  const applyClothes = (p: number) => {
    floorClothes.forEach((fc) => {
      fc.mesh.position.lerpVectors(fc.dirtyPos, fc.cleanPos, p);
      fc.mesh.scale.setScalar(Math.max(0.55, 1 - p * 0.45));
    });
    clothesBeacon.visible = p < 1;
  };
  applyClothes(clothesInitial);
  spots.push({
    id: 'b_clothes',
    hitbox: clothesHitbox,
    worldPos: new THREE.Vector3(-1.5, 0.3, 1.4),
    maxDist: 3.0,
    progress: clothesInitial,
    beacon: clothesBeacon,
    updateVisual: applyClothes,
  });

  // --- SPOT 5: BEDROOM FLOOR DUST BUNNIES (Broom) ---
  const bDust: THREE.Mesh[] = [];
  const dustMat = new THREE.MeshStandardMaterial({ color: 0x9b978d, roughness: 0.98 });
  for (let i = 0; i < 12; i++) {
    const d = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), dustMat);
    d.position.set(1.2 + (i % 4) * 0.42, 0.03, 0.5 + Math.floor(i / 4) * 0.5);
    root.add(d);
    bDust.push(d);
  }
  const bFloorHitbox = makeHitbox(1.9, 0.45, 1.5, 1.8, 0.25, 1.0, 'b_floor');
  root.add(bFloorHitbox);
  hitboxes.push(bFloorHitbox);
  const bFloorBeacon = makeSpotBeacon(new THREE.Vector3(1.8, 0.72, 1.0));
  root.add(bFloorBeacon);
  const bFloorInitial = completedIds.has('b_floor') ? 1 : 0;
  const applyBFloor = (p: number) => {
    bDust.forEach((d, idx) => {
      const s = Math.max(0.001, 1 - Math.max(0, (p - (idx / 12) * 0.35) * 1.5));
      d.scale.setScalar(s);
      d.visible = s > 0.02;
    });
    bFloorBeacon.visible = p < 1;
  };
  applyBFloor(bFloorInitial);
  spots.push({
    id: 'b_floor',
    hitbox: bFloorHitbox,
    worldPos: new THREE.Vector3(1.8, 0.1, 1.0),
    maxDist: 3.1,
    progress: bFloorInitial,
    beacon: bFloorBeacon,
    updateVisual: applyBFloor,
  });

  return {
    root,
    spawnPos: new THREE.Vector3(0, 1.58, 2.95),
    spawnYaw: 0,
    roomBounds: { minX: -4.1, maxX: 4.1, minZ: -4.1, maxZ: 4.1 },
    colliders,
    spots,
    hitboxes,
    sparkleAnchor: (id) =>
      spots.find((s) => s.id === id)?.worldPos ?? new THREE.Vector3(),
    updateAmbient: (_dt, elapsed) => {
      spots.forEach((s, idx) => {
        if (s.beacon.visible) {
          s.beacon.rotation.y = elapsed * 1.6 + idx;
        }
      });
    },
  };
}

function buildLivingRoom(
  textures: ProceduralTexturePack,
  completedIds: Set<string>,
): BuiltRoom3D {
  const root = new THREE.Group();
  addBaseArchitecture(root, textures, 0xe8eae0, 0xf2f2ec, 'east');

  const colliders: ColliderBox[] = [];
  const spots: InteractiveSpot3D[] = [];
  const hitboxes: THREE.Mesh[] = [];

  const walnutMat = new THREE.MeshStandardMaterial({ color: 0x614228, roughness: 0.55 });
  const marbleMat = new THREE.MeshStandardMaterial({ map: textures.marble, roughness: 0.25 });
  const sofaMat = new THREE.MeshStandardMaterial({ color: 0x526b54, roughness: 0.88 });

  // --- SPOT 1: WALNUT BOOKSHELF ON WEST WALL (Hand) ---
  colliders.push({ minX: -4.45, maxX: -3.55, minZ: -2.4, maxZ: 0.6 });
  const shelfFrame = new THREE.Group();
  shelfFrame.position.set(-4.1, 0, -0.9);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.25, 2.3), walnutMat);
  back.position.set(-0.24, 1.125, 0);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.48, 2.25, 0.05), walnutMat);
  sideL.position.set(0, 1.125, -1.14);
  const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.48, 2.25, 0.05), walnutMat);
  sideR.position.set(0, 1.125, 1.14);
  shelfFrame.add(back, sideL, sideR);
  const tiers = [0.22, 0.78, 1.34, 1.9];
  tiers.forEach((ty) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 2.24), walnutMat);
    p.position.set(0, ty, 0);
    p.castShadow = true;
    p.receiveShadow = true;
    shelfFrame.add(p);
  });
  root.add(shelfFrame);

  const books: Array<{
    mesh: THREE.Mesh;
    messyPos: THREE.Vector3;
    messyRot: THREE.Euler;
    cleanPos: THREE.Vector3;
  }> = [];
  const bookColors = [0xb34c42, 0xd4a442, 0x3b6e52, 0x3b5878, 0x8f5b3a, 0xc7bfb2];
  for (let t = 1; t <= 2; t++) {
    const baseY = tiers[t] + 0.14;
    for (let b = 0; b < 6; b++) {
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.24, 0.055),
        new THREE.MeshStandardMaterial({
          color: bookColors[(t * 6 + b) % bookColors.length],
          roughness: 0.7,
        }),
      );
      const cleanPos = new THREE.Vector3(-4.08, baseY, -1.55 + b * 0.18);
      const isTilted = b % 2 === 1;
      const messyPos = new THREE.Vector3(
        -4.02,
        isTilted ? baseY - 0.03 : baseY,
        -1.5 + b * 0.2,
      );
      const messyRot = new THREE.Euler(
        isTilted ? 0.45 * (b % 3 === 1 ? 1 : -1) : 0,
        (b % 3 - 1) * 0.35,
        0,
      );
      root.add(book);
      books.push({ mesh: book, messyPos, messyRot, cleanPos });
    }
  }
  const shelfHitbox = makeHitbox(0.8, 2.0, 2.3, -4.05, 1.25, -0.9, 'l_shelf');
  root.add(shelfHitbox);
  hitboxes.push(shelfHitbox);
  const shelfBeacon = makeSpotBeacon(new THREE.Vector3(-3.65, 2.15, -0.9));
  root.add(shelfBeacon);
  const lShelfInit = completedIds.has('l_shelf') ? 1 : 0;
  const applyLShelf = (p: number) => {
    books.forEach((bk) => {
      bk.mesh.position.lerpVectors(bk.messyPos, bk.cleanPos, p);
      bk.mesh.rotation.set(
        THREE.MathUtils.lerp(bk.messyRot.x, 0, p),
        THREE.MathUtils.lerp(bk.messyRot.y, 0, p),
        THREE.MathUtils.lerp(bk.messyRot.z, 0, p),
      );
    });
    shelfBeacon.visible = p < 1;
  };
  applyLShelf(lShelfInit);
  spots.push({
    id: 'l_shelf',
    hitbox: shelfHitbox,
    worldPos: new THREE.Vector3(-3.8, 1.3, -0.9),
    maxDist: 2.9,
    progress: lShelfInit,
    beacon: shelfBeacon,
    updateVisual: applyLShelf,
  });

  // --- SPOT 2: MODULAR SOFA & CUSHIONS (Hand) ---
  colliders.push({ minX: -1.8, maxX: 1.8, minZ: -4.25, maxZ: -2.65 });
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.38, 1.05), sofaMat);
  sofaBase.position.set(0, 0.24, -3.4);
  sofaBase.castShadow = true;
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 0.24), sofaMat);
  sofaBack.position.set(0, 0.56, -3.82);
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.58, 1.05), sofaMat);
  armL.position.set(-1.48, 0.35, -3.4);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.58, 1.05), sofaMat);
  armR.position.set(1.48, 0.35, -3.4);
  root.add(sofaBase, sofaBack, armL, armR);

  const cushionMat = new THREE.MeshStandardMaterial({ color: 0xe5c16c, roughness: 0.85 });
  const cushion1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.14), cushionMat);
  const cushion2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.14), cushionMat);
  root.add(cushion1, cushion2);

  const sofaHitbox = makeHitbox(3.2, 0.9, 1.2, 0, 0.6, -3.35, 'l_sofa');
  root.add(sofaHitbox);
  hitboxes.push(sofaHitbox);
  const sofaBeacon = makeSpotBeacon(new THREE.Vector3(0, 1.25, -3.35));
  root.add(sofaBeacon);
  const lSofaInit = completedIds.has('l_sofa') ? 1 : 0;
  const applyLSofa = (p: number) => {
    cushion1.position.set(
      THREE.MathUtils.lerp(-0.95, -1.12, p),
      THREE.MathUtils.lerp(0.25, 0.58, p),
      THREE.MathUtils.lerp(-2.45, -3.52, p),
    );
    cushion1.rotation.set(
      THREE.MathUtils.lerp(1.2, 0.2, p),
      THREE.MathUtils.lerp(0.6, 0.35, p),
      THREE.MathUtils.lerp(0.4, 0, p),
    );
    cushion2.position.set(
      THREE.MathUtils.lerp(0.45, 1.12, p),
      THREE.MathUtils.lerp(0.48, 0.58, p),
      THREE.MathUtils.lerp(-3.18, -3.52, p),
    );
    cushion2.rotation.set(
      THREE.MathUtils.lerp(-0.95, 0.2, p),
      THREE.MathUtils.lerp(-0.4, -0.35, p),
      THREE.MathUtils.lerp(-0.5, 0, p),
    );
    sofaBeacon.visible = p < 1;
  };
  applyLSofa(lSofaInit);
  spots.push({
    id: 'l_sofa',
    hitbox: sofaHitbox,
    worldPos: new THREE.Vector3(0, 0.6, -3.35),
    maxDist: 3.1,
    progress: lSofaInit,
    beacon: sofaBeacon,
    updateVisual: applyLSofa,
  });

  // --- SPOT 3: MARBLE COFFEE TABLE (Towel) ---
  colliders.push({ minX: -0.95, maxX: 0.95, minZ: -1.95, maxZ: -0.65 });
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.06, 0.95), marbleMat);
  tableTop.position.set(0, 0.44, -1.3);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  root.add(tableTop);
  for (const [lx, lz] of [
    [-0.7, -1.68],
    [0.7, -1.68],
    [-0.7, -0.92],
    [0.7, -0.92],
  ]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.02, 0.42, 8),
      new THREE.MeshStandardMaterial({ color: 0x222520, metalness: 0.6, roughness: 0.35 }),
    );
    leg.position.set(lx, 0.21, lz);
    root.add(leg);
  }
  const tableStain = new THREE.Mesh(
    new THREE.PlaneGeometry(0.44, 0.44),
    new THREE.MeshBasicMaterial({
      map: textures.messySpill,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    }),
  );
  tableStain.rotation.x = -Math.PI / 2;
  tableStain.position.set(-0.35, 0.475, -1.3);
  root.add(tableStain);
  const mags: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const mag = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.015, 0.32),
      new THREE.MeshStandardMaterial({ color: bookColors[i], roughness: 0.6 }),
    );
    root.add(mag);
    mags.push(mag);
  }
  const tableHitbox = makeHitbox(1.7, 0.55, 1.0, 0, 0.55, -1.3, 'l_table');
  root.add(tableHitbox);
  hitboxes.push(tableHitbox);
  const tableBeacon = makeSpotBeacon(new THREE.Vector3(0, 0.98, -1.3));
  root.add(tableBeacon);
  const lTableInit = completedIds.has('l_table') ? 1 : 0;
  const applyLTable = (p: number) => {
    (tableStain.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - p);
    tableStain.visible = p < 0.98;
    mags.forEach((m, idx) => {
      m.position.set(
        THREE.MathUtils.lerp(0.2 + idx * 0.12, 0.45, p),
        0.48 + idx * 0.016,
        THREE.MathUtils.lerp(-1.45 + idx * 0.14, -1.3, p),
      );
      m.rotation.y = THREE.MathUtils.lerp((idx - 1) * 0.55, 0.05 * idx, p);
    });
    tableBeacon.visible = p < 1;
  };
  applyLTable(lTableInit);
  spots.push({
    id: 'l_table',
    hitbox: tableHitbox,
    worldPos: new THREE.Vector3(0, 0.55, -1.3),
    maxDist: 2.8,
    progress: lTableInit,
    beacon: tableBeacon,
    updateVisual: applyLTable,
  });

  // --- SPOT 4: MEDIA CONSOLE ON EAST WALL (Towel) ---
  colliders.push({ minX: 3.35, maxX: 4.45, minZ: -2.5, maxZ: 0.3 });
  const consoleBody = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.52, 2.2), walnutMat);
  consoleBody.position.set(4.05, 0.26, -1.1);
  consoleBody.castShadow = true;
  const tvScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.72, 1.25),
    new THREE.MeshStandardMaterial({ color: 0x161917, roughness: 0.18, metalness: 0.4 }),
  );
  tvScreen.position.set(4.15, 0.95, -1.1);
  const consoleDust = new THREE.Mesh(
    new THREE.PlaneGeometry(0.55, 2.0),
    new THREE.MeshBasicMaterial({
      color: 0xd4cfc0,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  );
  consoleDust.rotation.x = -Math.PI / 2;
  consoleDust.position.set(4.0, 0.526, -1.1);
  root.add(consoleBody, tvScreen, consoleDust);

  const consoleHitbox = makeHitbox(0.8, 0.85, 2.2, 4.0, 0.65, -1.1, 'l_console');
  root.add(consoleHitbox);
  hitboxes.push(consoleHitbox);
  const consoleBeacon = makeSpotBeacon(new THREE.Vector3(3.65, 1.15, -1.1));
  root.add(consoleBeacon);
  const lConsoleInit = completedIds.has('l_console') ? 1 : 0;
  const applyLConsole = (p: number) => {
    (consoleDust.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.48 * (1 - p));
    consoleDust.visible = p < 0.98;
    consoleBeacon.visible = p < 1;
  };
  applyLConsole(lConsoleInit);
  spots.push({
    id: 'l_console',
    hitbox: consoleHitbox,
    worldPos: new THREE.Vector3(3.9, 0.6, -1.1),
    maxDist: 2.9,
    progress: lConsoleInit,
    beacon: consoleBeacon,
    updateVisual: applyLConsole,
  });

  // --- SPOT 5: WOVEN LIVING RUG (Broom) ---
  const livingRug = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.02, 2.4),
    new THREE.MeshStandardMaterial({ map: textures.wovenRug, roughness: 0.95 }),
  );
  livingRug.position.set(0, 0.01, -1.2);
  livingRug.receiveShadow = true;
  root.add(livingRug);

  const rugCrumbs: THREE.Mesh[] = [];
  const rugCrumbMat = new THREE.MeshStandardMaterial({ color: 0x7e6a50, roughness: 0.95 });
  for (let i = 0; i < 14; i++) {
    const rc = new THREE.Mesh(new THREE.DodecahedronGeometry(0.04, 0), rugCrumbMat);
    rc.position.set(-1.1 + (i % 5) * 0.55, 0.03, -0.35 + Math.floor(i / 5) * 0.35);
    root.add(rc);
    rugCrumbs.push(rc);
  }
  const rugHitbox = makeHitbox(2.5, 0.45, 1.4, 0, 0.25, 0.1, 'l_rug');
  root.add(rugHitbox);
  hitboxes.push(rugHitbox);
  const rugBeacon = makeSpotBeacon(new THREE.Vector3(0, 0.65, 0.1));
  root.add(rugBeacon);
  const lRugInit = completedIds.has('l_rug') ? 1 : 0;
  const applyLRug = (p: number) => {
    rugCrumbs.forEach((rc, idx) => {
      const s = Math.max(0.001, 1 - Math.max(0, (p - (idx / 14) * 0.35) * 1.55));
      rc.scale.setScalar(s);
      rc.visible = s > 0.02;
    });
    rugBeacon.visible = p < 1;
  };
  applyLRug(lRugInit);
  spots.push({
    id: 'l_rug',
    hitbox: rugHitbox,
    worldPos: new THREE.Vector3(0, 0.1, 0.1),
    maxDist: 3.1,
    progress: lRugInit,
    beacon: rugBeacon,
    updateVisual: applyLRug,
  });

  return {
    root,
    spawnPos: new THREE.Vector3(0, 1.58, 2.85),
    spawnYaw: 0,
    roomBounds: { minX: -4.1, maxX: 4.1, minZ: -4.1, maxZ: 4.1 },
    colliders,
    spots,
    hitboxes,
    sparkleAnchor: (id) =>
      spots.find((s) => s.id === id)?.worldPos ?? new THREE.Vector3(),
    updateAmbient: (_dt, elapsed) => {
      spots.forEach((s, idx) => {
        if (s.beacon.visible) {
          s.beacon.rotation.y = elapsed * 1.6 + idx;
        }
      });
    },
  };
}

export function buildRoom3D(
  roomId: RoomId,
  textures: ProceduralTexturePack,
  completedIds: Set<string>,
): BuiltRoom3D {
  if (roomId === 'kitchen') return buildKitchenRoom(textures, completedIds);
  if (roomId === 'bedroom') return buildBedroomRoom(textures, completedIds);
  return buildLivingRoom(textures, completedIds);
}
