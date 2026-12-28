import type { Polygon, MultiPolygon, Position } from 'geojson';
import { getWorldAtlas } from './worldAtlas';
import {
  equirectToMapXY,
  REAL_WORLD_CITY_LIGHTS,
  type EarthSurfaceStyle,
} from './worldGeoMath';

export interface BakedEarthTextures {
  satelliteAlbedo: HTMLCanvasElement;
  tacticalAlbedo: HTMLCanvasElement;
  darkMatterAlbedo: HTMLCanvasElement;
  nightLights: HTMLCanvasElement;
  bumpMap: HTMLCanvasElement;
  normalMap: HTMLCanvasElement;
  roughnessMap: HTMLCanvasElement;
  clouds: HTMLCanvasElement;
  width: number;
  height: number;
}

let cachedTextures: BakedEarthTextures | null = null;

// Deterministic fast value noise for biome, terrain relief, and cloud synthesis
function hash2(ix: number, iy: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

// Tileable horizontal value noise so equirectangular seam at ±180° is invisible
function smoothNoisePeriodic(x: number, y: number, periodX: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const x0 = ((xi % periodX) + periodX) % periodX;
  const x1 = (x0 + 1) % periodX;

  const a = hash2(x0, yi);
  const b = hash2(x1, yi);
  const c = hash2(x0, yi + 1);
  const d = hash2(x1, yi + 1);

  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbmPeriodic(u: number, v: number, baseFreqX: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let fx = baseFreqX;
  let fy = baseFreqX * 0.5;
  for (let i = 0; i < octaves; i += 1) {
    sum += amp * smoothNoisePeriodic(u * fx, v * fy, fx);
    norm += amp;
    amp *= 0.5;
    fx *= 2;
    fy *= 2;
  }
  return sum / norm;
}

function traceRing(
  ctx: CanvasRenderingContext2D,
  ring: Position[],
  width: number,
  height: number
) {
  let prevLon = ring[0][0];
  let started = false;
  for (let i = 0; i < ring.length; i += 1) {
    const lon = ring[i][0];
    const lat = ring[i][1];
    const { x, y } = equirectToMapXY(lat, lon, width, height);
    if (!started || Math.abs(lon - prevLon) > 180) {
      ctx.moveTo(x, y);
      started = true;
    } else {
      ctx.lineTo(x, y);
    }
    prevLon = lon;
  }
  ctx.closePath();
}

function traceGeometry(
  ctx: CanvasRenderingContext2D,
  geom: Polygon | MultiPolygon,
  width: number,
  height: number
) {
  if (geom.type === 'Polygon') {
    for (const ring of geom.coordinates) traceRing(ctx, ring, width, height);
  } else {
    for (const poly of geom.coordinates) {
      for (const ring of poly) traceRing(ctx, ring, width, height);
    }
  }
}

function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/**
 * Draws a crisp Natural Earth land mask (white = land, black = ocean).
 */
function buildLandMask(width: number, height: number): HTMLCanvasElement {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  const { countries } = getWorldAtlas();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (const country of countries) {
    traceGeometry(ctx, country.geometry, width, height);
  }
  ctx.fill('evenodd');
  return canvas;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0 || 1)));
  return t * t * (3 - 2 * t);
}

function ellipseWeight(
  lat: number,
  lon: number,
  cLat: number,
  cLon: number,
  rLat: number,
  rLon: number,
  warp: number
): number {
  const dy = (lat - cLat + warp * 8) / rLat;
  const dx = (lon - cLon + warp * 12) / rLon;
  const d2 = dx * dx + dy * dy;
  if (d2 > 4.2) return 0;
  return Math.exp(-d2 * 1.15);
}

/**
 * Generates NASA Blue Marble-inspired biome colors with realistic boreal/tropical/desert/alpine bands
 * using smooth FBM-warped elliptical weights (zero hard box edges).
 */
