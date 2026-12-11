import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../AppContext';
import { analytics } from '../services/analytics';
import { countryLabel, Store, useStores, visibleCountries } from '../services/stores';

const host = (url: string) => {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
};

const StoreCard: React.FC<{ store: Store; country: string; openLabel: string }> = ({ store, country, openLabel }) => (
  <li className="border-b border-primary/15">
    <a
      href={store.url}
      target="_blank"
      rel="noopener"
      onClick={() => analytics.track('store_click', { store: store.name, country, destination: store.url })}
      aria-label={`${store.name}${store.city ? `, ${store.city}` : ''} – ${openLabel}`}
      className="group flex min-h-[96px] items-center justify-between gap-6 py-6 transition-colors focus-visible:outline-none md:min-h-[120px]"
    >
      <span className="flex min-w-0 items-center gap-5">
        {store.logo ? <img src={store.logo} alt="" loading="lazy" decoding="async" className="h-10 w-auto max-w-[120px] object-contain" /> : null}
        <span className="min-w-0">
          <span className="block font-serif text-[2rem] leading-none transition-colors duration-300 group-hover:text-[#8A6A36] md:text-[2.8rem]">{store.name}</span>
          <span className="mt-2 block truncate text-[13px] text-primary/55">{store.city ? `${store.city} · ` : ''}{host(store.url)}</span>
        </span>
      </span>
      <span className="btn btn-sm btn-line shrink-0 group-hover:border-primary group-hover:bg-primary group-hover:text-white group-focus-visible:border-primary group-focus-visible:bg-primary group-focus-visible:text-white">{openLabel}</span>
    </a>
  </li>
);

export const WhereToBuyPage: React.FC = () => {
  const { t, language } = useApp();
  const data = useStores();
  const countries = visibleCountries(data);

  return (
    <div className="bg-[#F5F2EB] pt-[58px] md:pt-[76px]">
      <header className="border-b border-primary/10 px-5 pb-12 pt-14 md:px-12 md:pb-20 md:pt-24">
        <h1 className="font-serif text-[2.8rem] leading-[0.95] tracking-[-0.015em] md:text-[5rem]">{t('stores.title')}</h1>
        <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-primary/70 md:text-xl">{t('stores.lead')}</p>
        {countries.length > 1 ? (
          <nav className="mt-8 flex flex-wrap gap-2" aria-label={t('stores.countries')}>
            {countries.map(c => (
              <a
                key={c.code}
                href={`#${c.code.toLowerCase()}`}
                className="btn btn-sm btn-line"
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
            <section key={c.code} id={c.code.toLowerCase()} className="scroll-mt-24 grid grid-cols-1 gap-x-12 px-5 py-12 md:px-12 md:py-16 lg:grid-cols-12" aria-labelledby={`st-${c.code}`}>
              <h2 id={`st-${c.code}`} className="mb-4 text-[12px] font-semibold uppercase tracking-[0.14em] text-primary/55 lg:col-span-3 lg:mb-0 lg:pt-10">
                {countryLabel(c, language)}
              </h2>
              <ul className="border-t border-primary/15 lg:col-span-9">
                {c.stores.map(s => (
                  <StoreCard key={s.id} store={s} country={c.code} openLabel={t('stores.open')} />
                ))}
              </ul>
            </section>
          ))
        )}

        <section className="flex flex-col items-start justify-between gap-6 border-t border-primary/10 px-5 py-14 sm:flex-row sm:items-center md:px-12 md:py-20">
          <p className="max-w-xl font-serif text-[2rem] leading-tight md:text-[2.6rem]">{t('stores.direct')}</p>
          <Link
            to="/catalog"
            className="btn btn-dark shrink-0"
          >
            {t('nav.catalog')}
          </Link>
        </section>
      </div>
    </div>
  );
};
