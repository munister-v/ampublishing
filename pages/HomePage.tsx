import { AndroidBadge } from '../components/AndroidBadge';
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, Sparkles } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { EuropeMap } from '../components/EuropeMap';
import { PhoneFrame } from '../components/PhoneFrame';
import { Reveal } from '../components/Reveal';
import { CtaButton } from '../components/CtaButton';
import { FoundedSeal } from '../components/FoundedSeal';
import { useApp } from '../AppContext';
import { formatNewsDate } from '../utils/newsDate';
import { getAuthorShowcaseContent } from '../services/authorShowcase';
import { HeroBooks } from '../components/HeroBooks';
import { Snow, NewYearLine, isFestive } from '../components/Festive';
import { getShopifyPurchaseLink } from '../utils/purchaseLinks';
import { HeroScene, hasHeroScene } from '../components/HeroScene';
import { PressSeal, PressTitle } from '../components/PressTitle';

const APP_STORE_URL = 'https://apps.apple.com/us/app/am-publishing/id6820372256?itscg=30200&itsct=apps_box_link&mttnsubad=6820372256';
const DATE_LOCALE: Record<string, string> = { ru: 'ru-RU', en: 'en-GB', de: 'de-DE' };

const APP_SHOTS = ['workshop', 'library', 'events', 'cabinet'];
const APP_STEP_MS = 5200;

const prefersReducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const HomePage: React.FC = () => {
  const { t, books, news, language } = useApp();
  const freshBooks = books.filter(b => b.badges.includes('new') || b.isPreorder).slice(0, 4);
  // Обложка первого экрана меняется раз в 20 минут: номер берём от часов, поэтому
  // у всех посетителей в одно время одна и та же книга, и смена видна без перезагрузки.
  const heroPool = (freshBooks.some(b => b.coverUrl) ? freshBooks : books).filter(b => b.coverUrl);
  const HERO_SLOT_MS = 20 * 60_000;
  const [heroSlot, setHeroSlot] = useState(() => Math.floor(Date.now() / HERO_SLOT_MS));
  const [heroPick, setHeroPick] = useState<number | null>(null);
  const [titleScale, setTitleScale] = useState(1);
  useEffect(() => {
    const id = window.setInterval(() => setHeroSlot(Math.floor(Date.now() / HERO_SLOT_MS)), 30_000);
    return () => window.clearInterval(id);
  }, [HERO_SLOT_MS]);
  useEffect(() => { setHeroPick(null); }, [heroSlot]);
  const heroIndex = heroPool.length ? (heroPick ?? heroSlot % heroPool.length) : 0;
  // Карусель новинок: сначала новинки и предзаказы, следом остальные книги каталога.
  const carouselBooks = [...freshBooks, ...books.filter(b => !freshBooks.includes(b) && b.coverUrl)].slice(0, 10);
  const shelfRef = useRef<HTMLDivElement>(null);
  const [shelfProgress, setShelfProgress] = useState(0);
  const [shelfStart, setShelfStart] = useState(0);
  const onShelfScroll = () => {
    const el = shelfRef.current; if (!el) return;
        setShelfProgress(el.scrollWidth > el.clientWidth ? (el.scrollLeft + el.clientWidth) / el.scrollWidth : 1);
    setShelfStart(el.clientWidth / el.scrollWidth);
  };
  useEffect(() => { onShelfScroll(); }, [carouselBooks.length]);
  const scrollShelf = (dir: number) => {
    const el = shelfRef.current; if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };
  const base = import.meta.env.BASE_URL;

  // Ближайшая премьера: книга с датой выхода не раньше сегодняшнего дня.
  const today = new Date().toISOString().slice(0, 10);
  const premiere = books
    .filter(b => b.releaseDate && b.releaseDate >= today)
    .sort((a, b) => String(a.releaseDate).localeCompare(String(b.releaseDate)))[0];
  const premiereDate = premiere?.releaseDate
    ? new Date(premiere.releaseDate).toLocaleDateString(DATE_LOCALE[language] ?? 'en-GB', { day: 'numeric', month: 'long' })
    : '';

  // Авторы берём из той же витрины, что и страница «Наши авторы»: имя, фото, жанр.
  const showcase = getAuthorShowcaseContent(language, t('static.our_authors.showcase_items')).slice(0, 4);

  const heroLine2 = t('home.hero_title_2');
  const heroImageUrl = t('home.hero_image') as string;

  // Блок с картой: «Книги, которые» + крупное слово («сближают»), оба из админки.
  const reachWords = String(t('home.global_reach') ?? '').trim().split(/\s+/).filter(Boolean);
  const reachAccent = String(t('home.global_desc') ?? '').trim();


  // Полоса прогресса прокрутки и параллакс телефонов: обновляем CSS-переменные
  // в requestAnimationFrame, без перерисовок React. При reduced-motion всё стоит на месте.
  const progressRef = useRef<HTMLDivElement>(null);
  const phonesRef = useRef<HTMLDivElement>(null);

  // Блок приложения: четыре возможности по очереди показываются на одном экране
  // телефона. Листается сам, пока над блоком нет курсора и фокуса.
  const [appStep, setAppStep] = useState(0);
  // Пока курсор или фокус в блоке, экран не листается; шкала у пункта показывает, сколько осталось.
  const [appPaused, setAppPaused] = useState(false);
  const appMotion = !prefersReducedMotion();
  useEffect(() => {
    if (!appMotion || appPaused) return;
    const id = window.setTimeout(() => {
      if (!document.hidden) setAppStep(i => (i + 1) % APP_SHOTS.length);
      else setAppStep(i => i);
    }, APP_STEP_MS);
    return () => window.clearTimeout(id);
  }, [appStep, appPaused, appMotion]);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      progressRef.current?.style.setProperty('--sp', max > 0 ? String(Math.min(1, window.scrollY / max)) : '0');
      const ph = phonesRef.current;
      if (ph) {
        const r = ph.getBoundingClientRect();
        const p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
        ph.style.setProperty('--p', Math.max(-1.2, Math.min(1.2, p)).toFixed(3));
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, []);

  const heroBook = heroPool[heroIndex];
  const fest = isFestive();
  const scene = hasHeroScene(heroBook?.id);
  // Рельеф карты чуть поворачивается за курсором.
  const tiltMap = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--tx', (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
    e.currentTarget.style.setProperty('--ty', (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
  };
  const pickHero = (id: string) => { const i = heroPool.findIndex(b => b.id === id); if (i >= 0) setHeroPick(i); };
  const kicker = 'eyebrow';
  const SectionHead: React.FC<{ eyebrow?: string; title: string; to?: string; cta?: string; id?: string; extra?: React.ReactNode }> = ({ title, to, cta, id, extra }) => (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-5 pt-14 md:px-12 md:pt-24">
      <div>
        <h2 id={id} className="font-serif text-[2.6rem] leading-none tracking-[-0.015em] md:text-[4.2rem]">{title}</h2>
      </div>
      {to ? (
        <Link to={to} className="group ml-auto inline-flex min-h-[44px] shrink-0 items-center gap-2 font-mono text-[14px] text-primary/65 transition-colors hover:text-primary">
          <span className="border-b border-primary/25 pb-0.5 transition-colors group-hover:border-primary">{cta}</span>
        </Link>
      ) : null}
      {extra}
    </div>
  );

  return (
    <div className="bg-[#F5F2EB] pt-[58px] md:pt-[76px]">
      {/* Тонкая полоса прогресса под шапкой */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-[58px] z-40 h-[2px] md:top-[76px]">
        <div ref={progressRef} className="h-full origin-left bg-accent will-change-transform" style={{ transform: 'scaleX(var(--sp, 0))' }} />
      </div>

      {/* 1. ПЕРВЫЙ ЭКРАН: лес (или дюны) во всю ширину, впереди книга с вещью со своей обложки, остальные ждут позади */}
      <section className="relative isolate overflow-hidden border-b border-primary/10">
        <div className="relative grid grid-cols-1 lg:min-h-[min(calc(100svh-76px),900px)] lg:grid-cols-12">
          <div className="relative order-first h-[min(58svh,520px)] min-h-[380px] overflow-hidden lg:absolute lg:inset-0 lg:h-auto lg:min-h-0">
            {scene ? (
              <HeroScene books={heroPool} activeId={heroBook.id} winter={fest} onPick={pickHero} />
            ) : (
              <>
                {fest ? (
                  <img src={`${base}images/winter/shishkin-1890.jpg`} alt="" fetchPriority="high" decoding="async" className="absolute inset-0 h-full w-full object-cover object-[60%_50%]" />
                ) : (
                  <img src={`${base}images/hero/dunes.webp`} alt="" fetchPriority="high" decoding="async" className="absolute inset-0 h-full w-full object-cover object-[60%_50%]" />
                )}
                <div className="hero-haze absolute inset-0 hidden lg:block" />
                {heroBook ? (
                  <div className="absolute inset-0 flex items-center justify-center pb-10 lg:left-[36%] lg:pb-0">
                    <Link key={heroBook.id} to={`/product/${heroBook.id}`} aria-label={`${heroBook.title} - ${heroBook.author}`} className="group relative block animate-fade-in">
                      <span className="relative block aspect-[2/3] w-[150px] transition-transform duration-700 ease-out group-hover:-translate-y-2 sm:w-[180px] lg:w-[250px] xl:w-[280px]">
                        <img src={heroBook.coverUrl} alt="" decoding="async" className="absolute inset-0 h-full w-full object-cover shadow-[0_46px_70px_-30px_rgba(14,23,38,.8)]" />
                        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[8%] bg-[linear-gradient(90deg,rgba(0,0,0,.35),rgba(255,255,255,.2)_45%,rgba(0,0,0,0))]" />
                      </span>
                    </Link>
                  </div>
                ) : null}
              </>
            )}
            {/* тёплый низкий свет слева и мягкий переход картины в страницу на телефоне */}
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,#F5F2EB_0%,rgba(245,242,235,0)_12%)] lg:hidden" />
            {fest && <Snow density={0.7} max={48} />}
            {fest && <p className="pointer-events-none absolute bottom-3 right-[max(2.5rem,3.2%)] hidden text-[12.5px] text-primary/70 lg:block">{({ ru: 'Иван Шишкин. Зима, 1890', en: 'Ivan Shishkin. Winter, 1890', de: 'Iwan Schischkin. Winter, 1890' } as Record<string, string>)[language] ?? 'Ivan Shishkin. Winter, 1890'}</p>}
          </div>

          {/* табличка книги: на широком экране справа внизу, под дальними книгами */}
          {heroBook ? (
            <div key={heroBook.id} style={{ ['--rx' as string]: '22px' }} className="hero-plate rx absolute bottom-12 right-[max(2.5rem,3.2%)] z-20 hidden w-[292px] bg-[#FBF9F4] p-6 min-[1340px]:block">
              <p className="font-serif text-[1.75rem] leading-[1.05] [text-wrap:balance]">{heroBook.title}</p>
              <p className="mt-1.5 text-[14px] text-primary/70">{heroBook.author}</p>
              <p className="mt-4 flex items-baseline gap-3">
                {heroBook.price > 0 ? <span className="font-serif text-[1.6rem] font-semibold leading-none">{heroBook.price.toFixed(2)} €</span> : null}
                <span className="text-[14px] font-semibold text-[#86611F]">{heroBook.isPreorder ? t('common.preorder_badge') : t('common.badge_new')}</span>
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link to={`/product/${heroBook.id}`} className="btn btn-sm btn-dark">{t('product.about_book')}</Link>
                {(() => { const shop = getShopifyPurchaseLink(heroBook); return shop ? <a href={shop.url} className="btn btn-sm btn-line">{heroBook.isPreorder ? t('common.preorder_badge') : t('product.buy_short')}</a> : null; })()}
              </div>
            </div>
          ) : null}

          <div className="relative z-10 flex flex-col justify-center px-5 pb-12 pt-4 md:px-12 lg:col-span-5 lg:py-10 min-[1340px]:py-16 xl:pl-20">
            {(() => {
              const full = `${t('home.hero_title_1')}${heroLine2 ? ` ${heroLine2}` : ''}`;
              const cut = full.indexOf(' ');
              const first = cut > 0 ? full.slice(0, cut) : full;
              const rest = cut > 0 ? full.slice(cut + 1) : '';
              return (
                <div className="relative mt-4 w-full max-w-[34rem] lg:max-w-[40rem]">
                  <PressTitle first={first} second={rest || undefined} className="w-full" onFit={setTitleScale} />
                  {/* печать стоит в пустом углу над «с собой», краем заходит на строки, как штемпель на оттиске */}
                  <div
                    className="absolute right-[-1%] top-[-12%] aspect-square w-[33%] mix-blend-multiply sm:right-[3%] lg:right-[1%] lg:top-[-14%] lg:w-[31%]"
                    style={titleScale < 1 ? { transform: `translateY(${-(1 - titleScale) * 70}%) scale(${titleScale})`, transformOrigin: '100% 0' } : undefined}
                  >
                    <PressSeal text={t('home.established') as string} className="block h-full w-full" />
                  </div>
                </div>
              );
            })()}
            {(() => {
              // Текст из админки: первая строка про издательство, вторая от первого лица. Голос крупно, справка рядом с портретом.
              const parts = String(t('home.hero_subtitle')).split(/\s*\n\s*/).filter(Boolean);
              const voice = parts.slice(1).join(' ');
              if (!voice) return <p className="mt-8 max-w-[30rem] text-[17px] leading-relaxed text-primary/75 md:text-lg">{parts[0]}</p>;
              const cut = voice.indexOf(': ');
              return (
                <div className="mt-8 max-w-[31rem]">
                  <p className="font-serif text-[1.6rem] leading-[1.18] text-primary [text-wrap:pretty] md:text-[1.85rem]">
                    {cut > 0 ? voice.slice(0, cut + 1) : voice}
                    {cut > 0 ? <span className="italic text-[#86611F]">{voice.slice(cut + 1)}</span> : null}
                  </p>
                  <div className="mt-6 flex items-center gap-4">
                    <img src={`${base}images/maria-surkont.webp`} alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-full object-cover" />
                    <p className="max-w-[19rem] text-[14px] leading-snug text-primary/75">{parts[0]}</p>
                  </div>
                </div>
              );
            })()}
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link to="/catalog" className="btn btn-dark">{t('nav.catalog')}</Link>
              <Link to="/our-authors" className="btn btn-line">{t('nav.our_authors')}</Link>
            </div>
            {heroBook ? (
              <div style={{ ['--rx' as string]: '16px' }} className="rx mt-8 flex items-center justify-between gap-4 bg-white p-4 min-[1340px]:hidden">
                <span className="min-w-0">
                  <span className="block truncate font-serif text-[1.35rem] leading-tight">{heroBook.title}</span>
                  <span className="block truncate text-[14px] text-primary/65">{heroBook.author}</span>
                  {heroBook.price > 0 ? <span className="mt-1 block font-serif text-lg leading-none">{heroBook.price.toFixed(2)} €</span> : null}
                </span>
                <Link to={`/product/${heroBook.id}`} className="btn btn-sm btn-dark shrink-0">{t('product.about_book')}</Link>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <NewYearLine />

      {premiere && (
        <Link to={`/product/${premiere.id}`} className="group flex items-center justify-between gap-4 border-b border-primary/15 px-5 py-4 transition-colors hover:bg-white md:px-12">
          <span className="truncate font-mono text-[14px] text-primary/65 group-hover:text-primary">
            <b className="font-bold text-primary">{t('home.premiere_label')}</b> «{premiere.title}» · {premiereDate} · {t('home.premiere_open')}
          </span>
        </Link>
      )}

      {/* 2. НОВИНКИ */}
      {carouselBooks.length > 0 && (
        <section aria-labelledby="home-new-title">
          <SectionHead id="home-new-title" title={t('home.new_arrivals') as string} to="/catalog" cta={t('home.view_all') as string} extra={carouselBooks.length > 4 ? <div className="hidden gap-2 md:flex">
              <button type="button" onClick={() => scrollShelf(-1)} disabled={shelfProgress <= shelfStart + 0.01} aria-label={t('product.spread_prev') as string} className="flex h-11 w-11 items-center justify-center rounded-full border border-primary/20 text-primary transition-colors hover:border-primary hover:bg-primary hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-25">
                <ArrowLeft size={16} strokeWidth={1.6} aria-hidden="true" />
              </button>
              <button type="button" onClick={() => scrollShelf(1)} disabled={shelfProgress >= 0.99} aria-label={t('product.spread_next') as string} className="flex h-11 w-11 items-center justify-center rounded-full border border-primary/20 text-primary transition-colors hover:border-primary hover:bg-primary hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-25">
                <ArrowRight size={16} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div> : null} />
          <div className="shelf-row pb-16 pt-4 md:pb-24 md:pt-2">
           <div className="shelf-row-in">
            <span aria-hidden="true" className="shelf-board" />
            <div ref={shelfRef} onScroll={onShelfScroll} className="flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth scroll-px-5 px-5 [scrollbar-width:none] md:scroll-px-12 md:gap-8 md:px-12 [&::-webkit-scrollbar]:hidden" aria-label={t('home.new_arrivals') as string}>
              {carouselBooks.map((book, i) => (
                <div key={book.id} className="w-[var(--card)] shrink-0 snap-start">
                  <Reveal delay={Math.min(i, 4) * 80}><ProductCard book={book} /></Reveal>
                </div>
              ))}
              <span aria-hidden="true" className="w-px shrink-0" />
            </div>
           </div>
          </div>
        </section>
      )}

      {/* 3. АВТОРЫ */}
      {showcase.length > 0 && (
        <section className="border-t border-primary/10" aria-labelledby="home-authors-title">
          <SectionHead id="home-authors-title" title={t('home.authors_title') as string} to="/our-authors" cta={t('home.authors_cta') as string} />
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 px-5 pb-16 pt-10 md:gap-x-8 md:px-12 md:pb-24 md:pt-12 lg:grid-cols-4">
            {showcase.map((a, i) => {
              const name = `${a.nameMain} ${a.nameAccent}`;
              return (
                <Reveal key={a.id} delay={i * 80} className={i % 2 ? 'lg:pt-14' : ''}>
                  <Link to="/our-authors" className="group block">
                    <span style={{ ['--rx' as string]: '24px' }} className="rx block aspect-[4/5] overflow-hidden bg-[#EBE6DB]">
                      {a.imageUrl ? (
                        <img src={a.imageUrl.startsWith('/') ? `${base}${a.imageUrl.slice(1)}` : a.imageUrl} alt={name} loading="lazy" decoding="async" className="h-full w-full object-cover object-[50%_20%] grayscale transition duration-[900ms] ease-out group-hover:scale-[1.04] group-hover:grayscale-0" />
                      ) : (
                        <span aria-hidden="true" className="flex h-full w-full items-center justify-center font-serif text-6xl text-primary/30">{a.initial}{a.nameAccent[0]}</span>
                      )}
                    </span>
                    <span className="mt-5 block font-serif text-[1.45rem] leading-[1.05] transition-colors group-hover:text-[#86611F] md:text-[1.9rem]">{a.nameMain}<br />{a.nameAccent}</span>
                    {a.tags[0] ? <span className="mt-2 block text-[14.5px] text-primary/65">{a.tags[0]}</span> : null}
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. ПРИЛОЖЕНИЕ: светлый блок, список возможностей без раскрывашек */}
      <section
        className="relative"
        aria-labelledby="home-app-title"
        onPointerEnter={() => setAppPaused(true)}
        onPointerLeave={() => setAppPaused(false)}
        onFocusCapture={() => setAppPaused(true)}
        onBlurCapture={() => setAppPaused(false)}
      >
        <div className="relative">
          {/* «Масленица» Кустодиева во всю ширину: телефон на картине, текст на бумажной карточке */}
          <div className="relative h-[540px] overflow-hidden sm:h-[620px] lg:absolute lg:inset-0 lg:h-auto">
            <img src={`${base}images/paintings/kustodiev.jpg`} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-[62%_50%] lg:object-[50%_40%]" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(14,23,38,.15)_0%,rgba(14,23,38,0)_30%,rgba(14,23,38,.25)_100%)]" />
            <div ref={phonesRef} aria-hidden="true" className="absolute inset-0 flex items-center justify-center lg:left-[46%] lg:justify-center">
              <div className="relative drop-shadow-[0_40px_50px_rgba(14,23,38,.45)]" style={{ transform: 'translate3d(0, calc(var(--p, 0) * -18px), 0)' }}>
                <PhoneFrame src={`${base}images/app/${APP_SHOTS[0]}.jpg`} className="w-[220px] sm:w-[260px] lg:w-[290px]">
                  {APP_SHOTS.map((shot, i) => (
                    <img key={shot} src={`${base}images/app/${shot}.jpg`} alt="" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-opacity duration-700" style={{ opacity: appStep === i ? 1 : 0 }} />
                  ))}
                </PhoneFrame>
              </div>
            </div>
            <p className="pointer-events-none absolute bottom-3 right-4 font-mono text-[14px] text-white/85 [text-shadow:0_1px_6px_rgba(0,0,0,.6)]">Б. Кустодиев · Масленица · 1916</p>
          </div>

          <div className="relative px-4 pb-14 sm:px-8 lg:flex lg:min-h-[760px] lg:items-center lg:px-12 lg:py-20">
            <Reveal className="relative -mt-20 lg:mt-0 lg:w-[min(46%,560px)]">
              <div className="rx bg-[#F5F2EB]/95 p-7 shadow-[0_30px_70px_-30px_rgba(14,23,38,.55)] backdrop-blur-md sm:p-10 lg:p-12" style={{ ['--rx' as string]: '24px' }}>
              <h2 id="home-app-title" className="font-serif text-[2.4rem] leading-[1] tracking-[-0.01em] text-balance md:text-[3.4rem]">{t('home.app_title')}</h2>
              <ol className="mt-7 -ml-2 space-y-0.5">
                {[1, 2, 3, 4].map((n, i) => {
                  const active = appStep === i;
                  return (
                    <li key={n}>
                      <button
                        type="button"
                        onClick={() => setAppStep(i)}
                        aria-pressed={active}
                        style={{ ['--rx' as string]: '14px' }}
                        className="rx group relative block w-full py-3 pl-7 pr-3 text-left transition-colors duration-300 hover:bg-primary/[0.035] focus-visible:bg-primary/[0.05] focus-visible:outline-none"
                      >
                        <span aria-hidden="true" className="absolute bottom-3.5 left-3 top-3.5 w-[2px] overflow-hidden rounded-full bg-primary/10" style={{ borderRadius: '2px' }}>
                          {active ? (
                            <span
                              key={`${appStep}-${appPaused}`}
                              className={`absolute inset-x-0 top-0 block bg-[#A57A35] ${appMotion && !appPaused ? 'app-progress' : 'h-full'}`}
                              style={{ animationDuration: `${APP_STEP_MS}ms` }}
                            />
                          ) : null}
                        </span>
                        <span className={`block font-serif text-[1.45rem] leading-tight transition-colors duration-500 md:text-[1.6rem] ${active ? 'text-primary' : 'text-primary/40 group-hover:text-primary/70'}`}>
                          {t(`home.app_f${n}_title`)}
                        </span>
                        <span className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out ${active ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                          <span className="overflow-hidden">
                            <span className="block pt-1.5 text-[15px] leading-relaxed text-primary/70">{t(`home.app_f${n}_text`)}</span>
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              <div className="mt-8 flex flex-nowrap items-center gap-2.5">
                <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" aria-label={t('footer.app_alt') as string} className="inline-block shrink-0 leading-none transition-transform hover:-translate-y-0.5">
                  <img src={`${base}app/app-store-badge-black.svg`} alt={t('footer.app_alt') as string} width={132} height={44} className="h-[44px] w-auto" loading="lazy" />
                </a>
                <AndroidBadge height={44} className="shrink-0" />
              </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 5. АВТОРАМ: стол с раскрытой книгой и пером во всю ширину, слева приглашение */}
      <section className="relative isolate overflow-hidden" aria-labelledby="home-manuscript-title">
        <div aria-hidden="true" className="relative -z-10 aspect-[1000/676] overflow-hidden md:absolute md:inset-0 md:aspect-auto">
          <picture>
            <source media="(max-width: 767px)" srcSet={`${base}images/scenes/desk-day-m.webp`} />
            <img src={`${base}images/scenes/desk-day.webp`} alt="" loading="lazy" decoding="async" className="drift h-full w-full object-cover object-[78%_50%] lg:object-center" />
          </picture>
          <span className="absolute inset-0 hidden bg-[linear-gradient(90deg,#F5F2EB_12%,rgba(245,242,235,.75)_36%,rgba(245,242,235,0)_58%)] md:block xl:hidden" />
        </div>
        <Reveal className="px-5 pb-16 pt-2 md:flex md:min-h-[620px] md:flex-col md:justify-center md:px-12 md:py-24 xl:min-h-[680px] xl:pl-20">
          <h2 id="home-manuscript-title" className="max-w-[8.4em] font-serif text-[2.6rem] leading-[1] md:text-[3.4rem] xl:text-[4.2rem]">{t('home.manuscript_title')}</h2>
          <p className="mt-6 max-w-[27rem] text-[16.5px] leading-relaxed text-primary/75 md:text-[18px]">{t('home.manuscript_text')}</p>
          <Link to="/services" className="btn btn-dark mt-9 self-start">{t('home.manuscript_cta')}</Link>
        </Reveal>
      </section>

      {/* 6. СООБЩЕСТВО: карта остаётся тёмной, один тёмный блок на странице */}
      <section onPointerMove={tiltMap} onPointerLeave={e => { e.currentTarget.style.setProperty('--tx', '0'); e.currentTarget.style.setProperty('--ty', '0'); }} className="relative overflow-hidden bg-primary text-white" aria-labelledby="home-borders-title">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <Reveal className="relative z-10 flex flex-col justify-center px-5 py-14 sm:px-12 md:py-20 lg:col-span-5 xl:pl-20">
            <h2 id="home-borders-title" className="font-serif leading-[0.92]">
              <span className="block text-5xl md:text-7xl">
                {reachWords.map((w, i) => <React.Fragment key={i}>{i > 0 && <br />}{w}</React.Fragment>)}
              </span>
              {reachAccent && <span className="mt-2 block text-[3.75rem] leading-[0.95] text-accent sm:text-[6rem] lg:text-[5.5rem] xl:text-[7rem]">{reachAccent}</span>}
            </h2>
          </Reveal>
          <div className="relative min-h-[400px] sm:min-h-[540px] lg:col-span-7 lg:min-h-[740px]">
            <div className="relief absolute inset-0"><EuropeMap label={t('home.map_alt') as string} className="absolute inset-0 h-full w-full scale-[1.22] sm:scale-105" /></div>
          </div>
        </div>
      </section>

      {/* 7. НОВОСТИ */}
      {news.length > 0 && (
        <section aria-labelledby="home-news-title">
          <SectionHead id="home-news-title" title={t('nav.media') as string} to="/media" cta={t('home.view_all') as string} />
          <div className="px-5 pb-20 pt-8 md:px-12 md:pb-28 md:pt-10">
            {news.slice(0, 3).map((n) => (
              <Reveal key={n.id}>
                <Link to={`/news/${n.id}`} className="group flex items-start gap-5 border-t border-primary/12 py-6 md:items-center md:gap-12 md:py-8">
                  <div className="min-w-0 flex-1">
                    <time dateTime={n.date} className="block text-[14.5px] text-primary/65">{formatNewsDate(n.date, language)}</time>
                    <h3 className="mt-2 font-serif text-[1.45rem] leading-[1.12] text-balance transition-colors duration-300 group-hover:text-[#86611F] md:text-[2.3rem] md:leading-[1.08]">{n.title}</h3>
                    {n.preview ? <p className="mt-3 hidden max-w-2xl text-[16px] leading-relaxed text-primary/65 line-clamp-2 md:block">{n.preview}</p> : null}
                  </div>
                  {n.imageUrl ? (
                    <span style={{ ['--rx' as string]: '18px' }} className="rx block h-24 w-24 shrink-0 overflow-hidden bg-[#EBE6DB] md:h-[190px] md:w-[300px]">
                      <img src={n.imageUrl} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.05]" />
                    </span>
                  ) : null}
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
