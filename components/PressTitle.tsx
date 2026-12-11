import React from 'react';

/**
 * Заголовок первого экрана как оттиск с печатного станка: неровный край буквы,
 * зерно краски и вторая краска (золото), чуть сбитая по приводке.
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
  // Зерно задано в единицах рисунка: на узком экране оно мельчает и рябит, поэтому там непропечаток меньше.
  const [narrow, setNarrow] = React.useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches);
  React.useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)');
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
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
  const inkHoles = narrow ? '-26 19.6' : '-16 11.4';
  const goldHoles = narrow ? '-24 18' : '-15 10.8';

  return (
    <h1 aria-label={label} className={className}>
      <svg viewBox={`0 0 ${fit.width} 362`} role="presentation" aria-hidden="true" className="press-title block h-auto w-full overflow-visible">
        <defs>
          {/* Чёрная краска: край буквы чуть рваный, внутри редкие непропечатки */}
          <filter id={ink} x="-5%" y="-10%" width="110%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="4" result="edge" />
            <feDisplacementMap in="SourceGraphic" in2="edge" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="rough" />
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="9" result="grain" />
            <feColorMatrix in="grain" type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${inkHoles}`} result="holes" />
            <feComposite in="rough" in2="holes" operator="in" result="speckled" />
            <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="1" seed="2" result="tone" />
            <feColorMatrix in="tone" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.7 0.62" result="press" />
            <feComposite in="speckled" in2="press" operator="in" />
          </filter>
          {/* Золото: мягче, с более крупным зерном */}
          <filter id={gold} x="-5%" y="-10%" width="110%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="7" result="edge" />
            <feDisplacementMap in="SourceGraphic" in2="edge" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="rough" />
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="3" result="grain" />
            <feColorMatrix in="grain" type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${goldHoles}`} result="holes" />
            <feComposite in="rough" in2="holes" operator="in" />
          </filter>
        </defs>

        <g className="press-line press-line-1" fontFamily="'Cormorant Garamond', Georgia, serif" fontWeight={600} fontSize={212} letterSpacing={-2}>
          {/* приводка: бледный оттиск золотом под чёрным */}
          <text x={9} y={181} fill="#C9A25A" opacity={0.22} filter={`url(#${gold})`}>{first}</text>
          <text ref={line1} x={4} y={178} fill="#0E1726" filter={`url(#${ink})`}>{first}</text>
        </g>
        {second ? (
          <g className="press-line press-line-2" fontFamily="'Cormorant Garamond', Georgia, serif" fontStyle="italic" fontWeight={500} fontSize={212} letterSpacing={-1}>
            <text x={fit.indent + 4} y={332} fill="#0E1726" opacity={0.08} filter={`url(#${ink})`}>{second}</text>
            <text ref={line2} x={fit.indent} y={328} fill="#A57A35" filter={`url(#${gold})`}>{second}</text>
          </g>
        ) : null}
      </svg>
    </h1>
  );
};

/**
 * Печать издательства (как прежняя FoundedSeal: надпись по кругу медленно вращается,
 * в центре знак AM), но оттиснутая краской: рваный край, зерно, золото и синий.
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
          <filter id={`seal-${id}`} x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.08" numOctaves="2" seed="5" result="edge" />
            <feDisplacementMap in="SourceGraphic" in2="edge" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="rough" />
            <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="11" result="grain" />
            <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -15 10.6" result="holes" />
            <feComposite in="rough" in2="holes" operator="in" />
          </filter>
        </defs>
        <g filter={`url(#seal-${id})`}>
          <circle cx="100" cy="100" r="97" fill="none" stroke="#A57A35" strokeWidth="2.4" />
          <circle cx="100" cy="100" r="93" fill="none" stroke="#A57A35" strokeWidth="0.8" />
          <circle cx="100" cy="100" r="61" fill="none" stroke="#A57A35" strokeWidth="1.4" strokeDasharray="0.6 5" strokeLinecap="round" />
          <g className="motion-safe:animate-spin-slow [transform-origin:100px_100px]">
            <text fontFamily="Manrope, sans-serif" fontWeight={800} fontSize={size} letterSpacing="2.2" fill="#0E1726">
              <textPath href={`#ring-${id}`} textLength={length - 2} lengthAdjust="spacing">{unit}</textPath>
            </text>
          </g>
          <image href="/logo-dark.svg" x="64" y="66" width="72" height="68" preserveAspectRatio="xMidYMid meet" />
        </g>
      </svg>
    </div>
  );
};
