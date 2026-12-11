
import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Search, Menu, X, ArrowRight, ArrowUpRight, Clock, Trash2, ChevronDown, Check } from 'lucide-react';
import { useApp } from '../AppContext';
import { setDocumentScrollLock } from '../utils/scrollLock';
import { SHOPIFY_STORE_URL } from '../utils/purchaseLinks';
import { analytics } from '../services/analytics';
import { STORES_PATH, useHasStores } from '../services/stores';
import { HeaderLights } from './Festive';

export const BrandLogo: React.FC<{ className?: string; white?: boolean }> = ({ className = "w-10 h-10", white }) => (
  <img
    src={white ? '/logo-white.svg' : '/logo-dark.svg'}
    alt="AM Publishing"
    className={className}
    draggable={false}
  />
);

const LANGUAGE_NAMES = { ru: 'Русский', en: 'English', de: 'Deutsch' } as const;

// One button with the current language and a small menu. Three stacked
// buttons used to overflow the header on touch tablets, where every button
// gets a 44px minimum height.
const LanguageMenu: React.FC<{ language: 'ru' | 'en' | 'de'; onSelect: (lang: 'ru' | 'en' | 'de') => void; label: string }> = ({ language, onSelect, label }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative hidden md:flex">
      <button
        onClick={() => setOpen(value => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${label}: ${LANGUAGE_NAMES[language]}`}
        className={`flex h-11 items-center justify-center gap-1 rounded-full px-3 text-[12px] font-semibold uppercase tracking-[0.12em] transition-colors duration-300 ${open ? 'bg-primary text-white' : 'text-primary/70 hover:bg-primary/[0.06] hover:text-primary'}`}
      >
        {language}
        <ChevronDown size={12} strokeWidth={1.5} className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open ? (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-xl border border-primary/10 bg-[#F5F2EB] shadow-[0_18px_40px_-18px_rgba(14,23,38,0.45)] animate-fade-in">
          {(['ru', 'en', 'de'] as const).map(lang => (
            <button
              key={lang}
              role="menuitemradio"
              aria-checked={language === lang}
              onClick={() => { onSelect(lang); setOpen(false); }}
              className={`flex min-h-[44px] w-full items-center justify-between gap-3 border-b border-primary/10 px-4 text-left text-sm last:border-b-0 transition-colors ${language === lang ? 'font-semibold' : 'text-primary/70 hover:bg-white hover:text-primary'}`}
            >
              <span className="flex items-center gap-3">
                <span className="w-6 font-mono text-[12px] uppercase tracking-[0.12em] text-primary/45">{lang}</span>
                {LANGUAGE_NAMES[lang]}
              </span>
              {language === lang ? <Check size={14} className="text-accent" aria-hidden="true" /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export const Header: React.FC = () => {
  const { language, setLanguage, t, searchHistory, addSearchHistory, clearSearchHistory, siteSettings, books } = useApp();

  // Подборки в поиске строятся из настоящих жанров каталога: раньше ссылки вели
  // в «Философию» и «Искусство», которых среди книг нет, и открывалась пустая страница.
  const searchCollections = React.useMemo(() => {
    const counts = new Map<string, number>();
    books.forEach(b => b.genre.forEach(g => counts.set(g, (counts.get(g) ?? 0) + 1)));
    const genres = [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 3)
      .map(([g]) => ({ to: `/catalog?genre=${encodeURIComponent(g)}`, label: g.charAt(0).toUpperCase() + g.slice(1) }));
    const hasNew = books.some(b => b.badges.includes('new'));
    return hasNew ? [...genres, { to: '/catalog?badges=new', label: t('nav.quick_links.new') as string }] : genres;
  }, [books, t]);
  // «Где купить» появляется в меню, как только в админке добавлен первый магазин.
  const hasStores = useHasStores();
  const headerNav = (siteSettings?.headerNav || []).filter(item => item.enabled !== false && (item.path !== STORES_PATH || hasStores));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 100);
    }
  }, [searchOpen]);

  useEffect(() => {
    const shouldLock = mobileMenuOpen || searchOpen;
    setDocumentScrollLock(shouldLock);
    return () => setDocumentScrollLock(false);
  }, [mobileMenuOpen, searchOpen]);

  // Esc закрывает открытый поиск или меню.
  useEffect(() => {
    if (!searchOpen && !mobileMenuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setSearchOpen(false);
      setMobileMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [searchOpen, mobileMenuOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      addSearchHistory(searchQuery.trim());
      navigate(`/catalog?search=${encodeURIComponent(searchQuery)}`);
      setSearchOpen(false);
    }
  };

  const handleHistoryClick = (term: string) => {
    setSearchQuery(term);
    navigate(`/catalog?search=${encodeURIComponent(term)}`);
    setSearchOpen(false);
  };

  return (
    <>
      <header className="fixed left-0 top-0 z-40 h-[58px] w-full border-b border-primary/10 bg-[#F5F2EB]/90 text-primary backdrop-blur-md md:h-[76px]">
        <div className="flex h-full w-full items-center gap-4 px-4 md:px-8 xl:px-12">
          <Link to="/" aria-label="AM Publishing" className="flex h-full shrink-0 items-center pressable">
            <BrandLogo className="h-8 w-auto md:h-10" />
          </Link>

          <nav className="hidden flex-1 items-center justify-center gap-6 lg:flex xl:gap-9" aria-label={t('nav.menu_open')}>
            {headerNav.map((item) => (
              <NavLink
                key={item.id}
                to={item.path}
                className={({ isActive }) =>
                  `relative whitespace-nowrap py-2 text-[12px] font-semibold uppercase tracking-[0.14em] transition-colors duration-300 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:bg-accent after:transition-transform after:duration-500 ${
                    isActive ? 'text-primary after:scale-x-100' : 'text-primary/60 after:scale-x-0 hover:text-primary hover:after:scale-x-100'
                  }`
                }
              >
                {t(item.labelKey)}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-1 md:gap-2 lg:ml-0">
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              aria-label={t('nav.search_open')}
              aria-expanded={searchOpen}
              className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-300 ${searchOpen ? 'bg-primary text-white' : 'hover:bg-primary/[0.06]'}`}
            >
              {searchOpen ? <X size={18} strokeWidth={1.5} /> : <Search size={18} strokeWidth={1.5} />}
            </button>

            <LanguageMenu language={language} onSelect={setLanguage} label={t('nav.language')} />

            <a
              href={SHOPIFY_STORE_URL}
              onClick={() => analytics.track('shopify_buy_click', { source: 'header', destination: SHOPIFY_STORE_URL })}
              aria-label={t('nav.shop')}
              className="ml-1 inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-white transition-colors duration-300 hover:bg-accent hover:text-primary md:h-11 md:px-5"
            >
              {t('nav.shop')}
              <ArrowUpRight size={15} strokeWidth={1.6} aria-hidden="true" />
            </a>

            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t('nav.menu_open')}
              className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-primary/[0.06] lg:hidden"
            >
              <Menu size={20} strokeWidth={1.5} />
            </button>
          </div>
        </div>
        <HeaderLights />
      </header>

      {/* Advanced Search Overlay */}
      {searchOpen && (
        <div className="fixed top-[58px] md:top-[76px] left-0 w-full max-h-[calc(100dvh-var(--header-offset))] overflow-y-auto scroll-panel bg-primary text-white z-30 border-b border-white/20 animate-slide-down origin-top gpu-accelerated shadow-2xl">
          <div className="container mx-auto grid grid-cols-1 md:grid-cols-12 min-h-[320px] md:min-h-[400px]">
            
            {/* Input Area */}
            <div className="md:col-span-8 p-8 md:p-16 border-b md:border-b-0 md:border-r border-white/10">
              <form onSubmit={handleSearch}>
                <div className="relative">
                  <input 
                    ref={searchInputRef}
                    type="text" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('nav.search')}
                    className="w-full bg-transparent text-5xl md:text-7xl font-serif uppercase text-white placeholder:text-white/20 outline-none pb-4 border-b border-white/30 focus:border-accent transition-colors"
                  />
                  <button type="submit" className="absolute right-0 bottom-6 text-accent hover:text-white transition-colors">
                     <ArrowRight size={48} />
                  </button>
                </div>
              </form>
              <div className="mt-12">
                 <p className="text-xs uppercase tracking-widest text-white/40 mb-4">{t('nav.recent_searches')}</p>
                 <div className="flex flex-wrap gap-3">
                    {searchHistory.length > 0 ? searchHistory.map((term, i) => (
                      <button 
                        key={i}
                        onClick={() => handleHistoryClick(term)}
                        className="flex items-center gap-2 px-4 py-2 border border-white/20 hover:bg-white hover:text-primary transition-colors text-sm font-mono"
                      >
                         <Clock size={12} /> {term}
                      </button>
                    )) : (
                      <span className="text-sm font-mono text-white/20 italic">{t('nav.empty_archive')}</span>
                    )}
                 </div>
                 {searchHistory.length > 0 && (
                   <button onClick={clearSearchHistory} className="mt-6 flex items-center gap-2 text-xs text-red-400 hover:text-red-300">
                      <Trash2 size={12} /> {t('nav.clear_history')}
                   </button>
                 )}
              </div>
            </div>

            {/* Quick Links / Featured */}
            <div className="md:col-span-4 p-8 md:p-12 bg-white/5">
               <h3 className="font-bold text-xs uppercase tracking-widest mb-8 text-accent">{t('nav.trending')}</h3>
               <ul className="space-y-4">
                  {searchCollections.map((c, i) => (
                    <li key={c.to}>
                      <Link to={c.to} onClick={() => setSearchOpen(false)} className="text-2xl font-serif hover:text-accent transition-all flex justify-between group">
                         <span>{c.label}</span> <span className="text-xs font-mono opacity-0 group-hover:opacity-100 transition-opacity">{String(i + 1).padStart(2, '0')}</span>
                      </Link>
                    </li>
                  ))}
               </ul>
            </div>

          </div>
        </div>
      )}

      {/* Меню на телефоне: светлая бумага, крупные пункты, магазин и языки внизу */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#F5F2EB] text-primary animate-fade-in" role="dialog" aria-modal="true" aria-label={t('nav.menu_open') as string}>
          <div className="flex h-[58px] shrink-0 items-center justify-between border-b border-primary/10 px-4">
            <Link to="/" onClick={() => setMobileMenuOpen(false)} className="flex items-center"><img src="/logo-dark.svg" alt="AM Publishing" className="h-8 w-auto" draggable={false} /></Link>
            <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label={t('nav.menu_close')} className="flex h-11 w-11 items-center justify-center rounded-full border border-primary/20 transition-colors hover:bg-primary hover:text-white">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <nav className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4">
            <ul>
              {headerNav.map((item, i) => (
                <li key={item.id} className="animate-fade-up" style={{ animationDelay: `${i * 60}ms` }}>
                  <NavLink
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) => `flex min-h-[60px] items-center justify-between border-b border-primary/10 font-serif text-[2rem] leading-none transition-colors ${isActive ? 'text-[#8A6A36]' : 'hover:text-[#8A6A36]'}`}
                  >
                    {t(item.labelKey)}
                    <ArrowRight size={18} className="text-primary/30" aria-hidden="true" />
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-10">
              <a
                href={SHOPIFY_STORE_URL}
                onClick={() => {
                  setMobileMenuOpen(false);
                  analytics.track('shopify_buy_click', { source: 'mobile_menu', destination: SHOPIFY_STORE_URL });
                }}
                className="btn btn-dark w-full"
              >
                {t('nav.shop')}
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
              <div className="mt-6 flex items-center justify-center gap-2" role="group" aria-label="Language">
                {(['ru', 'en', 'de'] as const).map(lang => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    aria-pressed={language === lang}
                    className={`btn btn-sm min-w-[64px] ${language === lang ? 'bg-primary text-white' : 'text-primary/60 hover:text-primary'}`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>
          </nav>
        </div>
      )}
    </>
  );
};
