import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Сцена первого экрана: книга и вещь с её обложки, снятые в Blender (исходники design/hero-blender).
 * Зимой стоят в снегу картины Шишкина, в остальное время года в песке.
 * Книга без своей сцены показывается обычной обложкой, см. hasHeroScene.
 */
const SCENES: Record<string, { file: string; flame?: [number, number] }> = {
  'v-tantse-delyuziy': { file: 'tanets', flame: [24.15, 71.4] },
  'seryy-dol': { file: 'seryy-dol' },
  'orden-ne-spravedlivosti': { file: 'orden' },
  'ambook-001': { file: 'ambook' },
};
export const hasHeroScene = (id?: string) => !!id && !!SCENES[id];

const src = (id: string, winter: boolean) => `${import.meta.env.BASE_URL}images/hero/${SCENES[id].file}-${winter ? 'snow' : 'sand'}.webp`;

type Props = { books: { id: string; title: string; author: string }[]; activeId: string; winter: boolean };

export const HeroScene: React.FC<Props> = ({ books, activeId, winter }) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const active = books.find(b => b.id === activeId);
  // Сцены остальных книг подгружаются после первой: переключатель меняет их без пустого кадра.
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    const id = window.setTimeout(() => setReady(true), 2500);
    return () => window.clearTimeout(id);
  }, []);
  // Лёгкая глубина: книга и лес сдвигаются за курсором на разное расстояние.
  React.useEffect(() => {
    const el = ref.current;
    const host = el?.parentElement;
    if (!el || !host) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = host.getBoundingClientRect();
        el.style.setProperty('--mx', (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
        el.style.setProperty('--my', (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
      });
    };
    const leave = () => { el.style.setProperty('--mx', '0'); el.style.setProperty('--my', '0'); };
    host.addEventListener('pointermove', move);
    host.addEventListener('pointerleave', leave);
    return () => { cancelAnimationFrame(raf); host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave); };
  }, []);

  return (
    <div ref={ref} className="hero-scene absolute inset-0 overflow-hidden">
      {winter ? (
        <picture>
          <source media="(max-width: 700px)" srcSet={`${import.meta.env.BASE_URL}images/hero/shishkin-1890-m.webp`} />
          <img src={`${import.meta.env.BASE_URL}images/hero/shishkin-1890.webp`} alt="" fetchPriority="high" decoding="async" className="hero-scene-back absolute inset-0 h-full w-full object-cover object-[60%_50%]" />
        </picture>
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,#F8EFDD_0%,#EADCC2_55%,#D9C8A8_100%)]" />
      )}
      {/* бумага переходит в картину позади книги: сама вещь остаётся чёткой */}
      <div className="absolute inset-0 hidden bg-[linear-gradient(90deg,#F5F2EB_0%,rgba(245,242,235,.6)_13%,rgba(245,242,235,0)_34%)] lg:block" />
      <div className="hero-scene-frame">
        {books.filter(b => SCENES[b.id] && (ready || b.id === activeId)).map(b => (
          <img key={b.id} src={src(b.id, winter)} alt="" width={1383} height={1176} decoding="async" fetchPriority={b.id === activeId ? 'high' : 'low'}
            className="absolute inset-0 h-full w-full transition-opacity duration-700 ease-out motion-reduce:transition-none" style={{ opacity: b.id === activeId ? 1 : 0 }} />
        ))}
        {SCENES[activeId]?.flame ? (
          <span aria-hidden="true" className="hero-flame" style={{ left: `${SCENES[activeId].flame![0]}%`, top: `${SCENES[activeId].flame![1]}%` }} />
        ) : null}
        {active ? (
          <Link to={`/product/${active.id}`} aria-label={`${active.title} - ${active.author}`} className="absolute left-[14%] top-[35%] z-10 h-[62%] w-[47%] rounded-[12px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary" />
        ) : null}
      </div>
    </div>
  );
};
