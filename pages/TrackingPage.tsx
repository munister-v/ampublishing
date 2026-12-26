import React, { useEffect, useState } from 'react';
import { ArrowRight, AlertTriangle } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../AppContext';
import { buildDhlTrackingUrl } from '../utils/dhl';
import { analytics } from '../services/analytics';

/**
 * Публичная страница отслеживания: покупатель вводит номер посылки
 * (или приходит по ссылке /tracking?code=…) и попадает на страницу DHL.
 * Своего API отслеживания у статического сайта нет — и не нужно.
 */
export const TrackingPage: React.FC = () => {
  const { t, integrations, siteSettings } = useApp();
  const [searchParams] = useSearchParams();
  const [code, setCode] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const fromQuery = searchParams.get('code') || searchParams.get('tracking') || '';
    if (fromQuery) setCode(fromQuery);
  }, [searchParams]);

  const dhl = integrations?.dhl;
  const trimmed = code.trim();
  const url = dhl && trimmed ? buildDhlTrackingUrl(dhl, trimmed) : null;
  const looksValid = /^[A-Za-z0-9]{8,}$/.test(trimmed);
  const email = siteSettings?.contacts.email || 'info@ampublishing.org';

  return (
    <div className="bg-[#F5F2EB] pt-[58px] md:pt-[76px]">
      <header className="relative overflow-hidden bg-primary text-white">
        <div className="container mx-auto grid max-w-6xl items-center gap-4 px-6 py-14 md:grid-cols-[1.1fr_.9fr] md:py-20">
          <div>
            <h1 className="mb-5 font-serif text-[2.9rem] leading-[0.95] tracking-[-0.015em] md:text-[4.4rem]">{t('tracking.title')}</h1>
            <p className="max-w-xl text-[17px] leading-relaxed text-white/75 md:text-[18.5px]">{t('tracking.subtitle')}</p>
          </div>
          <img src={`${import.meta.env.BASE_URL}images/scenes/letter.webp`} alt="" width={840} height={620} decoding="async" className="-order-1 mx-auto w-[260px] md:order-none md:w-full md:max-w-[440px]" />
        </div>
      </header>

      <div className="container mx-auto px-6 py-16 max-w-3xl">
        <form
          onSubmit={e => {
            e.preventDefault();
            setTouched(true);
            if (!url || !looksValid) return;
            analytics.track('dhl_tracking_click', { source: 'tracking_page' });
            window.open(url, '_blank', 'noopener');
          }}
          className="plate space-y-6 bg-white p-7 md:p-12"
        >
          <label className="block">
            <span className="block mb-3 text-[14.5px] text-primary/65">
              {t('tracking.field')}
            </span>
            <input
              value={code}
              onChange={e => setCode(e.target.value)}
              placeholder="00340434161094042557"
              className="w-full bg-transparent border-b border-primary py-3 font-mono text-lg md:text-2xl focus:outline-none focus:border-accent transition-colors"
            />
          </label>

          {touched && trimmed && !looksValid ? (
            <p className="flex items-center gap-2 text-sm text-amber-700">
              <AlertTriangle size={14} /> {t('tracking.invalid')}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={!trimmed}
            className="btn btn-dark w-full disabled:opacity-50"
          >
            {t('tracking.submit')}
          </button>

          <p className="text-[14px] leading-relaxed text-primary/65">
            {t('tracking.help')}{' '}
            <a href={`mailto:${email}`} className="underline hover:text-primary">{email}</a>
          </p>
        </form>
      </div>
    </div>
  );
};
