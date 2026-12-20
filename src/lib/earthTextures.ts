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
  nightLights: HTMLCanvasElement;
  bumpMap: HTMLCanvasElement;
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
 * Generates realistic photorealistic NASA Blue Marble-inspired biome colors
 * using smooth FBM-warped elliptical weights (zero hard box edges).
 */
function sampleLandBiomeRGB(
  latDeg: number,
  lonDeg: number,
  n1: number,
  n2: number,
  n3: number
): [number, number, number, number] {
  const absLat = Math.abs(latDeg);
  const warp = n3 - 0.5;

  // Smooth polar ice & Greenland glacial transition
  const antarcticaIce = smoothstep(-58, -68, latDeg + warp * 6);
  const greenlandIce = ellipseWeight(latDeg, lonDeg, 73, -42, 13, 21, warp) * 1.15;
  const arcticIce = smoothstep(69, 80, latDeg + warp * 5) * 0.72;
  const iceMix = Math.min(1, Math.max(antarcticaIce, greenlandIce, arcticIce));

  // Organic elliptical desert weights (Sahara, Arabia, Central Asia, Gobi, Outback, SW US, Atacama, Kalahari)
  const desertWeight = Math.min(
    1,
    ellipseWeight(latDeg, lonDeg, 23, 14, 11, 29, warp) * 1.18 +
      ellipseWeight(latDeg, lonDeg, 24, 46, 9, 13, warp) * 1.15 +
      ellipseWeight(latDeg, lonDeg, 39, 64, 8, 16, warp) * 0.85 +
      ellipseWeight(latDeg, lonDeg, 41, 93, 7, 17, warp) * 0.92 +
      ellipseWeight(latDeg, lonDeg, -24, 131, 8, 15, warp) * 1.05 +
      ellipseWeight(latDeg, lonDeg, 31, -110, 8, 12, warp) * 0.78 +
      ellipseWeight(latDeg, lonDeg, -23, 19, 6, 8, warp) * 0.72 +
      ellipseWeight(latDeg, lonDeg, -23, -70, 9, 4, warp) * 0.85
  );

  // Smooth lush rainforest & temperate forest gradient by latitude
  const eqFactor = Math.exp(-Math.pow(latDeg / 18, 2));
  const tempFactor = Math.exp(-Math.pow((absLat - 42) / 19, 2));
  const tundraFactor = smoothstep(54, 68, absLat + warp * 5);

  let r = 42 * eqFactor + 46 * tempFactor + 74 * tundraFactor + 14;
  let g = 86 * eqFactor + 78 * tempFactor + 80 * tundraFactor + 18;
  let b = 40 * eqFactor + 42 * tempFactor + 64 * tundraFactor + 14;

  const detail = (n1 - 0.5) * 34 + (n2 - 0.5) * 24;
  r += detail * 0.85;
  g += detail * 1.05;
  b += detail * 0.65;

  const aridMix = Math.min(1, Math.pow(desertWeight, 0.92) * (0.7 + n1 * 0.44));
  if (aridMix > 0.01) {
    const dr = 162 + n1 * 38 + (n2 - 0.5) * 24;
    const dg = 134 + n1 * 30 + (n2 - 0.5) * 18;
    const db = 92 + n2 * 24;
    r = r * (1 - aridMix) + dr * aridMix;
    g = g * (1 - aridMix) + dg * aridMix;
    b = b * (1 - aridMix) + db * aridMix;
  }

  // Major real mountain chains relief (Himalayas, Andes, Rockies, Alps)
  const himalaya = ellipseWeight(latDeg, lonDeg, 32, 85, 7, 17, warp);
  const andes =
    ellipseWeight(latDeg, lonDeg, -14, -71, 20, 4.2, warp * 0.6) +
    ellipseWeight(latDeg, lonDeg, -38, -71, 14, 3.8, warp * 0.5);
  const rockies = ellipseWeight(latDeg, lonDeg, 45, -113, 14, 9, warp);
  const alps = ellipseWeight(latDeg, lonDeg, 46.5, 10.5, 3, 7, warp * 0.4);
  const mountain = Math.min(1, himalaya * 1.2 + andes * 0.85 + rockies * 0.72 + alps * 0.65);

  let elev = 0.18 + n1 * 0.34 + n2 * 0.22 + mountain * 0.58;
  if (mountain > 0.04) {
    const mMix = Math.min(1, mountain * (0.55 + n2 * 0.55));
    const snowCap = smoothstep(0.56, 0.86, mountain * (0.65 + n2 * 0.6));
    const mr = 110 + n1 * 34 + snowCap * 112;
    const mg = 102 + n1 * 30 + snowCap * 120;
    const mb = 92 + n1 * 28 + snowCap * 132;
    r = r * (1 - mMix) + mr * mMix;
    g = g * (1 - mMix) + mg * mMix;
    b = b * (1 - mMix) + mb * mMix;
  }

  if (iceMix > 0.01) {
    const ir = 212 + n1 * 28;
    const ig = 222 + n1 * 24;
    const ib = 234 + n2 * 18;
    r = r * (1 - iceMix) + ir * iceMix;
    g = g * (1 - iceMix) + ig * iceMix;
    b = b * (1 - iceMix) + ib * iceMix;
    elev = Math.max(elev, 0.6 + iceMix * 0.22);
  }

  return [
    Math.max(0, Math.min(255, Math.round(r))),
    Math.max(0, Math.min(255, Math.round(g))),
    Math.max(0, Math.min(255, Math.round(b))),
    Math.min(1, elev),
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

function buildNightLightsCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  ctx.globalCompositeOperation = 'lighter';
  for (const city of REAL_WORLD_CITY_LIGHTS) {
    const { x, y } = equirectToMapXY(city.lat, city.lon, width, height);
    const rPx = Math.max(3, (city.radiusDeg / 360) * width * 1.45);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rPx);
    g.addColorStop(0, `rgba(255, 224, 150, ${city.intensity * 0.92})`);
    g.addColorStop(0.28, `rgba(251, 191, 96, ${city.intensity * 0.55})`);
    g.addColorStop(0.62, `rgba(217, 119, 6, ${city.intensity * 0.16})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rPx, 0, Math.PI * 2);
    ctx.fill();

    // Subtle satellite suburb speckles around each metro hub
    for (let s = 0; s < 5; s += 1) {
      const ang = hash2(Math.round(city.lat * 10 + s * 7), Math.round(city.lon * 10)) * Math.PI * 2;
      const dist = rPx * (0.28 + hash2(s * 13, Math.round(city.lon * 7)) * 0.55);
      const sx = x + Math.cos(ang) * dist;
      const sy = y + Math.sin(ang) * dist * 0.72;
      ctx.fillStyle = `rgba(255, 214, 130, ${0.42 + s * 0.06})`;
      ctx.fillRect(sx, sy, 1.4, 1.4);
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  return canvas;
}

function buildCloudsCanvas(width: number, height: number): HTMLCanvasElement {
  const w = Math.floor(width * 0.55);
  const h = Math.floor(height * 0.55);
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const d = img.data;

  for (let py = 0; py < h; py += 1) {
    const v = py / h;
    const lat = 90 - v * 180;
    const band =
      0.46 +
      0.34 * Math.exp(-Math.pow((lat - 4) / 14, 2)) +
      0.3 * Math.exp(-Math.pow((Math.abs(lat) - 48) / 16, 2));

    for (let px = 0; px < w; px += 1) {
      const u = px / w;
      const warpX = fbmPeriodic(u + 0.11, v * 1.25, 6, 3) - 0.5;
      const warpY = fbmPeriodic(u + 0.63, v * 1.15 + 0.2, 8, 3) - 0.5;
      const raw = fbmPeriodic(u + warpX * 0.11, v + warpY * 0.055, 12, 5);
      const wispy = smoothstep(0.42, 0.74, raw * band * 1.48);
      const alpha = Math.min(200, Math.round(wispy * 190));
      const idx = (py * w + px) * 4;
      d[idx] = 246;
      d[idx + 1] = 250;
      d[idx + 2] = 255;
      d[idx + 3] = alpha;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

/**
 * Generates and caches all high-resolution equirectangular PBR maps from real
 * Natural Earth 1:50m country polygons (shared by both 3D Earth and Real World Map).
 */
export function getBakedEarthTextures(): BakedEarthTextures {
  if (cachedTextures) return cachedTextures;

  const width = 1600;
  const height = 800;

  const maskCanvas = buildLandMask(width, height);
  const maskData = maskCanvas.getContext('2d')!.getImageData(0, 0, width, height).data;

  // Bake continental shelf coastal glow using a soft blurred copy of the land mask
  const shelfCanvas = createCanvas(width, height);
  const shelfCtx = shelfCanvas.getContext('2d')!;
  shelfCtx.fillStyle = '#000000';
  shelfCtx.fillRect(0, 0, width, height);
  shelfCtx.save();
  shelfCtx.filter = 'blur(9px)';
  shelfCtx.drawImage(maskCanvas, 0, 0);
  shelfCtx.restore();
  const shelfData = shelfCtx.getImageData(0, 0, width, height).data;

  const satCanvas = createCanvas(width, height);
  const satCtx = satCanvas.getContext('2d')!;
  const satImg = satCtx.createImageData(width, height);

  const tacCanvas = createCanvas(width, height);
  const tacCtx = tacCanvas.getContext('2d')!;
  const tacImg = tacCtx.createImageData(width, height);

  const bumpCanvas = createCanvas(width, height);
  const bumpCtx = bumpCanvas.getContext('2d')!;
  const bumpImg = bumpCtx.createImageData(width, height);

  const roughCanvas = createCanvas(width, height);
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(width, height);

  const satD = satImg.data;
  const tacD = tacImg.data;
  const bumpD = bumpImg.data;
  const roughD = roughImg.data;

  for (let py = 0; py < height; py += 1) {
    const v = py / height;
    const lat = 90 - v * 180;
    const absLat = Math.abs(lat);

    for (let px = 0; px < width; px += 1) {
      const u = px / width;
      const lon = u * 360 - 180;
      const idx = (py * width + px) * 4;

      const isLand = maskData[idx] > 120;
      const shelf = shelfData[idx] / 255;

      const n1 = fbmPeriodic(u, v, 14, 4);
      const n2 = fbmPeriodic(u + 0.37, v + 0.19, 28, 3);
      const n3 = fbmPeriodic(u + 0.71, v + 0.53, 8, 3);

      if (isLand) {
        const [r, g, b, elev] = sampleLandBiomeRGB(lat, lon, n1, n2, n3);
        satD[idx] = r;
        satD[idx + 1] = g;
        satD[idx + 2] = b;
        satD[idx + 3] = 255;

        // Tactical dark slate land with subtle relief shade
        const tl = 22 + elev * 22 + (n1 - 0.5) * 10;
        tacD[idx] = Math.round(tl * 0.72);
        tacD[idx + 1] = Math.round(tl * 1.15);
        tacD[idx + 2] = Math.round(tl * 1.58);
        tacD[idx + 3] = 255;

        const bumpVal = Math.min(255, Math.round(128 + elev * 124));
        bumpD[idx] = bumpVal;
        bumpD[idx + 1] = bumpVal;
        bumpD[idx + 2] = bumpVal;
        bumpD[idx + 3] = 255;

        // Matte continents (~0.84), slightly smoother polar ice (~0.56)
        const roughVal = absLat > 74 || lat < -61 ? 148 : Math.round(205 + n2 * 30);
        roughD[idx] = roughVal;
        roughD[idx + 1] = roughVal;
        roughD[idx + 2] = roughVal;
        roughD[idx + 3] = 255;
      } else {
        // Rich deep cobalt ocean bathymetry gradient to turquoise coastal shelves
        const oceanVar = fbmPeriodic(u, v, 10, 3);
        const shelfBoost = Math.pow(shelf, 1.55);
        const polarCold = absLat > 66 ? (absLat - 66) / 24 : 0;

        satD[idx] = Math.round(6 + oceanVar * 10 + shelfBoost * 32 + polarCold * 14);
        satD[idx + 1] = Math.round(25 + oceanVar * 22 + shelfBoost * 78 + polarCold * 22);
        satD[idx + 2] = Math.round(60 + oceanVar * 32 + shelfBoost * 86 + polarCold * 18);
        satD[idx + 3] = 255;

        // Tactical deep ocean
        tacD[idx] = Math.round(7 + shelfBoost * 14 + oceanVar * 4);
        tacD[idx + 1] = Math.round(16 + shelfBoost * 30 + oceanVar * 8);
        tacD[idx + 2] = Math.round(32 + shelfBoost * 46 + oceanVar * 12);
        tacD[idx + 3] = 255;

        bumpD[idx] = 24;
        bumpD[idx + 1] = 24;
        bumpD[idx + 2] = 24;
        bumpD[idx + 3] = 255;

        // Glossy ocean specular reflection (~0.27 roughness)
        roughD[idx] = 68;
        roughD[idx + 1] = 68;
        roughD[idx + 2] = 68;
        roughD[idx + 3] = 255;
      }
    }
  }

  satCtx.putImageData(satImg, 0, 0);
  tacCtx.putImageData(tacImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Subtle realistic political borders on satellite map & crisp glowing borders on tactical map
  drawBordersOnCanvas(satCtx, width, height, 'rgba(255, 255, 255, 0.16)', 0.75);
  drawBordersOnCanvas(tacCtx, width, height, 'rgba(56, 189, 248, 0.34)', 0.9);

  // Subtle coastline definition on tactical atlas
  const { countries } = getWorldAtlas();
  tacCtx.save();
  tacCtx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
  tacCtx.lineWidth = 1.05;
  tacCtx.beginPath();
  for (const c of countries) {
    traceGeometry(tacCtx, c.geometry, width, height);
  }
  tacCtx.stroke();
  tacCtx.restore();

  // Crisp subtle shoreline highlight on satellite map
  satCtx.save();
  satCtx.strokeStyle = 'rgba(186, 230, 253, 0.18)';
  satCtx.lineWidth = 0.6;
  satCtx.beginPath();
  for (const c of countries) {
    traceGeometry(satCtx, c.geometry, width, height);
  }
  satCtx.stroke();
  satCtx.restore();

  const nightLights = buildNightLightsCanvas(width, height);
  const clouds = buildCloudsCanvas(width, height);

  cachedTextures = {
    satelliteAlbedo: satCanvas,
    tacticalAlbedo: tacCanvas,
    nightLights,
    bumpMap: bumpCanvas,
    roughnessMap: roughCanvas,
    clouds,
    width,
    height,
  };
  return cachedTextures;
}

export function getAlbedoCanvasForStyle(style: EarthSurfaceStyle): HTMLCanvasElement {
  const tex = getBakedEarthTextures();
  return style === 'satellite' ? tex.satelliteAlbedo : tex.tacticalAlbedo;
}
