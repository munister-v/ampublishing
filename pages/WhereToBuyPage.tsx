import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useApp } from '../AppContext';
import { analytics } from '../services/analytics';
import { countryLabel, Store, useStores, visibleCountries } from '../services/stores';

const host = (url: string) => {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
};

const StoreCard: React.FC<{ store: Store; country: string; openLabel: string }> = ({ store, country, openLabel }) => (
  <li>
    <a
      href={store.url}
      target="_blank"
      rel="noopener"
      onClick={() => analytics.track('store_click', { store: store.name, country, destination: store.url })}
      aria-label={`${store.name}${store.city ? `, ${store.city}` : ''} – ${openLabel}`}
      className="group flex h-full flex-col border border-primary/15 bg-white transition-colors hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <span className="flex aspect-[3/2] items-center justify-center border-b border-primary/10 p-5 sm:p-7">
        {store.logo ? (
          <img src={store.logo} alt="" loading="lazy" decoding="async" className="max-h-full max-w-full object-contain" />
        ) : (
          <span className="text-center font-serif text-2xl leading-tight sm:text-3xl">{store.name}</span>
        )}
      </span>
      <span className="flex flex-1 items-end justify-between gap-3 p-4 sm:p-5">
        <span className="min-w-0">
          <span className="block font-serif text-lg leading-snug sm:text-xl">{store.name}</span>
          <span className="mt-1 block truncate font-mono text-[12px] uppercase tracking-[0.14em] text-primary/55">
            {store.city || host(store.url)}
          </span>
        </span>
        <ArrowUpRight size={20} aria-hidden="true" className="shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </span>
    </a>
  </li>
);

export const WhereToBuyPage: React.FC = () => {
  const { t, language } = useApp();
  const data = useStores();
  const countries = visibleCountries(data);

  return (
    <div className="bg-[#F4F4F0] pt-[58px] md:pt-[76px]">
      <header className="relative overflow-hidden bg-primary px-6 py-16 text-white md:py-24">
        <div className="container relative z-10 mx-auto max-w-5xl">
          <h1 className="mb-5 font-serif text-5xl leading-[0.95] md:text-7xl">{t('stores.title')}</h1>
          <p className="max-w-2xl text-lg font-light text-gray-300 md:text-xl">{t('stores.lead')}</p>
          {countries.length > 1 ? (
            <nav className="mt-8 flex flex-wrap gap-2" aria-label={t('stores.countries')}>
              {countries.map(c => (
                <a
                  key={c.code}
                  href={`#${c.code.toLowerCase()}`}
                  className="inline-flex min-h-[44px] items-center border border-white/35 px-4 text-[13px] font-bold uppercase tracking-[0.16em] transition-colors hover:bg-white hover:text-primary"
                >
                  {countryLabel(c, language)}
                </a>
              ))}
            </nav>
          ) : null}
        </div>
      </header>

      <div className="container mx-auto max-w-5xl space-y-14 px-5 py-12 md:px-6 md:py-20">
        {data === null ? (
          <p className="min-h-[30vh] font-mono text-xs uppercase tracking-[0.22em] text-gray-400" aria-busy="true">…</p>
        ) : countries.length === 0 ? (
          <p className="font-serif text-2xl">{t('stores.empty')}</p>
        ) : (
          countries.map(c => (
            <section key={c.code} id={c.code.toLowerCase()} className="scroll-mt-24" aria-labelledby={`st-${c.code}`}>
              <h2 id={`st-${c.code}`} className="mb-6 flex items-baseline gap-3 border-b border-primary pb-3 font-serif text-3xl md:text-4xl">
                {countryLabel(c, language)}
                <span className="font-mono text-[13px] text-primary/50">{c.stores.length}</span>
              </h2>
              <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
                {c.stores.map(s => (
                  <StoreCard key={s.id} store={s} country={c.code} openLabel={t('stores.open')} />
                ))}
              </ul>
            </section>
          ))
        )}

        <section className="flex flex-col items-start justify-between gap-5 border border-primary bg-white p-6 sm:flex-row sm:items-center md:p-8">
          <p className="font-serif text-2xl leading-snug">{t('stores.direct')}</p>
          <Link
            to="/catalog"
            className="inline-flex min-h-[48px] shrink-0 items-center gap-3 bg-primary px-6 text-[12px] font-bold uppercase tracking-[0.22em] text-white transition-colors hover:bg-accent hover:text-primary"
          >
            {t('nav.catalog')}
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </section>
      </div>
    </div>
  );
};
