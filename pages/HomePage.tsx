import { AndroidBadge } from '../components/AndroidBadge';
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Sparkles } from 'lucide-react';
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
import { rotate, useBookRotation } from '../utils/useBookRotation';

const APP_STORE_URL = 'https://apps.apple.com/us/app/am-publishing/id6820372256?itscg=30200&itsct=apps_box_link&mttnsubad=6820372256';
const DATE_LOCALE: Record<string, string> = { ru: 'ru-RU', en: 'en-GB', de: 'de-DE' };

const APP_SHOTS = ['workshop', 'library', 'events', 'cabinet'];
const APP_STEP_MS = 5200;

const prefersReducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const HomePage: React.FC = () => {
  const { t, books, news, language } = useApp();
  const freshBooks = books.filter(b => b.badges.includes('new') || b.isPreorder).slice(0, 4);
  // Ряд новинок тоже перетасовывается раз в три минуты (см. useBookRotation).
  const shelf = useBookRotation(freshBooks.length);
  const newBooks: typeof freshBooks = rotate(freshBooks, shelf.offset);
  const heroBooks = freshBooks.filter(b => b.coverUrl).slice(0, 3);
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

  const heroBook = heroBooks[0];
  const fest = isFestive();
  const kicker = 'font-mono text-[12px] uppercase tracking-[0.18em] text-primary/65';
  const pill = 'inline-flex min-h-[44px] items-center gap-2 rounded-full px-6 font-mono text-[12px] uppercase tracking-[0.16em] transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
  const SectionHead: React.FC<{ eyebrow?: string; title: string; to?: string; cta?: string; id?: string }> = ({ eyebrow, title, to, cta, id }) => (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-primary/15 px-5 pb-6 pt-12 md:px-12 md:pb-7 md:pt-16">
      <div>
        <h2 id={id} className="font-serif text-4xl leading-none md:text-6xl">{title}</h2>
      </div>
      {to ? (
        <Link to={to} className="group inline-flex min-h-[44px] shrink-0 items-center gap-2 font-mono text-[12px] uppercase tracking-[0.16em] text-primary/65 transition-colors hover:text-primary">
          {cta} <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );

  return (
    <div className="bg-[#F4F4F0] pt-[58px] md:pt-[76px]">
      {/* Тонкая полоса прогресса под шапкой */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-[58px] z-40 h-[2px] md:top-[76px]">
        <div ref={progressRef} className="h-full origin-left bg-accent will-change-transform" style={{ transform: 'scaleX(var(--sp, 0))' }} />
      </div>

      {/* 1. ПЕРВЫЙ ЭКРАН: одна колонка текста, одна обложка, ровные отступы */}
      <section className="border-b border-primary/15">
        <div className="grid grid-cols-1 lg:min-h-[min(78vh,780px)] lg:grid-cols-12">
          <div className="flex flex-col justify-between px-5 py-10 md:px-12 md:py-14 lg:col-span-7 lg:border-r lg:border-primary/15">
            <p className={kicker}>{t('home.established')}</p>
            <div className="py-16 md:py-24">
              <h1 className="font-serif text-[2.9rem] uppercase leading-[0.96] text-primary text-balance sm:text-7xl lg:text-[5.4vw] xl:text-[5vw]">
                {t('home.hero_title_1')}{heroLine2 ? <><br />{heroLine2}</> : null}
              </h1>
              <p className="mt-7 max-w-md whitespace-pre-line text-[16px] leading-relaxed text-primary/65 md:text-[17px]">{t('home.hero_subtitle')}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/our-authors" className={`${pill} bg-primary text-white hover:bg-secondary`}>{t('nav.our_authors')} <ArrowRight size={14} aria-hidden="true" /></Link>
              <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" className={`${pill} border border-primary/25 text-primary hover:border-primary`}>{t('home.hero_app_cta')} <ArrowUpRight size={14} aria-hidden="true" /></a>
            </div>
          </div>

          <div className={`relative flex flex-col items-center justify-center overflow-hidden px-8 py-12 md:py-16 lg:col-span-5 ${fest ? 'bg-[radial-gradient(circle_at_50%_38%,#1b3560_0%,#0b1d38_58%,#050e19_100%)]' : 'bg-[#EDEBE4]'}`}>
            {fest && (
              <>
                <Snow density={0.55} max={26} />
                <div aria-hidden="true" className="pointer-events-none absolute inset-3 border border-accent/30 sm:inset-4" />
              </>
            )}
            {heroBook ? (
              <>
                <Link to={`/product/${heroBook.id}`} aria-label={`${heroBook.title} - ${heroBook.author}`} className={`relative block aspect-[2/3] w-[58%] max-w-[300px] transition-transform duration-500 hover:-translate-y-1 ${fest ? 'shadow-[0_34px_60px_-24px_rgba(0,0,0,.85)]' : 'shadow-[0_32px_60px_-30px_rgba(4,15,30,.6)]'}`}>
                  <img src={heroBook.coverUrl} alt="" fetchPriority="high" decoding="async" className="h-full w-full object-cover" />
                </Link>
                <div className={`relative mt-8 w-full max-w-[300px] border-t pt-4 ${fest ? 'border-white/20 text-white' : 'border-primary/15'}`}>
                  <p className="font-serif text-2xl leading-tight">{heroBook.title}</p>
                  <p className={`mt-1 font-mono text-[12px] uppercase tracking-[0.14em] ${fest ? 'text-white/60' : 'text-primary/65'}`}>{heroBook.author}</p>
                </div>
              </>
            ) : (
              <img src={heroImageUrl} alt="" fetchPriority="high" decoding="async" className="aspect-[2/3] w-[58%] max-w-[300px] object-cover shadow-[0_32px_60px_-30px_rgba(4,15,30,.6)]" />
            )}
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
      {newBooks.length > 0 && (
        <section aria-labelledby="home-new-title">
          <SectionHead id="home-new-title" title={t('home.new_arrivals') as string} to="/catalog" cta={t('home.view_all') as string} />
          <div {...shelf.hold}>
            <div className={`flex snap-x snap-mandatory overflow-x-auto scroll-smooth overscroll-x-contain [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-4 border-b border-primary/15 transition-opacity duration-500 ${shelf.fading ? 'opacity-0' : 'opacity-100'}`}>
              {newBooks.map((book, i) => (
                <Reveal key={book.id} delay={i * 90} className="w-[78%] shrink-0 snap-start sm:w-auto">
                  <ProductCard book={book} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. АВТОРЫ */}
      {showcase.length > 0 && (
        <section className="border-b border-primary/15 bg-white" aria-labelledby="home-authors-title">
          <SectionHead id="home-authors-title" title={t('home.authors_title') as string} to="/our-authors" cta={t('home.authors_cta') as string} />
          <div className="grid grid-cols-2 lg:grid-cols-4">
            {showcase.map((a, i) => {
              const name = `${a.nameMain} ${a.nameAccent}`;
              return (
                <Reveal key={a.id} delay={i * 80} className={`${i % 2 === 0 ? 'border-r border-primary/10' : ''} ${i < 2 ? 'border-b border-primary/10 lg:border-b-0' : ''} ${i < 3 ? 'lg:border-r lg:border-primary/10' : 'lg:border-r-0'}`}>
                  <Link to="/our-authors" className="group flex h-full flex-col items-start gap-5 px-5 py-10 transition-colors duration-500 hover:bg-primary/[0.025] md:px-8 md:py-12">
                    {a.imageUrl ? (
                      <img src={a.imageUrl.startsWith('/') ? `${base}${a.imageUrl.slice(1)}` : a.imageUrl} alt={name} loading="lazy" decoding="async" className="h-24 w-24 rounded-full object-cover object-top grayscale transition duration-700 group-hover:grayscale-0 md:h-28 md:w-28" />
                    ) : (
                      <span aria-hidden="true" className="flex h-24 w-24 items-center justify-center rounded-full bg-primary font-serif text-3xl text-accent md:h-28 md:w-28 md:text-4xl">{a.initial}{a.nameAccent[0]}</span>
                    )}
                    <div>
                      <p className="font-serif text-[1.4rem] leading-tight md:text-[1.75rem]">{name}</p>
                    </div>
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

          <div ref={phonesRef} className={`relative flex items-center justify-center overflow-hidden px-5 pb-24 pt-12 lg:col-span-6 lg:min-h-[700px] lg:justify-end lg:py-16 lg:pr-[7%] ${fest ? 'bg-[#0b1423]' : 'bg-[#EDEBE4]'}`} aria-hidden="true">
            {fest && (
              <>
                <img src={`${base}images/winter/savrasov-1871.jpg`} alt="" loading="lazy" decoding="async" className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[30%_62%]" />
                <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(7,14,26,0)_0%,rgba(7,14,26,.35)_100%),linear-gradient(0deg,rgba(7,14,26,.75)_0%,rgba(7,14,26,0)_22%)]" />
                <Snow density={0.55} max={26} />
                <p className="pointer-events-none absolute bottom-6 left-6 font-mono text-[11px] uppercase tracking-[0.16em] text-white/70 md:bottom-7 md:left-8">А. Саврасов · Зимний пейзаж · 1871</p>
              </>
            )}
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
      <section className="border-b border-primary/15 bg-white" aria-labelledby="home-manuscript-title">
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
        <section className="bg-white" aria-labelledby="home-news-title">
          <SectionHead id="home-news-title" title={t('nav.media') as string} to="/media" cta={t('home.view_all') as string} />
          {news.slice(0, 3).map((n) => (
            <Reveal key={n.id}>
              <Link to={`/news/${n.id}`} className="group block">
                <div className="flex gap-5 border-b border-primary/15 px-5 py-6 transition-colors duration-500 group-hover:bg-primary/[0.025] md:gap-10 md:px-12 md:py-9">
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
