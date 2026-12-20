import React, { useEffect, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { getAlbedoCanvasForStyle } from '../lib/earthTextures';
import { findCountryAtLatLon } from '../lib/worldAtlas';
import {
  equirectToMapXY,
  mapXYToLatLon,
  sampleGreatCircleLatLon,
  splitAntimeridianSegments,
  WORLD_CONTINENT_LABELS,
  WORLD_OCEAN_LABELS,
  type EarthSurfaceStyle,
} from '../lib/worldGeoMath';
import type { GlobeArcLink, GlobeNodeMarker } from './RealisticEarth3D';

interface RealWorldMap2DProps {
  nodes: GlobeNodeMarker[];
  arcs: GlobeArcLink[];
  surfaceStyle: EarthSurfaceStyle;
  animate: boolean;
  heightPx: number;
  focusTarget?: { lat: number; lon: number; key: string } | null;
  calloutText?: string | null;
  calloutLatLon?: { lat: number; lon: number } | null;
  calloutAccent?: string;
  onSelectNode?: (id: string) => void;
  ariaLabel: string;
  zoomInLabel?: string;
  zoomOutLabel?: string;
  resetLabel?: string;
}

export function RealWorldMap2D({
  nodes,
  arcs,
  surfaceStyle,
  animate,
  heightPx,
  focusTarget,
  calloutText,
  calloutLatLon,
  calloutAccent = '#38BDF8',
  onSelectNode,
  ariaLabel,
  zoomInLabel = 'Zoom in',
  zoomOutLabel = 'Zoom out',
  resetLabel = 'Reset map view',
}: RealWorldMap2DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoverInfo, setHoverInfo] = useState<{
    country: string | null;
    lat: number;
    lon: number;
  } | null>(null);

  const viewRef = useRef({
    zoom: 1,
    panX: 0, // normalized offset relative to canvas width
    panY: 0,
    dragging: false,
    movedDuringDrag: false,
    lastX: 0,
    lastY: 0,
  });

  const propsRef = useRef({
    nodes,
    arcs,
    surfaceStyle,
    animate,
    calloutText,
    calloutLatLon,
    calloutAccent,
    onSelectNode,
  });
  propsRef.current = {
    nodes,
    arcs,
    surfaceStyle,
    animate,
    calloutText,
    calloutLatLon,
    calloutAccent,
    onSelectNode,
  };

  const redrawRef = useRef<() => void>(() => {});

  const clampPan = (zoom: number, panX: number, panY: number) => {
    const maxOffset = Math.max(0, (zoom - 1) / (2 * zoom));
    return {
      panX: Math.max(-maxOffset, Math.min(maxOffset, panX)),
      panY: Math.max(-maxOffset, Math.min(maxOffset, panY)),
    };
  };

  useEffect(() => {
    if (!focusTarget || viewRef.current.dragging) return;
    if (viewRef.current.zoom <= 1.01) {
      redrawRef.current();
      return;
    }
    const targetNormX = (focusTarget.lon + 180) / 360 - 0.5;
    const targetNormY = (90 - focusTarget.lat) / 180 - 0.5;
    const clamped = clampPan(viewRef.current.zoom, -targetNormX, -targetNormY);
    viewRef.current.panX = clamped.panX;
    viewRef.current.panY = clamped.panY;
    redrawRef.current();
  }, [focusTarget?.key, focusTarget?.lat, focusTarget?.lon]);

  useEffect(() => {
    redrawRef.current();
  }, [nodes, arcs, surfaceStyle, animate, calloutText, calloutLatLon]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 640;
    let height = heightPx;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(260, Math.floor(rect.width));
      height = heightPx;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Compute equirectangular map viewport rect fitting cleanly with aspect ratio 2:1
    const getMapTransform = () => {
      const baseScale = Math.max(width / 2, height);
      const mapW = baseScale * 2 * viewRef.current.zoom;
      const mapH = baseScale * viewRef.current.zoom;
      const originX = width / 2 - mapW / 2 + viewRef.current.panX * mapW;
      const originY = height / 2 - mapH / 2 + viewRef.current.panY * mapH;
      return { mapW, mapH, originX, originY };
    };

    const projectToScreen = (lat: number, lon: number, tf: ReturnType<typeof getMapTransform>) => {
      const pt = equirectToMapXY(lat, lon, tf.mapW, tf.mapH);
      return { x: tf.originX + pt.x, y: tf.originY + pt.y };
    };

    let rafId = 0;
    let running = false;
    let lastDraw = 0;

    const paint = (now: number) => {
      const {
        nodes: curNodes,
        arcs: curArcs,
        surfaceStyle: style,
        animate: shouldAnimate,
        calloutText: cText,
        calloutLatLon: cLL,
        calloutAccent: cAccent,
      } = propsRef.current;

      ctx.fillStyle = style === 'satellite' ? '#07182E' : '#060D1A';
      ctx.fillRect(0, 0, width, height);

      const tf = getMapTransform();
      const mapImg = getAlbedoCanvasForStyle(style);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(mapImg, tf.originX, tf.originY, tf.mapW, tf.mapH);

      // Subtle latitude / longitude graticule lines
      ctx.save();
      ctx.strokeStyle =
        style === 'satellite' ? 'rgba(186, 230, 253, 0.14)' : 'rgba(56, 189, 248, 0.16)';
      ctx.lineWidth = 0.75;
      for (let lon = -150; lon <= 150; lon += 30) {
        const a = projectToScreen(85, lon, tf);
        const b = projectToScreen(-85, lon, tf);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      for (let lat = -60; lat <= 60; lat += 30) {
        const a = projectToScreen(lat, -180, tf);
        const b = projectToScreen(lat, 180, tf);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      // Subtle Equator accent
      ctx.strokeStyle =
        style === 'satellite' ? 'rgba(224, 242, 254, 0.24)' : 'rgba(56, 189, 248, 0.28)';
      ctx.setLineDash([4, 5]);
      const eqA = projectToScreen(0, -180, tf);
      const eqB = projectToScreen(0, 180, tf);
      ctx.beginPath();
      ctx.moveTo(eqA.x, eqA.y);
      ctx.lineTo(eqB.x, eqB.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Subtle real-world continent & ocean geographic labels
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle =
        style === 'satellite' ? 'rgba(241, 245, 249, 0.56)' : 'rgba(148, 163, 184, 0.52)';
      for (const c of WORLD_CONTINENT_LABELS) {
        const p = projectToScreen(c.lat, c.lon, tf);
        if (p.x > 20 && p.x < width - 20 && p.y > 14 && p.y < height - 14) {
          ctx.fillText(c.label, p.x, p.y);
        }
      }
      ctx.font = 'italic 400 9.5px "Public Sans", sans-serif';
      ctx.fillStyle =
        style === 'satellite' ? 'rgba(186, 230, 253, 0.44)' : 'rgba(100, 116, 139, 0.48)';
      for (const o of WORLD_OCEAN_LABELS) {
        const p = projectToScreen(o.lat, o.lon, tf);
        if (p.x > 30 && p.x < width - 30 && p.y > 14 && p.y < height - 14) {
          ctx.fillText(o.label, p.x, p.y);
        }
      }
      ctx.restore();

      // Antimeridian-safe Great-Circle security & attack arcs
      const phase = shouldAnimate && !reducedMotion ? (now / 2600) % 1 : 0.46;
      curArcs.forEach((arc, idx) => {
        const samples = sampleGreatCircleLatLon(arc.fromLat, arc.fromLon, arc.toLat, arc.toLon, 44);
        const chunks = splitAntimeridianSegments(samples);

        ctx.save();
        ctx.strokeStyle = arc.color;
        ctx.globalAlpha = arc.highlighted ? 0.94 : 0.56;
        ctx.lineWidth = arc.highlighted ? 2.2 : 1.25;
        for (const chunk of chunks) {
          if (chunk.length < 2) continue;
          ctx.beginPath();
          chunk.forEach((pt, i) => {
            const p = projectToScreen(pt.lat, pt.lon, tf);
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Traveling encrypted packet
        const ptIdx = Math.min(samples.length - 1, Math.floor(((phase + idx * 0.17) % 1) * samples.length));
        const pkt = samples[ptIdx];
        if (pkt) {
          const pp = projectToScreen(pkt.lat, pkt.lon, tf);
          ctx.beginPath();
          ctx.arc(pp.x, pp.y, arc.highlighted ? 3.5 : 2.5, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
        }
        ctx.restore();
      });

      // Interactive city/hub/origin markers
      for (const node of curNodes) {
        const p = projectToScreen(node.lat, node.lon, tf);
        if (p.x < -16 || p.x > width + 16 || p.y < -16 || p.y > height + 16) continue;
        const r = (node.isHub ? 4.8 : 3.4) * (node.size ?? 1);

        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 4.5, 0, Math.PI * 2);
        ctx.strokeStyle = node.color;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.globalAlpha = 1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fillStyle = node.color;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#07111F';
        ctx.stroke();
      }

      // Callout label with clean dark backing
      if (cText && cLL) {
        const cp = projectToScreen(cLL.lat, cLL.lon, tf);
        ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
        const tw = ctx.measureText(cText).width;
        const bw = tw + 14;
        const bh = 22;
        const bx = Math.max(8, Math.min(width - bw - 8, cp.x - bw / 2));
        const by = Math.max(8, Math.min(height - bh - 8, cp.y - 32));

        ctx.fillStyle = 'rgba(7, 14, 28, 0.92)';
        ctx.strokeStyle = cAccent;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#F8FAFC';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(cText, bx + 7, by + bh / 2 + 0.5);
      }
    };

    const tick = (now: number) => {
      const keepGoing = (propsRef.current.animate && !reducedMotion) || viewRef.current.dragging;
      if (keepGoing && !viewRef.current.dragging && now - lastDraw < 42) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      lastDraw = now;
      paint(now);
      if (keepGoing) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        running = false;
      }
    };

    const schedule = () => {
      if (!running) {
        running = true;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    redrawRef.current = schedule;
    const ro = new ResizeObserver(() => {
      resize();
      paint(performance.now());
    });
    ro.observe(container);
    schedule();

    return () => {
      running = false;
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [heightPx]);

  const adjustZoom = (delta: number) => {
    const nextZoom = Math.max(1, Math.min(4, viewRef.current.zoom + delta));
    viewRef.current.zoom = nextZoom;
    const clamped = clampPan(nextZoom, viewRef.current.panX, viewRef.current.panY);
    viewRef.current.panX = clamped.panX;
    viewRef.current.panY = clamped.panY;
    redrawRef.current();
  };

  const resetView = () => {
    viewRef.current.zoom = 1;
    viewRef.current.panX = 0;
    viewRef.current.panY = 0;
    redrawRef.current();
  };

  const screenToLatLon = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const baseScale = Math.max(rect.width / 2, heightPx);
    const mapW = baseScale * 2 * viewRef.current.zoom;
    const mapH = baseScale * viewRef.current.zoom;
    const originX = rect.width / 2 - mapW / 2 + viewRef.current.panX * mapW;
    const originY = heightPx / 2 - mapH / 2 + viewRef.current.panY * mapH;
    const mx = sx - originX;
    const my = sy - originY;
    if (mx < 0 || mx > mapW || my < 0 || my > mapH) return null;
    return mapXYToLatLon(mx, my, mapW, mapH);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    viewRef.current.dragging = true;
    viewRef.current.movedDuringDrag = false;
    viewRef.current.lastX = e.clientX;
    viewRef.current.lastY = e.clientY;
    redrawRef.current();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (viewRef.current.dragging && rect) {
      const dx = e.clientX - viewRef.current.lastX;
      const dy = e.clientY - viewRef.current.lastY;
      if (Math.hypot(dx, dy) > 2) viewRef.current.movedDuringDrag = true;
      viewRef.current.lastX = e.clientX;
      viewRef.current.lastY = e.clientY;

      const baseScale = Math.max(rect.width / 2, heightPx);
      const mapW = baseScale * 2 * viewRef.current.zoom;
      const mapH = baseScale * viewRef.current.zoom;
      const clamped = clampPan(
        viewRef.current.zoom,
        viewRef.current.panX + dx / mapW,
        viewRef.current.panY + dy / mapH
      );
      viewRef.current.panX = clamped.panX;
      viewRef.current.panY = clamped.panY;
      redrawRef.current();
      return;
    }

    const ll = screenToLatLon(e.clientX, e.clientY);
    if (ll) {
      setHoverInfo({
        country: findCountryAtLatLon(ll.lat, ll.lon),
        lat: ll.lat,
        lon: ll.lon,
      });
    } else {
      setHoverInfo(null);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const wasClick = !viewRef.current.movedDuringDrag;
    viewRef.current.dragging = false;

    if (wasClick && propsRef.current.onSelectNode && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const baseScale = Math.max(rect.width / 2, heightPx);
      const mapW = baseScale * 2 * viewRef.current.zoom;
      const mapH = baseScale * viewRef.current.zoom;
      const originX = rect.width / 2 - mapW / 2 + viewRef.current.panX * mapW;
      const originY = heightPx / 2 - mapH / 2 + viewRef.current.panY * mapH;

      let closestId: string | null = null;
      let closestDist = 20;
      for (const node of propsRef.current.nodes) {
        const pt = equirectToMapXY(node.lat, node.lon, mapW, mapH);
        const dist = Math.hypot(originX + pt.x - sx, originY + pt.y - sy);
        if (dist < closestDist) {
          closestDist = dist;
          closestId = node.id;
        }
      }
      if (closestId) propsRef.current.onSelectNode(closestId);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    adjustZoom(e.deltaY < 0 ? 0.35 : -0.35);
  };

  const formatCoord = (lat: number, lon: number) =>
    `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'} · ${Math.abs(lon).toFixed(1)}°${
      lon >= 0 ? 'E' : 'W'
    }`;

  return (
    <div
      ref={containerRef}
      style={{ height: `${heightPx}px` }}
      className="relative w-full overflow-hidden bg-[#060D1A]"
      data-testid="real-world-map-2d"
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={ariaLabel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => setHoverInfo(null)}
        onWheel={handleWheel}
        className="block w-full cursor-grab touch-none active:cursor-grabbing"
      />

      {/* Compact Zoom Controls */}
      <div className="absolute right-3 top-3 z-10 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => adjustZoom(0.5)}
          aria-label={zoomInLabel}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-700/80 bg-[#070E1C]/90 text-slate-200 transition-colors hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => adjustZoom(-0.5)}
          aria-label={zoomOutLabel}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-700/80 bg-[#070E1C]/90 text-slate-200 transition-colors hover:bg-slate-800"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={resetView}
          aria-label={resetLabel}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-700/80 bg-[#070E1C]/90 text-slate-200 transition-colors hover:bg-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Live Country & Coordinate Hover Readout */}
      {hoverInfo && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-10 rounded border border-slate-700/80 bg-[#070E1C]/90 px-2.5 py-1 text-[11px] text-slate-200">
          {hoverInfo.country ? (
            <span className="font-medium text-sky-300">{hoverInfo.country}</span>
          ) : (
            <span className="text-slate-400">Open Ocean</span>
          )}
          <span aria-hidden="true" className="mx-1.5 text-slate-600">
            ·
          </span>
          <span className="font-mono tabular-nums text-slate-400">
            {formatCoord(hoverInfo.lat, hoverInfo.lon)}
          </span>
        </div>
      )}
    </div>
  );
}
