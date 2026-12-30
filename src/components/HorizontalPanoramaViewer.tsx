import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  MoveHorizontal,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

interface HorizontalPanoramaViewerProps {
  title: string;
  imageUrl: string;
  alt?: string;
  instruction?: string;
  onPrevScene?: () => void;
  onNextScene?: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.35;

/**
 * Clean, responsive horizontal stitched panorama viewer.
 * Preserves the photograph's natural aspect ratio (no fake spherical 360° stretching),
 * supports mouse drag, touch drag (without accidental page scrolling), zoom, reset,
 * fullscreen, smooth momentum panning, and keyboard controls.
 */
export const HorizontalPanoramaViewer: React.FC<HorizontalPanoramaViewerProps> = ({
  title,
  imageUrl,
  alt,
  instruction = 'Drag to explore',
  onPrevScene,
  onNextScene,
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0); // pixels relative to center
  const [panY, setPanY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [naturalSize, setNaturalSize] = useState({ width: 1538, height: 554 });
  const [stageSize, setStageSize] = useState({ width: 960, height: 480 });

  const panRef = useRef({ x: 0, y: 0 });
  const zoomRef = useRef(1);
  const inertiaRef = useRef<number | null>(null);
  const dragRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    lastX: 0,
    lastTime: 0,
    velX: 0,
  });

  panRef.current = { x: panX, y: panY };
  zoomRef.current = zoom;

  useEffect(() => {
    setLoaded(false);
    setImgError(false);
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setHasInteracted(false);
  }, [imageUrl]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const sync = () => {
      setStageSize({
        width: el.clientWidth || 960,
        height: el.clientHeight || 480,
      });
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    return () => {
      if (inertiaRef.current !== null) cancelAnimationFrame(inertiaRef.current);
    };
  }, []);

  // Rendered image size fits container HEIGHT at zoom = 1 while preserving exact aspect ratio,
  // creating natural horizontal panorama overflow when the photo is wider than the viewport.
  const aspect = naturalSize.height > 0 ? naturalSize.width / naturalSize.height : 2.78;
  const baseHeight = Math.max(240, stageSize.height);
  const baseWidth = Math.max(stageSize.width, baseHeight * aspect);
  const renderWidth = baseWidth * zoom;
  const renderHeight = baseHeight * zoom;
  const maxPanX = Math.max(0, (renderWidth - stageSize.width) / 2);
  const maxPanY = Math.max(0, (renderHeight - stageSize.height) / 2);

  const clampPan = useCallback(
    (nx: number, ny: number, z = zoomRef.current) => {
      const rw = Math.max(stageSize.width, baseHeight * aspect) * z;
      const rh = baseHeight * z;
      const mx = Math.max(0, (rw - stageSize.width) / 2);
      const my = Math.max(0, (rh - stageSize.height) / 2);
      return {
        x: Math.max(-mx, Math.min(mx, nx)),
        y: Math.max(-my, Math.min(my, ny)),
      };
    },
    [stageSize.width, baseHeight, aspect]
  );

  // Re-clamp whenever viewport or zoom shrinks
  useEffect(() => {
    const next = clampPan(panRef.current.x, panRef.current.y, zoom);
    setPanX(next.x);
    setPanY(next.y);
  }, [zoom, stageSize.width, stageSize.height, clampPan]);

  const stopInertia = () => {
    if (inertiaRef.current !== null) {
      cancelAnimationFrame(inertiaRef.current);
      inertiaRef.current = null;
    }
  };

