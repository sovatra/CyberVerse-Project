import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getBakedEarthTextures } from '../lib/earthTextures';
import {
  computeSubsolarPoint,
  latLonToVector3Coords,
  sampleGreatCircleLatLon,
  type EarthSurfaceStyle,
} from '../lib/worldGeoMath';

export interface GlobeNodeMarker {
  id: string;
  label: string;
  lat: number;
  lon: number;
  color: string;
  size?: number;
  isHub?: boolean;
}

export interface GlobeArcLink {
  id: string;
  fromLat: number;
  fromLon: number;
  toLat: number;
  toLon: number;
  color: string;
  highlighted?: boolean;
  label?: string;
}

interface RealisticEarth3DProps {
  nodes: GlobeNodeMarker[];
  arcs: GlobeArcLink[];
  surfaceStyle: EarthSurfaceStyle;
  autoRotate: boolean;
  heightPx?: number;
  fullViewport?: boolean;
  cameraShiftX?: number;
  accentColor?: string;
  monsoonRipples?: boolean;
  initialLon?: number;
  initialLat?: number;
  focusTarget?: { lat: number; lon: number; key: string } | null;
  calloutText?: string | null;
  calloutLatLon?: { lat: number; lon: number } | null;
  calloutAccent?: string;
  useLiveSun?: boolean;
  ariaLabel: string;
  onSelectNode?: (id: string) => void;
  onWebGLUnavailable?: () => void;
}

const _vec3 = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _proj = new THREE.Vector3();
const _sunDir = new THREE.Vector3(0.88, 0.34, 0.56).normalize();

const EARTH_RADIUS = 1.56;
const DEFAULT_CAM_DIST = 5.45;
const MIN_CAM_DIST = 3.2;
const MAX_CAM_DIST = 7.2;

function detectSoftwareWebGL(): boolean {
  const probeCanvas = document.createElement('canvas');
  const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) ?? '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

function latLonToSphericalAngles(latDeg: number, lonDeg: number): { yaw: number; pitch: number } {
  // Matches latLonToVector3Coords(lat, lon) = (cos(lat)cos(lon), sin(lat), -cos(lat)sin(lon))
  const yaw = -lonDeg * (Math.PI / 180);
  const pitch = THREE.MathUtils.clamp(latDeg * (Math.PI / 180), -1.18, 1.18);
  return { yaw, pitch };
}

