import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Eye,
  EyeOff,
  Info,
  MapPin,
  Maximize2,
  Minimize2,
  Move,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CATEGORIES } from '../data/campusData';
import { PanoramaHotspot, PanoramaScene } from '../types/campus';

interface PanoramaViewerProps {
  scene: PanoramaScene;
  activeHotspotId: string | null;
  onHotspotClick: (hotspot: PanoramaHotspot) => void;
  onPrevScene?: () => void;
  onNextScene?: () => void;
  buildingCategoryMap: Record<string, keyof typeof CATEGORIES>;
}

const MIN_ZOOM = 1.05;
const MAX_ZOOM = 2.2;
const DEFAULT_ZOOM = 1.32;

function headingToCardinal(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}

export const PanoramaViewer: React.FC<PanoramaViewerProps> = ({
  scene,
  activeHotspotId,
  onHotspotClick,
  onPrevScene,
  onNextScene,
  buildingCategoryMap,
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  // Normalized pan offsets: -1 .. 1 (fraction of available overflow slack)
  const [yaw, setYaw] = useState(scene.initialYaw);
  const [pitch, setPitch] = useState(scene.initialPitch);
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [isDragging, setIsDragging] = useState(false);
  const [autoPan, setAutoPan] = useState(false);
  const [showHotspots, setShowHotspots] = useState(true);
  const [hoveredHotspotId, setHoveredHotspotId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [imgSrc, setImgSrc] = useState(scene.imageUrl);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [canvasDims, setCanvasDims] = useState({ width: 1200, height: 600 });

  const dragRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    startYaw: 0,
    startPitch: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    velYaw: 0,
    velPitch: 0,
  });

  const autoDirRef = useRef<1 | -1>(1);
  const yawRef = useRef(yaw);
  const pitchRef = useRef(pitch);
  const zoomRef = useRef(zoom);

  yawRef.current = yaw;
  pitchRef.current = pitch;
  zoomRef.current = zoom;

  // Reset camera when scene changes
  useEffect(() => {
    setYaw(scene.initialYaw);
    setPitch(scene.initialPitch);
    setZoom(DEFAULT_ZOOM);
    setImgLoaded(false);
    setImgSrc(scene.imageUrl);
    setHoveredHotspotId(null);
    dragRef.current.velYaw = 0;
    dragRef.current.velPitch = 0;
  }, [scene]);

  // Measure viewport so canvas overscan stays crisp & gap-free at every aspect ratio
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateSize = () => {
      setCanvasDims({ width: el.clientWidth || 1000, height: el.clientHeight || 560 });
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Track fullscreen changes
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Compute physical inner panoramic canvas size (wider than viewport for rich 360-feel panning)
  const baseScale = Math.max(canvasDims.width * 1.48, canvasDims.height * 2.35);
  const imgWidth = Math.round(baseScale * zoom);
  const imgHeight = Math.round(Math.max(canvasDims.height * 1.24 * zoom, imgWidth * 0.5625));

  const maxOffsetX = Math.max(0, (imgWidth - canvasDims.width) / 2);
  const maxOffsetY = Math.max(0, (imgHeight - canvasDims.height) / 2);

  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

  // Inertia + Auto-pan animation loop
  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      const d = dragRef.current;
      if (!d.active) {
        if (Math.abs(d.velYaw) > 0.0005 || Math.abs(d.velPitch) > 0.0005) {
          const nextYaw = clamp(yawRef.current + d.velYaw, -1, 1);
          const nextPitch = clamp(pitchRef.current + d.velPitch, -1, 1);
          if (Math.abs(nextYaw) === 1) d.velYaw = 0;
          if (Math.abs(nextPitch) === 1) d.velPitch = 0;
          d.velYaw *= 0.91;
          d.velPitch *= 0.91;
          setYaw(nextYaw);
          setPitch(nextPitch);
        } else if (autoPan && !hoveredHotspotId) {
          let nextYaw = yawRef.current + 0.0022 * autoDirRef.current;
          if (nextYaw >= 0.96) {
            nextYaw = 0.96;
            autoDirRef.current = -1;
          } else if (nextYaw <= -0.96) {
            nextYaw = -0.96;
            autoDirRef.current = 1;
          }
          setYaw(nextYaw);
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [autoPan, hoveredHotspotId]);

  // Pointer drag (supports mouse & touch in ALL 4 directions: left, right, up, down)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setHasInteracted(true);
    setAutoPan(false);
    setIsDragging(true);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startYaw: yawRef.current,
      startPitch: pitchRef.current,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTime: performance.now(),
      velYaw: 0,
      velPitch: 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;

    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    const sensitivityX = maxOffsetX > 0 ? 1 / maxOffsetX : 0;
    const sensitivityY = maxOffsetY > 0 ? 1 / maxOffsetY : 0;

    // Natural drag-to-look: dragging right reveals left side of panorama
    const nextYaw = clamp(d.startYaw - dx * sensitivityX * 1.15, -1, 1);
    const nextPitch = clamp(d.startPitch - dy * sensitivityY * 1.15, -1, 1);

    const now = performance.now();
    const dt = Math.max(12, now - d.lastTime);
    const stepX = e.clientX - d.lastX;
    const stepY = e.clientY - d.lastY;
    d.velYaw = (-stepX * sensitivityX * 1.15) * (16 / dt) * 0.7;
    d.velPitch = (-stepY * sensitivityY * 1.15) * (16 / dt) * 0.7;
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    d.lastTime = now;

    setYaw(nextYaw);
    setPitch(nextPitch);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.pointerId === e.pointerId) {
      dragRef.current.active = false;
      setIsDragging(false);
    }
  };

  // Mouse wheel zoom
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    setHasInteracted(true);
    setZoom((prev) => clamp(Number((prev - e.deltaY * 0.0012).toFixed(2)), MIN_ZOOM, MAX_ZOOM));
  };

  const nudge = useCallback((dYaw: number, dPitch: number) => {
    setHasInteracted(true);
    setAutoPan(false);
    dragRef.current.velYaw = 0;
    dragRef.current.velPitch = 0;
    setYaw((prev) => clamp(prev + dYaw, -1, 1));
    setPitch((prev) => clamp(prev + dPitch, -1, 1));
  }, []);

  const resetView = useCallback(() => {
    dragRef.current.velYaw = 0;
    dragRef.current.velPitch = 0;
    setYaw(scene.initialYaw);
    setPitch(scene.initialPitch);
    setZoom(DEFAULT_ZOOM);
    setAutoPan(false);
  }, [scene]);

  const toggleFullscreen = async () => {
    const el = wrapperRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // fullscreen blocked by browser policy
    }
  };

  // Keyboard shortcuts
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      nudge(-0.18, 0);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      nudge(0.18, 0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      nudge(0, -0.2);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      nudge(0, 0.2);
    } else if (e.key === '+' || e.key === '=') {
      setZoom((z) => clamp(z + 0.15, MIN_ZOOM, MAX_ZOOM));
    } else if (e.key === '-') {
      setZoom((z) => clamp(z - 0.15, MIN_ZOOM, MAX_ZOOM));
    } else if (e.key.toLowerCase() === 'r') {
      resetView();
    }
  };

  const translateX = -yaw * maxOffsetX;
  const translateY = -pitch * maxOffsetY;
  const headingDeg = Math.round(((scene.compassOrigin + yaw * 88) % 360 + 360) % 360);
  const tiltDeg = Math.round(-pitch * 18);

  return (
    <div
      ref={wrapperRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="relative w-full h-[54vh] min-h-[380px] sm:h-[62vh] lg:h-[68vh] max-h-[760px] rounded-3xl overflow-hidden bg-navy-950 border border-white/15 shadow-glass-lg select-none focus:outline-none focus:ring-2 focus:ring-cyan-400/50"
      aria-label={`Interactive panoramic viewer: ${scene.title}`}
    >
      {/* Interactive Drag Stage */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        style={{ touchAction: 'none' }}
        className={`relative h-full w-full overflow-hidden ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* Oversized Pannable Panoramic Canvas + Anchored Hotspots */}
        <div
          key={scene.id}
          style={{
            width: `${imgWidth}px`,
            height: `${imgHeight}px`,
            transform: `translate3d(calc(-50% + ${translateX}px), calc(-50% + ${translateY}px), 0)`,
            willChange: 'transform',
          }}
          className="absolute left-1/2 top-1/2 animate-fade-in"
        >
          <img
            src={imgSrc}
            alt={`${scene.title} (simulated panoramic demo view)`}
            draggable={false}
            onLoad={() => setImgLoaded(true)}
            onError={() => {
              setImgSrc('/images/campus-overview.jpg');
              setImgLoaded(true);
            }}
            className={`h-full w-full object-cover pointer-events-none transition-opacity duration-500 ${
              imgLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Subtle spherical depth lighting */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at center, transparent 52%, rgba(6,13,31,0.42) 100%)',
            }}
          />

          {/* Interactive Hotspots anchored to real scene coordinates */}
          {showHotspots &&
            scene.hotspots.map((hs) => {
              const cat = buildingCategoryMap[hs.buildingId] ?? 'library';
              const color = CATEGORIES[cat]?.color ?? '#06b6d4';
              const isSelected = activeHotspotId === hs.id;
              const isHovered = hoveredHotspotId === hs.id;

              return (
                <div
                  key={hs.id}
                  style={{ left: `${hs.xPercent}%`, top: `${hs.yPercent}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onHotspotClick(hs);
                    }}
                    onMouseEnter={() => setHoveredHotspotId(hs.id)}
                    onMouseLeave={() => setHoveredHotspotId(null)}
                    aria-label={`Inspect ${hs.label}`}
                    className="group relative flex items-center justify-center focus:outline-none"
                  >
                    {/* Animated pulse halo */}
                    <span
                      className="marker-pulse-ring absolute -inset-2 rounded-full"
                      style={{ backgroundColor: hs.kind === 'scene' ? '#22d3ee' : color }}
                    />
                    <span
                      className={`relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border-2 border-white shadow-glass-lg transition-transform duration-200 ${
                        isSelected || isHovered ? 'scale-125' : 'group-hover:scale-115'
                      }`}
                      style={{
                        backgroundColor: isSelected ? '#06b6d4' : hs.kind === 'scene' ? '#0f2140' : color,
                      }}
                    >
                      {hs.kind === 'scene' ? (
                        <Compass className="h-4 w-4 sm:h-5 sm:w-5 text-cyan-300" />
                      ) : hs.kind === 'facility' ? (
                        <Info className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                      ) : (
                        <MapPin className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                      )}
                    </span>

                    {/* Floating Hotspot Pill Label (compact on mobile, detailed on hover/desktop) */}
                    <span
                      className={`absolute left-1/2 -translate-x-1/2 bottom-full mb-2.5 whitespace-nowrap rounded-xl border px-2.5 py-1 sm:px-3 sm:py-1.5 text-left shadow-glass-lg backdrop-blur-xl transition-all duration-200 pointer-events-none ${
                        isHovered || isSelected
                          ? 'opacity-100 translate-y-0 bg-navy-950/95 border-cyan-400/50 text-white'
                          : 'opacity-90 translate-y-0.5 bg-navy-950/80 border-white/20 text-white'
                      }`}
                    >
                      <span className="block text-[10px] sm:text-[11px] font-bold leading-tight">{hs.label}</span>
                      <span
                        className={`text-[9.5px] sm:text-[10px] text-cyan-300/90 leading-tight mt-0.5 ${
                          isHovered || isSelected ? 'block' : 'hidden sm:block'
                        }`}
                      >
                        {hs.hint}
                      </span>
                    </span>
                  </button>
                </div>
              );
            })}
        </div>

        {/* Subtle HUD Grid Vignette */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-navy-950/55 via-transparent to-navy-950/65" />
      </div>

      {/* Top-Left Scene Title & Clear Simulated Badge */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 right-3.5 sm:right-auto z-30 flex flex-col gap-2 max-w-md">
        <div className="pointer-events-auto inline-flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/90 text-navy-950 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider shadow-md">
            <Info className="h-3 w-3" />
            Simulated 360° Demo
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-950/80 border border-cyan-400/30 px-2.5 py-1 text-[10px] font-bold text-cyan-200 backdrop-blur-md">
            {scene.locationTag}
          </span>
        </div>
        <div className="hidden sm:block rounded-2xl bg-navy-950/65 border border-white/15 backdrop-blur-md px-3.5 py-2 text-white">
          <h2 className="font-display text-base font-bold leading-tight">{scene.title}</h2>
          <p className="text-[11px] text-slate-300 leading-snug mt-0.5">{scene.subtitle}</p>
        </div>
      </div>

      {/* Top-Right Compass Heading HUD */}
      <div className="absolute top-3.5 right-3.5 z-30 hidden sm:flex items-center gap-2">
        <div className="glass-dark rounded-2xl px-3 py-1.5 text-white flex items-center gap-2.5 shadow-glass">
          <Compass
            className="h-4 w-4 text-cyan-400 transition-transform duration-150"
            style={{ transform: `rotate(${-headingDeg}deg)` }}
          />
          <div className="text-[10px] leading-tight">
            <p className="font-mono font-bold text-white">
              {String(headingDeg).padStart(3, '0')}° {headingToCardinal(headingDeg)}
            </p>
            <p className="font-mono text-slate-400">
              Tilt {tiltDeg >= 0 ? `+${tiltDeg}` : tiltDeg}° · {zoom.toFixed(1)}×
            </p>
          </div>
        </div>
      </div>

      {/* Center First-Visit Drag Hint */}
      {!hasInteracted && !isDragging && (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 z-20 flex justify-center animate-fade-in">
          <div className="inline-flex items-center gap-2 rounded-full bg-navy-950/75 border border-cyan-400/35 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md shadow-glass-lg">
            <Move className="h-4 w-4 text-cyan-300 animate-pulse" />
            <span>Drag left, right, up or down to explore</span>
          </div>
        </div>
      )}

      {/* Scene Prev / Next Chevrons on edges */}
      {onPrevScene && (
        <button
          type="button"
          onClick={onPrevScene}
          aria-label="Previous panoramic scene"
          title="Previous scene"
          className="absolute left-3 top-1/2 -translate-y-1/2 z-30 flex h-10 w-10 items-center justify-center rounded-full glass-dark text-white hover:bg-brand-cyan hover:text-navy-950 transition-all shadow-glass"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}
      {onNextScene && (
        <button
          type="button"
          onClick={onNextScene}
          aria-label="Next panoramic scene"
          title="Next scene"
          className="absolute right-3 top-1/2 -translate-y-1/2 z-30 flex h-10 w-10 items-center justify-center rounded-full glass-dark text-white hover:bg-brand-cyan hover:text-navy-950 transition-all shadow-glass"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      )}

      {/* Bottom Floating Navigation Controls Bar */}
      <div className="absolute bottom-3.5 left-3.5 right-3.5 z-30 flex flex-wrap items-center justify-between gap-2">
        {/* Directional Pan Pad */}
        <div className="glass-dark flex items-center gap-1 rounded-2xl p-1 shadow-glass">
          <button
            type="button"
            onClick={() => nudge(-0.22, 0)}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-white hover:bg-white/15 transition-colors"
            title="Pan left (ArrowLeft)"
            aria-label="Pan left"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => nudge(0, -0.24)}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-white hover:bg-white/15 transition-colors"
            title="Look up (ArrowUp)"
            aria-label="Look up"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => nudge(0, 0.24)}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-white hover:bg-white/15 transition-colors"
            title="Look down (ArrowDown)"
            aria-label="Look down"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => nudge(0.22, 0)}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-white hover:bg-white/15 transition-colors"
            title="Pan right (ArrowRight)"
            aria-label="Pan right"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Center Zoom / Mode Controls */}
        <div className="glass-dark flex items-center gap-1 rounded-2xl p-1 shadow-glass">
          <button
            type="button"
            onClick={() => setZoom((z) => clamp(Number((z - 0.18).toFixed(2)), MIN_ZOOM, MAX_ZOOM))}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-white hover:bg-white/15 transition-colors"
            title="Zoom out (-)"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="hidden sm:inline-block px-1.5 text-[11px] font-mono font-bold text-cyan-300">
            {zoom.toFixed(1)}×
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => clamp(Number((z + 0.18).toFixed(2)), MIN_ZOOM, MAX_ZOOM))}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-white hover:bg-white/15 transition-colors"
            title="Zoom in (+)"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>

          <div className="h-5 w-px bg-white/15 mx-0.5" />

          <button
            type="button"
            onClick={() => {
              setHasInteracted(true);
              setAutoPan((v) => !v);
            }}
            className={`inline-flex items-center gap-1 rounded-xl px-2.5 h-8 text-[11px] font-bold transition-colors ${
              autoPan ? 'bg-brand-cyan text-navy-950' : 'text-white hover:bg-white/15'
            }`}
            title="Toggle auto-pan sweep"
            aria-label="Toggle auto-pan"
          >
            {autoPan ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span className="hidden md:inline">Auto-Pan</span>
          </button>

          <button
            type="button"
            onClick={() => setShowHotspots((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-xl px-2.5 h-8 text-[11px] font-bold transition-colors ${
              showHotspots ? 'text-cyan-300 hover:bg-white/15' : 'text-slate-400 hover:bg-white/15'
            }`}
            title="Toggle hotspot pins"
            aria-label="Toggle hotspots"
          >
            {showHotspots ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span className="hidden md:inline">Pins</span>
          </button>

          <button
            type="button"
            onClick={resetView}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-white hover:bg-white/15 transition-colors"
            title="Reset view (R)"
            aria-label="Reset camera view"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-white hover:bg-white/15 transition-colors"
            title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            aria-label="Toggle fullscreen"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
};
