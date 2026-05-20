import { useEffect, useMemo, useRef, useState } from 'react';
import Globe from 'react-globe.gl';
import type { GlobeMethods } from 'react-globe.gl';
import { CITY_COORDS } from '../data/coords';
import { formatDuration, formatTime, isoDate, formatHumanDate } from '../lib/search';
import type { Flight } from '../types';

type Props = {
  flights: Flight[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
};

type ArcDatum = {
  id: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  color: [string, string];
  label: string;
  flight: Flight;
};

type PointDatum = {
  lat: number;
  lng: number;
  code: string;
  city: string;
  country: string;
  size: number;
};

const MAX_ARCS = 200;

export function GlobeView({ flights, selectedId, onSelect }: Props) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const [size, setSize] = useState({ width: 800, height: 600 });
  const [hovered, setHovered] = useState<Flight | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    const update = () => {
      setSize({ width: el.clientWidth, height: el.clientHeight });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Sync our `isFullscreen` flag with the browser Fullscreen API so the
  // overlay collapses correctly when the user hits the native Esc / F11.
  useEffect(() => {
    const onFsChange = () => {
      const active = document.fullscreenElement === wrapperRef.current;
      setIsFullscreen(active);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Allow Esc to exit the CSS-overlay fullscreen even when the browser is
  // not in native fullscreen mode (e.g. permission denied or unsupported).
  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => undefined);
        }
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    // Lock body scroll while the overlay is up.
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [isFullscreen]);

  const toggleFullscreen = async () => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    if (next) {
      try {
        await wrapperRef.current?.requestFullscreen?.();
      } catch {
        // Native fullscreen blocked — the CSS overlay still covers the viewport.
      }
    } else if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // ignored
      }
    }
  };

  useEffect(() => {
    if (!globeRef.current) return;
    const controls = globeRef.current.controls();
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.35;
    controls.enableDamping = true;
    globeRef.current.pointOfView({ lat: 25, lng: 10, altitude: 2.2 }, 0);
  }, []);

  const arcs = useMemo<ArcDatum[]>(() => {
    const out: ArcDatum[] = [];
    for (const f of flights) {
      const a = CITY_COORDS[f.origin.code];
      const b = CITY_COORDS[f.destination.code];
      if (!a || !b) continue;
      const color = f.airline.color;
      out.push({
        id: f.id,
        startLat: a.lat,
        startLng: a.lng,
        endLat: b.lat,
        endLng: b.lng,
        color: [`${color}cc`, `${color}33`],
        label: `${f.airline.code} ${f.flightNumber}`,
        flight: f,
      });
      if (out.length >= MAX_ARCS) break;
    }
    return out;
  }, [flights]);

  const points = useMemo<PointDatum[]>(() => {
    const counts = new Map<string, { code: string; lat: number; lng: number; city: string; country: string; count: number }>();
    const slice = flights.slice(0, MAX_ARCS);
    for (const f of slice) {
      for (const ap of [f.origin, f.destination]) {
        const c = CITY_COORDS[ap.code];
        if (!c) continue;
        const existing = counts.get(ap.code);
        if (existing) existing.count += 1;
        else
          counts.set(ap.code, {
            code: ap.code,
            lat: c.lat,
            lng: c.lng,
            city: ap.city,
            country: ap.country,
            count: 1,
          });
      }
    }
    return Array.from(counts.values()).map((p) => ({
      lat: p.lat,
      lng: p.lng,
      code: p.code,
      city: p.city,
      country: p.country,
      size: Math.min(1.2, 0.25 + Math.log2(1 + p.count) * 0.18),
    }));
  }, [flights]);

  const selectedArc = useMemo(
    () => (selectedId ? arcs.find((a) => a.id === selectedId) : undefined),
    [arcs, selectedId],
  );

  // When user selects a flight from the list, zoom to a midpoint between the
  // two airports so the arc is comfortably framed.
  useEffect(() => {
    if (!globeRef.current || !selectedArc) return;
    const midLat = (selectedArc.startLat + selectedArc.endLat) / 2;
    // Average longitude with shortest-path handling.
    let dLng = selectedArc.endLng - selectedArc.startLng;
    if (dLng > 180) dLng -= 360;
    if (dLng < -180) dLng += 360;
    const midLng = selectedArc.startLng + dLng / 2;
    globeRef.current.pointOfView({ lat: midLat, lng: midLng, altitude: 1.8 }, 1200);
  }, [selectedArc]);

  const handleArcClick = (arc: object) => {
    const a = arc as ArcDatum;
    onSelect(a.id === selectedId ? null : a.id);
  };

  const wrapperClass = isFullscreen
    ? 'fixed inset-0 z-50 bg-slate-950'
    : 'rounded-2xl bg-slate-950 border border-slate-200/80 shadow-card overflow-hidden';

  const innerStyle: React.CSSProperties = isFullscreen
    ? { height: '100vh', width: '100vw' }
    : { height: 560 };

  return (
    <div ref={wrapperRef} className={wrapperClass}>
      <div className="relative h-full w-full" ref={containerRef} style={innerStyle}>
        <Globe
          ref={globeRef}
          width={size.width}
          height={size.height}
          backgroundColor="rgba(0,0,0,0)"
          globeImageUrl="//unpkg.com/three-globe/example/img/earth-night.jpg"
          bumpImageUrl="//unpkg.com/three-globe/example/img/earth-topology.png"
          showAtmosphere
          atmosphereColor="#7aa8ff"
          atmosphereAltitude={0.18}
          arcsData={arcs}
          arcColor={(d: object) => (d as ArcDatum).color}
          arcStroke={(d: object) =>
            (d as ArcDatum).id === selectedId ? 0.9 : 0.35
          }
          arcAltitudeAutoScale={0.4}
          arcDashLength={0.4}
          arcDashGap={2}
          arcDashAnimateTime={(d: object) =>
            (d as ArcDatum).id === selectedId ? 2500 : 4500
          }
          arcLabel={(d: object) => {
            const a = d as ArcDatum;
            return `
              <div style="background:rgba(15,23,42,0.92);color:white;border-radius:12px;padding:10px 12px;font:500 12px Inter,sans-serif;line-height:1.4;box-shadow:0 8px 30px rgba(0,0,0,0.35);min-width:200px">
                <div style="font-weight:700;font-size:13px">${a.flight.airline.name}</div>
                <div style="opacity:.75;margin-bottom:6px">${a.flight.flightNumber} · ${a.flight.cabin}</div>
                <div>${a.flight.origin.emoji} <b>${a.flight.origin.code}</b> → ${a.flight.destination.emoji} <b>${a.flight.destination.code}</b></div>
                <div style="opacity:.7">${formatHumanDate(isoDate(a.flight.departure))} · ${formatTime(a.flight.departure)} → ${formatTime(a.flight.arrival)}</div>
                <div style="opacity:.7">${formatDuration(a.flight.durationMinutes)} · ${a.flight.stops === 0 ? 'Direct' : `${a.flight.stops} stop${a.flight.stops > 1 ? 's' : ''}`}</div>
                <div style="margin-top:6px;font-weight:700;color:#7dd3fc">$${a.flight.priceUSD.toLocaleString()}</div>
              </div>
            `;
          }}
          onArcClick={handleArcClick}
          onArcHover={(d: object | null) => setHovered(d ? (d as ArcDatum).flight : null)}
          pointsData={points}
          pointLat={(d: object) => (d as PointDatum).lat}
          pointLng={(d: object) => (d as PointDatum).lng}
          pointAltitude={(d: object) => (d as PointDatum).size * 0.05}
          pointRadius={(d: object) => 0.3 + (d as PointDatum).size * 0.3}
          pointColor={() => '#f8fafc'}
          pointLabel={(d: object) => {
            const p = d as PointDatum;
            return `
              <div style="background:rgba(15,23,42,0.9);color:white;border-radius:8px;padding:6px 8px;font:600 11px Inter,sans-serif">
                ${p.code} · ${p.city}
                <div style="opacity:.7;font-weight:500">${p.country}</div>
              </div>
            `;
          }}
        />

        {/* Overlay legend */}
        <div className="absolute top-3 left-3 rounded-xl bg-slate-900/70 backdrop-blur text-white text-[11px] px-3 py-2 ring-1 ring-white/10">
          <div className="font-semibold mb-0.5">3D route map</div>
          <div className="opacity-70">
            Showing {Math.min(flights.length, MAX_ARCS).toLocaleString()} of{' '}
            {flights.length.toLocaleString()} flights · drag to rotate · scroll to zoom
            {isFullscreen ? ' · press Esc to exit' : ''}
          </div>
        </div>

        {/* Top-right controls */}
        <div className="absolute top-3 right-3 flex items-center gap-2">
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-pressed={isFullscreen}
            title={isFullscreen ? 'Exit full screen (Esc)' : 'Enter full screen'}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900/70 hover:bg-slate-800/80 backdrop-blur text-white text-xs font-semibold px-3 py-2 ring-1 ring-white/10 transition"
          >
            {isFullscreen ? (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 4v4a1 1 0 0 1-1 1H4" />
                  <path d="M15 4v4a1 1 0 0 0 1 1h4" />
                  <path d="M9 20v-4a1 1 0 0 0-1-1H4" />
                  <path d="M15 20v-4a1 1 0 0 1 1-1h4" />
                </svg>
                Exit full screen
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 9V5a1 1 0 0 1 1-1h4" />
                  <path d="M20 9V5a1 1 0 0 0-1-1h-4" />
                  <path d="M4 15v4a1 1 0 0 0 1 1h4" />
                  <path d="M20 15v4a1 1 0 0 1-1 1h-4" />
                </svg>
                Full screen
              </>
            )}
          </button>
        </div>

        {/* Hover summary in corner */}
        {hovered && (
          <div className="absolute bottom-3 left-3 rounded-xl bg-slate-900/80 backdrop-blur text-white text-xs px-3 py-2 ring-1 ring-white/10 max-w-xs">
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: hovered.airline.color }}
              />
              <span className="font-semibold">{hovered.airline.name}</span>
              <span className="opacity-60">{hovered.flightNumber}</span>
            </div>
            <div className="opacity-80">
              {hovered.origin.code} → {hovered.destination.code} ·{' '}
              {formatDuration(hovered.durationMinutes)} · ${hovered.priceUSD.toLocaleString()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
