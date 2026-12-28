import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { getBakedEarthTextures } from '../lib/earthTextures';
import {
  getCountryIsoCode,
  getDarkMatterArcTone,
  isoToFlagEmoji,
} from '../lib/threatWallboard';
import { findCountryAtLatLon } from '../lib/worldAtlas';
import {
  computeCubicBezierArc3D,
  latLonToVector3Coords,
} from '../lib/worldGeoMath';
import type { GeoAttackVector } from '../lib/types';

export interface ThreatGlobeFocusTarget {
  lat: number;
  lon: number;
  zoom?: number;
  key: string;
}

export interface ThreatGlobeHoverPayload {
  vectorId: string | null;
  country: string | null;
  x: number;
  y: number;
}

interface ThreatGlobe3DProps {
  vectors: GeoAttackVector[];
  selectedVectorId: string | null;
  hoveredVectorId: string | null;
  paused: boolean;
  focusTarget?: ThreatGlobeFocusTarget | null;
  showLabels?: boolean;
  ariaLabel?: string;
  onSelectVector?: (vectorId: string | null) => void;
  onHoverChange?: (hover: ThreatGlobeHoverPayload | null) => void;
  onWebGLUnavailable?: () => void;
}

const EARTH_RADIUS = 1.62;
const DEFAULT_CAM_DIST = 5.75;
const MIN_CAM_DIST = 2.85;
const MAX_CAM_DIST = 8.0;

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _zAxis = new THREE.Vector3(0, 0, 1);
const _proj = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2') || probe.getContext('webgl');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const rendererName = String(gl.getParameter(param) ?? '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);
}

function latLonToAngles(latDeg: number, lonDeg: number): { yaw: number; pitch: number } {
  return {
    yaw: -lonDeg * (Math.PI / 180),
    pitch: THREE.MathUtils.clamp(latDeg * (Math.PI / 180), -1.18, 1.18),
  };
}

