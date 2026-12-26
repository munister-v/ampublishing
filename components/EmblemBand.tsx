import React from 'react';

/**
 * Золотой знак издательства в конце страницы (снят в Blender, design/scenes: band и glint).
 * Свет бежит по металлу за курсором, на телефоне – вместе с прокруткой: пять снимков
 * одного и того же блика складываются с кадром, --g говорит, какой из них сейчас горит.
 */
const base = `${import.meta.env.BASE_URL}images/scenes/`;

export const EmblemBand: React.FC<{ className?: string }> = ({ className = '' }) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const [near, setNear] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: '600px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || !near || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    let now = 0;
    let goal = 1.4;
    const tick = () => {
      now += (goal - now) * 0.075;
      el.style.setProperty('--g', now.toFixed(3));
      raf = Math.abs(goal - now) > 0.004 ? requestAnimationFrame(tick) : 0;
    };
    const go = (g: number) => { goal = Math.max(0, Math.min(4, g)); if (!raf) raf = requestAnimationFrame(tick); };
    const host = el.parentElement ?? el;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      go(((e.clientX - r.left) / r.width) * 4.4 - 0.2);
    };
    const scroll = () => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      go((1 - (r.top + r.height * 0.4) / window.innerHeight) * 4);
    };
    scroll();
    host.addEventListener('pointermove', move);
    window.addEventListener('scroll', scroll, { passive: true });
    return () => { cancelAnimationFrame(raf); host.removeEventListener('pointermove', move); window.removeEventListener('scroll', scroll); };
  }, [near]);
  return (
    <div ref={ref} aria-hidden="true" className={`emblem-band ${className}`}>
      <div className="emblem-band-in">
        {near ? (
          <>
            <img src={`${base}emblem-night.webp`} alt="" width={2400} height={960} decoding="async" draggable={false} />
            {[0, 1, 2, 3, 4].map(k => (
              <img key={k} src={`${base}emblem-glint-${k}.webp`} alt="" width={1200} height={480} decoding="async" draggable={false} className="emblem-glint" style={{ ['--k' as string]: k }} />
            ))}
          </>
        ) : null}
      </div>
    </div>
  );
};
