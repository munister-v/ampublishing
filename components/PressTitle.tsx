import React from 'react';

/**
 * Заголовок первого экрана как оттиск с печатного станка: неровный край буквы,
 * зерно краски и вторая краска (золото), чуть сбитая по приводке.
 * Текст для читалок — в aria-label у h1, сам рисунок скрыт от них.
 */
export const PressTitle: React.FC<{ first: string; second?: string; className?: string }> = ({ first, second, className = '' }) => {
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
  const inkHoles = narrow ? '-26 19.6' : '-16 11.4';
  const goldHoles = narrow ? '-24 18' : '-15 10.8';

  return (
    <h1 aria-label={label} className={className}>
      <svg viewBox="0 0 860 420" role="presentation" aria-hidden="true" className="press-title block h-auto w-full overflow-visible">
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
          <text x={4} y={178} fill="#0E1726" filter={`url(#${ink})`}>{first}</text>
        </g>
        {second ? (
          <g className="press-line press-line-2" fontFamily="'Cormorant Garamond', Georgia, serif" fontStyle="italic" fontWeight={500} fontSize={212} letterSpacing={-1}>
            <text x={116} y={390} fill="#0E1726" opacity={0.08} filter={`url(#${ink})`}>{second}</text>
            <text x={112} y={386} fill="#A57A35" filter={`url(#${gold})`}>{second}</text>
          </g>
        ) : null}
      </svg>
    </h1>
  );
};

/** Печать издательства: надпись по кругу и монограмма, оттиск золотой краской. */
export const PressSeal: React.FC<{ className?: string }> = ({ className = '' }) => {
  const id = React.useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className={`press-seal ${className}`}>
      <defs>
        <path id={`ring-${id}`} d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" />
        <filter id={`seal-${id}`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="5" result="edge" />
          <feDisplacementMap in="SourceGraphic" in2="edge" scale="1.6" xChannelSelector="R" yChannelSelector="G" result="rough" />
          <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="11" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -14 10" result="holes" />
          <feComposite in="rough" in2="holes" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#seal-${id})`} fill="#9A7232" stroke="#9A7232">
        <circle cx="100" cy="100" r="96" fill="none" strokeWidth="2.2" />
        <circle cx="100" cy="100" r="56" fill="none" strokeWidth="1.2" />
        <text fontFamily="Manrope, sans-serif" fontSize="15.5" fontWeight={700} letterSpacing="4.6" stroke="none">
          <textPath href={`#ring-${id}`} startOffset="0" textLength="458" lengthAdjust="spacing">AM PUBLISHING · BERLIN · MMXXVI ·</textPath>
        </text>
        <text x="100" y="117" textAnchor="middle" fontFamily="'Cormorant Garamond', serif" fontSize="50" fontWeight={600} stroke="none" letterSpacing="-1">AM</text>
      </g>
    </svg>
  );
};
