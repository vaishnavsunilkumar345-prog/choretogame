import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  TOOL_MAP,
  TOOLS,
  type ChoreSpot,
  type RoomData,
  type ToolId,
} from '../data/rooms';
import { buildRoom3D, type ColliderBox } from '../three/roomBuilder';
import { createProceduralTextures } from '../three/textures';
import { createFirstPersonTools } from '../three/tools';
import { playToolWorkTick } from '../utils/sound';

interface RoomGame3DProps {
  room: RoomData;
  completedIds: Set<string>;
  onCompleteSpot: (spot: ChoreSpot) => void;
}

interface TargetHudState {
  spot: ChoreSpot;
  inRange: boolean;
  progressPct: number;
}

interface Sparkle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

const _rayCenter = new THREE.Vector2(0, 0);
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();

function collidesWithBoxes(
  x: number,
  z: number,
  radius: number,
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  colliders: ColliderBox[],
): boolean {
  if (
    x < bounds.minX + radius ||
    x > bounds.maxX - radius ||
    z < bounds.minZ + radius ||
    z > bounds.maxZ - radius
  ) {
    return true;
  }
  for (const c of colliders) {
    if (
      x + radius > c.minX &&
      x - radius < c.maxX &&
      z + radius > c.minZ &&
      z - radius < c.maxZ
    ) {
      return true;
    }
  }
  return false;
}