function shortestAngleDiff(current: number, target: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function RealisticEarth3D({
  nodes,
  arcs,
  surfaceStyle,
  autoRotate,
  heightPx = 360,
  fullViewport = false,
  cameraShiftX = 0,
  accentColor,
  monsoonRipples = false,
  initialLon = 88,
  initialLat = 20,
  focusTarget,
  calloutText,
  calloutLatLon,
  calloutAccent = '#38BDF8',
  useLiveSun = true,
  ariaLabel,
  onSelectNode,
  onWebGLUnavailable,
}: RealisticEarth3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const calloutRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    nodes,
    arcs,
    surfaceStyle,
    autoRotate,
    useLiveSun,
    fullViewport,
    cameraShiftX,
    accentColor,
    monsoonRipples,
    calloutText,
    calloutLatLon,
    calloutAccent,
    onSelectNode,
    onWebGLUnavailable,
  });
  propsRef.current = {
    nodes,
    arcs,
    surfaceStyle,
    autoRotate,
    useLiveSun,
    fullViewport,
    cameraShiftX,
    accentColor,
    monsoonRipples,
    calloutText,
    calloutLatLon,
    calloutAccent,
    onSelectNode,
    onWebGLUnavailable,
  };

  const controlRef = useRef({
    yaw: latLonToSphericalAngles(initialLat, initialLon).yaw,
    pitch: latLonToSphericalAngles(initialLat, initialLon).pitch,
    targetYaw: latLonToSphericalAngles(initialLat, initialLon).yaw,
    targetPitch: latLonToSphericalAngles(initialLat, initialLon).pitch,
    dist: fullViewport ? 6.45 : DEFAULT_CAM_DIST,
    targetDist: fullViewport ? 6.45 : DEFAULT_CAM_DIST,
    dragging: false,
    glidingToTarget: false,
    downX: 0,
    downY: 0,
    lastX: 0,
    lastY: 0,
  });

  const syncDataRef = useRef<() => void>(() => {});
  const syncStyleRef = useRef<() => void>(() => {});
  const syncResizeRef = useRef<() => void>(() => {});
  const requestWakeRef = useRef<() => void>(() => {});

  // Smooth camera glide when selected hub or vector changes
  useEffect(() => {
    if (!focusTarget || controlRef.current.dragging) return;
    const { yaw, pitch } = latLonToSphericalAngles(focusTarget.lat, focusTarget.lon);
    controlRef.current.targetYaw = yaw;
    controlRef.current.targetPitch = pitch * 0.78;
    controlRef.current.glidingToTarget = true;
    requestWakeRef.current();
  }, [focusTarget?.key, focusTarget?.lat, focusTarget?.lon]);

  useEffect(() => {
    syncDataRef.current();
    requestWakeRef.current();
  }, [nodes, arcs]);

  useEffect(() => {
    syncStyleRef.current();
    requestWakeRef.current();
  }, [surfaceStyle, autoRotate, useLiveSun]);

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
    renderer.toneMappingExposure = 0.94;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = false;
    renderer.setClearColor(0x040812, 1);

    const domCanvas = renderer.domElement;
    domCanvas.className = 'block w-full h-full cursor-grab touch-none active:cursor-grabbing';
    domCanvas.setAttribute('role', 'img');
    domCanvas.setAttribute('aria-label', ariaLabel);
    host.appendChild(domCanvas);

    const handleContextLost = (ev: Event) => {
      ev.preventDefault();
      propsRef.current.onWebGLUnavailable?.();
    };
    domCanvas.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040812);

    const camera = new THREE.PerspectiveCamera(40, 1.4, 0.1, 100);
    camera.position.set(0, 0, DEFAULT_CAM_DIST);

    // Subtle studio environment reflection kept very low on Earth to prevent softbox glare blobs
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Warm sun key light + gentle space fill + subtle cool rim light
    const sunLight = new THREE.DirectionalLight(0xfff5e4, 2.55);
    sunLight.position.copy(_sunDir).multiplyScalar(12);
    scene.add(sunLight);

    const hemiLight = new THREE.HemisphereLight(0x78b7ff, 0x050d1c, 0.36);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.42);
    rimLight.position.set(-8, 2.5, -5);
    scene.add(rimLight);

    // Build celestial starfield with subtle tilted Milky Way band & temperature variation
    const starCount = 1400;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    let seed = 4219;
    const nextRand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < starCount; i += 1) {
      const r = 18 + nextRand() * 26;
      const inBand = i < 520;
      let theta: number;
      const phi = nextRand() * Math.PI * 2;
      if (inBand) {
        // Concentrated Milky Way band near galactic equator
        const spread = (nextRand() + nextRand() + nextRand() - 1.5) * 0.24;
        theta = Math.PI * 0.5 + spread;
      } else {
        theta = Math.acos(2 * nextRand() - 1);
      }
      const x = r * Math.sin(theta) * Math.cos(phi);
      const y = r * Math.cos(theta);
      const z = r * Math.sin(theta) * Math.sin(phi);
      // Tilt galactic plane by ~28 deg for cinematic realism
      const tilt = 0.49;
      starPos[i * 3] = x;
      starPos[i * 3 + 1] = y * Math.cos(tilt) - z * Math.sin(tilt);
      starPos[i * 3 + 2] = y * Math.sin(tilt) + z * Math.cos(tilt);

      const tint = nextRand();
      const bright = (inBand ? 0.38 : 0.48) + nextRand() * 0.52;
      if (tint < 0.24) {
        starCol[i * 3] = 0.74 * bright;
        starCol[i * 3 + 1] = 0.87 * bright;
        starCol[i * 3 + 2] = 1.0 * bright;
      } else if (tint < 0.44) {
        starCol[i * 3] = 1.0 * bright;
        starCol[i * 3 + 1] = 0.92 * bright;
        starCol[i * 3 + 2] = 0.8 * bright;
      } else {
        starCol[i * 3] = bright;
        starCol[i * 3 + 1] = bright;
        starCol[i * 3 + 2] = bright;
      }
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.085,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      sizeAttenuation: true,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Load cached high-res Natural Earth 1:50m equirectangular PBR maps
    const baked = getBakedEarthTextures();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const makeTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      return tex;
    };

    const satAlbedoTex = makeTex(baked.satelliteAlbedo, true);
    const tacAlbedoTex = makeTex(baked.tacticalAlbedo, true);
    const dmAlbedoTex = makeTex(baked.darkMatterAlbedo, true);
    const nightTex = makeTex(baked.nightLights, true);
    const bumpTex = makeTex(baked.bumpMap, false);
    const normalTex = makeTex(baked.normalMap, false);
    const roughTex = makeTex(baked.roughnessMap, false);
    const cloudTex = makeTex(baked.clouds, true);

    const earthGroup = new THREE.Group();
    scene.add(earthGroup);

    // 1. Primary Earth Sphere (glare-free MeshPhysicalMaterial with Sobel normal map)
    const earthGeo = new THREE.SphereGeometry(EARTH_RADIUS, 72, 48);
    const initialStyle = propsRef.current.surfaceStyle;
    const earthMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map:
        initialStyle === 'satellite'
          ? satAlbedoTex
          : initialStyle === 'darkmatter'
            ? dmAlbedoTex
            : tacAlbedoTex,
      normalMap: normalTex,
      normalScale: new THREE.Vector2(1.4, 1.4),
      bumpMap: bumpTex,
      bumpScale: 0.025,
      roughnessMap: roughTex,
      roughness: 1.0,
      metalness: 0.02,
      reflectivity: propsRef.current.surfaceStyle === 'satellite' ? 0.22 : 0.0,
      envMapIntensity: propsRef.current.surfaceStyle === 'satellite' ? 0.06 : 0.0,
      clearcoat: 0.0,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthGroup.add(earthMesh);

    // Subtle tactical lat/lon graticule lines for precision dark atlas mode
    const graticulePts: number[] = [];
    for (let lat = -60; lat <= 60; lat += 30) {
      for (let lon = -180; lon < 180; lon += 6) {
        const a = latLonToVector3Coords(lat, lon, EARTH_RADIUS * 1.003);
        const b = latLonToVector3Coords(lat, lon + 6, EARTH_RADIUS * 1.003);
        graticulePts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    for (let lon = -180; lon < 180; lon += 30) {
      for (let lat = -84; lat < 84; lat += 6) {
        const a = latLonToVector3Coords(lat, lon, EARTH_RADIUS * 1.003);
        const b = latLonToVector3Coords(lat + 6, lon, EARTH_RADIUS * 1.003);
        graticulePts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    const graticuleGeo = new THREE.BufferGeometry();
    graticuleGeo.setAttribute('position', new THREE.Float32BufferAttribute(graticulePts, 3));
    const graticuleMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: propsRef.current.surfaceStyle === 'satellite' ? 0.04 : 0.14,
      depthWrite: false,
    });
    const graticuleLines = new THREE.LineSegments(graticuleGeo, graticuleMat);
    earthGroup.add(graticuleLines);

    // 2. Night-Side Golden City Lights Shell (smoothly masked to shadow crescent by sun direction)
    const nightGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.0022, 64, 42);
    const nightMat = new THREE.ShaderMaterial({
      uniforms: {
        uNightMap: { value: nightTex },
        uSunDir: { value: _sunDir.clone() },
        uStrength: { value: propsRef.current.surfaceStyle === 'satellite' ? 1.25 : 0.85 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        void main() {
          vUv = uv;
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uNightMap;
        uniform vec3 uSunDir;
        uniform float uStrength;
        varying vec2 vUv;
        varying vec3 vWorldNormal;
        void main() {
          vec3 lights = texture2D(uNightMap, vUv).rgb;
          float ndl = dot(normalize(vWorldNormal), normalize(uSunDir));
          // Show bright cities on night side, softly taper into twilight terminator
          float nightMask = 1.0 - smoothstep(-0.22, 0.16, ndl);
          float alpha = clamp(max(lights.r, max(lights.g, lights.b)) * nightMask * uStrength, 0.0, 1.0);
          gl_FragColor = vec4(lights * 1.38 * nightMask * uStrength, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const nightMesh = new THREE.Mesh(nightGeo, nightMat);
    nightMesh.renderOrder = 1;
    earthGroup.add(nightMesh);

    // 3a. Soft Cloud Shadow Shell cast just beneath the cloud deck
    const cloudShadowGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.006, 64, 40);
    const cloudShadowMat = new THREE.MeshBasicMaterial({
      color: 0x020612,
      alphaMap: cloudTex,
      transparent: true,
      opacity: propsRef.current.surfaceStyle === 'satellite' ? 0.16 : 0.0,
      depthWrite: false,
    });
    const cloudShadowMesh = new THREE.Mesh(cloudShadowGeo, cloudShadowMat);
    cloudShadowMesh.renderOrder = 1;
    earthGroup.add(cloudShadowMesh);

    // 3b. Slowly Drifting Atmospheric Cloud Layer
    const cloudGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.015, 64, 40);
    const cloudMat = new THREE.MeshStandardMaterial({
      map: cloudTex,
      transparent: true,
      opacity: propsRef.current.surfaceStyle === 'satellite' ? 0.56 : 0.06,
      depthWrite: false,
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.05,
    });
    const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    cloudMesh.renderOrder = 2;
    earthGroup.add(cloudMesh);

    // 4. Inner Surface Horizon Haze + Golden-Hour Mie Twilight Terminator Scattering
    const innerAtmoGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.021, 64, 40);
    const innerAtmoMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(0x74b9f6) },
        uSunsetColor: { value: new THREE.Color(0xf59e56) },
        uSunDir: { value: _sunDir.clone() },
        uIntensity: { value: 0.36 },
      },
      vertexShader: `
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        varying vec3 vWorldNormal;
        void main() {
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform vec3 uSunsetColor;
        uniform vec3 uSunDir;
        uniform float uIntensity;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        varying vec3 vWorldNormal;
        void main() {
          float rim = pow(1.0 - max(0.0, dot(normalize(vNormalView), normalize(vViewPos))), 3.8);
          float ndl = dot(normalize(vWorldNormal), normalize(uSunDir));
          float sunBias = 0.25 + 0.75 * smoothstep(-0.25, 0.4, ndl);
          float twilight = exp(-pow((ndl + 0.04) / 0.16, 2.0));
          vec3 tint = mix(uColor, uSunsetColor, twilight * 0.58);
          float alpha = rim * uIntensity * sunBias;
          gl_FragColor = vec4(tint, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const innerAtmo = new THREE.Mesh(innerAtmoGeo, innerAtmoMat);
    innerAtmo.renderOrder = 3;
    earthGroup.add(innerAtmo);

    // 5. Outer Rayleigh Atmospheric Scattering Halo (BackSide — crisp thin ISS limb glow)
    const outerAtmoGeo = new THREE.SphereGeometry(EARTH_RADIUS * 1.068, 64, 40);
    const outerAtmoMat = new THREE.ShaderMaterial({
      uniforms: {
        uGlowColor: { value: new THREE.Color(0x76b8f5) },
        uIntensity: { value: 0.42 },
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
        uniform vec3 uGlowColor;
        uniform float uIntensity;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          float rim = pow(clamp(0.56 - dot(normalize(vNormalView), normalize(vViewPos)), 0.0, 1.0), 5.6);
          gl_FragColor = vec4(uGlowColor, rim * uIntensity);
        }
      `,
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outerAtmo = new THREE.Mesh(outerAtmoGeo, outerAtmoMat);
    outerAtmo.renderOrder = 0;
    earthGroup.add(outerAtmo);

    // 6. Delicate Tilted Orbital Defense Ring
    const orbitGroup = new THREE.Group();
    const orbitGeo = new THREE.TorusGeometry(EARTH_RADIUS * 1.24, 0.0038, 6, 128);
    const orbitMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: propsRef.current.surfaceStyle === 'satellite' ? 0.1 : 0.28,
      depthWrite: false,
    });
    const orbitRing = new THREE.Mesh(orbitGeo, orbitMat);
    orbitRing.rotation.x = Math.PI * 0.44;
    orbitRing.rotation.y = -0.22;
    orbitGroup.add(orbitRing);
    earthGroup.add(orbitGroup);

    // 7. Dynamic Overlay Group for Real Lat/Lon Nodes, Great-Circle Arcs & Animated Packets
    const overlayGroup = new THREE.Group();
    earthGroup.add(overlayGroup);

    interface ActivePacket {
      mesh: THREE.Mesh;
      curve: THREE.CatmullRomCurve3;
      phaseOffset: number;
      speed: number;
    }

    let activePackets: ActivePacket[] = [];
    interface RippleRing {
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      phaseOffset: number;
    }
    let activeRipples: RippleRing[] = [];
    const pickableMarkers: THREE.Object3D[] = [];
    const disposableOverlayGeos: THREE.BufferGeometry[] = [];
    const disposableOverlayMats: THREE.Material[] = [];

    const clearOverlay = () => {
      while (overlayGroup.children.length > 0) {
        overlayGroup.remove(overlayGroup.children[0]);
      }
      for (const g of disposableOverlayGeos) g.dispose();
      for (const m of disposableOverlayMats) m.dispose();
      disposableOverlayGeos.length = 0;
      disposableOverlayMats.length = 0;
      pickableMarkers.length = 0;
      activePackets = [];
      activeRipples = [];
    };

    const rebuildOverlay = () => {
      clearOverlay();
      const { nodes: curNodes, arcs: curArcs, monsoonRipples: ripplesOn } = propsRef.current;

      const pinHeadGeo = new THREE.SphereGeometry(0.032, 12, 10);
      const hubHeadGeo = new THREE.SphereGeometry(0.042, 14, 12);
      const ringGeo = new THREE.RingGeometry(0.05, 0.072, 24);
      const rippleGeo = new THREE.RingGeometry(0.058, 0.076, 32);
      const packetGeo = new THREE.SphereGeometry(0.024, 10, 8);
      const packetHotGeo = new THREE.SphereGeometry(0.033, 12, 10);
      disposableOverlayGeos.push(pinHeadGeo, hubHeadGeo, ringGeo, rippleGeo, packetGeo, packetHotGeo);

      curNodes.forEach((node, nIdx) => {
        const pos = latLonToVector3Coords(node.lat, node.lon, EARTH_RADIUS * 1.008);
        const surfNormal = _vec3.set(pos.x, pos.y, pos.z).normalize().clone();

        const headMat = new THREE.MeshBasicMaterial({ color: node.color });
        disposableOverlayMats.push(headMat);
        const head = new THREE.Mesh(node.isHub ? hubHeadGeo : pinHeadGeo, headMat);
        const scale = node.size ?? 1;
        head.scale.setScalar(scale);
        head.position.set(pos.x, pos.y, pos.z);
        head.userData.nodeId = node.id;
        pickableMarkers.push(head);
        overlayGroup.add(head);

        const haloMat = new THREE.MeshBasicMaterial({
          color: node.color,
          transparent: true,
          opacity: node.isHub ? 0.65 : 0.45,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        disposableOverlayMats.push(haloMat);
        const halo = new THREE.Mesh(ringGeo, haloMat);
        halo.position.copy(surfNormal).multiplyScalar(EARTH_RADIUS * 1.009);
        halo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), surfNormal);
        halo.scale.setScalar(scale);
        halo.userData.nodeId = node.id;
        pickableMarkers.push(halo);
        overlayGroup.add(halo);

        // Subtle vertical beacon pin for hubs
        if (node.isHub) {
          const pinLen = 0.095;
          const pinGeo = new THREE.CylinderGeometry(0.005, 0.011, pinLen, 6);
          const pinMat = new THREE.MeshBasicMaterial({
            color: node.color,
            transparent: true,
            opacity: 0.72,
          });
          disposableOverlayGeos.push(pinGeo);
          disposableOverlayMats.push(pinMat);
          const pin = new THREE.Mesh(pinGeo, pinMat);
          pin.position.copy(surfNormal).multiplyScalar(EARTH_RADIUS + pinLen * 0.5);
          pin.quaternion.setFromUnitVectors(_up, surfNormal);
          overlayGroup.add(pin);

          // Expanding radar-pulse ripple on hubs (strongest in Monsoon mode)
          if (ripplesOn || node.id === 'hub-pnh') {
            const rippleMat = new THREE.MeshBasicMaterial({
              color: node.color,
              transparent: true,
              opacity: 0.55,
              side: THREE.DoubleSide,
              depthWrite: false,
            });
            disposableOverlayMats.push(rippleMat);
            const ripple = new THREE.Mesh(rippleGeo, rippleMat);
            ripple.position.copy(surfNormal).multiplyScalar(EARTH_RADIUS * 1.012);
            ripple.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), surfNormal);
            overlayGroup.add(ripple);
            activeRipples.push({
              mesh: ripple,
              mat: rippleMat,
              phaseOffset: (nIdx * 0.27) % 1,
            });
          }
        }
      });

      curArcs.forEach((arc, idx) => {
        const samples = sampleGreatCircleLatLon(arc.fromLat, arc.fromLon, arc.toLat, arc.toLon, 44);
        const pts = samples.map((s) => {
          const p = latLonToVector3Coords(s.lat, s.lon, EARTH_RADIUS * s.altitudeScale);
          return new THREE.Vector3(p.x, p.y, p.z);
        });
        const curve = new THREE.CatmullRomCurve3(pts);

        const tubeRadius = arc.highlighted ? 0.011 : 0.0062;
        const tubeGeo = new THREE.TubeGeometry(curve, 44, tubeRadius, 6, false);
        const tubeMat = new THREE.MeshBasicMaterial({
          color: arc.color,
          transparent: true,
          opacity: arc.highlighted ? 0.92 : 0.52,
          depthWrite: false,
        });
        disposableOverlayGeos.push(tubeGeo);
        disposableOverlayMats.push(tubeMat);
        const tube = new THREE.Mesh(tubeGeo, tubeMat);
        tube.renderOrder = 4;
        overlayGroup.add(tube);

        const pktMat = new THREE.MeshBasicMaterial({
          color: arc.highlighted ? 0xffffff : 0xe0f2fe,
        });
        disposableOverlayMats.push(pktMat);
        const pktMesh = new THREE.Mesh(arc.highlighted ? packetHotGeo : packetGeo, pktMat);
        pktMesh.renderOrder = 5;
        overlayGroup.add(pktMesh);

        activePackets.push({
          mesh: pktMesh,
          curve,
          phaseOffset: (idx * 0.19) % 1,
          speed: arc.highlighted ? 0.42 : 0.28 + (idx % 3) * 0.06,
        });
      });
    };

    const applySurfaceStyle = () => {
      const style = propsRef.current.surfaceStyle;
      const sat = style === 'satellite';
      const dm = style === 'darkmatter';
      earthMat.map = sat ? satAlbedoTex : dm ? dmAlbedoTex : tacAlbedoTex;
      earthMat.roughnessMap = sat ? roughTex : null;
      earthMat.normalScale.set(sat ? 1.4 : dm ? 0.45 : 0.6, sat ? 1.4 : dm ? 0.45 : 0.6);
      earthMat.bumpScale = sat ? 0.025 : 0.01;
      earthMat.roughness = sat ? 1.0 : 0.96;
      earthMat.metalness = sat ? 0.02 : 0.0;
      earthMat.reflectivity = sat ? 0.22 : 0.0;
      earthMat.envMapIntensity = sat ? 0.06 : 0.0;
      earthMat.needsUpdate = true;

      graticuleMat.opacity = sat ? 0.04 : dm ? 0.16 : 0.14;
      nightMat.uniforms.uStrength.value = sat ? 1.25 : dm ? 0.65 : 0.85;
      cloudShadowMat.opacity = sat ? 0.16 : 0.0;
      cloudMat.opacity = sat ? 0.56 : dm ? 0.03 : 0.06;
      const seasonAccent = propsRef.current.accentColor;
      const defaultGlow = sat ? 0x74b9f6 : dm ? 0x22d3ee : 0x38bdf8;
      innerAtmoMat.uniforms.uColor.value.set(sat ? 0x74b9f6 : seasonAccent ?? defaultGlow);
      innerAtmoMat.uniforms.uIntensity.value = sat ? 0.36 : dm ? 0.32 : 0.28;
      outerAtmoMat.uniforms.uGlowColor.value.set(sat ? 0x76b8f5 : seasonAccent ?? defaultGlow);
      outerAtmoMat.uniforms.uIntensity.value = sat ? 0.42 : dm ? 0.42 : 0.34;
      orbitMat.color.set(sat ? 0x7dd3fc : seasonAccent ?? 0x38bdf8);
      orbitMat.opacity = sat ? 0.14 : dm ? 0.28 : 0.32;
      sunLight.intensity = sat ? 2.55 : dm ? 1.55 : 1.65;
      hemiLight.intensity = sat ? 0.36 : dm ? 0.96 : 0.88;
    };

    syncDataRef.current = rebuildOverlay;
    syncStyleRef.current = applySurfaceStyle;

    rebuildOverlay();
    applySurfaceStyle();

    let width = 560;
    let height = heightPx;

    const handleResize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(260, Math.floor(rect.width));
      height = propsRef.current.fullViewport ? Math.max(260, Math.floor(rect.height)) : heightPx;
      camera.aspect = width / Math.max(1, height);
      const shiftX = propsRef.current.cameraShiftX ?? 0;
      if (Math.abs(shiftX) > 0.001 && width >= 900) {
        // Negative xOffset shifts the rendered Earth visually to the right
        camera.setViewOffset(width, height, -width * shiftX, 0, width, height);
      } else {
        camera.clearViewOffset();
      }
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    syncResizeRef.current = handleResize;
    handleResize();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Update projected semantic callout overlay directly without React setState
    const updateCalloutDOM = () => {
      const el = calloutRef.current;
      if (!el) return;
      const { calloutText: text, calloutLatLon: ll, calloutAccent: accent } = propsRef.current;
      if (!text || !ll) {
        el.style.opacity = '0';
        return;
      }
      const p = latLonToVector3Coords(ll.lat, ll.lon, EARTH_RADIUS * 1.08);
      _vec3.set(p.x, p.y, p.z);

      // Check front hemisphere visibility using dot product with camera direction
      _vec3B.copy(camera.position).normalize();
      if (_vec3.clone().normalize().dot(_vec3B) < 0.08) {
        el.style.opacity = '0';
        return;
      }

      _proj.copy(_vec3).project(camera);
      const sx = (_proj.x * 0.5 + 0.5) * width;
      const sy = (-_proj.y * 0.5 + 0.5) * height;
      const clampedX = Math.max(76, Math.min(width - 76, sx));
      const clampedY = Math.max(30, Math.min(height - 30, sy - 28));
      el.textContent = text;
      el.style.borderColor = accent;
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

      if (propsRef.current.useLiveSun) {
        // Real-time astronomical subsolar illumination
        const sub = computeSubsolarPoint(new Date());
        const sunPos = latLonToVector3Coords(sub.lat, sub.lon, 1);
        _sunDir.set(sunPos.x, sunPos.y, sunPos.z).normalize();
      } else {
        // Studio angle: offset sun ~68 deg east of camera so day & twilight city lights shine
        const sunYaw = yaw - 1.18;
        const sunPitch = 0.22;
        _sunDir.set(
          Math.cos(sunPitch) * Math.cos(sunYaw),
          Math.sin(sunPitch),
          Math.cos(sunPitch) * Math.sin(sunYaw)
        ).normalize();
      }
      sunLight.position.copy(_sunDir).multiplyScalar(12);
      nightMat.uniforms.uSunDir.value.copy(_sunDir);
      innerAtmoMat.uniforms.uSunDir.value.copy(_sunDir);
    };

    let frameId = 0;
    let disposed = false;
    let running = false;
    let lastTs = performance.now();
    let packetClock = 0.35;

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
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 90);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const c = controlRef.current;

      if (propsRef.current.autoRotate && !c.dragging && !c.glidingToTarget && !reducedMotion) {
        c.targetYaw -= dt * 0.14;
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
      c.dist = THREE.MathUtils.damp(c.dist, c.targetDist, 10, dt);

      updateCameraFromAngles();

      // Drift cloud sphere gently for natural living-planet feel
      if (propsRef.current.autoRotate && !reducedMotion) {
        cloudMesh.rotation.y += dt * 0.022;
        cloudShadowMesh.rotation.y = cloudMesh.rotation.y - 0.008;
        packetClock += dt;
      } else if (c.dragging || c.glidingToTarget) {
        packetClock += dt * 0.25;
      }

      for (const pkt of activePackets) {
        const t = (pkt.phaseOffset + packetClock * pkt.speed) % 1;
        pkt.curve.getPoint(t, pkt.mesh.position);
      }

      for (const rp of activeRipples) {
        const phase = (rp.phaseOffset + packetClock * 0.42) % 1;
        const scale = 1 + phase * 3.1;
        rp.mesh.scale.setScalar(scale);
        rp.mat.opacity = (1 - phase) * 0.65;
      }

      stars.rotation.y = c.yaw * 0.08;

      renderer.render(scene, camera);
      updateCalloutDOM();

      const stillMoving =
        (propsRef.current.autoRotate && !reducedMotion) ||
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
    requestWakeRef.current = wakeLoop;

    const ro = new ResizeObserver(() => {
      handleResize();
      wakeLoop();
    });
    ro.observe(container);

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    // Drag to rotate, click marker to filter, wheel to zoom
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
      if (!controlRef.current.dragging) return;
      const dx = e.clientX - controlRef.current.lastX;
      const dy = e.clientY - controlRef.current.lastY;
      controlRef.current.lastX = e.clientX;
      controlRef.current.lastY = e.clientY;
      controlRef.current.targetYaw += dx * 0.0068;
      controlRef.current.targetPitch = THREE.MathUtils.clamp(
        controlRef.current.targetPitch + dy * 0.0058,
        -1.18,
        1.18
      );
      wakeLoop();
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

      if (moved < 5 && propsRef.current.onSelectNode && pickableMarkers.length > 0) {
        const rect = domCanvas.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(pickableMarkers, false);
        const hitId = hits.find((h) => typeof h.object.userData?.nodeId === 'string')?.object
          .userData?.nodeId as string | undefined;
        if (hitId) {
          propsRef.current.onSelectNode(hitId);
        }
      }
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
    domCanvas.addEventListener('wheel', onWheel, { passive: false });

    // Initial position + render wake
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
      domCanvas.removeEventListener('wheel', onWheel);
      domCanvas.removeEventListener('webglcontextlost', handleContextLost);

      clearOverlay();
      starGeo.dispose();
      starMat.dispose();
      earthGeo.dispose();
      earthMat.dispose();
      graticuleGeo.dispose();
      graticuleMat.dispose();
      nightGeo.dispose();
      nightMat.dispose();
      cloudShadowGeo.dispose();
      cloudShadowMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      innerAtmoGeo.dispose();
      innerAtmoMat.dispose();
      outerAtmoGeo.dispose();
      outerAtmoMat.dispose();
      orbitGeo.dispose();
      orbitMat.dispose();

      satAlbedoTex.dispose();
      tacAlbedoTex.dispose();
      dmAlbedoTex.dispose();
      nightTex.dispose();
      bumpTex.dispose();
      normalTex.dispose();
      roughTex.dispose();
      cloudTex.dispose();
      envTex.dispose();

      renderer.dispose();
      if (domCanvas.parentElement === host) {
        host.removeChild(domCanvas);
      }
    };
  }, [heightPx, fullViewport, ariaLabel]);

  // Keep atmosphere, orbit ring, ripples & camera offset synced
  useEffect(() => {
    syncStyleRef.current();
    syncDataRef.current();
    syncResizeRef.current();
    requestWakeRef.current();
  }, [accentColor, monsoonRipples, surfaceStyle, nodes, arcs, cameraShiftX]);

  return (
    <div
      ref={containerRef}
      style={fullViewport ? undefined : { height: `${heightPx}px` }}
      className={`relative w-full overflow-hidden bg-transparent ${fullViewport ? 'h-full' : ''}`}
      data-testid="realistic-earth-3d"
    >
      <div ref={canvasHostRef} className="h-full w-full" />
      <div
        ref={calloutRef}
        style={{ opacity: 0, willChange: 'transform, opacity' }}
        className="pointer-events-none absolute left-0 top-0 z-10 rounded border bg-[#070E1C]/92 px-2 py-1 text-[11px] font-medium text-slate-50 shadow-sm whitespace-nowrap transition-opacity duration-150"
      />
    </div>
  );
}
