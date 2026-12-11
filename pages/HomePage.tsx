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
  const onShelfScroll = () => {
    const el = shelfRef.current; if (!el) return;
        setShelfProgress(el.scrollWidth > el.clientWidth ? (el.scrollLeft + el.clientWidth) / el.scrollWidth : 1);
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
  const appHold = useRef(false);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const id = window.setInterval(() => {
      if (!appHold.current && !document.hidden) setAppStep(i => (i + 1) % APP_SHOTS.length);
    }, APP_STEP_MS);
    return () => window.clearInterval(id);
  }, []);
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
  const kicker = 'font-mono text-[11.5px] uppercase tracking-[0.18em] text-primary/60';
  const pill = 'inline-flex min-h-[48px] items-center gap-2.5 rounded-full px-7 text-[12px] font-semibold uppercase tracking-[0.14em] transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
  const SectionHead: React.FC<{ eyebrow?: string; title: string; to?: string; cta?: string; id?: string }> = ({ eyebrow, title, to, cta, id }) => (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-5 pt-14 md:px-12 md:pt-24">
      <div>
        <h2 id={id} className="font-serif text-[2.6rem] leading-none tracking-[-0.015em] md:text-[4.2rem]">{title}</h2>
      </div>
      {to ? (
        <Link to={to} className="group inline-flex min-h-[44px] shrink-0 items-center gap-2 font-mono text-[12px] uppercase tracking-[0.16em] text-primary/65 transition-colors hover:text-primary">
          {cta} <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );

  return (
    <div className="bg-[#F5F2EB] pt-[58px] md:pt-[76px]">
      {/* Тонкая полоса прогресса под шапкой */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-[58px] z-40 h-[2px] md:top-[76px]">
        <div ref={progressRef} className="h-full origin-left bg-accent will-change-transform" style={{ transform: 'scaleX(var(--sp, 0))' }} />
      </div>

      {/* 1. ПЕРВЫЙ ЭКРАН: текст на бумаге, справа зимний лес Шишкина, книга и её карточка */}
      <section className="relative overflow-hidden border-b border-primary/10">
        <div className="relative grid grid-cols-1 lg:min-h-[min(calc(100svh-76px),860px)] lg:grid-cols-12">
          <div className="relative order-first h-[min(56svh,480px)] min-h-[360px] overflow-hidden lg:absolute lg:inset-y-0 lg:left-[36%] lg:right-0 lg:h-auto">
            {fest ? (
              <img src={`${base}images/winter/shishkin-1890.jpg`} alt="" fetchPriority="high" decoding="async" className="absolute inset-0 h-full w-full object-cover object-[60%_50%] [filter:saturate(1.25)_contrast(1.08)_brightness(1.02)]" />
            ) : (
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_65%_40%,#F3E7CF_0%,#E7DCC6_55%,#DCCFB5_100%)]" />
            )}
            {/* тёплый низкий свет и голубоватая тень снизу: картина живее, чем просто бумага */}
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_78%_12%,rgba(255,206,140,.45)_0%,rgba(255,206,140,0)_55%)] mix-blend-soft-light" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-[linear-gradient(0deg,rgba(64,92,140,.22),rgba(64,92,140,0))]" />
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,#F5F2EB_0%,rgba(245,242,235,0)_22%)] lg:bg-[linear-gradient(90deg,#F5F2EB_0%,rgba(245,242,235,.55)_14%,rgba(245,242,235,0)_34%)]" />
            {fest && <Snow density={0.6} max={36} />}

            {heroBook ? (
              <div className="absolute inset-0 flex items-center justify-center gap-10 pb-10 lg:justify-end lg:gap-[5%] lg:pb-0 lg:pr-[5%] xl:gap-[7%]">
                <Link key={heroBook.id} to={`/product/${heroBook.id}`} aria-label={`${heroBook.title} - ${heroBook.author}`} className="group relative block animate-fade-in [perspective:1600px]">
                  <span className="relative block aspect-[2/3] w-[150px] transition-transform duration-700 ease-out [transform-style:preserve-3d] [transform:rotateY(-20deg)_rotateX(4deg)] group-hover:[transform:rotateY(-6deg)_rotateX(1deg)] sm:w-[180px] lg:w-[250px] xl:w-[280px]">
                    <img src={heroBook.coverUrl} alt="" decoding="async" className="absolute inset-0 h-full w-full object-cover shadow-[0_46px_70px_-30px_rgba(14,23,38,.8)]" />
                    <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[8%] bg-[linear-gradient(90deg,rgba(0,0,0,.35),rgba(255,255,255,.2)_45%,rgba(0,0,0,0))]" />
                    <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(105deg,rgba(255,255,255,0)_38%,rgba(255,255,255,.3)_50%,rgba(255,255,255,0)_62%)] mix-blend-soft-light" />
                  </span>
                  <span aria-hidden="true" className="absolute -bottom-6 left-[6%] right-0 h-7 rounded-[50%] bg-[#0E1726]/45 blur-xl" />
                </Link>

                {/* карточка книги: на широком экране справа от обложки */}
                <div key={`card-${heroBook.id}`} style={{ ['--rx' as string]: '22px' }} className="rx hidden w-[270px] animate-fade-in bg-white/80 p-6 shadow-[0_30px_60px_-30px_rgba(14,23,38,.5)] ring-1 ring-white/70 backdrop-blur-md lg:block xl:w-[290px]">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8A6A36]">{heroBook.isPreorder ? t('common.preorder_badge') : t('common.badge_new')}</p>
                  <p className="mt-2 font-serif text-[1.9rem] leading-[1.05]">{heroBook.title}</p>
                  <p className="mt-1.5 font-mono text-[11.5px] uppercase tracking-[0.14em] text-primary/65">{heroBook.author}</p>
                  {heroBook.price > 0 ? <p className="mt-4 font-serif text-2xl leading-none">{heroBook.price.toFixed(2)} €</p> : null}
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Link to={`/product/${heroBook.id}`} className="btn btn-sm btn-dark">{t('product.about_book')} <ArrowRight size={14} aria-hidden="true" /></Link>
                    {(() => { const shop = getShopifyPurchaseLink(heroBook); return shop ? <a href={shop.url} className="btn btn-sm btn-line">{heroBook.isPreorder ? t('common.preorder_badge') : t('product.buy_short')} <ArrowUpRight size={14} aria-hidden="true" /></a> : null; })()}
                  </div>
                  {heroPool.length > 1 ? (
                    <div className="mt-6 flex items-center gap-2 border-t border-primary/10 pt-4" role="group" aria-label={t('home.new_arrivals') as string}>
                      {heroPool.map((b, i) => (
                        <button key={b.id} type="button" onClick={() => setHeroPick(i)} aria-label={b.title} aria-pressed={i === heroIndex}
                          style={{ ['--rx' as string]: '3px' }} className={`rx h-12 w-8 overflow-hidden transition-all duration-300 ${i === heroIndex ? 'ring-2 ring-primary ring-offset-2 ring-offset-white' : 'opacity-60 hover:opacity-100'}`}>
                          <img src={b.coverUrl} alt="" className="h-full w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* на телефоне: переключатель обложек внизу картины */}
            {heroPool.length > 1 ? (
              <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2 lg:hidden" role="group" aria-label={t('home.new_arrivals') as string}>
                {heroPool.map((b, i) => (
                  <button key={b.id} type="button" onClick={() => setHeroPick(i)} aria-label={b.title} aria-pressed={i === heroIndex}
                    className="flex h-11 w-11 items-center justify-center">
                    <span className={`block h-2 rounded-full transition-all duration-300 ${i === heroIndex ? 'w-6 bg-primary' : 'w-2 bg-primary/30'}`} />
                  </button>
                ))}
              </div>
            ) : null}
            {fest && <p className="pointer-events-none absolute bottom-4 right-5 hidden font-mono text-[11px] uppercase tracking-[0.16em] text-primary/70 lg:block">И. Шишкин · Зима · 1890</p>}
          </div>

          <div className="relative z-10 flex flex-col justify-center px-5 pb-12 pt-4 md:px-12 lg:col-span-5 lg:py-20 xl:pl-20">
            <p className={kicker}>{t('home.established')}</p>
            {(() => {
              const full = `${t('home.hero_title_1')}${heroLine2 ? ` ${heroLine2}` : ''}`;
              const cut = full.indexOf(' ');
              return (
                <h1 className="mt-6 font-serif text-[3.6rem] leading-[0.9] tracking-[-0.02em] text-primary sm:text-7xl lg:text-[6.2rem] xl:text-[7.2rem]">
                  {cut > 0 ? <>{full.slice(0, cut)}<br /><span className="text-[#8A6A36]">{full.slice(cut + 1)}</span></> : full}
                </h1>
              );
            })()}
            <p className="mt-7 max-w-[30rem] text-[17px] leading-relaxed text-primary/75 md:text-lg">{String(t('home.hero_subtitle')).replace(/\s*\n\s*/g, ' ')}</p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link to="/catalog" className="btn btn-dark">{t('nav.catalog')} <ArrowRight size={15} aria-hidden="true" /></Link>
              <Link to="/our-authors" className="btn btn-line">{t('nav.our_authors')}</Link>
            </div>
            <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" className="group mt-7 inline-flex min-h-[44px] items-center gap-2 self-start text-[12px] font-semibold uppercase tracking-[0.14em] text-primary/70 transition-colors hover:text-primary">
              <span className="border-b border-primary/25 pb-0.5 transition-colors group-hover:border-primary">{t('home.hero_app_cta')}</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            {heroBook ? (
              <div style={{ ['--rx' as string]: '16px' }} className="rx mt-8 flex items-center justify-between gap-4 bg-white/70 p-4 ring-1 ring-primary/10 lg:hidden">
                <span className="min-w-0">
                  <span className="block truncate font-serif text-[1.35rem] leading-tight">{heroBook.title}</span>
                  <span className="block truncate font-mono text-[11px] uppercase tracking-[0.14em] text-primary/65">{heroBook.author}</span>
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
          <span className="truncate font-mono text-[12px] uppercase tracking-[0.14em] text-primary/65 group-hover:text-primary">
            <b className="font-bold text-primary">{t('home.premiere_label')}</b> «{premiere.title}» · {premiereDate} · {t('home.premiere_open')}
          </span>
          <ArrowRight size={16} className="shrink-0 text-primary/40 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      )}

      {/* 2. НОВИНКИ */}
      {carouselBooks.length > 0 && (
        <section aria-labelledby="home-new-title">
          <SectionHead id="home-new-title" title={t('home.new_arrivals') as string} to="/catalog" cta={t('home.view_all') as string} />
          <div className="relative pb-14 pt-10 md:pb-20 md:pt-12">
            <div ref={shelfRef} onScroll={onShelfScroll} className="flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth scroll-px-5 px-5 [scrollbar-width:none] md:scroll-px-12 md:gap-8 md:px-12 [&::-webkit-scrollbar]:hidden" aria-label={t('home.new_arrivals') as string}>
              {carouselBooks.map((book, i) => (
                <div key={book.id} className="w-[72%] shrink-0 snap-start sm:w-[44%] lg:w-[calc((100%-6rem)/4)]">
                  <Reveal delay={Math.min(i, 4) * 80}><ProductCard book={book} /></Reveal>
                </div>
              ))}
              <span aria-hidden="true" className="w-px shrink-0" />
            </div>
            {carouselBooks.length > 1 ? (
              <div className="mt-8 flex items-center gap-5 px-5 md:px-12">
                <div className="relative h-[2px] flex-1 overflow-hidden rounded-full bg-primary/10">
                  <span className="absolute inset-y-0 left-0 rounded-full bg-primary transition-[width] duration-300" style={{ width: `${Math.max(12, shelfProgress * 100)}%` }} />
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => scrollShelf(-1)} disabled={shelfProgress <= 0.02} aria-label={t('product.spread_prev') as string} className="flex h-12 w-12 items-center justify-center rounded-full border border-primary/25 text-primary transition-colors hover:border-primary hover:bg-primary hover:text-white disabled:pointer-events-none disabled:opacity-30">
                    <ArrowLeft size={18} aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => scrollShelf(1)} disabled={shelfProgress >= 0.98} aria-label={t('product.spread_next') as string} className="flex h-12 w-12 items-center justify-center rounded-full border border-primary/25 text-primary transition-colors hover:border-primary hover:bg-primary hover:text-white disabled:pointer-events-none disabled:opacity-30">
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : null}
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
                <Reveal key={a.id} delay={i * 80}>
                  <Link to="/our-authors" className="group block">
                    <span className="block aspect-[4/5] overflow-hidden bg-[#EBE6DB]">
                      {a.imageUrl ? (
                        <img src={a.imageUrl.startsWith('/') ? `${base}${a.imageUrl.slice(1)}` : a.imageUrl} alt={name} loading="lazy" decoding="async" className="h-full w-full object-cover object-[50%_20%] grayscale transition duration-[900ms] ease-out group-hover:scale-[1.03] group-hover:grayscale-0" />
                      ) : (
                        <span aria-hidden="true" className="flex h-full w-full items-center justify-center font-serif text-6xl text-primary/30">{a.initial}{a.nameAccent[0]}</span>
                      )}
                    </span>
                    <span className="mt-4 block font-serif text-[1.35rem] leading-tight md:text-[1.6rem]">{name}</span>
                    {a.tags[0] ? <span className="mt-1 block font-mono text-[11.5px] uppercase tracking-[0.14em] text-primary/60">{a.tags[0]}</span> : null}
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. ПРИЛОЖЕНИЕ: светлый блок, список возможностей без раскрывашек */}
      <section
        className="border-b border-primary/15"
        aria-labelledby="home-app-title"
        onPointerEnter={() => { appHold.current = true; }}
        onPointerLeave={() => { appHold.current = false; }}
        onFocusCapture={() => { appHold.current = true; }}
        onBlurCapture={() => { appHold.current = false; }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <Reveal className="px-5 py-14 sm:px-12 md:py-20 lg:col-span-6 lg:border-r lg:border-primary/15">
            <h2 id="home-app-title" className="font-serif text-4xl leading-[1] text-balance md:text-6xl">{t('home.app_title')}</h2>
            <ul className="mt-10 border-t border-primary/15">
              {[1, 2, 3, 4].map((n, i) => {
                const active = appStep === i;
                return (
                  <li key={n} className="border-b border-primary/15">
                    <button type="button" onClick={() => setAppStep(i)} aria-pressed={active} className="flex w-full items-baseline gap-4 py-4 text-left">
                      <span aria-hidden className="font-mono text-[12px] tabular-nums text-primary/35">{String(n).padStart(2, '0')}</span>
                      <span className="min-w-0">
                        <span className={`block font-mono text-[12px] uppercase tracking-[0.16em] transition-colors duration-500 ${active ? 'text-primary' : 'text-primary/60'}`}>{t(`home.app_f${n}_title`)}</span>
                        <span className={`block overflow-hidden text-[15px] leading-relaxed text-primary/65 transition-all duration-500 ${active ? 'mt-2 max-h-28 opacity-100' : 'max-h-0 opacity-0'}`}>{t(`home.app_f${n}_text`)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="mt-10 flex flex-nowrap items-center gap-3">
              <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" aria-label={t('footer.app_alt') as string} className="inline-block leading-none transition-transform hover:-translate-y-0.5">
                <img src={`${base}app/app-store-badge-white.svg`} alt={t('footer.app_alt') as string} width={160} height={53} className="h-[48px] w-auto" loading="lazy" />
              </a>
              <AndroidBadge light height={48} />
            </div>
          </Reveal>

          <div ref={phonesRef} className={`relative flex items-center justify-center overflow-hidden px-5 pb-24 pt-12 lg:col-span-6 lg:min-h-[700px] lg:py-16 bg-[#EBE6DB]`} aria-hidden="true">
            <div className="relative" style={{ transform: 'translate3d(0, calc(var(--p, 0) * -18px), 0)' }}>
              <PhoneFrame src={`${base}images/app/${APP_SHOTS[0]}.jpg`} className="w-[210px] sm:w-[270px] lg:w-[290px]">
                {APP_SHOTS.map((shot, i) => (
                  <img key={shot} src={`${base}images/app/${shot}.jpg`} alt="" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-opacity duration-700" style={{ opacity: appStep === i ? 1 : 0 }} />
                ))}
              </PhoneFrame>
            </div>
          </div>
        </div>
      </section>

      {/* 5. АВТОРАМ */}
      <section className="border-y border-primary/10" aria-labelledby="home-manuscript-title">
        <div className="grid grid-cols-1 md:grid-cols-12 md:items-end">
          <Reveal className="px-5 py-14 sm:px-12 md:col-span-8 md:py-20">
            <h2 id="home-manuscript-title" className="font-serif text-4xl leading-[1] text-balance md:text-6xl">{t('home.manuscript_title')}</h2>
            <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-primary/65 md:text-[17px]">{t('home.manuscript_text')}</p>
          </Reveal>
          <div className="px-5 pb-14 sm:px-12 md:col-span-4 md:pb-20 md:pr-12">
            <Link to="/services" className={`${pill} bg-primary text-white hover:bg-secondary`}>{t('home.manuscript_cta')} <ArrowRight size={14} aria-hidden="true" /></Link>
          </div>
        </div>
      </section>

      {/* 6. СООБЩЕСТВО: карта остаётся тёмной, один тёмный блок на странице */}
      <section className="relative overflow-hidden border-b border-primary bg-primary text-white" aria-labelledby="home-borders-title">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <Reveal className="relative z-10 flex flex-col justify-center px-5 py-14 sm:px-12 md:py-20 lg:col-span-5 xl:pl-20">
            <h2 id="home-borders-title" className="font-serif leading-[0.92]">
              <span className="block text-5xl md:text-7xl">
                {reachWords.map((w, i) => <React.Fragment key={i}>{i > 0 && <br />}{w}</React.Fragment>)}
              </span>
              {reachAccent && <span className="mt-2 block text-[3.75rem] leading-[0.95] text-accent sm:text-[6rem] lg:text-[5.5rem] xl:text-[7rem]">{reachAccent}</span>}
            </h2>
          </Reveal>
          <div className="relative min-h-[440px] sm:min-h-[540px] lg:col-span-7 lg:min-h-[660px]">
            <div className="pointer-events-none absolute inset-0" aria-hidden="true" style={{ background: 'radial-gradient(circle at 55% 50%, rgba(34,66,120,.55) 0%, rgba(4,15,30,0) 70%)' }} />
            <EuropeMap label={t('home.map_alt') as string} className="absolute inset-0 h-full w-full scale-[1.14] sm:scale-100 sm:p-8 lg:p-10" />
          </div>
        </div>
      </section>

      {/* 7. НОВОСТИ */}
      {news.length > 0 && (
        <section aria-labelledby="home-news-title">
          <SectionHead id="home-news-title" title={t('nav.media') as string} to="/media" cta={t('home.view_all') as string} />
          {news.slice(0, 3).map((n) => (
            <Reveal key={n.id}>
              <Link to={`/news/${n.id}`} className="group block">
                <div className="flex gap-5 border-b border-primary/10 px-5 py-6 transition-colors duration-500 group-hover:bg-white/60 md:gap-10 md:px-12 md:py-9">
                  <time dateTime={n.date} className="hidden w-52 shrink-0 pt-2 font-mono text-[12px] uppercase tracking-[0.16em] text-primary/65 md:block">{formatNewsDate(n.date, language)}</time>
                  <div className="min-w-0 flex-1">
                    <time dateTime={n.date} className="mb-1.5 block font-mono text-[12px] uppercase tracking-[0.16em] text-primary/65 md:hidden">{formatNewsDate(n.date, language)}</time>
                    <h3 className="font-serif text-[1.35rem] leading-snug text-balance md:text-[2rem] md:leading-[1.15]">{n.title}</h3>
                    {n.preview ? <p className="mt-3 hidden max-w-2xl text-[16px] leading-relaxed text-primary/60 line-clamp-2 md:block">{n.preview}</p> : null}
                  </div>
                  {n.imageUrl ? <img src={n.imageUrl} alt="" loading="lazy" className="h-16 w-16 shrink-0 object-cover md:hidden" /> : null}
                </div>
              </Link>
            </Reveal>
          ))}
        </section>
      )}
    </div>
  );
};