  const handleZoom = useCallback(
    (delta: number) => {
      stopInertia();
      setHasInteracted(true);
      setZoom((prev) => {
        const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((prev + delta).toFixed(2))));
        const clamped = clampPan(panRef.current.x, panRef.current.y, next);
        setPanX(clamped.x);
        setPanY(clamped.y);
        return next;
      });
    },
    [clampPan]
  );

  const handleReset = useCallback(() => {
    stopInertia();
    setZoom(1);
    setPanX(0);
    setPanY(0);
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && wrapperRef.current?.requestFullscreen) {
        await wrapperRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // ignore if browser blocks fullscreen
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return;
    stopInertia();
    setHasInteracted(true);
    setDragging(true);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: panRef.current.x,
      originY: panRef.current.y,
      lastX: e.clientX,
      lastTime: performance.now(),
      velX: 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
    const now = performance.now();
    const dt = Math.max(8, now - dragRef.current.lastTime);
    const dxStep = e.clientX - dragRef.current.lastX;
    dragRef.current.velX = dxStep / dt;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastTime = now;

    const next = clampPan(
      dragRef.current.originX + (e.clientX - dragRef.current.startX),
      dragRef.current.originY + (e.clientY - dragRef.current.startY)
    );
    setPanX(next.x);
    setPanY(next.y);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    // Gentle momentum glide along horizontal axis
    let vel = dragRef.current.velX * 16;
    if (Math.abs(vel) > 0.6) {
      const tick = () => {
        vel *= 0.92;
        if (Math.abs(vel) < 0.15) {
          inertiaRef.current = null;
          return;
        }
        const next = clampPan(panRef.current.x + vel, panRef.current.y);
        setPanX(next.x);
        if (Math.abs(next.x) >= maxPanX - 0.5 && maxPanX > 0) {
          inertiaRef.current = null;
          return;
        }
        inertiaRef.current = requestAnimationFrame(tick);
      };
      inertiaRef.current = requestAnimationFrame(tick);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = 90;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setHasInteracted(true);
      setPanX(clampPan(panRef.current.x + step, panRef.current.y).x);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setHasInteracted(true);
      setPanX(clampPan(panRef.current.x - step, panRef.current.y).x);
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      handleZoom(ZOOM_STEP);
    } else if (e.key === '-') {
      e.preventDefault();
      handleZoom(-ZOOM_STEP);
    } else if (e.key.toLowerCase() === 'r' || e.key === '0') {
      e.preventDefault();
      handleReset();
    }
  };

  // Horizontal viewport indicator bar (0..100%)
  const thumbWidthPct = Math.min(100, Math.max(12, (stageSize.width / renderWidth) * 100));
  const panProgress = maxPanX > 0 ? (maxPanX - panX) / (maxPanX * 2) : 0.5;
  const thumbLeftPct = panProgress * (100 - thumbWidthPct);

  return (
    <div
      ref={wrapperRef}
      className={`relative rounded-3xl overflow-hidden border border-white/15 bg-navy-950 shadow-glass-lg ${
        isFullscreen ? 'rounded-none border-0 h-screen flex flex-col' : ''
      }`}
    >
      {/* Clean Minimal Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-navy-950/90 border-b border-white/10 text-white">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="font-display text-base sm:text-lg font-bold truncate">{title}</h2>
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/35 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
            Stitched Panorama
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {onPrevScene && (
            <button
              type="button"
              onClick={onPrevScene}
              aria-label="Previous panorama"
              title="Previous panorama"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => handleZoom(-ZOOM_STEP)}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Zoom out"
            title="Zoom out (-)"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white transition-colors"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="px-1.5 text-[11px] font-mono font-bold text-cyan-200 min-w-[3.2rem] text-center">
            {zoom.toFixed(1)}×
          </span>
          <button
            type="button"
            onClick={() => handleZoom(ZOOM_STEP)}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Zoom in"
            title="Zoom in (+)"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white transition-colors"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset view"
            title="Reset view (R)"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => void handleToggleFullscreen()}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/25 hover:bg-cyan-500/40 border border-cyan-400/35 text-cyan-100 transition-colors"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          {onNextScene && (
            <button
              type="button"
              onClick={onNextScene}
              aria-label="Next panorama"
              title="Next panorama"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Interactive Horizontal Panorama Viewport */}
      <div
        ref={stageRef}
        tabIndex={0}
        role="region"
        aria-label={`${title} horizontal panorama viewer. ${instruction}`}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        style={{ touchAction: 'none' }}
        className={`relative w-full overflow-hidden bg-navy-950 select-none focus:outline-none focus:ring-2 focus:ring-brand-cyan ${
          isFullscreen ? 'flex-1' : 'h-[320px] sm:h-[440px] lg:h-[500px]'
        } ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      >
        {!loaded && !imgError && (
          <div className="absolute inset-0 flex items-center justify-center bg-navy-900 text-xs font-semibold text-slate-300 animate-pulse">
            Loading panorama…
          </div>
        )}

        {imgError ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-white">
            <AlertCircle className="h-8 w-8 text-amber-400" />
            <p className="text-sm font-bold">Could not load panorama image</p>
            <p className="text-xs text-slate-400 font-mono">{imageUrl}</p>
          </div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <img
              src={imageUrl}
              alt={alt ?? `${title} wide stitched panorama`}
              draggable={false}
              onLoad={(e) => {
                const img = e.currentTarget;
                if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                  setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
                }
                setLoaded(true);
              }}
              onError={() => setImgError(true)}
              style={{
                width: `${renderWidth}px`,
                height: `${renderHeight}px`,
                maxWidth: 'none',
                maxHeight: 'none',
                transform: `translate3d(${panX}px, ${panY}px, 0)`,
              }}
              className={`block transition-opacity duration-300 ${
                dragging ? '' : 'transition-transform duration-150 ease-out'
              } ${loaded ? 'opacity-100' : 'opacity-0'}`}
            />
          </div>
        )}

        {/* Subtle Short Instruction Pill */}
        {loaded && !imgError && (
          <div
            className={`pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full bg-navy-950/80 border border-white/20 px-3.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md transition-opacity duration-300 ${
              hasInteracted ? 'opacity-70' : 'opacity-100'
            }`}
          >
            <MoveHorizontal className="h-3.5 w-3.5 text-cyan-300" />
            <span>{instruction}</span>
          </div>
        )}
      </div>

      {/* Subtle Horizontal Pan Progress Track */}
      {loaded && !imgError && maxPanX > 4 && (
        <div className="px-4 py-2 bg-navy-950 border-t border-white/10">
          <div className="relative h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="absolute top-0 bottom-0 rounded-full bg-cyan-400/80 transition-all duration-100"
              style={{ width: `${thumbWidthPct}%`, left: `${thumbLeftPct}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default HorizontalPanoramaViewer;