export function RoomGame3D({
  room,
  completedIds,
  onCompleteSpot,
}: RoomGame3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [activeTool, setActiveTool] = useState<ToolId>('hand');
  const [targetHud, setTargetHud] = useState<TargetHudState | null>(null);
  const [showQuestList, setShowQuestList] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const [isHoldingClean, setIsHoldingClean] = useState(false);

  // Refs read by the 3D game loop without recreating the WebGL scene
  const activeToolRef = useRef<ToolId>('hand');
  const completedIdsRef = useRef<Set<string>>(completedIds);
  const onCompleteSpotRef = useRef(onCompleteSpot);
  const holdingCleanRef = useRef(false);
  const keysRef = useRef<Record<string, boolean>>({});
  const joyMoveRef = useRef({ x: 0, y: 0 }); // x = turn (-1 left .. +1 right), y = forward/back (-1 .. +1)
  const lookDeltaRef = useRef({ yaw: 0, pitch: 0 });

  useEffect(() => {
    activeToolRef.current = activeTool;
  }, [activeTool]);

  useEffect(() => {
    completedIdsRef.current = completedIds;
  }, [completedIds]);

  useEffect(() => {
    onCompleteSpotRef.current = onCompleteSpot;
  }, [onCompleteSpot]);

  useEffect(() => {
    holdingCleanRef.current = isHoldingClean;
  }, [isHoldingClean]);

  const spotById = useMemo(() => {
    const map = new Map<string, ChoreSpot>();
    room.spots.forEach((s) => map.set(s.id, s));
    return map;
  }, [room.spots]);

  const spotByIdRef = useRef(spotById);
  useEffect(() => {
    spotByIdRef.current = spotById;
  }, [spotById]);

  // Keyboard bindings: Arrow keys (move + 360 turn), WASD, 1-4 tools, Space to clean
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(
          e.code,
        )
      ) {
        e.preventDefault();
      }
      keysRef.current[e.code] = true;
      if (e.code === 'Digit1') setActiveTool('hand');
      else if (e.code === 'Digit2') setActiveTool('towel');
      else if (e.code === 'Digit3') setActiveTool('sponge');
      else if (e.code === 'Digit4') setActiveTool('broom');
      else if (e.code === 'Space' || e.code === 'KeyF') {
        holdingCleanRef.current = true;
        setIsHoldingClean(true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
      if (e.code === 'Space' || e.code === 'KeyF') {
        holdingCleanRef.current = false;
        setIsHoldingClean(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Main Three.js WebGL initialization & loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 540;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      onContextRestored,
    );

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdbe3d4);
    scene.fog = new THREE.FogExp2(0xdbe3d4, 0.025);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(68, width / height, 0.08, 40);
    camera.rotation.order = 'YXZ';
    scene.add(camera);

    // 3-Point Warm/Cool Interior Lighting
    const hemi = new THREE.HemisphereLight(0xeef6ff, 0x70634e, 0.9);
    scene.add(hemi);

    const sunKey = new THREE.DirectionalLight(0xfff1d4, 1.85);
    sunKey.position.set(5.5, 4.2, 1.5);
    sunKey.castShadow = !isSoftwareGl;
    sunKey.shadow.mapSize.set(1024, 1024);
    sunKey.shadow.camera.near = 0.5;
    sunKey.shadow.camera.far = 18;
    sunKey.shadow.camera.left = -5;
    sunKey.shadow.camera.right = 5;
    sunKey.shadow.camera.top = 5;
    sunKey.shadow.camera.bottom = -5;
    sunKey.shadow.bias = -0.0005;
    sunKey.shadow.normalBias = 0.02;
    scene.add(sunKey);

    const ceilingLamp = new THREE.PointLight(0xffe7ba, 2.2, 12, 1.6);
    ceilingLamp.position.set(0, 2.55, 0);
    scene.add(ceilingLamp);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createProceduralTextures(maxAniso);
    const builtRoom = buildRoom3D(
      room.id,
      textures,
      completedIdsRef.current,
    );
    scene.add(builtRoom.root);

    // First-person held tools attached to camera
    const toolRig = createFirstPersonTools();
    camera.add(toolRig.root);

    // 3D Celebration / Soap Sparkle Particle Pool
    const sparkles: Sparkle3D[] = [];
    const sparkGeo = new THREE.OctahedronGeometry(0.032, 0);
    const sparkMatGold = new THREE.MeshBasicMaterial({ color: 0xfde68a });
    const sparkMatGreen = new THREE.MeshBasicMaterial({ color: 0x88d982 });

    const spawn3DBurst = (origin: THREE.Vector3, count: number) => {
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(
          sparkGeo,
          i % 2 === 0 ? sparkMatGold : sparkMatGreen,
        );
        mesh.position.copy(origin);
        scene.add(mesh);
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const speed = 0.7 + Math.random() * 1.4;
        sparkles.push({
          mesh,
          vx: Math.cos(angle) * speed,
          vy: 0.9 + Math.random() * 1.5,
          vz: Math.sin(angle) * speed,
          life: 1.0,
        });
      }
    };

    // Player Camera Pose
    const playerPos = builtRoom.spawnPos.clone();
    let yaw = builtRoom.spawnYaw;
    let pitch = -0.06;
    camera.position.copy(playerPos);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Drag-to-look 360° directly on canvas
    let draggingLook = false;
    let lastPtrX = 0;
    let lastPtrY = 0;

    const onPointerDown = (e: PointerEvent) => {
      draggingLook = true;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingLook) return;
      const dx = e.clientX - lastPtrX;
      const dy = e.clientY - lastPtrY;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      yaw -= dx * 0.0048;
      pitch = THREE.MathUtils.clamp(pitch - dy * 0.0042, -1.05, 0.95);
    };
    const onPointerUp = () => {
      draggingLook = false;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 960;
      const nh = container.clientHeight || 540;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    const raycaster = new THREE.Raycaster();
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let lastTickSound = 0;
    let lastHudKey = '';
    let lastSyncedTool: ToolId = activeToolRef.current;
    toolRig.setActiveTool(lastSyncedTool);

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;

      const dt = Math.min(clock.getDelta(), 0.06);
      const elapsed = clock.elapsedTime;
      const keys = keysRef.current;

      // Sync tool mesh if changed
      if (lastSyncedTool !== activeToolRef.current) {
        lastSyncedTool = activeToolRef.current;
        toolRig.setActiveTool(lastSyncedTool);
      }

      // 360° Yaw Turning (ArrowLeft / ArrowRight, Q/E, or Console Joystick X)
      const turnInput =
        (keys['ArrowLeft'] || keys['KeyQ'] ? 1 : 0) -
        (keys['ArrowRight'] || keys['KeyE'] ? 1 : 0) -
        joyMoveRef.current.x;
      yaw += turnInput * 2.15 * dt;

      // Pitch buttons or Look controls
      yaw += lookDeltaRef.current.yaw * dt * 2.1;
      pitch = THREE.MathUtils.clamp(
        pitch + lookDeltaRef.current.pitch * dt * 1.6,
        -1.05,
        0.95,
      );

      // Forward / Backward & Strafe
      const moveForward =
        (keys['ArrowUp'] || keys['KeyW'] ? 1 : 0) -
        (keys['ArrowDown'] || keys['KeyS'] ? 1 : 0) +
        joyMoveRef.current.y;
      const moveStrafe =
        (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);

      _forward.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
      _right.set(Math.cos(yaw), 0, -Math.sin(yaw)).normalize();

      const moveSpeed = 2.75;
      const stepX =
        (_forward.x * moveForward + _right.x * moveStrafe) * moveSpeed * dt;
      const stepZ =
        (_forward.z * moveForward + _right.z * moveStrafe) * moveSpeed * dt;

      const isMoving = Math.abs(stepX) > 0.0005 || Math.abs(stepZ) > 0.0005;

      if (!collidesWithBoxes(playerPos.x + stepX, playerPos.z, 0.36, builtRoom.roomBounds, builtRoom.colliders)) {
        playerPos.x += stepX;
      }
      if (!collidesWithBoxes(playerPos.x, playerPos.z + stepZ, 0.36, builtRoom.roomBounds, builtRoom.colliders)) {
        playerPos.z += stepZ;
      }

      camera.position.set(playerPos.x, playerPos.y, playerPos.z);
      camera.rotation.set(pitch, yaw, 0, 'YXZ');

      // Raycast center crosshair against room cleanable zones
      raycaster.setFromCamera(_rayCenter, camera);
      const hits = raycaster.intersectObjects(builtRoom.hitboxes, false);
      let aimedSpot = hits.length > 0
        ? builtRoom.spots.find((s) => s.id === hits[0].object.userData.spotId)
        : undefined;

      // Fallback proximity assist for floor/nearby messes if looking close
      if (!aimedSpot) {
        let bestDist = 2.25;
        for (const s of builtRoom.spots) {
          if (s.progress >= 1) continue;
          const d = playerPos.distanceTo(s.worldPos);
          if (d < bestDist) {
            bestDist = d;
            aimedSpot = s;
          }
        }
      }

      if (aimedSpot && aimedSpot.progress >= 1) {
        aimedSpot = undefined;
      }

      let isWorkingNow = false;
      let hudInRange = false;

      if (aimedSpot) {
        const dist = playerPos.distanceTo(aimedSpot.worldPos);
        hudInRange = dist <= aimedSpot.maxDist;
        const spotDef = spotByIdRef.current.get(aimedSpot.id);

        if (
          hudInRange &&
          holdingCleanRef.current &&
          spotDef &&
          spotDef.tool === activeToolRef.current
        ) {
          isWorkingNow = true;
          aimedSpot.progress = Math.min(1, aimedSpot.progress + dt * 0.72);
          aimedSpot.updateVisual(aimedSpot.progress, true, dt, elapsed);

          if (elapsed - lastTickSound > 0.14) {
            lastTickSound = elapsed;
            playToolWorkTick(spotDef.tool);
          }

          if (aimedSpot.progress >= 1) {
            aimedSpot.updateVisual(1, false, dt, elapsed);
            spawn3DBurst(builtRoom.sparkleAnchor(aimedSpot.id), 18);
            onCompleteSpotRef.current(spotDef);
          }
        } else {
          aimedSpot.updateVisual(aimedSpot.progress, false, dt, elapsed);
        }
      }

      // Ensure active sink animation turns off if player stops holding
      builtRoom.spots.forEach((s) => {
        if (s !== aimedSpot) {
          s.updateVisual(s.progress, false, dt, elapsed);
        }
      });

      builtRoom.updateAmbient(dt, elapsed);
      toolRig.update(dt, isMoving, isWorkingNow, activeToolRef.current);

      // Update 3D sparkles
      for (let i = sparkles.length - 1; i >= 0; i--) {
        const sp = sparkles[i];
        sp.life -= dt * 1.15;
        if (sp.life <= 0) {
          scene.remove(sp.mesh);
          sparkles.splice(i, 1);
          continue;
        }
        sp.vy -= dt * 3.1;
        sp.mesh.position.x += sp.vx * dt;
        sp.mesh.position.y += sp.vy * dt;
        sp.mesh.position.z += sp.vz * dt;
        sp.mesh.rotation.y += dt * 5;
        sp.mesh.scale.setScalar(Math.max(0.05, sp.life));
      }

      // Update HUD state only when values meaningfully change
      if (aimedSpot) {
        const spotDef = spotByIdRef.current.get(aimedSpot.id);
        const pct = Math.round(aimedSpot.progress * 100);
        const key = `${aimedSpot.id}:${hudInRange}:${pct}`;
        if (spotDef && key !== lastHudKey) {
          lastHudKey = key;
          setTargetHud({ spot: spotDef, inRange: hudInRange, progressPct: pct });
        }
      } else if (lastHudKey !== '') {
        lastHudKey = '';
        setTargetHud(null);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) tick();
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored,
      );

      sparkles.forEach((sp) => scene.remove(sp.mesh));
      sparkGeo.dispose();
      sparkMatGold.dispose();
      sparkMatGreen.dispose();
      envTex.dispose();
      textures.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [room.id]);

  // Virtual Analog Joystick Handler (bottom-left console thumbstick)
  const joyPadRef = useRef<HTMLDivElement>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyActiveRef = useRef(false);

  const updateJoystick = useCallback((clientX: number, clientY: number) => {
    const pad = joyPadRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    // x controls 360 turn, y controls forward/back
    joyMoveRef.current.x = dx / maxR;
    joyMoveRef.current.y = -dy / maxR;
  }, []);

  useEffect(() => {
    const handleMove = (e: PointerEvent) => {
      if (joyActiveRef.current) updateJoystick(e.clientX, e.clientY);
    };
    const handleUp = () => {
      if (!joyActiveRef.current) return;
      joyActiveRef.current = false;
      setJoyKnob({ x: 0, y: 0 });
      joyMoveRef.current.x = 0;
      joyMoveRef.current.y = 0;
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [updateJoystick]);

  const doneCount = room.spots.filter((s) => completedIds.has(s.id)).length;
  const totalCount = room.spots.length;
  const allComplete = doneCount === totalCount;
  const neededTool = targetHud ? TOOL_MAP[targetHud.spot.tool] : null;
  const hasRightTool =
    targetHud && targetHud.spot.tool === activeTool;

  return (
    <section className="relative flex-1 bg-dark-surface-container-lowest overflow-hidden select-none">
      {/* Isolated WebGL Mount Container */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      />

      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-dark-surface-container-lowest/95 text-dark-on-surface">
          <p className="font-body text-sm">
            Restoring 3D room graphics context…
          </p>
        </div>
      )}

      {/* Top-Left Compact Room Quest Checklist */}
      <div className="absolute top-3 left-3 z-10 max-w-[265px] rounded-lg border border-dark-outline-variant bg-dark-surface-container-low/95 text-dark-on-surface shadow-lg">
        <button
          type="button"
          onClick={() => setShowQuestList((v) => !v)}
          className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer"
        >
          <span className="font-label text-xs font-semibold text-dark-primary tabular-nums">
            {room.name} Quests ({doneCount}/{totalCount})
          </span>
          <span className="material-symbols-outlined text-sm text-dark-on-surface-variant">
            {showQuestList ? 'expand_less' : 'expand_more'}
          </span>
        </button>

        {showQuestList && (
          <ul className="px-3 pb-2.5 flex flex-col gap-1.5 border-t border-dark-outline-variant/60 pt-2">
            {room.spots.map((spot) => {
              const done = completedIds.has(spot.id);
              const tDef = TOOL_MAP[spot.tool];
              return (
                <li
                  key={spot.id}
                  className={`flex items-center justify-between gap-2 text-xs font-body ${
                    done
                      ? 'text-dark-primary line-through opacity-75'
                      : 'text-dark-on-surface'
                  }`}
                >
                  <span className="truncate">{spot.title}</span>
                  <span className="font-label text-[11px] text-dark-on-surface-variant shrink-0">
                    {done ? 'Done' : tDef.name}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Top-Right Compact Controls Tip */}
      <div className="hidden md:flex absolute top-3 right-3 z-10 items-center gap-2 px-3 py-1.5 rounded-lg border border-dark-outline-variant bg-dark-surface-container-low/92 font-label text-[11px] text-dark-on-surface-variant">
        <span>Drag: Look 360°</span>
        <span aria-hidden="true">·</span>
        <span>Arrows / WASD: Move &amp; Turn</span>
        <span aria-hidden="true">·</span>
        <span>Space: Clean</span>
      </div>

      {/* Center Reticle + Active Target Prompt */}
      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
        <div
          className={`w-2.5 h-2.5 rounded-full border transition-transform duration-100 ${
            targetHud && targetHud.inRange
              ? 'scale-125 bg-accent border-dark-on-primary'
              : 'bg-white/75 border-black/60'
          }`}
        />
      </div>

      {targetHud && (
        <div className="absolute left-1/2 top-[56%] -translate-x-1/2 z-20 w-[min(340px,90vw)] rounded-lg border border-dark-outline-variant bg-dark-surface-container-low/95 px-4 py-3 shadow-xl">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="font-headline text-xl font-bold text-dark-on-surface truncate">
              {targetHud.spot.title}
            </span>
            <span className="font-label text-xs font-semibold text-accent tabular-nums shrink-0">
              +{targetHud.spot.xp} XP
            </span>
          </div>
          <p className="font-body text-xs text-dark-on-surface-variant mb-2">
            {targetHud.spot.obj}
          </p>

          {!targetHud.inRange ? (
            <p className="font-label text-xs text-accent">
              Walk closer to interact
            </p>
          ) : !hasRightTool && neededTool ? (
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="font-label text-xs text-accent">
                Needs {neededTool.name} [{neededTool.key}]
              </span>
              <button
                type="button"
                onClick={() => setActiveTool(neededTool.id)}
                className="px-3 py-1 rounded bg-dark-primary text-dark-on-primary font-body text-xs whitespace-nowrap cursor-pointer hover:brightness-105"
              >
                Equip {neededTool.name}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              <div className="w-full h-2 rounded-full bg-dark-surface-container-highest overflow-hidden">
                <div
                  className="h-full bg-dark-primary transition-[width] duration-75"
                  style={{ width: `${targetHud.progressPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-label text-dark-primary tabular-nums">
                <span>
                  Hold SPACE or CLEAN ({neededTool?.actionVerb})
                </span>
                <span>{targetHud.progressPct}%</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Room All-Clean Banner */}
      {allComplete && !targetHud && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-10 px-4 py-2 rounded-lg border border-dark-primary bg-dark-surface-container-low/95 text-dark-primary font-label text-xs font-semibold shadow-lg whitespace-nowrap">
          All {room.name} quests complete! Explore freely or return to All Rooms.
        </div>
      )}

      {/* Bottom-Left: Console Analog Joystick + Arrow Controls */}
      <div className="absolute bottom-4 left-4 z-20 flex flex-col items-center gap-1.5">
        <div
          ref={joyPadRef}
          onPointerDown={(e) => {
            joyActiveRef.current = true;
            updateJoystick(e.clientX, e.clientY);
          }}
          aria-label="Movement Joystick Console"
          className="relative w-24 h-24 rounded-full border-2 border-dark-outline-variant bg-dark-surface-container/90 touch-none cursor-pointer flex items-center justify-center shadow-lg"
        >
          <span className="absolute top-1.5 font-label text-[10px] text-dark-on-surface-variant pointer-events-none">
            ↑
          </span>
          <span className="absolute bottom-1.5 font-label text-[10px] text-dark-on-surface-variant pointer-events-none">
            ↓
          </span>
          <span className="absolute left-2 font-label text-[10px] text-dark-on-surface-variant pointer-events-none">
            ↺
          </span>
          <span className="absolute right-2 font-label text-[10px] text-dark-on-surface-variant pointer-events-none">
            ↻
          </span>
          <div
            style={{
              transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
            }}
            className="w-10 h-10 rounded-full border-2 border-dark-primary bg-dark-surface-container-highest shadow-md pointer-events-none"
          />
        </div>
        <span className="font-label text-[10px] text-dark-on-surface-variant bg-dark-surface-container-low/90 px-2 py-0.5 rounded">
          Move &amp; Turn 360°
        </span>
      </div>

      {/* Bottom-Center: Cleaning Tools Dock (Hand, Towel, Sponge, Broom) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 p-1.5 rounded-lg border-2 border-dark-outline-variant bg-dark-surface-container-low/95 shadow-xl max-w-[92vw] overflow-x-auto">
        {TOOLS.map((tool) => {
          const isSelected = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              title={`${tool.name}: ${tool.hint}`}
              onClick={() => setActiveTool(tool.id)}
              className={`px-3 py-1.5 rounded flex items-center gap-1.5 font-body text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-dark-primary text-dark-on-primary font-semibold'
                  : 'bg-dark-surface-container-high text-dark-on-surface hover:text-dark-primary'
              }`}
            >
              <span
                className="material-symbols-outlined text-base"
                aria-hidden="true"
              >
                {tool.icon}
              </span>
              <span>{tool.name}</span>
              <span className="font-label text-[10px] opacity-75">
                [{tool.key}]
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom-Right: Hold-to-Clean Console Action Button + Pitch Look Buttons */}
      <div className="absolute bottom-4 right-4 z-20 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Look Up"
            onPointerDown={() => {
              lookDeltaRef.current.pitch = 1;
            }}
            onPointerUp={() => {
              lookDeltaRef.current.pitch = 0;
            }}
            onPointerLeave={() => {
              lookDeltaRef.current.pitch = 0;
            }}
            className="w-8 h-8 rounded border border-dark-outline-variant bg-dark-surface-container/90 text-dark-on-surface hover:border-dark-primary flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-base">
              keyboard_arrow_up
            </span>
          </button>
          <button
            type="button"
            aria-label="Look Down"
            onPointerDown={() => {
              lookDeltaRef.current.pitch = -1;
            }}
            onPointerUp={() => {
              lookDeltaRef.current.pitch = 0;
            }}
            onPointerLeave={() => {
              lookDeltaRef.current.pitch = 0;
            }}
            className="w-8 h-8 rounded border border-dark-outline-variant bg-dark-surface-container/90 text-dark-on-surface hover:border-dark-primary flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-base">
              keyboard_arrow_down
            </span>
          </button>
        </div>

        <button
          type="button"
          onPointerDown={() => {
            holdingCleanRef.current = true;
            setIsHoldingClean(true);
          }}
          onPointerUp={() => {
            holdingCleanRef.current = false;
            setIsHoldingClean(false);
          }}
          onPointerLeave={() => {
            holdingCleanRef.current = false;
            setIsHoldingClean(false);
          }}
          onPointerCancel={() => {
            holdingCleanRef.current = false;
            setIsHoldingClean(false);
          }}
          className={`px-5 py-3 rounded-full border-2 font-body text-sm font-semibold whitespace-nowrap touch-none shadow-lg transition-transform cursor-pointer flex items-center gap-2 ${
            isHoldingClean
              ? 'scale-95 border-accent bg-accent text-dark-on-primary'
              : targetHud && targetHud.inRange && hasRightTool
                ? 'border-dark-primary bg-dark-primary text-dark-on-primary'
                : 'border-dark-outline-variant bg-dark-surface-container-high/95 text-dark-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-lg" aria-hidden="true">
            {TOOL_MAP[activeTool].icon}
          </span>
          <span>
            {targetHud && targetHud.inRange && hasRightTool
              ? `Hold to ${TOOL_MAP[activeTool].actionVerb}`
              : 'Use Tool'}
          </span>
        </button>
      </div>
    </section>
  );
}
