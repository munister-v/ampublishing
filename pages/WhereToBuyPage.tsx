import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../AppContext';
import { analytics } from '../services/analytics';
import { countryLabel, Store, useStores, visibleCountries } from '../services/stores';
import type { Book } from '../types';

const host = (url: string) => {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
};

const StoreCard: React.FC<{ store: Store; country: string; openLabel: string; books: Book[] }> = ({ store, country, openLabel, books }) => {
  const stocked = (store.books ?? []).map(id => books.find(b => b.id === id)).filter((b): b is Book => Boolean(b && b.coverUrl));
  return (
    <li style={{ ['--rx' as string]: '28px' }} className="rx group/card relative flex flex-col overflow-hidden bg-white/70 p-7 shadow-[0_30px_60px_-40px_rgba(14,23,38,.45)] ring-1 ring-primary/10 transition-shadow duration-500 hover:shadow-[0_40px_70px_-36px_rgba(14,23,38,.55)] md:p-10">
      <div className="flex h-24 items-center md:h-28">
        {store.logo ? (
          <img src={store.logo} alt={store.name} loading="lazy" decoding="async" className="max-h-full w-auto max-w-[220px] object-contain" />
        ) : (
          <span className="font-serif text-[2.6rem] leading-none md:text-[3.2rem]">{store.name}</span>
        )}
      </div>
      <p className="mt-3 text-[13px] text-primary/55">{store.city ? `${store.city} · ` : ''}{host(store.url)}</p>

      {stocked.length ? (
        <ul className="mt-8 flex items-end gap-3 md:gap-4" aria-label={store.name}>
          {stocked.map((b, i) => (
            <li key={b.id} className="w-[24%] max-w-[110px] transition-transform duration-500 ease-out group-hover/card:-translate-y-1" style={{ transitionDelay: `${i * 60}ms` }}>
              <Link to={`/product/${b.id}`} title={b.title} className="relative block aspect-[2/3]">
                <img src={b.coverUrl} alt={b.title} loading="lazy" decoding="async" className="h-full w-full object-cover shadow-[0_14px_22px_-12px_rgba(14,23,38,.6)]" />
                <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-[7%] bg-[linear-gradient(90deg,rgba(0,0,0,.25),rgba(255,255,255,.12)_50%,rgba(0,0,0,0))]" />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      <a
        href={store.url}
        target="_blank"
        rel="noopener"
        onClick={() => analytics.track('store_click', { store: store.name, country, destination: store.url })}
        aria-label={`${store.name} – ${openLabel}`}
        className="btn btn-dark mt-9 self-start"
      >
        {openLabel}
      </a>
    </li>
  );
};

export const WhereToBuyPage: React.FC = () => {
  const { t, language, books } = useApp();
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
              <h2 id={`st-${c.code}`} className="mb-6 font-serif text-[2rem] leading-none lg:col-span-3 lg:mb-0 lg:pt-2 lg:text-[2.4rem]">
                {countryLabel(c, language)}
              </h2>
              <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6 lg:col-span-9">
                {c.stores.map(s => (
                  <StoreCard key={s.id} store={s} country={c.code} openLabel={t('stores.open')} books={books} />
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
