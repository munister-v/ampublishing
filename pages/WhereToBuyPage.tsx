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
  <li className="border-b border-r border-primary/10">
    <a
      href={store.url}
      target="_blank"
      rel="noopener"
      onClick={() => analytics.track('store_click', { store: store.name, country, destination: store.url })}
      aria-label={`${store.name}${store.city ? `, ${store.city}` : ''} – ${openLabel}`}
      className="group flex h-full min-h-[150px] md:min-h-[190px] flex-col justify-between gap-8 bg-white/60 px-5 py-6 transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-primary md:px-7"
    >
      <span className="flex h-14 items-center">
        {store.logo ? (
          <img src={store.logo} alt="" loading="lazy" decoding="async" className="max-h-full max-w-[70%] object-contain" />
        ) : (
          <span className="font-serif text-2xl leading-tight md:text-[1.7rem]">{store.name}</span>
        )}
      </span>
      <span className="flex items-end justify-between gap-3">
        <span className="min-w-0">
          {store.logo ? <span className="block font-serif text-lg leading-snug">{store.name}</span> : null}
          <span className="block truncate font-mono text-[12px] uppercase tracking-[0.14em] text-primary/65">{store.city || host(store.url)}</span>
        </span>
        <ArrowUpRight size={18} aria-hidden="true" className="shrink-0 text-primary/45 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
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
      <header className="border-b border-primary/15 bg-white px-5 py-12 md:px-12 md:py-20">
        <h1 className="font-serif text-4xl leading-none md:text-6xl">{t('stores.title')}</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-primary/60 md:text-xl">{t('stores.lead')}</p>
        {countries.length > 1 ? (
          <nav className="mt-8 flex flex-wrap gap-2" aria-label={t('stores.countries')}>
            {countries.map(c => (
              <a
                key={c.code}
                href={`#${c.code.toLowerCase()}`}
                className="inline-flex min-h-[44px] items-center rounded-full border border-primary/25 px-5 font-mono text-[12px] uppercase tracking-[0.14em] transition-colors hover:border-primary hover:bg-primary hover:text-white"
              >
                {countryLabel(c, language)}
              </a>
            ))}
          </nav>
        ) : null}
      </header>

      <div>
        {data === null ? (
          <p className="min-h-[30vh] px-5 py-12 font-mono text-xs uppercase tracking-[0.18em] text-primary/50 md:px-12" aria-busy="true">…</p>
        ) : countries.length === 0 ? (
          <p className="px-5 py-12 font-serif text-2xl md:px-12">{t('stores.empty')}</p>
        ) : (
          countries.map(c => (
            <section key={c.code} id={c.code.toLowerCase()} className="scroll-mt-24 border-b border-primary/15" aria-labelledby={`st-${c.code}`}>
              <h2 id={`st-${c.code}`} className="flex items-baseline gap-3 border-b border-primary/15 px-5 py-8 font-serif text-3xl md:px-12 md:py-10 md:text-4xl">
                {countryLabel(c, language)}
                <span className="font-mono text-[12px] text-primary/55">{c.stores.length}</span>
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {c.stores.map(s => (
                  <StoreCard key={s.id} store={s} country={c.code} openLabel={t('stores.open')} />
                ))}
              </ul>
            </section>
          ))
        )}

        <section className="flex flex-col items-start justify-between gap-5 bg-white px-5 py-10 sm:flex-row sm:items-center md:px-12 md:py-12">
          <p className="max-w-xl font-serif text-2xl leading-snug">{t('stores.direct')}</p>
          <Link
            to="/catalog"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full bg-primary px-6 font-mono text-[12px] uppercase tracking-[0.16em] text-white transition-colors hover:bg-secondary"
          >
            {t('nav.catalog')}
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </section>
      </div>
    </div>
  );
};
