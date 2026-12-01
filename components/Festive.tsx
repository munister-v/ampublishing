import React, { useEffect, useRef } from 'react';
import { useApp } from '../AppContext';

/**
 * Новогоднее настроение. Включается само с 1 декабря по 12 января и само гаснет.
 * Для проверки вне сезона: ?festive=1 (включить) или ?festive=0 (выключить).
 */
export const isFestive = (now: Date = new Date()): boolean => {
  try {
    const q = new URLSearchParams(window.location.search).get('festive');
    if (q === '1') return true;
    if (q === '0') return false;
  } catch {
    /* no window / no URL — fall through to the calendar */
  }
  const m = now.getMonth(); // 0 = Jan
  return m === 11 || (m === 0 && now.getDate() <= 12);
};

const WHITE = '232, 237, 242';
const GOLD = '201, 166, 107';

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number;
  sway: number;
  phase: number;
  alpha: number;
  rgb: string;
}

/**
 * Редкий тонкий снег на canvas: 16–44 хлопьев по площади блока, медленно и с лёгким
 * покачиванием, часть золотых. Не ловит клики, стоит на паузе вне экрана и вкладке в фоне,
 * при `prefers-reduced-motion` не рисуется совсем. Кладётся в `relative`-контейнер.
 */
export const Snow: React.FC<{ className?: string; density?: number }> = ({ className, density = 1 }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host || !isFestive()) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let flakes: Flake[] = [];
    let raf = 0;
    let last = 0;
    let onScreen = true;

    const spawn = (fromTop: boolean): Flake => {
      const near = Math.random() < 0.22; // немного крупных, «ближних»
      return {
        x: Math.random() * w,
        y: fromTop ? -6 : Math.random() * h,
        r: near ? 1.9 + Math.random() * 1.1 : 0.8 + Math.random() * 0.8,
        vy: near ? 16 + Math.random() * 10 : 9 + Math.random() * 9,
        sway: 6 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
        alpha: near ? 0.6 + Math.random() * 0.3 : 0.4 + Math.random() * 0.3,
        rgb: Math.random() < 0.2 ? GOLD : WHITE,
      };
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.max(12, Math.min(44, Math.round(((w * h) / 11000) * density)));
      flakes = Array.from({ length: count }, () => spawn(false));
    };

    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (!onScreen || document.hidden) {
        last = t;
        return;
      }
      const dt = Math.min((t - last) / 1000 || 0, 0.05);
      last = t;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.vy * dt;
        f.phase += dt * 0.7;
        const x = f.x + Math.sin(f.phase) * f.sway;
        if (f.y > h + 6) flakes[i] = spawn(true);
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${f.rgb}, ${f.alpha})`;
        ctx.fill();
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; });
    io.observe(host);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  if (!isFestive()) return null;
  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${className ?? ''}`} />;
};

/** Тонкая золотая гирлянда по верхнему краю тёмной секции (кладётся в `relative`-контейнер). */
export const Garland: React.FC = () => {
  if (!isFestive()) return null;
  return (
    <div aria-hidden="true" className="garland">
      <i className="garland-wire" />
      <i className="garland-a" />
      <i className="garland-b" />
    </div>
  );
};

/** Тихая строка-поздравление: золотой курсив Cormorant между двумя звёздочками. */
export const FestiveGreeting: React.FC<{ className?: string }> = ({ className }) => {
  const { t } = useApp();
  if (!isFestive()) return null;
  return (
    <span className={`font-serif text-[17px] normal-case italic tracking-normal text-accent ${className ?? ''}`}>
      <span aria-hidden="true" className="mr-2 text-[11px] not-italic">✦</span>
      {t('festive.greeting') as string}
      <span aria-hidden="true" className="ml-2 text-[11px] not-italic">✦</span>
    </span>
  );
};
