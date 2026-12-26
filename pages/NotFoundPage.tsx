
import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../AppContext';

export const NotFoundPage: React.FC = () => {
  const { t } = useApp();

  return (
    <div className="relative isolate flex min-h-[calc(100vh-80px)] items-end overflow-hidden bg-primary pt-[58px] text-white md:items-center md:pt-[76px]">
      <picture aria-hidden="true">
        <source media="(max-width: 767px)" srcSet={`${import.meta.env.BASE_URL}images/scenes/desk-night-m.webp`} />
        <img src={`${import.meta.env.BASE_URL}images/scenes/desk-night.webp`} alt="" className="absolute inset-x-0 top-[58px] -z-10 h-[46%] w-full object-cover object-[80%_50%] md:inset-0 md:h-full md:object-right" />
      </picture>
      <div className="animate-fade-up px-5 pb-20 md:px-12 md:pb-0 xl:pl-20">
        <h1 className="font-serif text-[6rem] leading-none text-accent [font-variant-numeric:lining-nums] md:text-[10rem]">{t('error.not_found.title')}</h1>
        <h2 className="mt-2 max-w-[10em] font-serif text-[2.4rem] md:max-w-[7em] leading-[1.02] md:text-[3.6rem]">{t('error.not_found.subtitle')}</h2>
        <p className="mt-5 max-w-md text-[17px] leading-relaxed text-white/75">{t('error.not_found.desc')}</p>
        <Link to="/" className="btn mt-9 bg-accent text-primary hover:bg-white">{t('error.not_found.back')}</Link>
      </div>
    </div>
  );
};
