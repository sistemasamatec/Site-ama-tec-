import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface HeroThreeSceneProps {
  fallbackImageUrl?: string;
  className?: string;
}

const _tmpPos = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _tmpScale = new THREE.Vector3();
const _tmpMat4 = new THREE.Matrix4();
const _tmpEuler = new THREE.Euler();

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return true;
  }
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

function createPcbTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
} {
  const size = 1024;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = size;
  emCanvas.height = size;
  const eCtx = emCanvas.getContext('2d')!;

  // Base solder mask (deep architectural navy-slate)
  ctx.fillStyle = '#071B34';
  ctx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#999999'; // matte solder mask
  rCtx.fillRect(0, 0, size, size);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  // Fine engineering grid
  ctx.strokeStyle = 'rgba(28, 78, 130, 0.28)';
  ctx.lineWidth = 1;
  const step = 32;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Subtle internal copper planes
  ctx.fillStyle = 'rgba(18, 62, 104, 0.42)';
  ctx.fillRect(72, 72, 340, 260);
  ctx.fillRect(612, 680, 340, 260);
  ctx.fillRect(620, 72, 320, 180);

  // Deterministic PCB traces radiating from center IC
  const tracePaths: Array<{ points: [number, number][]; gold?: boolean; glowing?: boolean }> = [
    { points: [[512, 512], [512, 300], [420, 210], [220, 210], [160, 150]], gold: true, glowing: true },
    { points: [[512, 512], [512, 260], [600, 170], [810, 170]], gold: true },
    { points: [[512, 512], [320, 512], [230, 420], [120, 420]], gold: false },
    { points: [[512, 512], [280, 512], [190, 600], [120, 600]], gold: true, glowing: true },
    { points: [[512, 512], [700, 512], [790, 420], [920, 420]], gold: true },
    { points: [[512, 512], [740, 512], [830, 600], [920, 600]], gold: false },
    { points: [[512, 512], [512, 730], [420, 820], [210, 820]], gold: true },
    { points: [[512, 512], [512, 760], [620, 860], [830, 860]], gold: true, glowing: true },
    { points: [[420, 420], [340, 340], [260, 340], [200, 280]], gold: false },
    { points: [[600, 420], [690, 330], [810, 330], [860, 280]], gold: true },
    { points: [[420, 600], [330, 690], [220, 690], [170, 740]], gold: true },
    { points: [[600, 600], [680, 680], [770, 680], [850, 760]], gold: false },
    { points: [[380, 540], [260, 540], [200, 480], [90, 480]], gold: false },
    { points: [[640, 480], [760, 480], [820, 540], [940, 540]], gold: true },
    { points: [[460, 380], [460, 240], [390, 170], [390, 90]], gold: true },
    { points: [[560, 640], [560, 790], [630, 860], [630, 940]], gold: false },
  ];

  tracePaths.forEach((trace) => {
    const draw = (target: CanvasRenderingContext2D, color: string, width: number) => {
      target.strokeStyle = color;
      target.lineWidth = width;
      target.lineCap = 'round';
      target.lineJoin = 'round';
      target.beginPath();
      trace.points.forEach(([x, y], idx) => {
        if (idx === 0) target.moveTo(x, y);
        else target.lineTo(x, y);
      });
      target.stroke();
    };

    draw(ctx, trace.gold ? '#C89739' : '#2C6AA4', trace.gold ? 5 : 4);
    draw(rCtx, trace.gold ? '#333333' : '#555555', 6);
    if (trace.glowing) {
      draw(eCtx, '#F2B84B', 2.5);
    }

    // End pad rings
    const last = trace.points[trace.points.length - 1];
    ctx.fillStyle = '#E5B85C';
    ctx.beginPath();
    ctx.arc(last[0], last[1], 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#040E1D';
    ctx.beginPath();
    ctx.arc(last[0], last[1], 4.5, 0, Math.PI * 2);
    ctx.fill();

    rCtx.fillStyle = '#222222';
    rCtx.beginPath();
    rCtx.arc(last[0], last[1], 11, 0, Math.PI * 2);
    rCtx.fill();
  });

  // Subtle corner frame silkscreen markings
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, size - 84, size - 84);

  ctx.fillStyle = 'rgba(242, 184, 75, 0.45)';
  ctx.font = '600 18px monospace';
  ctx.fillText('REV 04', 66, 86);
  ctx.fillText('LAD · AO', size - 154, size - 66);

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = maxAnisotropy;

  const roughness = new THREE.CanvasTexture(roughCanvas);
  roughness.colorSpace = THREE.NoColorSpace;
  roughness.anisotropy = maxAnisotropy;

  const emissive = new THREE.CanvasTexture(emCanvas);
  emissive.colorSpace = THREE.SRGBColorSpace;
  emissive.anisotropy = maxAnisotropy;

  return { albedo, roughness, emissive };
}

function createBrushedMetalTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 1) {
    const shade = 112 + Math.floor(Math.sin(y * 0.73) * 18 + Math.cos(y * 1.91) * 10);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(242, 184, 75, 0.95)');
  grad.addColorStop(0.35, 'rgba(242, 184, 75, 0.35)');
  grad.addColorStop(1, 'rgba(242, 184, 75, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHelicalCoilGeometry(
  majorRadius: number,
  minorRadius: number,
  turns: number,
  wireRadius: number
): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const totalSteps = turns * 18;
  for (let i = 0; i <= totalSteps; i += 1) {
    const t = i / totalSteps;
    const theta = t * Math.PI * 2;
    const phi = t * turns * Math.PI * 2;
    const r = majorRadius + minorRadius * Math.cos(phi);
    pts.push(
      new THREE.Vector3(
        r * Math.cos(theta),
        minorRadius * Math.sin(phi),
        r * Math.sin(theta)
      )
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts, true);
  return new THREE.TubeGeometry(curve, totalSteps, wireRadius, 6, true);
}

export function HeroThreeScene({ fallbackImageUrl, className = '' }: HeroThreeSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x040e1d, 1);

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const initialW = container.clientWidth || window.innerWidth;
    const initialH = container.clientHeight || window.innerHeight;
    renderer.setSize(initialW, initialH, false);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040e1d);
    scene.fog = new THREE.FogExp2(0x040e1d, 0.045);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(36, initialW / initialH, 0.1, 80);
    camera.position.set(0.6, 2.35, 11.2);
    camera.lookAt(0.3, -0.05, 0);

    // 3-point warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0x74aee8, 0x061830, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe7bc, 2.6);
    keyLight.position.set(6.5, 9.5, 6.2);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 26;
      const d = 6.5;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf2b84b, 1.85);
    rimLight.position.set(-6.5, 2.8, -5.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0x3f84c8, 1.15);
    fillLight.position.set(-5.0, -3.5, 4.5);
    scene.add(fillLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const pcbTex = createPcbTextures(maxAniso);
    const brushedTex = createBrushedMetalTexture(maxAniso);
    const particleTex = createSoftParticleTexture();

    const disposables: Array<{ dispose: () => void }> = [
      pcbTex.albedo,
      pcbTex.roughness,
      pcbTex.emissive,
      brushedTex,
      particleTex,
      envTarget,
    ];

    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // PBR Materials with >= 0.25 roughness variation between adjacent components
    const pcbBodyMat = track(
      new THREE.MeshStandardMaterial({
        map: pcbTex.albedo,
        roughnessMap: pcbTex.roughness,
        emissiveMap: pcbTex.emissive,
        emissive: new THREE.Color(0xf2b84b),
        emissiveIntensity: 0.55,
        metalness: 0.32,
        roughness: 0.72,
      })
    );

    const pcbEdgeMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0b223e,
        metalness: 0.25,
        roughness: 0.78,
      })
    );

    const brushedGoldMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xf2b84b,
        metalness: 0.96,
        roughness: 0.2,
        roughnessMap: brushedTex,
        anisotropy: 0.8,
        clearcoat: 0.2,
      })
    );

    const brushedAluminumMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x9ab0c8,
        metalness: 0.92,
        roughness: 0.26,
        roughnessMap: brushedTex,
        anisotropy: 0.65,
      })
    );

    const matteCeramicMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x101c2b,
        metalness: 0.12,
        roughness: 0.86,
      })
    );

    const copperMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xd9864c,
        metalness: 0.95,
        roughness: 0.22,
        clearcoat: 0.15,
      })
    );

    const ferriteMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1e2938,
        metalness: 0.35,
        roughness: 0.82,
      })
    );

    const sleeveMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0f3258,
        metalness: 0.2,
        roughness: 0.62,
      })
    );

    const glassShieldMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x8cc2f2,
        metalness: 0.05,
        roughness: 0.08,
        transmission: isSoftwareGl ? 0 : 0.72,
        transparent: true,
        opacity: isSoftwareGl ? 0.2 : 0.42,
        ior: 1.5,
        thickness: 0.25,
        clearcoat: 1.0,
        depthWrite: false,
      })
    );

    const ringLineMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x265e94,
        metalness: 0.85,
        roughness: 0.28,
      })
    );

    // Master floating diagnostic assembly
    const assembly = new THREE.Group();
    assembly.rotation.set(0.36, -0.48, 0.12);
    assembly.position.set(1.35, -0.05, 0);
    scene.add(assembly);

    // 1. Primary silhouette: Beveled PCB Substrate
    const boardShape = createRoundedRectShape(4.6, 4.6, 0.34);
    const boardGeo = track(
      new THREE.ExtrudeGeometry(boardShape, {
        depth: 0.2,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 3,
      })
    );
    boardGeo.center();
    boardGeo.rotateX(-Math.PI / 2);

    // Normalize top face UVs so the PCB canvas texture aligns cleanly
    const posAttr = boardGeo.attributes.position;
    const uvAttr = boardGeo.attributes.uv;
    for (let i = 0; i < posAttr.count; i += 1) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      uvAttr.setXY(i, (x + 2.34) / 4.68, (z + 2.34) / 4.68);
    }
    uvAttr.needsUpdate = true;

    const boardMesh = new THREE.Mesh(boardGeo, [pcbBodyMat, pcbEdgeMat]);
    boardMesh.receiveShadow = !isSoftwareGl;
    boardMesh.castShadow = !isSoftwareGl;
    assembly.add(boardMesh);

    // Outer machined gold bezel frame
    const bezelOuter = createRoundedRectShape(4.84, 4.84, 0.4);
    const bezelHole = createRoundedRectShape(4.58, 4.58, 0.32);
    bezelOuter.holes.push(bezelHole);
    const bezelGeo = track(
      new THREE.ExtrudeGeometry(bezelOuter, {
        depth: 0.08,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.015,
        bevelSegments: 2,
      })
    );
    bezelGeo.center();
    bezelGeo.rotateX(-Math.PI / 2);
    const bezelMesh = new THREE.Mesh(bezelGeo, brushedGoldMat);
    bezelMesh.position.y = -0.02;
    assembly.add(bezelMesh);

    // Corner mounting standoffs
    const collarGeo = track(new THREE.CylinderGeometry(0.14, 0.16, 0.34, 24));
    const boltGeo = track(new THREE.CylinderGeometry(0.065, 0.065, 0.38, 6));
    const corners: [number, number][] = [
      [-1.98, -1.98],
      [1.98, -1.98],
      [-1.98, 1.98],
      [1.98, 1.98],
    ];
    corners.forEach(([cx, cz]) => {
      const collar = new THREE.Mesh(collarGeo, brushedAluminumMat);
      collar.position.set(cx, 0.02, cz);
      assembly.add(collar);
      const bolt = new THREE.Mesh(boltGeo, brushedGoldMat);
      bolt.position.set(cx, 0.06, cz);
      assembly.add(bolt);
    });

    // 2. Secondary read: Central Processor IC Package + Glass Shield
    const icGroup = new THREE.Group();
    icGroup.position.set(0, 0.14, 0);
    assembly.add(icGroup);

    const icBaseShape = createRoundedRectShape(1.52, 1.52, 0.1);
    const icBaseGeo = track(
      new THREE.ExtrudeGeometry(icBaseShape, {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 2,
      })
    );
    icBaseGeo.center();
    icBaseGeo.rotateX(-Math.PI / 2);
    const icBaseMesh = new THREE.Mesh(icBaseGeo, matteCeramicMat);
    icBaseMesh.position.y = 0.09;
    icBaseMesh.castShadow = !isSoftwareGl;
    icGroup.add(icBaseMesh);

    const dieFrameOuter = createRoundedRectShape(1.16, 1.16, 0.08);
    dieFrameOuter.holes.push(createRoundedRectShape(0.96, 0.96, 0.05));
    const dieFrameGeo = track(
      new THREE.ExtrudeGeometry(dieFrameOuter, {
        depth: 0.05,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.01,
        bevelSegments: 2,
      })
    );
    dieFrameGeo.center();
    dieFrameGeo.rotateX(-Math.PI / 2);
    const dieFrameMesh = new THREE.Mesh(dieFrameGeo, brushedGoldMat);
    dieFrameMesh.position.y = 0.185;
    icGroup.add(dieFrameMesh);

    // Inner optical shield plate
    const shieldGeo = track(new THREE.BoxGeometry(0.92, 0.035, 0.92));
    const shieldMesh = new THREE.Mesh(shieldGeo, glassShieldMat);
    shieldMesh.position.y = 0.21;
    shieldMesh.renderOrder = 2;
    icGroup.add(shieldMesh);

    // Glowing gold core ring beneath optical shield
    const coreRingGeo = track(new THREE.TorusGeometry(0.28, 0.024, 16, 48));
    coreRingGeo.rotateX(Math.PI / 2);
    const coreRingMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf2b84b,
        emissive: 0xf2b84b,
        emissiveIntensity: 1.6,
        metalness: 0.9,
        roughness: 0.2,
      })
    );
    const coreRingMesh = new THREE.Mesh(coreRingGeo, coreRingMat);
    coreRingMesh.position.y = 0.182;
    icGroup.add(coreRingMesh);

    // 3. Secondary read: Precision Brushed Aluminum Heatsink Array
    const heatsinkGroup = new THREE.Group();
    heatsinkGroup.position.set(1.26, 0.14, -1.16);
    assembly.add(heatsinkGroup);

    const hsBaseGeo = track(new THREE.BoxGeometry(1.18, 0.12, 1.12));
    const hsBase = new THREE.Mesh(hsBaseGeo, brushedAluminumMat);
    hsBase.position.y = 0.06;
    hsBase.castShadow = !isSoftwareGl;
    heatsinkGroup.add(hsBase);

    const finGeo = track(new THREE.BoxGeometry(0.065, 0.44, 1.06));
    const finCount = 8;
    for (let i = 0; i < finCount; i += 1) {
      const fin = new THREE.Mesh(finGeo, brushedAluminumMat);
      const x = -0.49 + (i / (finCount - 1)) * 0.98;
      fin.position.set(x, 0.34, 0);
      fin.castShadow = !isSoftwareGl;
      heatsinkGroup.add(fin);
    }

    // 4. Secondary read: LatheGeometry Electrolytic Capacitors
    const capProfile = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.18, 0),
      new THREE.Vector2(0.2, 0.03),
      new THREE.Vector2(0.2, 0.52),
      new THREE.Vector2(0.18, 0.56),
      new THREE.Vector2(0.15, 0.56),
      new THREE.Vector2(0.001, 0.545),
    ];
    const capGeo = track(new THREE.LatheGeometry(capProfile, 28));
    const capTopGeo = track(new THREE.CylinderGeometry(0.145, 0.145, 0.02, 24));
    const capPositions: [number, number, number][] = [
      [-1.32, 0.14, -1.2],
      [-0.84, 0.14, -1.25],
      [-1.34, 0.14, -0.66],
    ];
    capPositions.forEach(([x, y, z], idx) => {
      const cap = new THREE.Group();
      cap.position.set(x, y, z);
      const scaleH = idx === 1 ? 0.84 : 1.05;
      cap.scale.set(1, scaleH, 1);
      const sleeve = new THREE.Mesh(capGeo, sleeveMat);
      sleeve.castShadow = !isSoftwareGl;
      cap.add(sleeve);
      const top = new THREE.Mesh(capTopGeo, brushedAluminumMat);
      top.position.y = 0.555;
      cap.add(top);
      assembly.add(cap);
    });

    // 5. Secondary read: Ferrite Toroidal Copper Inductor Coil
    const inductorGroup = new THREE.Group();
    inductorGroup.position.set(-1.18, 0.34, 1.18);
    inductorGroup.rotation.set(0, 0.4, 0);
    assembly.add(inductorGroup);

    const ferriteGeo = track(new THREE.TorusGeometry(0.36, 0.13, 18, 36));
    ferriteGeo.rotateX(Math.PI / 2);
    const ferriteMesh = new THREE.Mesh(ferriteGeo, ferriteMat);
    ferriteMesh.castShadow = !isSoftwareGl;
    inductorGroup.add(ferriteMesh);

    const coilGeo = track(createHelicalCoilGeometry(0.36, 0.155, 22, 0.026));
    const coilMesh = new THREE.Mesh(coilGeo, copperMat);
    inductorGroup.add(coilMesh);

    // 6. Accent detail: Instanced SMD Gold Pins & Surface Mount Array
    const smdGeo = track(new THREE.BoxGeometry(0.14, 0.07, 0.075));
    const smdCoords: [number, number, number][] = [];
    for (let i = 0; i < 6; i += 1) {
      smdCoords.push([-0.9 + i * 0.36, 0.175, 1.72]);
      smdCoords.push([-0.9 + i * 0.36, 0.175, -1.78]);
    }
    for (let i = 0; i < 4; i += 1) {
      smdCoords.push([1.15 + (i % 2) * 0.34, 0.175, 0.65 + Math.floor(i / 2) * 0.32]);
      smdCoords.push([1.56, 0.175, -0.18 + i * 0.24]);
    }
    for (let i = 0; i < 6; i += 1) {
      smdCoords.push([-1.78, 0.175, -0.35 + i * 0.22]);
    }
    const smdInst = new THREE.InstancedMesh(smdGeo, brushedGoldMat, smdCoords.length);
    smdCoords.forEach(([x, y, z], idx) => {
      _tmpPos.set(x, y, z);
      _tmpEuler.set(0, idx % 3 === 0 ? Math.PI / 2 : 0, 0);
      _tmpQuat.setFromEuler(_tmpEuler);
      _tmpScale.set(1, 1, 1);
      _tmpMat4.compose(_tmpPos, _tmpQuat, _tmpScale);
      smdInst.setMatrixAt(idx, _tmpMat4);
    });
    smdInst.instanceMatrix.needsUpdate = true;
    smdInst.computeBoundingSphere();
    assembly.add(smdInst);

    // IC gold pins around perimeter
    const pinGeo = track(new THREE.BoxGeometry(0.055, 0.04, 0.14));
    const pinsPerSide = 8;
    const pinInst = new THREE.InstancedMesh(pinGeo, brushedGoldMat, pinsPerSide * 4);
    let pinIdx = 0;
    for (let i = 0; i < pinsPerSide; i += 1) {
      const offset = -0.58 + (i / (pinsPerSide - 1)) * 1.16;
      const sides: Array<[number, number, number]> = [
        [offset, 0.025, 0.8],
        [offset, 0.025, -0.8],
        [0.8, 0.025, offset],
        [-0.8, 0.025, offset],
      ];
      sides.forEach(([px, py, pz], sIdx) => {
        _tmpPos.set(px, py, pz);
        _tmpEuler.set(0, sIdx >= 2 ? Math.PI / 2 : 0, 0);
        _tmpQuat.setFromEuler(_tmpEuler);
        _tmpScale.set(1, 1, 1);
        _tmpMat4.compose(_tmpPos, _tmpQuat, _tmpScale);
        pinInst.setMatrixAt(pinIdx, _tmpMat4);
        pinIdx += 1;
      });
    }
    pinInst.instanceMatrix.needsUpdate = true;
    pinInst.computeBoundingSphere();
    icGroup.add(pinInst);

    // 7. Orbital Precision Calibration Rings
    const outerRingGroup = new THREE.Group();
    outerRingGroup.rotation.set(Math.PI * 0.14, 0, Math.PI * 0.08);
    assembly.add(outerRingGroup);

    const outerRingGeo = track(new THREE.TorusGeometry(3.38, 0.018, 12, 120));
    outerRingGeo.rotateX(Math.PI / 2);
    const outerRingMesh = new THREE.Mesh(outerRingGeo, ringLineMat);
    outerRingGroup.add(outerRingMesh);

    const tickGeo = track(new THREE.BoxGeometry(0.024, 0.03, 0.12));
    const tickCount = 36;
    const tickInst = new THREE.InstancedMesh(tickGeo, brushedGoldMat, tickCount);
    for (let i = 0; i < tickCount; i += 1) {
      const ang = (i / tickCount) * Math.PI * 2;
      _tmpPos.set(Math.cos(ang) * 3.38, 0, Math.sin(ang) * 3.38);
      _tmpEuler.set(0, -ang + Math.PI / 2, 0);
      _tmpQuat.setFromEuler(_tmpEuler);
      _tmpScale.set(1, i % 3 === 0 ? 1.8 : 0.9, i % 3 === 0 ? 1.6 : 0.8);
      _tmpMat4.compose(_tmpPos, _tmpQuat, _tmpScale);
      tickInst.setMatrixAt(i, _tmpMat4);
    }
    tickInst.instanceMatrix.needsUpdate = true;
    tickInst.computeBoundingSphere();
    outerRingGroup.add(tickInst);

    const innerRingGroup = new THREE.Group();
    innerRingGroup.rotation.set(-Math.PI * 0.18, 0.3, -Math.PI * 0.06);
    assembly.add(innerRingGroup);

    const innerRingGeo = track(new THREE.TorusGeometry(2.96, 0.011, 10, 100));
    innerRingGeo.rotateX(Math.PI / 2);
    const innerRingMesh = new THREE.Mesh(innerRingGeo, brushedGoldMat);
    innerRingGroup.add(innerRingMesh);

    // Subtle ambient metallic particles drifting in studio space
    const particleCount = 120;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      const r = 3.6 + (i % 9) * 0.72;
      const theta = i * 2.39996;
      const y = ((i * 73) % 100) / 100 * 6.5 - 3.25;
      pPositions[i * 3] = Math.cos(theta) * r;
      pPositions[i * 3 + 1] = y;
      pPositions[i * 3 + 2] = Math.sin(theta) * r * 0.8;
    }
    const particleGeo = track(new THREE.BufferGeometry());
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particleMat = track(
      new THREE.PointsMaterial({
        map: particleTex,
        color: 0xf2b84b,
        size: 0.12,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Smooth responsive framing helper (keeps assembly balanced beside oversized type)
    const applyResponsiveFraming = (w: number, h: number) => {
      const isNarrow = w < 768;
      const isMedium = w >= 768 && w < 1024;
      camera.aspect = w / h;
      if (isNarrow) {
        camera.fov = 44;
        camera.position.set(0, 2.55, 11.4);
        assembly.position.set(0, 0.45, -0.6);
        assembly.scale.setScalar(0.76);
      } else if (isMedium) {
        camera.fov = 39;
        camera.position.set(0.2, 2.35, 11.0);
        assembly.position.set(0.7, 0.15, -0.2);
        assembly.scale.setScalar(0.9);
      } else {
        camera.fov = 35;
        camera.position.set(0.45, 2.2, 10.6);
        assembly.position.set(1.55, -0.05, 0);
        assembly.scale.setScalar(1.0);
      }
      camera.updateProjectionMatrix();
    };
    applyResponsiveFraming(initialW, initialH);

    // Pointer parallax state (damped, never hijacks scrolling)
    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      pointerTarget.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTarget.y = THREE.MathUtils.clamp(ny, -1, 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        renderer.setSize(w, h, false);
        applyResponsiveFraming(w, h);
      }
    });
    resizeObserver.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    let frameId = 0;
    let disposed = false;
    let lastTimeMs = performance.now();
    let elapsedSec = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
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
      const nowMs = performance.now();
      const delta = Math.min(0.05, Math.max(0.001, (nowMs - lastTimeMs) / 1000));
      lastTimeMs = nowMs;

      if (!prefersReduced) {
        elapsedSec += delta;
        pointerCurrent.x = THREE.MathUtils.damp(pointerCurrent.x, pointerTarget.x, 3.2, delta);
        pointerCurrent.y = THREE.MathUtils.damp(pointerCurrent.y, pointerTarget.y, 3.2, delta);

        const baseX = 0.36 + Math.sin(elapsedSec * 0.42) * 0.055;
        const baseY = -0.48 + elapsedSec * 0.085;
        const baseZ = 0.1 + Math.cos(elapsedSec * 0.31) * 0.035;

        assembly.rotation.x = baseX + pointerCurrent.y * 0.14;
        assembly.rotation.y = baseY + pointerCurrent.x * 0.22;
        assembly.rotation.z = baseZ;

        outerRingGroup.rotation.y = -elapsedSec * 0.12;
        innerRingGroup.rotation.y = elapsedSec * 0.21;
        coreRingMat.emissiveIntensity = 1.45 + Math.sin(elapsedSec * 1.4) * 0.35;
        particles.rotation.y = elapsedSec * 0.025;
      }

      renderer.render(scene, camera);

      if (prefersReduced) {
        return;
      }
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      resizeObserver.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else if (mat) {
          mat.dispose();
        }
      });

      disposables.forEach((d) => {
        try {
          d.dispose();
        } catch {
          // ignore duplicate disposal
        }
      });

      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  if (contextLost) {
    return (
      <div
        className={`relative w-full h-full bg-[#040E1D] overflow-hidden ${className}`}
        aria-hidden="true"
      >
        {fallbackImageUrl && (
          <img
            src={fallbackImageUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-30"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#040E1D] via-[#040E1D]/60 to-[#061830]/75" />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={`w-full h-full pointer-events-none select-none ${className}`}
      aria-hidden="true"
    />
  );
}
