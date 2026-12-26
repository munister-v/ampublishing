import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Сцена первого экрана: выбранная книга стоит впереди вместе с вещью со своей обложки,
 * остальные ждут позади. Нажатие на дальнюю книгу выводит её вперёд.
 * Всё снято в Blender (исходники design/hero-blender: hero.py – передний план, far.py – дальние
 * книги, dunes.py – пески). Зимой это снег картины Шишкина, в остальное время года дюны.
 * Книга без своей сцены показывается обычной обложкой, см. hasHeroScene.
 */
const SCENES: Record<string, { file: string; flame?: [number, number] }> = {
  'v-tantse-delyuziy': { file: 'tanets', flame: [24.15, 71.4] },
  'seryy-dol': { file: 'seryy-dol' },
  'orden-ne-spravedlivosti': { file: 'orden' },
  'ambook-001': { file: 'ambook' },
};
export const hasHeroScene = (id?: string) => !!id && !!SCENES[id];

const base = `${import.meta.env.BASE_URL}images/hero/`;
const src = (id: string, winter: boolean, far = false) => `${base}${SCENES[id].file}-${winter ? 'snow' : 'sand'}${far ? '-far' : ''}.webp`;

type Props = {
  books: { id: string; title: string; author: string }[];
  activeId: string;
  winter: boolean;
  onPick?: (id: string) => void;
};

export const HeroScene: React.FC<Props> = ({ books, activeId, winter, onPick }) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const cast = books.filter(b => SCENES[b.id]);
  const active = cast.find(b => b.id === activeId);
  // Крупные сцены остальных книг подгружаются после первой: книга выходит вперёд без пустого кадра.
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    const id = window.setTimeout(() => setReady(true), 1800);
    return () => window.clearTimeout(id);
  }, []);
  // Глубина: лес, дальние книги и передняя сдвигаются за курсором и прокруткой на разное расстояние.
  React.useEffect(() => {
    const el = ref.current;
    const host = el?.parentElement;
    if (!el || !host || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    let mx = 0;
    let my = 0;
    const draw = () => {
      raf = 0;
      el.style.setProperty('--mx', mx.toFixed(3));
      el.style.setProperty('--my', my.toFixed(3));
      el.style.setProperty('--sy', String(Math.min(window.scrollY, 1000)));
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(draw); };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      my = ((e.clientY - r.top) / r.height - 0.5) * 2;
      ask();
    };
    const leave = () => { mx = 0; my = 0; ask(); };
    host.addEventListener('pointermove', move);
    host.addEventListener('pointerleave', leave);
    window.addEventListener('scroll', ask, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerleave', leave);
      window.removeEventListener('scroll', ask);
    };
  }, []);
  // На телефоне книги перелистываются пальцем.
  const touch = React.useRef<{ x: number; y: number } | null>(null);
  const step = (dir: number) => {
    const i = cast.findIndex(b => b.id === activeId);
    if (i >= 0 && cast.length > 1) onPick?.(cast[(i + dir + cast.length) % cast.length].id);
  };

  let slot = 0;
  return (
    <div
      ref={ref}
      className="hero-scene absolute inset-0 overflow-hidden"
      onTouchStart={e => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
      onTouchEnd={e => {
        const s = touch.current;
        touch.current = null;
        if (!s) return;
        const dx = e.changedTouches[0].clientX - s.x;
        const dy = e.changedTouches[0].clientY - s.y;
        if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.6) step(dx < 0 ? 1 : -1);
      }}
    >
      <picture>
        <source media="(max-width: 700px)" srcSet={`${base}${winter ? 'shishkin-1890' : 'dunes'}-m.webp`} />
        <img src={`${base}${winter ? 'shishkin-1890' : 'dunes'}.webp`} alt="" fetchPriority="high" decoding="async" className="hero-scene-back absolute inset-0 h-full w-full object-cover object-[60%_50%]" />
      </picture>
      {/* бумага, на которой стоит текст, редеет к лесу, как туман */}
      <div className="hero-haze absolute inset-0 hidden lg:block" />
      <div className="hero-stage">
        <div className="hero-scene-frame">
          {cast.map(b => {
            const front = b.id === activeId;
            const place = front ? 'front' : String(slot++);
            return (
              <button
                key={b.id}
                type="button"
                data-slot={place}
                disabled={front}
                aria-hidden={front || undefined}
                tabIndex={front ? -1 : undefined}
                aria-label={`${b.title} - ${b.author}`}
                onClick={() => onPick?.(b.id)}
                className="hero-far group"
              >
                <img src={src(b.id, winter, true)} alt="" width={480} height={456} decoding="async" draggable={false} className="h-full w-full" />
                <span aria-hidden="true" className="hero-far-name">{b.title}</span>
              </button>
            );
          })}
          <div className="hero-front">
            {cast.filter(b => ready || b.id === activeId).map(b => (
              <img key={b.id} src={src(b.id, winter)} alt="" width={1383} height={1176} decoding="async" draggable={false} fetchPriority={b.id === activeId ? 'high' : 'low'} data-on={b.id === activeId || undefined} />
            ))}
          </div>
          {SCENES[activeId]?.flame ? (
            <span key={activeId} aria-hidden="true" className="hero-flame" style={{ left: `${SCENES[activeId].flame![0]}%`, top: `${SCENES[activeId].flame![1]}%` }} />
          ) : null}
          {active ? (
            <Link to={`/product/${active.id}`} aria-label={`${active.title} - ${active.author}`} style={{ ['--rx' as string]: '10px' }} className="rx absolute left-[29%] top-[35%] z-10 h-[57%] w-[34%] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary" />
          ) : null}
        </div>
      </div>
    </div>
  );
};
