import { useEffect, useRef } from 'react';
import type { ParticleEffectMode } from '../lib/seasonEngine';

interface SeasonalParticleCanvasProps {
  mode: ParticleEffectMode | 'off';
  accentRgb?: string;
  isLightTheme?: boolean;
  density?: number; // 0..100
  windDrift?: number; // -100..100
  snowAccumulation?: boolean;
  clearSignal?: number;
}

interface FallingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
  swayFreq: number;
  swayAmp: number;
  depth: number;
  rot: number;
  rotSpeed: number;
  tintIdx: number;
  burst?: boolean;
  life?: number;
}

interface SplashDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  r: number;
}

interface DriftSurface {
  left: number;
  right: number;
  top: number;
  width: number;
  bins: Float32Array;
  binWidth: number;
}

const MAX_DRIFT_HEIGHT = 12;
const BIN_SIZE_PX = 8;

const PETAL_COLORS = [
  '251, 207, 232', // blush sakura
  '244, 114, 182', // rose sakura
  '153, 246, 228', // soft teal highlight
];

const LEAF_COLORS = [
  '251, 146, 60', // ember orange
  '245, 158, 11', // amber gold
  '234, 88, 12',  // deep autumn rust
];

function createParticle(
  width: number,
  height: number,
  mode: ParticleEffectMode,
  spawnAtTop: boolean
): FallingParticle {
  const depth = 0.45 + Math.random() * 0.8;
  const x = Math.random() * (width + 120) - 60;
  const y = spawnAtTop ? -Math.random() * 60 : Math.random() * height;
  const baseRot = Math.random() * Math.PI * 2;
  const baseRotSpeed = (Math.random() - 0.5) * 2.2;
  const tintIdx = Math.floor(Math.random() * 3);

  if (mode === 'rain') {
    return {
      x,
      y,
      vx: -(1.1 + depth * 0.9),
      vy: 9.5 + depth * 7.5,
      r: 0.7 + depth * 0.65,
      alpha: 0.16 + depth * 0.24,
      phase: Math.random() * Math.PI * 2,
      swayFreq: 0,
      swayAmp: 0,
      depth,
      rot: 0,
      rotSpeed: 0,
      tintIdx,
    };
  }

  if (mode === 'embers') {
    return {
      x,
      y: spawnAtTop ? height + Math.random() * 40 : Math.random() * height,
      vx: (Math.random() - 0.5) * 0.45,
      vy: -(0.35 + depth * 0.72),
      r: 0.9 + depth * 1.6,
      alpha: 0.18 + depth * 0.42,
      phase: Math.random() * Math.PI * 2,
      swayFreq: 0.8 + Math.random() * 1.4,
      swayAmp: 0.35 + Math.random() * 0.45,
      depth,
      rot: baseRot,
      rotSpeed: baseRotSpeed,
      tintIdx,
    };
  }

  if (mode === 'frost') {
    return {
      x,
      y,
      vx: (Math.random() - 0.5) * 0.25,
      vy: 0.32 + depth * 0.52,
      r: 0.7 + depth * 1.25,
      alpha: 0.14 + depth * 0.36,
      phase: Math.random() * Math.PI * 2,
      swayFreq: 0.6 + Math.random() * 1.1,
      swayAmp: 0.28 + Math.random() * 0.35,
      depth,
      rot: 0,
      rotSpeed: 0,
      tintIdx,
    };
  }

  if (mode === 'petals') {
    return {
      x,
      y,
      vx: (Math.random() - 0.5) * 0.55,
      vy: 0.55 + depth * 0.78,
      r: 2.8 + depth * 2.6,
      alpha: 0.38 + depth * 0.46,
      phase: Math.random() * Math.PI * 2,
      swayFreq: 1.0 + Math.random() * 1.2,
      swayAmp: 0.65 + Math.random() * 0.65,
      depth,
      rot: baseRot,
      rotSpeed: baseRotSpeed * 0.85,
      tintIdx,
    };
  }

  if (mode === 'leaves') {
    return {
      x,
      y,
      vx: (Math.random() - 0.5) * 0.65,
      vy: 0.72 + depth * 0.95,
      r: 3.4 + depth * 3.1,
      alpha: 0.42 + depth * 0.44,
      phase: Math.random() * Math.PI * 2,
      swayFreq: 1.15 + Math.random() * 1.1,
      swayAmp: 0.78 + Math.random() * 0.8,
      depth,
      rot: baseRot,
      rotSpeed: baseRotSpeed * 1.2,
      tintIdx,
    };
  }

  // Playable Snow mode
  return {
    x,
    y,
    vx: (Math.random() - 0.5) * 0.35,
    vy: 0.58 + depth * 1.12,
    r: 1.1 + depth * 2.1,
    alpha: 0.28 + depth * 0.58,
    phase: Math.random() * Math.PI * 2,
    swayFreq: 0.85 + Math.random() * 1.35,
    swayAmp: 0.38 + Math.random() * 0.58,
    depth,
    rot: 0,
    rotSpeed: 0,
    tintIdx,
  };
}

