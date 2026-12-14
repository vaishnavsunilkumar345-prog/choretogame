import * as THREE from 'three';
import type { ToolId } from '../data/rooms';

export interface FirstPersonToolRig {
  root: THREE.Group;
  setActiveTool: (tool: ToolId) => void;
  update: (
    dt: number,
    isMoving: boolean,
    isWorking: boolean,
    activeTool: ToolId,
  ) => void;
}

export function createFirstPersonTools(): FirstPersonToolRig {
  const root = new THREE.Group();
  const holder = new THREE.Group();
  root.add(holder);

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd9a886,
    roughness: 0.72,
    metalness: 0.02,
  });
  const cuffMat = new THREE.MeshStandardMaterial({
    color: 0x2e4a32,
    roughness: 0.85,
    metalness: 0.04,
  });

  // 1. HAND / DUSTER
  const handGroup = new THREE.Group();
  const forearm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.042, 0.28, 12),
    cuffMat,
  );
  forearm.rotation.x = Math.PI / 2.3;
  forearm.position.set(0.02, -0.09, 0.14);
  const palm = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.032, 0.095),
    skinMat,
  );
  palm.position.set(0, 0, -0.02);
  handGroup.add(forearm, palm);
  for (let i = 0; i < 4; i++) {
    const finger = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0085, 0.042, 4, 8),
      skinMat,
    );
    finger.rotation.x = Math.PI / 2.2;
    finger.position.set(-0.026 + i * 0.017, 0.004, -0.088);
    handGroup.add(finger);
  }
  const thumb = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.009, 0.034, 4, 8),
    skinMat,
  );
  thumb.rotation.set(Math.PI / 2.5, 0, -0.5);
  thumb.position.set(-0.046, 0.004, -0.035);
  handGroup.add(thumb);
  handGroup.position.set(0.26, -0.22, -0.45);

  // 2. MICROFIBER TOWEL
  const towelGroup = new THREE.Group();
  const towelHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.072, 0.034, 0.085),
    skinMat,
  );
  towelHand.position.set(0, 0.028, 0.01);
  const towelClothMat = new THREE.MeshStandardMaterial({
    color: 0x5db075,
    roughness: 0.92,
    metalness: 0.0,
  });
  const towelFoldTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.022, 0.16),
    towelClothMat,
  );
  towelFoldTop.position.set(0, 0, -0.03);
  const towelFoldMid = new THREE.Mesh(
    new THREE.BoxGeometry(0.175, 0.018, 0.155),
    new THREE.MeshStandardMaterial({ color: 0x4b9962, roughness: 0.94 }),
  );
  towelFoldMid.position.set(0.004, -0.017, -0.025);
  const towelTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.184, 0.008, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xe8f5e9, roughness: 0.85 }),
  );
  towelTrim.position.set(0, 0.008, -0.105);
  towelGroup.add(towelHand, towelFoldTop, towelFoldMid, towelTrim);
  towelGroup.position.set(0.24, -0.22, -0.46);

  // 3. SPONGE & SOAP SUDS
  const spongeGroup = new THREE.Group();
  const spongeYellow = new THREE.Mesh(
    new THREE.BoxGeometry(0.115, 0.042, 0.075),
    new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.88 }),
  );
  const scrubGreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.115, 0.016, 0.075),
    new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.95 }),
  );
  scrubGreen.position.y = -0.028;
  const spongeGrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.068, 0.03, 0.068),
    skinMat,
  );
  spongeGrip.position.set(0, 0.032, 0.01);
  const sudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.05,
  });
  spongeGroup.add(spongeYellow, scrubGreen, spongeGrip);
  for (let b = 0; b < 5; b++) {
    const bubble = new THREE.Mesh(
      new THREE.SphereGeometry(0.012 + (b % 2) * 0.006, 8, 8),
      sudMat,
    );
    bubble.position.set(-0.04 + b * 0.02, -0.018, -0.035 + (b % 2) * 0.018);
    spongeGroup.add(bubble);
  }
  spongeGroup.position.set(0.25, -0.22, -0.45);

  // 4. WOODEN BROOM
  const broomGroup = new THREE.Group();
  const woodHandleMat = new THREE.MeshStandardMaterial({
    color: 0x9c6b3e,
    roughness: 0.65,
    metalness: 0.05,
  });
  const broomStick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, 0.95, 10),
    woodHandleMat,
  );
  broomStick.position.set(0, -0.08, 0);
  const broomCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.022, 0.055, 10),
    new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.45, metalness: 0.2 }),
  );
  broomCollar.position.set(0, -0.53, 0);
  const broomHeadWood = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.042, 0.065),
    new THREE.MeshStandardMaterial({ color: 0x6f4725, roughness: 0.7 }),
  );
  broomHeadWood.position.set(0, -0.57, 0);
  const bristlesMat = new THREE.MeshStandardMaterial({
    color: 0xd2b48c,
    roughness: 0.95,
  });
  const bristleBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.27, 0.11, 0.058),
    bristlesMat,
  );
  bristleBlock.position.set(0, -0.64, 0);
  const broomHand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.026, 0.026, 0.07, 10),
    skinMat,
  );
  broomHand.position.set(0, 0.08, 0);
  broomGroup.add(
    broomStick,
    broomCollar,
    broomHeadWood,
    bristleBlock,
    broomHand,
  );
  broomGroup.rotation.set(0.45, -0.25, 0.12);
  broomGroup.position.set(0.28, -0.05, -0.55);

  const toolGroups: Record<ToolId, THREE.Group> = {
    hand: handGroup,
    towel: towelGroup,
    sponge: spongeGroup,
    broom: broomGroup,
  };

  Object.values(toolGroups).forEach((g) => {
    g.visible = false;
    holder.add(g);
  });
  handGroup.visible = true;

  let walkTime = 0;
  let workTime = 0;

  return {
    root,
    setActiveTool: (tool: ToolId) => {
      (Object.keys(toolGroups) as ToolId[]).forEach((k) => {
        toolGroups[k].visible = k === tool;
      });
    },
    update: (dt, isMoving, isWorking, activeTool) => {
      if (isMoving) walkTime += dt * 7.5;
      else walkTime += dt * 1.4;

      const bobAmp = isMoving ? 0.016 : 0.003;
      const baseBobX = Math.cos(walkTime * 0.5) * bobAmp;
      const baseBobY = Math.sin(walkTime) * bobAmp;

      if (isWorking) {
        workTime += dt * 12;
        if (activeTool === 'sponge') {
          holder.position.set(
            baseBobX + Math.cos(workTime) * 0.055,
            baseBobY + Math.sin(workTime * 2) * 0.025,
            -0.06 + Math.sin(workTime) * 0.04,
          );
          holder.rotation.set(
            -0.2 + Math.sin(workTime) * 0.12,
            Math.cos(workTime) * 0.18,
            0,
          );
        } else if (activeTool === 'towel') {
          holder.position.set(
            baseBobX + Math.sin(workTime * 0.9) * 0.09,
            baseBobY - 0.02,
            -0.08 + Math.cos(workTime * 0.9) * 0.04,
          );
          holder.rotation.set(0, Math.sin(workTime * 0.9) * 0.28, 0.08);
        } else if (activeTool === 'broom') {
          holder.position.set(
            baseBobX + Math.sin(workTime * 0.85) * 0.12,
            baseBobY - 0.02,
            -0.05,
          );
          holder.rotation.set(0.05, 0, Math.sin(workTime * 0.85) * 0.24);
        } else {
          holder.position.set(
            baseBobX,
            baseBobY + Math.abs(Math.sin(workTime * 0.8)) * 0.04,
            -0.08 - Math.sin(workTime * 0.8) * 0.05,
          );
          holder.rotation.set(-0.18 * Math.sin(workTime * 0.8), 0, 0);
        }
      } else {
        holder.position.x = THREE.MathUtils.damp(holder.position.x, baseBobX, 10, dt);
        holder.position.y = THREE.MathUtils.damp(holder.position.y, baseBobY, 10, dt);
        holder.position.z = THREE.MathUtils.damp(holder.position.z, 0, 10, dt);
        holder.rotation.x = THREE.MathUtils.damp(holder.rotation.x, 0, 10, dt);
        holder.rotation.y = THREE.MathUtils.damp(holder.rotation.y, 0, 10, dt);
        holder.rotation.z = THREE.MathUtils.damp(holder.rotation.z, 0, 10, dt);
      }
    },
  };
}
