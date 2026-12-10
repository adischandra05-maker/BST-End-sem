import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DepartmentMetric, EmployeeRecord, FilterState } from '../types/hr';
import { Tactile3DButton } from './Tactile3DButton';

interface ConstellationCanvasProps {
  allRecords: EmployeeRecord[];
  filteredRecords: EmployeeRecord[];
  departmentMetrics: DepartmentMetric[];
  filters: FilterState;
  onSelectDepartment?: (department: string) => void;
}

const _vec3 = new THREE.Vector3();
const _vec3Target = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _color = new THREE.Color();

const COLOR_RETAINED_TURQUOISE = new THREE.Color('#53DCCB');
const COLOR_RETAINED_LAVENDER = new THREE.Color('#D8C9FF');
const COLOR_RETAINED_VIOLET = new THREE.Color('#9B70FF');
const COLOR_EXIT_CORAL = new THREE.Color('#FF806E');
const COLOR_EXIT_TANGERINE = new THREE.Color('#FFB15E');
const COLOR_DIMMED = new THREE.Color('#271D4B');

// Deterministic hash so star positions stay visually coherent across renders
function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

interface StarMeta {
  index: number;
  department: string;
  isExit: boolean;
  isHighPerformer: boolean;
  basePos: THREE.Vector3;
  driftOffset: THREE.Vector3;
  phase: number;
  baseScale: number;
  retainedColor: THREE.Color;
  exitColor: THREE.Color;
  currentScale: number;
  currentOpacityMix: number;
}

interface ClusterAnchor {
  department: string;
  center: THREE.Vector3;
}