export function SeasonalParticleCanvas({
  mode,
  accentRgb = '56, 189, 248',
  isLightTheme = false,
  density = 75,
  windDrift = 0,
  snowAccumulation = true,
  clearSignal = 0,
}: SeasonalParticleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const surfacesRef = useRef<DriftSurface[]>([]);
  const splashesRef = useRef<SplashDrop[]>([]);
  const liveSettingsRef = useRef({ density, windDrift, snowAccumulation });
  liveSettingsRef.current = { density, windDrift, snowAccumulation };

  // Playful "Shake Off Snow" burst scatters every accumulated drift off the UI panels
  useEffect(() => {
    if (clearSignal <= 0) return;
    const splashes = splashesRef.current;
    const driftPush = (liveSettingsRef.current.windDrift / 100) * 3.2;
    for (const s of surfacesRef.current) {
      for (let b = 0; b < s.bins.length; b += 1) {
        const h = s.bins[b];
        if (h > 0.35 && splashes.length < 220) {
          const px = s.left + (b + 0.5) * s.binWidth;
          const count = h > 4 ? 2 : 1;
          for (let c = 0; c < count; c += 1) {
            splashes.push({
              x: px + (Math.random() - 0.5) * s.binWidth,
              y: s.top - h * 0.6,
              vx: driftPush + (Math.random() - 0.5) * 4.2,
              vy: -(1.6 + Math.random() * 3.1),
              alpha: 0.88,
              r: 1.4 + Math.random() * 1.9,
            });
          }
        }
      }
      s.bins.fill(0);
    }
  }, [clearSignal]);

  useEffect(() => {
    if (mode === 'off') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reducedMotion) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const maxPoolForMode =
      mode === 'snow'
        ? width < 768
          ? 90
          : 170
        : mode === 'rain'
          ? width < 768
            ? 70
            : 130
          : mode === 'petals' || mode === 'leaves'
            ? width < 768
              ? 40
              : 72
            : width < 768
              ? 50
              : 90;

    const computeTargetCount = () =>
      Math.max(0, Math.round((maxPoolForMode * Math.max(0, Math.min(100, liveSettingsRef.current.density))) / 100));

    const particles: FallingParticle[] = Array.from({ length: computeTargetCount() }, () =>
      createParticle(width, height, mode, false)
    );
    const splashes = splashesRef.current;

    const pointer = {
      x: -9999,
      y: -9999,
      vx: 0,
      vy: 0,
      down: false,
      lastMoveTs: 0,
    };

    const syncSurfaces = () => {
      const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-snow-surface]'));
      const prev = surfacesRef.current;
      const next: DriftSurface[] = [];

      for (const el of elements) {
        const rect = el.getBoundingClientRect();
        if (rect.width < 36 || rect.height < 12) continue;
        if (rect.bottom < 0 || rect.top > height) continue;
        const binCount = Math.max(4, Math.ceil(rect.width / BIN_SIZE_PX));
        const match = prev.find(
          (p) => Math.abs(p.left - rect.left) < 42 && Math.abs(p.width - rect.width) < 64
        );
        const bins = new Float32Array(binCount);
        if (match && liveSettingsRef.current.snowAccumulation) {
          const copyLen = Math.min(bins.length, match.bins.length);
          for (let i = 0; i < copyLen; i += 1) {
            bins[i] = match.bins[i];
          }
        }
        next.push({
          left: rect.left,
          right: rect.right,
          top: rect.top,
          width: rect.width,
          bins,
          binWidth: rect.width / binCount,
        });
      }
      surfacesRef.current = next;
    };

    syncSurfaces();

    const spawnBurst = (cx: number, cy: number, count: number, boost = 1) => {
      if (particles.length > maxPoolForMode + 120) {
        particles.splice(maxPoolForMode, Math.max(0, particles.length - (maxPoolForMode + 90)));
      }
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (1.1 + Math.random() * 2.8) * boost;
        const depth = 0.7 + Math.random() * 0.55;
        particles.push({
          x: cx + (Math.random() - 0.5) * 6,
          y: cy + (Math.random() - 0.5) * 6,
          vx: Math.cos(angle) * speed,
          vy:
            mode === 'embers'
              ? -Math.abs(Math.sin(angle) * speed) - 0.5
              : Math.sin(angle) * speed - 0.85,
          r: mode === 'rain' ? 1.1 : mode === 'petals' || mode === 'leaves' ? 3.2 : 1.1 + depth * 1.9,
          alpha: 0.75 + Math.random() * 0.25,
          phase: Math.random() * Math.PI * 2,
          swayFreq: 1.1 + Math.random(),
          swayAmp: 0.45,
          depth,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 3.0,
          tintIdx: Math.floor(Math.random() * 3),
          burst: true,
          life: 1.0,
        });
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      const dt = Math.max(10, Math.min(80, now - pointer.lastMoveTs));
      pointer.vx = Math.max(-24, Math.min(24, ((e.clientX - pointer.x) / dt) * 16));
      pointer.vy = Math.max(-24, Math.min(24, ((e.clientY - pointer.y) / dt) * 16));
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.lastMoveTs = now;

      if (mode === 'snow' && liveSettingsRef.current.snowAccumulation) {
        for (const s of surfacesRef.current) {
          if (
            e.clientY >= s.top - 18 &&
            e.clientY <= s.top + 18 &&
            e.clientX >= s.left - 8 &&
            e.clientX <= s.right + 8
          ) {
            const centerBin = Math.floor((e.clientX - s.left) / s.binWidth);
            for (let b = centerBin - 2; b <= centerBin + 2; b += 1) {
              if (b < 0 || b >= s.bins.length) continue;
              const removed = Math.min(s.bins[b], 1.85);
              if (removed > 0.22) {
                s.bins[b] -= removed;
                splashes.push({
                  x: s.left + (b + 0.5) * s.binWidth,
                  y: s.top - s.bins[b],
                  vx: pointer.vx * 0.25 + (Math.random() - 0.5) * 2.2,
                  vy: -Math.random() * 2.4 - 0.8,
                  alpha: 0.82,
                  r: 1.2 + Math.random() * 1.4,
                });
              }
            }
          }
        }
      }

      if (pointer.down && mode !== 'rain') {
        spawnBurst(e.clientX, e.clientY, 2, 0.55);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pointer.down = true;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      const target = e.target as HTMLElement | null;
      const isInteractive = target?.closest?.('button, a, input, select, textarea, [role="tab"]');
      if (!isInteractive) {
        spawnBurst(e.clientX, e.clientY, mode === 'snow' ? 16 : 9, mode === 'snow' ? 1.05 : 0.8);
      }
    };

    const onPointerUp = () => {
      pointer.down = false;
    };

    const onPointerLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
      pointer.down = false;
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });

    let frameId = 0;
    let lastSurfaceSync = performance.now();
    let clock = 0;
    let lastFrame = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastFrame) / 1000));
      lastFrame = now;
      clock += dt;

      if (now - lastSurfaceSync > 420) {
        syncSurfaces();
        lastSurfaceSync = now;
      }

      // Live density adjustment without restarting the canvas loop
      const targetCount = computeTargetCount();
      let ambientCount = 0;
      for (let i = 0; i < particles.length; i += 1) {
        if (!particles[i].burst) ambientCount += 1;
      }
      if (ambientCount < targetCount) {
        const add = Math.min(6, targetCount - ambientCount);
        for (let i = 0; i < add; i += 1) {
          particles.push(createParticle(width, height, mode, true));
        }
      } else if (ambientCount > targetCount) {
        let toRemove = ambientCount - targetCount;
        for (let i = particles.length - 1; i >= 0 && toRemove > 0; i -= 1) {
          if (!particles[i].burst) {
            particles.splice(i, 1);
            toRemove -= 1;
          }
        }
      }

      const windNormalized = Math.max(-1, Math.min(1, liveSettingsRef.current.windDrift / 100));
      const windVx =
        mode === 'rain' ? windNormalized * 6.5 : windNormalized * 2.85;
      const wakeMultiplier = 1 + Math.abs(windNormalized) * 0.55;
      const accumOn = liveSettingsRef.current.snowAccumulation;

      pointer.vx *= 0.88;
      pointer.vy *= 0.88;

      ctx.clearRect(0, 0, width, height);

      const snowColor = isLightTheme ? '148, 197, 232' : '226, 242, 255';
      const surfaces = surfacesRef.current;

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.phase += dt * p.swayFreq;
        p.rot += dt * p.rotSpeed;

        if (mode !== 'rain') {
          p.x += (p.vx + windVx * p.depth + Math.sin(p.phase) * p.swayAmp) * (dt * 60);
          p.y += p.vy * (dt * 60);
        } else {
          p.x += (p.vx + windVx * p.depth) * (dt * 60);
          p.y += p.vy * (dt * 60);
        }

        // Aerodynamic cursor wake repulsion (amplified by wind drift)
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const distSq = dx * dx + dy * dy;
        const influenceRadius = (mode === 'snow' ? 115 : 88) * wakeMultiplier;
        if (distSq < influenceRadius * influenceRadius && distSq > 4) {
          const dist = Math.sqrt(distSq);
          const force =
            (1 - dist / influenceRadius) * (mode === 'snow' ? 0.58 : 0.3) * wakeMultiplier;
          p.vx += ((dx / dist) * force + pointer.vx * 0.02) * (dt * 60);
          p.vy += ((dy / dist) * force * 0.45 + pointer.vy * 0.014) * (dt * 60);
        }

        if (p.burst) {
          p.life = (p.life ?? 1) - dt * 0.34;
          p.vx *= 0.96;
          if (mode !== 'embers') {
            p.vy = Math.min(2.8, p.vy + dt * 2.2);
          }
          if ((p.life ?? 0) <= 0 || p.y > height + 30 || p.y < -60) {
            particles.splice(i, 1);
            continue;
          }
        } else {
          p.vx *= 0.985;
          if (mode === 'snow') {
            const targetVy = 0.58 + p.depth * 1.12;
            p.vy += (targetVy - p.vy) * 0.04;
          } else if (mode === 'frost') {
            const targetVy = 0.32 + p.depth * 0.52;
            p.vy += (targetVy - p.vy) * 0.04;
          } else if (mode === 'embers') {
            const targetVy = -(0.35 + p.depth * 0.72);
            p.vy += (targetVy - p.vy) * 0.04;
          } else if (mode === 'petals') {
            const targetVy = 0.55 + p.depth * 0.78;
            p.vy += (targetVy - p.vy) * 0.04;
          } else if (mode === 'leaves') {
            const targetVy = 0.72 + p.depth * 0.95;
            p.vy += (targetVy - p.vy) * 0.04;
          }
        }

        // Surface interaction (snow accumulation or monsoon rain splash)
        if (((mode === 'snow' && accumOn) || mode === 'rain') && p.vy > 0) {
          let hit = false;
          for (let sIdx = 0; sIdx < surfaces.length; sIdx += 1) {
            const s = surfaces[sIdx];
            if (p.x >= s.left && p.x <= s.right && p.y >= s.top - 4 && p.y <= s.top + 10) {
              const bin = Math.min(
                s.bins.length - 1,
                Math.max(0, Math.floor((p.x - s.left) / s.binWidth))
              );
              if (mode === 'snow') {
                if (s.bins[bin] < MAX_DRIFT_HEIGHT) {
                  s.bins[bin] = Math.min(MAX_DRIFT_HEIGHT, s.bins[bin] + 0.36 * p.depth);
                  if (bin > 0) {
                    s.bins[bin - 1] = Math.min(MAX_DRIFT_HEIGHT, s.bins[bin - 1] + 0.14 * p.depth);
                  }
                  if (bin < s.bins.length - 1) {
                    s.bins[bin + 1] = Math.min(MAX_DRIFT_HEIGHT, s.bins[bin + 1] + 0.14 * p.depth);
                  }
                }
              } else if (Math.random() < 0.45 && splashes.length < 75) {
                splashes.push({
                  x: p.x,
                  y: s.top,
                  vx: (Math.random() - 0.5) * 2.1 + windNormalized * 0.8,
                  vy: -(0.9 + Math.random() * 1.4),
                  alpha: 0.65,
                  r: 1.0,
                });
              }
              hit = true;
              break;
            }
          }
          if (hit) {
            if (p.burst) {
              particles.splice(i, 1);
            } else {
              Object.assign(p, createParticle(width, height, mode, true));
            }
            continue;
          }
        }

        // Wrap non-burst particles
        if (!p.burst) {
          if (mode === 'embers') {
            if (p.y < -30) Object.assign(p, createParticle(width, height, mode, true));
          } else if (p.y > height + 30) {
            Object.assign(p, createParticle(width, height, mode, true));
          }
          if (p.x < -70) p.x = width + 50;
          else if (p.x > width + 70) p.x = -50;
        }

        const alpha = p.burst ? p.alpha * Math.max(0, p.life ?? 0) : p.alpha;

        if (mode === 'rain') {
          const rx = p.vx + windVx * p.depth;
          ctx.beginPath();
          ctx.strokeStyle = `rgba(${accentRgb}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = p.r;
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - rx * 2.2, p.y - p.vy * 1.35);
          ctx.stroke();
        } else if (mode === 'embers') {
          const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.1);
          glow.addColorStop(0, `rgba(255, 240, 195, ${(alpha * 0.95).toFixed(3)})`);
          glow.addColorStop(0.35, `rgba(${accentRgb}, ${(alpha * 0.65).toFixed(3)})`);
          glow.addColorStop(1, `rgba(${accentRgb}, 0)`);
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 3.1, 0, Math.PI * 2);
          ctx.fill();
        } else if (mode === 'frost') {
          const twinkle = 0.72 + Math.sin(clock * 2.1 + p.phase) * 0.28;
          ctx.fillStyle = `rgba(${accentRgb}, ${(alpha * twinkle).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (mode === 'petals') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          const color = PETAL_COLORS[p.tintIdx % PETAL_COLORS.length];
          ctx.fillStyle = `rgba(${color}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r * 1.3, p.r * 0.72, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (mode === 'leaves') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          const color = LEAF_COLORS[p.tintIdx % LEAF_COLORS.length];
          ctx.fillStyle = `rgba(${color}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(0, -p.r * 1.25);
          ctx.quadraticCurveTo(p.r * 1.1, 0, 0, p.r * 1.25);
          ctx.quadraticCurveTo(-p.r * 1.1, 0, 0, -p.r * 1.25);
          ctx.fill();
          ctx.restore();
        } else {
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.2);
          grad.addColorStop(0, `rgba(${snowColor}, ${alpha.toFixed(3)})`);
          grad.addColorStop(0.48, `rgba(${accentRgb}, ${(alpha * 0.34).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${snowColor}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw organic accumulated snowdrifts along top edges of [data-snow-surface] elements
      if (mode === 'snow' && accumOn) {
        for (const s of surfaces) {
          let hasSnow = false;
          for (let b = 0; b < s.bins.length; b += 1) {
            if (s.bins[b] > 0.25) {
              hasSnow = true;
              break;
            }
          }
          if (!hasSnow) continue;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(s.left + 6, s.top + 1);
          for (let b = 0; b < s.bins.length; b += 1) {
            const h = s.bins[b];
            const px = s.left + (b + 0.5) * s.binWidth;
            const py = s.top - h;
            if (b === 0) {
              ctx.lineTo(px, py);
            } else {
              const prevX = s.left + (b - 0.5) * s.binWidth;
              const prevY = s.top - s.bins[b - 1];
              const cx = (prevX + px) * 0.5;
              ctx.quadraticCurveTo(prevX, prevY, cx, (prevY + py) * 0.5);
            }
          }
          ctx.lineTo(s.right - 6, s.top + 1);
          ctx.closePath();

          const grad = ctx.createLinearGradient(0, s.top - MAX_DRIFT_HEIGHT, 0, s.top + 1);
          if (isLightTheme) {
            grad.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
            grad.addColorStop(1, 'rgba(186, 230, 253, 0.72)');
          } else {
            grad.addColorStop(0, 'rgba(241, 248, 255, 0.92)');
            grad.addColorStop(0.55, 'rgba(204, 232, 255, 0.78)');
            grad.addColorStop(1, `rgba(${accentRgb}, 0.28)`);
          }
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.restore();
        }
      }

      // Draw brushed snow puffs / shake-off bursts / rain splashes
      for (let i = splashes.length - 1; i >= 0; i -= 1) {
        const sp = splashes[i];
        sp.x += (sp.vx + windNormalized * 0.45) * (dt * 60);
        sp.y += sp.vy * (dt * 60);
        sp.vy += 0.14 * (dt * 60);
        sp.alpha -= dt * (mode === 'rain' ? 2.4 : 1.15);
        if (sp.alpha <= 0) {
          splashes.splice(i, 1);
          continue;
        }
        ctx.fillStyle =
          mode === 'rain'
            ? `rgba(${accentRgb}, ${sp.alpha.toFixed(3)})`
            : `rgba(${snowColor}, ${sp.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }

      frameId = window.requestAnimationFrame(loop);
    };

    frameId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [mode, accentRgb, isLightTheme]);

  if (mode === 'off') return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 h-full w-full"
    />
  );
}
