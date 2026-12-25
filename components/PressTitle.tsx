import React from 'react';

/**
 * Заголовок первого экрана как тиснение на переплёте: первая строка вдавлена в бумагу
 * чистой краской, вторая положена золотой фольгой, по которой один раз проходит свет.
 * Текст для читалок — в aria-label у h1, сам рисунок скрыт от них.
 */
const BASE_W = 860;
const INDENT = 112;

/**
 * Длинные строки (немецкий, английский) не вылезают за колонку: рисунок меряет строки
 * и расширяет viewBox, а вторая строка теряет отступ, если ей тесно.
 * onFit отдаёт масштаб (1 = как у короткого русского заголовка), чтобы печать уменьшалась вместе с ним.
 */
export const PressTitle: React.FC<{ first: string; second?: string; className?: string; onFit?: (scale: number) => void }> = ({ first, second, className = '', onFit }) => {
  const id = React.useId().replace(/:/g, '');
  const ink = `ink-${id}`;
  const gold = `gold-${id}`;
  const label = second ? `${first} ${second}` : first;
  const still = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const line1 = React.useRef<SVGTextElement>(null);
  const line2 = React.useRef<SVGTextElement>(null);
  const [fit, setFit] = React.useState({ width: BASE_W, indent: INDENT });
  React.useLayoutEffect(() => {
    let off = false;
    const measure = () => {
      if (off || !line1.current) return;
      const w1 = line1.current.getBBox().width;
      const w2 = line2.current ? line2.current.getBBox().width : 0;
      const indent = Math.max(4, Math.min(INDENT, BASE_W - 8 - w2));
      const width = Math.ceil(Math.max(BASE_W, 4 + w1 + 12, indent + w2 + 12));
      setFit(f => (f.width === width && f.indent === indent ? f : { width, indent }));
    };
    measure();
    document.fonts?.ready.then(measure);
    document.fonts?.addEventListener?.('loadingdone', measure);
    return () => { off = true; document.fonts?.removeEventListener?.('loadingdone', measure); };
  }, [first, second]);
  React.useEffect(() => { onFit?.(BASE_W / fit.width); }, [fit.width, onFit]);
  return (
    <h1 aria-label={label} className={className}>
      <svg viewBox={`0 0 ${fit.width} 362`} role="presentation" aria-hidden="true" className="press-title block h-auto w-full overflow-visible">
        <defs>
          {/* фольга: свет ложится полосами наискосок, как на настоящем тиснении */}
          <linearGradient id={gold} gradientUnits="userSpaceOnUse" x1={fit.indent} y1={330} x2={fit.indent + 560} y2={150}>
            <stop offset="0" stopColor="#8A6226" />
            <stop offset=".2" stopColor="#B8893F" />
            <stop offset=".34" stopColor="#DDBB78" />
            <stop offset=".44" stopColor="#A97A33" />
            <stop offset=".64" stopColor="#8F672A" />
            <stop offset=".8" stopColor="#CFA75F" />
            <stop offset="1" stopColor="#94692A" />
          </linearGradient>
          <linearGradient id={ink} gradientUnits="userSpaceOnUse" x1={-260} y1={330} x2={-60} y2={270}>
            <stop offset="0" stopColor="#FFF6DC" stopOpacity="0" />
            <stop offset=".5" stopColor="#FFF6DC" stopOpacity=".95" />
            <stop offset="1" stopColor="#FFF6DC" stopOpacity="0" />
            {still ? null : <animateTransform attributeName="gradientTransform" type="translate" from="0 0" to={`${fit.width + 400} 0`} begin="1.1s" dur="1.9s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".4 0 .2 1" />}
          </linearGradient>
        </defs>

        <g className="press-line press-line-1" fontFamily="'Cormorant Garamond', Georgia, serif" fontWeight={600} fontSize={212} letterSpacing={-4}>
          {/* светлый нижний край: буква вдавлена в бумагу */}
          <text x={4} y={180} fill="#FFFFFF">{first}</text>
          <text ref={line1} x={4} y={178} fill="#0E1726">{first}</text>
        </g>
        {second ? (
          <g className="press-line press-line-2" fontFamily="'Cormorant Garamond', Georgia, serif" fontStyle="italic" fontWeight={600} fontSize={212} letterSpacing={-3}>
            <text x={fit.indent - 1} y={326.4} fill="#FFF3D2">{second}</text>
            <text x={fit.indent + 1} y={329.8} fill="#5E3F12" opacity={0.75}>{second}</text>
            <text ref={line2} x={fit.indent} y={328} fill={`url(#${gold})`}>{second}</text>
            {still ? null : <text x={fit.indent} y={328} fill={`url(#${ink})`}>{second}</text>}
          </g>
        ) : null}
      </svg>
    </h1>
  );
};

/**
 * Печать издательства (как прежняя FoundedSeal: надпись по кругу медленно вращается,
 * в центре знак AM), тонкими линиями: золото и синий.
 */
export const PressSeal: React.FC<{ text: string; className?: string }> = ({ text, className = '' }) => {
  const id = React.useId().replace(/:/g, '');
  const R = 78;
  const length = 2 * Math.PI * R;
  const unit = `${text.toUpperCase()} ✦ `;
  const size = Math.max(10, Math.min(17, length / (unit.length * 0.92)));
  return (
    <div role="img" aria-label={text} className={`press-seal ${className}`}>
      <svg viewBox="0 0 200 200" aria-hidden="true" className="h-full w-full overflow-visible">
        <defs>
          <path id={`ring-${id}`} d={`M100,100 m-${R},0 a${R},${R} 0 1,1 ${R * 2},0 a${R},${R} 0 1,1 -${R * 2},0`} />
        </defs>
        <g>
          <circle cx="100" cy="100" r="97" fill="none" stroke="#A57A35" strokeWidth="1.2" />
          <circle cx="100" cy="100" r="61" fill="none" stroke="#A57A35" strokeWidth="1.4" strokeDasharray="0.6 5" strokeLinecap="round" />
          <g className="motion-safe:animate-spin-slow [transform-origin:100px_100px]">
            <text fontFamily="Manrope, sans-serif" fontWeight={600} fontSize={size} letterSpacing="2.2" fill="#0E1726">
              <textPath href={`#ring-${id}`} textLength={length - 2} lengthAdjust="spacing">{unit}</textPath>
            </text>
          </g>
          <image href="/logo-dark.svg" x="64" y="66" width="72" height="68" preserveAspectRatio="xMidYMid meet" />
        </g>
      </svg>
    </div>
  );
};
