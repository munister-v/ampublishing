
import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../AppContext';
import { ArrowUpRight, Instagram, Send } from 'lucide-react';
import { AndroidBadge } from './AndroidBadge';
import { FestiveGreeting } from './Festive';
import { EmblemBand } from './EmblemBand';
import { STORES_PATH, useHasStores } from '../services/stores';

/* Официальный бейдж Apple (public/app/app-store-badge-white.svg), без изменений.
   Параметры itscg/itsct – метка перехода с сайта в App Store Connect. */
const APP_STORE_URL = 'https://apps.apple.com/us/app/am-publishing/id6820372256?itscg=30200&itsct=apps_box_link&mttnsubad=6820372256';

export const Footer: React.FC = () => {
  const { t } = useApp();
  const hasStores = useHasStores();

  return (
    <footer className="relative overflow-hidden bg-primary text-white">

      {/* ── Mobile layout (< sm) ─────────────────────────────────────────── */}
      <div className="relative sm:hidden bg-primary">

        {/* Telegram CTA — mobile */}
        <div className="relative overflow-hidden px-6 pb-12">
          <EmblemBand className="-mx-6 h-[270px]" />
          <div className="relative z-10">
            <h3 className="max-w-sm font-serif text-[2rem] leading-[1.05]">
              {t('footer.subscribe_title')} <span className="text-accent">{t('footer.subscribe_span')}</span>
            </h3>
            <a
              href="https://t.me/ampublishingberlin"
              target="_blank"
              rel="noopener noreferrer"
              className="group mt-7 inline-flex min-h-12 items-center gap-3 rounded-full border border-white/30 px-6 py-3 transition-colors duration-200 hover:border-accent hover:bg-accent hover:text-primary"
            >
              <Send size={15} strokeWidth={1.7} className="flex-shrink-0 text-accent group-hover:text-primary" aria-hidden />
              <span className="font-mono text-[14px]">{t('footer.submit')}</span>
            </a>
          </div>
        </div>

        {/* Navigation — mobile (used to be desktop-only) */}
        <nav className="border-b border-white/10 px-6 py-8" aria-label={t('footer.directory')}>
          <img src="/logo-white.svg" alt="AM Publishing" className="mb-7 h-11 w-auto" draggable={false} />
          <ul className="grid grid-cols-2 gap-x-6 font-serif text-xl">
            {([
              ['/catalog', t('nav.catalog')],
              ...(hasStores ? [[STORES_PATH, t('nav.where_to_buy')]] : []),
              ['/our-authors', t('nav.our_authors')],
              ['/authors', t('nav.authors')],
              ['/about', t('nav.about')],
              ['/media', t('nav.media')],
              ['/tracking', t('tracking.title')],
            ] as [string, string][]).map(([to, label]) => (
              <li key={to}>
                <Link to={to} className="flex min-h-11 items-center border-b border-white/[0.07] transition-colors hover:text-accent">{label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* App Store — mobile */}
        <div className="border-b border-white/10 px-6 py-9">
          <div className="flex flex-wrap items-center gap-3">
            <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" aria-label={t('footer.app_alt')} className="inline-block leading-none active:opacity-80">
              <img src="/app/app-store-badge-white.svg" alt={t('footer.app_alt')} width={160} height={53} className="h-[53px] w-auto" loading="lazy" />
            </a>
            <AndroidBadge />
          </div>
        </div>

        {/* Низ подвала на телефоне: соцсети, правовые ссылки и копирайт без рамок */}
        <div className="px-6 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-8 text-white/70">
          <a href="https://www.instagram.com/am.publishing?igsh=b2JoMDZqdDJzMXdj" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2.5 text-[14px] font-semibold text-white/80 transition-colors hover:text-accent">
            <Instagram size={16} strokeWidth={1.8} aria-hidden />
            Instagram
          </a>
          <ul className="mt-6 flex flex-col gap-1 text-[14px] text-white/60">
            <li><Link to="/impressum" className="inline-flex min-h-10 items-center transition-colors hover:text-white">{t('footer.links.impressum')}</Link></li>
            <li><Link to="/privacy" className="inline-flex min-h-10 items-center transition-colors hover:text-white">{t('footer.links.privacy')}</Link></li>
            <li><Link to="/terms" className="inline-flex min-h-10 items-center transition-colors hover:text-white">{t('footer.links.terms')}</Link></li>
          </ul>
          <div className="mt-8 flex items-center justify-between gap-4 border-t border-white/10 pt-6 text-[12px] text-white/50">
            <span>© 2026 AM Publishing · Berlin</span>
            <FestiveGreeting className="!text-[12px] !not-italic !font-sans !text-white/50" />
          </div>
        </div>
      </div>

      {/* ── Desktop: золотой знак и приглашение в канал во всю ширину ─────── */}
      <div className="relative hidden min-h-[430px] items-center overflow-hidden px-8 py-16 sm:flex md:px-12 lg:min-h-[520px]">
        <EmblemBand className="absolute inset-0" />
        <div className="relative z-10 max-w-[31rem]">
          <h3 className="font-serif text-4xl leading-[1.02] md:text-[3.4rem]">{t('footer.subscribe_title')} <span className="text-accent">{t('footer.subscribe_span')}</span></h3>
          <a href="https://t.me/ampublishingberlin" target="_blank" rel="noopener noreferrer" className="btn mt-9 bg-accent text-primary hover:bg-white">
            <Send size={16} strokeWidth={1.8} aria-hidden />
            {t('footer.submit')}
          </a>
        </div>
      </div>

      <div className="hidden gap-x-12 gap-y-10 border-t border-white/10 px-8 py-12 sm:grid sm:grid-cols-2 md:px-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <img src="/logo-white.svg" alt="AM Publishing" className="mb-6 h-14 w-auto" draggable={false} />
          <p className="max-w-[320px] text-[15px] leading-relaxed text-white/75">{t('footer.desc')}</p>
        </div>
        <ul className="grid content-start gap-x-10 gap-y-3 font-serif text-[1.55rem] leading-tight lg:col-span-5 lg:grid-cols-2">
          <li><Link to="/catalog" className="transition-colors hover:text-accent">{t('nav.catalog')}</Link></li>
          {hasStores ? <li><Link to={STORES_PATH} className="transition-colors hover:text-accent">{t('nav.where_to_buy')}</Link></li> : null}
          <li><Link to="/our-authors" className="transition-colors hover:text-accent">{t('nav.our_authors')}</Link></li>
          <li><Link to="/authors" className="transition-colors hover:text-accent">{t('nav.authors')}</Link></li>
          <li><Link to="/tracking" className="transition-colors hover:text-accent">{t('tracking.title')}</Link></li>
          <li><Link to="/about" className="transition-colors hover:text-accent">{t('nav.about')}</Link></li>
          <li><Link to="/media" className="transition-colors hover:text-accent">{t('nav.media')}</Link></li>
        </ul>
        <div className="flex flex-col items-start gap-6 lg:col-span-3 lg:items-end">
          <div className="flex flex-wrap gap-x-6 gap-y-3 text-[15px]">
            <a href="https://t.me/ampublishingberlin" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 text-white/80 transition-colors hover:text-accent"><Send size={16} strokeWidth={1.8} aria-hidden />Telegram</a>
            <a href="https://www.instagram.com/am.publishing?igsh=b2JoMDZqdDJzMXdj" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 text-white/80 transition-colors hover:text-accent"><Instagram size={16} strokeWidth={1.8} aria-hidden />Instagram</a>
          </div>
          <div className="flex flex-wrap items-center gap-3 lg:justify-end">
            <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" aria-label={t('footer.app_alt')} className="inline-block leading-none transition-transform duration-200 hover:-translate-y-0.5">
              <img src="/app/app-store-badge-white.svg" alt={t('footer.app_alt')} width={160} height={53} className="h-[44px] w-auto" loading="lazy" />
            </a>
            <AndroidBadge height={44} />
          </div>
        </div>
      </div>

      {/* COPYRIGHT STRIP — desktop only (mobile has its own above) */}
      <div className="hidden sm:flex border-t border-white/10 px-8 py-5 md:px-12 flex-col sm:flex-row sm:flex-wrap justify-between items-start sm:items-center text-[14px] text-white/70 gap-3 sm:gap-x-8">
        <span className="whitespace-nowrap">© 2026 AM Publishing Berlin</span>
        <FestiveGreeting />
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          <Link to="/impressum" className="hover:text-white hover:opacity-100 transition-opacity">{t('footer.links.impressum')}</Link>
          <Link to="/privacy" className="hover:text-white hover:opacity-100 transition-opacity">{t('footer.links.privacy')}</Link>
          <Link to="/terms" className="hover:text-white hover:opacity-100 transition-opacity">{t('footer.links.terms')}</Link>
        </div>
      </div>
    </footer>
  );
};
