import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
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
export const Snow: React.FC<{ className?: string; density?: number; max?: number; crystals?: boolean }> = ({ className, density = 1, max = 44, crystals = false }) => {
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
      const count = Math.max(12, Math.min(max, Math.round(((w * h) / 11000) * density)));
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
        if (crystals && f.r > 1.9) {
          // Крупные «ближние» — шестилучевые снежинки; видны и на светлом фоне.
          const R = f.r * 2.6;
          ctx.save();
          ctx.translate(x, f.y);
          ctx.rotate(f.phase * 0.4);
          ctx.strokeStyle = f.rgb === GOLD ? `rgba(${GOLD}, 0.95)` : `rgba(150, 178, 212, ${Math.min(1, f.alpha + 0.2)})`;
          ctx.lineWidth = 1;
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (let k = 0; k < 3; k++) {
            const a = (k * Math.PI) / 3;
            const dx = Math.cos(a) * R;
            const dy = Math.sin(a) * R;
            ctx.moveTo(-dx, -dy);
            ctx.lineTo(dx, dy);
          }
          ctx.stroke();
          ctx.restore();
          continue;
        }
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${f.rgb}, ${f.alpha})`;
        ctx.fill();
        if (crystals) {
          // Тонкая голубая кайма: белая точка на светлой странице иначе не видна.
          ctx.strokeStyle = `rgba(140, 170, 210, ${f.alpha * 0.8})`;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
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
  }, [density, max, crystals]);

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
      {t('festive.greeting') as string}
    </span>
  );
};

/** Снег поверх всего сайта: лёгкая завеса за шапкой, не ловит клики. */
export const SnowFall: React.FC = () => {
  return null; // concept: снег только в первом экране
  if (!isFestive()) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[35]">
      <Snow density={1.1} max={70} crystals />
    </div>
  );
};

/** Цветная гирлянда под шапкой (кладётся внутрь fixed-шапки). */
export const HeaderLights: React.FC = () => {
  return null; // concept: шапка без гирлянды
  if (!isFestive()) return null;
  return (
    <div aria-hidden="true" className="lights">
      <i className="lights-wire" />
      <i className="lights-a" />
      <i className="lights-b" />
    </div>
  );
};

const Ball: React.FC<{ r: number; c1: string; c2: string; band?: boolean }> = ({ r, c1, c2, band }) => (
  <svg width={r * 2 + 6} height={r * 2 + 14} viewBox={`0 0 ${r * 2 + 6} ${r * 2 + 14}`} className="block">
    <rect x={r + 3 - 2.5} y="0" width="5" height="5" rx="1" fill="#C9A66B" />
    <path d={`M${r + 3} 5 v3`} stroke="#C9A66B" strokeWidth="1" />
    <circle cx={r + 3} cy={r + 11} r={r} fill={c1} />
    <circle cx={r + 3} cy={r + 11} r={r} fill={c2} fillOpacity=".35" />
    {band ? <path d={`M${3 + 1} ${r + 11} Q${r + 3} ${r + 15} ${r * 2 + 2} ${r + 11}`} stroke="#F3E3BE" strokeWidth="1.2" fill="none" strokeOpacity=".8" /> : null}
    <ellipse cx={r + 3 - r * 0.38} cy={r + 11 - r * 0.42} rx={r * 0.22} ry={r * 0.36} fill="#fff" fillOpacity=".55" transform={`rotate(-30 ${r + 3 - r * 0.38} ${r + 11 - r * 0.42})`} />
  </svg>
);

/** Три шара на нитях у верхней кромки тёмной панели (кладётся в `relative`-контейнер). */
export const Baubles: React.FC = () => {
  if (!isFestive()) return null;
  const strings: { left: string; len: number; delay: string; node: React.ReactNode }[] = [
    { left: '14%', len: 54, delay: '0s', node: <Ball r={17} c1="#B3263A" c2="#E5495B" band /> },
    { left: '47%', len: 96, delay: '-1.8s', node: <Ball r={14} c1="#C9A66B" c2="#F3E3BE" /> },
    { left: '78%', len: 38, delay: '-3.2s', node: <Ball r={19} c1="#F3E3BE" c2="#C9A66B" band /> },
  ];
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-48 overflow-hidden">
      {strings.map((b, i) => (
        <div key={i} className="bauble" style={{ left: b.left, animationDelay: b.delay }}>
          <i className="mx-auto block w-px bg-accent/60" style={{ height: b.len }} />
          {b.node}
        </div>
      ))}
    </div>
  );
};

/** Бордовая полоса под первым экраном: поздравление и ход в каталог за подарком. */
export const FestiveStrip: React.FC = () => {
  const { t } = useApp();
  if (!isFestive()) return null;
  return (
    <Link
      to="/catalog"
      className="group relative flex items-center justify-between gap-4 overflow-hidden border-b border-primary bg-[#5E1220] px-5 py-4 text-[#F3E3BE] transition-colors duration-300 hover:bg-[#6E1526] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-accent md:px-12 md:py-5"
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.16] [background-image:radial-gradient(circle_at_20px_20px,#F3E3BE_1px,transparent_1.5px)] [background-size:44px_44px]" />
      <span className="relative flex min-w-0 items-center gap-3 md:gap-4">
        <span aria-hidden="true" className="shrink-0 text-lg text-accent">❄</span>
        <span className="min-w-0">
          <span className="block font-serif text-[1.35rem] leading-tight md:text-[1.7rem]">{t('festive.strip_title') as string}</span>
          <span className="mt-0.5 block font-mono text-[12px] uppercase tracking-[0.16em] text-[#F3E3BE]/75">{t('festive.strip_cta') as string}</span>
        </span>
      </span>
      <ArrowRight size={20} className="relative shrink-0 text-accent transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
    </Link>
  );
};

/** Сугроб на верхней кромке тёмного подвала: край в мягкую волну, как нанесённый снег. */
export const SnowDrift: React.FC = () => {
  if (!isFestive()) return null;
  return (
    <svg aria-hidden="true" viewBox="0 0 400 20" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-4 w-full md:h-5">
      <path d="M0 0H400V7C385 15 372 15 357 8C342 1 330 4 316 11C300 19 288 17 272 9C258 2 246 5 232 12C216 19 204 16 190 9C176 2 164 5 150 12C134 19 122 16 108 9C94 2 82 5 68 12C52 19 40 16 26 9C16 4 8 5 0 9Z" fill="#F5F2EB" />
      <circle cx="60" cy="14" r="1.1" fill="#F3E3BE" fillOpacity=".8" />
      <circle cx="210" cy="17" r="1" fill="#F3E3BE" fillOpacity=".8" />
      <circle cx="330" cy="15" r="1.1" fill="#F3E3BE" fillOpacity=".8" />
    </svg>
  );
};

const DAYS: Record<string, [string, string, string]> = {
  ru: ['день', 'дня', 'дней'],
  en: ['day', 'days', 'days'],
  de: ['Tag', 'Tage', 'Tagen'],
};
const UNTIL: Record<string, string> = { ru: 'До Нового года', en: 'Until New Year', de: 'Bis Neujahr' };

function daysLabel(n: number, lang: string): string {
  const f = DAYS[lang] ?? DAYS.en;
  if (lang === 'ru') {
    const a = n % 10, b = n % 100;
    return `${n} ${a === 1 && b !== 11 ? f[0] : a >= 2 && a <= 4 && (b < 12 || b > 14) ? f[1] : f[2]}`;
  }
  return `${n} ${n === 1 ? f[0] : f[1]}`;
}

/** Тонкая строка под первым экраном: поздравление, сколько дней до Нового года, ссылка на подарки. */
export const NewYearLine: React.FC = () => {
  const { t, language } = useApp();
  if (!isFestive()) return null;
  const now = new Date();
  const left = now.getMonth() === 11 ? Math.ceil((new Date(now.getFullYear() + 1, 0, 1).getTime() - now.getTime()) / 864e5) : 0;
  return (
    <Link to="/catalog" className="group relative isolate block overflow-hidden border-b border-primary/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-accent">
      <img src={`${import.meta.env.BASE_URL}images/winter/savrasov-1871.jpg`} alt="" loading="lazy" decoding="async" className="absolute inset-0 -z-20 h-full w-full object-cover object-[35%_64%] transition-transform duration-[1400ms] ease-out group-hover:scale-[1.03]" />
      <span aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(8,16,30,.85)_0%,rgba(8,16,30,.55)_50%,rgba(8,16,30,.1)_100%)]" />
      <span className="flex min-h-[190px] flex-col items-start justify-center gap-6 px-5 pb-10 pt-8 md:min-h-[230px] md:flex-row md:items-center md:justify-between md:px-12 md:pb-8">
        <span className="min-w-0">
          <span className="block font-serif text-[1.9rem] leading-[1.05] text-white md:text-[3rem]">{t('festive.strip_title') as string}</span>
          {left > 0 && (
            <span className="mt-4 flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.18em] text-white/70">
              <i aria-hidden="true" className="inline-block h-[5px] w-[5px] rotate-45 bg-accent" />
              {UNTIL[language] ?? UNTIL.en} · {daysLabel(left, language)}
            </span>
          )}
        </span>
        <span className="flex shrink-0 items-center gap-3 rounded-full border border-white/40 px-5 py-3 font-mono text-[12px] uppercase tracking-[0.16em] text-white transition-colors group-hover:border-accent group-hover:bg-accent group-hover:text-primary">
          {t('festive.strip_cta') as string}
          <ArrowRight size={14} aria-hidden="true" />
        </span>
      </span>
      <span aria-hidden="true" className="absolute bottom-2.5 right-5 font-mono text-[11px] uppercase tracking-[0.16em] text-white/55 md:right-12">А. Саврасов · Зимний пейзаж · 1871</span>
    </Link>
  );
};