function detectWebGLCapability(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return { supported: false, isSoftwareGl: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

export const ConstellationCanvas: React.FC<ConstellationCanvasProps> = ({
  allRecords,
  filteredRecords,
  departmentMetrics,
  filters,
  onSelectDepartment,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglSupported, setWebglSupported] = useState<boolean>(true);
  const [focusMode, setFocusMode] = useState<'all' | 'exits'>('all');
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [hoveredDept, setHoveredDept] = useState<DepartmentMetric | null>(null);
  const [projectedLabels, setProjectedLabels] = useState<
    { department: string; x: number; y: number; visible: boolean; metric?: DepartmentMetric }[]
  >([]);

  const focusModeRef = useRef<'all' | 'exits'>('all');
  const showLabelsRef = useRef<boolean>(true);
  const activeIdsRef = useRef<Set<string>>(new Set());
  const deptMetricsRef = useRef<DepartmentMetric[]>(departmentMetrics);
  const onSelectDeptRef = useRef(onSelectDepartment);
  const resetViewFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    focusModeRef.current = focusMode;
  }, [focusMode]);

  useEffect(() => {
    showLabelsRef.current = showLabels;
  }, [showLabels]);

  useEffect(() => {
    deptMetricsRef.current = departmentMetrics;
  }, [departmentMetrics]);

  useEffect(() => {
    onSelectDeptRef.current = onSelectDepartment;
  }, [onSelectDepartment]);

  const activeIdSet = useMemo(
    () => new Set(filteredRecords.map((r) => r.Employee_ID)),
    [filteredRecords]
  );

  useEffect(() => {
    activeIdsRef.current = activeIdSet;
  }, [activeIdSet]);

  // Precompute cluster anchors & deterministic star layout whenever allRecords changes (initial load or upload)
  const layout = useMemo(() => {
    const depts = Array.from(new Set(allRecords.map((r) => r.Department))).sort();
    const clusterAnchors: ClusterAnchor[] = depts.map((dept, i) => {
      const angle = (i / Math.max(1, depts.length)) * Math.PI * 2 - Math.PI / 2;
      const radius = 10.5 + (i % 2 === 0 ? 1.4 : -0.9);
      const yOffset = Math.sin(angle * 2) * 2.1;
      return {
        department: dept,
        center: new THREE.Vector3(
          Math.cos(angle) * radius,
          yOffset,
          Math.sin(angle) * radius
        ),
      };
    });

    const centerMap = new Map(clusterAnchors.map((c) => [c.department, c.center]));

    const stars: StarMeta[] = allRecords.map((rec, index) => {
      const center = centerMap.get(rec.Department) ?? new THREE.Vector3(0, 0, 0);
      const h1 = hashString(rec.Employee_ID + '_a');
      const h2 = hashString(rec.Employee_ID + '_b');
      const h3 = hashString(rec.Employee_ID + '_c');

      const theta = h1 * Math.PI * 2;
      const phi = Math.acos(2 * h2 - 1);
      const isExit = rec.Attrition === 'Yes';
      // Leavers sit slightly toward the outer luminous halo of each departmental cluster
      const r = isExit ? 2.5 + h3 * 2.4 : 0.45 + Math.pow(h3, 0.7) * 2.7;

      const localPos = new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi) * 0.72,
        r * Math.sin(phi) * Math.sin(theta)
      );

      const basePos = center.clone().add(localPos);
      const driftOffset = localPos.clone().normalize().multiplyScalar(isExit ? 0.55 : 0.14);

      const retainedPalette = [
        COLOR_RETAINED_TURQUOISE,
        COLOR_RETAINED_LAVENDER,
        COLOR_RETAINED_VIOLET,
      ];
      const retainedColor = retainedPalette[index % retainedPalette.length];
      const exitColor =
        rec.Performance_Rating >= 4 ? COLOR_EXIT_TANGERINE : COLOR_EXIT_CORAL;

      return {
        index,
        department: rec.Department,
        isExit,
        isHighPerformer: rec.Performance_Rating >= 4,
        basePos,
        driftOffset,
        phase: h1 * Math.PI * 2,
        baseScale: isExit ? 1.18 : 0.88 + h2 * 0.35,
        retainedColor,
        exitColor,
        currentScale: 1,
        currentOpacityMix: 1,
      };
    });

    return { clusterAnchors, stars };
  }, [allRecords]);

  // Mount Three.js scene once per dataset layout
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const { supported, isSoftwareGl } = detectWebGLCapability();
    if (!supported) {
      setWebglSupported(false);
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let frameId = 0;
    let disposed = false;

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 540;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: true,
      });
    } catch {
      setWebglSupported(false);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x101024, 0);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x101024, 0.017);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 140);
    const initialCamPos = new THREE.Vector3(0, 11.5, 29.5);
    camera.position.copy(initialCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl && !prefersReducedMotion;
    controls.dampingFactor = 0.05;
    controls.enablePan = false;
    controls.minDistance = 15;
    controls.maxDistance = 46;
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.target.set(0, 0, 0);

    // 3-point observatory lighting rig
    const keyLight = new THREE.DirectionalLight(0xffead2, 1.5);
    keyLight.position.set(14, 18, 12);
    scene.add(keyLight);

    const fillHemi = new THREE.HemisphereLight(0x9b70ff, 0x101024, 0.85);
    scene.add(fillHemi);

    const rimLight = new THREE.DirectionalLight(0x53dccb, 0.85);
    rimLight.position.set(-16, -6, -14);
    scene.add(rimLight);

    // Constellation Root Group (for subtle mouse parallax & slow orbital drift)
    const constellationRoot = new THREE.Group();
    scene.add(constellationRoot);

    // Composite Procedural Hero Subject: Central Astronomical Astrolabe Rig (6 distinct parts)
    const astrolabeGroup = new THREE.Group();
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xffb15e,
      metalness: 0.85,
      roughness: 0.24,
    });
    const violetMetalMat = new THREE.MeshStandardMaterial({
      color: 0x9b70ff,
      metalness: 0.65,
      roughness: 0.38,
    });
    const coreGlassMat = new THREE.MeshStandardMaterial({
      color: 0x53dccb,
      emissive: 0x30205c,
      emissiveIntensity: 0.55,
      metalness: 0.15,
      roughness: 0.12,
      transparent: true,
      opacity: 0.78,
    });
    const ringThinMat = new THREE.MeshStandardMaterial({
      color: 0xd8c9ff,
      metalness: 0.5,
      roughness: 0.45,
      transparent: true,
      opacity: 0.45,
    });

    const outerArmillary = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.055, 16, 96),
      brassMat
    );
    outerArmillary.rotation.x = Math.PI / 2.25;
    astrolabeGroup.add(outerArmillary);

    const midArmillary = new THREE.Mesh(
      new THREE.TorusGeometry(3.2, 0.045, 16, 80),
      violetMetalMat
    );
    midArmillary.rotation.y = Math.PI / 4;
    midArmillary.rotation.x = Math.PI / 3;
    astrolabeGroup.add(midArmillary);

    const innerArmillary = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.035, 12, 64),
      ringThinMat
    );
    innerArmillary.rotation.z = Math.PI / 3;
    astrolabeGroup.add(innerArmillary);

    const orbitalTrack = new THREE.Mesh(
      new THREE.TorusGeometry(11.2, 0.025, 8, 128),
      ringThinMat
    );
    orbitalTrack.rotation.x = Math.PI / 2;
    astrolabeGroup.add(orbitalTrack);

    const coreSpindle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 6.2, 16),
      brassMat
    );
    astrolabeGroup.add(coreSpindle);

    const corePrism = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.85, 1),
      coreGlassMat
    );
    astrolabeGroup.add(corePrism);

    constellationRoot.add(astrolabeGroup);

    // Instanced Employee Stars (1 mesh per employee record, max 1200)
    const starCount = layout.stars.length;
    const starGeo = new THREE.IcosahedronGeometry(0.155, 1);
    const starMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      toneMapped: false,
    });
    const instancedStars = new THREE.InstancedMesh(starGeo, starMat, Math.max(1, starCount));
    instancedStars.frustumCulled = false;

    layout.stars.forEach((star, i) => {
      _mat4.compose(
        star.basePos,
        _quat.identity(),
        _scale.setScalar(star.baseScale)
      );
      instancedStars.setMatrixAt(i, _mat4);
      instancedStars.setColorAt(i, star.isExit ? star.exitColor : star.retainedColor);
    });
    instancedStars.instanceMatrix.needsUpdate = true;
    if (instancedStars.instanceColor) instancedStars.instanceColor.needsUpdate = true;
    instancedStars.computeBoundingSphere();
    constellationRoot.add(instancedStars);

    // Delicate connecting filament lines within each departmental cluster
    const linePositions: number[] = [];
    const lineColors: number[] = [];
    const byDept = new Map<string, StarMeta[]>();
    layout.stars.forEach((s) => {
      const list = byDept.get(s.department) ?? [];
      list.push(s);
      byDept.set(s.department, list);
    });

    byDept.forEach((groupStars) => {
      // Connect sequential sparse pairs + hub spokes for clean astronomical constellation geometry
      const step = Math.max(1, Math.floor(groupStars.length / 26));
      for (let i = 0; i < groupStars.length - step; i += step) {
        const a = groupStars[i];
        const b = groupStars[i + step];
        linePositions.push(a.basePos.x, a.basePos.y, a.basePos.z);
        linePositions.push(b.basePos.x, b.basePos.y, b.basePos.z);
        const colA = a.isExit ? COLOR_EXIT_CORAL : COLOR_RETAINED_LAVENDER;
        const colB = b.isExit ? COLOR_EXIT_CORAL : COLOR_RETAINED_VIOLET;
        lineColors.push(colA.r * 0.45, colA.g * 0.45, colA.b * 0.55);
        lineColors.push(colB.r * 0.45, colB.g * 0.45, colB.b * 0.55);
      }
    });

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    lineGeo.setAttribute('color', new THREE.Float32BufferAttribute(lineColors, 3));
    const lineMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.34,
    });
    const filamentLines = new THREE.LineSegments(lineGeo, lineMat);
    constellationRoot.add(filamentLines);

    // Lightweight background stardust (180 motes)
    const dustCount = 180;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const r = 16 + Math.random() * 20;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      dustPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      dustPositions[i * 3 + 1] = r * Math.cos(phi) * 0.65;
      dustPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xd8c9ff,
      size: 0.12,
      transparent: true,
      opacity: 0.45,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    constellationRoot.add(dustPoints);

    // Invisible collision proxy spheres for department cluster hover/click raycasting (Layer 1)
    const clusterProxies: THREE.Mesh[] = [];
    const proxyGeo = new THREE.SphereGeometry(3.3, 12, 12);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
    layout.clusterAnchors.forEach((anchor) => {
      const proxy = new THREE.Mesh(proxyGeo, proxyMat);
      proxy.position.copy(anchor.center);
      proxy.layers.set(1);
      proxy.userData = { department: anchor.department };
      constellationRoot.add(proxy);
      clusterProxies.push(proxy);
    });

    // Raycaster & mouse parallax state
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2(0, 0);
    let targetParallaxX = 0;
    let targetParallaxY = 0;
    let lastRaycastTime = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointer.set(nx, ny);
      targetParallaxX = nx * 0.07;
      targetParallaxY = ny * 0.04;

      const now = performance.now();
      if (now - lastRaycastTime < 65) return;
      lastRaycastTime = now;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clusterProxies, false);
      if (hits.length > 0) {
        const deptName = hits[0].object.userData.department as string;
        const found = deptMetricsRef.current.find((d) => d.department === deptName) ?? null;
        setHoveredDept(found);
        renderer.domElement.style.cursor = 'pointer';
      } else {
        setHoveredDept(null);
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const onClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clusterProxies, false);
      if (hits.length > 0) {
        const deptName = hits[0].object.userData.department as string;
        onSelectDeptRef.current?.(deptName);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('click', onClick);

    resetViewFnRef.current = () => {
      camera.position.copy(initialCamPos);
      controls.target.set(0, 0, 0);
      controls.update();
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let lastLabelSync = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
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
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      if (!prefersReducedMotion) {
        constellationRoot.rotation.y += delta * 0.042;
        astrolabeGroup.rotation.y -= delta * 0.09;
        midArmillary.rotation.z += delta * 0.12;
        corePrism.rotation.y += delta * 0.28;
        constellationRoot.rotation.x = THREE.MathUtils.damp(
          constellationRoot.rotation.x,
          targetParallaxY,
          3.2,
          delta
        );
        constellationRoot.rotation.z = THREE.MathUtils.damp(
          constellationRoot.rotation.z,
          -targetParallaxX * 0.5,
          3.2,
          delta
        );
      }

      const activeIds = activeIdsRef.current;
      const mode = focusModeRef.current;
      const dampLambda = prefersReducedMotion ? 50 : 6.5;

      // Update star instance transforms & colors smoothly with zero per-frame allocations
      for (let i = 0; i < starCount; i++) {
        const s = layout.stars[i];
        const rec = allRecords[i];
        const isFilteredIn = activeIds.has(rec.Employee_ID);

        let targetScale = isFilteredIn ? s.baseScale : s.baseScale * 0.28;
        let targetColorMix = isFilteredIn ? 1 : 0.12;

        if (mode === 'exits' && isFilteredIn) {
          targetScale = s.isExit ? s.baseScale * 1.48 : s.baseScale * 0.45;
          targetColorMix = s.isExit ? 1 : 0.26;
        }

        s.currentScale = THREE.MathUtils.damp(s.currentScale, targetScale, dampLambda, delta);
        s.currentOpacityMix = THREE.MathUtils.damp(
          s.currentOpacityMix,
          targetColorMix,
          dampLambda,
          delta
        );

        const floatAmt = prefersReducedMotion
          ? 0
          : Math.sin(elapsed * 0.9 + s.phase) * (s.isExit ? 0.14 : 0.05);

        _vec3.copy(s.basePos);
        if (s.isExit && isFilteredIn) {
          _vec3.addScaledVector(s.driftOffset, 0.55 + floatAmt);
        } else {
          _vec3.y += floatAmt;
        }

        _mat4.compose(_vec3, _quat.identity(), _scale.setScalar(s.currentScale));
        instancedStars.setMatrixAt(i, _mat4);

        const baseCol = s.isExit ? s.exitColor : s.retainedColor;
        _color.copy(COLOR_DIMMED).lerp(baseCol, s.currentOpacityMix);
        instancedStars.setColorAt(i, _color);
      }
      instancedStars.instanceMatrix.needsUpdate = true;
      if (instancedStars.instanceColor) instancedStars.instanceColor.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);

      // Update projected 2D coordinates for department labels ~12fps so HUD stays crisp
      const now = performance.now();
      if (showLabelsRef.current && now - lastLabelSync > 80) {
        lastLabelSync = now;
        const w = container.clientWidth || 960;
        const h = container.clientHeight || 540;
        constellationRoot.updateMatrixWorld();
        const nextLabels = layout.clusterAnchors.map((anchor) => {
          _vec3Target.copy(anchor.center).applyMatrix4(constellationRoot.matrixWorld);
          _vec3Target.y += 2.3;
          _vec3Target.project(camera);
          const visible = _vec3Target.z < 1 && _vec3Target.z > -1;
          return {
            department: anchor.department,
            x: ((_vec3Target.x + 1) / 2) * w,
            y: ((-_vec3Target.y + 1) / 2) * h,
            visible,
            metric: deptMetricsRef.current.find((d) => d.department === anchor.department),
          };
        });
        setProjectedLabels(nextLabels);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('click', onClick);
      controls.dispose();
      starGeo.dispose();
      starMat.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      proxyGeo.dispose();
      proxyMat.dispose();
      brassMat.dispose();
      violetMetalMat.dispose();
      coreGlassMat.dispose();
      ringThinMat.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [allRecords, layout]);

  // Graceful 2D SVG Fallback if WebGL is unavailable
  if (!webglSupported) {
    return (
      <div className="relative h-full w-full overflow-hidden rounded-2xl border border-[#D8C9FF]/14 bg-[#101024]">
        <svg
          viewBox="0 0 800 500"
          className="h-full w-full"
          role="img"
          aria-label="2D Human Constellation fallback map"
        >
          <defs>
            <radialGradient id="observatoryGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#30205C" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#101024" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="800" height="500" fill="url(#observatoryGlow)" />
          <circle
            cx="400"
            cy="250"
            r="165"
            fill="none"
            stroke="rgba(216,201,255,0.16)"
            strokeDasharray="4 6"
          />
          {departmentMetrics.map((dept, i) => {
            const angle = (i / Math.max(1, departmentMetrics.length)) * Math.PI * 2 - Math.PI / 2;
            const cx = 400 + Math.cos(angle) * 165;
            const cy = 250 + Math.sin(angle) * 135;
            const r = Math.max(12, Math.min(34, Math.sqrt(dept.headcount) * 2.1));
            return (
              <g
                key={dept.department}
                className="cursor-pointer"
                onClick={() => onSelectDepartment?.(dept.department)}
              >
                <line
                  x1="400"
                  y1="250"
                  x2={cx}
                  y2={cy}
                  stroke="rgba(155,112,255,0.25)"
                  strokeWidth="1"
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="rgba(83,220,203,0.16)"
                  stroke="#53DCCB"
                  strokeWidth="1.5"
                />
                <circle
                  cx={cx + r * 0.55}
                  cy={cy - r * 0.45}
                  r={Math.max(4, (dept.attritionRate / 100) * 18)}
                  fill="#FF806E"
                />
                <text
                  x={cx}
                  y={cy + r + 16}
                  textAnchor="middle"
                  fill="#F5F0E8"
                  fontSize="11"
                  fontFamily="DM Sans, sans-serif"
                >
                  {dept.department} ({dept.attritionRate.toFixed(1)}%)
                </text>
              </g>
            );
          })}
        </svg>
        <div className="pointer-events-none absolute bottom-3 left-4 text-xs text-[#D8C9FF]/70">
          2D Observatory Projection (WebGL unavailable on this device)
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-[#D8C9FF]/14 bg-[#101024]">
      {/* Isolated WebGL Mount Container */}
      <div
        ref={mountRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D Human Constellation of employee records"
      />

      {/* Projected Department Cluster Labels (Pointer-events-none so 3D drag never blocks) */}
      {showLabels && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {projectedLabels.map((lbl) => {
            if (!lbl.visible || !lbl.metric || lbl.metric.headcount === 0) return null;
            const isSelected =
              filters.departments.length === 0 ||
              filters.departments.includes(lbl.department);
            return (
              <div
                key={lbl.department}
                style={{
                  transform: `translate(${lbl.x}px, ${lbl.y}px) translate(-50%, -100%)`,
                  opacity: isSelected ? 0.92 : 0.28,
                }}
                className="absolute left-0 top-0 whitespace-nowrap transition-opacity duration-200"
              >
                <div className="rounded-md border border-[#D8C9FF]/20 bg-[#101024]/88 px-2 py-0.5 text-[11px] font-medium text-[#F5F0E8]">
                  <span>{lbl.department}</span>
                  <span className="mx-1.5 text-[#D8C9FF]/45">·</span>
                  <span className="font-mono tabular-nums text-[#FF806E]">
                    {lbl.metric.attritionRate.toFixed(1)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Hovered Department Quick Inspection Readout */}
      {hoveredDept && (
        <div className="pointer-events-none absolute right-4 top-4 rounded-xl border border-[#D8C9FF]/20 bg-[#101024]/92 px-3.5 py-2.5 text-xs">
          <div className="font-semibold text-[#F5F0E8]">{hoveredDept.department}</div>
          <div className="mt-1 flex items-center gap-2 font-mono tabular-nums text-[#D8C9FF]/80">
            <span>{hoveredDept.headcount} staff</span>
            <span>·</span>
            <span className="text-[#FF806E]">{hoveredDept.exits} exits</span>
            <span>·</span>
            <span className="text-[#FFB15E]">{hoveredDept.attritionRate.toFixed(1)}%</span>
          </div>
          <div className="mt-1 text-[10px] text-[#D8C9FF]/60">Click cluster to filter</div>
        </div>
      )}

      {/* Legend (Top Left) */}
      <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#D8C9FF]/80">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-[#53DCCB]" />
          Retained
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-[#FF806E]" />
          Exit
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-full bg-[#FFB15E]" />
          High-Performer Exit
        </span>
      </div>

      {/* Unified Bottom Control Dock (Zero Viewport Center Occlusion, No backdrop-blur) */}
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-xl border border-[#D8C9FF]/18 bg-[#101024]/92 p-1.5">
        <Tactile3DButton
          variant={focusMode === 'all' ? 'violet' : 'ghost'}
          size="xs"
          onClick={() => setFocusMode('all')}
        >
          All Stars
        </Tactile3DButton>
        <Tactile3DButton
          variant={focusMode === 'exits' ? 'coral' : 'ghost'}
          size="xs"
          onClick={() => setFocusMode('exits')}
        >
          Highlight Exits
        </Tactile3DButton>
        <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-[#D8C9FF]/20" />
        <Tactile3DButton
          variant="surface"
          size="xs"
          onClick={() => setShowLabels((v) => !v)}
        >
          {showLabels ? 'Hide Labels' : 'Show Labels'}
        </Tactile3DButton>
        <Tactile3DButton
          variant="surface"
          size="xs"
          onClick={() => resetViewFnRef.current?.()}
        >
          Reset View
        </Tactile3DButton>
      </div>
    </div>
  );
};
