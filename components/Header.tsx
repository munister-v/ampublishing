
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
    <div ref={ref} className="relative hidden md:flex w-[68px] border-r border-primary">
      <button
        onClick={() => setOpen(value => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${label}: ${LANGUAGE_NAMES[language]}`}
        className={`flex w-full items-center justify-center gap-1 font-mono text-[12px] font-bold uppercase tracking-[0.12em] transition-colors duration-300 ${open ? 'bg-primary text-white' : 'hover:bg-primary/[0.05]'}`}
      >
        {language}
        <ChevronDown size={12} strokeWidth={1.5} className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open ? (
        <div role="menu" className="absolute right-0 top-full z-50 mt-px w-44 border border-primary bg-[#F4F4F0] shadow-[0_18px_40px_-18px_rgba(4,15,30,0.45)] animate-fade-in">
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
      <header className="fixed top-0 left-0 w-full z-40 bg-[#F4F4F0] border-b border-primary text-primary h-[58px] md:h-[76px]">
        <div className="w-full h-full flex items-stretch">
          
          {/* Logo */}
          <Link to="/" className="w-[118px] md:w-[190px] border-r border-primary flex items-center justify-center group relative overflow-hidden flex-shrink-0 px-3 pressable">
             <div className="absolute inset-0 bg-primary translate-y-full group-hover:translate-y-0 transition-transform duration-700 ease-out-quart" />
             <div className="relative z-10 w-full h-9 md:h-12">
                <BrandLogo className="w-full h-full object-contain absolute inset-0 transition-opacity duration-500 group-hover:opacity-0" />
                <BrandLogo white className="w-full h-full object-contain absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
             </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex flex-1 items-stretch border-r border-primary">
            {headerNav.map((item) => (
              <React.Fragment key={item.id}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    `flex-auto flex items-center justify-center whitespace-nowrap px-2 xl:px-3 text-[11.5px] xl:text-[12px] uppercase tracking-[0.07em] xl:tracking-[0.22em] font-bold relative group overflow-hidden ${
                      isActive ? 'text-white' : 'text-primary'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className={`absolute inset-0 bg-primary ${isActive ? 'translate-y-0' : 'translate-y-full'} transition-transform duration-300`} />
                      <div className="absolute inset-0 bg-primary translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-out-quart" />
                      <span className="relative z-10 group-hover:text-white transition-colors duration-500">
                        {t(item.labelKey)}
                      </span>
                    </>
                  )}
                </NavLink>
              </React.Fragment>
            ))}
          </nav>

          {/* Tools Grid — on phones it takes the free width, so the shop
              button can carry its label instead of a lone arrow. */}
          <div className="flex flex-1 items-stretch justify-end lg:flex-none">
             <button 
              onClick={() => setSearchOpen(!searchOpen)}
              aria-label={t('nav.search_open')}
              className={`w-[56px] md:w-[76px] md:border-l lg:border-l-0 border-r border-primary flex items-center justify-center transition-colors duration-500 relative group overflow-hidden ${searchOpen ? 'text-white' : ''}`}
            >
              <div className={`absolute inset-0 bg-primary transition-transform duration-500 ease-out-quart ${searchOpen ? 'translate-y-0' : 'translate-y-full group-hover:translate-y-0'}`}></div>
              <div className="relative z-10 group-hover:text-white transition-colors duration-500">
                 {searchOpen ? <X size={18} strokeWidth={1} /> : <Search size={18} strokeWidth={1} />}
              </div>
            </button>

            <LanguageMenu language={language} onSelect={setLanguage} label={t('nav.language')} />

            <a
              href={SHOPIFY_STORE_URL}
              onClick={() => analytics.track('shopify_buy_click', { source: 'header', destination: SHOPIFY_STORE_URL })}
              aria-label={t('nav.shop')}
              className="flex-1 max-w-[180px] md:flex-none md:max-w-none md:w-[148px] min-h-[44px] flex items-center justify-center gap-2 relative group overflow-hidden border-primary bg-accent text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-primary"
            >
              <div className="absolute inset-0 bg-primary translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
              <span className="relative z-10 text-[12px] font-bold uppercase tracking-[0.18em] group-hover:text-white transition-colors duration-300">
                {t('nav.shop')}
              </span>
              <ArrowUpRight className="relative z-10 group-hover:text-white transition-colors duration-300" size={16} strokeWidth={1.5} aria-hidden="true" />
            </a>

             <button 
              onClick={() => setMobileMenuOpen(true)}
              aria-label={t('nav.menu_open')}
              className="lg:hidden w-[56px] border-l border-primary flex items-center justify-center bg-primary text-white"
            >
              <Menu size={20} />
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

      {/* Mobile Menu (Existing) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-primary text-white flex flex-col animate-fade-in gpu-accelerated">
           <div className="h-[58px] border-b border-white/20 flex justify-end items-center px-4">
             <button onClick={() => setMobileMenuOpen(false)} aria-label={t('nav.menu_close')} className="flex items-center gap-2 text-xs uppercase tracking-widest">
                {t('common.close')} <X size={20} />
             </button>
           </div>
           <nav className="flex-1 min-h-0 flex flex-col p-5 overflow-y-auto scroll-panel pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
              {headerNav.map((item, i) => (
                <Link
                  key={item.id}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-3xl sm:text-4xl font-serif py-4 border-b border-white/10 hover:pl-6 transition-all duration-700 ease-out-quart flex justify-between items-center group animate-fade-up gpu-accelerated"
                  style={{ animationDelay: `${i * 100}ms` }}
                >
                  {t(item.labelKey)}
                  <span className="text-xs font-mono opacity-0 group-hover:opacity-100 text-accent transition-opacity duration-700">0{i+1}</span>
                </Link>
              ))}
              <a
                href={SHOPIFY_STORE_URL}
                onClick={() => {
                  setMobileMenuOpen(false);
                  analytics.track('shopify_buy_click', { source: 'mobile_menu', destination: SHOPIFY_STORE_URL });
                }}
                className="mt-5 min-h-[56px] bg-accent text-primary px-5 py-4 text-sm font-bold uppercase tracking-[0.2em] flex items-center justify-between border border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {t('nav.shop')}
                <ArrowUpRight size={20} aria-hidden="true" />
              </a>
              <div className="mt-auto grid grid-cols-3 gap-px bg-white/20 border border-white/20 animate-fade-up delay-500 gpu-accelerated">
                 {(['en', 'de', 'ru'] as const).map(lang => (
                    <button 
                      key={lang}
                      onClick={() => setLanguage(lang)} 
                      className={`py-4 uppercase font-bold text-xs transition-colors duration-500 ${language === lang ? 'bg-white text-primary' : 'bg-primary'}`}
                    >
                      {lang}
                    </button>
                 ))}
              </div>
           </nav>
        </div>
      )}
    </>
  );
};
