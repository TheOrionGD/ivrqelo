import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { ChevronDown, ChevronUp, RotateCcw } from "lucide-react";

export type StageFinish = "obsidian" | "cobalt" | "emerald" | "platinum";
export type CameraPreset = "center" | "orbital" | "top" | "close";

export interface IvrqeloStage3DProps {
  audioLevel?: number; // 0..100
  speaking?: boolean;
  listening?: boolean;
  mode?: "live" | "mock" | "translate" | "stage";
  heightClass?: string;
  compact?: boolean;
}

const FINISH_PALETTES: Record<
  StageFinish,
  {
    label: string;
    swatch: string;
    shellColor: number;
    ringColor: number;
    coreColor: number;
    emissive: number;
    particleHex: number;
  }
> = {
  obsidian: {
    label: "Bronze",
    swatch: "#C89F72",
    shellColor: 0x2b2018,
    ringColor: 0xd6b892,
    coreColor: 0xc89f72,
    emissive: 0x8c5e3c,
    particleHex: 0xd6b892,
  },
  cobalt: {
    label: "Amber",
    swatch: "#D97706",
    shellColor: 0x2a1f14,
    ringColor: 0xfcd34d,
    coreColor: 0xd97706,
    emissive: 0x92400e,
    particleHex: 0xfbbf24,
  },
  emerald: {
    label: "Emerald",
    swatch: "#10B981",
    shellColor: 0x152e27,
    ringColor: 0x6ee7b7,
    coreColor: 0x10b981,
    emissive: 0x059669,
    particleHex: 0x34d399,
  },
  platinum: {
    label: "Sandstone",
    swatch: "#E7DDD0",
    shellColor: 0x3f3328,
    ringColor: 0xefe7da,
    coreColor: 0xfaf7f2,
    emissive: 0x8a7968,
    particleHex: 0xddd0be,
  },
};

const CAMERA_PRESETS: Record<
  CameraPreset,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  center: { label: "Center", pos: [0, 2.35, 5.4], target: [0, 1.35, 0] },
  orbital: { label: "Orbital", pos: [4.2, 2.8, 3.8], target: [0, 1.35, 0] },
  top: { label: "Top", pos: [0.05, 5.8, 1.35], target: [0, 1.2, 0] },
  close: { label: "Close", pos: [0, 1.85, 3.1], target: [0, 1.5, 0] },
};

// Reusable module-scope math objects to ensure zero GC pressure inside the render loop
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _matrix = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

function createProceduralRadialShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, "rgba(12, 8, 5, 0.72)");
    grad.addColorStop(0.55, "rgba(18, 13, 9, 0.28)");
    grad.addColorStop(1, "rgba(18, 13, 9, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createProceduralPlateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#1f1711";
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "rgba(214, 184, 146, 0.16)";
    ctx.lineWidth = 2;
    for (const r of [70, 125, 180, 232]) {
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(200, 159, 114, 0.32)";
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * 172, 256 + Math.sin(a) * 172);
      ctx.lineTo(256 + Math.cos(a) * 194, 256 + Math.sin(a) * 194);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const IvrqeloStage3D: React.FC<IvrqeloStage3DProps> = ({
  audioLevel = 0,
  speaking = false,
  listening = false,
  mode = "stage",
  heightClass = "h-[360px] sm:h-[420px]",
  compact = false,
}) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);

  const [finish, setFinish] = useState<StageFinish>("obsidian");
  const [preset, setPreset] = useState<CameraPreset>("center");
  const [explode, setExplode] = useState(0);
  const [controlsVisible, setControlsVisible] = useState(!compact);
  const [inspectedPart, setInspectedPart] = useState<string>("Acoustic Neural Core");

  // Mutable live state refs so React updates never tear down the WebGL context
  const livePropsRef = useRef({
    audioLevel,
    speaking,
    listening,
    mode,
    finish,
    explode,
    preset,
  });
  const cameraAnimatingRef = useRef(false);

  useEffect(() => {
    livePropsRef.current = {
      audioLevel,
      speaking,
      listening,
      mode,
      finish,
      explode,
      preset,
    };
  }, [audioLevel, speaking, listening, mode, finish, explode, preset]);

  const handleSelectPreset = (next: CameraPreset) => {
    setPreset(next);
    cameraAnimatingRef.current = true;
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") return;
      if (e.key.toLowerCase() === "h" && !e.altKey && !e.metaKey && !e.ctrlKey) {
        setControlsVisible((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement("canvas");
      const gl = probe.getContext("webgl2");
      if (!gl) return true;
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const width = Math.max(280, container.clientWidth || 640);
    const height = Math.max(220, container.clientHeight || 380);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = 0x16110d;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.042);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(...CAMERA_PRESETS.center.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.center.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.4;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.addEventListener("start", () => {
      cameraAnimatingRef.current = false;
    });
    controls.update();

    // Warm champagne key + warm espresso hemisphere lighting rig
    const hemiLight = new THREE.HemisphereLight(0xe5c6a0, 0x2b2018, 0.78);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1e0, 2.2);
    keyLight.position.set(4.5, 7.5, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 20;
    const d = 4.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd6b892, 0.95);
    rimLight.position.set(-4.5, 3.2, -3.5);
    scene.add(rimLight);

    // Ground plane + contact shadow plane (Y-offset to avoid Z-fighting)
    const groundGeo = new THREE.CircleGeometry(14, 48);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x1b140f,
      roughness: 0.88,
      metalness: 0.12,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.y = 0;
    groundMesh.receiveShadow = !isSoftwareGl;
    scene.add(groundMesh);

    const shadowTex = createProceduralRadialShadowTexture();
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    });
    const contactShadowGeo = new THREE.PlaneGeometry(3.4, 3.4);
    const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.02;
    scene.add(contactShadow);

    // Composite 8-part procedural rig anchored flush on Y=0
    const rig = new THREE.Group();
    scene.add(rig);

    // Part 1: Grounded stepped pedestal base (LatheGeometry)
    const lathePoints = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(1.22, 0),
      new THREE.Vector2(1.22, 0.08),
      new THREE.Vector2(1.06, 0.14),
      new THREE.Vector2(0.95, 0.24),
      new THREE.Vector2(0.62, 0.28),
      new THREE.Vector2(0, 0.28),
    ];
    const baseGeo = new THREE.LatheGeometry(lathePoints, 48);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x241c15,
      roughness: 0.72,
      metalness: 0.25,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.castShadow = !isSoftwareGl;
    baseMesh.receiveShadow = !isSoftwareGl;
    baseMesh.name = "Grounded Acoustic Plinth";
    baseMesh.layers.set(1);
    rig.add(baseMesh);

    // Part 2: Calibrated bezel plate atop plinth
    const plateTex = createProceduralPlateTexture();
    plateTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const plateGeo = new THREE.CylinderGeometry(0.92, 0.92, 0.04, 48);
    const plateMat = new THREE.MeshStandardMaterial({
      map: plateTex,
      roughness: 0.35,
      metalness: 0.65,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const plateMesh = new THREE.Mesh(plateGeo, plateMat);
    plateMesh.position.y = 0.3;
    plateMesh.name = "Calibration Dial Plate";
    plateMesh.layers.set(1);
    rig.add(plateMesh);

    // Part 3: Vertical magnetic suspension strut (sits on plate)
    const strutGeo = new THREE.CylinderGeometry(0.11, 0.18, 0.56, 24);
    const metalAccentMat = new THREE.MeshPhysicalMaterial({
      color: 0xb8a38c,
      metalness: 0.95,
      roughness: 0.18,
      anisotropy: 0.75,
    });
    const strutMesh = new THREE.Mesh(strutGeo, metalAccentMat);
    strutMesh.position.y = 0.58;
    strutMesh.name = "Magnetic Gimbal Pylon";
    strutMesh.layers.set(1);
    rig.add(strutMesh);

    // Floating Acoustic Assembly centered at Y = 1.48
    const coreAnchorY = 1.48;

    // Part 4: Outer Gimbal Ring
    const outerRingGeo = new THREE.TorusGeometry(1.06, 0.045, 20, 64);
    const ringMat = new THREE.MeshPhysicalMaterial({
      color: FINISH_PALETTES.obsidian.ringColor,
      metalness: 0.92,
      roughness: 0.16,
      anisotropy: 0.8,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, ringMat);
    outerRing.position.y = coreAnchorY;
    outerRing.castShadow = !isSoftwareGl;
    outerRing.name = "Outer Acoustic Gimbal";
    outerRing.layers.set(1);
    rig.add(outerRing);

    // Part 5: Inner Gimbal Ring
    const innerRingGeo = new THREE.TorusGeometry(0.8, 0.036, 18, 56);
    const innerRing = new THREE.Mesh(innerRingGeo, metalAccentMat);
    innerRing.position.y = coreAnchorY;
    innerRing.rotation.x = Math.PI / 3;
    innerRing.castShadow = !isSoftwareGl;
    innerRing.name = "Dual-Axis Telemetry Ring";
    innerRing.layers.set(1);
    rig.add(innerRing);

    // Part 6: Faceted Outer Resonator Shell (distinct matte-metallic finish >= 0.25 delta)
    const shellGeo = new THREE.IcosahedronGeometry(0.56, 1);
    const shellMat = new THREE.MeshStandardMaterial({
      color: FINISH_PALETTES.obsidian.shellColor,
      roughness: 0.54,
      metalness: 0.42,
      flatShading: true,
    });
    const shellMesh = new THREE.Mesh(shellGeo, shellMat);
    shellMesh.position.y = coreAnchorY;
    shellMesh.castShadow = !isSoftwareGl;
    shellMesh.name = "Faceted Resonator Housing";
    shellMesh.layers.set(1);
    rig.add(shellMesh);

    // Part 7: Optical Crystal Core (transmission disabled safely on software WebGL)
    const crystalGeo = new THREE.OctahedronGeometry(0.36, 2);
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: FINISH_PALETTES.obsidian.coreColor,
      emissive: FINISH_PALETTES.obsidian.emissive,
      emissiveIntensity: 0.42,
      metalness: 0.08,
      roughness: 0.08,
      clearcoat: 1.0,
      ior: 1.75,
      thickness: 1.2,
      transmission: isSoftwareGl ? 0 : 0.88,
      transparent: true,
      opacity: isSoftwareGl ? 0.65 : 1,
    });
    const crystalMesh = new THREE.Mesh(crystalGeo, crystalMat);
    crystalMesh.position.y = coreAnchorY;
    crystalMesh.name = "Gemini Neural Crystal Core";
    crystalMesh.layers.set(1);
    rig.add(crystalMesh);

    // Part 8: 4 Orbital Sensor Satellites + InstancedMesh 36 Spectral Nodes
    const satelliteGroup = new THREE.Group();
    satelliteGroup.position.y = coreAnchorY;
    rig.add(satelliteGroup);

    const satBodyGeo = new THREE.CapsuleGeometry(0.06, 0.14, 8, 12);
    const satellites: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const sat = new THREE.Mesh(satBodyGeo, ringMat);
      const angle = (i / 4) * Math.PI * 2;
      sat.position.set(Math.cos(angle) * 1.32, 0, Math.sin(angle) * 1.32);
      sat.rotation.z = Math.PI / 2;
      sat.name = `Orbital Voice Sensor #${i + 1}`;
      sat.layers.set(1);
      satelliteGroup.add(sat);
      satellites.push(sat);
    }

    const particleCount = 36;
    const nodeGeo = new THREE.BoxGeometry(0.045, 0.16, 0.045);
    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.68,
    });
    const instancedNodes = new THREE.InstancedMesh(nodeGeo, nodeMat, particleCount);
    instancedNodes.position.y = coreAnchorY;
    instancedNodes.frustumCulled = false;

    const basePalette = FINISH_PALETTES.obsidian;
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const radius = 1.62;
      _vec3A.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
      _euler.set(0, -angle, 0);
      _quat.setFromEuler(_euler);
      const jitter = 0.85 + ((i * 7) % 10) * 0.03;
      _scale.set(jitter, jitter, jitter);
      _matrix.compose(_vec3A, _quat, _scale);
      instancedNodes.setMatrixAt(i, _matrix);
      _color.setHex(basePalette.particleHex);
      _color.offsetHSL(((i % 5) - 2) * 0.02, 0, ((i % 3) - 1) * 0.05);
      instancedNodes.setColorAt(i, _color);
    }
    instancedNodes.instanceMatrix.needsUpdate = true;
    if (instancedNodes.instanceColor) instancedNodes.instanceColor.needsUpdate = true;
    instancedNodes.computeBoundingSphere();
    rig.add(instancedNodes);

    // Ensure camera sees layer 0 and layer 1
    camera.layers.enable(1);

    // Pre-warm shaders on hardware GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycast hover/click on Layer 1
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    let lastRaycastMs = 0;

    const inspectAtEvent = (ev: PointerEvent, isClick: boolean) => {
      const now = performance.now();
      if (!isClick && now - lastRaycastMs < 55) return;
      lastRaycastMs = now;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(rig.children, true);
      if (hits.length > 0 && hits[0].object.name) {
        renderer.domElement.style.cursor = "pointer";
        if (isClick) {
          setInspectedPart(hits[0].object.name);
        }
      } else {
        renderer.domElement.style.cursor = "grab";
      }
    };

    const onPointerMove = (ev: PointerEvent) => inspectAtEvent(ev, false);
    const onPointerDown = (ev: PointerEvent) => inspectAtEvent(ev, true);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);

    // Responsive sizing
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(260, container.clientWidth);
      const h = Math.max(200, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    // Animation state (performance.now avoids deprecated THREE.Clock warning)
    const startTimeMs = performance.now();
    let lastTimeMs = startTimeMs;
    const reducedMotionStage = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let currentExplode = 0;
    let currentEnergy = 0;
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const nowMs = performance.now();
      const rawDelta = Math.min(0.1, (nowMs - lastTimeMs) / 1000);
      lastTimeMs = nowMs;
      const delta = reducedMotionStage ? rawDelta * 0.08 : rawDelta;
      const elapsed = reducedMotionStage ? 0 : (nowMs - startTimeMs) / 1000;
      const props = livePropsRef.current;
      const palette = FINISH_PALETTES[props.finish];

      // Update palette materials smoothly
      _color.setHex(palette.shellColor);
      shellMat.color.lerp(_color, 0.14);
      _color.setHex(palette.ringColor);
      ringMat.color.lerp(_color, 0.14);
      _color.setHex(palette.coreColor);
      crystalMat.color.lerp(_color, 0.14);
      _color.setHex(palette.emissive);
      crystalMat.emissive.lerp(_color, 0.14);

      const targetEnergy =
        Math.min(1, props.audioLevel / 100) * 0.85 +
        (props.speaking ? 0.45 : props.listening ? 0.22 : 0.06);
      currentEnergy = THREE.MathUtils.damp(currentEnergy, targetEnergy, 8, delta);
      currentExplode = THREE.MathUtils.damp(currentExplode, props.explode, 7, delta);

      // Animate articulated acoustic core parts cleanly
      outerRing.rotation.y += delta * (0.35 + currentEnergy * 1.1);
      outerRing.rotation.x = Math.sin(elapsed * 0.7) * 0.22;
      outerRing.position.y = coreAnchorY + currentExplode * 0.42;

      innerRing.rotation.z -= delta * (0.55 + currentEnergy * 1.4);
      innerRing.position.y = coreAnchorY + currentExplode * 0.24;

      shellMesh.rotation.y -= delta * (0.25 + currentEnergy * 0.9);
      shellMesh.rotation.x += delta * 0.18;
      shellMesh.position.y = coreAnchorY + currentExplode * 0.12;
      const shellScale = 1 + currentEnergy * 0.14;
      shellMesh.scale.setScalar(shellScale);

      crystalMesh.rotation.y += delta * (0.7 + currentEnergy * 1.8);
      crystalMesh.position.y = coreAnchorY + Math.sin(elapsed * 2.1) * 0.04;
      crystalMesh.scale.setScalar(1 + currentEnergy * 0.24);
      crystalMat.emissiveIntensity = 0.35 + currentEnergy * 1.45;

      plateMesh.position.y = 0.3 - currentExplode * 0.06;
      strutMesh.position.y = 0.58 - currentExplode * 0.1;

      satelliteGroup.rotation.y += delta * (0.4 + currentEnergy * 0.85);
      for (let i = 0; i < satellites.length; i++) {
        const sat = satellites[i];
        const a = (i / satellites.length) * Math.PI * 2;
        const r = 1.32 + currentExplode * 0.55;
        sat.position.set(
          Math.cos(a) * r,
          Math.sin(elapsed * 2 + i) * 0.08 + currentExplode * 0.35,
          Math.sin(a) * r
        );
      }

      // Update spectral ring instances with zero per-frame allocations
      for (let i = 0; i < particleCount; i++) {
        const angle = (i / particleCount) * Math.PI * 2 + elapsed * 0.18;
        const r = 1.64 + currentExplode * 0.48;
        const wave = Math.sin(elapsed * 4.2 + i * 0.65) * 0.5 + 0.5;
        const barH = 0.65 + wave * (0.55 + currentEnergy * 2.6);
        _vec3A.set(Math.cos(angle) * r, Math.sin(elapsed * 1.8 + i * 0.4) * 0.05, Math.sin(angle) * r);
        _euler.set(0, -angle, 0);
        _quat.setFromEuler(_euler);
        _scale.set(1, barH, 1);
        _matrix.compose(_vec3A, _quat, _scale);
        instancedNodes.setMatrixAt(i, _matrix);
        _color.setHex(palette.particleHex);
        _color.offsetHSL(0, 0, wave * currentEnergy * 0.22);
        instancedNodes.setColorAt(i, _color);
      }
      instancedNodes.instanceMatrix.needsUpdate = true;
      if (instancedNodes.instanceColor) instancedNodes.instanceColor.needsUpdate = true;

      // Smooth damped camera preset transitions
      if (cameraAnimatingRef.current) {
        const targetSpec = CAMERA_PRESETS[props.preset];
        _vec3A.set(...targetSpec.pos);
        _vec3B.set(...targetSpec.target);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _vec3A.x, 6.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _vec3A.y, 6.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _vec3A.z, 6.5, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _vec3B.x, 6.5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _vec3B.y, 6.5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _vec3B.z, 6.5, delta);
        if (camera.position.distanceTo(_vec3A) < 0.02) {
          cameraAnimatingRef.current = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      tick();
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      controls.dispose();
      envTexture.dispose();
      shadowTex.dispose();
      plateTex.dispose();
      baseGeo.dispose();
      plateGeo.dispose();
      strutGeo.dispose();
      outerRingGeo.dispose();
      innerRingGeo.dispose();
      shellGeo.dispose();
      crystalGeo.dispose();
      satBodyGeo.dispose();
      nodeGeo.dispose();
      groundGeo.dispose();
      contactShadowGeo.dispose();
      baseMat.dispose();
      plateMat.dispose();
      metalAccentMat.dispose();
      ringMat.dispose();
      shellMat.dispose();
      crystalMat.dispose();
      nodeMat.dispose();
      groundMat.dispose();
      contactShadowMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-[#3E3125] bg-[#16110D] select-none`}
    >
      {/* Dedicated isolated WebGL mount ref — zero React children inside */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Minimal Top-Left Static Spec Badge (No pulsating dots, no backdrop-filter) */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
        <div className="px-3 py-1.5 rounded-lg bg-[#1B1510]/90 border border-[#3E3125] text-[11px] font-mono text-[#E7DDD0] flex items-center gap-2">
          <span
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: FINISH_PALETTES[finish].swatch }}
          />
          <span className="font-semibold text-[#FAF7F2]">3D Acoustic Stage</span>
          <span className="text-[#8A7968]">·</span>
          <span className="text-[#C9B9A6] truncate max-w-[180px] sm:max-w-[260px]">
            {inspectedPart}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setControlsVisible((v) => !v)}
          className="pointer-events-auto px-2.5 py-1.5 rounded-lg bg-[#1B1510]/90 hover:bg-[#292019] border border-[#3E3125] text-[11px] font-medium text-[#E7DDD0] inline-flex items-center gap-1 cursor-pointer"
          title="Toggle 3D Controls (H)"
        >
          {controlsVisible ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Hide Controls</span>
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Show Controls</span>
            </>
          )}
        </button>
      </div>

      {/* Unified Collapsible Bottom Control Dock (Zero viewport center occlusion) */}
      <div
        className={`absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(680px,94%)] transition-all duration-200 ${
          controlsVisible
            ? "translate-y-0 opacity-100"
            : "translate-y-6 opacity-0 pointer-events-none"
        }`}
      >
        <div className="rounded-xl bg-[#1B1510]/95 border border-[#3E3125] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#E7DDD0] shadow-2xl">
          {/* Finish Swatches */}
          <div className="flex items-center gap-1.5">
            <span className="text-[#A89786] font-medium mr-1">Finish</span>
            {(Object.keys(FINISH_PALETTES) as StageFinish[]).map((key) => {
              const p = FINISH_PALETTES[key];
              const active = finish === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFinish(key)}
                  title={p.label}
                  className={`w-5 h-5 rounded-full border-2 cursor-pointer transition-transform ${
                    active ? "border-[#FAF7F2] scale-110" : "border-transparent opacity-75 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: p.swatch }}
                />
              );
            })}
          </div>

          {/* Exploded Separation Slider */}
          <label className="flex items-center gap-2 text-[#C9B9A6]">
            <span className="text-[#A89786]">Explode</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={explode}
              onChange={(e) => setExplode(parseFloat(e.target.value))}
              className="w-20 accent-[#C89F72] cursor-pointer"
            />
          </label>

          {/* Camera Presets */}
          <div className="flex items-center gap-1 flex-wrap">
            {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectPreset(key)}
                className={`px-2 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                  preset === key
                    ? "bg-[#8C5E3C] text-[#FAF7F2]"
                    : "bg-[#292019] text-[#C9B9A6] hover:text-[#FAF7F2]"
                }`}
              >
                {CAMERA_PRESETS[key].label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setExplode(0);
                handleSelectPreset("center");
              }}
              title="Reset view"
              className="p-1 rounded-md bg-[#292019] text-[#C9B9A6] hover:text-[#FAF7F2] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