function shortestAngleDiff(current: number, target: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function zoomToCameraDistance(zoom = 1): number {
  const clamped = Math.max(1, Math.min(3.5, zoom));
  return THREE.MathUtils.clamp(
    DEFAULT_CAM_DIST - (clamped - 1) * 1.05,
    MIN_CAM_DIST,
    MAX_CAM_DIST
  );
}

export function ThreatGlobe3D({
  vectors,
  selectedVectorId,
  hoveredVectorId,
  paused,
  focusTarget,
  showLabels = true,
  ariaLabel = 'Interactive 3D dark-matter global threat globe',
  onSelectVector,
  onHoverChange,
  onWebGLUnavailable,
}: ThreatGlobe3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const calloutRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    vectors,
    selectedVectorId,
    hoveredVectorId,
    paused,
    showLabels,
    onSelectVector,
    onHoverChange,
    onWebGLUnavailable,
  });
  propsRef.current = {
    vectors,
    selectedVectorId,
    hoveredVectorId,
    paused,
    showLabels,
    onSelectVector,
    onHoverChange,
    onWebGLUnavailable,
  };

  const initialAngles = latLonToAngles(16, 18);
  const controlRef = useRef({
    yaw: initialAngles.yaw,
    pitch: initialAngles.pitch,
    targetYaw: initialAngles.yaw,
    targetPitch: initialAngles.pitch,
    dist: DEFAULT_CAM_DIST,
    targetDist: DEFAULT_CAM_DIST,
    dragging: false,
    glidingToTarget: false,
    downX: 0,
    downY: 0,
    lastX: 0,
    lastY: 0,
    pointerInside: false,
    cursorOnTarget: false,
  });

  const rebuildArcsRef = useRef<() => void>(() => {});
  const updateHighlightsRef = useRef<() => void>(() => {});
  const wakeLoopRef = useRef<() => void>(() => {});

  // Smooth fly-to region or selected threat origin
  useEffect(() => {
    if (!focusTarget || controlRef.current.dragging) return;
    const { yaw, pitch } = latLonToAngles(focusTarget.lat, focusTarget.lon);
    controlRef.current.targetYaw = yaw;
    controlRef.current.targetPitch = pitch * 0.78;
    if (typeof focusTarget.zoom === 'number') {
      controlRef.current.targetDist = zoomToCameraDistance(focusTarget.zoom);
    }
    controlRef.current.glidingToTarget = true;
    wakeLoopRef.current();
  }, [focusTarget?.key, focusTarget?.lat, focusTarget?.lon, focusTarget?.zoom]);

  useEffect(() => {
    rebuildArcsRef.current();
    wakeLoopRef.current();
  }, [vectors]);

  useEffect(() => {
    updateHighlightsRef.current();
    wakeLoopRef.current();
  }, [selectedVectorId, hoveredVectorId, paused, showLabels]);

  useEffect(() => {
    const container = containerRef.current;
    const host = canvasHostRef.current;
    if (!container || !host) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      propsRef.current.onWebGLUnavailable?.();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = false;
    renderer.setClearColor(0x03060d, 1);

    const domCanvas = renderer.domElement;
    domCanvas.className = 'block h-full w-full cursor-grab touch-none active:cursor-grabbing';
    domCanvas.setAttribute('role', 'img');
    domCanvas.setAttribute('aria-label', ariaLabel);
    host.appendChild(domCanvas);

    const handleContextLost = (ev: Event) => {
      ev.preventDefault();
      propsRef.current.onWebGLUnavailable?.();
    };
    domCanvas.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x03060d);

    const camera = new THREE.PerspectiveCamera(40, 1.6, 0.1, 100);
    camera.position.set(0, 0, DEFAULT_CAM_DIST);

    // Subtle dark-matter lighting: crisp cool illumination without metallic ocean hotspots
    const keyLight = new THREE.DirectionalLight(0xbae6fd, 0.92);
    keyLight.position.set(6, 4, 8);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x03060d, 0.78);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 0.68);
    rimLight.position.set(-7, -2, -6);
    scene.add(rimLight);

    // Deep-space star dust particle backdrop
    const starCount = 1100;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    let seed = 8841;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < starCount; i += 1) {
      const r = 17 + rand() * 24;
      const theta = Math.acos(2 * rand() - 1);
      const phi = rand() * Math.PI * 2;
      starPos[i * 3] = r * Math.sin(theta) * Math.cos(phi);
      starPos[i * 3 + 1] = r * Math.cos(theta);
      starPos[i * 3 + 2] = r * Math.sin(theta) * Math.sin(phi);
      const bright = 0.28 + rand() * 0.62;
      const cyanTint = rand() < 0.45;
      starCol[i * 3] = cyanTint ? 0.52 * bright : 0.85 * bright;
      starCol[i * 3 + 1] = cyanTint ? 0.9 * bright : 0.9 * bright;
      starCol[i * 3 + 2] = bright;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.068,
      vertexColors: true,
      transparent: true,
      opacity: 0.62,
      sizeAttenuation: true,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Load cached Natural Earth 1:50m dark-matter textures
    const baked = getBakedEarthTextures();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const makeTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
      const t = new THREE.CanvasTexture(canvas);
      t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.anisotropy = maxAniso;
      t.needsUpdate = true;
      return t;
    };

    const dmAlbedoTex = makeTex(baked.darkMatterAlbedo, true);
    const nightTex = makeTex(baked.nightLights, true);
    const normalTex = makeTex(baked.normalMap, false);
    const roughTex = makeTex(baked.roughnessMap, false);

    const earthGroup = new THREE.Group();
    scene.add(earthGroup);

    // 1. Dark-Matter Earth Sphere (matte void ocean with subtle coastline relief)
    const earthGeo = new THREE.SphereGeometry(EARTH_RADIUS, 72, 48);
    const earthMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: dmAlbedoTex,
      normalMap: normalTex,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.96,
      metalness: 0.0,
      emissive: new THREE.Color(0x22d3ee),
      emissiveMap: nightTex,
      emissiveIntensity: 0.14,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthGroup.add(earthMesh);

    // 2. Fine Dark-Matter Lat/Lon Graticule
    const gratPts: number[] = [];
    for (let lat = -60; lat <= 60; lat += 30) {
      for (let lon = -180; lon < 180; lon += 6) {
        const a = latLonToVector3Coords(lat, lon, EARTH_RADIUS * 1.0025);
        const b = latLonToVector3Coords(lat, lon + 6, EARTH_RADIUS * 1.0025);
        gratPts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    for (let lon = -180; lon < 180; lon += 30) {
      for (let lat = -84; lat < 84; lat += 6) {
        const a = latLonToVector3Coords(lat, lon, EARTH_RADIUS * 1.0025);
        const b = latLonToVector3Coords(lat + 6, lon, EARTH_RADIUS * 1.0025);
        gratPts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    const gratGeo = new THREE.BufferGeometry();
    gratGeo.setAttribute('position', new THREE.Float32BufferAttribute(gratPts, 3));
    const gratMat = new THREE.LineBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
    });
    earthGroup.add(new THREE.LineSegments(gratGeo, gratMat));

    // 3. Thin Inner Horizon Rim + Outer Atmospheric Fresnel Glow
    const innerRimGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.012, 64, 40);
    const innerRimMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(0x22d3ee) },
        uIntensity: { value: 0.34 },
      },
      vertexShader: `
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uIntensity;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          float rim = pow(1.0 - max(0.0, dot(normalize(vNormalView), normalize(vViewPos))), 4.0);
          gl_FragColor = vec4(uColor, rim * uIntensity);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    earthGroup.add(new THREE.Mesh(innerRimGeo, innerRimMat));

    const outerHaloGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.075, 64, 40);
    const outerHaloMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(0x0ea5e9) },
        uIntensity: { value: 0.45 },
      },
      vertexShader: `
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uIntensity;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          float rim = pow(clamp(0.57 - dot(normalize(vNormalView), normalize(vViewPos)), 0.0, 1.0), 5.2);
          gl_FragColor = vec4(uColor, rim * uIntensity);
        }
      `,
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    earthGroup.add(new THREE.Mesh(outerHaloGeo, outerHaloMat));

    // Subtle orbital equator ring
    const orbitGeo = new THREE.TorusGeometry(EARTH_RADIUS * 1.24, 0.0032, 6, 128);
    const orbitMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const orbitRing = new THREE.Mesh(orbitGeo, orbitMat);
    orbitRing.rotation.x = Math.PI * 0.45;
    orbitRing.rotation.y = -0.18;
    earthGroup.add(orbitRing);

    // 4. Dynamic Cubic Bezier Threat Arcs & Node Markers Overlay
    const overlayGroup = new THREE.Group();
    earthGroup.add(overlayGroup);

    interface ArcBundle {
      vectorId: string;
      toneHex: number;
      coreMat: THREE.MeshBasicMaterial;
      glowMat: THREE.MeshBasicMaterial;
      packetMesh: THREE.Mesh;
      packetMat: THREE.MeshBasicMaterial;
      curve: THREE.CubicBezierCurve3;
      phaseOffset: number;
      speed: number;
      srcPos: THREE.Vector3;
      pulseRing?: THREE.Mesh;
      pulseMat?: THREE.MeshBasicMaterial;
    }

    let arcBundles: ArcBundle[] = [];
    const pickableObjects: THREE.Object3D[] = [];
    const disposableGeos: THREE.BufferGeometry[] = [];
    const disposableMats: THREE.Material[] = [];

    const clearOverlay = () => {
      while (overlayGroup.children.length > 0) {
        overlayGroup.remove(overlayGroup.children[0]);
      }
      for (const g of disposableGeos) g.dispose();
      for (const m of disposableMats) m.dispose();
      disposableGeos.length = 0;
      disposableMats.length = 0;
      pickableObjects.length = 0;
      arcBundles = [];
    };

    const updateHighlightStyles = () => {
      const { selectedVectorId: selId, hoveredVectorId: hovId } = propsRef.current;
      const hasSel = Boolean(selId);

      for (const b of arcBundles) {
        const isSel = b.vectorId === selId;
        const isHov = b.vectorId === hovId;
        const hot = isSel || isHov;

        if (hot) {
          b.coreMat.color.setHex(0xffffff);
          b.coreMat.opacity = 0.96;
          b.glowMat.opacity = 0.62;
          b.packetMat.opacity = 1.0;
          b.packetMesh.scale.setScalar(1.45);
        } else if (hasSel) {
          b.coreMat.color.setHex(b.toneHex);
          b.coreMat.opacity = 0.18;
          b.glowMat.opacity = 0.08;
          b.packetMat.opacity = 0.35;
          b.packetMesh.scale.setScalar(0.8);
        } else {
          b.coreMat.color.setHex(b.toneHex);
          b.coreMat.opacity = 0.85;
          b.glowMat.opacity = 0.28;
          b.packetMat.opacity = 0.96;
          b.packetMesh.scale.setScalar(1.0);
        }
      }
    };

    const rebuildOverlay = () => {
      clearOverlay();
      const vectorsToDraw = propsRef.current.vectors.slice(0, 34);

      const srcNodeGeo = new THREE.SphereGeometry(0.028, 12, 10);
      const dstNodeGeo = new THREE.SphereGeometry(0.036, 14, 10);
      const ringGeo = new THREE.RingGeometry(0.042, 0.062, 24);
      const dstRingGeo = new THREE.RingGeometry(0.056, 0.082, 28);
      const pktGeo = new THREE.SphereGeometry(0.024, 10, 8);
      disposableGeos.push(srcNodeGeo, dstNodeGeo, ringGeo, dstRingGeo, pktGeo);

      const renderedTargets = new Set<string>();

      vectorsToDraw.forEach((vec, idx) => {
        if (
          !Number.isFinite(vec.sourceLat) ||
          !Number.isFinite(vec.sourceLon) ||
          !Number.isFinite(vec.targetLat) ||
          !Number.isFinite(vec.targetLon)
        ) {
          return;
        }

        const tone = getDarkMatterArcTone(vec.severity, vec.vectorType);
        const toneHexNum = new THREE.Color(tone.hex).getHex();
        const bez = computeCubicBezierArc3D(
          vec.sourceLat,
          vec.sourceLon,
          vec.targetLat,
          vec.targetLon,
          EARTH_RADIUS * 1.006,
          44
        );

        const curve = new THREE.CubicBezierCurve3(
          new THREE.Vector3(bez.start.x, bez.start.y, bez.start.z),
          new THREE.Vector3(bez.control1.x, bez.control1.y, bez.control1.z),
          new THREE.Vector3(bez.control2.x, bez.control2.y, bez.control2.z),
          new THREE.Vector3(bez.end.x, bez.end.y, bez.end.z)
        );

        // Soft outer additive glow tube
        const glowTubeGeo = new THREE.TubeGeometry(curve, 44, 0.013, 6, false);
        const glowMat = new THREE.MeshBasicMaterial({
          color: toneHexNum,
          transparent: true,
          opacity: 0.28,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        disposableGeos.push(glowTubeGeo);
        disposableMats.push(glowMat);
        const glowMesh = new THREE.Mesh(glowTubeGeo, glowMat);
        glowMesh.renderOrder = 3;
        glowMesh.userData.vectorId = vec.id;
        pickableObjects.push(glowMesh);
        overlayGroup.add(glowMesh);

        // Crisp inner core Bezier arc tube
        const coreTubeGeo = new THREE.TubeGeometry(curve, 44, 0.0052, 6, false);
        const coreMat = new THREE.MeshBasicMaterial({
          color: toneHexNum,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        });
        disposableGeos.push(coreTubeGeo);
        disposableMats.push(coreMat);
        const coreMesh = new THREE.Mesh(coreTubeGeo, coreMat);
        coreMesh.renderOrder = 4;
        coreMesh.userData.vectorId = vec.id;
        overlayGroup.add(coreMesh);

        // Source beacon sphere + expanding ring pulse
        const srcPos = new THREE.Vector3(bez.start.x, bez.start.y, bez.start.z);
        const srcNorm = srcPos.clone().normalize();
        const srcMat = new THREE.MeshBasicMaterial({ color: toneHexNum });
        disposableMats.push(srcMat);
        const srcDot = new THREE.Mesh(srcNodeGeo, srcMat);
        srcDot.position.copy(srcPos);
        srcDot.userData.vectorId = vec.id;
        pickableObjects.push(srcDot);
        overlayGroup.add(srcDot);

        const pulseMat = new THREE.MeshBasicMaterial({
          color: toneHexNum,
          transparent: true,
          opacity: 0.7,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        disposableMats.push(pulseMat);
        const pulseRing = new THREE.Mesh(ringGeo, pulseMat);
        pulseRing.position.copy(srcNorm).multiplyScalar(EARTH_RADIUS * 1.008);
        pulseRing.quaternion.setFromUnitVectors(_zAxis, srcNorm);
        pulseRing.userData.vectorId = vec.id;
        overlayGroup.add(pulseRing);

        // Target hub marker (deduplicated per target coordinate)
        const dstKey = `${vec.targetLat.toFixed(2)},${vec.targetLon.toFixed(2)}`;
        if (!renderedTargets.has(dstKey)) {
          renderedTargets.add(dstKey);
          const dstPos = new THREE.Vector3(bez.end.x, bez.end.y, bez.end.z);
          const dstNorm = dstPos.clone().normalize();
          const dstMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
          const dstRingMat = new THREE.MeshBasicMaterial({
            color: 0x22d3ee,
            transparent: true,
            opacity: 0.75,
            side: THREE.DoubleSide,
            depthWrite: false,
          });
          disposableMats.push(dstMat, dstRingMat);

          const dstDot = new THREE.Mesh(dstNodeGeo, dstMat);
          dstDot.position.copy(dstPos);
          overlayGroup.add(dstDot);

          const dstRing = new THREE.Mesh(dstRingGeo, dstRingMat);
          dstRing.position.copy(dstNorm).multiplyScalar(EARTH_RADIUS * 1.009);
          dstRing.quaternion.setFromUnitVectors(_zAxis, dstNorm);
          overlayGroup.add(dstRing);
        }

        // Animated photon packet tracing along the Bezier curve
        const pktMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(tone.coreHex).getHex(),
          transparent: true,
          opacity: 0.96,
        });
        disposableMats.push(pktMat);
        const pktMesh = new THREE.Mesh(pktGeo, pktMat);
        pktMesh.renderOrder = 5;
        overlayGroup.add(pktMesh);

        arcBundles.push({
          vectorId: vec.id,
          toneHex: toneHexNum,
          coreMat,
          glowMat,
          packetMesh: pktMesh,
          packetMat: pktMat,
          curve,
          phaseOffset: (idx * 0.17) % 1,
          speed: tone.family === 'crimson' ? 0.42 : 0.28 + (idx % 3) * 0.05,
          srcPos,
          pulseRing,
          pulseMat,
        });
      });

      updateHighlightStyles();
    };

    rebuildArcsRef.current = rebuildOverlay;
    updateHighlightsRef.current = updateHighlightStyles;
    rebuildOverlay();

    let width = 900;
    let height = 600;
    const handleResize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(300, Math.floor(rect.width));
      height = Math.max(260, Math.floor(rect.height));
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    handleResize();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const updateSelectedCalloutDOM = () => {
      const el = calloutRef.current;
      if (!el) return;
      const { selectedVectorId: selId, vectors: curVecs, showLabels: labelsOn } = propsRef.current;
      if (!selId || !labelsOn) {
        el.style.opacity = '0';
        return;
      }
      const vec = curVecs.find((v) => v.id === selId);
      if (!vec) {
        el.style.opacity = '0';
        return;
      }
      const pos = latLonToVector3Coords(vec.sourceLat, vec.sourceLon, EARTH_RADIUS * 1.07);
      _vecA.set(pos.x, pos.y, pos.z);
      _vecB.copy(camera.position).normalize();
      if (_vecA.clone().normalize().dot(_vecB) < 0.08) {
        el.style.opacity = '0';
        return;
      }
      _proj.copy(_vecA).project(camera);
      const sx = (_proj.x * 0.5 + 0.5) * width;
      const sy = (-_proj.y * 0.5 + 0.5) * height;
      const rightSafePad = width >= 1024 ? 360 : 120;
      const leftSafePad = 145;
      const clampedX = Math.max(leftSafePad, Math.min(width - rightSafePad, sx));
      const clampedY = Math.max(80, Math.min(height - 210, sy - 20));
      const tone = getDarkMatterArcTone(vec.severity, vec.vectorType);
      const flag = isoToFlagEmoji(getCountryIsoCode(vec.originCountry));
      el.textContent = `${flag} ${vec.originCity || vec.originCountry} · ${vec.sourceIp} → ${vec.targetCity}`;
      el.style.borderColor = tone.hex;
      el.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -100%)`;
      el.style.opacity = '1';
    };

    const updateCameraFromAngles = () => {
      const { yaw, pitch, dist } = controlRef.current;
      const cosP = Math.cos(pitch);
      camera.position.set(
        dist * cosP * Math.cos(yaw),
        dist * Math.sin(pitch),
        dist * cosP * Math.sin(yaw)
      );
      camera.lookAt(0, 0, 0);
    };

    let frameId = 0;
    let disposed = false;
    let running = false;
    let lastTs = performance.now();
    let packetClock = 0.25;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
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
            frameId = window.setTimeout(cb, 75);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 85);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const c = controlRef.current;
      const { paused: isPaused, selectedVectorId: selId } = propsRef.current;

      // Rotate gently unless paused, dragging, gliding, or inspecting a locked arc
      if (!isPaused && !c.dragging && !c.glidingToTarget && !selId && !reducedMotion) {
        c.targetYaw -= dt * 0.11;
      }

      if (c.glidingToTarget) {
        const yawDiff = shortestAngleDiff(c.yaw, c.targetYaw);
        const pitchDiff = c.targetPitch - c.pitch;
        c.yaw += yawDiff * (1 - Math.exp(-5.5 * dt));
        c.pitch += pitchDiff * (1 - Math.exp(-5.5 * dt));
        if (Math.abs(yawDiff) < 0.008 && Math.abs(pitchDiff) < 0.008) {
          c.yaw = c.targetYaw;
          c.pitch = c.targetPitch;
          c.glidingToTarget = false;
        }
      } else {
        const yawDiff = shortestAngleDiff(c.yaw, c.targetYaw);
        c.yaw += yawDiff * (1 - Math.exp(-9 * dt));
        c.pitch = THREE.MathUtils.damp(c.pitch, c.targetPitch, 9, dt);
      }
      c.dist = THREE.MathUtils.damp(c.dist, c.targetDist, 9, dt);

      updateCameraFromAngles();

      if (!isPaused && !reducedMotion) {
        packetClock += dt;
      }

      for (let i = 0; i < arcBundles.length; i += 1) {
        const b = arcBundles[i];
        const t = (b.phaseOffset + packetClock * b.speed) % 1;
        b.curve.getPoint(t, b.packetMesh.position);
        if (b.pulseRing && b.pulseMat) {
          const p = (packetClock * 1.15 + i * 0.29) % 1;
          const s = 0.75 + p * 1.65;
          b.pulseRing.scale.setScalar(s);
          b.pulseMat.opacity = (1 - p) * 0.65;
        }
      }

      stars.rotation.y = c.yaw * 0.06;

      renderer.render(scene, camera);
      updateSelectedCalloutDOM();

      const stillMoving =
        (!isPaused && !reducedMotion) ||
        c.dragging ||
        c.glidingToTarget ||
        Math.abs(shortestAngleDiff(c.yaw, c.targetYaw)) > 0.002 ||
        Math.abs(c.targetPitch - c.pitch) > 0.002 ||
        Math.abs(c.targetDist - c.dist) > 0.004;

      if (stillMoving) {
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = window.requestAnimationFrame(tick);
        }
      } else {
        running = false;
      }
    };

    const wakeLoop = () => {
      if (disposed || running) return;
      running = true;
      lastTs = performance.now();
      frameId = window.requestAnimationFrame(tick);
    };
    wakeLoopRef.current = wakeLoop;

    const ro = new ResizeObserver(() => {
      handleResize();
      wakeLoop();
    });
    ro.observe(container);

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const hitGlobeOrOverlay = (clientX: number, clientY: number) => {
      const rect = domCanvas.getBoundingClientRect();
      const mx = clientX - rect.left;
      const my = clientY - rect.top;
      pointerNdc.x = (mx / Math.max(1, rect.width)) * 2 - 1;
      pointerNdc.y = -(my / Math.max(1, rect.height)) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      if (pickableObjects.length > 0) {
        const arcHits = raycaster.intersectObjects(pickableObjects, false);
        const found = arcHits.find((h) => typeof h.object.userData?.vectorId === 'string');
        if (found) {
          return {
            vectorId: found.object.userData.vectorId as string,
            country: null as string | null,
            mx,
            my,
          };
        }
      }

      const earthHits = raycaster.intersectObject(earthMesh, false);
      if (earthHits.length > 0) {
        const p = earthHits[0].point;
        const r = Math.hypot(p.x, p.y, p.z) || 1;
        const lat = Math.asin(Math.max(-1, Math.min(1, p.y / r))) * (180 / Math.PI);
        const lon = Math.atan2(-p.z, p.x) * (180 / Math.PI);
        const country = findCountryAtLatLon(lat, lon);
        return {
          vectorId: null,
          country: country && country !== 'Antarctica' ? country : null,
          mx,
          my,
        };
      }
      return { vectorId: null, country: null, mx, my };
    };

    const onPointerDown = (e: PointerEvent) => {
      domCanvas.setPointerCapture(e.pointerId);
      controlRef.current.dragging = true;
      controlRef.current.glidingToTarget = false;
      controlRef.current.downX = e.clientX;
      controlRef.current.downY = e.clientY;
      controlRef.current.lastX = e.clientX;
      controlRef.current.lastY = e.clientY;
      wakeLoop();
    };

    const onPointerMove = (e: PointerEvent) => {
      const c = controlRef.current;
      if (c.dragging) {
        const dx = e.clientX - c.lastX;
        const dy = e.clientY - c.lastY;
        c.lastX = e.clientX;
        c.lastY = e.clientY;
        c.targetYaw += dx * 0.0065;
        c.targetPitch = THREE.MathUtils.clamp(c.targetPitch + dy * 0.0056, -1.18, 1.18);
        wakeLoop();
        return;
      }

      const hit = hitGlobeOrOverlay(e.clientX, e.clientY);
      const onArc = Boolean(hit.vectorId);
      if (onArc !== c.cursorOnTarget) {
        c.cursorOnTarget = onArc;
        domCanvas.style.cursor = onArc ? 'pointer' : 'grab';
      }
      if (hit.vectorId || hit.country) {
        propsRef.current.onHoverChange?.({
          vectorId: hit.vectorId,
          country: hit.country,
          x: hit.mx,
          y: hit.my,
        });
      } else {
        propsRef.current.onHoverChange?.(null);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (domCanvas.hasPointerCapture(e.pointerId)) {
        domCanvas.releasePointerCapture(e.pointerId);
      }
      const moved = Math.hypot(
        e.clientX - controlRef.current.downX,
        e.clientY - controlRef.current.downY
      );
      controlRef.current.dragging = false;

      if (moved < 5) {
        const hit = hitGlobeOrOverlay(e.clientX, e.clientY);
        if (hit.vectorId) {
          propsRef.current.onSelectVector?.(
            propsRef.current.selectedVectorId === hit.vectorId ? null : hit.vectorId
          );
        } else if (propsRef.current.selectedVectorId) {
          propsRef.current.onSelectVector?.(null);
        }
      }
    };

    const onPointerLeave = () => {
      controlRef.current.dragging = false;
      propsRef.current.onHoverChange?.(null);
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      controlRef.current.targetDist = THREE.MathUtils.clamp(
        controlRef.current.targetDist + e.deltaY * 0.0022,
        MIN_CAM_DIST,
        MAX_CAM_DIST
      );
      wakeLoop();
    };

    domCanvas.addEventListener('pointerdown', onPointerDown);
    domCanvas.addEventListener('pointermove', onPointerMove);
    domCanvas.addEventListener('pointerup', onPointerUp);
    domCanvas.addEventListener('pointercancel', onPointerUp);
    domCanvas.addEventListener('pointerleave', onPointerLeave);
    domCanvas.addEventListener('wheel', onWheel, { passive: false });

    updateCameraFromAngles();
    wakeLoop();

    return () => {
      disposed = true;
      running = false;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      domCanvas.removeEventListener('pointerdown', onPointerDown);
      domCanvas.removeEventListener('pointermove', onPointerMove);
      domCanvas.removeEventListener('pointerup', onPointerUp);
      domCanvas.removeEventListener('pointercancel', onPointerUp);
      domCanvas.removeEventListener('pointerleave', onPointerLeave);
      domCanvas.removeEventListener('wheel', onWheel);
      domCanvas.removeEventListener('webglcontextlost', handleContextLost);

      clearOverlay();
      starGeo.dispose();
      starMat.dispose();
      earthGeo.dispose();
      earthMat.dispose();
      gratGeo.dispose();
      gratMat.dispose();
      innerRimGeo.dispose();
      innerRimMat.dispose();
      outerHaloGeo.dispose();
      outerHaloMat.dispose();
      orbitGeo.dispose();
      orbitMat.dispose();
      dmAlbedoTex.dispose();
      nightTex.dispose();
      normalTex.dispose();
      roughTex.dispose();

      renderer.dispose();
      if (domCanvas.parentElement === host) {
        host.removeChild(domCanvas);
      }
    };
  }, [ariaLabel]);

  // Keep unused helper reference clear for strict TypeScript
  void _up;

  return (
    <div
      ref={containerRef}
      data-testid="threat-globe-3d"
      data-globe-viewport="true"
      className="relative h-full w-full overflow-hidden bg-[#03060D]"
    >
      <div ref={canvasHostRef} className="h-full w-full" />
      <div
        ref={calloutRef}
        style={{ opacity: 0, willChange: 'transform, opacity' }}
        className="pointer-events-none absolute left-0 top-0 z-10 max-w-[260px] truncate rounded-lg border bg-[#060C18]/80 px-2.5 py-1 font-mono text-[10.5px] font-medium text-slate-50 shadow-lg backdrop-blur-md transition-opacity duration-150"
      />
    </div>
  );
}
