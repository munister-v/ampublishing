import React from 'react';

/**
 * Заголовок страницы со сценой справа (сцены сняты в Blender, исходники design/scenes).
 * Края сцены растворяются в фоне страницы, поэтому рамки нет. На телефоне сцена стоит над заголовком.
 */
type Scene = 'desk-day' | 'desk-night' | 'stage-day' | 'nib-day' | 'shelf-day';

export const PageHead: React.FC<{ title: React.ReactNode; subtitle?: React.ReactNode; scene: Scene; className?: string; children?: React.ReactNode }> = ({ title, subtitle, scene, className = '', children }) => {
  const night = scene.endsWith('night');
  const base = `${import.meta.env.BASE_URL}images/scenes/`;
  return (
    <div className={`relative isolate overflow-hidden ${night ? 'bg-primary text-white' : 'bg-[#F5F2EB] text-primary'} ${className}`}>
      <div aria-hidden="true" className={`print-hide relative -z-10 aspect-[1000/620] overflow-hidden after:absolute after:inset-x-0 after:bottom-0 after:h-1/5 after:bg-gradient-to-t after:to-transparent md:absolute md:inset-0 md:aspect-auto md:after:hidden ${night ? 'after:from-primary' : 'after:from-[#F5F2EB]'}`}>
        <picture>
          <source media="(max-width: 767px)" srcSet={`${base}${scene}-m.webp`} />
          <img src={`${base}${scene}.webp`} alt="" decoding="async" fetchPriority="high" className="drift h-full w-full object-cover object-[84%_80%] lg:object-[100%_80%]" />
        </picture>
        <span className={`absolute inset-0 hidden md:block lg:hidden ${night ? 'bg-[linear-gradient(90deg,#0E1726_20%,rgba(14,23,38,.6)_50%,rgba(14,23,38,0)_80%)]' : 'bg-[linear-gradient(90deg,#F5F2EB_20%,rgba(245,242,235,.7)_50%,rgba(245,242,235,0)_80%)]'}`} />
      </div>
      <div className="px-5 pb-12 pt-1 md:flex md:min-h-[min(43vw,620px)] md:flex-col md:justify-center md:px-12 md:py-8">
        <div className="md:max-w-[46%] lg:max-w-[44%]">
          <h1 className="break-words font-serif text-[2.9rem] leading-[0.95] tracking-[-0.015em] md:text-[clamp(2.9rem,5.4vw,5.6rem)]">{title}</h1>
          {subtitle ? <p className={`mt-6 max-w-[30rem] text-[17px] leading-relaxed md:text-[18.5px] ${night ? 'text-white/75' : 'text-primary/75'}`}>{subtitle}</p> : null}
          {children}
        </div>
      </div>
    </div>
  );
};