function sampleLandBiomeRGB(
  latDeg: number,
  lonDeg: number,
  n1: number,
  n2: number,
  n3: number
): [number, number, number, number, number] {
  const absLat = Math.abs(latDeg);
  const warp = n3 - 0.5;

  // Polar ice sheets (Antarctica, Greenland, high Arctic tundra cap)
  const antarcticaIce = smoothstep(-57, -67, latDeg + warp * 6);
  const greenlandIce = ellipseWeight(latDeg, lonDeg, 73, -42, 13, 21, warp) * 1.18;
  const arcticIce = smoothstep(70, 81, latDeg + warp * 5) * 0.78;
  const iceMix = Math.min(1, Math.max(antarcticaIce, greenlandIce, arcticIce));

  // Major arid belts & deserts
  const desertWeight = Math.min(
    1,
    ellipseWeight(latDeg, lonDeg, 23, 14, 11, 29, warp) * 1.2 + // Sahara
      ellipseWeight(latDeg, lonDeg, 24, 46, 9, 13, warp) * 1.18 + // Arabia
      ellipseWeight(latDeg, lonDeg, 39, 64, 8, 16, warp) * 0.88 + // Central Asia
      ellipseWeight(latDeg, lonDeg, 41, 93, 7, 17, warp) * 0.94 + // Gobi/Taklamakan
      ellipseWeight(latDeg, lonDeg, -24, 131, 8, 15, warp) * 1.08 + // Outback
      ellipseWeight(latDeg, lonDeg, 31, -110, 8, 12, warp) * 0.8 + // Mojave/Sonoran
      ellipseWeight(latDeg, lonDeg, -23, 19, 6, 8, warp) * 0.76 + // Kalahari/Namib
      ellipseWeight(latDeg, lonDeg, -23, -70, 9, 4, warp) * 0.88 // Atacama
  );

  // Tropical rainforests, savannas, temperate forests, boreal taiga, and tundra
  const eqFactor = Math.exp(-Math.pow(latDeg / 16, 2));
  const savannaFactor = Math.exp(-Math.pow((absLat - 20) / 9, 2)) * 0.45;
  const tempFactor = Math.exp(-Math.pow((absLat - 41) / 18, 2));
  const taigaFactor = Math.exp(-Math.pow((absLat - 59) / 10, 2));
  const tundraFactor = smoothstep(58, 71, absLat + warp * 5);

  let r =
    26 * eqFactor +
    78 * savannaFactor +
    46 * tempFactor +
    36 * taigaFactor +
    82 * tundraFactor +
    12;
  let g =
    78 * eqFactor +
    86 * savannaFactor +
    78 * tempFactor +
    58 * taigaFactor +
    84 * tundraFactor +
    16;
  let b =
    30 * eqFactor +
    40 * savannaFactor +
    38 * tempFactor +
    36 * taigaFactor +
    68 * tundraFactor +
    12;

  const detail = (n1 - 0.5) * 34 + (n2 - 0.5) * 26;
  r += detail * 0.8;
  g += detail * 1.02;
  b += detail * 0.62;

  // Blend desert ochres & terracotta (redder in Australian Outback)
  const aridMix = Math.min(1, Math.pow(desertWeight, 0.9) * (0.68 + n1 * 0.46));
  if (aridMix > 0.01) {
    const outbackTint = ellipseWeight(latDeg, lonDeg, -24, 131, 9, 17, warp);
    const dr = 168 + outbackTint * 24 + n1 * 34 + (n2 - 0.5) * 22;
    const dg = 136 - outbackTint * 16 + n1 * 26 + (n2 - 0.5) * 18;
    const db = 92 - outbackTint * 14 + n2 * 22;
    r = r * (1 - aridMix) + dr * aridMix;
    g = g * (1 - aridMix) + dg * aridMix;
    b = b * (1 - aridMix) + db * aridMix;
  }

  // Real major mountain ranges (Himalayas/Tibet, Andes, Rockies, Alps, East African Rift)
  const himalaya = ellipseWeight(latDeg, lonDeg, 32, 85, 7, 17, warp);
  const andes =
    ellipseWeight(latDeg, lonDeg, -14, -71, 18, 3.2, warp * 0.7) * 0.85 +
    ellipseWeight(latDeg, lonDeg, -38, -71, 13, 3.0, warp * 0.6) * 0.85;
  const rockies = ellipseWeight(latDeg, lonDeg, 45, -113, 14, 9, warp);
  const alps = ellipseWeight(latDeg, lonDeg, 46.5, 10.5, 3, 7, warp * 0.4);
  const eastAfrica = ellipseWeight(latDeg, lonDeg, 8, 39, 6, 4.5, warp * 0.5);
  const mountain = Math.min(
    1,
    himalaya * 1.15 + andes * 0.72 + rockies * 0.72 + alps * 0.68 + eastAfrica * 0.5
  );

  let elev = 0.16 + n1 * 0.3 + n2 * 0.24 + mountain * 0.62;
  if (mountain > 0.04) {
    const mMix = Math.min(1, mountain * (0.58 + n2 * 0.5));
    const snowCap = smoothstep(0.66, 0.94, mountain * (0.55 + n2 * 0.52 + n3 * 0.22));
    const mr = 102 + n1 * 32 + snowCap * 108;
    const mg = 94 + n1 * 28 + snowCap * 114;
    const mb = 84 + n1 * 26 + snowCap * 124;
    r = r * (1 - mMix) + mr * mMix;
    g = g * (1 - mMix) + mg * mMix;
    b = b * (1 - mMix) + mb * mMix;
  }

  if (iceMix > 0.01) {
    const ir = 218 + n1 * 26;
    const ig = 228 + n1 * 22;
    const ib = 240 + n2 * 15;
    r = r * (1 - iceMix) + ir * iceMix;
    g = g * (1 - iceMix) + ig * iceMix;
    b = b * (1 - iceMix) + ib * iceMix;
    elev = Math.max(elev, 0.62 + iceMix * 0.22);
  }

  return [
    Math.max(0, Math.min(255, Math.round(r))),
    Math.max(0, Math.min(255, Math.round(g))),
    Math.max(0, Math.min(255, Math.round(b))),
    Math.min(1, elev),
    iceMix,
  ];
}

function drawBordersOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  strokeStyle: string,
  lineWidth: number
) {
  const { borders } = getWorldAtlas();
  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const line of borders.coordinates) {
    if (line.length < 2) continue;
    let prevLon = line[0][0];
    const start = equirectToMapXY(line[0][1], line[0][0], width, height);
    ctx.moveTo(start.x, start.y);
    for (let i = 1; i < line.length; i += 1) {
      const lon = line[i][0];
      const lat = line[i][1];
      const pt = equirectToMapXY(lat, lon, width, height);
      if (Math.abs(lon - prevLon) > 180) {
        ctx.moveTo(pt.x, pt.y);
      } else {
        ctx.lineTo(pt.x, pt.y);
      }
      prevLon = lon;
    }
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * Generates warm golden night-side city lights masked strictly to real land polygons
 * so coastal glows never spill awkwardly across open ocean.
 */
function buildNightLightsCanvas(
  width: number,
  height: number,
  maskCanvas: HTMLCanvasElement
): HTMLCanvasElement {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  ctx.globalCompositeOperation = 'lighter';
  for (const city of REAL_WORLD_CITY_LIGHTS) {
    const { x, y } = equirectToMapXY(city.lat, city.lon, width, height);
    const rPx = Math.max(3.5, (city.radiusDeg / 360) * width * 1.48);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rPx);
    g.addColorStop(0, `rgba(255, 228, 160, ${city.intensity * 0.96})`);
    g.addColorStop(0.24, `rgba(251, 191, 96, ${city.intensity * 0.56})`);
    g.addColorStop(0.58, `rgba(217, 119, 6, ${city.intensity * 0.16})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rPx, 0, Math.PI * 2);
    ctx.fill();

    // Fine satellite suburb and highway speckles radiating around major metro centers
    const speckleCount = 8;
    for (let s = 0; s < speckleCount; s += 1) {
      const ang = hash2(Math.round(city.lat * 10 + s * 11), Math.round(city.lon * 10 + s)) * Math.PI * 2;
      const dist = rPx * (0.22 + hash2(s * 17, Math.round(city.lon * 9)) * 0.62);
      const sx = x + Math.cos(ang) * dist;
      const sy = y + Math.sin(ang) * dist * 0.72;
      ctx.fillStyle = `rgba(255, 214, 130, ${0.38 + (s % 4) * 0.11})`;
      ctx.fillRect(sx, sy, 1.5, 1.5);
    }
  }

  // Mask city lights tightly to continents using multiply blend against land mask
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(maskCanvas, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  return canvas;
}

/**
 * Generates a realistic cloud deck with ITCZ equatorial bands, mid-latitude cyclone swirls,
 * and wide wispy feathering so cloud edges look soft from orbit.
 */
function buildCloudsCanvas(width: number, height: number): HTMLCanvasElement {
  const w = Math.floor(width * 0.5);
  const h = Math.floor(height * 0.5);
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const d = img.data;

  for (let py = 0; py < h; py += 1) {
    const v = py / h;
    const lat = 90 - v * 180;
    const itcz = Math.exp(-Math.pow((lat - 5) / 13, 2)) * 0.36;
    const stormTracks = Math.exp(-Math.pow((Math.abs(lat) - 48) / 15, 2)) * 0.34;
    const subtropicalClear = Math.exp(-Math.pow((Math.abs(lat) - 24) / 10, 2)) * 0.14;
    const band = Math.max(0.28, 0.46 + itcz + stormTracks - subtropicalClear);
    const coriolisShift = Math.sin((lat * Math.PI) / 180) * 0.08;

    for (let px = 0; px < w; px += 1) {
      const u = px / w;
      const warpX = fbmPeriodic(u + 0.13 + coriolisShift, v * 1.25, 6, 3) - 0.5;
      const warpY = fbmPeriodic(u + 0.67, v * 1.15 + 0.21, 8, 3) - 0.5;
      const raw = fbmPeriodic(u + warpX * 0.13, v + warpY * 0.06, 12, 4);
      const wispy = smoothstep(0.44, 0.78, raw * band * 1.52);
      const alpha = Math.min(198, Math.round(wispy * 198));
      const idx = (py * w + px) * 4;
      d[idx] = 247;
      d[idx + 1] = 250;
      d[idx + 2] = 255;
      d[idx + 3] = alpha;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * Generates a Sobel tangent-space normal map from the elevation buffer so mountain chains
 * and coastlines catch sharp orbital sunlight relief without heavy geometry tessellation.
 */
function buildNormalMapFromElevation(
  elevBuf: Uint8Array,
  width: number,
  height: number,
  strength = 2.6
): HTMLCanvasElement {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(width, height);
  const out = img.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % width) + width) % width;
    const cy = Math.max(0, Math.min(height - 1, y));
    return elevBuf[cy * width + wx] / 255;
  };

  for (let py = 0; py < height; py += 1) {
    for (let px = 0; px < width; px += 1) {
      const tl = sample(px - 1, py - 1);
      const t = sample(px, py - 1);
      const tr = sample(px + 1, py - 1);
      const l = sample(px - 1, py);
      const r = sample(px + 1, py);
      const bl = sample(px - 1, py + 1);
      const b = sample(px, py + 1);
      const br = sample(px + 1, py + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const idx = (py * width + px) * 4;
      out[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * Generates and caches high-resolution 2048x1024 equirectangular PBR maps from real
 * Natural Earth 1:50m country polygons (shared by both 3D Earth and Real World Map).
 */
export function getBakedEarthTextures(): BakedEarthTextures {
  if (cachedTextures) return cachedTextures;

  const width = 2048;
  const height = 1024;

  const maskCanvas = buildLandMask(width, height);
  const maskData = maskCanvas.getContext('2d')!.getImageData(0, 0, width, height).data;

  // Bake continental shelf coastal glow using a soft blurred copy of the land mask
  const shelfCanvas = createCanvas(width, height);
  const shelfCtx = shelfCanvas.getContext('2d')!;
  shelfCtx.fillStyle = '#000000';
  shelfCtx.fillRect(0, 0, width, height);
  shelfCtx.save();
  shelfCtx.filter = 'blur(11px)';
  shelfCtx.drawImage(maskCanvas, 0, 0);
  shelfCtx.restore();
  const shelfData = shelfCtx.getImageData(0, 0, width, height).data;

  const satCanvas = createCanvas(width, height);
  const satCtx = satCanvas.getContext('2d')!;
  const satImg = satCtx.createImageData(width, height);

  const tacCanvas = createCanvas(width, height);
  const tacCtx = tacCanvas.getContext('2d')!;
  const tacImg = tacCtx.createImageData(width, height);

  const dmCanvas = createCanvas(width, height);
  const dmCtx = dmCanvas.getContext('2d')!;
  const dmImg = dmCtx.createImageData(width, height);

  const bumpCanvas = createCanvas(width, height);
  const bumpCtx = bumpCanvas.getContext('2d')!;
  const bumpImg = bumpCtx.createImageData(width, height);

  const roughCanvas = createCanvas(width, height);
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(width, height);

  const elevBuf = new Uint8Array(width * height);
  const satD = satImg.data;
  const tacD = tacImg.data;
  const dmD = dmImg.data;
  const bumpD = bumpImg.data;
  const roughD = roughImg.data;

  for (let py = 0; py < height; py += 1) {
    const v = py / height;
    const lat = 90 - v * 180;
    const absLat = Math.abs(lat);
    const polarCold = absLat > 65 ? (absLat - 65) / 25 : 0;

    for (let px = 0; px < width; px += 1) {
      const u = px / width;
      const lon = u * 360 - 180;
      const pIdx = py * width + px;
      const idx = pIdx * 4;

      const isLand = maskData[idx] > 120;
      const shelf = shelfData[idx] / 255;

      if (isLand) {
        const n1 = fbmPeriodic(u, v, 14, 4);
        const n2 = fbmPeriodic(u + 0.37, v + 0.19, 28, 3);
        const n3 = fbmPeriodic(u + 0.71, v + 0.53, 8, 3);
        const [r, g, b, elev, iceMix] = sampleLandBiomeRGB(lat, lon, n1, n2, n3);
        satD[idx] = r;
        satD[idx + 1] = g;
        satD[idx + 2] = b;
        satD[idx + 3] = 255;

        // Tactical dark slate land with subtle relief shade
        const tl = 22 + elev * 24 + (n1 - 0.5) * 10;
        tacD[idx] = Math.round(tl * 0.7);
        tacD[idx + 1] = Math.round(tl * 1.15);
        tacD[idx + 2] = Math.round(tl * 1.6);
        tacD[idx + 3] = 255;

        // Dark-Matter Obsidian Continent Fill (#0D1524 -> #162238 subtle topography)
        const dml = 13 + elev * 15 + (n1 - 0.5) * 6;
        dmD[idx] = Math.round(dml * 0.85);
        dmD[idx + 1] = Math.round(dml * 1.18);
        dmD[idx + 2] = Math.round(dml * 1.75);
        dmD[idx + 3] = 255;

        const bumpVal = Math.min(255, Math.round(126 + elev * 129));
        elevBuf[pIdx] = bumpVal;
        bumpD[idx] = bumpVal;
        bumpD[idx + 1] = bumpVal;
        bumpD[idx + 2] = bumpVal;
        bumpD[idx + 3] = 255;

        // Matte continents (~0.84–0.94), slightly smoother polar ice (~0.58)
        const roughVal = Math.round((214 + n2 * 24) * (1 - iceMix) + 150 * iceMix);
        roughD[idx] = roughVal;
        roughD[idx + 1] = roughVal;
        roughD[idx + 2] = roughVal;
        roughD[idx + 3] = 255;
      } else {
        // Fast single-pass ocean bathymetry + turquoise coastal shelves
        const oceanVar = fbmPeriodic(u, v, 10, 3);
        const ridge = Math.pow(fbmPeriodic(u + 0.21, v + 0.44, 18, 2), 2);
        const shelfBoost = Math.pow(shelf, 1.55);

        satD[idx] = Math.min(255, Math.round(5 + oceanVar * 9 + ridge * 5 + shelfBoost * 28 + polarCold * 18));
        satD[idx + 1] = Math.min(255, Math.round(22 + oceanVar * 20 + ridge * 10 + shelfBoost * 82 + polarCold * 24));
        satD[idx + 2] = Math.min(255, Math.round(56 + oceanVar * 32 + ridge * 14 + shelfBoost * 88 + polarCold * 20));
        satD[idx + 3] = 255;

        tacD[idx] = Math.round(6 + shelfBoost * 15 + oceanVar * 4);
        tacD[idx + 1] = Math.round(15 + shelfBoost * 32 + oceanVar * 8);
        tacD[idx + 2] = Math.round(30 + shelfBoost * 48 + oceanVar * 12);
        tacD[idx + 3] = 255;

        // Dark-Matter void ocean (#040710) with ultra-subtle cyan continental shelf rim
        dmD[idx] = Math.round(4 + shelfBoost * 7 + oceanVar * 2);
        dmD[idx + 1] = Math.round(7 + shelfBoost * 24 + oceanVar * 4);
        dmD[idx + 2] = Math.round(15 + shelfBoost * 34 + oceanVar * 7);
        dmD[idx + 3] = 255;

        elevBuf[pIdx] = Math.round(18 + shelfBoost * 24);
        bumpD[idx] = 20;
        bumpD[idx + 1] = 20;
        bumpD[idx + 2] = 20;
        bumpD[idx + 3] = 255;

        // Soft diffused ocean specular shimmer (no harsh circular hotspot glare)
        const oceanRough = Math.min(200, Math.round(96 + polarCold * 66));
        roughD[idx] = oceanRough;
        roughD[idx + 1] = oceanRough;
        roughD[idx + 2] = oceanRough;
        roughD[idx + 3] = 255;
      }
    }
  }

  satCtx.putImageData(satImg, 0, 0);
  tacCtx.putImageData(tacImg, 0, 0);
  dmCtx.putImageData(dmImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Subtle borders on satellite, tactical cyan & dark-matter luminous cyan shorelines
  drawBordersOnCanvas(satCtx, width, height, 'rgba(255, 255, 255, 0.14)', 0.8);
  drawBordersOnCanvas(tacCtx, width, height, 'rgba(56, 189, 248, 0.34)', 0.95);
  drawBordersOnCanvas(dmCtx, width, height, 'rgba(34, 211, 238, 0.24)', 0.8);

  const { countries } = getWorldAtlas();
  tacCtx.save();
  tacCtx.strokeStyle = 'rgba(56, 189, 248, 0.68)';
  tacCtx.lineWidth = 1.1;
  tacCtx.beginPath();
  for (const c of countries) {
    traceGeometry(tacCtx, c.geometry, width, height);
  }
  tacCtx.stroke();
  tacCtx.restore();

  dmCtx.save();
  dmCtx.strokeStyle = 'rgba(34, 211, 238, 0.56)';
  dmCtx.lineWidth = 1.05;
  dmCtx.beginPath();
  for (const c of countries) {
    traceGeometry(dmCtx, c.geometry, width, height);
  }
  dmCtx.stroke();
  dmCtx.restore();

  satCtx.save();
  satCtx.strokeStyle = 'rgba(186, 230, 253, 0.16)';
  satCtx.lineWidth = 0.65;
  satCtx.beginPath();
  for (const c of countries) {
    traceGeometry(satCtx, c.geometry, width, height);
  }
  satCtx.stroke();
  satCtx.restore();

  const normalMap = buildNormalMapFromElevation(elevBuf, width, height, 2.8);
  const nightLights = buildNightLightsCanvas(width, height, maskCanvas);
  const clouds = buildCloudsCanvas(width, height);

  cachedTextures = {
    satelliteAlbedo: satCanvas,
    tacticalAlbedo: tacCanvas,
    darkMatterAlbedo: dmCanvas,
    nightLights,
    bumpMap: bumpCanvas,
    normalMap,
    roughnessMap: roughCanvas,
    clouds,
    width,
    height,
  };
  return cachedTextures;
}

export function getAlbedoCanvasForStyle(style: EarthSurfaceStyle): HTMLCanvasElement {
  const tex = getBakedEarthTextures();
  if (style === 'satellite') return tex.satelliteAlbedo;
  if (style === 'darkmatter') return tex.darkMatterAlbedo;
  return tex.tacticalAlbedo;
}
