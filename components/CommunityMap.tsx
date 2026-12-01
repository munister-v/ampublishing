import React, { useEffect, useMemo, useRef, useState } from 'react';
import { EUROPE_COUNTRIES } from './europeMapData';

/**
 * Интерактивная карта для страницы «Сообщества». Контуры берутся из того же
 * europeMapData.ts, что и карта на главной; точки городов проецируются той же
 * формулой, что в scripts/build-europe-map.py (равновеликая азимутальная).
 */

const W = 1000, H = 780, LON0 = 14, LAT0 = 50, SCALE = 1150;

export const project = (lat: number, lon: number): [number, number] => {
  const rad = Math.PI / 180;
  const l = (lon - LON0) * rad, p = lat * rad, p0 = LAT0 * rad;
  const k = Math.sqrt(2 / (1 + Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l)));
  const x = k * Math.cos(p) * Math.sin(l);
  const y = k * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l));
  return [W / 2 + SCALE * x, H / 2 + 40 - SCALE * y];
};

export interface MapPoint { key: string; label: string; lat: number; lon: number; count: number }

interface Props {
  /** mapName из данных (английское имя Natural Earth) -> число сообществ */
  counts: Record<string, number>;
  selected: string;
  points: MapPoint[];
  activePoint: string;
  names: Record<string, string>;
  onCountry: (mapName: string) => void;
  onPoint: (key: string) => void;
}

// Заморские территории и дальние острова не должны растягивать кадр страны.
const inFrame = ([x, y]: [number, number]) => x > -40 && x < W + 40 && y > -40 && y < H + 40;

export const CommunityMap: React.FC<Props> = ({ counts, selected, points, activePoint, names, onCountry, onPoint }) => {
  const box = useMemo(() => {
    const full = { x: 90, y: 40, w: 880, h: 740 };
    if (!selected) return full;
    const country = EUROPE_COUNTRIES.find(c => c.name === selected);
    if (!country) return full;
    // самый крупный контур страны задаёт кадр, плюс все показанные точки
    const rings = country.d.split('Z').filter(Boolean).map(r =>
      r.slice(1).split('L').map(s => s.split(' ').map(Number) as [number, number]));
    const area = (r: [number, number][]) => {
      const xs = r.map(p => p[0]), ys = r.map(p => p[1]);
      return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
    };
    const main = rings.reduce((a, b) => (area(b) > area(a) ? b : a), rings[0] || []);
    const all = [...main, ...points.map(p => project(p.lat, p.lon)).filter(inFrame)];
    if (!all.length) return full;
    const xs = all.map(p => p[0]), ys = all.map(p => p[1]);
    let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const pad = Math.max(x1 - x0, y1 - y0) * 0.12 + 6;
    x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
    let w = x1 - x0, h = y1 - y0;
    const ratio = full.w / full.h;
    if (w / h < ratio) { x0 -= (h * ratio - w) / 2; w = h * ratio; }
    else { y0 -= (w / ratio - h) / 2; h = w / ratio; }
    return { x: x0, y: y0, w, h };
  }, [selected, points]);

  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(880);
  useEffect(() => {
    if (!wrap.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width || 880));
    observer.observe(wrap.current);
    return () => observer.disconnect();
  }, []);

  const unit = box.w / Math.max(width, 280); // один unit = один пиксель экрана при любом зуме и ширине
  const small = width < 520;
  const dot = small ? 0.65 : 1;
  const font = small ? 11 : 13;
  const maxCount = Math.max(1, ...points.map(p => p.count));
  const sorted = [...points].sort((a, b) => a.count - b.count);
  // подписи: крупнейшие точки без наложения друг на друга
  const labelled = new Set<string>();
  const taken: [number, number][] = [];
  [...points].sort((a, b) => b.count - a.count).forEach(p => {
    const [x, y] = project(p.lat, p.lon);
    if (!selected && (p.count === 0 || taken.length >= (small ? 7 : 14))) return;
    if (taken.some(([tx, ty]) => Math.abs(tx - x) < (small ? 66 : 82) * unit && Math.abs(ty - y) < (font + 6) * unit)) return;
    taken.push([x, y]);
    labelled.add(p.key);
  });

  return (
    <div ref={wrap}>
      <svg
        viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
        className="block h-auto w-full select-none"
        role="group"
        aria-label="Карта стран Евросоюза: выберите страну или город"
      >
        <g>
          {EUROPE_COUNTRIES.map(c => {
            const isEu = c.eu;
            const n = counts[c.name] || 0;
            const active = selected === c.name;
            const fill = !isEu ? 'rgba(255,255,255,0.07)' : active ? '#e3c690' : selected ? '#6f6250' : n ? '#c9a66b' : '#8d7a58';
            return (
              <path
                key={c.name}
                d={c.d}
                fill={fill}
                stroke={isEu ? '#0a1b36' : 'rgba(255,255,255,0.13)'}
                strokeWidth={(isEu ? 1.1 : 0.8) * unit}
                strokeLinejoin="round"
                className={isEu ? 'cursor-pointer transition-[fill] duration-300 hover:fill-[#ecd6a8] focus:fill-[#ecd6a8] focus:outline-none' : undefined}
                role={isEu ? 'button' : undefined}
                tabIndex={isEu ? 0 : undefined}
                aria-label={isEu ? `${names[c.name] || c.name}: ${n}` : undefined}
                onClick={isEu ? () => onCountry(c.name) : undefined}
                onKeyDown={isEu ? e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onCountry(c.name); } } : undefined}
              >
                {isEu && <title>{`${names[c.name] || c.name} — сообществ: ${n}`}</title>}
              </path>
            );
          })}
        </g>
        <g>
          {sorted.map(p => {
            const [x, y] = project(p.lat, p.lon);
            const r = (p.count ? 3.5 + 9 * Math.sqrt(p.count / maxCount) : 2.6) * dot * unit;
            const active = activePoint === p.key;
            return (
              <g key={p.key} className="cursor-pointer" role="button" tabIndex={p.count ? 0 : -1} aria-label={`${p.label}: ${p.count}`}
                onClick={() => onPoint(p.key)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPoint(p.key); } }}>
                <title>{`${p.label} — сообществ: ${p.count}`}</title>
                <circle cx={x} cy={y} r={Math.max(r, 9 * unit)} fill="transparent" />
                <circle cx={x} cy={y} r={r} fill={active ? '#ffffff' : p.count ? '#0a1b36' : 'rgba(10,27,54,0.35)'} stroke="#fff" strokeOpacity={p.count ? 1 : 0.55} strokeWidth={(active ? 3 : 1.4) * unit} />
              </g>
            );
          })}
        </g>
        <g aria-hidden="true" style={{ pointerEvents: 'none' }}>
          {points.filter(p => labelled.has(p.key)).map(p => {
            const [x, y] = project(p.lat, p.lon);
            return (
              <text key={p.key} x={x} y={y - (p.count ? 15 * dot : 8) * unit} textAnchor="middle" fontSize={font * unit} fontWeight={700}
                fill="#fff" stroke="#0a1b36" strokeWidth={3.5 * unit} paintOrder="stroke" fontFamily="Manrope, sans-serif">
                {p.label}{p.count ? ` · ${p.count}` : ''}
              </text>
            );
          })}
        </g>
      </svg>
    </div>
  );
};
